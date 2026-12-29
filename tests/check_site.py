#!/usr/bin/env python3
"""QC: internal links resolve, every page has title/meta/canonical, sitemap complete."""
import pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
pages = sorted(ROOT.rglob("index.html"))
errors, titles = [], set()
for p in pages:
    html = p.read_text()
    rel = p.relative_to(ROOT)
    for tag in ["<title>", 'name="description"', 'rel="canonical"', 'property="og:title"', "<h1"]:
        if tag not in html: errors.append(f"{rel}: missing {tag}")
    m = re.search(r"<title>(.*?)</title>", html)
    if m:
        if m.group(1) in titles: errors.append(f"{rel}: duplicate title")
        titles.add(m.group(1))
    for href in re.findall(r'href="([^"]+)"', html):
        if href.startswith(("http", "mailto:", "#")): continue
        target = (p.parent / href).resolve()
        ok = target.is_dir() and (target / "index.html").exists() or target.is_file()
        if not ok: errors.append(f"{rel}: broken link {href}")
sitemap = (ROOT / "sitemap.xml").read_text()
assert sitemap.count("<url>") == len(pages), "sitemap URL count != page count"
assert "Sitemap:" in (ROOT / "robots.txt").read_text()
for e in errors: print("ERROR", e)
print(f"Checked {len(pages)} pages, {len(titles)} unique titles, sitemap {sitemap.count('<url>')} URLs.")
sys.exit(1 if errors else 0)
