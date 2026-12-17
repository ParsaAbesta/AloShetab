import type { Metadata } from 'next';
import PayTokenTool from './PayTokenTool';

export const metadata: Metadata = {
  title: 'ابزار ساخت لینک پرداخت مستقیم',
  robots: { index: false, follow: false },
};

/** ابزار اختصاصی مالک/ادمین — لینک مستقیم انتقال به صفحهٔ ساخت توکن پرداخت:
 *  https://www.chizini.ir/admin/paytoken (ورود با حساب مالک/ادمین) */
export default function AdminPayTokenPage() {
  return <PayTokenTool />;
}
