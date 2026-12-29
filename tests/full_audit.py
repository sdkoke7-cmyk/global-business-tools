#!/usr/bin/env python3
"""FULL SYSTEM AUDIT: 260 halaman, link/tombol, produk, SEO, keamanan, performa.
Keluar nonzero bila ada bug. Cetak ringkasan hitungan untuk laporan."""
import csv, json, pathlib, re, sys, zipfile
import xml.etree.ElementTree as ET
from html.parser import HTMLParser

ROOT = pathlib.Path(__file__).resolve().parent.parent
LANGS = ["en","id","es","pt","fr","de","ar","hi","ja","zh","it","nl","pl","tr","ru","uk","ko","vi","th","ms"]
SLUGS = ["","tools/","profit-calculator/","profit-margin-calculator/","product-pricing-calculator/",
"marketplace-fee-calculator/","business-expense-calculator/","food-cost-calculator/",
"break-even-calculator/","about/","contact/","privacy-policy/","terms/"]
CALCS = {"profit-calculator":"profit","profit-margin-calculator":"margin",
"product-pricing-calculator":"pricing","marketplace-fee-calculator":"marketplace",
"business-expense-calculator":"expenses","food-cost-calculator":"foodCost",
"break-even-calculator":"breakEven"}
DOMAIN = "https://global-business-tools.pages.dev"
errors, counts = [], {}
def err(m): errors.append(m)
def bump(k, n=1): counts[k] = counts.get(k, 0) + n

