import type { Metadata } from 'next';
import PayTestClient from './PayTestClient';

export const dynamic = 'force-dynamic';

// صفحهٔ داخلی تست درگاه — از فهرست‌شدن در موتورهای جستجو منع می‌شود
export const metadata: Metadata = {
  title: 'تست درگاه — ChiziNi',
  description: 'صفحهٔ آزمایشی فنی درگاه پرداخت چیزی‌نی — مبلغ ۱٬۰۰۰ تومان',
  robots: { index: false, follow: false },
};

export default function PayTestPage() {
  return (
    <div dir="rtl" lang="fa" className="flex min-h-screen flex-col bg-[#0b1512] bg-[radial-gradient(48rem_48rem_at_85%_-10%,rgba(168,85,247,0.16),transparent_70%),radial-gradient(50rem_36rem_at_5%_-12%,rgba(57,255,20,0.10),transparent_72%)] text-white">
      <PayTestClient />
    </div>
  );
}
