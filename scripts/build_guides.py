#!/usr/bin/env python3
"""Build EN+ID business guides (quality content, internal links to calculators).
Re-runnable. Guides exist only in en/id; hreflang en/id/x-default."""
import pathlib, re, json
ROOT = pathlib.Path(__file__).resolve().parent.parent
DOMAIN = "https://global-business-tools.pages.dev"

GUIDES = {
 "": {
  "en": ("Business Guides for Small Business Owners",
         "Practical guides on pricing, marketplace fees, food cost, profit margin and break-even for small business owners, online sellers and food entrepreneurs.",
         """<p class="lead">Short, practical guides that connect real business questions to the right calculator.</p>
<h2>Guides</h2><ul>
<li><a href="pricing-and-marketplace-fees/">How to price a product after marketplace fees</a> — set a selling price that still leaves profit after commission and order fees.</li>
<li><a href="food-cost-and-menu-pricing/">Food cost and menu pricing</a> — cost per portion, food cost percentage and a menu price that covers ingredients and packaging.</li>
<li><a href="profit-margin-and-break-even/">Profit margin vs markup, and your break-even point</a> — read margin correctly and know how many units cover fixed costs.</li></ul>
<p>Prefer to calculate directly? Open <a href="../tools/">all business calculators</a>.</p>"""),
  "id": ("Panduan Bisnis untuk Pemilik Usaha Kecil",
         "Panduan praktis harga jual, biaya marketplace, food cost, margin keuntungan dan titik impas untuk UMKM, penjual online dan pemilik usaha kuliner.",
         """<p class="lead">Panduan singkat dan praktis yang menghubungkan kebutuhan usaha nyata ke kalkulator yang tepat.</p>
<h2>Panduan</h2><ul>
<li><a href="pricing-and-marketplace-fees/">Cara menentukan harga jual setelah biaya marketplace</a> — harga yang tetap menyisakan keuntungan setelah komisi dan biaya pesanan.</li>
<li><a href="food-cost-and-menu-pricing/">Food cost dan harga menu</a> — HPP per porsi, persen food cost, dan harga menu yang menutup bahan serta kemasan.</li>
<li><a href="profit-margin-and-break-even/">Margin keuntungan vs markup, dan titik impas</a> — membaca margin dengan benar dan tahu berapa unit menutup biaya tetap.</li></ul>
<p>Mau langsung menghitung? Buka <a href="../tools/">semua kalkulator bisnis</a>.</p>""")},
 "pricing-and-marketplace-fees/": {
  "en": ("How to Price a Product After Marketplace Fees",
         "Marketplace commission is taken from your selling price, not your cost. Learn the pricing formula, a worked example, and calculate your price and payout.",
         """<p class="lead">A marketplace fee is a percentage of the selling price. Adding the fee percentage on top of your cost therefore underprices the product.</p>
<h2>The formula</h2>
<p><strong>Selling price = (unit cost + packaging + fixed order fee) ÷ (1 − fee % − target margin %)</strong></p>
<p>Example: unit cost 60, packaging 2, fixed order fee 1.25, marketplace fee 10%, target margin 30%. Price = 63.25 ÷ 0.60 = <strong>105.42</strong>. At that price the fee is 10.54, and profit per order is about 31.63 before advertising and shipping subsidies.</p>
<h2>Checklist before you publish a price</h2><ul>
<li>Use the fee percentage for your category and seller level; check the seller center, rates change.</li>
<li>Add packaging, labels and the fixed per-order fee to unit cost.</li>
<li>Decide a target margin first, then solve for price — not the other way round.</li>
<li>Re-check profit after discounts and vouchers you fund yourself.</li></ul>
<h2>Calculate it</h2>
<p>Find a price from a target margin with the <a href="../../product-pricing-calculator/">Product Pricing Calculator</a>, then verify payout and profit with the <a href="../../marketplace-fee-calculator/">Marketplace Fee Calculator</a>.</p>"""),
  "id": ("Cara Menentukan Harga Jual Setelah Biaya Marketplace",
         "Biaya admin marketplace dipotong dari harga jual, bukan dari modal. Pelajari rumus harga jual, contoh hitungan, lalu hitung harga dan uang yang masuk.",
         """<p class="lead">Biaya admin marketplace adalah persen dari harga jual. Menambahkan persen biaya di atas modal akan membuat harga terlalu rendah.</p>
<h2>Rumusnya</h2>
<p><strong>Harga jual = (HPP + kemasan + biaya tetap per pesanan) ÷ (1 − % biaya admin − % target margin)</strong></p>
<p>Contoh: HPP Rp60.000, kemasan Rp2.000, biaya proses pesanan Rp1.250, biaya admin 10%, target margin 30%. Harga = 63.250 ÷ 0,60 = <strong>Rp105.417</strong>, dibulatkan Rp105.500. Biaya adminnya sekitar Rp10.542 dan laba per pesanan sekitar Rp31.625 sebelum iklan dan subsidi ongkir.</p>
<h2>Cek sebelum memasang harga</h2><ul>
<li>Pakai persen biaya sesuai kategori dan level tokomu; cek Seller Center karena tarif berubah.</li>
<li>Masukkan kemasan, label, dan biaya tetap per pesanan ke modal per unit.</li>
<li>Tentukan target margin dulu, baru cari harga — bukan sebaliknya.</li>
<li>Hitung ulang laba setelah diskon dan voucher yang kamu tanggung.</li></ul>
<h2>Hitung sekarang</h2>
<p>Cari harga dari target margin dengan <a href="../../product-pricing-calculator/">Kalkulator Harga Produk</a>, lalu verifikasi uang masuk dan laba dengan <a href="../../marketplace-fee-calculator/">Kalkulator Biaya Marketplace</a>.</p>""")},
 "food-cost-and-menu-pricing/": {
  "en": ("Food Cost and Menu Pricing: Cost per Portion",
         "Calculate ingredient cost per portion, food cost percentage and a menu price from a target food cost, with a worked cafe example.",
         """<p class="lead">Food cost percentage shows how much of each menu price is consumed by ingredients and packaging.</p>
<h2>Formulas</h2>
<p><strong>Cost per portion = Σ (quantity per portion × price per unit) + packaging</strong><br>
<strong>Food cost % = cost per portion ÷ menu price × 100%</strong><br>
<strong>Menu price = cost per portion ÷ target food cost %</strong></p>
<p>Example: a drink costs 0.90 in ingredients and 0.15 in cup and straw, so cost per portion is 1.05. At a 30% target food cost, menu price = 1.05 ÷ 0.30 = <strong>3.50</strong>. Many food businesses plan around 25–35%, but rent, wages and concept matter more than any single benchmark.</p>
<h2>Common mistakes</h2><ul>
<li>Pricing from ingredient cost only and forgetting packaging.</li>
<li>Using purchase price without yield: trim and waste raise the real cost per usable unit.</li>
<li>Comparing food cost before tax/service with a price that includes them.</li>
<li>Never re-costing when ingredient prices move.</li></ul>
<h2>Calculate it</h2>
<p>Use the <a href="../../food-cost-calculator/">Food Cost Calculator</a> for cost per portion and a suggested menu price, then check overall profit with the <a href="../../profit-calculator/">Profit Calculator</a>.</p>"""),
  "id": ("Food Cost dan Harga Menu: HPP per Porsi",
         "Hitung HPP bahan per porsi, persen food cost, dan harga menu dari target food cost, lengkap dengan contoh usaha kuliner.",
         """<p class="lead">Persen food cost menunjukkan berapa bagian harga menu yang habis untuk bahan dan kemasan.</p>
<h2>Rumusnya</h2>
<p><strong>HPP per porsi = Σ (takaran bahan × harga per satuan) + kemasan</strong><br>
<strong>Food cost % = HPP per porsi ÷ harga menu × 100%</strong><br>
<strong>Harga menu = HPP per porsi ÷ target food cost %</strong></p>
<p>Contoh: satu gelas minuman HPP bahannya Rp9.000 dan kemasannya Rp1.500, jadi HPP per porsi Rp10.500. Dengan target food cost 30%, harga menu = 10.500 ÷ 0,30 = <strong>Rp35.000</strong>. Banyak usaha kuliner merencanakan kisaran 25–35%, tetapi sewa, gaji, dan konsep usaha lebih menentukan daripada satu patokan.</p>
<h2>Kesalahan yang sering terjadi</h2><ul>
<li>Menentukan harga hanya dari bahan, lupa kemasan cup, sedotan, dan kantong.</li>
<li>Memakai harga beli tanpa susut: bagian bahan yang terbuang menaikkan biaya per satuan bersih.</li>
<li>Membandingkan HPP sebelum pajak dengan harga menu yang sudah termasuk pajak.</li>
<li>Tidak menghitung ulang saat harga bahan naik.</li></ul>
<h2>Hitung sekarang</h2>
<p>Pakai <a href="../../food-cost-calculator/">Kalkulator Food Cost</a> untuk HPP per porsi dan saran harga menu, lalu cek laba keseluruhan dengan <a href="../../profit-calculator/">Kalkulator Profit</a>.</p>""")},
 "profit-margin-and-break-even/": {
  "en": ("Profit Margin vs Markup and Break-Even Point",
         "Margin divides profit by selling price, markup divides by cost. Learn both, plus how many units cover fixed costs, with worked examples.",
         """<p class="lead">Margin and markup describe the same profit from different bases. Mixing them up quietly erases profit.</p>
<h2>Margin vs markup</h2>
<p>Cost 60, price 100, profit 40. <strong>Margin = 40 ÷ 100 = 40%</strong>. <strong>Markup = 40 ÷ 60 = 66.7%</strong>. If you want a 40% margin on a 60 cost, price = 60 ÷ (1 − 0.40) = 100 — not 60 + 40% = 84, which yields only a 28.6% margin.</p>
<h2>Break-even point</h2>
<p><strong>Break-even units = fixed costs ÷ (price − variable cost per unit)</strong></p>
<p>Fixed costs 1,000 a month, price 50, variable cost 30: contribution per unit is 20, so break-even is <strong>50 units</strong> or 2,500 in sales. Every unit after that adds 20 of profit before tax.</p>
<h2>Calculate it</h2>
<p>Check margin and markup with the <a href="../../profit-margin-calculator/">Profit Margin Calculator</a>, units needed with the <a href="../../break-even-calculator/">Break-Even Calculator</a>, and monthly costs with the <a href="../../business-expense-calculator/">Business Expense Calculator</a>.</p>"""),
  "id": ("Margin Keuntungan vs Markup dan Titik Impas",
         "Margin membagi laba dengan harga jual, markup membagi dengan modal. Pelajari keduanya dan berapa unit menutup biaya tetap, dengan contoh.",
         """<p class="lead">Margin dan markup menjelaskan laba yang sama dari dasar berbeda. Tertukar keduanya membuat laba hilang diam-diam.</p>
<h2>Margin vs markup</h2>
<p>Modal Rp60.000, harga Rp100.000, laba Rp40.000. <strong>Margin = 40.000 ÷ 100.000 = 40%</strong>. <strong>Markup = 40.000 ÷ 60.000 = 66,7%</strong>. Jika target margin 40% dari modal Rp60.000, harga = 60.000 ÷ (1 − 0,40) = Rp100.000 — bukan 60.000 + 40% = Rp84.000, yang marginnya hanya 28,6%.</p>
<h2>Titik impas (BEP)</h2>
<p><strong>Unit titik impas = biaya tetap ÷ (harga − biaya variabel per unit)</strong></p>
<p>Biaya tetap Rp1.000.000 per bulan, harga Rp50.000, biaya variabel Rp30.000: kontribusi per unit Rp20.000, jadi titik impas <strong>50 unit</strong> atau omzet Rp2.500.000. Setiap unit setelah itu menambah laba Rp20.000 sebelum pajak.</p>
<h2>Hitung sekarang</h2>
<p>Cek margin dan markup dengan <a href="../../profit-margin-calculator/">Kalkulator Margin Profit</a>, unit yang dibutuhkan dengan <a href="../../break-even-calculator/">Kalkulator Titik Impas</a>, dan biaya bulanan dengan <a href="../../business-expense-calculator/">Kalkulator Pengeluaran Bisnis</a>.</p>""")},
}

