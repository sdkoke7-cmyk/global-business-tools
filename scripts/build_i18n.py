#!/usr/bin/env python3
"""Generate localized static pages for Global Business Tools.
English source pages live at root; localized copies in /<lang>/.
Translations: i18n/<lang>.json mapping exact English string -> translation.
Re-runnable: strips previously injected selector/hreflang from English sources.
"""
import json, pathlib, re, html

ROOT = pathlib.Path(__file__).resolve().parent.parent
DOMAIN = "https://global-business-tools.pages.dev"
# ISO 639 language catalog (extensible): add code here + NAMES + MSG + i18n/<code>.json
LANGS = ["en","id","es","pt","fr","de","ar","hi","ja","zh",
         "it","nl","pl","tr","ru","uk","ko","vi","th","ms"]
RTL_LANGS = {"ar","he","fa","ur"}
NAMES = {"en":"English","id":"Bahasa Indonesia","es":"Español","pt":"Português","fr":"Français","de":"Deutsch","ar":"العربية","hi":"हिन्दी","ja":"日本語","zh":"中文","it":"Italiano","nl":"Nederlands","pl":"Polski","tr":"Türkçe","ru":"Русский","uk":"Українська","ko":"한국어","vi":"Tiếng Việt","th":"ไทย","ms":"Bahasa Melayu"}
SLUGS = ["","tools/","profit-calculator/","profit-margin-calculator/","product-pricing-calculator/",
"marketplace-fee-calculator/","business-expense-calculator/","food-cost-calculator/",
"break-even-calculator/","about/","contact/","privacy-policy/","terms/"]
# JS error/UI messages per language: [valid, min, max, breakEven, portions, tooLarge, language]
MSG = {
"en":["Please enter a valid number for \"{label}\".","\"{label}\" must be at least {min}.","\"{label}\" must be at most {max}.","Selling price must be higher than variable cost per unit, otherwise break-even is impossible.","Portions must be greater than zero.","Those numbers are too large to calculate reliably. Please use smaller values.","Language"],
"id":["Masukkan angka yang valid untuk \"{label}\".","\"{label}\" minimal {min}.","\"{label}\" maksimal {max}.","Harga jual harus lebih tinggi dari biaya variabel per unit, jika tidak titik impas tidak mungkin tercapai.","Jumlah porsi harus lebih dari nol.","Angka tersebut terlalu besar untuk dihitung dengan andal. Gunakan nilai yang lebih kecil.","Bahasa"],
"es":["Introduce un número válido para \"{label}\".","\"{label}\" debe ser al menos {min}.","\"{label}\" debe ser como máximo {max}.","El precio de venta debe ser mayor que el coste variable por unidad; si no, el punto de equilibrio es imposible.","Las porciones deben ser mayores que cero.","Esos números son demasiado grandes para calcularlos de forma fiable. Usa valores más pequeños.","Idioma"],
"pt":["Insira um número válido para \"{label}\".","\"{label}\" deve ser no mínimo {min}.","\"{label}\" deve ser no máximo {max}.","O preço de venda deve ser maior que o custo variável por unidade, caso contrário o ponto de equilíbrio é impossível.","As porções devem ser maiores que zero.","Esses números são grandes demais para calcular com confiabilidade. Use valores menores.","Idioma"],
"fr":["Veuillez saisir un nombre valide pour « {label} ».","« {label} » doit être au moins {min}.","« {label} » doit être au plus {max}.","Le prix de vente doit être supérieur au coût variable par unité, sinon le seuil de rentabilité est impossible.","Le nombre de portions doit être supérieur à zéro.","Ces nombres sont trop grands pour être calculés de manière fiable. Utilisez des valeurs plus petites.","Langue"],
"de":["Bitte geben Sie eine gültige Zahl für \"{label}\" ein.","\"{label}\" muss mindestens {min} betragen.","\"{label}\" darf höchstens {max} betragen.","Der Verkaufspreis muss höher sein als die variablen Kosten pro Einheit, sonst ist der Break-even unmöglich.","Portionen müssen größer als null sein.","Diese Zahlen sind zu groß für eine zuverlässige Berechnung. Bitte kleinere Werte verwenden.","Sprache"],
"ar":["يرجى إدخال رقم صالح لـ \"{label}\".","يجب أن يكون \"{label}\" على الأقل {min}.","يجب ألا يتجاوز \"{label}\" قيمة {max}.","يجب أن يكون سعر البيع أعلى من التكلفة المتغيرة لكل وحدة، وإلا فلن يتحقق التعادل.","يجب أن تكون الحصص أكبر من صفر.","هذه الأرقام كبيرة جدًا لحسابها بشكل موثوق. يرجى استخدام قيم أصغر.","اللغة"],
"hi":["कृपया \"{label}\" के लिए मान्य संख्या दर्ज करें।","\"{label}\" कम से कम {min} होना चाहिए।","\"{label}\" अधिकतम {max} होना चाहिए।","बिक्री मूल्य प्रति इकाई परिवर्तनीय लागत से अधिक होना चाहिए, अन्यथा ब्रेक-ईवन संभव नहीं है।","पोर्शन शून्य से अधिक होने चाहिए।","ये संख्याएँ विश्वसनीय गणना के लिए बहुत बड़ी हैं। कृपया छोटे मान उपयोग करें।","भाषा"],
"ja":["「{label}」に有効な数値を入力してください。","「{label}」は{min}以上である必要があります。","「{label}」は{max}以下である必要があります。","販売価格は1単位あたりの変動費より高くなければ、損益分岐点には到達できません。","ポーション数は0より大きくする必要があります。","数値が大きすぎて正確に計算できません。より小さい値を使用してください。","言語"],
"zh":["请为“{label}”输入有效数字。","“{label}”至少为 {min}。","“{label}”至多为 {max}。","售价必须高于每单位可变成本，否则无法达到盈亏平衡。","份数必须大于零。","这些数字太大，无法可靠计算。请使用较小的数值。","语言"],
"it":["Inserisci un numero valido per \"{label}\".","\"{label}\" deve essere almeno {min}.","\"{label}\" deve essere al massimo {max}.","Il prezzo di vendita deve essere superiore al costo variabile per unità, altrimenti il pareggio è impossibile.","Le porzioni devono essere maggiori di zero.","Questi numeri sono troppo grandi per un calcolo affidabile. Usa valori più piccoli.","Lingua"],
"nl":["Voer een geldig getal in voor \"{label}\".","\"{label}\" moet minstens {min} zijn.","\"{label}\" mag hoogstens {max} zijn.","De verkoopprijs moet hoger zijn dan de variabele kosten per eenheid, anders is break-even onmogelijk.","Porties moeten groter dan nul zijn.","Die getallen zijn te groot om betrouwbaar te berekenen. Gebruik kleinere waarden.","Taal"],
"pl":["Wpisz prawidłową liczbę dla \"{label}\".","\"{label}\" musi wynosić co najmniej {min}.","\"{label}\" może wynosić co najwyżej {max}.","Cena sprzedaży musi być wyższa niż koszt zmienny na jednostkę, inaczej próg rentowności jest niemożliwy.","Porcje muszą być większe od zera.","Te liczby są zbyt duże, aby obliczyć je wiarygodnie. Użyj mniejszych wartości.","Język"],
"tr":["\"{label}\" için geçerli bir sayı girin.","\"{label}\" en az {min} olmalıdır.","\"{label}\" en fazla {max} olmalıdır.","Satış fiyatı birim başına değişken maliyetten yüksek olmalıdır, aksi halde başabaş noktası imkansızdır.","Porsiyonlar sıfırdan büyük olmalıdır.","Bu sayılar güvenilir hesaplama için çok büyük. Daha küçük değerler kullanın.","Dil"],
"ru":["Введите корректное число для \"{label}\".","\"{label}\" должно быть не менее {min}.","\"{label}\" должно быть не более {max}.","Цена продажи должна быть выше переменных затрат на единицу, иначе безубыточность невозможна.","Порции должны быть больше нуля.","Эти числа слишком велики для надёжного расчёта. Используйте меньшие значения.","Язык"],
"uk":["Введіть коректне число для \"{label}\".","\"{label}\" має бути щонайменше {min}.","\"{label}\" має бути щонайбільше {max}.","Ціна продажу має бути вищою за змінні витрати на одиницю, інакше беззбитковість неможлива.","Порції мають бути більшими за нуль.","Ці числа завеликі для надійного розрахунку. Використовуйте менші значення.","Мова"],
"ko":["\"{label}\"에 유효한 숫자를 입력하세요.","\"{label}\"은(는) 최소 {min} 이상이어야 합니다.","\"{label}\"은(는) 최대 {max} 이하여야 합니다.","판매 가격이 단위당 변동비보다 높아야 합니다. 그렇지 않으면 손익분기점에 도달할 수 없습니다.","인분 수는 0보다 커야 합니다.","숫자가 너무 커서 정확히 계산할 수 없습니다. 더 작은 값을 사용하세요.","언어"],
"vi":["Vui lòng nhập số hợp lệ cho \"{label}\".","\"{label}\" phải ít nhất là {min}.","\"{label}\" tối đa là {max}.","Giá bán phải cao hơn chi phí biến đổi mỗi đơn vị, nếu không sẽ không thể hòa vốn.","Số phần phải lớn hơn 0.","Những con số này quá lớn để tính chính xác. Vui lòng dùng giá trị nhỏ hơn.","Ngôn ngữ"],
"th":["กรุณาใส่ตัวเลขที่ถูกต้องสำหรับ \"{label}\"","\"{label}\" ต้องมีค่าอย่างน้อย {min}","\"{label}\" ต้องมีค่าไม่เกิน {max}","ราคาขายต้องสูงกว่าต้นทุนผันแปรต่อหน่วย มิฉะนั้นจะไม่สามารถคุ้มทุนได้","จำนวนส่วนต้องมากกว่า 0","ตัวเลขเหล่านี้ใหญ่เกินไปที่จะคำนวณได้อย่างแม่นยำ กรุณาใช้ค่าที่เล็กลง","ภาษา"],
"ms":["Sila masukkan nombor yang sah untuk \"{label}\".","\"{label}\" mestilah sekurang-kurangnya {min}.","\"{label}\" mestilah tidak melebihi {max}.","Harga jualan mestilah lebih tinggi daripada kos berubah seunit, jika tidak titik pulang modal tidak dapat dicapai.","Bilangan hidangan mestilah lebih daripada sifar.","Nombor tersebut terlalu besar untuk dikira dengan tepat. Sila gunakan nilai yang lebih kecil.","Bahasa"],
}

