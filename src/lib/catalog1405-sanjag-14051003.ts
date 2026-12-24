// ─── ریزجزئیات خدمات پرتقاضا — الگوبرداری مستقیم از جداول «قیمت میانهٔ بازار» سنجاق ──
// منبع: صفحات /price/<خدمت> در sanjagh.pro — آخرین به‌روزرسانی سایت سنجاق: ۳ دی ۱۴۰۵
// قاعدهٔ قیمت: سقف بازهٔ سنجاق (همان قاعدهٔ «سقف بازار تهران» تعرفهٔ ۱۴۰۵) با گردشده به ۵٬۰۰۰ تومان.
// در بوت‌استراپ (گام SANJAG_CATALOG_14051003) برای هر خدمت اعمال می‌شود؛ ریزجزئیات همنام دوباره ساخته نمی‌شود.

export interface ServiceSeedDetail {
  serviceKey: string;
  nameFa: string;
  nameEn: string;
  price: number; // تومان — سقف بازهٔ سنجاق ۱۴۰۵/۱۰/۰۳
}

export const SANJAG_DETAILS_14051003: ServiceSeedDetail[] = [
  // نظافت منزل — /price/نظافت-منزل
  { serviceKey: 't1405-s078', nameFa: 'نظافت ۴ ساعته (کل کار)', nameEn: '4-hour cleaning (per job)', price: 1500000 },
  { serviceKey: 't1405-s078', nameFa: 'نظافت ۶ ساعته (کل کار)', nameEn: '6-hour cleaning (per job)', price: 2070000 },
  { serviceKey: 't1405-s078', nameFa: 'نظافت ۸ ساعته (کل کار)', nameEn: '8-hour cleaning (per job)', price: 2760000 },
  { serviceKey: 't1405-s078', nameFa: 'هر ساعت اضافه‌کار نظافتچی', nameEn: 'Extra hour of cleaning', price: 345000 },
  { serviceKey: 't1405-s078', nameFa: 'شستن دیوار و سقف (هر متر)', nameEn: 'Wall & ceiling washing (per m²)', price: 95000 },
  { serviceKey: 't1405-s078', nameFa: 'شستن فرش ۴ تا ۱۲ متری', nameEn: 'Carpet washing (4–12 m²)', price: 1000000 },
  { serviceKey: 't1405-s078', nameFa: 'اتوکشی البسه (هر عدد)', nameEn: 'Ironing (per item)', price: 60000 },
  { serviceKey: 't1405-s078', nameFa: 'تمیز کردن لوستر (هر عدد)', nameEn: 'Chandelier cleaning (per unit)', price: 200000 },
  { serviceKey: 't1405-s078', nameFa: 'باز کردن و نصب پرده (هر عدد)', nameEn: 'Curtain removal & install (per unit)', price: 230000 },

  // نصب و سرویس پکیج و شوفاژ — /price/سرویس-و-تعمیر-پکیج
  { serviceKey: 't1405-s028', nameFa: 'سرویس کامل پکیج', nameEn: 'Full boiler service', price: 4500000 },
  { serviceKey: 't1405-s028', nameFa: 'اسیدشویی پکیج', nameEn: 'Boiler acid flush', price: 2000000 },
  { serviceKey: 't1405-s028', nameFa: 'هواگیری پکیج', nameEn: 'Boiler air bleeding', price: 600000 },
  { serviceKey: 't1405-s028', nameFa: 'تعویض فیلتر رسوب', nameEn: 'Sediment filter replacement', price: 700000 },
  { serviceKey: 't1405-s028', nameFa: 'تنظیم فشار و راه‌اندازی پمپ', nameEn: 'Pump pressure setup', price: 800000 },
  { serviceKey: 't1405-s028', nameFa: 'آب‌بندی دستگاه', nameEn: 'Device water sealing', price: 1500000 },
  { serviceKey: 't1405-s028', nameFa: 'تعویض قطعه (هر عدد)', nameEn: 'Part replacement (per item)', price: 1000000 },
  { serviceKey: 't1405-s028', nameFa: 'حداقل دستمزد و کارشناسی', nameEn: 'Minimum labor & assessment', price: 700000 },
  { serviceKey: 't1405-s028', nameFa: 'ایاب و ذهاب (هر سرویس)', nameEn: 'Travel fee (per visit)', price: 405000 },

  // لوله‌کشی آب و فاضلاب ساختمان — /price/لوله-کشی-ساختمان
  { serviceKey: 't1405-s027', nameFa: 'لوله‌کشی آب خرده‌کاری زیر ۱۰ متر', nameEn: 'Minor plumbing job (under 10 m)', price: 5000000 },
  { serviceKey: 't1405-s027', nameFa: 'لوله‌کشی تک‌لایه هر واحد', nameEn: 'Single-layer plumbing (per unit)', price: 27000000 },
  { serviceKey: 't1405-s027', nameFa: 'لوله‌کشی ۵ لایه با شوفاژ هر واحد', nameEn: '5-layer plumbing + radiator (per unit)', price: 35000000 },
  { serviceKey: 't1405-s027', nameFa: 'لوله‌کشی آب سرد و گرم (هر متر)', nameEn: 'Hot/cold water piping (per m)', price: 400000 },
  { serviceKey: 't1405-s027', nameFa: 'لوله‌کشی فاضلاب PVC (هر متر)', nameEn: 'PVC sewage piping (per m)', price: 380000 },
  { serviceKey: 't1405-s027', nameFa: 'لوله‌کشی گالوانیزه (هر متر)', nameEn: 'Galvanized piping (per m)', price: 700000 },
  { serviceKey: 't1405-s027', nameFa: 'گرمایش از کف (هر متر)', nameEn: 'Underfloor heating (per m)', price: 250000 },
  { serviceKey: 't1405-s027', nameFa: 'ساخت و نصب کلکتور', nameEn: 'Collector fabrication & install', price: 3000000 },
  { serviceKey: 't1405-s027', nameFa: 'سوراخ‌کاری عبور لوله (هر عدد)', nameEn: 'Pipe penetration drilling (per unit)', price: 490000 },

  // نصب کولر گازی (اسپلیت) — /price/نصب-کولر-گازی
  { serviceKey: 't1405-s029', nameFa: 'نصب کولر گازی ۱۲۰۰۰', nameEn: 'Split AC 12000 install', price: 4000000 },
  { serviceKey: 't1405-s029', nameFa: 'نصب کولر گازی ۱۸۰۰۰', nameEn: 'Split AC 18000 install', price: 4500000 },
  { serviceKey: 't1405-s029', nameFa: 'نصب کولر گازی ۲۴۰۰۰', nameEn: 'Split AC 24000 install', price: 5000000 },
  { serviceKey: 't1405-s029', nameFa: 'نصب کولر گازی ۴۵۰۰۰', nameEn: 'Split AC 45000 install', price: 6500000 },
  { serviceKey: 't1405-s029', nameFa: 'کابل‌کشی و لوله‌کشی با عایق (هر متر)', nameEn: 'Wiring & piping with insulation (per m)', price: 700000 },
  { serviceKey: 't1405-s029', nameFa: 'نصب پایه دیواری', nameEn: 'Wall bracket install', price: 1290000 },
  { serviceKey: 't1405-s029', nameFa: 'نصب پایه زمینی', nameEn: 'Floor stand install', price: 600000 },
  { serviceKey: 't1405-s029', nameFa: 'نصب شلنگ درین', nameEn: 'Drain hose install', price: 500000 },
  { serviceKey: 't1405-s029', nameFa: 'ایاب و ذهاب (هر سرویس)', nameEn: 'Travel fee (per visit)', price: 460000 },

  // برق‌کاری و خرده‌کاری برق — /price/برق-کاری (خدمت جدید سنجاق‌محور)
  { serviceKey: 't1405-s195', nameFa: 'رفع اتصالی در روز عادی (ساعتی)', nameEn: 'Fault fixing, weekday (hourly)', price: 1000000 },
  { serviceKey: 't1405-s195', nameFa: 'رفع اتصالی در روز تعطیل (ساعتی)', nameEn: 'Fault fixing, holiday (hourly)', price: 1200000 },
  { serviceKey: 't1405-s195', nameFa: 'نصب و سربندی لامپ و سرپیچ (هر عدد)', nameEn: 'Lamp & holder install (per unit)', price: 300000 },
  { serviceKey: 't1405-s195', nameFa: 'نصب چراغ و پنل روکار', nameEn: 'Surface light/panel install', price: 500000 },
  { serviceKey: 't1405-s195', nameFa: 'نصب لوستر LED تا ۴۰ شعله', nameEn: 'LED chandelier install (up to 40)', price: 1000000 },
  { serviceKey: 't1405-s195', nameFa: 'نصب لوستر ساده (هر شاخه)', nameEn: 'Simple chandelier install (per branch)', price: 500000 },
  { serviceKey: 't1405-s195', nameFa: 'عیب‌یابی و تعمیر لوستر', nameEn: 'Chandelier troubleshooting', price: 1000000 },
  { serviceKey: 't1405-s195', nameFa: 'نصب کلید و پریز روکار/توکار (هر عدد)', nameEn: 'Switch & socket install (per unit)', price: 200000 },
  { serviceKey: 't1405-s195', nameFa: 'نصب پریز شبکه', nameEn: 'Network socket install', price: 300000 },
  { serviceKey: 't1405-s195', nameFa: 'نصب کلید مینیاتوری تکفاز', nameEn: 'Single-phase MCB install', price: 350000 },
  { serviceKey: 't1405-s195', nameFa: 'نصب کلید مینیاتوری سه‌فاز', nameEn: 'Three-phase MCB install', price: 600000 },
  { serviceKey: 't1405-s195', nameFa: 'سیم‌کشی خرده‌کاری زیر ۲۰ متر (هر متر)', nameEn: 'Minor wiring under 20 m (per m)', price: 200000 },
  { serviceKey: 't1405-s195', nameFa: 'داکت‌کشی روکار (هر متر)', nameEn: 'Surface duct wiring (per m)', price: 150000 },
  { serviceKey: 't1405-s195', nameFa: 'نصب تابلو ۱ ردیفه ۱۲ فیدر', nameEn: '12-feeder panel install', price: 850000 },

  // سرویس کولر آبی — از جدول برق‌کاری سنجاق (خدمت جدید)
  { serviceKey: 't1405-s196', nameFa: 'سرویس کامل کولر آبی', nameEn: 'Full cooler service', price: 1500000 },
  { serviceKey: 't1405-s196', nameFa: 'نصب هواکش تا سایز ۱۲ بدون برشکاری', nameEn: 'Vent install up to size 12', price: 600000 },

  // نصب لوستر و روشنایی — از جدول برق‌کاری سنجاق (خدمت جدید)
  { serviceKey: 't1405-s197', nameFa: 'نصب لوستر LED تا ۴۰ شعله', nameEn: 'LED chandelier install (up to 40)', price: 1000000 },
  { serviceKey: 't1405-s197', nameFa: 'نصب لوستر ساده (هر شاخه)', nameEn: 'Simple chandelier install (per branch)', price: 500000 },
  { serviceKey: 't1405-s197', nameFa: 'عیب‌یابی و تعمیر لوستر', nameEn: 'Chandelier troubleshooting', price: 1000000 },
  { serviceKey: 't1405-s197', nameFa: 'نصب لامپ و سرپیچ (هر عدد)', nameEn: 'Lamp & holder install (per unit)', price: 300000 },

  // تعمیر یخچال و فریزر — /price/تعمیر-یخچال
  { serviceKey: 't1405-s072', nameFa: 'بازدید و عیب‌یابی', nameEn: 'Inspection & diagnosis', price: 800000 },
  { serviceKey: 't1405-s072', nameFa: 'تعمیر برد یخچال معمولی', nameEn: 'Standard fridge board repair', price: 3450000 },
  { serviceKey: 't1405-s072', nameFa: 'تعمیر برد یخچال ساید بای ساید', nameEn: 'Side-by-side board repair', price: 4600000 },
  { serviceKey: 't1405-s072', nameFa: 'تعویض کمپرسور', nameEn: 'Compressor replacement', price: 4600000 },
  { serviceKey: 't1405-s072', nameFa: 'رفع نشتی گاز', nameEn: 'Gas leak repair', price: 2900000 },
  { serviceKey: 't1405-s072', nameFa: 'تعویض ترموستات/تایمر/رله', nameEn: 'Thermostat/timer/relay replacement', price: 1720000 },
  { serviceKey: 't1405-s072', nameFa: 'تعویض لاستیک درب', nameEn: 'Door gasket replacement', price: 2300000 },
  { serviceKey: 't1405-s072', nameFa: 'تعویض المنت', nameEn: 'Element replacement', price: 2300000 },
  { serviceKey: 't1405-s072', nameFa: 'ایاب و ذهاب (هر سرویس)', nameEn: 'Travel fee (per visit)', price: 520000 },

  // آیفون تصویری و اینترکام — از جدول برق‌کاری سنجاق
  { serviceKey: 't1405-s046', nameFa: 'نصب و سربندی آیفون تصویری', nameEn: 'Video intercom install', price: 1500000 },
  { serviceKey: 't1405-s046', nameFa: 'تعمیر آیفون تصویری', nameEn: 'Video intercom repair', price: 1500000 },
  { serviceKey: 't1405-s046', nameFa: 'نصب و سربندی آیفون صوتی', nameEn: 'Audio intercom install', price: 1200000 },
  { serviceKey: 't1405-s046', nameFa: 'تعمیر آیفون صوتی', nameEn: 'Audio intercom repair', price: 1000000 },
  { serviceKey: 't1405-s046', nameFa: 'تعریف تگ درب‌بازکن (هر عدد)', nameEn: 'Door-opener tag setup (per unit)', price: 400000 },

  // نصب دوربین مداربسته — /price/نصب-دوربین-مداربسته
  { serviceKey: 't1405-s044', nameFa: 'نصب فیزیکی داخل تا ارتفاع ۳ متر', nameEn: 'Indoor install up to 3 m', price: 1200000 },
  { serviceKey: 't1405-s044', nameFa: 'راه‌اندازی و تنظیم نرم‌افزاری (داخل)', nameEn: 'Software setup (indoor)', price: 1500000 },
  { serviceKey: 't1405-s044', nameFa: 'نصب فیزیکی خارج تا ارتفاع ۶ متر', nameEn: 'Outdoor install up to 6 m', price: 1900000 },
  { serviceKey: 't1405-s044', nameFa: 'راه‌اندازی و تنظیم (خارج)', nameEn: 'Software setup (outdoor)', price: 2000000 },
  { serviceKey: 't1405-s044', nameFa: 'نصب دوربین چرخشی PTZ', nameEn: 'PTZ camera install', price: 2500000 },
  { serviceKey: 't1405-s044', nameFa: 'نصب و تنظیم دستگاه ضبط با هارد', nameEn: 'Recorder with HDD setup', price: 1500000 },
  { serviceKey: 't1405-s044', nameFa: 'نصب کاور و پایه استاندارد', nameEn: 'Cover & standard bracket install', price: 725000 },

  // اتوبار و باربری شهری — /price/باربری-و-اتوبار
  { serviceKey: 't1405-s054', nameFa: 'وانت بار داخل شهر (۲ ساعت)', nameEn: 'City pickup (2 h)', price: 1500000 },
  { serviceKey: 't1405-s054', nameFa: 'نیسان بار داخل شهر (۲ ساعت)', nameEn: 'City Nissan van (2 h)', price: 2000000 },
  { serviceKey: 't1405-s054', nameFa: 'کامیون روباز داخل شهر (۳ ساعت)', nameEn: 'City open truck (3 h)', price: 4000000 },
  { serviceKey: 't1405-s054', nameFa: 'کامیون مسقف داخل شهر (۳ ساعت)', nameEn: 'City covered truck (3 h)', price: 4500000 },
  { serviceKey: 't1405-s054', nameFa: 'کارگر حمل بار (۳ ساعت)', nameEn: 'Moving labor (3 h)', price: 1600000 },
  { serviceKey: 't1405-s054', nameFa: 'هر ساعت اضافه کارگر حمل بار', nameEn: 'Extra labor hour', price: 500000 },
  { serviceKey: 't1405-s054', nameFa: 'حمل وسایل حجیم (هر طبقه)', nameEn: 'Bulky item carry (per floor)', price: 300000 },

  // وانت بار شهری — /price/وانت-بار
  { serviceKey: 't1405-s057', nameFa: 'وانت بار داخل شهر (۲ ساعت)', nameEn: 'City pickup (2 h)', price: 1400000 },
  { serviceKey: 't1405-s057', nameFa: 'هر ساعت اضافه وانت', nameEn: 'Extra pickup hour', price: 600000 },
  { serviceKey: 't1405-s057', nameFa: 'وانت بار بین‌شهری (هر کیلومتر)', nameEn: 'Intercity pickup (per km)', price: 55000 },
  { serviceKey: 't1405-s057', nameFa: 'وانت بین‌شهری زیر ۲۰۰ کیلومتر (هر کیلومتر)', nameEn: 'Intercity under 200 km (per km)', price: 90000 },

  // کارگر اسباب‌کشی — /price/کارگر-اسباب-کشی
  { serviceKey: 't1405-s056', nameFa: 'کارگر حمل بار (۳ ساعت)', nameEn: 'Moving labor (3 h)', price: 2000000 },
  { serviceKey: 't1405-s056', nameFa: 'هر ساعت اضافه کارگر', nameEn: 'Extra labor hour', price: 700000 },

  // بسته‌بندی حرفه‌ای اثاثیه — /price/بسته-بندی-اسباب-و-اثاثیه
  { serviceKey: 't1405-s055', nameFa: 'بسته‌بندی با وسایل بسته‌بندی', nameEn: 'Packing with materials', price: 2000000 },
  { serviceKey: 't1405-s055', nameFa: 'بسته‌بندی بدون وسایل بسته‌بندی', nameEn: 'Packing without materials', price: 1800000 },
  { serviceKey: 't1405-s055', nameFa: 'رول ۴۰۰ متری سلفون', nameEn: '400 m stretch roll', price: 1500000 },
  { serviceKey: 't1405-s055', nameFa: 'کارتن مخصوص اسباب‌کشی (هر عدد)', nameEn: 'Moving carton (per unit)', price: 220000 },
  { serviceKey: 't1405-s055', nameFa: 'کیسه حمل رختخواب (هر عدد)', nameEn: 'Bedding bag (per unit)', price: 250000 },
  { serviceKey: 't1405-s055', nameFa: 'چسب بسته‌بندی (هر رول)', nameEn: 'Packing tape (per roll)', price: 350000 },
];
