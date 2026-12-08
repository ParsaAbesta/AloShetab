import { NextResponse } from 'next/server';
import QRCode from 'qrcode';

// ─── پیام ۲۷ (بازسازی): تولید QR کد آدرس سامانه — مصرف‌کننده: بخش «دریافت برنامه» (GetApp)
// کتابخانهٔ qrcode کامل سمت سرور اجرا می‌شود (بدون اتصال خارجی — سازگار با Workers).
export async function GET(req: Request) {
  const text = new URL(req.url).searchParams.get('text') ?? '';
  if (!text || text.length > 512) {
    return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
  }
  try {
    const png = await QRCode.toBuffer(text, {
      type: 'png',
      width: 220,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0B3D34', light: '#FFFFFF' },
    });
    return new NextResponse(new Uint8Array(png), {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch {
    return NextResponse.json({ error: 'QR_FAIL' }, { status: 500 });
  }
}