class P(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.tags=[]; self.text=[]; self.ids=[]; self.hrefs=[]; self.srcs=[]
        self.buttons=[]; self.inputs=[]; self.labels=set(); self.metas=[]
        self.links=[]; self.scripts=[]; self.imgs=[]; self.options=[]
        self._script=None; self._title=False; self.title=""
    def handle_starttag(self, tag, attrs):
        a=dict(attrs); self.tags.append(tag)
        if "id" in a: self.ids.append(a["id"])
        if tag=="a" and "href" in a: self.hrefs.append(a["href"])
        if tag in ("script","img") and "src" in a: self.srcs.append(a["src"])
        if tag=="button": self.buttons.append(a)
        if tag=="input": self.inputs.append(a)
        if tag=="label" and "for" in a: self.labels.add(a["for"])
        if tag=="meta": self.metas.append(a)
        if tag=="link": self.links.append(a)
        if tag=="img": self.imgs.append(a)
        if tag=="option": self.options.append(a)
        if tag=="script": self._script=a
        if tag=="title": self._title=True
    def handle_endtag(self, tag):
        if tag=="script": self._script=None
        if tag=="title": self._title=False
    def handle_data(self, d):
        if self._title: self.title+=d
        if self._script is not None: self.scripts.append((self._script, d))
        elif d.strip(): self.text.append(d.strip())

pages = {}
for lang in LANGS:
    for slug in SLUGS:
        p = ROOT/(slug if lang=="en" else f"{lang}/{slug}")/"index.html"
        if not p.exists(): err(f"missing page {lang}/{slug}"); continue
        html = p.read_text(); parser = P(); parser.feed(html)
        pages[(lang,slug)] = (p, html, parser); bump("pages")
        rel = f"{lang}/{slug or 'home'}"
        # tidak kosong, struktur dasar
        if len(html) < 1500: err(f"{rel}: page too small {len(html)}")
        if len(" ".join(parser.text)) < 300: err(f"{rel}: little visible text")
        for t in ("html","head","body","header","main","footer","h1"):
            if t not in parser.tags: err(f"{rel}: missing <{t}>")
        if parser.tags.count("h1") != 1: err(f"{rel}: h1 count {parser.tags.count('h1')}")
        # title/meta/canonical/og/hreflang
        if not parser.title.strip(): err(f"{rel}: empty title")
        desc = [m.get("content","") for m in parser.metas if m.get("name")=="description"]
        if not desc or len(desc[0]) < (15 if lang in ("ja","zh","ko","th") else 40): err(f"{rel}: meta description short/missing")
        if any("noindex" in (m.get("content","")) for m in parser.metas): err(f"{rel}: noindex")
        canon = [l.get("href") for l in parser.links if l.get("rel")=="canonical"]
        want = DOMAIN + "/" + (f"{lang}/" if lang!="en" else "") + slug
        if canon != [want]: err(f"{rel}: canonical {canon} != {want}")
        hrefs_alt = {l.get("hreflang"): l.get("href") for l in parser.links if l.get("rel")=="alternate"}
        for l in LANGS+["x-default"]:
            if l not in hrefs_alt: err(f"{rel}: hreflang {l} missing")
            elif not hrefs_alt[l].startswith(DOMAIN+"/"): err(f"{rel}: hreflang {l} not absolute https")
        if hrefs_alt.get(lang) != want: err(f"{rel}: self hreflang != canonical")
        if hrefs_alt.get("x-default") != DOMAIN+"/"+slug: err(f"{rel}: x-default wrong")
        # JSON-LD valid
        ld = [d for a,d in parser.scripts if a.get("type")=="application/ld+json"]
        if (slug=="" or slug.strip("/") in CALCS) and not ld: err(f"{rel}: no JSON-LD")
        for d in ld:
            try: json.loads(d)
            except Exception as e: err(f"{rel}: JSON-LD invalid {e}")
            bump("jsonld")
        # duplicate ids, labels
        if len(parser.ids) != len(set(parser.ids)): err(f"{rel}: duplicate ids {[i for i in parser.ids if parser.ids.count(i)>1]}")
        for inp in parser.inputs:
            if inp.get("id") and inp.get("type") not in ("search",) and inp["id"] not in parser.labels \
               and not inp.get("aria-label"):
                err(f"{rel}: input {inp.get('id')} no label")
        # aset lokal ada; eksternal hanya analytics
        for src in parser.srcs:
            bump("assets")
            if src.startswith("http"):
                if "static.cloudflareinsights.com" not in src: err(f"{rel}: external src {src}")
            else:
                target = (ROOT/src.lstrip("/")) if src.startswith("/") else (p.parent/src)
                if not target.resolve().is_file(): err(f"{rel}: broken asset {src}")
        for img in parser.imgs:
            if "alt" not in img: err(f"{rel}: img no alt")
        # link: tidak mati, tidak palsu
        for href in parser.hrefs:
            bump("links")
            if href in ("#","") or href.startswith("javascript:"): err(f"{rel}: dead/fake link {href!r}")
            elif href.startswith("http"):
                if not href.startswith("https://"): err(f"{rel}: non-https link {href}")
                bump("external_links")
            elif href.startswith("mailto:"): bump("mailto")
            elif href.startswith("#"):
                if href[1:] not in parser.ids: err(f"{rel}: anchor {href} no target")
            else:
                clean = href.split("#")[0].split("?")[0]
                target = (ROOT/clean.lstrip("/")) if clean.startswith("/") else (p.parent/clean)
                target = target.resolve()
                if not (target.is_file() or (target.is_dir() and (target/"index.html").exists())):
                    err(f"{rel}: broken internal link {href}")
        # tombol: semua harus punya tipe & fungsi dikenal
        for b in parser.buttons:
            bump("buttons")
            cls = b.get("class","")
            if "nav-toggle" in cls:
                if b.get("aria-expanded") is None: err(f"{rel}: nav-toggle no aria-expanded")
            elif b.get("type")=="submit": pass
            else: err(f"{rel}: button without known function {b}")
        # header/footer/nav/selector/logo
        for needle in ('id="lang-select"','id="site-nav"','class="logo"',"nav-toggle"):
            if needle not in html: err(f"{rel}: missing {needle}")
        opts = [o for o in parser.options if o.get("value") in LANGS]
        if len(opts)!=len(LANGS): err(f"{rel}: lang options {len(opts)}")
        for o in opts:
            bump("lang_options")
            url = o.get("data-url","")
            path = url[len(DOMAIN):] if url.startswith(DOMAIN) else url
            target = (ROOT/path.lstrip("/")).resolve() if path.startswith("/") else None
            if not path.startswith("/") or not (target.is_dir() and (target/"index.html").exists()):
                err(f"{rel}: lang option {o.get('value')} bad url {url}")
        sel = [o for o in opts if "selected" in o]
        if len(sel)!=1 or sel[0].get("value")!=lang: err(f"{rel}: selected lang wrong {sel}")
        if lang=="ar" and 'dir="rtl"' not in html: err(f"{rel}: ar not rtl")
        if lang!="ar" and 'dir="rtl"' in html: err(f"{rel}: unexpected rtl")
        if f'<html lang="{lang}"' not in html: err(f"{rel}: html lang attr")
        # script app.js + GBT_I18N urutan
        if '/assets/app.js' not in html: err(f"{rel}: app.js not loaded")
        if "GBT_I18N" not in html: err(f"{rel}: GBT_I18N missing")
        elif html.index("GBT_I18N") > html.index("/assets/app.js"): err(f"{rel}: GBT_I18N after app.js")
        m = re.search(r"GBT_I18N\s*=\s*(\[.*?\]);", html, re.S)
        if m:
            try:
                msgs = json.loads(m.group(1))
                if len(msgs)!=7 or any(not x.strip() for x in msgs): err(f"{rel}: GBT_I18N msgs {msgs}")
            except Exception as e: err(f"{rel}: GBT_I18N parse {e}")
        # analytics tepat 1
        if html.count("cloudflareinsights")!=1: err(f"{rel}: analytics count {html.count('cloudflareinsights')}")
        # logo: merek tidak diterjemahkan, href tidak kosong
        lm = re.search(r'<a class="logo" href="([^"]*)">(.*?)</a>', html)
        if not lm or lm.group(1) in ("","#"): err(f"{rel}: logo href empty")
        elif lm.group(2) != "Global<span>Business</span>Tools": err(f"{rel}: logo brand translated {lm.group(2)}")
        # kalkulator wiring
        slugname = slug.strip("/")
        if slugname in CALCS:
            bump("calc_pages")
            if f'data-calc="{CALCS[slugname]}"' not in html: err(f"{rel}: data-calc mismatch")
            outs = re.findall(r'data-out="([^"]+)"', html)
            if len(outs) < 3: err(f"{rel}: too few data-out {outs}")
            if 'type="submit"' not in html: err(f"{rel}: no submit button")
            if 'class="form-error"' not in html: err(f"{rel}: no error box")
            for inp in parser.inputs:
                if inp.get("name") and inp.get("data-min") is None: err(f"{rel}: input {inp['name']} no data-min")

# title/meta unik global
titles = [(lang, v[2].title) for (lang,slug),v in pages.items()]
if len(set(titles)) != len(titles): err(f"duplicate titles within language: {len(titles)-len(set(titles))}")
descs = []
for (lang,slug),(p,html,parser) in pages.items():
    descs += [m.get("content","") for m in parser.metas if m.get("name")=="description"]
if len(set(descs)) != len(descs): err(f"duplicate meta descriptions: {len(descs)-len(set(descs))}")
counts["unique_titles"]=len(set(t for _,t in titles)); counts["unique_descs"]=len(set(descs))

# tools search/filter ada di semua bahasa
for lang in LANGS:
    html = pages[(lang,"tools/")][1]
    for needle in ('id="tool-search"','id="tool-category"','id="tools-empty"'):
        if needle not in html: err(f"{lang}/tools: missing {needle}")
    cards = html.count('class="card tool-card"')
    if cards != 7: err(f"{lang}/tools: tool cards {cards} != 7")
    bump("tool_cards", cards)

# produk digital: XLSX rumus, CSV, README, harga/status, tanpa tombol beli palsu
try:
    import openpyxl
except ImportError:
    openpyxl = None; err("openpyxl unavailable for XLSX audit")
prod_dir = ROOT/"products"
xlsx_files = sorted(prod_dir.glob("*.xlsx")); csv_files = sorted(prod_dir.glob("*.csv"))
if len(xlsx_files)!=3: err(f"xlsx count {len(xlsx_files)}")
if len(csv_files)!=3: err(f"csv count {len(csv_files)}")
for xf in xlsx_files:
    bump("xlsx")
    if not zipfile.is_zipfile(xf): err(f"{xf.name}: not valid zip/xlsx"); continue
    if openpyxl:
        wb = openpyxl.load_workbook(xf)
        formulas = 0
        for ws in wb.worksheets:
            for row in ws.iter_rows():
                for c in row:
                    if isinstance(c.value,str) and c.value.startswith("="):
                        formulas += 1
                        if re.search(r"#(REF|VALUE|DIV/0|NAME)", c.value): err(f"{xf.name}: bad formula {c.value}")
        bump("xlsx_formulas", formulas)
        if formulas==0: err(f"{xf.name}: no formulas")
for cf in csv_files:
    bump("csv")
    rows = list(csv.reader(cf.open()))
    if len(rows)<3: err(f"{cf.name}: too few rows")
    widths = {len(r) for r in rows if r}
    if len(widths)!=1: err(f"{cf.name}: inconsistent columns {widths}")
readme = (prod_dir/"README.md").read_text()
for name in ("Small Business Profit Spreadsheet","Online Seller Pricing Toolkit","Food Business Cost"):
    if name not in readme: err(f"products README missing {name}")
home = pages[("en","")][1]
for price in ("$9","$12"):
    if price not in home: err(f"homepage missing price {price}")
if re.search(r"(?i)buy now|add to cart|checkout", home): err("homepage fake buy button text")
# tidak ada tombol beli palsu di mana pun
for (lang,slug),(p,html,parser) in pages.items():
    if re.search(r'href="[^"]*(checkout|cart|buy)[^"]*"', html): err(f"{lang}/{slug}: fake buy link")


# larangan kata "gratis/free" + padanan semua bahasa di teks publik (Sdk)
FREE_WORDS=[r"\bfree\b",r"gratis",r"percuma",r"gratuit",r"kostenlos",r"مجاني",r"मुफ़्त",r"無料",r"免费",r"무료",r"miễn phí",r"ฟรี(?!แลนซ์)",r"bezpłatn",r"ücretsiz",r"бесплат",r"безкоштовн"]
for (lang,slug),(p,html,parser) in pages.items():
    for pat in FREE_WORDS:
        if re.search(pat,html,re.I): err(f"{lang}/{slug}: free-word {pat} in public text")

# SEO: sitemap/robots
sm = (ROOT/"sitemap.xml").read_text()
root_el = ET.fromstring(sm)
ns = {"s":"http://www.sitemaps.org/schemas/sitemap/0.9","x":"http://www.w3.org/1999/xhtml"}
urls = root_el.findall("s:url", ns); counts["sitemap_urls"]=len(urls)
if len(urls)!=268: err(f"sitemap urls {len(urls)}")
locs = [u.find("s:loc",ns).text for u in urls]
if len(set(locs))!=268: err("sitemap duplicate locs")
for u,loc in zip(urls,locs):
    if not loc.startswith(DOMAIN+"/"): err(f"sitemap loc not https domain {loc}")
    alts = u.findall("x:link", ns)
    want_alts = 3 if "/guides/" in loc else len(LANGS)+1
    if len(alts)!=want_alts: err(f"sitemap {loc}: alternates {len(alts)}")
robots = (ROOT/"robots.txt").read_text()
if "Allow: /" not in robots or f"Sitemap: {DOMAIN}/sitemap.xml" not in robots: err("robots.txt wrong")
if "Disallow: /" in robots: err("robots disallows all")

# keamanan/performa
headers = (ROOT/"_headers").read_text()
for h in ("X-Content-Type-Options","Referrer-Policy","X-Frame-Options","Permissions-Policy"):
    if h not in headers: err(f"_headers missing {h}")
css = (ROOT/"assets/style.css").read_text(); js = (ROOT/"assets/app.js").read_text()
counts["css_bytes"]=len(css); counts["js_bytes"]=len(js)
if "@import" in css or "http" in css: err("css external dependency")
if "eval(" in js or "innerHTML" in js: err("js eval/innerHTML risk")
sizes = [len(v[1]) for v in pages.values()]
counts["page_bytes_max"]=max(sizes); counts["page_bytes_avg"]=sum(sizes)//len(sizes)
if max(sizes) > 60000: err(f"page too large {max(sizes)}")
# responsivitas: breakpoint, grid min(), wrap
for needle in ("@media(max-width:820px)","@media(max-width:560px)","@media(max-width:400px)",
 "@media(max-width:340px)","@media(min-width:1280px)","minmax(min(300px,100%),1fr)",
 "overflow-x:hidden","min-height:48px","min-height:44px","font-size:16px"):
    if needle not in css: err(f"css responsive missing {needle}")
# RTL mobile nav tidak boleh dipaksa row
if '[dir="rtl"] nav#site-nav{flex-direction:row}' in css: err("css RTL mobile nav forced row (bug)")
# favicon + verifikasi google
if not (ROOT/"favicon.svg").exists(): err("favicon missing")
gv = list(ROOT.glob("google*.html"))
if len(gv)!=1: err(f"google verification files {len(gv)}")

print("COUNTS", json.dumps(counts, sort_keys=True))
if errors:
    print(f"ERRORS {len(errors)}")
    for e in errors[:60]: print("ERROR", e)
    sys.exit(1)
print("FULL AUDIT PASSED: no errors")
