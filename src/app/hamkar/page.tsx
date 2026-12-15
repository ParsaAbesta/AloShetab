import AsApp from '@/components/as/App';

/**
 * مسیر مستقل پنل همکار و معرف — v1.0.1
 * اپلیکیشن ChiziNiHamkar (APK/Windows/iOS) و لینک معرف هر همکار به همین مسیر اشاره می‌کنند؛
 * همکار (HAMKAR): سفارش‌ها + اصلاح فاکتور قبل پایان کار + اعلان + پیام + کیف پول
 * معرف (MOAREF) و مدیر (OwnerCode): درآمد + پیام + کیف پول
 */
export default function HamkarPanelPage() {
  return <AsApp initialView="hamkar" />;
}