def build(lang, slug, title, desc, body):
    tpl = (ROOT / ("about/index.html" if lang == "en" else "id/about/index.html")).read_text()
    depth = "../" * (slug.count("/") + 1 + (1 if lang == "id" else 0))
    url = f"{DOMAIN}/" + ("id/" if lang == "id" else "") + "guides/" + slug
    en_url = f"{DOMAIN}/guides/{slug}"; id_url = f"{DOMAIN}/id/guides/{slug}"
    head = tpl[:tpl.find("</head>")]
    head = re.sub(r"<title>.*?</title>", f"<title>{title} | Global Business Tools</title>", head)
    head = re.sub(r'(<meta name="description" content=")[^"]+(")', rf"\g<1>{desc}\g<2>", head)
    head = re.sub(r'<link rel="canonical"[^>]*>(<link rel="alternate"[^>]*>)+',
                  f'<link rel="canonical" href="{url}">'
                  f'<link rel="alternate" hreflang="en" href="{en_url}">'
                  f'<link rel="alternate" hreflang="id" href="{id_url}">'
                  f'<link rel="alternate" hreflang="x-default" href="{en_url}">', head)
    head = re.sub(r'(<meta property="og:title" content=")[^"]+(")', rf"\g<1>{title} | Global Business Tools\g<2>", head)
    head = re.sub(r'(<meta property="og:description" content=")[^"]+(")', rf"\g<1>{desc}\g<2>", head)
    head = re.sub(r'(<meta property="og:url" content=")[^"]+(")', rf"\g<1>{url}\g<2>", head)
    head = re.sub(r'<script type="application/ld\+json">.*?</script>',
                  '<script type="application/ld+json">' + json.dumps(
                      {"@context": "https://schema.org", "@type": "Article", "headline": title,
                       "description": desc, "url": url, "inLanguage": lang,
                       "isPartOf": {"@type": "WebSite", "name": "Global Business Tools", "url": DOMAIN + "/"}},
                      ensure_ascii=False) + "</script>", head, flags=re.S)
    rest = tpl[tpl.find("</head>"):]
    # fix relative links for depth: template depth is 1 (en) or 2 (id)
    tpl_depth = 2 if lang == "id" else 1
    extra = depth.count("../") - tpl_depth
    if extra > 0:
        rest = rest.replace('href="../', 'href="' + "../" * (extra + 1))
    # language selector: only en/id exist for guides
    opts = (f'<option value="en" data-url="{en_url}"{" selected" if lang=="en" else ""}>English</option>'
            f'<option value="id" data-url="{id_url}"{" selected" if lang=="id" else ""}>Bahasa Indonesia</option>')
    rest = re.sub(r'(<select id="lang-select"[^>]*>).*?(</select>)', rf"\g<1>{opts}\g<2>", rest, flags=re.S)
    home = "Beranda" if lang == "id" else "Home"
    guides_label = "Panduan" if lang == "id" else "Guides"
    crumb = f'<p class="breadcrumb"><a href="{depth}">{home}</a> / <a href="{depth}guides/">{guides_label}</a>' + (f' / {title}' if slug else '') + '</p>'
    main = f'<main><section><div class="wrap">{crumb}<h1 class="page">{title}</h1>{body}</div></section></main>'
    rest = re.sub(r"<main>.*?</main>", main, rest, flags=re.S)
    out = ROOT / ("" if lang == "en" else "id/") / "guides" / slug / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(head + rest)
    return url

if __name__ == "__main__":
    urls = []
    for slug, langs in GUIDES.items():
        for lang, (t, d, b) in langs.items():
            urls.append(build(lang, slug, t, d, b))
    print("guides built:", len(urls))
    for u in urls: print(u)
