// ─── ممیزی قیمت خدمات ۱۴۰۵/۱۰/۰۳ (پیام ۳۲ — دستور مالک: «قیمت‌ها را از روی گران‌قیمت‌ترین
//     سایت ارائه‌دهندهٔ خدمات مانند (سنجاق یا...) پیدا و تمام قیمت‌ها را بروزرسانی کن») ─────
//
// • مرجع: جداول قیمت سنجاق sanjagh.pro («قیمت میانهٔ بازار (تومان)» — آخرین به‌روزرسانی صفحه‌ها ۳ دی ۱۴۰۵).
//   آچاره (achareh.com) منحل/پارک شده و منابع دیگر ربات‌بلاک بودند → سنجاق تنها مرجع زندهٔ قابل‌استناد است.
// • قاعده: سقف بازهٔ ردیف هم‌دامنهٔ هر خدمت (گران‌ترین نرخ معتبر مرجع) — رند به ۱۰٬۰۰۰ تومان.
// • هر قلم با source/url/dateNote مستند است؛ ریزجزئیات با id واقعی production آدرس می‌خورند.
// • اقلام بدون مرجع قابل‌استناد (۳۳ خدمت) + موارد ناهم‌دامنهٔ واحد/جدول (۳۲ خدمت) و ریزجزئیات
//   بدون ردیف منطبق (۳۵۳) هیچ عددی برایشان نوشته نشده — دست‌نخورده؛ ارجاع به بازنگری مشترک مالک+دستیار
//   در گزارش تحویلی ChiziNi-Services-Price-Update-14051003.xlsx.

export interface ServiceAuditItem {
  key: string;
  baseRate: number;
  source: string;
  url: string;
  dateNote: string;
  details?: { id: string; price: number }[];
}

