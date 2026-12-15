// ─── واردات تعرفهٔ یکپارچهٔ ۱۴۰۵/۹/۲۴ — بخش کالا (میز کالا) + انبارها/تأمین‌کنندگان ─────
// سبد کالای دیجیتال هم‌سو با فروشگاه‌های بزرگ کالای دیجیتال کشور (بدون ذکر نام فروشگاه).
// همهٔ مبالغ «تومان». basePrice = پایهٔ خرید/انبار (ارزان‌ترین وضعیت بازار تهران)؛
// refPrice = مرجع فروش بالاتر (سقف بازار). تاریخ قیمت همه: ۱۴۰۵/۰۹/۲۴.
// توجه: مبالغ «بازهٔ تخمینی بازار» هستند و پس از استعلام لحظه‌ای انبارها (پنل ادمین) بروز می‌شوند.
// ─── افزودنی آکبند ۱۴۰۵/۹/۲۴ ─── کالاهای «نیازمند تعمیر و نگهداری» از میز خدمات، به‌صورت آکبند به میز کالا افزوده شد (~۲۲ قلم لوازم خانگی/سرمایش و گرمایش/تاسیسات/امنیت).
// تأمین‌کنندگان تازه با دامنهٔ غیر ir. و فارسی‌زبان: digikala.com، basalam.com، modiseh.com، khanoumi.com + محور تاسیسات امیرکبیر و پاساژ امجد (فیزیکی).
// مبنای قیمت افزودنی: کف/سقف لیستینگ‌های واقعی دیجی‌کالا در ۱۴۰۵/۹/۲۴؛ موردهای «تخمینی» پس از استعلام انبارها بروز می‌شوند.

export const CATALOG_TARIFF_DATE = '1405/09/24';
export const CATALOG_BASE_SOURCE = 'بازار تهران — سقف/کف بازار ۱۴۰۵/۹/۲۴';

export interface ProductSeed {
  key: string;
  nameFa: string;
  nameEn: string;
  descFa: string;
  descEn: string;
  icon: string;
  category: string;
  brand: string;
  model: string;
  basePrice: number;
  refPrice: number;
  warranty: string;
}

export interface WarehouseSeed {
  key: string;
  nameFa: string;
  kind: string; // COMPUTER | APPLIANCE | MARKETPLACE | PRICE_AGGREGATOR
  website: string;
  phone: string;
  address: string;
  city: string;
  verified: boolean;
  notes: string;
}

export interface SupplierMapEntry {
  productKeys: string[]; // کالاهایی که این ترتیب انبار برایشان اعمال می‌شود (ارزان‌ترین اول)
  warehouses: string[];
  note: string;
}

