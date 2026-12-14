#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""inject_prompt.py — جاسازی متن پرامپت v2.1 در assets/index.html دو اپ آفلاین تست
   استفاده: python3 inject_prompt.py <index.html> <PROMPT.md>
   نویسنده: ChiziNi team
"""
import sys, re, pathlib

html_path, md_path = sys.argv[1], sys.argv[2]
html = pathlib.Path(html_path).read_text(encoding='utf-8')
md = pathlib.Path(md_path).read_text(encoding='utf-8').strip()

pat = re.compile(r'(<script type="text/plain" id="promptRaw">).*?(</script>)', re.S)
if not pat.search(html):
    print('ERROR: promptRaw block not found in ' + html_path)
    sys.exit(1)
new_html = pat.sub(lambda m: m.group(1) + '\n' + md + '\n' + m.group(2), html, count=1)
pathlib.Path(html_path).write_text(new_html, encoding='utf-8')

# بررسی صحت
m = pat.search(new_html)
inner = m.group(0)
ver = re.search(r'نسخهٔ\s*۲٫۱', inner)
print('OK injected', md_path, '->', html_path, '| len:', len(md), '| v2.1 in prompt:', bool(ver))