def url(lang, slug):
    return f"{DOMAIN}/" + (f"{lang}/" if lang != "en" else "") + slug

def selector(lang, slug):
    opts = "".join(
        f'<option value="{l}" data-url="{url(l,slug)}"{" selected" if l==lang else ""}>{NAMES[l]}</option>'
        for l in LANGS)
    return (f'<label class="lang-picker"><span aria-hidden="true">🌐</span>'
            f'<select id="lang-select" aria-label="{MSG[lang][6]}">{opts}</select></label>')

def hreflangs(slug):
    links = "".join(f'<link rel="alternate" hreflang="{l}" href="{url(l,slug)}">' for l in LANGS)
    return links + f'<link rel="alternate" hreflang="x-default" href="{url("en",slug)}">'

def translate_text(s, d):
    return d.get(s, s)

def transform(src, lang, slug, d):
    s = src
    # strip previous injections (idempotent)
    s = re.sub(r'<label class="lang-picker">.*?</label>', '', s, flags=re.S)
    s = re.sub(r'<link rel="alternate" hreflang="[^"]+" href="[^"]+">', '', s)
    s = re.sub(r'<script>window\.GBT_I18N=.*?</script>', '', s, flags=re.S)
    # html lang/dir
    s = re.sub(r'<html lang="en"( dir="rtl")?>',
               '<html lang="' + lang + '"' + (' dir="rtl"' if lang in RTL_LANGS else '') + '>', s)
    # canonical + og:url
    s = re.sub(r'(<link rel="canonical" href=")[^"]+(">)', rf'\g<1>{url(lang,slug)}\g<2>', s)
    s = re.sub(r'(<meta property="og:url" content=")[^"]+(">)', rf'\g<1>{url(lang,slug)}\g<2>', s)
    # hreflang after canonical
    s = re.sub(r'(<link rel="canonical" href="[^"]+">)', r'\1' + hreflangs(slug), s, count=1)
    # absolute asset paths (works at any depth)
    s = s.replace('href="assets/', 'href="/assets/').replace('href="../assets/', 'href="/assets/')
    s = s.replace('src="assets/', 'src="/assets/').replace('src="../assets/', 'src="/assets/')
    s = s.replace('href="favicon.svg"', 'href="/favicon.svg"').replace('href="../favicon.svg"', 'href="/favicon.svg"')
    if lang != "en":
        # meta content translation
        def meta_repl(m):
            return m.group(1) + html.escape(translate_text(html.unescape(m.group(2)), d), quote=True) + m.group(3)
        s = re.sub(r'(<meta (?:name="description"|property="og:(?:title|description)") content=")([^"]+)(")', meta_repl, s)
        # attribute translation
        def attr_repl(m):
            return m.group(1) + html.escape(translate_text(html.unescape(m.group(2)), d), quote=True) + '"'
        s = re.sub(r'((?:placeholder|aria-label|title)=")([^"]+)"', attr_repl, s)
        # JSON-LD: translate string values, fix urls, add inLanguage
        def ld_repl(m):
            data = json.loads(m.group(1))
            def walk(o):
                if isinstance(o, dict):
                    return {k: (url(lang, slug) if k == "url" and isinstance(v,str) and v.startswith(DOMAIN)
                                else walk(v)) for k, v in o.items()}
                if isinstance(o, list): return [walk(x) for x in o]
                if isinstance(o, str): return translate_text(o, d)
                return o
            data = walk(data)
            if isinstance(data, dict): data["inLanguage"] = lang
            return '<script type="application/ld+json">' + json.dumps(data, ensure_ascii=False) + '</script>'
        s = re.sub(r'<script type="application/ld\+json">(.*?)</script>', ld_repl, s, flags=re.S)
        # visible text nodes
        def text_repl(m):
            inner = m.group(1)
            stripped = ' '.join(inner.split())
            if not stripped: return m.group(0)
            t = d.get(stripped)
            if t is None: return m.group(0)
            lead = inner[:len(inner)-len(inner.lstrip())]
            trail = inner[len(inner.rstrip()):]
            return '>' + lead + html.escape(t) + trail + '<'
        # avoid script/style bodies: they contain no >text< with dict keys except ld handled; app.js is external
        s = re.sub(r'>([^<>]+)<', text_repl, s)
    # brand name is never translated (logo text nodes translate word-by-word)
    s = re.sub(r'<a class="logo" href="[^"]*">.*?</a>',
               lambda m: '<a class="logo" href="' + ('./' if slug == '' else '../') +
                         '">Global<span>Business</span>Tools</a>', s, count=1)
    if lang not in ("en", "id"):
        s = s.replace('href="guides/"', 'href="/guides/"')
    # language selector before nav toggle
    s = s.replace('<button class="nav-toggle"', selector(lang, slug) + '<button class="nav-toggle"', 1)
    # i18n messages before app.js
    msgs = json.dumps(MSG[lang], ensure_ascii=False)
    s = s.replace('<script src="/assets/app.js" defer></script>',
                  f'<script>window.GBT_I18N={msgs};</script><script src="/assets/app.js" defer></script>', 1)
    return s