/** کالا — ~۸۱ قلم: دیجیتال پرفروش + افزودنی آکبند خانگی/تاسیسات (۱۴۰۵/۹/۲۴) */
export const PRODUCTS_1405: ProductSeed[] = [
  // ═══ موبایل ═══
  { key: 't1405-p001', nameFa: 'گوشی سامسونگ گلکسی A16 — 128 گیگ', nameEn: 'Samsung Galaxy A16 128GB', descFa: '4/128 — اقتصادی پرفروش بازار', descEn: 'Entry-level Samsung smartphone', icon: 'smartphone', category: 'موبایل', brand: 'Samsung', model: 'Galaxy A16', basePrice: 22000000, refPrice: 25000000, warranty: '۱۸ ماه گارانتی معتبر' },
  { key: 't1405-p002', nameFa: 'گوشی شیائومی ردمی نوت 14 — 256 گیگ', nameEn: 'Xiaomi Redmi Note 14 256GB', descFa: '8/256 — میان‌رده پرفروش', descEn: 'Mid-range Xiaomi smartphone', icon: 'smartphone', category: 'موبایل', brand: 'Xiaomi', model: 'Redmi Note 14', basePrice: 26000000, refPrice: 29000000, warranty: '۱۲ ماه گارانتی معتبر' },
  { key: 't1405-p003', nameFa: 'گوشی شیائومی ردمی نوت 14 پرو — 512 گیگ', nameEn: 'Redmi Note 14 Pro 512GB', descFa: '12/512 — دوربین 200 مگاپیکسل', descEn: 'Pro mid-range Xiaomi with 200MP camera', icon: 'smartphone', category: 'موبایل', brand: 'Xiaomi', model: 'Redmi Note 14 Pro', basePrice: 39000000, refPrice: 44000000, warranty: '۱۲ ماه گارانتی معتبر' },
  { key: 't1405-p004', nameFa: 'گوشی شیائومی پوکو X7 پرو — 512 گیگ', nameEn: 'Xiaomi Poco X7 Pro 512GB', descFa: '12/512 — گیمینگ اقتصادی', descEn: 'Performance-focused Xiaomi Poco', icon: 'smartphone', category: 'موبایل', brand: 'Xiaomi', model: 'Poco X7 Pro', basePrice: 32000000, refPrice: 36000000, warranty: '۱۲ ماه گارانتی معتبر' },
  { key: 't1405-p005', nameFa: 'گوشی سامسونگ گلکسی A36 — 128 گیگ', nameEn: 'Samsung Galaxy A36 128GB', descFa: '8/128 — میان‌رده سامسونگ', descEn: 'Samsung mid-range smartphone', icon: 'smartphone', category: 'موبایل', brand: 'Samsung', model: 'Galaxy A36', basePrice: 76000000, refPrice: 82000000, warranty: '۱۸ ماه گارانتی شرکتی' },
  { key: 't1405-p006', nameFa: 'گوشی سامسونگ گلکسی A56 — 128 گیگ', nameEn: 'Samsung Galaxy A56 128GB', descFa: '8/128 — 5G، پرفروش ۱۴۰۵', descEn: 'Samsung 5G mid-range smartphone', icon: 'smartphone', category: 'موبایل', brand: 'Samsung', model: 'Galaxy A56', basePrice: 128000000, refPrice: 134000000, warranty: '۱۸ ماه گارانتی شرکتی' },
  { key: 't1405-p007', nameFa: 'گوشی سامسونگ گلکسی A56 — 256 گیگ', nameEn: 'Samsung Galaxy A56 256GB', descFa: '12/256 — لنگر قیمت بازار (۱۴۶ تا ۱۴۸م در بازار تهران، ۱۴۰۵/۹)', descEn: 'Samsung 5G 12/256GB — market anchor', icon: 'smartphone', category: 'موبایل', brand: 'Samsung', model: 'Galaxy A56', basePrice: 138000000, refPrice: 148000000, warranty: '۱۸ ماه گارانتی شرکتی' },
  { key: 't1405-p008', nameFa: 'گوشی سامسونگ گلکسی S25 — 256 گیگ', nameEn: 'Samsung Galaxy S25 256GB', descFa: 'فلگ‌شیپ سامسونگ ۱۴۰۵', descEn: 'Samsung flagship smartphone', icon: 'smartphone', category: 'موبایل', brand: 'Samsung', model: 'Galaxy S25', basePrice: 235000000, refPrice: 260000000, warranty: '۱۸ ماه گارانتی شرکتی' },
  { key: 't1405-p009', nameFa: 'گوشی اپل آیفون 15 — 128 گیگ', nameEn: 'Apple iPhone 15 128GB', descFa: 'اصلی اکتیو بازار — قیمت توافقی روزانه', descEn: 'Apple iPhone 15 market price', icon: 'smartphone', category: 'موبایل', brand: 'Apple', model: 'iPhone 15', basePrice: 98000000, refPrice: 108000000, warranty: 'گارانتی اپل‌سرویس معتبر' },
  { key: 't1405-p010', nameFa: 'گوشی اپل آیفون 16 — 128 گیگ', nameEn: 'Apple iPhone 16 128GB', descFa: 'اصلی اکتیو بازار — قیمت توافقی روزانه', descEn: 'Apple iPhone 16 market price', icon: 'smartphone', category: 'موبایل', brand: 'Apple', model: 'iPhone 16', basePrice: 125000000, refPrice: 138000000, warranty: 'گارانتی اپل‌سرویس معتبر' },

  // ═══ لپ‌تاپ ═══
  { key: 't1405-p011', nameFa: 'لپ‌تاپ ایسوس ویووبوک 15 — i3/8/512', nameEn: 'ASUS Vivobook 15 i3', descFa: 'Core i3-1315U / 8GB / SSD 512 — اقتصادی آموزشی', descEn: 'Entry-level ASUS Vivobook laptop', icon: 'laptop', category: 'لپ‌تاپ', brand: 'ASUS', model: 'Vivobook 15 X1504VA', basePrice: 44000000, refPrice: 50000000, warranty: '۱۸ ماه گارانتی معتبر' },
  { key: 't1405-p012', nameFa: 'لپ‌تاپ لنوو آیدیاپد 3 — i5/16/512', nameEn: 'Lenovo IdeaPad Slim 3 i5', descFa: 'Core i5 / 16GB / SSD 512 — اداری میان‌رده', descEn: 'Mid-range Lenovo IdeaPad laptop', icon: 'laptop', category: 'لپ‌تاپ', brand: 'Lenovo', model: 'IdeaPad Slim 3', basePrice: 68000000, refPrice: 76000000, warranty: '۱۸ ماه گارانتی معتبر' },
  { key: 't1405-p013', nameFa: 'لپ‌تاپ لنوو V14 — i5/8/512', nameEn: 'Lenovo V14 i5', descFa: 'Core i5 / 8GB / SSD 512 — سازمانی', descEn: 'Business Lenovo V14 laptop', icon: 'laptop', category: 'لپ‌تاپ', brand: 'Lenovo', model: 'V14', basePrice: 40000000, refPrice: 45000000, warranty: '۱۸ ماه گارانتی معتبر' },
  { key: 't1405-p014', nameFa: 'لپ‌تاپ ایسوس TUF A15 — RTX 4050', nameEn: 'ASUS TUF Gaming A15', descFa: 'Ryzen7 / 16GB / RTX4050 — گیمینگ', descEn: 'ASUS gaming laptop with RTX 4050', icon: 'laptop', category: 'لپ‌تاپ', brand: 'ASUS', model: 'TUF A15', basePrice: 105000000, refPrice: 118000000, warranty: '۱۸ ماه گارانتی معتبر' },
  { key: 't1405-p015', nameFa: 'لپ‌تاپ ایسر نیترو V15 — RTX 4050', nameEn: 'Acer Nitro V15', descFa: 'Core i5 / 16GB / RTX4050 — گیمینگ اقتصادی', descEn: 'Acer gaming laptop with RTX 4050', icon: 'laptop', category: 'لپ‌تاپ', brand: 'Acer', model: 'Nitro V15', basePrice: 108000000, refPrice: 120000000, warranty: '۱۸ ماه گارانتی معتبر' },
  { key: 't1405-p016', nameFa: 'لپ‌تاپ اچ‌پی وکتوس 15 — RTX 4060', nameEn: 'HP Victus 15', descFa: 'Core i7 / 16GB / RTX4060', descEn: 'HP gaming laptop with RTX 4060', icon: 'laptop', category: 'لپ‌تاپ', brand: 'HP', model: 'Victus 15', basePrice: 125000000, refPrice: 140000000, warranty: '۱۸ ماه گارانتی معتبر' },
  { key: 't1405-p017', nameFa: 'لپ‌تاپ اپل مک‌بوک ایر M2', nameEn: 'Apple MacBook Air M2', descFa: '13 اینچ / 8GB / 256GB — اصلی اکتیو', descEn: 'Apple MacBook Air M2 13-inch', icon: 'laptop', category: 'لپ‌تاپ', brand: 'Apple', model: 'MacBook Air M2', basePrice: 88000000, refPrice: 98000000, warranty: 'گارانتی اپل‌سرویس معتبر' },
  { key: 't1405-p018', nameFa: 'لپ‌تاپ ایسوس ویووبوک 14 فلپ OLED', nameEn: 'ASUS Vivobook 14 Flip OLED', descFa: 'Core Ultra 7 / OLED لمسی — پریمیوم', descEn: 'ASUS OLED convertible laptop', icon: 'laptop', category: 'لپ‌تاپ', brand: 'ASUS', model: 'Vivobook 14 Flip', basePrice: 95000000, refPrice: 105000000, warranty: '۱۸ ماه گارانتی معتبر' },

  // ═══ تبلت ═══
  { key: 't1405-p019', nameFa: 'تبلت شیائومی ردمی پد SE', nameEn: 'Xiaomi Redmi Pad SE', descFa: '11 اینچ / 8/256 — اقتصادی', descEn: 'Entry-level Xiaomi tablet', icon: 'tablet', category: 'تبلت', brand: 'Xiaomi', model: 'Redmi Pad SE', basePrice: 18000000, refPrice: 21000000, warranty: '۱۲ ماه گارانتی معتبر' },
  { key: 't1405-p020', nameFa: 'تبلت سامسونگ گلکسی Tab A9 پلاس', nameEn: 'Samsung Galaxy Tab A9+', descFa: '11 اینچ — پرفروش خانواده', descEn: 'Samsung family tablet', icon: 'tablet', category: 'تبلت', brand: 'Samsung', model: 'Galaxy Tab A9+', basePrice: 28000000, refPrice: 31000000, warranty: '۱۸ ماه گارانتی شرکتی' },
  { key: 't1405-p021', nameFa: 'تبلت اپل iPad نسل دهم', nameEn: 'Apple iPad 10th Gen', descFa: '10.9 اینچ / 64GB — اصلی اکتیو', descEn: 'Apple iPad 10th generation', icon: 'tablet', category: 'تبلت', brand: 'Apple', model: 'iPad 10', basePrice: 55000000, refPrice: 62000000, warranty: 'گارانتی اپل‌سرویس معتبر' },
  { key: 't1405-p022', nameFa: 'تبلت سامسونگ گلکسی Tab S9 FE', nameEn: 'Samsung Galaxy Tab S9 FE', descFa: '10.9 اینچ + قلم S Pen', descEn: 'Samsung mid-premium tablet with S Pen', icon: 'tablet', category: 'تبلت', brand: 'Samsung', model: 'Galaxy Tab S9 FE', basePrice: 95000000, refPrice: 105000000, warranty: '۱۸ ماه گارانتی شرکتی' },

  // ═══ مانیتور ═══
  { key: 't1405-p023', nameFa: 'مانیتور شیائومی A24i — 24 اینچ', nameEn: 'Xiaomi A24i Monitor', descFa: 'Full HD / 100Hz — اقتصادی', descEn: 'Entry-level 24-inch monitor', icon: 'monitor', category: 'مانیتور', brand: 'Xiaomi', model: 'A24i', basePrice: 8000000, refPrice: 9000000, warranty: '۱۲ ماه گارانتی معتبر' },
  { key: 't1405-p024', nameFa: 'مانیتور سامسونگ 24 اینچ IPS', nameEn: 'Samsung 24-inch IPS Monitor', descFa: 'Full HD IPS / 75Hz — اداری', descEn: 'Office 24-inch IPS monitor', icon: 'monitor', category: 'مانیتور', brand: 'Samsung', model: 'S24 IPS', basePrice: 11000000, refPrice: 13000000, warranty: '۱۸ ماه گارانتی معتبر' },
  { key: 't1405-p025', nameFa: 'مانیتور ال‌جی UltraGear — 27 اینچ 165Hz', nameEn: 'LG UltraGear 27-inch', descFa: 'QHD / 165Hz — گیمینگ', descEn: '27-inch gaming monitor QHD 165Hz', icon: 'monitor', category: 'مانیتور', brand: 'LG', model: 'UltraGear 27', basePrice: 25000000, refPrice: 28000000, warranty: '۱۸ ماه گارانتی معتبر' },
  { key: 't1405-p026', nameFa: 'مانیتور ام‌اس‌آی G27 — QHD', nameEn: 'MSI G27 QHD Monitor', descFa: 'QHD / 170Hz — گیمینگ پریمیوم', descEn: 'Premium gaming monitor QHD 170Hz', icon: 'monitor', category: 'مانیتور', brand: 'MSI', model: 'G274F', basePrice: 30000000, refPrice: 34000000, warranty: '۱۸ ماه گارانتی معتبر' },

  // ═══ کنسول و گیمینگ ═══
  { key: 't1405-p027', nameFa: 'کنسول پلی‌استیشن 5 اسلیم — درایو‌دار', nameEn: 'PlayStation 5 Slim Disc', descFa: '1TB + یک دسته — پرفروش گیم‌نت', descEn: 'PlayStation 5 Slim disc edition', icon: 'gamepad', category: 'کنسول و گیمینگ', brand: 'Sony', model: 'PS5 Slim Disc', basePrice: 68000000, refPrice: 75000000, warranty: '۱۲ ماه گارانتی معتبر' },
  { key: 't1405-p028', nameFa: 'کنسول پلی‌استیشن 5 دیجیتال', nameEn: 'PlayStation 5 Digital', descFa: 'نسخهٔ بدون درایو — اقتصادی گیم‌نت', descEn: 'PlayStation 5 digital edition', icon: 'gamepad', category: 'کنسول و گیمینگ', brand: 'Sony', model: 'PS5 Digital', basePrice: 56000000, refPrice: 62000000, warranty: '۱۲ ماه گارانتی معتبر' },
  { key: 't1405-p029', nameFa: 'کنسول ایکس‌باکس سری S — 512 گیگ', nameEn: 'Xbox Series S 512GB', descFa: 'اقتصادی‌ترین کنسول نسل ۹', descEn: 'Xbox Series S console', icon: 'gamepad', category: 'کنسول و گیمینگ', brand: 'Microsoft', model: 'Series S', basePrice: 35000000, refPrice: 39000000, warranty: '۱۲ ماه گارانتی معتبر' },
  { key: 't1405-p030', nameFa: 'دستهٔ DualSense پلی‌استیشن 5', nameEn: 'PS5 DualSense Controller', descFa: 'دستهٔ اصل سونی — گیم‌نت و حرفه‌ای', descEn: 'Original Sony DualSense controller', icon: 'gamepad', category: 'کنسول و گیمینگ', brand: 'Sony', model: 'DualSense', basePrice: 11000000, refPrice: 13000000, warranty: '۶ ماه گارانتی معتبر' },
  { key: 't1405-p031', nameFa: 'دستهٔ ایکس‌باکس سری X|S', nameEn: 'Xbox Wireless Controller', descFa: 'دستهٔ اصل مایکروسافت', descEn: 'Original Xbox wireless controller', icon: 'gamepad', category: 'کنسول و گیمینگ', brand: 'Microsoft', model: 'Xbox Controller', basePrice: 9000000, refPrice: 10000000, warranty: '۶ ماه گارانتی معتبر' },
  { key: 't1405-p032', nameFa: 'هدست واقعیت مجازی Meta Quest 3', nameEn: 'Meta Quest 3 VR Headset', descFa: '128GB — اسمارت لانچ و VR', descEn: 'Meta Quest 3 VR headset 128GB', icon: 'gamepad', category: 'کنسول و گیمینگ', brand: 'Meta', model: 'Quest 3', basePrice: 75000000, refPrice: 85000000, warranty: '۱۲ ماه گارانتی معتبر' },

  // ═══ صوتی‌تصویری ═══
  { key: 't1405-p033', nameFa: 'ایرپاد اپل نسل چهارم', nameEn: 'Apple AirPods 4', descFa: 'اصلی اکتیو — پرفروش', descEn: 'Apple AirPods 4 original', icon: 'headphones', category: 'صوتی‌تصویری', brand: 'Apple', model: 'AirPods 4', basePrice: 20000000, refPrice: 23000000, warranty: 'گارانتی اپل‌سرویس معتبر' },
  { key: 't1405-p034', nameFa: 'هندزفری سامسونگ Buds FE', nameEn: 'Samsung Galaxy Buds FE', descFa: 'ANC — اقتصادی پرفروش', descEn: 'Samsung ANC wireless earbuds', icon: 'headphones', category: 'صوتی‌تصویری', brand: 'Samsung', model: 'Galaxy Buds FE', basePrice: 6000000, refPrice: 7000000, warranty: '۱۲ ماه گارانتی معتبر' },
  { key: 't1405-p035', nameFa: 'اسپیکر بلوتوثی جی‌بی‌ال Go 4', nameEn: 'JBL Go 4 Speaker', descFa: 'اسپیکر جیبی ضدآب', descEn: 'Portable waterproof Bluetooth speaker', icon: 'headphones', category: 'صوتی‌تصویری', brand: 'JBL', model: 'Go 4', basePrice: 4000000, refPrice: 5000000, warranty: '۱۲ ماه گارانتی معتبر' },
  { key: 't1405-p036', nameFa: 'ساندبار سامسونگ — سیستم سینمای خانگی', nameEn: 'Samsung Soundbar', descFa: '2.1 کانال با ساب‌ووفر', descEn: 'Samsung 2.1 soundbar with subwoofer', icon: 'headphones', category: 'صوتی‌تصویری', brand: 'Samsung', model: 'HW-C450', basePrice: 18000000, refPrice: 21000000, warranty: '۱۸ ماه گارانتی معتبر' },
  { key: 't1405-p037', nameFa: 'هدفون گیمینگ هایپراکس', nameEn: 'HyperX Gaming Headset', descFa: 'Cloud II — میکروفن حذف نویز', descEn: 'HyperX Cloud II gaming headset', icon: 'headphones', category: 'صوتی‌تصویری', brand: 'HyperX', model: 'Cloud II', basePrice: 8000000, refPrice: 9000000, warranty: '۱۲ ماه گارانتی معتبر' },
  { key: 't1405-p038', nameFa: 'ویدئو پروژکتور XGIMI MoGo 2', nameEn: 'XGIMI MoGo 2 Projector', descFa: 'پروژکتور اندرویدی قابل‌حمل — سالن و گیم', descEn: 'Portable Android projector', icon: 'video', category: 'صوتی‌تصویری', brand: 'XGIMI', model: 'MoGo 2', basePrice: 45000000, refPrice: 52000000, warranty: '۱۲ ماه گارانتی معتبر' },

  // ═══ ساعت هوشمند ═══
  { key: 't1405-p039', nameFa: 'ساعت هوشمند شیائومی اسمارت بند 9', nameEn: 'Xiaomi Smart Band 9', descFa: 'پرفروش اقتصادی', descEn: 'Xiaomi Smart Band 9', icon: 'watch', category: 'ساعت هوشمند', brand: 'Xiaomi', model: 'Smart Band 9', basePrice: 3000000, refPrice: 3500000, warranty: '۱۲ ماه گارانتی معتبر' },
  { key: 't1405-p040', nameFa: 'ساعت هوشمند سامسونگ گلکسی واچ 6', nameEn: 'Samsung Galaxy Watch 6', descFa: '44mm — سلامت و ورزش', descEn: 'Samsung Galaxy Watch 6 44mm', icon: 'watch', category: 'ساعت هوشمند', brand: 'Samsung', model: 'Galaxy Watch 6', basePrice: 28000000, refPrice: 31000000, warranty: '۱۸ ماه گارانتی شرکتی' },
  { key: 't1405-p041', nameFa: 'ساعت هوشمند اپل واچ SE نسل ۲', nameEn: 'Apple Watch SE 2', descFa: '40mm — اصلی اکتیو', descEn: 'Apple Watch SE 2nd gen', icon: 'watch', category: 'ساعت هوشمند', brand: 'Apple', model: 'Watch SE 2', basePrice: 35000000, refPrice: 39000000, warranty: 'گارانتی اپل‌سرویس معتبر' },

  // ═══ ذخیره‌سازی ═══
  { key: 't1405-p042', nameFa: 'SSD NVMe یک ترابایت — لوکسیون', nameEn: 'Lexar 1TB NVMe SSD', descFa: 'NVMe Gen3x2 — ارتقای لپ‌تاپ و PC', descEn: 'Lexar 1TB NVMe SSD', icon: 'harddrive', category: 'ذخیره‌سازی', brand: 'Lexar', model: 'NM620 1TB', basePrice: 9000000, refPrice: 10000000, warranty: '۵ سال گارانتی معتبر' },
  { key: 't1405-p043', nameFa: 'SSD SATA 480 گیگابایت — وستن‌دینگل', nameEn: 'WD 480GB SATA SSD', descFa: 'Green/Blue — ارتقای اقتصادی', descEn: 'WD 480GB SATA SSD', icon: 'harddrive', category: 'ذخیره‌سازی', brand: 'WD', model: 'Green 480GB', basePrice: 6000000, refPrice: 7000000, warranty: '۳ سال گارانتی معتبر' },
  { key: 't1405-p044', nameFa: 'هارد اکسترنال دو ترابایت — سامسونگ/ویسترن', nameEn: '2TB External HDD', descFa: 'USB 3.0 — بک‌آپ و آرشیو', descEn: '2TB USB 3.0 external HDD', icon: 'harddrive', category: 'ذخیره‌سازی', brand: 'WD', model: 'Elements 2TB', basePrice: 10000000, refPrice: 11000000, warranty: '۳ سال گارانتی معتبر' },
  { key: 't1405-p045', nameFa: 'فلش مموری 128 گیگابایت — سندیسک', nameEn: 'SanDisk 128GB Flash', descFa: 'USB 3.1 — سریع', descEn: 'SanDisk 128GB USB 3.1 flash drive', icon: 'harddrive', category: 'ذخیره‌سازی', brand: 'SanDisk', model: 'Ultra 128GB', basePrice: 1200000, refPrice: 1500000, warranty: '۵ سال گارانتی معتبر' },

  // ═══ شبکه و مودم ═══
  { key: 't1405-p046', nameFa: 'مودم TD-LTE همراه اول/ایرانسل', nameEn: 'TD-LTE Modem', descFa: 'مودم رومیزی با آنتن — اینترنت خانگی', descEn: 'TD-LTE home internet modem', icon: 'wifi', category: 'شبکه و مودم', brand: 'Huawei', model: 'TD-LTE', basePrice: 4000000, refPrice: 5000000, warranty: '۱۲ ماه گارانتی معتبر' },
  { key: 't1405-p047', nameFa: 'روتر وای‌فای 6 تی‌پی‌لینک', nameEn: 'TP-Link WiFi 6 Router', descFa: 'AX1500 — پوشش کامل گیم‌نت/خانه', descEn: 'TP-Link AX1500 WiFi 6 router', icon: 'wifi', category: 'شبکه و مودم', brand: 'TP-Link', model: 'Archer AX23', basePrice: 7000000, refPrice: 8000000, warranty: '۳ سال گارانتی معتبر' },
  { key: 't1405-p048', nameFa: 'سوییچ شبکه 8 پورت گیگابیت', nameEn: '8-Port Gigabit Switch', descFa: 'TP-Link — شبکهٔ گیم‌نت و دفتر', descEn: 'TP-Link 8-port gigabit switch', icon: 'wifi', category: 'شبکه و مودم', brand: 'TP-Link', model: 'TL-SG108', basePrice: 2000000, refPrice: 2500000, warranty: '۳ سال گارانتی معتبر' },

  // ═══ دوربین ═══
  { key: 't1405-p049', nameFa: 'دوربین بی‌بدنه کانن EOS R100 + لنز کیت', nameEn: 'Canon EOS R100 Kit', descFa: '24MP + لنز 18-45 — ورودی میلس', descEn: 'Canon entry mirrorless camera kit', icon: 'camera', category: 'دوربین', brand: 'Canon', model: 'EOS R100', basePrice: 75000000, refPrice: 85000000, warranty: '۱۸ ماه گارانتی معتبر' },
  { key: 't1405-p050', nameFa: 'دوربین DJI Osmo Pocket 3', nameEn: 'DJI Osmo Pocket 3', descFa: 'گیمبال یک‌ایچ — تولید محتوا', descEn: 'DJI Osmo Pocket 3 creator camera', icon: 'camera', category: 'دوربین', brand: 'DJI', model: 'Osmo Pocket 3', basePrice: 60000000, refPrice: 68000000, warranty: '۱۲ ماه گارانتی معتبر' },
  { key: 't1405-p051', nameFa: 'دوربین ورزشی گوپرو Hero 12', nameEn: 'GoPro Hero 12 Black', descFa: '4K60 — اکشن و پهپادسازی', descEn: 'GoPro Hero 12 Black action camera', icon: 'camera', category: 'دوربین', brand: 'GoPro', model: 'Hero 12', basePrice: 55000000, refPrice: 62000000, warranty: '۱۲ ماه گارانتی معتبر' },

  // ═══ اداری و فروشگاهی ═══
  { key: 't1405-p052', nameFa: 'پرینتر لیزری اچ‌پی M141w', nameEn: 'HP LaserJet M141w', descFa: 'چاپ/اسکن/کپی وای‌فای — اداری', descEn: 'HP wireless laser MFP printer', icon: 'printer', category: 'اداری و فروشگاهی', brand: 'HP', model: 'LaserJet M141w', basePrice: 15000000, refPrice: 17000000, warranty: '۱۸ ماه گارانتی معتبر' },
  { key: 't1405-p053', nameFa: 'فیش‌پرینتر حرارتی — کاسا', nameEn: 'Thermal Receipt Printer', descFa: '80mm — فروشگاه و کافه', descEn: '80mm thermal receipt printer', icon: 'printer', category: 'اداری و فروشگاهی', brand: 'Casa', model: 'CP-80', basePrice: 12000000, refPrice: 14000000, warranty: '۱۲ ماه گارانتی معتبر' },
  { key: 't1405-p054', nameFa: 'بارکدخوان 1D/2D — آداک', nameEn: 'Barcode Scanner 1D/2D', descFa: 'بدون سیم — انبار و فروشگاه', descEn: 'Wireless 2D barcode scanner', icon: 'store', category: 'اداری و فروشگاهی', brand: 'Adak', model: 'AS-6100', basePrice: 8000000, refPrice: 9000000, warranty: '۱۲ ماه گارانتی معتبر' },
  { key: 't1405-p055', nameFa: 'پایانهٔ فروش شاپرک — کارتخوان', nameEn: 'Shaparak POS Terminal', descFa: 'کشاورز بانکی با نصب و فعال‌سازی', descEn: 'Banking POS terminal with setup', icon: 'store', category: 'اداری و فروشگاهی', brand: 'PAX', model: 'S80', basePrice: 25000000, refPrice: 30000000, warranty: 'نصب و پشتیبانی بانکی' },

  // ═══ پاور و جانبی ═══
  { key: 't1405-p056', nameFa: 'پاوربانک انکر 20000 — PowerCore', nameEn: 'Anker PowerCore 20000', descFa: '65W PD — گیم‌نت و سفر', descEn: 'Anker 20000mAh power bank', icon: 'battery', category: 'پاور و جانبی', brand: 'Anker', model: 'PowerCore 20000', basePrice: 4500000, refPrice: 5000000, warranty: '۱۲ ماه گارانتی معتبر' },
  { key: 't1405-p057', nameFa: 'شارژر دیواری 65 وات GaN', nameEn: '65W GaN Charger', descFa: 'سه‌پورت USB-C PD — لپ‌تاپ و موبایل', descEn: '65W GaN 3-port charger', icon: 'battery', category: 'پاور و جانبی', brand: 'Baseus', model: 'GaN 65W', basePrice: 2000000, refPrice: 2500000, warranty: '۱۲ ماه گارانتی معتبر' },
  { key: 't1405-p058', nameFa: 'کیبورد گیمینگ مکانیکال RGB', nameEn: 'RGB Mechanical Keyboard', descFa: 'سوییچ آبی/قرمز — گیم‌نت', descEn: 'RGB mechanical gaming keyboard', icon: 'keyboard', category: 'پاور و جانبی', brand: 'Bloody', model: 'B820R', basePrice: 5000000, refPrice: 6000000, warranty: '۱۲ ماه گارانتی معتبر' },
  { key: 't1405-p059', nameFa: 'ماوس گیمینگ روی‌گیری 12000DPI', nameEn: '12000DPI Gaming Mouse', descFa: 'روی‌گیری حرفه‌ای سبک', descEn: 'Lightweight pro gaming mouse', icon: 'mouse', category: 'پاور و جانبی', brand: 'Logitech', model: 'G102 Prodigy', basePrice: 3000000, refPrice: 3500000, warranty: '۱۲ ماه گارانتی معتبر' },

  // ═══ افزودنی آکبند — کالاهای نیازمند تعمیر و نگهداری در میز خدمات ═══
  // ═══ لوازم خانگی ═══
  { key: 't1405-p060', nameFa: 'یخچال فریزر ساید بای ساید — آکبند', nameEn: 'Side-by-Side Refrigerator (New)', descFa: '۳۲ تا ۳۶ فوت آکبند — از اسنوا/دوو/هایسنس تا ال‌جی اینورتر؛ نصب، سرویس و تعمیر در میز خدمات', descEn: 'Brand-new side-by-side fridge 32-36 ft', icon: 'fridge', category: 'لوازم خانگی', brand: 'برندهای متداول', model: '۳۲-۳۶ فوت', basePrice: 410000000, refPrice: 745000000, warranty: 'گارانتی رسمی برند + سرویس میز خدمات' },
  { key: 't1405-p061', nameFa: 'یخچال فریزر دو درب ۱۷–۱۹ فوت — آکبند', nameEn: 'Two-Door Refrigerator 17-19ft (New)', descFa: 'آکبند نوسیلز/دوقلو — بازهٔ تخمینی؛ تعمیر و سرویس در میز خدمات', descEn: 'Brand-new two-door fridge 17-19ft', icon: 'fridge', category: 'لوازم خانگی', brand: 'برندهای متداول', model: '۱۷-۱۹ فوت', basePrice: 130000000, refPrice: 265000000, warranty: 'گارانتی رسمی برند + سرویس میز خدمات' },
  { key: 't1405-p062', nameFa: 'فریزر صندوقی حدود ۳۰۰ لیتر — آکبند', nameEn: 'Chest Freezer ~300L (New)', descFa: 'آکبند برفاب/ایستکول — نصب و تعمیر فریزر در میز خدمات', descEn: 'Brand-new chest freezer ~300L', icon: 'freezer', category: 'لوازم خانگی', brand: 'برفاب/ایستکول', model: '~۳۰۰ لیتر', basePrice: 74000000, refPrice: 141000000, warranty: 'گارانتی رسمی برند' },
  { key: 't1405-p063', nameFa: 'ماشین لباسشویی درب از جلو ۸–۹ کیلو — آکبند', nameEn: 'Front-Load Washer 8-9kg (New)', descFa: 'آکبند — از برند اقتصادی تا ال‌جی و بوش؛ تعمیر ماشین لباسشویی در میز خدمات', descEn: 'Brand-new front-load washer 8-9kg', icon: 'washer', category: 'لوازم خانگی', brand: 'برندهای متداول', model: '۸-۹ کیلوگرم', basePrice: 65000000, refPrice: 480000000, warranty: 'گارانتی موتور/رسمی برند' },
  { key: 't1405-p064', nameFa: 'ماشین ظرفشویی ۱۴ نفره — آکبند', nameEn: 'Dishwasher 14-Place (New)', descFa: 'آکبند سپهر الکتریک تا ال‌جی و بوش؛ نصب و تعمیر در میز خدمات', descEn: 'Brand-new 14-place dishwasher', icon: 'dishwasher', category: 'لوازم خانگی', brand: 'برندهای متداول', model: '۱۴ نفره', basePrice: 114800000, refPrice: 320000000, warranty: 'گارانتی رسمی برند' },
  { key: 't1405-p065', nameFa: 'مایکروویو ۲۰–۲۵ لیتری — آکبند', nameEn: 'Microwave 20-25L (New)', descFa: 'آکبند از پاورترک تا کنوود؛ تعمیر مایکروفر در میز خدمات', descEn: 'Brand-new 20-25L microwave', icon: 'microwave', category: 'لوازم خانگی', brand: 'برندهای متداول', model: '۲۰-۲۵ لیتر', basePrice: 16500000, refPrice: 38500000, warranty: 'گارانتی رسمی برند' },
  { key: 't1405-p066', nameFa: 'فر توکار برقی/گازی — آکبند', nameEn: 'Built-in Oven (New)', descFa: 'آکبند اخوان تا بوش و مونوگرام؛ نصب و تعمیر در میز خدمات', descEn: 'Brand-new built-in oven', icon: 'oven', category: 'لوازم خانگی', brand: 'برندهای متداول', model: 'توکار', basePrice: 45500000, refPrice: 410000000, warranty: 'گارانتی رسمی برند' },
  { key: 't1405-p067', nameFa: 'هود آشپزخانه مخفی/تی‌شکل — آکبند', nameEn: 'Kitchen Hood (New)', descFa: 'آکبند جنریک تا بیمکث؛ چربی‌گیری و سرویس دوره‌ای در میز خدمات', descEn: 'Brand-new kitchen hood', icon: 'hood', category: 'لوازم خانگی', brand: 'برندهای متداول', model: '۷۰ سانتی‌متر', basePrice: 6000000, refPrice: 71900000, warranty: 'گارانتی رسمی برند' },

  // ═══ سرمایش و گرمایش ═══
  { key: 't1405-p068', nameFa: 'کولر گازی اسپلیت اینورتر ۲۴۰۰۰ — آکبند', nameEn: 'Split Inverter AC 24000 (New)', descFa: 'آکبند — بازهٔ تخمینی؛ نصب، شارژ گاز و سرویس در میز خدمات', descEn: 'Brand-new 24000 inverter split AC', icon: 'hvac', category: 'سرمایش و گرمایش', brand: 'برندهای متداول', model: '۲۴۰۰۰ اینورتر', basePrice: 280000000, refPrice: 460000000, warranty: 'گارانتی کمپرسور رسمی برند' },
  { key: 't1405-p069', nameFa: 'کولر گازی اسپلیت اینورتر ۱۲۰۰۰ — آکبند', nameEn: 'Split Inverter AC 12000 (New)', descFa: 'آکبند هایسنس کف بازار؛ سقف برند کره‌ای تخمینی؛ نصب و سرویس دوره‌ای در میز خدمات', descEn: 'Brand-new 12000 inverter split AC', icon: 'hvac', category: 'سرمایش و گرمایش', brand: 'Hisense و مشابه', model: '۱۲۰۰۰ اینورتر', basePrice: 99000000, refPrice: 170000000, warranty: 'گارانتی کمپرسور رسمی برند' },
  { key: 't1405-p070', nameFa: 'کولر آبی سلولزی ۶۰۰۰–۹۰۰۰ — آکبند', nameEn: 'Cellulose Evaporative Cooler (New)', descFa: 'آکبند جنرال پویا تا ایرومکس؛ نصب، برزنت و سرویس در میز خدمات', descEn: 'Brand-new cellulose evaporative cooler', icon: 'cooler', category: 'سرمایش و گرمایش', brand: 'برندهای متداول', model: '۶۰۰۰-۹۰۰۰', basePrice: 120000000, refPrice: 155500000, warranty: 'گارانتی رسمی برند' },
  { key: 't1405-p071', nameFa: 'پکیج دیواری — آکبند', nameEn: 'Wall-Mounted Gas Boiler (New)', descFa: 'آکبند بوتان بیتا تا Perla 24 و گرین؛ سرویس سالانه و تعمیر در میز خدمات', descEn: 'Brand-new wall-mounted gas boiler', icon: 'boiler', category: 'سرمایش و گرمایش', brand: 'بوتان/گرین', model: '۲۲-۲۴ هزار', basePrice: 102700000, refPrice: 208000000, warranty: 'گارانتی رسمی + سرویس سالانه' },
  { key: 't1405-p072', nameFa: 'رادیاتور پنلی فولادی (هر پنل) — آکبند', nameEn: 'Steel Panel Radiator (New)', descFa: 'آکبند هاتیپس/ایرتورپن؛ نصب رادیاتور و شوفاژ در میز خدمات', descEn: 'Brand-new steel panel radiator', icon: 'radiator', category: 'سرمایش و گرمایش', brand: 'هاتیپس/ایرتورپن', model: '۸۰-۱۸۰ سانتی', basePrice: 41000000, refPrice: 87000000, warranty: 'گارانتی رسمی برند' },
  { key: 't1405-p073', nameFa: 'آبگرمکن دیواری برقی/گازی توربینی — آکبند', nameEn: 'Water Heater (New)', descFa: 'آکبند از برقی ۱۵ لیتری تا توربینی بوتان؛ نصب و سرویس در میز خدمات', descEn: 'Brand-new wall water heater', icon: 'waterheater', category: 'سرمایش و گرمایش', brand: 'بوتان/ویتو', model: 'دیواری', basePrice: 7100000, refPrice: 55890000, warranty: 'گارانتی رسمی برند' },
  { key: 't1405-p074', nameFa: 'فن‌کویل سقفی/ایستاده — آکبند', nameEn: 'Fan Coil Unit (New)', descFa: 'آکبند تهویه تا گرین — ظرفیت ۲۰۰ تا ۱۲۰۰ CFM؛ سرویس و نگهداری در میز خدمات', descEn: 'Brand-new fan coil unit', icon: 'fancoil', category: 'سرمایش و گرمایش', brand: 'تهویه/گرین', model: '۲۰۰-۱۲۰۰ CFM', basePrice: 54100000, refPrice: 153500000, warranty: 'گارانتی رسمی برند' },

  // ═══ تاسیسات و انرژی ═══
  { key: 't1405-p075', nameFa: 'پمپ آب خانگی/بوستر — آکبند', nameEn: 'Home Water Pump/Booster (New)', descFa: 'آکبند پمپ جت ادون تا بوستر خانگی — سقف تخمینی؛ نصب و نگهداری موتورخانه در میز خدمات', descEn: 'Brand-new home water pump', icon: 'pump', category: 'تاسیسات و انرژی', brand: 'ادون و مشابه', model: 'جت/بوستر', basePrice: 11500000, refPrice: 35000000, warranty: 'گارانتی رسمی برند' },
  { key: 't1405-p076', nameFa: 'دستگاه تصفیه آب RO خانگی — آکبند', nameEn: 'RO Water Filter (New)', descFa: 'آکبند آکواپرمیوم/اس‌اس‌وی تا نیمه‌صنعتی؛ نصب و تعویض فیلتر در میز خدمات', descEn: 'Brand-new RO water filter', icon: 'filter', category: 'تاسیسات و انرژی', brand: 'آکواپرمیوم/اس‌اس‌وی', model: '۶-۷ مرحله‌ای', basePrice: 66400000, refPrice: 145000000, warranty: 'گارانتی رسمی برند' },
  { key: 't1405-p077', nameFa: 'کیت پنل خورشیدی خانگی ~۳ کیلووات — آکبند', nameEn: 'Home Solar Kit ~3kW (New)', descFa: 'اینورتر + پنل + باتری — بازهٔ تخمینی؛ طراحی و نصب پنل خورشیدی در میز خدمات', descEn: 'Brand-new ~3kW home solar kit', icon: 'solar', category: 'تاسیسات و انرژی', brand: 'دینکس/پریسان و مشابه', model: '~۳ کیلووات', basePrice: 220000000, refPrice: 300000000, warranty: 'گارانتی اینورتر و پنل' },

  // ═══ صوتی‌تصویری و امنیت ═══
  { key: 't1405-p078', nameFa: 'تلویزیون هوشمند ۵۵ اینچ 4K — آکبند', nameEn: 'Smart TV 55-inch 4K (New)', descFa: 'آکبند لیماک کف تا برند کره‌ای — سقف تخمینی؛ نصب روی دیوار و تعمیر در میز خدمات', descEn: 'Brand-new 55-inch 4K smart TV', icon: 'tv', category: 'صوتی‌تصویری', brand: 'لیماک و برندهای کره‌ای', model: '۵۵ اینچ', basePrice: 108900000, refPrice: 320000000, warranty: 'گارانتی رسمی برند' },
  { key: 't1405-p079', nameFa: 'کیت دوربین مداربسته ۴ دوربین + دستگاه — آکبند', nameEn: 'CCTV Kit 4-Cam (New)', descFa: 'آکبند جنریک AHD تا داهوا/هایلوک/تابا؛ نصب و راه‌اندازی در میز خدمات', descEn: 'Brand-new 4-camera CCTV kit', icon: 'cctv', category: 'امنیت و نظارت', brand: 'داهوا/تابا/نگاهبان', model: '۴ دوربین + دستگاه', basePrice: 18900000, refPrice: 67000000, warranty: 'گارانتی رسمی برند' },
  { key: 't1405-p080', nameFa: 'آمپلی‌فایر چندکاناله حرفه‌ای — آکبند', nameEn: 'Pro Multi-Channel Amplifier (New)', descFa: 'آکبند — سالن/میزبانی/صوتی خودرو تا پایونیر و کنوود؛ تعمیر اسپیکر و آمپلی‌فایر در میز خدمات', descEn: 'Brand-new pro multi-channel amplifier', icon: 'amp', category: 'صوتی‌تصویری', brand: 'پایونیر/کنوود و مشابه', model: '۴-۵ کانال', basePrice: 5400000, refPrice: 159000000, warranty: 'گارانتی رسمی برند' },
  { key: 't1405-p081', nameFa: 'جک درب پارکینگ اتوماتیک + ریموت — آکبند', nameEn: 'Automatic Gate Opener Kit (New)', descFa: 'آکبند تک‌موتور/دوموتوره از موتوپارک/FAAC تا Nice و BFT — بازهٔ تخمینی؛ نصب، برنامه‌ریزی ریموت و تعمیر جک در میز خدمات', descEn: 'Brand-new automatic parking gate opener kit', icon: 'shield', category: 'امنیت و نظارت', brand: 'FAAC/Nice/موتوپارک', model: 'تک‌موتور/دوموتوره', basePrice: 32000000, refPrice: 95000000, warranty: 'گارانتی رسمی برند + نصب میز خدمات' },
];

