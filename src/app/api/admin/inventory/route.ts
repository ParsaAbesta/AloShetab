import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { isAdmin, unauthorized } from '@/lib/adminAuth';
import { getSettings } from '@/lib/settings';
import { computeOfferPolicy } from '@/lib/policy';
import { runFeedCycle } from '@/lib/pricefeed';
import { roundPrice, PRICE_RULE_V3, isPriceFresh, freshCutoffJalaliKey } from '@/lib/inventory';
import { logActivity } from '@/lib/reports';

export const dynamic = 'force-dynamic';

// ─── پیام ۲۷ (بازسازی): موجودی کالا (پنل ادمین) — پلن v3 + استعلام‌ها + پیشنهاد قیمت
// محرمانگی: قیمت توافقی خرید (negotiatedPrice) فقط همین‌جا به ادمین می‌آید و به میز عمومی نمی‌رود.

/** GET /api/admin/inventory?section=GOODS|SOFTWARE|ALL */
export async function GET(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const section = new URL(req.url).searchParams.get('section') ?? 'GOODS';
  const s = await getSettings();
  const expertPct = Math.max((parseFloat(s.EXPERT_SHARE_PCT) || 18) / 100, 0.165);
  const platformPct = Math.min(Math.max((parseFloat(s.PLATFORM_MARGIN_PCT) || 12) / 100, 0.1), 0.165);
  const cutoff = freshCutoffJalaliKey(s.PRICE_FRESH_FROM);

  const rows = await db.product.findMany({
    where: section && section !== 'ALL' ? { section } : {},
    orderBy: [{ section: 'asc' }, { sortOrder: 'asc' }],
    include: {
      warehouse: { select: { nameFa: true, website: true, phone: true, address: true, verified: true, priceListFresh: true } },
      priceProposals: { where: { status: 'PENDING' }, select: { id: true, newPrice: true } },
    },
  });

  const ids = rows.map((p) => p.id);
  const offerRows = ids.length ? await db.productOffer.findMany({ where: { productId: { in: ids }, active: true } }) : [];

  const products = rows.map((p) => {
    const pos = offerRows.filter((o) => o.productId === p.id);
    const policy = computeOfferPolicy(
      pos.map((o) => ({
        side: (o.side as 'STORE' | 'WAREHOUSE') ?? 'STORE',
        offeredPrice: o.offeredPrice,
        negotiatedPrice: o.negotiatedPrice,
        stockQty: o.stockQty,
        storeName: o.storeName,
        fetchedAt: o.fetchedAt,
        active: o.active,
        shamsi: o.fetchedShamsi,
      })),
      { expertPct, platformPct }
    );
    const freshest = pos.reduce<string | null>((acc, o) => (!acc || o.fetchedAt > acc ? o.fetchedAt.toISOString() : acc), null);
    return {
      id: p.id,
      key: p.key,
      nameFa: p.nameFa,
      nameEn: p.nameEn,
      descFa: p.descFa,
      section: p.section,
      category: p.category,
      brand: p.brand,
      model: p.model,
      price: p.price,
      basePrice: p.basePrice,
      baseSource: p.baseSource,
      sourceUrl: p.sourceUrl,
      refPrice: p.refPrice,
      refSource: p.refSource,
      priceRule: p.priceRule,
      priceStatus: p.priceStatus,
      priceDate: p.priceDate,
      fresh: isPriceFresh(p.priceDate, cutoff),
      stock: p.stock,
      active: p.active,
      warranty: p.warranty,
      warehouse: p.warehouse,
      priceProposals: p.priceProposals,
      offersSummary: {
        count: pos.length,
        storeCount: policy.storeCount,
        warehouseCount: policy.warehouseCount,
        sellBase: policy.sellBase,
        sellBaseStore: policy.sellBaseStore,
        // قیمت توافقی خرید — فقط پنل ادمین
        buyTarget: policy.buyTarget,
        buyTargetStore: policy.buyTargetStore,
        freshestStock: policy.freshestStock,
        freshestStockWarehouse: policy.freshestStockWarehouse,
        freshestShamsi: freshest,
        expertPct: policy.expertPct,
        platformPct: policy.platformPct,
      },
    };
  });
  return NextResponse.json({ products, rule: PRICE_RULE_V3 });
}

const baseAction = z.object({ action: z.string().min(2).max(40) });