def main():
    dicts = {}
    for lang in LANGS[1:]:
        dicts[lang] = json.loads((ROOT / "i18n" / f"{lang}.json").read_text())
    sources = {}
    for slug in SLUGS:
        p = ROOT / slug / "index.html"
        sources[slug] = p.read_text()
    for slug, src in sources.items():
        # English in place
        (ROOT / slug / "index.html").write_text(transform(src, "en", slug, {}))
        for lang in LANGS[1:]:
            out = ROOT / lang / slug / "index.html"
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_text(transform(src, lang, slug, dicts[lang]))
    # sitemap with hreflang alternates
    entries = []
    for slug in SLUGS:
        for lang in LANGS:
            alts = "".join(f'<xhtml:link rel="alternate" hreflang="{l}" href="{url(l,slug)}"/>' for l in LANGS)
            alts += f'<xhtml:link rel="alternate" hreflang="x-default" href="{url("en",slug)}"/>'
            entries.append(f"<url><loc>{url(lang,slug)}</loc><lastmod>2026-12-29</lastmod>{alts}</url>")
    for gslug in ["", "pricing-and-marketplace-fees/", "food-cost-and-menu-pricing/", "profit-margin-and-break-even/"]:
        for glang in ["en", "id"]:
            galts = "".join(f'<xhtml:link rel="alternate" hreflang="{l}" href="{url(l, "guides/" + gslug)}"/>' for l in ["en", "id"])
            galts += f'<xhtml:link rel="alternate" hreflang="x-default" href="{url("en", "guides/" + gslug)}"/>'
            entries.append(f"<url><loc>{url(glang, 'guides/' + gslug)}</loc><lastmod>2026-12-29</lastmod>{galts}</url>")
    sitemap = ('<?xml version="1.0" encoding="UTF-8"?>\n'
               '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
               'xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + "\n".join(entries) + "\n</urlset>\n")
    (ROOT / "sitemap.xml").write_text(sitemap)
    print(f"generated {len(SLUGS)*len(LANGS)} pages, sitemap {len(entries)} urls")

if __name__ == "__main__":
    main()