/** انبارها و تأمین‌کنندگان — «لیست ارزان‌ترین انبارها با آدرس و راه‌های ارتباطی» */
export const WAREHOUSES_1405: WarehouseSeed[] = [
  { key: 'wh-valiasr-mobile', nameFa: 'پاساژهای موبایل خیابان ولیعصر (عمدهٔ موبایل تهران)', kind: 'PHYSICAL', website: '', phone: '', address: 'تهران، خیابان ولیعصر (محور چهارراه تا انقلاب) — پاساژهای تخصصی موبایل و تبلت', city: 'تهران', verified: true, notes: 'عمدهٔ موبایل/تبلت/آپارتمان قطعات؛ برای کف قیمت حداقل با ۳ پاساژ مقایسه شود؛ ساعت کاری ۱۰–۲۰ (جمعه‌ها نیم‌روز)' },
  { key: 'wh-reza', nameFa: 'بازار کامپیوتر رضا — چهارراه ولیعصر', kind: 'PHYSICAL', website: '', phone: '', address: 'تهران، چهارراه ولیعصر، بازار کامپیوتر رضا — طبقهٔ چهارم: واحدهای عمدهٔ موبایل و لوازم جانبی', city: 'تهران', verified: true, notes: 'موبایل، لوازم جانبی عمده، تعمیرات؛ پذیرش عمدهٔ ۱۰–۱۸' },
  { key: 'wh-jomhouri', nameFa: 'بازار جمهوری — لپ‌تاپ و قطعات (عمده)', kind: 'PHYSICAL', website: '', phone: '', address: 'تهران، خیابان جمهوری — پاساژهای لپ‌تاپ، قطعات و مانیتور', city: 'تهران', verified: true, notes: 'کف قیمت لپ‌تاپ/قطعات/ذخیره‌سازی؛ خرید عمدهٔ حداقل ۳ فروشگاه مقایسه شود' },
  { key: 'wh-paitakht', nameFa: 'مرکز کامپیوتر پایتخت', kind: 'PHYSICAL', website: '', phone: '', address: 'تهران، خیابان جمهوری، مرکز کامپیوتر پایتخت', city: 'تهران', verified: true, notes: 'قطعات، SSD/HDD، روتر و سوییچ، مانیتور' },
  { key: 'wh-alaeddin', nameFa: 'پاساژ علاءالدین', kind: 'PHYSICAL', website: '', phone: '', address: 'تهران، خیابان جمهوری، پاساژ علاءالدین', city: 'تهران', verified: true, notes: 'قطعات کامپیوتر، کنسول و گیمینگ، تعمیرگاه‌های تخصصی' },
  { key: 'wh-technolife', nameFa: 'تکنولایف (فروشگاه اینترنتی معتبر)', kind: 'ONLINE', website: 'https://www.technolife.com', phone: '021-91077500؛ 021-62816000؛ 021-58424000', address: 'سرویس سراسری — مرکز تماس هر روز ۸ تا ۲۴', city: 'تهران', verified: true, notes: 'قیمت‌گذاری روزانه موبایل/لپ‌تاپ/کنسول؛ مرجع «سقف فروش آنلاین»؛ ارسال سریع تهران' },
  { key: 'wh-mobit', nameFa: 'موبیت (فروشگاه اینترنتی کالای دیجیتال)', kind: 'ONLINE', website: 'https://www.mobit.ir', phone: '034-91002425', address: 'info@mobit.ir — شنبه تا چهارشنبه ۸–۲۱، پنجشنبه ۸–۲۰:۳۰', city: 'کرمان', verified: true, notes: 'قیمت‌های رقابتی موبایل/جانبی؛ مرجع مقایسهٔ آنلاین دوم' },
  { key: 'wh-torob', nameFa: 'ترب — موتور جستجوی قیمت (مقایسهٔ همهٔ فروشگاه‌ها)', kind: 'PRICE_AGGREGATOR', website: 'https://torob.com', phone: '', address: 'جستجوی آنلاین هر کالا و یافتن ارزان‌ترین فروشندهٔ فعال لحظه‌ای', city: 'تهران', verified: true, notes: 'قبل از هر خرید عمده، قیمت کالا در ترب استعلام شود؛ فیلتر «فروشندهٔ معتبر» فعال باشد' },
  { key: 'wh-baharestan', nameFa: 'محور لوازم خانگی بهارستان', kind: 'APPLIANCE', website: '', phone: '', address: 'تهران، خیابان بهارستان — فروشگاه‌های لوازم خانگی و صوتی‌تصویری', city: 'تهران', verified: false, notes: 'یخچال، ماشین لباسشویی، ساندبار و صوتی‌تصویری؛ اطلاعات تماس واحد باید پس از استعلام تکمیل شود' },
  { key: 'wh-sound', nameFa: 'پاساژهای صوتی‌تصویری جمهوری', kind: 'PHYSICAL', website: '', phone: '', address: 'تهران، خیابان جمهوری — پاساژهای تخصصی صوتی‌تصویری و دوربین', city: 'تهران', verified: true, notes: 'اسپیکر، ساندبار، دوربین، پروژکتور، گوپرو و DJI' },
  { key: 'wh-gaming', nameFa: 'واحدهای تخصصی کنسول و گیمینگ — بازار رضا و علاءالدین', kind: 'PHYSICAL', website: '', phone: '', address: 'تهران، چهارراه ولیعصر بازار رضا + پاساژ علاءالدین جمهوری — واحد کنسول و دسته', city: 'تهران', verified: true, notes: 'PS5/Xbox/VR/دسته؛ خرید عمدهٔ گیم‌نت با تخفیف توافقی' },
  // ─── افزودنی ۱۴۰۵/۹/۲۴ — سایت‌های فارسی‌زبان با دامنهٔ غیر ir. + بازارهای فیزیکی مکمل ───
  { key: 'wh-digikala', nameFa: 'دیجی‌کالا — مارکت‌پلیس ملی (دامنهٔ com فارسی‌زبان)', kind: 'MARKETPLACE', website: 'https://www.digikala.com', phone: '021-61930000؛ 021-91000100 (پشتیبانی ۲۴ ساعته)', address: 'سرویس سراسری — فروشندهٔ رسمی با ضمانت اصالت کالا', city: 'تهران', verified: true, notes: 'افزودنی ۱۴۰۵/۹/۲۴: عرضهٔ گستردهٔ لوازم خانگی آکبند با گارانتی؛ کف/سقف لیستینگ مبنای قیمت افزودنی بود' },
  { key: 'wh-basalam', nameFa: 'باسلام — بازار چندفروشندگی (دامنهٔ com فارسی‌زبان)', kind: 'MARKETPLACE', website: 'https://basalam.com', phone: '025-31075 (روزهای کاری ۹–۱۷)', address: 'info@basalam.com — پشتیبانی سراسری', city: 'قم', verified: true, notes: 'وسایل آشپزخانه و لوازم از هزاران فروشندهٔ مستقل؛ برای یافتن کف غیررسمی مقایسه شود' },
  { key: 'wh-modiseh', nameFa: 'مدیسه — فروشگاه آنلاین (دامنهٔ com فارسی‌زبان)', kind: 'MARKETPLACE', website: 'https://modiseh.com', phone: '', address: 'تماس پس از استعلام تکمیل شود', city: 'تهران', verified: false, notes: 'لوازم خانگی و کالای دیجیتال؛ مکمل مقایسهٔ قیمت آنلاین' },
  { key: 'wh-khanoumi', nameFa: 'خانومی — فروشگاه آنلاین (دامنهٔ com فارسی‌زبان)', kind: 'ONLINE', website: 'https://khanoumi.com', phone: '021-91200500', address: 'پشتیبانی آنلاین سراسری', city: 'تهران', verified: false, notes: 'مکمل دستهٔ لوازم برقی شخصی و کوچک' },
  { key: 'wh-amirkabir', nameFa: 'محور تاسیسات امیرکبیر — پکیج/رادیاتور/آبگرمکن/پمپ (عمده)', kind: 'APPLIANCE', website: '', phone: '', address: 'تهران، خیابان امیرکبیر (ناصرخسرو سابق) — از توپخانه تا مولوی', city: 'تهران', verified: true, notes: 'افزودنی ۱۴۰۵/۹/۲۴: محور اصلی تاسیسات ساختمانی تهران؛ حداقل ۳ واحد استعلام شود' },
  { key: 'wh-amjad', nameFa: 'پاساژ امجد — دوربین مداربسته و تجهیزات امنیتی', kind: 'PHYSICAL', website: '', phone: '', address: 'تهران، خیابان جمهوری اسلامی، پاساژ امجد', city: 'تهران', verified: true, notes: 'افزودنی ۱۴۰۵/۹/۲۴: عمدهٔ کیت مداربسته؛ نصب و راه‌اندازی در میز خدمات' },
];

