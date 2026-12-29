#!/usr/bin/env python3
"""QC multibahasa: halaman per bahasa, hreflang, canonical, selector, kebocoran Inggris."""
import json, pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
LANGS = ["en","id","es","pt","fr","de","ar","hi","ja","zh","it","nl","pl","tr","ru","uk","ko","vi","th","ms"]
SLUGS = ["","tools/","profit-calculator/","profit-margin-calculator/","product-pricing-calculator/",
"marketplace-fee-calculator/","business-expense-calculator/","food-cost-calculator/",
"break-even-calculator/","about/","contact/","privacy-policy/","terms/"]
DOMAIN = "https://global-business-tools.pages.dev"
errors, leaks = [], {}
strings = json.loads((ROOT/"i18n/strings-en.json").read_text())
for lang in LANGS:
    d = {} if lang=="en" else json.loads((ROOT/f"i18n/{lang}.json").read_text())
    if lang!="en" and len(d)!=len(strings): errors.append(f"{lang}: dict {len(d)} != {len(strings)}")
    same = [k for k,v in d.items() if k==v and len(k)>25]
    leaks[lang]=len(same)
    for slug in SLUGS:
        p = ROOT/(slug if lang=="en" else f"{lang}/{slug}")/"index.html"
        if not p.exists(): errors.append(f"missing {p.relative_to(ROOT)}"); continue
        s = p.read_text()
        if f'<html lang="{lang}"' not in s: errors.append(f"{lang}/{slug}: lang attr")
        if lang=="ar" and 'dir="rtl"' not in s: errors.append(f"ar/{slug}: no rtl")
        for l in LANGS+["x-default"]:
            if f'hreflang="{l}"' not in s: errors.append(f"{lang}/{slug}: hreflang {l}")
        canon = f"{DOMAIN}/" + (f"{lang}/" if lang!="en" else "") + slug
        if f'<link rel="canonical" href="{canon}">' not in s: errors.append(f"{lang}/{slug}: canonical")
        if 'id="lang-select"' not in s: errors.append(f"{lang}/{slug}: no selector")
        if len(re.findall(r'<option value="[a-z]{2}" data-url=', s)) != len(LANGS): errors.append(f"{lang}/{slug}: selector options")
        if "noindex" in s: errors.append(f"{lang}/{slug}: noindex!")
sitemap = (ROOT/"sitemap.xml").read_text()
if sitemap.count("<url>") != 260: errors.append(f"sitemap urls {sitemap.count('<url>')} != 260")
if sitemap.count('hreflang="x-default"') != 260: errors.append("sitemap x-default count")
for e in errors[:40]: print("ERROR", e)
print(f"Checked {len(LANGS)*len(SLUGS)} pages, sitemap 260 URLs, untranslated-long-strings per lang: {leaks}")
sys.exit(1 if errors else 0)
