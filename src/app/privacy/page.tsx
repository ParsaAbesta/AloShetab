import type { Metadata } from "next";

// پیام ۲۵: سیاست حفظ حریم خصوصی — الزام پنل انتشار در کافه بازار/مایکت
export const metadata: Metadata = {
  title: "سیاست حفظ حریم خصوصی",
  description: "حریم خصوصی و نحوهٔ پردازش داده‌ها در الوشتاب",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10 leading-7" dir="rtl">
      <h1 className="mb-2 text-2xl font-extrabold">سیاست حفظ حریم خصوصی — الوشتاب</h1>
      <p className="mb-6 text-sm text-muted-foreground">آخرین بروزرسانی: ۱۴۰۵/۰۹/۱۵</p>

      <section className="mb-5">
        <h2 className="mb-2 text-lg font-bold">۱. داده‌هایی که جمع‌آوری می‌کنیم</h2>
        <p>
          برای ارائهٔ خدمات، ثبت سفارش و تسویه، فقط داده‌های لازم ثبت می‌شود: نام، کد ملی، شمارهٔ موبایل،
          نشانی و در صورت نیاز موقعیت مکانی نقطهٔ انجام خدمت. ثبت کد ملی معرف فقط برای اعتبارسنجی معرفی و
          پرداخت پورسانت است. اپلیکیشن تنها مجوز اینترنت دارد و به مخاطبین، فایل‌ها یا حسگرهای دستگاه شما
          دسترسی ندارد.
        </p>
      </section>

      <section className="mb-5">
        <h2 className="mb-2 text-lg font-bold">۲. پرداخت</h2>
        <p>
          پرداخت‌ها فقط از طریق درگاه بانکی شاپرک/شتاب یا کارت‌به‌کارت به حساب‌های رسمی الوشتاب انجام می‌شود؛
          هیچ دادهٔ کارت بانکی شما ذخیره یا پردازش نمی‌شود و اطلاعات درگاه نزد بانک باقی می‌ماند.
        </p>
      </section>

      <section className="mb-5">
        <h2 className="mb-2 text-lg font-bold">۳. نحوهٔ استفاده از داده‌ها</h2>
        <p>
          داده‌ها فقط برای انجام سفارش، هماهنگی با کارشناس، تسویهٔ مالی، پورسانت معرف و پشتیبانی استفاده می‌شود.
          مبالغ سهم‌ها و جزئیات تسویه محرمانه نزد الوشتاب است و به رابط کاربری عمومی ارسال نمی‌شود. داده‌ها
          به شخص ثالث تجاری فروخته یا واگذار نمی‌شود؛ فقط در حد لازم با بانک‌ها و سرویس پیام/ایمیل تبادل می‌شود.
        </p>
      </section>

      <section className="mb-5">
        <h2 className="mb-2 text-lg font-bold">۴. نگهداری و امنیت</h2>
        <p>
          داده‌ها روی زیرساخت ابری با رمزنگاری انتقال (HTTPS) نگهداری می‌شود. سابقهٔ سفارش‌ها برای پیگیری و
          الزامات مالی حفظ می‌شود و هر زمان می‌توانید درخواست اصلاح یا حذف داده‌های خود را ثبت کنید.
        </p>
      </section>

      <section className="mb-5">
        <h2 className="mb-2 text-lg font-bold">۵. تماس با ما</h2>
        <p>
          ایمیل: <span dir="ltr">AloShetabOwner@Gmail.com</span> — تلفن: <span dir="ltr">09014700109</span>
          <br />
          وب‌سایت: <span dir="ltr">https://www.aloshetab.ir</span>
        </p>
      </section>
    </main>
  );
}