/** ترتیب تأمین ارزان‌ترین انبارها به‌تفکیک دسته (اولویت اول = ارزان‌ترین) */
export const SUPPLIER_BY_CATEGORY: Record<string, string[]> = {
  'موبایل': ['wh-valiasr-mobile', 'wh-reza', 'wh-technolife', 'wh-mobit', 'wh-torob'],
  'لپ‌تاپ': ['wh-jomhouri', 'wh-paitakht', 'wh-technolife', 'wh-torob'],
  'تبلت': ['wh-valiasr-mobile', 'wh-reza', 'wh-technolife', 'wh-torob'],
  'مانیتور': ['wh-jomhouri', 'wh-paitakht', 'wh-alaeddin', 'wh-torob'],
  'کنسول و گیمینگ': ['wh-gaming', 'wh-alaeddin', 'wh-technolife', 'wh-torob'],
  'صوتی‌تصویری': ['wh-sound', 'wh-digikala', 'wh-jomhouri', 'wh-technolife', 'wh-torob'],
  'ساعت هوشمند': ['wh-valiasr-mobile', 'wh-reza', 'wh-technolife', 'wh-torob'],
  'ذخیره‌سازی': ['wh-paitakht', 'wh-jomhouri', 'wh-alaeddin', 'wh-torob'],
  'شبکه و مودم': ['wh-paitakht', 'wh-jomhouri', 'wh-torob'],
  'دوربین': ['wh-sound', 'wh-technolife', 'wh-torob'],
  'اداری و فروشگاهی': ['wh-jomhouri', 'wh-paitakht', 'wh-torob'],
  'پاور و جانبی': ['wh-reza', 'wh-valiasr-mobile', 'wh-mobit', 'wh-torob'],
  // ─── افزودنی ۱۴۰۵/۹/۲۴ — دسته‌های خانگی/تاسیسات ───
  'لوازم خانگی': ['wh-baharestan', 'wh-digikala', 'wh-technolife', 'wh-modiseh', 'wh-torob'],
  'سرمایش و گرمایش': ['wh-amirkabir', 'wh-digikala', 'wh-technolife', 'wh-torob'],
  'تاسیسات و انرژی': ['wh-amirkabir', 'wh-digikala', 'wh-torob'],
  'امنیت و نظارت': ['wh-amjad', 'wh-digikala', 'wh-torob'],
};

