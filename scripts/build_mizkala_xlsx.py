# -*- coding: utf-8 -*-
# ساخت فایل اکسل «لیست قیمت و موجودی میز کالا — الو شتاب» از /tmp/mizkala_list.json
# طبق سیستم طراحی مهارت xlsx (base.py) + راست‌به‌چپ فارسی
import sys, os, json

XLSX_SKILL_DIR = "/home/z/my-project/skills/xlsx"
for sub in [XLSX_SKILL_DIR, os.path.join(XLSX_SKILL_DIR, "templates")]:
    if sub not in sys.path:
        sys.path.insert(0, sub)

import base
# فونت مناسب فارسی + تیتر پررنگ (Tahoma در اکسل اندروید/ویندوز همیشه در دسترس است)
base.FONT_NAME = "Tahoma"
base.HEADER_BOLD = True

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.properties import PageSetupProperties

DATA = json.load(open("/tmp/mizkala_list.json", encoding="utf-8"))
META = DATA["meta"]

# تاریخ استخراج → شمسی (همان الگوریتم)
def to_jalali(d):
    gy, gm, gd = d.year, d.month, d.day
    g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]
    gy2 = gy + 1 if gm > 2 else gy
    days = 355666 + 365 * gy + (gy2 + 3) // 4 - (gy2 + 99) // 100 + (gy2 + 399) // 400 + gd + g_d_m[gm - 1]
    jy = -1595 + 33 * (days // 12053)
    days %= 12053
    jy += 4 * (days // 1461)
    days %= 1461
    if days > 365:
        jy += (days - 1) // 365
        days = (days - 1) % 365
    jm = 1 + days // 31 if days < 186 else 7 + (days - 186) // 30
    jd = 1 + (days % 31 if days < 186 else (days - 186) % 30)
    return jy, jm, jd

from datetime import datetime
jy, jm, jd = to_jalali(datetime.utcnow())
EXTRACT_JALALI = f"{jy}/{jm:02d}/{jd:02d}"

def fa_digits(s):
    return str(s).translate(str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹"))

FMT_INT = "#,##0"

def setup_rtl_sheet(ws, title, last_col):
    base.setup_sheet(ws, title=title, last_col=last_col)
    ws.sheet_view.rightToLeft = True

def align_text_fa():
    return Alignment(horizontal="right", vertical="center", wrap_text=False)

def align_text_fa_wrap():
    return Alignment(horizontal="right", vertical="center", wrap_text=True)

def align_num():
    return Alignment(horizontal="right", vertical="center")

def align_center():
    return Alignment(horizontal="center", vertical="center")

def write_headers(ws, headers):
    for col_idx, h in enumerate(headers, start=2):
        ws.cell(row=4, column=col_idx, value=h)
    base.style_header_row(ws, row_num=4, col_start=2, col_end=len(headers) + 1)

def write_data(ws, rows_values, num_cols, name_col=None):
    """rows_values: list of lists (بدون ستون ردیف — ردیف خودکار اضافه می‌شود)"""
    for i, vals in enumerate(rows_values):
        row_num = 5 + i
        ws.cell(row=row_num, column=2, value=i + 1)  # ردیف
        for offset, value in enumerate(vals):
            ws.cell(row=row_num, column=3 + offset, value=value)
        base.style_data_row(ws, row_num=row_num, col_start=2, col_end=num_cols + 1, row_index=i)
        # هم‌ترازی فارسی
        for col in range(2, num_cols + 2):
            c = ws.cell(row=row_num, column=col)
            if isinstance(c.value, (int, float)):
                c.alignment = align_num()
            else:
                c.alignment = align_text_fa()
        ws.cell(row=row_num, column=2).alignment = align_center()
        if name_col:
            c = ws.cell(row=row_num, column=name_col)
            c.alignment = align_text_fa_wrap()
            if isinstance(c.value, str) and len(c.value) > 48:
                ws.row_dimensions[row_num].height = 34

def write_notes(ws, start_row, notes, last_col):
    r = start_row
    for line in notes:
        ws.merge_cells(start_row=r, start_column=2, end_row=r, end_column=last_col)
        c = ws.cell(row=r, column=2, value=line)
        c.font = base.font_caption()
        c.alignment = Alignment(horizontal="right", vertical="center", wrap_text=False)
        ws.row_dimensions[r].height = 16
        r += 1

wb = Workbook()
wb.properties.creator = "ChiziNi team"

# ═══════════════ برگهٔ ۱: میز کالا — قابل فروش ═══════════════
ws1 = wb.active
ws1.title = "میز کالا (قابل فروش)"
H1 = ["ردیف", "نام کالا", "بخش", "دسته", "برند و مدل", "قیمت نمایشی (تومان)",
      "مرجع فروش", "موجودی", "منبع موجودی", "تاریخ قیمت", "افزودنی پرداخت", "پیک (تومان)"]
LAST1 = len(H1) + 1  # تا ستون M
setup_rtl_sheet(ws1, "لیست قیمت و موجودی میز کالا — الو شتاب", LAST1)
write_headers(ws1, H1)

rows1 = []
for r in DATA["visible"]:
    is_sw = r["section"] == "SOFTWARE"
    rows1.append([
        r["nameFa"],
        "نرم‌افزار" if is_sw else "کالا",
        r["category"],
        r["brand"] or "—",
        r["price"],
        r["priceStore"] or "—",
        "نامحدود" if is_sw else r["stock"],  # نرم‌افزار = ارسال دیجیتال
        r["stockSource"] or "—",
        fa_digits(r["priceDate"]) if r["priceDate"] else "—",
        r["markupPct"],
        r["courierFee"],
    ])
GOODS_STOCK = sum(r["stock"] for r in DATA["visible"] if r["section"] == "GOODS")
write_data(ws1, rows1, len(H1), name_col=3)
# فرمت اعداد
for i in range(len(rows1)):
    rn = 5 + i
    ws1.cell(row=rn, column=7).number_format = FMT_INT   # قیمت
    ws1.cell(row=rn, column=9).number_format = "0"       # موجودی
    ws1.cell(row=rn, column=12).number_format = "0%"     # افزودنی
    ws1.cell(row=rn, column=13).number_format = FMT_INT  # پیک
# سطر جمع
t1 = 5 + len(rows1)
ws1.cell(row=t1, column=3, value=f"جمع اقلام قابل فروش: {fa_digits(len(rows1))} قلم (کالا {fa_digits(META['totals']['visibleGoods'])} + نرم‌افزار {fa_digits(META['totals']['visibleSoftware'])})")
ws1.cell(row=t1, column=9, value=GOODS_STOCK)
ws1.cell(row=t1, column=8, value="موجودی کل کالاها:")
base.style_total_row(ws1, row_num=t1, col_start=2, col_end=LAST1)
ws1.cell(row=t1, column=9).number_format = "0"
ws1.cell(row=t1, column=3).alignment = align_text_fa()
ws1.cell(row=t1, column=9).alignment = align_num()
n1 = t1 + 2
write_notes(ws1, n1, [
    f"منبع: پایگاه‌دادهٔ الو شتاب — بازتولید دقیق منطق میز کالا (پلن v3)؛ تاریخ استخراج: {fa_digits(EXTRACT_JALALI)} (۲۰۲۶/۱۱/۲۲).",
    f"قیمت نمایشی هر کالا = گران‌ترین استعلامِ فعالِ فروشگاه‌ها؛ بدون فروشگاه فعال = قیمت ثبت‌شدهٔ انبار. افزودنی پرداخت = سهم کارشناس {fa_digits('18')}٪ + پلتفرم {fa_digits('12')}٪ — فقط در صفحهٔ پرداخت اعمال می‌شود.",
    f"موجودی از بروزترین استعلام انبارها خوانده شده است. حداقل مبلغ فاکتور: {fa_digits('5,000,000')} تومان. پیک: کالای سبک {fa_digits('250,000')} / سنگین {fa_digits('750,000')} / نرم‌افزار صفر.",
    f"گیت تازگی (پیام ۱۲): فقط قیمت‌های بعد از {fa_digits('1405/08/10')} معتبرند — اقلام کهنه در برگهٔ «در انتظار استعلام قیمت» آمده‌اند.",
], LAST1)
base.auto_fit_columns(ws1, min_width=8, max_width=38, header_row=4, data_start_row=5)
for col, w in {"G": 16, "I": 10, "L": 11, "M": 14}.items():
    ws1.column_dimensions[col].width = w
ws1.sheet_properties.pageSetUpPr = PageSetupProperties(fitToPage=True)
ws1.page_setup.orientation = "landscape"
ws1.page_setup.fitToWidth = 1
ws1.page_setup.fitToHeight = 0
ws1.print_title_rows = "4:4"

# ═══════════════ برگهٔ ۲: در انتظار استعلام قیمت ═══════════════
ws2 = wb.create_sheet("در انتظار استعلام قیمت")
H2 = ["ردیف", "نام کالا", "دسته", "قیمت ثبت‌شده (تومان)", "موجودی ثبت‌شده", "وضعیت قیمت", "توضیح"]
LAST2 = len(H2) + 1
setup_rtl_sheet(ws2, "اقلام فعال ولی پنهان از میز عمومی — نیاز به استعلام تازهٔ انبار", LAST2)
write_headers(ws2, H2)
rows2 = []
for r in DATA["pending"]:
    rows2.append([
        r["nameFa"], r["category"], r["registeredPrice"], r["stock"],
        "در انتظار بازبینی",
        f"تاریخ قیمت: {fa_digits(r['priceDate']) if r['priceDate'] else 'بدون تاریخ'} — پیش از مرز تازگی {fa_digits('1405/08/10')}؛ در میز عمومی نمایش داده نمی‌شود.",
    ])
write_data(ws2, rows2, len(H2), name_col=3)
for i in range(len(rows2)):
    ws2.cell(row=5 + i, column=5).number_format = FMT_INT
    ws2.cell(row=5 + i, column=6).number_format = "0"
    if len(rows2[i][5]) > 60:
        ws2.row_dimensions[5 + i].height = 34
t2 = 5 + len(rows2)
ws2.cell(row=t2, column=3, value=f"جمع اقلام در انتظار استعلام: {fa_digits(len(rows2))} قلم")
base.style_total_row(ws2, row_num=t2, col_start=2, col_end=LAST2)
ws2.cell(row=t2, column=3).alignment = align_text_fa()
write_notes(ws2, t2 + 2, [
    "این اقلام فعال هستند ولی چون تاریخ قیمتشان قبل از مرز تازگی است، در میز عمومی پنهان‌اند؛ پس از استعلام تازهٔ انبار و تأیید ادمین نمایش داده می‌شوند.",
], LAST2)
base.auto_fit_columns(ws2, min_width=8, max_width=38, header_row=4, data_start_row=5)
for col, w in {"E": 17, "F": 11}.items():
    ws2.column_dimensions[col].width = w
ws2.sheet_properties.pageSetUpPr = PageSetupProperties(fitToPage=True)
ws2.page_setup.orientation = "landscape"
ws2.page_setup.fitToWidth = 1
ws2.page_setup.fitToHeight = 0

# ═══════════════ برگهٔ ۳: غیرفعال و آزمونی ═══════════════
ws3 = wb.create_sheet("غیرفعال و آزمونی")
H3 = ["ردیف", "نام کالا", "دسته", "قیمت (تومان)", "موجودی", "توضیح"]
LAST3 = len(H3) + 1
setup_rtl_sheet(ws3, "کالاهای غیرفعال (نمایش داده نمی‌شوند)", LAST3)
write_headers(ws3, H3)
rows3 = []
for r in DATA["inactive"]:
    reason = "رکورد آزمونِ پنل — غیرفعال" if "آزمون" in r["nameFa"] else "قیمت کهنهٔ ۱۴۰۴ — غیرفعال (جایگزین با کالاهای پژوهش‌شدهٔ پیام ۱۱)"
    rows3.append([r["nameFa"], r["category"], r["registeredPrice"], r["stock"], reason])
write_data(ws3, rows3, len(H3), name_col=3)
for i in range(len(rows3)):
    ws3.cell(row=5 + i, column=5).number_format = FMT_INT
    ws3.cell(row=5 + i, column=6).number_format = "0"
    if len(rows3[i][4]) > 60:
        ws3.row_dimensions[5 + i].height = 34
t3 = 5 + len(rows3)
ws3.cell(row=t3, column=3, value=f"جمع اقلام غیرفعال: {fa_digits(len(rows3))} قلم")
base.style_total_row(ws3, row_num=t3, col_start=2, col_end=LAST3)
ws3.cell(row=t3, column=3).alignment = align_text_fa()
write_notes(ws3, t3 + 2, [
    "این اقلام غیرفعال‌اند و در هیچ بخشی از اپ نمایش داده نمی‌شوند؛ فقط برای گزارش و تاریخچه نگه داشته شده‌اند.",
], LAST3)
base.auto_fit_columns(ws3, min_width=8, max_width=38, header_row=4, data_start_row=5)
for col, w in {"E": 17, "F": 11}.items():
    ws3.column_dimensions[col].width = w
ws3.sheet_properties.pageSetUpPr = PageSetupProperties(fitToPage=True)
ws3.page_setup.orientation = "landscape"
ws3.page_setup.fitToWidth = 1
ws3.page_setup.fitToHeight = 0

OUT = "/home/z/my-project/download/لیست-قیمت-موجودی-میز-کالا.xlsx"
wb.save(OUT)
print("SAVED:", OUT)
print("Sheets:", wb.sheetnames)