export const SERVICE_AUDIT_14051003_ITEMS: ServiceAuditItem[] = [
  { key: 'ach-util-waterheater', baseRate: 2300000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D8%AA%D8%B9%D9%85%DB%8C%D8%B1-%D8%A2%D8%A8%DA%AF%D8%B1%D9%85%DA%A9%D9%86', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxmz74kx00620j8jp2w1culh', price: 810000 }, // شیر و ترموکوپل — 420000 قبلی
    { id: 'cmxmz74oa00640j8juillo5uk', price: 580000 }, // برد و شمعک — 680000 قبلی
    { id: 'cmxmz74rn00660j8jqr2605fa', price: 1600000 }, // رسوب‌گیری کامل — 360000 قبلی
  ] },
  { key: 'ach-car-diag', baseRate: 1500000, source: 'سنجاق', url: 'https://sanjagh.pro/price/مکانیکی-سیار', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxmz78yi007m0j8j4jxpil80', price: 800000 }, // دیاگ کامل — 420000 قبلی
  ] },
  { key: 'ach-car-tire', baseRate: 960000, source: 'سنجاق', url: 'https://sanjagh.pro/price/پنچرگیری-و-تعویض-لاستیک-ماشین', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxmz78hr007g0j8ju34va7sl', price: 500000 }, // تعویض و بالانس — 320000 قبلی
    { id: 'cmxmz78l4007i0j8jb1noc65r', price: 600000 }, // پنچرگیری — 180000 قبلی
  ] },
  { key: 'ach-car-oil', baseRate: 1500000, source: 'سنجاق', url: 'https://sanjagh.pro/price/تعویض-روغن-و-فیلتر-ماشین', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxmz7810007a0j8jzdbrpkzg', price: 700000 }, // روغن موتور — 1850000 قبلی
    { id: 'cmxmz784c007c0j8jcpx9fjtu', price: 1000000 }, // فیلترها — 640000 قبلی
    { id: 'cmxmz787p007e0j8jpqw9l476', price: 1500000 }, // روغن گیربکس — 1200000 قبلی
  ] },
  { key: 'c0-0', baseRate: 1150000, source: 'سنجاق', url: 'https://sanjagh.pro/price/تدریس-ریاضی-متوسطه', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefqeoi00020jw72byppad5', price: 850000 }, // تدریس ریاضی دوره اول ابتدایی — 658000 قبلی
    { id: 'cmxefqetm00040jw76l0k4bb7', price: 850000 }, // تدریس علوم تجربی — 608000 قبلی
    { id: 'cmxefqew600060jw7u1ixdtf9', price: 480000 }, // تدریس فارسی و نگارش — 506000 قبلی
    { id: 'cmxefqf3w000c0jw7cun5qr5q', price: 900000 }, // تدریس زبان انگلیسی پایه — 557000 قبلی
  ] },
  { key: 'ach-mob-screen', baseRate: 4150000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D8%AA%D8%B9%D9%85%DB%8C%D8%B1-%D9%88-%D8%AA%D8%B9%D9%88%DB%8C%D8%B6-%D8%A7%D9%84-%D8%B3%DB%8C-%D8%AF%DB%8C-%D9%88-%D8%AA%D8%A7%DA%86-%DA%AF%D9%88%D8%B4%DB%8C', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxmz6s71001m0j8jymi03qs5', price: 800000 }, // پنل LCD اقتصادی + نصب — 1250000 قبلی
    { id: 'cmxmz6sad001o0j8jz9lude6z', price: 4150000 }, // پنل OLED اورجینال + نصب — 4300000 قبلی
    { id: 'cmxmz6sdq001q0j8jt96xvuto', price: 1000000 }, // تست لمس و رنگ پس از نصب — 250000 قبلی
  ] },
  { key: 'ach-inst-hood', baseRate: 1700000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D9%86%D8%B5%D8%A8-%D9%88-%D8%AA%D8%B9%D9%85%DB%8C%D8%B1-%D9%87%D9%88%D8%AF-%D8%A2%D8%B4%D9%BE%D8%B2%D8%AE%D8%A7%D9%86%D9%87', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxmz6xot003m0j8jd33jod9w', price: 930000 }, // هود دکوری — 540000 قبلی
    { id: 'cmxmz6xs6003o0j8jpq1ga6ah', price: 1000000 }, // اجاق گاز — 380000 قبلی
  ] },
  { key: 'ach-inst-cooler', baseRate: 3000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D9%86%D8%B5%D8%A8-%DA%A9%D9%88%D9%84%D8%B1-%D8%A2%D8%A8%DB%8C', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxmz6y8x003u0j8jbc2u04ik', price: 800000 }, // موتور و پمپ — 460000 قبلی
  ] },
  { key: 'ach-inst-videoair', baseRate: 1380000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D9%86%D8%B5%D8%A8-%D8%A2%DB%8C%D9%81%D9%88%D9%86-%D8%AA%D8%B5%D9%88%DB%8C%D8%B1%DB%8C', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxmz6z3300440j8jras121hi', price: 830000 }, // آیفون رنگی ساده — 380000 قبلی
    { id: 'cmxmz6z9t00480j8jtxmp7v1f', price: 120000 }, // سیم‌کشی هر متر — 30000 قبلی
  ] },
  { key: 'ach-deco-gach', baseRate: 600000, source: 'سنجاق', url: 'https://sanjagh.pro/price/گچ-کاری-و-گچبری', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxmz6zju004a0j8jx5o4mekw', price: 300000 }, // گچ‌کاری و خاک هر متر — 180000 قبلی
    { id: 'cmxmz6zn7004c0j8j3wrl6eth', price: 250000 }, // سفیدکاری بدون گچ هر متر — 120000 قبلی
  ] },
  { key: 'ach-deco-paper', baseRate: 725000, source: 'سنجاق', url: 'https://sanjagh.pro/price/نصب-دیوار-پوش', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxmz700m004g0j8jys00aeo0', price: 400000 }, // کاغذدیواری ایرانی هر متر — 190000 قبلی
    { id: 'cmxmz703z004i0j8j9j87pukq', price: 500000 }, // وینیل خارجی هر متر — 320000 قبلی
    { id: 'cmxmz707c004k0j8jts1ksx5q', price: 725000 }, // دیوارکوب سه‌بعدی هر متر — 410000 قبلی
  ] },
  { key: 'ach-deco-cabinet', baseRate: 3500000, source: 'سنجاق', url: 'https://sanjagh.pro/price/طراحی-و-ساخت-کابینت-آشپزخانه', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxmz70he004m0j8j80wwglii', price: 39000000 }, // بدنه MDF هر متر طول — 420000 قبلی
    { id: 'cmxmz70o4004q0j8jyx1n7x41', price: 3500000 }, // سنگ کانتر هر متر — 780000 قبلی
  ] },
  { key: 'ach-mob-glass', baseRate: 1750000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D8%AA%D8%B9%D9%85%DB%8C%D8%B1%D8%A7%D8%AA-%D9%85%D9%88%D8%A8%D8%A7%DB%8C%D9%84-%D9%88-%D8%AA%D8%A8%D9%84%D8%AA', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxmz6ts100280j8j2vmi9cb7', price: 1500000 }, // لنز دوربین — 520000 قبلی
    { id: 'cmxmz6typ002a0j8j383gtb3n', price: 1500000 }, // ماژول دوربین اصلی — 1150000 قبلی
  ] },
  { key: 'ach-sec-cctv', baseRate: 2500000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D9%86%D8%B5%D8%A8-%D8%AF%D9%88%D8%B1%D8%A8%DB%8C%D9%86-%D9%85%D8%AF%D8%A7%D8%B1-%D8%A8%D8%B3%D8%AA%D9%87', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxmz6upi002i0j8j9plyqncy', price: 100000 }, // کابل‌کشی هر متر — 28000 قبلی
    { id: 'cmxmz6usv002k0j8jl8i8mlux', price: 1500000 }, // تنظیم اپلیکیشن موبایل — 250000 قبلی
    { id: 'cmxmz6uw7002m0j8jh6i1gn5j', price: 2500000 }, // نصب و پیکربندی NVR — 650000 قبلی
  ] },
  { key: 'ach-dig-build', baseRate: 3450000, source: 'سنجاق', url: 'https://sanjagh.pro/price/تعمیر-کامپیوتر', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxmz7dm3009a0j8jeohewm3w', price: 3450000 }, // اسمبل گیمینگ — 640000 قبلی
    { id: 'cmxmz7dpg009c0j8j3855n26z', price: 1150000 }, // اسمبل اداری — 420000 قبلی
  ] },
  { key: 'ach-car-zero', baseRate: 5000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/کارواش-ماشین', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxmz79w0007y0j8jq658t2t3', price: 2000000 }, // موتورشویی ایمن — 420000 قبلی
    { id: 'cmxmz79zd00800j8jsah06roc', price: 5000000 }, // صفرشویی کامل — 680000 قبلی
  ] },
  { key: 'ach-mob-battery', baseRate: 1500000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D8%AA%D8%B9%D9%85%DB%8C%D8%B1%D8%A7%D8%AA-%D9%85%D9%88%D8%A8%D8%A7%DB%8C%D9%84-%D9%88-%D8%AA%D8%A8%D9%84%D8%AA', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxmz6sr5001u0j8js9e5d499', price: 1500000 }, // باتری اقتصادی + نصب — 850000 قبلی
    { id: 'cmxmz6sui001w0j8jbn6k3cnv', price: 1500000 }, // باتری اورجینال + نصب — 1900000 قبلی
  ] },
  { key: 'ach-dig-console', baseRate: 2430000, source: 'سنجاق', url: 'https://sanjagh.pro/price/تعمیر-کنسول-بازی', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxmz7d1z00920j8jk7tofw89', price: 2430000 }, // تعویض پورت HDMI برد — 640000 قبلی
    { id: 'cmxmz7d5c00940j8j0p3iindh', price: 1750000 }, // فن و خمیر حرارتی — 480000 قبلی
    { id: 'cmxmz7dc100980j8jgtn60n44', price: 830000 }, // تعمیر دسته — 380000 قبلی
  ] },
  { key: 'ach-cln-mattress', baseRate: 2000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/شستشوی-تشک-خوشخواب', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxmz7cl7008w0j8j7u1lkle3', price: 2000000 }, // تشک دو نفره — 540000 قبلی
  ] },
  { key: 'ach-cln-stairs', baseRate: 350000, source: 'سنجاق', url: 'https://sanjagh.pro/price/نظافت-راه-پله-و-فضای-مشاع', dateNote: 'دی ۱۴۰۵' },
  { key: 'ach-car-tint', baseRate: 7000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/نصب-شیشه-دودی-خودرو', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxmz7acr00840j8jwzjm2pmp', price: 4500000 }, // سدان کامل — 560000 قبلی
  ] },
  { key: 'ach-deco-laminate', baseRate: 800000, source: 'سنجاق', url: 'https://sanjagh.pro/price/نصب-پارکت', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxmz70y5004s0j8jrgk4i8p0', price: 150000 }, // لمینت ۸ میلی هر متر — 210000 قبلی
    { id: 'cmxmz711i004u0j8jw0ir9f00', price: 490000 }, // پارکت چوبی هر متر — 380000 قبلی
    { id: 'cmxmz714v004w0j8jvmkha8z0', price: 150000 }, // زیرکار فوم هر متر — 45000 قبلی
  ] },
  { key: 'ach-mob-tablet', baseRate: 3000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D8%AA%D8%B9%D9%85%DB%8C%D8%B1%D8%A7%D8%AA-%D9%85%D9%88%D8%A8%D8%A7%DB%8C%D9%84-%D9%88-%D8%AA%D8%A8%D9%84%D8%AA', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxmz6tb900220j8joxsr03fk', price: 1500000 }, // تعمیر شارژ تبلت — 480000 قبلی
    { id: 'cmxmz6tem00240j8jbvlivmwq', price: 3000000 }, // تعمیر برد تبلت — 2200000 قبلی
  ] },
  { key: 'ach-bld-window', baseRate: 2500000, source: 'سنجاق', url: 'https://sanjagh.pro/price/ساخت-و-نصب-در-و-پنجره-دوجداره-upvc', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxmz7446005w0j8jfdyol79m', price: 2500000 }, // پنجره هر متر مربع — 690000 قبلی
  ] },
  { key: 'ach-sec-alarm', baseRate: 2000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D9%86%D8%B5%D8%A8-%D9%88-%D8%AA%D8%B9%D9%85%DB%8C%D8%B1-%D8%AF%D8%B2%D8%AF%DA%AF%DB%8C%D8%B1-%D8%B3%D8%A7%D8%AE%D8%AA%D9%85%D8%A7%D9%86', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxmz6v9m002q0j8j97ptqgkv', price: 650000 }, // سنسور حرکتی هر عدد — 380000 قبلی
    { id: 'cmxmz6vcz002s0j8jlnd76cvu', price: 450000 }, // مغزی و ریموت — 520000 قبلی
    { id: 'cmxmz6vgc002u0j8jzgjxygw8', price: 1500000 }, // تماس‌گیر تلفنی — 640000 قبلی
    { id: 'cmxmz6vjp002w0j8jjxc6eg07', price: 900000 }, // تست و آموزش ساکنان — 180000 قبلی
  ] },
  { key: 'ach-sec-smart', baseRate: 2000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D9%86%D9%88%D8%B1%D9%BE%D8%B1%D8%AF%D8%A7%D8%B2%DB%8C-%D9%88-%D8%B1%D9%88%D8%B4%D9%86%D8%A7%DB%8C%DB%8C-%D9%87%D9%88%D8%B4%D9%85%D9%86%D8%AF', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxmz6vtq002y0j8jr73wgp8z', price: 800000 }, // رله هوشمند هر نقطه — 690000 قبلی
    { id: 'cmxmz6w0g00320j8jwhofk0sx', price: 540000 }, // پیکربندی اپلیکیشن — 320000 قبلی
  ] },
  { key: 'ach-bld-door', baseRate: 4500000, source: 'سنجاق', url: 'https://sanjagh.pro/price/نصب-در-ضد-سرقت', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxmz73u4005u0j8jysutme89', price: 1500000 }, // یراق‌کاری و تنظیم — 260000 قبلی
  ] },
  { key: 'ach-bld-key', baseRate: 1720000, source: 'سنجاق', url: 'https://sanjagh.pro/price/کلید-سازی', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxmz739y005m0j8jfgle656i', price: 860000 }, // تعویض مغزی درب — 340000 قبلی
    { id: 'cmxmz73dd005o0j8jms77gseh', price: 2500000 }, // نصب قفل دیجیتال — 850000 قبلی
  ] },
  { key: 'ach-deco-mesh', baseRate: 3900000, source: 'سنجاق', url: 'https://sanjagh.pro/price/توری-پلیسه-ای', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxmz72t6005g0j8j15sunhsy', price: 3100000 }, // پلیسه هر متر مربع — 190000 قبلی
  ] },
  { key: 'ach-deco-curtain', baseRate: 350000, source: 'سنجاق', url: 'https://sanjagh.pro/price/نصب-پرده-و-شید', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxmz72ft005c0j8jfvuq2vs9', price: 350000 }, // پرده زبرا — 340000 قبلی
    { id: 'cmxmz72j5005e0j8jjajkhg1s', price: 1650000 }, // کرکره برقی — 680000 قبلی
  ] },
  { key: 'ach-deco-luster', baseRate: 1350000, source: 'سنجاق', url: 'https://sanjagh.pro/price/برق-کاری', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxmz71vo00540j8jpljyz7fr', price: 1000000 }, // لوستر بلور — 640000 قبلی
    { id: 'cmxmz71z100560j8j034e405a', price: 500000 }, // والواش و آویز — 320000 قبلی
    { id: 'cmxmz722e00580j8jextaxttu', price: 300000 }, // لامپ LED هر عدد — 90000 قبلی
  ] },
  { key: 'ach-inst-washer', baseRate: 1200000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D9%86%D8%B5%D8%A8-%D9%85%D8%A7%D8%B4%DB%8C%D9%86-%D8%B8%D8%B1%D9%81%D8%B4%D9%88%DB%8C%DB%8C', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxmz6wum003c0j8j36r37a7a', price: 1000000 }, // نصب استاندارد و لول — 420000 قبلی
    { id: 'cmxmz6wxz003e0j8jgk25ktqd', price: 580000 }, // واتر دیسپنسر — 260000 قبلی
  ] },
  { key: 'ach-util-radiator', baseRate: 920000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D9%86%D8%B5%D8%A8-%D8%B1%D8%A7%D8%AF%DB%8C%D8%A7%D8%AA%D9%88%D8%B1-%D9%88-%D8%B4%D9%88%D9%81%D8%A7%DA%98-%DB%B1', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxmz751o00680j8j01y9flkv', price: 810000 }, // هر پره — 180000 قبلی
    { id: 'cmxmz7551006a0j8j3yrhld8q', price: 810000 }, // حوله‌خشک‌کن — 520000 قبلی
    { id: 'cmxmz758e006c0j8jtki8uz6n', price: 630000 }, // شیر و ایروالو — 240000 قبلی
  ] },
  { key: 'ach-deco-knauf', baseRate: 2200000, source: 'سنجاق', url: 'https://sanjagh.pro/price/کناف', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxmz71ew004y0j8j1vpsv8tp', price: 1900000 }, // سقف ساده هر متر — 360000 قبلی
    { id: 'cmxmz71i900500j8je1un57pn', price: 1580000 }, // اسپات‌خور هر متر — 180000 قبلی
    { id: 'cmxmz71lm00520j8jegndlxgg', price: 1350000 }, // نور مخفی هر متر طول — 240000 قبلی
  ] },
  { key: 'c0-1', baseRate: 1500000, source: 'سنجاق', url: 'https://sanjagh.pro/price/آموزش-زیست-شناسی-متوسطه', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefqfje000n0jw7dkf5ypum', price: 1150000 }, // تدریس ریاضی و آمار — 1220000 قبلی
    { id: 'cmxefqflz000p0jw7yxyomkr8', price: 1000000 }, // تدریس فیزیک متوسطه دوم — 1110000 قبلی
    { id: 'cmxefqfoj000r0jw7hycj2dlv', price: 800000 }, // تدریس شیمی و آزمایشگاه — 1010000 قبلی
    { id: 'cmxefqfr4000t0jw7g2pfvtk0', price: 1500000 }, // تدریس زیست‌شناسی — 1010000 قبلی
    { id: 'cmxefqfto000v0jw71kzqtgms', price: 2700000 }, // تدریس زمین‌شناسی — 810000 قبلی
    { id: 'cmxefqfw9000x0jw7qqzc0unm', price: 2000000 }, // تدریس ادبیات فارسی و آرایه‌ها — 709000 قبلی
    { id: 'cmxefqfyu000z0jw71g71bocl', price: 730000 }, // تدریس عربی و قواعد — 709000 قبلی
  ] },
  { key: 'c0-2', baseRate: 15000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/آمادگی-کنکور-هنر', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefqgbp00180jw7yoocpnoz', price: 1150000 }, // تدریس جامع ریاضیات کنکور — 4560000 قبلی
    { id: 'cmxefqgei001a0jw7iuxo2rl8', price: 1000000 }, // تدریس جامع فیزیک کنکور — 4250000 قبلی
    { id: 'cmxefqgh3001c0jw7d0z3gw1n', price: 800000 }, // تدریس جامع شیمی کنکور — 4050000 قبلی
    { id: 'cmxefqgjn001e0jw73jkzer36', price: 1500000 }, // تدریس زیست‌شناسی اختصاصی کنکور — 3850000 قبلی
    { id: 'cmxefqgm8001g0jw7v35dz84l', price: 2000000 }, // تدریس ادبیات و قرابت معنایی — 2530000 قبلی
    { id: 'cmxefqgos001i0jw7ndz2qflt', price: 730000 }, // تدریس عربی کنکور — 2230000 قبلی
    { id: 'cmxefqgtx001m0jw7j7glqq2r', price: 1000000 }, // تدریس زبان انگلیسی کنکور — 2030000 قبلی
  ] },
  { key: 'c0-3', baseRate: 2800000, source: 'سنجاق', url: 'https://sanjagh.pro/price/آموزش-زبان-انگلیسی', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefqh4a001t0jw7qa7lhcs5', price: 2800000 }, // آموزش مکالمه روزمره — 911000 قبلی
    { id: 'cmxefqh6u001v0jw7pz19jl70', price: 2000000 }, // آموزش گرامر و ساختار جمله — 709000 قبلی
    { id: 'cmxefqhjp00250jw78vrt90we', price: 2800000 }, // کلاس مکالمه گروهی کوچک — 506000 قبلی
  ] },
  { key: 'c0-4', baseRate: 7750000, source: 'سنجاق', url: 'https://sanjagh.pro/price/کلاس-آمادگی-آیلتس', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefqhtz002c0jw7rdez3pci', price: 7750000 }, // آموزش کامل مهارت گفتاری — 1420000 قبلی
    { id: 'cmxefqiei002s0jw7rubxgqiv', price: 500000 }, // بررسی و تصحیح رایتینگ — 1010000 قبلی
  ] },
  { key: 'c0-6', baseRate: 1500000, source: 'سنجاق', url: 'https://sanjagh.pro/price/آموزش-سنتور', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefqjjj003m0jw7k2f5cghd', price: 700000 }, // آموزش پیانو از مقدماتی — 456000 قبلی
    { id: 'cmxefqjm4003o0jw7aixr19nn', price: 780000 }, // آموزش گیتار پاپ — 405000 قبلی
    { id: 'cmxefqjoo003q0jw7jw8tbrr8', price: 1500000 }, // آموزش سنتور — 354000 قبلی
    { id: 'cmxefqjr9003s0jw7n55ote0e', price: 700000 }, // آموزش تئوری موسیقی و سلفژ — 304000 قبلی
  ] },
  { key: 'c0-8', baseRate: 700000, source: 'سنجاق', url: 'https://sanjagh.pro/price/دوره-ساخت-مستند', dateNote: 'دی ۱۴۰۵' },
  { key: 'c2-0', baseRate: 4500000, source: 'سنجاق', url: 'https://sanjagh.pro/price/بنایی', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefqoto007g0jw7oabfhrl3', price: 700000 }, // دیوارچینی با آجر و بلوک — 2030000 قبلی
    { id: 'cmxefqow8007i0jw7t87zipgk', price: 500000 }, // چیدمان و نصب تیغه گچی — 1520000 قبلی
    { id: 'cmxefqoyt007k0jw7lt0inqb2', price: 250000 }, // بتن‌ریزی و کف‌سازی — 2530000 قبلی
    { id: 'cmxefqp1d007m0jw7irefedcd', price: 300000 }, // اندود گچ و سیمان — 1220000 قبلی
    { id: 'cmxefqp3x007o0jw7vmxlde02', price: 475000 }, // ساخت سقف و تیرآهن‌گذاری — 3040000 قبلی
    { id: 'cmxefqp92007s0jw7r5mt85qe', price: 250000 }, // نازک‌کاری و آماده‌سازی سطح — 1010000 قبلی
  ] },
  { key: 'c2-1', baseRate: 2880000, source: 'سنجاق', url: 'https://sanjagh.pro/price/کارگر-ساده', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefqpjb007z0jw7hgvadlo5', price: 420000 }, // تخریب و جمع‌سازی ضایعات — 1010000 قبلی
  ] },
  { key: 'c2-5', baseRate: 450000, source: 'سنجاق', url: 'https://sanjagh.pro/price/نقاشی-ساختمان', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefqrth009n0jw7t2gm8tcu', price: 200000 }, // زیرسازی و سمباده سطح — 152000 قبلی
    { id: 'cmxefqrw1009p0jw7b99akz8c', price: 350000 }, // رنگ روغنی درب و پنجره — 203000 قبلی
    { id: 'cmxefqrym009r0jw7236z8nbg', price: 300000 }, // رنگ پلاستیک دیوار — 182000 قبلی
    { id: 'cmxefqs6b009x0jw7ciiwgvvn', price: 250000 }, // پر کردن ترک و درز — 122000 قبلی
  ] },
  { key: 'c2-6', baseRate: 2000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/پتینه-کاری', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefqse000a20jw7k6xs6iex', price: 400000 }, // زیرکاری گچ و پرایمر — 253000 قبلی
    { id: 'cmxefqsgl00a40jw789264rd2', price: 1000000 }, // اجرای پتینه دیوار — 456000 قبلی
    { id: 'cmxefqsj500a60jw7wrtjjzny', price: 1800000 }, // اجرای پتینه سقف و کارتل — 405000 قبلی
    { id: 'cmxefqsoe00aa0jw71culjkmb', price: 2000000 }, // اجرای طرح و پتینه تخصصی — 557000 قبلی
    { id: 'cmxefqsqy00ac0jw76m9xciy0', price: 450000 }, // رنگ‌آمیزی کناف و گره — 354000 قبلی
  ] },
  { key: 'c2-7', baseRate: 1500000, source: 'سنجاق', url: 'https://sanjagh.pro/price/نصب-کاشی-و-سرامیک', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefqsyo00ah0jw7yed2g2x9', price: 700000 }, // کاشی‌کاری دیوار سرویس — 203000 قبلی
    { id: 'cmxefqt1800aj0jw77ohh8n0j', price: 700000 }, // سرامیک‌کاری کف — 223000 قبلی
    { id: 'cmxefqt3t00al0jw7j8s8blut', price: 1500000 }, // اجرای اسلیت و آبنما — 182000 قبلی
  ] },
  { key: 'c2-8', baseRate: 6500000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D9%86%D8%B5%D8%A8-%DA%A9%D9%88%D9%84%D8%B1-%DA%AF%D8%A7%D8%B2%DB%8C', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefqtj700aw0jw732tygg29', price: 6500000 }, // نصب یونیت داخلی و خارجی — 1820000 قبلی
    { id: 'cmxefqtls00ay0jw70gdg7a4f', price: 1290000 }, // سیم‌کشی و پایه‌گذاری یونیت — 1220000 قبلی
    { id: 'cmxefqtod00b00jw7694md5ao', price: 17000000 }, // شارژ گاز و تست نشتی — 1010000 قبلی
    { id: 'cmxefqtqx00b20jw74f9wy7fv', price: 3500000 }, // سرویس سالانه و شستشوی فیلتر — 810000 قبلی
    { id: 'cmxefqtth00b40jw76z5e0bfe', price: 4000000 }, // وکیوم و تأیید عملکرد سرمایی — 709000 قبلی
    { id: 'cmxefqtw200b60jw7hjm86iry', price: 700000 }, // لوله‌کشی فریون و درین — 1010000 قبلی
    { id: 'cmxefqtym00b80jw7qz3mfbp7', price: 2700000 }, // تعمیر برد و قطعات کولر — 1520000 قبلی
    { id: 'cmxefqu1700ba0jw7mhihvh9e', price: 1290000 }, // نصب پایه و حفاظ خارجی — 608000 قبلی
  ] },
  { key: 'c3-0', baseRate: 2760000, source: 'سنجاق', url: 'https://sanjagh.pro/price/نظافت-منزل', dateNote: 'دی ۱۴۰۵' },
  { key: 'c3-1', baseRate: 2760000, source: 'سنجاق', url: 'https://sanjagh.pro/price/نظافت-شرکت-و-محل-کار', dateNote: 'دی ۱۴۰۵' },
  { key: 'c3-3', baseRate: 300000, source: 'سنجاق', url: 'https://sanjagh.pro/price/قالیشویی', dateNote: 'دی ۱۴۰۵' },
  { key: 'c3-4', baseRate: 140000, source: 'سنجاق', url: 'https://sanjagh.pro/price/قالیشویی', dateNote: 'دی ۱۴۰۵' },
  { key: 'c3-5', baseRate: 100000, source: 'سنجاق', url: 'https://sanjagh.pro/price/قالیشویی', dateNote: 'دی ۱۴۰۵' },
  { key: 'c3-6', baseRate: 3200000, source: 'سنجاق', url: 'https://sanjagh.pro/price/مبل-شویی', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefqxj300dt0jw708wev8x6', price: 80000 }, // شستشوی کوسن و روکش — 203000 قبلی
  ] },
  { key: 'c3-7', baseRate: 290000, source: 'سنجاق', url: 'https://sanjagh.pro/price/نماشویی-با-راپل', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefqy1200e60jw7kz70c5lr', price: 130000 }, // شستشوی نمای بیرونی طبقه — 30000 قبلی
  ] },
  { key: 'c4-0', baseRate: 2000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/باربری-و-اتوبار', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefqygg00eh0jw7h380ayjo', price: 2000000 }, // حمل بار داخل شهر با نیسان — 810000 قبلی
    { id: 'cmxefqyj000ej0jw7caj1c9ex', price: 1600000 }, // بارگیری و آماده‌سازی بار — 405000 قبلی
    { id: 'cmxefqyll00el0jw7aog06uw2', price: 1600000 }, // تخلیه بار در مقصد — 405000 قبلی
    { id: 'cmxefqyta00er0jw7wdtc92qj', price: 1500000 }, // حمل بار از بازار و انبار — 608000 قبلی
  ] },
  { key: 'c4-1', baseRate: 6350000, source: 'سنجاق', url: 'https://sanjagh.pro/price/باربری-و-اتوبار', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefqz0y00eu0jw7buzn3sa9', price: 4500000 }, // حمل اسباب با کامیونت — 1220000 قبلی
    { id: 'cmxefqz3i00ew0jw7qyh0sai5', price: 6350000 }, // حمل اسباب با خاور — 1820000 قبلی
    { id: 'cmxefqz6200ey0jw7jcozj5t4', price: 2000000 }, // بسته‌بندی و کارتنی وسایل — 810000 قبلی
    { id: 'cmxefqz8n00f00jw7jxorht4o', price: 2000000 }, // بارگیری و مهار لوازم سنگین — 1010000 قبلی
    { id: 'cmxefqzb700f20jw78netwlti', price: 2000000 }, // تخلیه و چیدمان در منزل جدید — 911000 قبلی
    { id: 'cmxefqzgg00f60jw73grnwbt5', price: 700000 }, // مسیر بین‌شهری کیلومتری — 1520000 قبلی
  ] },
  { key: 'c4-2', baseRate: 2000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/کارگر-اسباب-کشی', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefqzlk00f90jw7rtine8it', price: 2000000 }, // حمل جعبه و کارتن به خودرو — 709000 قبلی
    { id: 'cmxefqzo500fb0jw78k93pzf3', price: 2000000 }, // حمل لوازم سنگین و یخچال — 911000 قبلی
    { id: 'cmxefqzqp00fd0jw7ib1lwv8g', price: 2000000 }, // جابه‌جایی اسباب در پله — 810000 قبلی
    { id: 'cmxefqzt900ff0jw7imx1oqgb', price: 2000000 }, // بسته‌بندی لوازم شکستنی — 608000 قبلی
    { id: 'cmxefqzvu00fh0jw7h1rqii9i', price: 2000000 }, // تخلیه و چیدمان در مقصد — 709000 قبلی
  ] },
  { key: 'c4-3', baseRate: 6350000, source: 'سنجاق', url: 'https://sanjagh.pro/price/باربری-و-اتوبار', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefr03j00fm0jw7f4852jfn', price: 2000000 }, // بسته‌بندی کامل وسایل — 1520000 قبلی
    { id: 'cmxefr06300fo0jw76p0qtydb', price: 4500000 }, // حمل و بارگیری با خودرو — 1220000 قبلی
    { id: 'cmxefr08n00fq0jw7885yjvx7', price: 2000000 }, // تخلیه و چیدمان منزل جدید — 1010000 قبلی
    { id: 'cmxefr0b800fs0jw7rwiww4xa', price: 2000000 }, // بسته‌بندی لوازم شکستنی — 810000 قبلی
  ] },
  { key: 'c5-2', baseRate: 1500000, source: 'سنجاق', url: 'https://sanjagh.pro/price/تعویض-روغن-و-فیلتر-ماشین', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefr2ds00ha0jw75sqids36', price: 1500000 }, // تعویض روغن موتور و فیلتر — 810000 قبلی
    { id: 'cmxefr2gc00hc0jw7bzr9h2rh', price: 400000 }, // بررسی و تعویض فیلتر هوا — 405000 قبلی
    { id: 'cmxefr2iw00he0jw7ybo9qi5o', price: 1000000 }, // بررسی و تنظیم باتری — 304000 قبلی
    { id: 'cmxefr2lg00hg0jw7ea6otm2v', price: 1000000 }, // بررسی لنت و سیستم ترمز — 506000 قبلی
    { id: 'cmxefr2o100hi0jw7hct8qjsf', price: 730000 }, // تنظیم باد و بالانس چرخ‌ها — 405000 قبلی
    { id: 'cmxefr2t600hm0jw7p8qbtebq', price: 800000 }, // عیب‌یابی با دستگاه دیاگ — 709000 قبلی
  ] },
  { key: 'c5-3', baseRate: 2880000, source: 'سنجاق', url: 'https://sanjagh.pro/price/حمل-خودرو-و-یدک-کش', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefr30v00hr0jw7g8ozx2rt', price: 1150000 }, // حمل خودرو خراب تا تعمیرگاه — 911000 قبلی
    { id: 'cmxefr33f00ht0jw7lmsx52af', price: 580000 }, // روشن کردن خودرو در جا — 405000 قبلی
    { id: 'cmxefr35z00hv0jw70pjfc43c', price: 960000 }, // تعویض لاستیک در محل — 506000 قبلی
    { id: 'cmxefr3b300hz0jw7eb2ntejq', price: 1150000 }, // حمل خودرو تا خلافی و پارک — 810000 قبلی
  ] },
  { key: 'c5-5', baseRate: 6000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/کارشناس-خودرو', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefr43a00ij0jw7d5b5bs7c', price: 6000000 }, // کارشناسی رنگ و بدنه — 810000 قبلی
    { id: 'cmxefr45v00il0jw7hee2b8te', price: 2250000 }, // تست دیاگ و موتور — 911000 قبلی
    { id: 'cmxefr4az00ip0jw7bs1px255', price: 1500000 }, // کارشناسی شاسی و تصادف — 1010000 قبلی
    { id: 'cmxefr4g400it0jw7ll2koj8k', price: 950000 }, // گزارش مکتوب کارشناسی — 405000 قبلی
  ] },
  { key: 'c7-2', baseRate: 17500000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D9%BE%DA%A9%DB%8C%D8%AC-%D8%B2%DB%8C%D8%A8%D8%A7%DB%8C%DB%8C-%D8%B9%D8%B1%D9%88%D8%B3', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefr97u00mb0jw7sa75u4kb', price: 17500000 }, // آرایش کامل عروس (میکاپ و مو) — 3440000 قبلی
    { id: 'cmxefr9ae00md0jw7jijdl6pq', price: 3000000 }, // شنیو و ست موی عروس — 2230000 قبلی
    { id: 'cmxefr9cz00mf0jw7lhzl59xm', price: 6000000 }, // میکاپ مجلسی کامل صورت — 1620000 قبلی
    { id: 'cmxefr9fj00mh0jw7fjt753h7', price: 3000000 }, // ست موی مجلسی — 1110000 قبلی
    { id: 'cmxefr9i300mj0jw7iyzcvept', price: 4000000 }, // آرایش خانواده عروس (هر نفر) — 911000 قبلی
    { id: 'cmxefr9n700mn0jw7l19b14qm', price: 400000 }, // وکس و فرم‌دهی ابرو — 760000 قبلی
    { id: 'cmxefr9pr00mp0jw7ggkof3w1', price: 1000000 }, // مانیکور و پدیکور عروس — 1220000 قبلی
    { id: 'cmxefr9sc00mr0jw7um26utme', price: 500000 }, // لاک و مراقبت کوتیکول — 760000 قبلی
  ] },
  { key: 'c8-0', baseRate: 35000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/طراحی-سایت', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefra0000mw0jw7z33rp345', price: 15000000 }, // طراحی رابط و تجربه کاربری (UI/UX) — 30380000 قبلی
    { id: 'cmxefra5500n00jw7j3j22y30', price: 55000000 }, // توسعه فرانت‌اند واکنش‌گرا — 35440000 قبلی
    { id: 'cmxefra7q00n20jw7i33vlzts', price: 70000000 }, // توسعه بک‌اند و پنل مدیریت — 40510000 قبلی
    { id: 'cmxefraaa00n40jw7325g8x0t', price: 1500000 }, // راه‌اندازی هاست، دامنه و ایمیل سازمانی — 18230000 قبلی
    { id: 'cmxefrahz00na0jw781ukezd3', price: 9900000 }, // بهینه‌سازی سرعت بارگذاری صفحات — 22280000 قبلی
    { id: 'cmxefran300nc0jw7hrqs5t1u', price: 700000 }, // درج محتوای اولیه شرکت در سایت — 18230000 قبلی
    { id: 'cmxefrapn00ne0jw76p6iturb', price: 1700000 }, // آموزش پنل مدیریت و تحویل مستندات — 19240000 قبلی
    { id: 'cmxefras800ng0jw720afalwm', price: 10000000 }, // پشتیبانی یک‌ماهه پس از تحویل — 20250000 قبلی
  ] },
  { key: 'c8-1', baseRate: 45000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/طراحی-سایت', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefraxf00nj0jw7w3z84waa', price: 15000000 }, // طراحی UI/UX صفحات فروشگاه — 32410000 قبلی
    { id: 'cmxefrbhx00nz0jw7banf9vrm', price: 9900000 }, // امنیت و بهینه‌سازی سرعت فروشگاه — 24300000 قبلی
    { id: 'cmxefrbkh00o10jw7e1l4g8pl', price: 10000000 }, // آموزش مدیریت و پشتیبانی یک‌ماهه — 20250000 قبلی
  ] },
  { key: 'c8-2', baseRate: 125000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/ساخت-اپلیکیشن', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefrbpt00o40jw7rjfu2hqk', price: 25000000 }, // طراحی UI/UX اختصاصی اپلیکیشن — 40510000 قبلی
    { id: 'cmxefrbsd00o60jw7o57cq8lp', price: 100000000 }, // توسعه نسخه اندروید — 55700000 قبلی
    { id: 'cmxefrbux00o80jw76gt381ri', price: 125000000 }, // توسعه نسخه iOS — 60760000 قبلی
    { id: 'cmxefrbxh00oa0jw76irzqilk', price: 70000000 }, // طراحی و پیاده‌سازی بک‌اند و API — 50640000 قبلی
    { id: 'cmxefrc7q00oi0jw7iyye7xbg', price: 1600000 }, // تست و رفع اشکال نهایی — 28360000 قبلی
  ] },
  { key: 'c8-3', baseRate: 5500000, source: 'سنجاق', url: 'https://sanjagh.pro/price/طراحی-لوگو', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefrcn400ot0jw7dnnw8mii', price: 5000000 }, // طراحی نهایی لوگو همراه با اصلاحات — 12150000 قبلی
    { id: 'cmxefrcpp00ov0jw75ioyx7i6', price: 5000000 }, // طراحی لوگوتایپ فارسی و لاتین — 9110000 قبلی
    { id: 'cmxefrcut00oz0jw7klqouo9p', price: 2150000 }, // طراحی کارت ویزیت و سربرگ — 7090000 قبلی
  ] },
  { key: 'c8-4', baseRate: 50000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/سئو', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefrdcr00pc0jw7wf9avzh0', price: 25000000 }, // بهینه‌سازی تکنیکال سرعت و ساختار — 20250000 قبلی
    { id: 'cmxefrdfb00pe0jw7n0rup0fe', price: 25000000 }, // بهینه‌سازی صفحات کلیدی (On-Page) — 18230000 قبلی
    { id: 'cmxefrdhv00pg0jw7fa33ozr6', price: 30000000 }, // تولید محتوای بهینه ماهانه — 25320000 قبلی
  ] },
  { key: 'c8-5', baseRate: 2000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/سئو', dateNote: '۳ دی ۱۴۰۵' },
  { key: 'c8-6', baseRate: 25000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/تولید-محتوای-شبکه-های-اجتماعی-۱', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefrekc00q80jw7gd301gao', price: 15000000 }, // تدوین تقویم محتوایی ماهانه — 6080000 قبلی
    { id: 'cmxefremw00qa0jw7zyci1kn2', price: 2000000 }, // تولید ۱۲ پست گرافیکی اختصاصی — 9110000 قبلی
    { id: 'cmxefreph00qc0jw7yj58z75x', price: 4000000 }, // طراحی و ادیت ۴ ویدیوی کوتاه (ریلز) — 12150000 قبلی
    { id: 'cmxefres100qe0jw76ddnmlkj', price: 500000 }, // نگارش کپشن‌های فروش‌محور — 4050000 قبلی
    { id: 'cmxefrex500qi0jw7c6iu3bf6', price: 50000000 }, // اجرای کمپین تبلیغاتی اینستاگرام — 15190000 قبلی
  ] },
  { key: 'c8-7', baseRate: 1000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/تولید-محتوای-سایت', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefrf9z00qr0jw7surqefsd', price: 1000000 }, // نگارش مقاله سئو شده ۱۰۰۰ کلمه — 506000 قبلی
    { id: 'cmxefrfhn00qx0jw7tooijh0o', price: 40000 }, // ویرایش و اصلاح نگارشی متن — 182000 قبلی
  ] },
  { key: 'cpc-3', baseRate: 1000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/تعمیر-لپ-تاپ', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefsbj201e90jw71ykcymf8', price: 1000000 }, // بررسی و رفع ایرادات نرم‌افزاری — 400000 قبلی
    { id: 'cmxefsblm01eb0jw7rgadhmfv', price: 1000000 }, // عیب‌یابی سخت‌افزار — 500000 قبلی
    { id: 'cmxefsbtb01eh0jw7xq584r8k', price: 1250000 }, // پاک‌سازی و خنک‌کاری — 300000 قبلی
    { id: 'cmxefsbvw01ej0jw74yewbro6', price: 1250000 }, // تعویض خمیر سیلیکون — 350000 قبلی
    { id: 'cmxefsc1001en0jw727r05agk', price: 800000 }, // رفع مشکل صدای فن — 250000 قبلی
  ] },
  { key: 'cpc-4', baseRate: 260000, source: 'سنجاق', url: 'https://sanjagh.pro/price/تعمیر-لپ-تاپ', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefsc6501eq0jw7inc4vz8z', price: 260000 }, // نصب برنامه‌های کاربردی — 300000 قبلی
    { id: 'cmxefscgf01ey0jw7dukkmomu', price: 490000 }, // نصب نرم‌افزار مهندسی (اتوکد و…) — 500000 قبلی
  ] },
  { key: 'cpc-5', baseRate: 490000, source: 'سنجاق', url: 'https://sanjagh.pro/price/نصب-ویندوز-و-نرم-افزار', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefscqo01f50jw7eoghfff0', price: 490000 }, // نصب برنامه‌های تخصصی — 500000 قبلی
  ] },
  { key: 'cpc-7', baseRate: 1000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/تعمیر-لپ-تاپ', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefsdvq01fz0jw7zni5dhkj', price: 1000000 }, // نصب رم — 200000 قبلی
    { id: 'cmxefsdya01g10jw7r4nh6em4', price: 1000000 }, // نصب SSD و انتقال سیستم‌عامل — 400000 قبلی
    { id: 'cmxefse0v01g30jw7d0d2tik4', price: 2900000 }, // تعویض CPU — 450000 قبلی
    { id: 'cmxefse3g01g50jw79970jom6', price: 1000000 }, // نصب کارت گرافیک — 300000 قبلی
    { id: 'cmxefse6001g70jw7dxxe3dh5', price: 1250000 }, // پاک‌سازی و خنک‌کاری کامل — 250000 قبلی
  ] },
  { key: 'cpc-8', baseRate: 4000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/تعمیر-لپ-تاپ', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefsegf01ge0jw7w4dv27sx', price: 2000000 }, // تعویض صفحه‌نمایش — 800000 قبلی
    { id: 'cmxefseiz01gg0jw7qyw0nx87', price: 1600000 }, // تعویض کیبورد — 500000 قبلی
    { id: 'cmxefselk01gi0jw7uy50ia83', price: 2000000 }, // تعمیر مادربرد (برد) — 1200000 قبلی
    { id: 'cmxefseo401gk0jw7of3olhjn', price: 780000 }, // تعویض فن و سیستم خنک‌کننده — 400000 قبلی
    { id: 'cmxefseqo01gm0jw7reab50n4', price: 1000000 }, // تعمیر شارژر و سوکت برق — 350000 قبلی
    { id: 'cmxefset901go0jw7sj3erzkw', price: 1500000 }, // تعویض لولا و بدنه — 450000 قبلی
  ] },
  { key: 'cpc-9', baseRate: 7500000, source: 'سنجاق', url: 'https://sanjagh.pro/price/تعمیر-لپ-تاپ', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefsf0y01gt0jw7nya5gh50', price: 1150000 }, // بازیابی فایل‌های حذف‌شده — 600000 قبلی
    { id: 'cmxefsf3j01gv0jw76a3dz10b', price: 3000000 }, // ریکاوری هارد منطقی — 1200000 قبلی
    { id: 'cmxefsfb801h10jw7mldqz692', price: 2000000 }, // تحلیل هارد آسیب فیزیکی (کارشناسی) — 800000 قبلی
  ] },
  { key: 'c9-0', baseRate: 4250000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D9%85%D8%B4%D8%A7%D9%88%D8%B1%D9%87-%D8%AD%D9%82%D9%88%D9%82%DB%8C', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefrfrw00r40jw774j7spjn', price: 4250000 }, // جلسه مشاوره حضوری حقوقی — 1520000 قبلی
  ] },
  { key: 'c9-1', baseRate: 5000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D9%85%D8%B4%D8%A7%D9%88%D8%B1%D9%87-%D9%85%D8%A7%D9%84%DB%8C%D8%A7%D8%AA%DB%8C', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefrghi00rn0jw7mafmv7dz', price: 5000000 }, // جلسه مشاوره مالی و مالیاتی — 1820000 قبلی
  ] },
  { key: 'c9-3', baseRate: 2530000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D9%85%D8%B4%D8%A7%D9%88%D8%B1%D9%87-%D8%B1%D8%A7%D9%87-%D8%A7%D9%86%D8%AF%D8%A7%D8%B2%DB%8C-%DA%A9%D8%B3%D8%A8-%D9%88-%DA%A9%D8%A7%D8%B1', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefrhuo00sn0jw71hguhh4p', price: 2530000 }, // جلسه مشاوره استراتژی کسب‌وکار — 2030000 قبلی
  ] },
  { key: 'c10-1', baseRate: 6000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/عکاسی-تولد-و-مراسم', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefrjzl00u80jw7kml1z8dd', price: 4500000 }, // عکاسی ساعتی مراسم عقد — 1520000 قبلی
    { id: 'cmxefrk2600ua0jw7hmtcg75b', price: 5000000 }, // عکاسی پرتره در استودیو — 1220000 قبلی
    { id: 'cmxefrk4q00uc0jw7rt2vnwxy', price: 5000000 }, // عکاسی پرتره خارج از فضای بسته — 1320000 قبلی
  ] },
  { key: 'c10-2', baseRate: 18500000, source: 'سنجاق', url: 'https://sanjagh.pro/price/فیلم-برداری-مراسم', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefrkmo00up0jw7k4hgh8bp', price: 5500000 }, // فیلمبرداری فول‌اچ‌دی با چند دوربین — 7090000 قبلی
    { id: 'cmxefrkp800ur0jw7a2hqcfpm', price: 15000000 }, // فیلمبرداری هوایی با پهپاد — 5060000 قبلی
    { id: 'cmxefrkrs00ut0jw7qmdypqld', price: 5500000 }, // ثبت کامل آیین‌ها و سخنرانی‌ها — 4050000 قبلی
  ] },
  { key: 'c10-4', baseRate: 50000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/گل-آرایی', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefrmep00vz0jw7t3xho5ms', price: 15000000 }, // تزئین ماشین عروس — 4050000 قبلی
    { id: 'cmxefrmha00w10jw71tppdbb0', price: 10000000 }, // طراحی و ساخت بک‌دراپ سفارشی — 9110000 قبلی
    { id: 'cmxefrmoy00w70jw716qf23ui', price: 1100000 }, // بازدید و طراحی پیش از مراسم — 3240000 قبلی
  ] },
  { key: 'c10-5', baseRate: 20000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/دی-جی', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefrmu300wa0jw718v833xb', price: 6000000 }, // سیستم صوت و بلندگوی مجهز — 3040000 قبلی
    { id: 'cmxefrmwn00wc0jw73rhfgwlc', price: 3500000 }, // دی‌جی حرفه‌ای برای کل مراسم — 4560000 قبلی
  ] },
  { key: 'c10-6', baseRate: 3910000, source: 'سنجاق', url: 'https://sanjagh.pro/price/پذیرایی', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefrnjq00wt0jw722bf6eav', price: 3910000 }, // مهماندار آموزش‌دیده (هر شیفت) — 557000 قبلی
    { id: 'cmxefrnma00wv0jw7fpiga7cs', price: 460000 }, // پذیرش و راهنمایی مهمانان — 304000 قبلی
    { id: 'cmxefrnou00wx0jw7obv0hqm5', price: 350000 }, // سرو چای و پذیرایی میهمانان — 253000 قبلی
    { id: 'cmxefrnwj00x30jw7vy0cm6zc', price: 350000 }, // نظافت میزها در طول مراسم — 152000 قبلی
    { id: 'cmxefrnz300x50jw7tpxvquxj', price: 350000 }, // جمع‌آوری و نظافت پس از مراسم — 405000 قبلی
  ] },
  { key: 'c11-0', baseRate: 1000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/تعمیر-یخچال', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefro9c00xc0jw7a7icem21', price: 520000 }, // اعزام تعمیرکار به محل — 253000 قبلی
    { id: 'cmxefrobw00xe0jw7vo5mdc14', price: 800000 }, // عیب‌یابی حضوری دستگاه — 304000 قبلی
  ] },
  { key: 'c11-1', baseRate: 4600000, source: 'سنجاق', url: 'https://sanjagh.pro/price/تعمیر-یخچال', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefrora00xp0jw70fdt86at', price: 1720000 }, // تعویض ترموستات یخچال — 709000 قبلی
    { id: 'cmxefrotu00xr0jw7zzicvqi0', price: 2880000 }, // رفع نشتی مسیر گاز — 810000 قبلی
    { id: 'cmxefrowe00xt0jw7188c8wvz', price: 1720000 }, // تعویض فن و موتور یخچال — 1010000 قبلی
    { id: 'cmxefroyy00xv0jw7djryhy5j', price: 4600000 }, // تعمیر برد الکترونیکی یخچال — 962000 قبلی
    { id: 'cmxefrp1i00xx0jw7kj474xq3', price: 2300000 }, // تعویض لاستیک درب و آب‌بند — 304000 قبلی
  ] },
  { key: 'c11-2', baseRate: 5000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/سرویس-و-تعمیر-ماشین-ظرفشویی', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefrpee00y60jw774n8tiyo', price: 1720000 }, // تعویض المنت و ترموستات — 911000 قبلی
    { id: 'cmxefrpgy00y80jw7y21yq3ap', price: 5000000 }, // تعمیر و تعویض برد الکترونیکی — 1520000 قبلی
    { id: 'cmxefrpjj00ya0jw7j6wyuflp', price: 1720000 }, // تعویض پمپ تخلیه آب — 810000 قبلی
    { id: 'cmxefrpon00ye0jw7jmqugrc3', price: 3790000 }, // تعویض بلبرینگ مخزن — 1720000 قبلی
    { id: 'cmxefrpr800yg0jw7dg6vlxmr', price: 4350000 }, // تعمیر موتور و سیستم چرخش — 1220000 قبلی
    { id: 'cmxefrpts00yi0jw7q9ffvceb', price: 2100000 }, // رفع خطاهای نمایشگر و برنامه‌ها — 709000 قبلی
    { id: 'cmxefrpwd00yk0jw730gi2okf', price: 3790000 }, // تعویض یاتاقان و کاسه‌نمد — 1420000 قبلی
  ] },
  { key: 'c11-4', baseRate: 2500000, source: 'سنجاق', url: 'https://sanjagh.pro/price/تعمیر-جاروبرقی', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefrqra00z60jw7uy725cyo', price: 2500000 }, // تعمیر موتور جاروبرقی — 557000 قبلی
    { id: 'cmxefrqtv00z80jw7k01v39om', price: 1200000 }, // تعویض کربن و بلبرینگ موتور — 304000 قبلی
    { id: 'cmxefrqwf00za0jw71ouvjhy2', price: 400000 }, // رفع مشکل مکش و خرطومی — 203000 قبلی
  ] },
  { key: 'c12-1', baseRate: 500000, source: 'سنجاق', url: 'https://sanjagh.pro/price/محوطه-سازی-فضای-سبز', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefrs9d010a0jw7qqt0x0pg', price: 500000 }, // کاشت چمن رول (هر متر مربع) — 182000 قبلی
    { id: 'cmxefrsby010c0jw7qx0qnu2q', price: 500000 }, // کاشت بذر چمن و پوشش خاک — 91000 قبلی
    { id: 'cmxefrsei010e0jw7d7hkln49', price: 320000 }, // کوددهی و تقویت ریشه — 61000 قبلی
  ] },
  { key: 'c13-0', baseRate: 1720000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D8%A2%D8%B1%D8%A7%DB%8C%D8%B4-%D8%AD%DB%8C%D9%88%D8%A7%D9%86%D8%A7%D8%AA-%D8%AE%D8%A7%D9%86%DA%AF%DB%8C', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefrtwp011h0jw7np4789s6', price: 1090000 }, // شستشو با شامپو مخصوص حیوان — 253000 قبلی
    { id: 'cmxefrtz9011j0jw7jtu9j8fr', price: 400000 }, // خشک‌کن و برس‌کشی کامل — 203000 قبلی
    { id: 'cmxefru1t011l0jw7h3nah2j8', price: 1720000 }, // کوتاهی و فرم‌دهی مو (گرومینگ) — 405000 قبلی
    { id: 'cmxefru4e011n0jw76wt3hx0q', price: 230000 }, // کوتاهی ناخن و تمیزکاری گوش — 152000 قبلی
  ] },
  { key: 'c13-1', baseRate: 700000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D9%85%D8%B9%D8%A7%DB%8C%D9%86%D9%87-%D9%88-%D8%AF%D8%B1%D9%85%D8%A7%D9%86-%D8%AD%DB%8C%D9%88%D8%A7%D9%86%D8%A7%D8%AA', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefruh9011w0jw7l72hgxjj', price: 700000 }, // ویزیت در منزل توسط دامپزشک — 1520000 قبلی
    { id: 'cmxefrujt011y0jw7gdnprcol', price: 550000 }, // معاینه کامل و ثبت پرونده سلامت — 1220000 قبلی
    { id: 'cmxefrume01200jw7q55ktfuu', price: 580000 }, // تزریقات و درمان سرپایی — 1820000 قبلی
    { id: 'cmxefruoy01220jw7r2wbwi8l', price: 2500000 }, // آزمایش خون و نمونه‌گیری در منزل — 2530000 قبلی
    { id: 'cmxefrurj01240jw7uisrxrnw', price: 750000 }, // پانسمان و درمان زخم — 1620000 قبلی
    { id: 'cmxefruu301260jw70y0rav7c', price: 2190000 }, // واکسیناسیون و صدور شناسنامه سلامت — 1010000 قبلی
    { id: 'cmxefruz9012a0jw71kxo60ri', price: 350000 }, // مشاوره تغذیه و دارودرمانی — 911000 قبلی
  ] },
  { key: 'c13-2', baseRate: 630000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D9%85%D8%B9%D8%A7%DB%8C%D9%86%D9%87-%D9%88-%D8%AF%D8%B1%D9%85%D8%A7%D9%86-%D8%AD%DB%8C%D9%88%D8%A7%D9%86%D8%A7%D8%AA', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefrv6y012f0jw7g654yvzd', price: 550000 }, // ویزیت و معاینه در کلینیک — 1010000 قبلی
    { id: 'cmxefrv9i012h0jw7d1iklj3b', price: 2190000 }, // واکسیناسیون و کارنامه سلامت — 810000 قبلی
    { id: 'cmxefrvc3012j0jw7l236xh20', price: 2500000 }, // آزمایشگاه و رادیولوژی — 2030000 قبلی
    { id: 'cmxefrvh8012n0jw74phlsoys', price: 11000000 }, // جراحی سرپایی و بخیه — 2840000 قبلی
    { id: 'cmxefrvmd012r0jw7qef2clk1', price: 750000 }, // پانسمان و تعویض پوشش زخم — 709000 قبلی
    { id: 'cmxefrvox012t0jw7r0eq2ljp', price: 1250000 }, // کارگذاری میکروچیپ شناسایی — 1520000 قبلی
    { id: 'cmxefrvri012v0jw7rgv2fj5a', price: 350000 }, // مشاوره رفتار و تغذیه دامپزشکی — 911000 قبلی
  ] },
  { key: 'c13-3', baseRate: 1150000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D9%86%DA%AF%D9%87%D8%AF%D8%A7%D8%B1%DB%8C-%D8%AD%DB%8C%D9%88%D8%A7%D9%86%D8%A7%D8%AA-%D8%AE%D8%A7%D9%86%DA%AF%DB%8C', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefrvz701300jw7cctv8ixc', price: 1000000 }, // سیتینگ شبانه در منزل شما — 304000 قبلی
  ] },
  { key: 'c14-0', baseRate: 350000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D8%AA%D8%B1%D8%AC%D9%85%D9%87-%D9%85%D8%AA%D9%86-%D8%A7%D9%86%DA%AF%D9%84%DB%8C%D8%B3%DB%8C', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefrwjq013f0jw7bp3pk1rn', price: 80000 }, // ترجمه فارسی به انگلیسی — 122000 قبلی
    { id: 'cmxefrwma013h0jw7jffwzgmg', price: 80000 }, // ترجمه انگلیسی به فارسی — 111000 قبلی
    { id: 'cmxefrwov013j0jw79xthx09l', price: 120000 }, // ترجمه متون تخصصی و فنی — 182000 قبلی
    { id: 'cmxefrwrf013l0jw7qbtqodgx', price: 90000 }, // ویرایش و بازخوانی ترجمه — 91000 قبلی
  ] },
  { key: 'c14-2', baseRate: 60000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D8%AA%D8%A7%DB%8C%D9%BE-%D9%88-%D8%B5%D9%81%D8%AD%D9%87-%D8%A8%D9%86%D8%AF%DB%8C', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefrxtx014d0jw7euhjl46a', price: 40000 }, // تایپ فارسی ساده — 12000 قبلی
    { id: 'cmxefrxwi014f0jw7klznfe43', price: 50000 }, // تایپ انگلیسی — 15000 قبلی
    { id: 'cmxefry1m014h0jw7mkzie3og', price: 60000 }, // تایپ با فرمول ریاضی — 30000 قبلی
    { id: 'cmxefry46014j0jw7ynkgxojg', price: 50000 }, // تایپ جدول و نمودار — 25000 قبلی
    { id: 'cmxefry6s014l0jw7hg6m1n7d', price: 40000 }, // صفحه‌آرایی پایان‌نامه — 34000 قبلی
  ] },
  { key: 'c16-1', baseRate: 500000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%DA%A9%D9%84%D8%A7%D8%B3-%DB%8C%D9%88%DA%AF%D8%A7', dateNote: 'دی ۱۴۰۵' },
  { key: 'c16-2', baseRate: 1250000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D8%A8%D8%A7%D8%B4%DA%AF%D8%A7%D9%87-%D8%A8%D8%AF%D9%86%D8%B3%D8%A7%D8%B2%DB%8C-%D9%88-%D9%81%DB%8C%D8%AA%D9%86%D8%B3', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefs3tn018q0jw77r20urqs', price: 1250000 }, // برنامه غذایی کاهش وزن — 1520000 قبلی
    { id: 'cmxefs3w7018s0jw7mb39z6ta', price: 1250000 }, // برنامه غذایی حجم و عضله‌سازی — 1620000 قبلی
  ] },
  { key: 'c17-0', baseRate: 5000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/خدمات-آشپزی', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefs4jb01990jw7yr711a5q', price: 800000 }, // پخت غذای اصلی گرم — 608000 قبلی
    { id: 'cmxefs4w5019j0jw7bjuk9fd8', price: 5000000 }, // آشپز حرفه‌ای برای شب مهمانی — 1010000 قبلی
  ] },
  { key: 'c17-1', baseRate: 500000, source: 'سنجاق', url: 'https://sanjagh.pro/price/خدمات-آشپزی', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefs51a019m0jw7gpchsfxb', price: 800000 }, // پخت یک پرس غذای اصلی — 91000 قبلی
    { id: 'cmxefs53u019o0jw7yu0zfn67', price: 450000 }, // پخت خورشت با برنج — 122000 قبلی
  ] },
  { key: 'c17-2', baseRate: 1800000, source: 'سنجاق', url: 'https://sanjagh.pro/price/کیک-سفارشی', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefs5oe01a30jw788qwro0v', price: 1000000 }, // کیک تولد ساده هر کیلوگرم — 304000 قبلی
    { id: 'cmxefs5qy01a50jw7xdc7oz5f', price: 1800000 }, // کیک فوندانت تزیینی — 608000 قبلی
    { id: 'cmxefs5tj01a70jw7u69fiswp', price: 100000 }, // کاپ‌کیک و ماکرون — 456000 قبلی
  ] },
  { key: 'c18-1', baseRate: 30000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D8%B3%D8%A6%D9%88', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefs71601b30jw7qli6urap', price: 30000000 }, // نگارش توضیحات و سئوی محصول — 1520000 قبلی
  ] },
  { key: 'c18-2', baseRate: 5000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D8%B7%D8%B1%D8%A7%D8%AD%DB%8C-%DA%A9%D8%A7%D8%AA%D8%A7%D9%84%D9%88%DA%AF-%D9%88-%D8%A8%D8%B1%D9%88%D8%B4%D9%88%D8%B1', dateNote: '۳ دی ۱۴۰۵', details: [
    { id: 'cmxefs7gm01be0jw7xdl3kd9j', price: 1000000 }, // طراحی و چاپ بروشور تاشو — 1220000 قبلی
    { id: 'cmxefs7j601bg0jw7k602q26r', price: 5000000 }, // طراحی و چاپ کاتالوگ رنگی — 1720000 قبلی
    { id: 'cmxefs7lr01bi0jw7hz7pteei', price: 200000 }, // توزیع درب منازل منطقه‌ای — 810000 قبلی
    { id: 'cmxefs7qv01bm0jw736jpiaef', price: 200000 }, // پخش دست‌به‌دست در فضای عمومی — 608000 قبلی
  ] },
  { key: 'c19-1', baseRate: 600000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%DA%A9%D8%A7%D8%B1%D9%BE%D8%B1%D8%AF%D8%A7%D8%B2', dateNote: 'دی ۱۴۰۵' },
  { key: 'c19-2', baseRate: 500000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D8%AA%D8%B9%D9%85%DB%8C%D8%B1-%D9%84%D8%A8%D8%A7%D8%B3', dateNote: 'دی ۱۴۰۵', details: [
    { id: 'cmxefs9dw01ct0jw789wtqxlt', price: 400000 }, // تعویض زیپ کت و شلوار — 71000 قبلی
    { id: 'cmxefs9gh01cv0jw7lzjnzjvl', price: 400000 }, // کوچ و بزرگ کردن لباس — 253000 قبلی
    { id: 'cmxefs9j101cx0jw7xw19spbz', price: 300000 }, // ترمیم دوخت پاره‌شده — 66000 قبلی
    { id: 'cmxefs9qp01d10jw7g5auxkm1', price: 300000 }, // اصلاح قد شلوار و آستین — 81000 قبلی
    { id: 'cmxefs9ta01d30jw71xmvs66x', price: 400000 }, // دوخت پرده و رومبلی — 273000 قبلی
    { id: 'cmxefs9yf01d70jw75p4zifzc', price: 400000 }, // تعمیر لباس مجلسی و بادوزی — 203000 قبلی
  ] },
  { key: 'sws-windows', baseRate: 1270000, source: 'سنجاق', url: 'https://sanjagh.pro/price/تعمیر-لپ-تاپ', dateNote: '۳ دی ۱۴۰۵' },
  { key: 'sws-antivirus', baseRate: 520000, source: 'سنجاق', url: 'https://sanjagh.pro/price/تعمیر-لپ-تاپ', dateNote: '۳ دی ۱۴۰۵' },
  { key: 'sws-winserver', baseRate: 4500000, source: 'سنجاق', url: 'https://sanjagh.pro/price/نصب-و-راه-اندازی-شبکه', dateNote: '۳ دی ۱۴۰۵' },
  { key: 'sws-linux', baseRate: 2000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/تعمیر-لپ-تاپ', dateNote: '۳ دی ۱۴۰۵' },
  { key: 'sws-design', baseRate: 10000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/آموزش-فتوشاپ', dateNote: '۳ دی ۱۴۰۵' },
  { key: 'nc-gas-charge', baseRate: 17000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D8%B4%D8%A7%D8%B1%DA%98-%DA%A9%D9%88%D9%84%D8%B1-%DA%AF%D8%A7%D8%B2%DB%8C', dateNote: 'دی ۱۴۰۵' },
  { key: 'nc-package-service', baseRate: 4500000, source: 'سنجاق', url: 'https://sanjagh.pro/price/%D8%B3%D8%B1%D9%88%DB%8C%D8%B3-%D9%88-%D8%AA%D8%B9%D9%85%DB%8C%D8%B1-%D9%BE%DA%A9%DB%8C%D8%AC', dateNote: 'دی ۱۴۰۵' },
  { key: 'nc-floorsab', baseRate: 700000, source: 'سنجاق', url: 'https://sanjagh.pro/price/کفسابی', dateNote: 'دی ۱۴۰۵' },
  { key: 'nc-isogam', baseRate: 800000, source: 'سنجاق', url: 'https://sanjagh.pro/price/ایزوگام', dateNote: '۳ دی ۱۴۰۵' },
  { key: 'nc-spray', baseRate: 2000000, source: 'سنجاق', url: 'https://sanjagh.pro/price/سمپاشی-منازل-و-شرکت', dateNote: 'دی ۱۴۰۵' },
];

// جمع: 113 خدمت (93 با ریزجزئیات) + 304 ریزجزئیات — همه با ردیف زندهٔ سنجاق ۳ دی ۱۴۰۵