/** استثناهای سرانهٔ کالا — اگر کالا در این جدول بود، اولویت اینجا مقدم است */
export const SUPPLIER_BY_PRODUCT: SupplierMapEntry[] = [
  { productKeys: ['t1405-p006', 't1405-p007'], warehouses: ['wh-valiasr-mobile', 'wh-reza', 'wh-technolife', 'wh-torob'], note: 'گلکسی A56: کف بازار ولیعصر/رضا؛ سقف آنلاین تکنولایف — قیمت ۱۴۰۵/۹ لنگر ۱۴۶–۱۴۸م' },
  { productKeys: ['t1405-p009', 't1405-p010'], warehouses: ['wh-valiasr-mobile', 'wh-technolife', 'wh-torob'], note: 'آیفون: فقط اکتیو؛ حتماً هم‌قیمت روز ترب استعلام شود' },
  { productKeys: ['t1405-p027', 't1405-p028', 't1405-p030'], warehouses: ['wh-gaming', 'wh-alaeddin', 'wh-torob'], note: 'PS5: برای گیم‌نت خرید عمدهٔ توافقی (۲ دستهٔ اضافه رایج است)' },
  { productKeys: ['t1405-p032'], warehouses: ['wh-gaming', 'wh-technolife', 'wh-torob'], note: 'Meta Quest 3: نسخهٔ رجین — برای اسمارت لانچ' },
  { productKeys: ['t1405-p046'], warehouses: ['wh-paitakht', 'wh-technolife', 'wh-torob'], note: 'مودم TD-LTE: فعال‌سازی سیم‌کارت با اپراتور جداگانه است' },
  { productKeys: ['t1405-p055'], warehouses: ['wh-torob'], note: 'POS شاپرک: از طریق بانک/نمایندگی رسمی با قرارداد ملّی — قیمت توافقی' },
  // ─── افزودنی ۱۴۰۵/۹/۲۴ — سرانهٔ کالاهای آکبند خانگی/تاسیسات ───
  { productKeys: ['t1405-p060', 't1405-p061', 't1405-p062'], warehouses: ['wh-baharestan', 'wh-digikala', 'wh-technolife', 'wh-torob'], note: 'یخچال/فریزر آکبند: کف بهارستان/عمده، سقف لیستینگ آنلاین؛ نصب و تعمیر در میز خدمات' },
  { productKeys: ['t1405-p063', 't1405-p064'], warehouses: ['wh-baharestan', 'wh-digikala', 'wh-technolife', 'wh-torob'], note: 'لباسشویی/ظرفشویی: برند ایرانی کف بازار؛ نصب و تعمیر در میز خدمات' },
  { productKeys: ['t1405-p068', 't1405-p069', 't1405-p074'], warehouses: ['wh-amirkabir', 'wh-digikala', 'wh-torob'], note: 'اسپلیت/فن‌کویل: خرید آکبند + نصب و شارژ گاز میز خدمات؛ ۲۴۰۰۰ بازهٔ تخمینی است' },
  { productKeys: ['t1405-p077'], warehouses: ['wh-amirkabir', 'wh-digikala', 'wh-torob'], note: 'کیت خورشیدی: قیمت تخمینی کیت آماده؛ استعلام تخصصی نصب' },
  { productKeys: ['t1405-p078'], warehouses: ['wh-digikala', 'wh-technolife', 'wh-baharestan', 'wh-torob'], note: 'تلویزیون ۵۵: لیماک کف آنلاین؛ سقف برند کره‌ای تخمینی؛ نصب روی دیوار در میز خدمات' },
  { productKeys: ['t1405-p079'], warehouses: ['wh-amjad', 'wh-digikala', 'wh-torob'], note: 'کیت مداربسته: عمدهٔ امجد؛ نصب و راه‌اندازی در میز خدمات' },
  { productKeys: ['t1405-p081'], warehouses: ['wh-amjad', 'wh-digikala', 'wh-torob'], note: 'جک پارکینگ آکبند: استعلام برند/توان در امجد؛ قیمت بازهٔ تخمینی؛ نصب و برنامه‌ریزی ریموت در میز خدمات' },
];