/** POST — patch | create | propose-price | decide-proposal | apply-policy | sync-reference | deactivate | add */
export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const body = await req.json().catch(() => null);
  const parsed = baseAction.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
  const action = parsed.data.action;

  // تغییر وضعیت/قیمت ثبت‌شدهٔ کالا
  if (action === 'patch') {
    const p = body as { productId?: string; active?: boolean; price?: number; stock?: number };
    if (!p.productId) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
    const data: Record<string, unknown> = {};
    if (typeof p.active === 'boolean') data.active = p.active;
    if (typeof p.price === 'number' && p.price > 0) data.price = roundPrice(p.price);
    if (typeof p.stock === 'number') data.stock = Math.max(0, Math.round(p.stock));
    await db.product.update({ where: { id: p.productId }, data });
    await logActivity('ADMIN', 'بروزرسانی کالا', `شناسه: ${p.productId}`);
    return NextResponse.json({ ok: true });
  }

  // افزودن کالا/نرم‌افزار
  if (action === 'create') {
    const p = body as Record<string, unknown>;
    const key = String(p.key ?? '').trim();
    const nameFa = String(p.nameFa ?? '').trim();
    const basePrice = Math.max(0, parseInt(String(p.basePrice ?? '0'), 10) || 0);
    if (!key || !nameFa || !basePrice) {
      return NextResponse.json({ error: 'INVALID_INPUT', message: 'کلید، نام و قیمت پایه الزامی است' }, { status: 400 });
    }
    const exists = await db.product.findUnique({ where: { key }, select: { id: true } });
    if (exists) return NextResponse.json({ error: 'DUPLICATE_KEY', message: 'کلید قبلاً استفاده شده است' }, { status: 409 });
    const created = await db.product.create({
      data: {
        key,
        nameFa,
        nameEn: String(p.nameEn ?? '').trim() || nameFa,
        descFa: String(p.descFa ?? '').trim() || nameFa,
        descEn: String(p.descEn ?? '').trim() || String(p.nameEn ?? nameFa),
        price: basePrice,
        basePrice,
        baseSource: (p.baseSource as string) || null,
        sourceUrl: (p.sourceUrl as string) || null,
        refPrice: p.refPrice ? Math.max(0, parseInt(String(p.refPrice), 10) || 0) : null,
        refSource: (p.refSource as string) || null,
        section: p.section === 'SOFTWARE' ? 'SOFTWARE' : 'GOODS',
        category: String(p.category ?? 'سایر'),
        brand: (p.brand as string) || null,
        model: (p.model as string) || null,
        priceDate: new Date().toISOString().slice(0, 10),
        priceRule: 'MANUAL',
        priceStatus: 'ACTIVE',
      },
    });
    await logActivity('ADMIN', 'افزودن کالا', `${created.nameFa} — ${created.section}`);
    return NextResponse.json({ ok: true, id: created.id });
  }

  // پیشنهاد قیمت (کارشناس/ادمین) → صف تأیید
  if (action === 'propose-price') {
    const p = body as { productId?: string; newPrice?: number; reason?: string | null };
    if (!p.productId || !p.newPrice || p.newPrice <= 0) {
      return NextResponse.json({ error: 'INVALID_INPUT', message: 'قیمت جدید نامعتبر است' }, { status: 400 });
    }
    const prod = await db.product.findUnique({ where: { id: p.productId } });
    if (!prod) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
    await db.productPriceProposal.create({
      data: {
        productId: prod.id,
        oldPrice: prod.price,
        newPrice: roundPrice(p.newPrice),
        basePrice: prod.basePrice,
        rule: prod.priceRule,
        reason: p.reason ?? null,
        source: 'EXPERT',
        proposedBy: 'ADMIN',
      },
    });
    await logActivity('ADMIN', 'پیشنهاد قیمت جدید', `${prod.nameFa}: ${prod.price} → ${p.newPrice}`);
    return NextResponse.json({ ok: true });
  }

  // تأیید/رد پیشنهاد قیمت
  if (action === 'decide-proposal') {
    const p = body as { proposalId?: string; approve?: boolean };
    if (!p.proposalId || typeof p.approve !== 'boolean') {
      return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
    }
    const proposal = await db.productPriceProposal.findUnique({ where: { id: p.proposalId } });
    if (!proposal) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
    if (proposal.status !== 'PENDING') {
      return NextResponse.json({ error: 'ALREADY_DECIDED', message: 'این پیشنهاد قبلاً بررسی شده است' }, { status: 409 });
    }
    await db.productPriceProposal.update({
      where: { id: proposal.id },
      data: { status: p.approve ? 'APPROVED' : 'REJECTED', decidedBy: 'ADMIN', decidedAt: new Date(), appliedAt: p.approve ? new Date() : null },
    });
    if (p.approve) {
      await db.product.update({ where: { id: proposal.productId }, data: { price: proposal.newPrice, priceUpdatedAt: new Date(), priceStatus: 'ACTIVE' } });
    }
    await logActivity('ADMIN', p.approve ? 'تأیید پیشنهاد قیمت' : 'رد پیشنهاد قیمت', `${proposal.oldPrice} → ${proposal.newPrice}`);
    return NextResponse.json({ ok: true, applied: p.approve });
  }

  // اعمال سیاست v3 — پایهٔ فروش = گران‌ترین فروشگاه (قیمت ثبت‌شدهٔ کالا بروز می‌شود)
  if (action === 'apply-policy') {
    const p = body as { productId?: string };
    if (!p.productId) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
    const prod = await db.product.findUnique({ where: { id: p.productId } });
    if (!prod) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
    const s = await getSettings();
    const expertPct = Math.max((parseFloat(s.EXPERT_SHARE_PCT) || 18) / 100, 0.165);
    const platformPct = Math.min(Math.max((parseFloat(s.PLATFORM_MARGIN_PCT) || 12) / 100, 0.1), 0.165);
    const pos = await db.productOffer.findMany({ where: { productId: prod.id, active: true } });
    const policy = computeOfferPolicy(
      pos.map((o) => ({
        side: (o.side as 'STORE' | 'WAREHOUSE') ?? 'STORE',
        offeredPrice: o.offeredPrice,
        negotiatedPrice: o.negotiatedPrice,
        stockQty: o.stockQty,
        storeName: o.storeName,
        fetchedAt: o.fetchedAt,
        active: o.active,
      })),
      { expertPct, platformPct }
    );
    if (!policy.sellBase) {
      return NextResponse.json({ error: 'NO_STORE_OFFER', message: 'ابتدا استعلام حداقل یک فروشگاه فعال ثبت کنید' }, { status: 400 });
    }
    await db.product.update({
      where: { id: prod.id },
      data: { price: roundPrice(policy.sellBase), priceRule: 'V3_POLICY', priceUpdatedAt: new Date() },
    });
    await logActivity('ADMIN', 'اعمال سیاست v3', `${prod.nameFa} → ${roundPrice(policy.sellBase)}`);
    return NextResponse.json({ ok: true, price: roundPrice(policy.sellBase) });
  }

  // همگام‌سازی مرجع لحظه‌ای (tgju)
  if (action === 'sync-reference') {
    const r = await runFeedCycle();
    await logActivity('ADMIN', 'همگام‌سازی مرجع (موجودی)', r.tgju?.ok ? `${r.tgju.count} نرخ` : r.tgju?.error ?? 'خطا');
    return NextResponse.json({ ok: r.tgju?.ok === true, result: r });
  }

  // غیرفعال‌کردن یک استعلام
  if (action === 'deactivate') {
    const p = body as { offerId?: string };
    if (!p.offerId) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
    await db.productOffer.update({ where: { id: p.offerId }, data: { active: false } });
    await logActivity('ADMIN', 'غیرفعال‌سازی استعلام', p.offerId);
    return NextResponse.json({ ok: true });
  }

  // ثبت استعلام فروشگاه/انبار (side + موجودی + قیمت توافقی محرمانه)
  if (action === 'add') {
    const p = body as {
      productId?: string; side?: 'STORE' | 'WAREHOUSE'; storeId?: string | null; storeName?: string;
      offeredPrice?: number; negotiatedPrice?: number | null; stockQty?: number | null;
      sourceUrl?: string | null; fetchedShamsi?: string | null; note?: string | null;
    };
    if (!p.productId || !p.storeName || !(p.offeredPrice && p.offeredPrice > 0)) {
      return NextResponse.json({ error: 'INVALID_INPUT', message: 'نام مرجع و قیمت ارائه‌شده الزامی است' }, { status: 400 });
    }
    const side = p.side === 'WAREHOUSE' ? 'WAREHOUSE' : 'STORE';
    if (side === 'WAREHOUSE' && (p.stockQty == null || p.stockQty < 0)) {
      return NextResponse.json({ error: 'INVALID_INPUT', message: 'موجودی انبار برای استعلام انباری الزامی است' }, { status: 400 });
    }
    await db.productOffer.create({
      data: {
        productId: p.productId,
        side,
        storeId: p.storeId || null,
        storeName: p.storeName,
        offeredPrice: Math.round(p.offeredPrice),
        negotiatedPrice: p.negotiatedPrice && p.negotiatedPrice > 0 ? Math.round(p.negotiatedPrice) : null,
        stockQty: side === 'WAREHOUSE' ? p.stockQty ?? null : null,
        sourceUrl: p.sourceUrl || null,
        fetchedAt: new Date(),
        fetchedShamsi: p.fetchedShamsi || new Date().toISOString().slice(0, 10),
        source: 'MANUAL',
        active: true,
        note: p.note || null,
      },
    });
    await logActivity('ADMIN', 'ثبت استعلام', `${p.storeName} — ${side === 'WAREHOUSE' ? 'انبار' : 'فروشگاه'}`);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: 'UNKNOWN_ACTION', message: 'عملیات ناشناخته' }, { status: 400 });
}
