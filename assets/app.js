"use strict";
/* Global Business Tools — calculator logic (pure functions + browser wiring) */
const Calc = {
  profit({ price, unitCost, quantity, fixedCosts }) {
    const revenue = price * quantity;
    const variableCosts = unitCost * quantity;
    const totalCosts = variableCosts + fixedCosts;
    const profit = revenue - totalCosts;
    return { revenue, variableCosts, totalCosts, profit,
      profitPerUnit: quantity > 0 ? profit / quantity : 0,
      margin: revenue > 0 ? (profit / revenue) * 100 : 0 };
  },
  margin({ revenue, cost }) {
    const grossProfit = revenue - cost;
    return { grossProfit,
      margin: revenue > 0 ? (grossProfit / revenue) * 100 : 0,
      markup: cost > 0 ? (grossProfit / cost) * 100 : 0 };
  },
  pricing({ unitCost, targetMargin, extraCost }) {
    const totalCost = unitCost + extraCost;
    const price = totalCost / (1 - targetMargin / 100);
    return { totalCost, price, profitPerUnit: price - totalCost };
  },
  marketplace({ salePrice, quantity, feePercent, fixedFee, unitCost }) {
    const gross = salePrice * quantity;
    const percentFees = gross * (feePercent / 100);
    const fixedFees = fixedFee * quantity;
    const totalFees = percentFees + fixedFees;
    const payout = gross - totalFees;
    const productCosts = unitCost * quantity;
    return { gross, percentFees, fixedFees, totalFees, payout,
      payoutPerOrder: quantity > 0 ? payout / quantity : 0,
      profit: payout - productCosts };
  },
  expenses({ rent, salaries, utilities, marketing, software, other, revenue }) {
    const total = rent + salaries + utilities + marketing + software + other;
    return { total, remaining: revenue - total,
      percentOfRevenue: revenue > 0 ? (total / revenue) * 100 : 0 };
  },
  foodCost({ batchCost, portions, packagingPerPortion, targetFoodCost }) {
    const ingredientPerPortion = batchCost / portions;
    const costPerPortion = ingredientPerPortion + packagingPerPortion;
    const suggestedPrice = costPerPortion / (targetFoodCost / 100);
    return { ingredientPerPortion, costPerPortion, suggestedPrice,
      grossProfitPerPortion: suggestedPrice - costPerPortion };
  },
  breakEven({ fixedCosts, price, variableCost }) {
    const contribution = price - variableCost;
    const units = fixedCosts / contribution;
    return { contribution, units, unitsRounded: Math.ceil(units),
      revenue: Math.ceil(units) * price };
  }
};
if (typeof module !== "undefined" && module.exports) module.exports = Calc;

if (typeof document !== "undefined") {
  const LOCALES = { en: "en-US", id: "id-ID", es: "es-ES", pt: "pt-BR", fr: "fr-FR",
    de: "de-DE", ar: "ar-EG", hi: "hi-IN", ja: "ja-JP", zh: "zh-CN", it: "it-IT",
    nl: "nl-NL", pl: "pl-PL", tr: "tr-TR", ru: "ru-RU", uk: "uk-UA", ko: "ko-KR",
    vi: "vi-VN", th: "th-TH", ms: "ms-MY" };
  const locale = LOCALES[document.documentElement.lang] || "en-US";
  const M = window.GBT_I18N || [];
  const msg = (i, vars) => (M[i] || "").replace(/\{(\w+)\}/g, (_, k) => vars[k]);
  // --- International currency selector: symbol/format only, NO exchange-rate
  // conversion. Numbers and formulas never change; only how money is shown.
  // ISO 4217: all 162 active currencies supported by Intl.NumberFormat.
  // [code, symbol, English name, country/region search keywords]
  const CURRENCIES = [["IDR","Rp","Indonesian Rupiah","Indonesia"],["USD","$","US Dollar","United States America USA"],["EUR","€","Euro","Europe Eurozone Germany France Spain Italy Netherlands"],["JPY","¥","Japanese Yen","Japan"],["GBP","£","British Pound","United Kingdom Britain England"],["AUD","A$","Australian Dollar","Australia"],["CAD","C$","Canadian Dollar","Canada"],["SGD","S$","Singapore Dollar","Singapore"],["MYR","RM","Malaysian Ringgit","Malaysia"],["THB","฿","Thai Baht","Thailand"],["PHP","₱","Philippine Peso","Philippines"],["VND","₫","Vietnamese Dong","Vietnam"],["INR","₹","Indian Rupee","India"],["CNY","¥","Chinese Yuan","China"],["KRW","₩","South Korean Won","South Korea"],["BRL","R$","Brazilian Real","Brazil"],["MXN","$","Mexican Peso","Mexico"],["ZAR","R","South African Rand","South Africa"],["AED","د.إ","United Arab Emirates Dirham","United Arab Emirates"],["SAR","ر.س","Saudi Riyal","Saudi Arabia"],["AFN","؋","Afghan Afghani","Afghanistan"],["ALL","ALL","Albanian Lek","Albania"],["AMD","֏","Armenian Dram","Armenia"],["ANG","ANG","Netherlands Antillean Guilder","Curacao Sint Maarten Netherlands Antilles"],["AOA","Kz","Angolan Kwanza","Angola"],["ARS","$","Argentine Peso","Argentina"],["AWG","AWG","Aruban Florin","Aruba"],["AZN","₼","Azerbaijani Manat","Azerbaijan"],["BAM","KM","Bosnia-Herzegovina Convertible Mark","Bosnia & Herzegovina"],["BBD","$","Barbadian Dollar","Barbados"],["BDT","৳","Bangladeshi Taka","Bangladesh"],["BGN","BGN","Bulgarian Lev","Bulgaria"],["BHD","BHD","Bahraini Dinar","Bahrain"],["BIF","BIF","Burundian Franc","Burundi"],["BMD","$","Bermudan Dollar","Bermuda"],["BND","$","Brunei Dollar","Brunei"],["BOB","Bs","Bolivian Boliviano","Bolivia"],["BSD","$","Bahamian Dollar","Bahamas"],["BTN","BTN","Bhutanese Ngultrum","Bhutan"],["BWP","P","Botswanan Pula","Botswana"],["BYN","BYN","Belarusian Ruble","Belarus"],["BZD","$","Belize Dollar","Belize"],["CDF","CDF","Congolese Franc","Congo - Kinshasa"],["CHF","CHF","Swiss Franc","Switzerland"],["CLP","$","Chilean Peso","Chile"],["COP","$","Colombian Peso","Colombia"],["CRC","₡","Costa Rican Colón","Costa Rica"],["CUC","$","Cuban Convertible Peso","Cuba"],["CUP","$","Cuban Peso","Cuba"],["CVE","CVE","Cape Verdean Escudo","Cape Verde"],["CZK","Kč","Czech Koruna","Czechia"],["DJF","DJF","Djiboutian Franc","Djibouti"],["DKK","kr","Danish Krone","Denmark"],["DOP","$","Dominican Peso","Dominican Republic"],["DZD","DZD","Algerian Dinar","Algeria"],["EGP","E£","Egyptian Pound","Egypt"],["ERN","ERN","Eritrean Nakfa","Eritrea"],["ETB","ETB","Ethiopian Birr","Ethiopia"],["FJD","$","Fijian Dollar","Fiji"],["FKP","£","Falkland Islands Pound","Falkland Islands"],["GEL","₾","Georgian Lari","Georgia"],["GHS","GH₵","Ghanaian Cedi","Ghana"],["GIP","£","Gibraltar Pound","Gibraltar"],["GMD","GMD","Gambian Dalasi","Gambia"],["GNF","FG","Guinean Franc","Guinea"],["GTQ","Q","Guatemalan Quetzal","Guatemala"],["GYD","$","Guyanaese Dollar","Guyana"],["HKD","HK$","Hong Kong Dollar","Hong Kong SAR China"],["HNL","L","Honduran Lempira","Honduras"],["HRK","kn","Croatian Kuna","Croatia"],["HTG","HTG","Haitian Gourde","Haiti"],["HUF","Ft","Hungarian Forint","Hungary"],["ILS","₪","Israeli New Shekel","Israel"],["IQD","IQD","Iraqi Dinar","Iraq"],["IRR","IRR","Iranian Rial","Iran"],["ISK","kr","Icelandic Króna","Iceland"],["JMD","$","Jamaican Dollar","Jamaica"],["JOD","JOD","Jordanian Dinar","Jordan"],["KES","KES","Kenyan Shilling","Kenya"],["KGS","⃀","Kyrgyz Som","Kyrgyzstan"],["KHR","៛","Cambodian Riel","Cambodia"],["KMF","CF","Comorian Franc","Comoros"],["KPW","₩","North Korean Won","North Korea"],["KWD","KWD","Kuwaiti Dinar","Kuwait"],["KYD","$","Cayman Islands Dollar","Cayman Islands"],["KZT","₸","Kazakhstani Tenge","Kazakhstan"],["LAK","₭","Laotian Kip","Laos"],["LBP","L£","Lebanese Pound","Lebanon"],["LKR","Rs","Sri Lankan Rupee","Sri Lanka"],["LRD","$","Liberian Dollar","Liberia"],["LSL","LSL","Lesotho Loti","Lesotho"],["LYD","LYD","Libyan Dinar","Libya"],["MAD","MAD","Moroccan Dirham","Morocco"],["MDL","MDL","Moldovan Leu","Moldova"],["MGA","Ar","Malagasy Ariary","Madagascar"],["MKD","MKD","Macedonian Denar","North Macedonia"],["MMK","K","Myanmar Kyat","Myanmar (Burma)"],["MNT","₮","Mongolian Tugrik","Mongolia"],["MOP","MOP","Macanese Pataca","Macao SAR China"],["MRU","MRU","Mauritanian Ouguiya","Mauritania"],["MUR","Rs","Mauritian Rupee","Mauritius"],["MVR","MVR","Maldivian Rufiyaa","Maldives"],["MWK","MWK","Malawian Kwacha","Malawi"],["MZN","MZN","Mozambican Metical","Mozambique"],["NAD","$","Namibian Dollar","Namibia"],["NGN","₦","Nigerian Naira","Nigeria"],["NIO","C$","Nicaraguan Córdoba","Nicaragua"],["NOK","kr","Norwegian Krone","Norway"],["NPR","Rs","Nepalese Rupee","Nepal"],["NZD","NZ$","New Zealand Dollar","New Zealand"],["OMR","OMR","Omani Rial","Oman"],["PAB","PAB","Panamanian Balboa","Panama"],["PEN","PEN","Peruvian Sol","Peru"],["PGK","PGK","Papua New Guinean Kina","Papua New Guinea"],["PKR","Rs","Pakistani Rupee","Pakistan"],["PLN","zł","Polish Zloty","Poland"],["PYG","₲","Paraguayan Guarani","Paraguay"],["QAR","QAR","Qatari Riyal","Qatar"],["RON","lei","Romanian Leu","Romania"],["RSD","RSD","Serbian Dinar","Serbia"],["RUB","₽","Russian Ruble","Russia"],["RWF","RF","Rwandan Franc","Rwanda"],["SBD","$","Solomon Islands Dollar","Solomon Islands"],["SCR","SCR","Seychellois Rupee","Seychelles"],["SDG","SDG","Sudanese Pound","Sudan"],["SEK","kr","Swedish Krona","Sweden"],["SHP","£","St. Helena Pound","St. Helena"],["SLE","SLE","Sierra Leonean Leone","Sierra Leone"],["SLL","SLL","Sierra Leonean Leone (1964—2022)","Sierra Leone"],["SOS","SOS","Somali Shilling","Somalia"],["SRD","$","Surinamese Dollar","Suriname"],["SSP","£","South Sudanese Pound","South Sudan"],["STN","Db","São Tomé & Príncipe Dobra","São Tomé & Príncipe"],["SVC","SVC","Salvadoran Colón","El Salvador"],["SYP","£","Syrian Pound","Syria"],["SZL","SZL","Swazi Lilangeni","Eswatini"],["TJS","TJS","Tajikistani Somoni","Tajikistan"],["TMT","TMT","Turkmenistani Manat","Turkmenistan"],["TND","TND","Tunisian Dinar","Tunisia"],["TOP","T$","Tongan Paʻanga","Tonga"],["TRY","₺","Turkish Lira","Türkiye"],["TTD","$","Trinidad & Tobago Dollar","Trinidad & Tobago"],["TWD","NT$","New Taiwan Dollar","Taiwan"],["TZS","TZS","Tanzanian Shilling","Tanzania"],["UAH","₴","Ukrainian Hryvnia","Ukraine"],["UGX","UGX","Ugandan Shilling","Uganda"],["UYU","$","Uruguayan Peso","Uruguay"],["UZS","UZS","Uzbekistani Som","Uzbekistan"],["VES","VES","Venezuelan Bolívar","Venezuela"],["VUV","VUV","Vanuatu Vatu","Vanuatu"],["WST","WST","Samoan Tala","Samoa"],["XAF","FCFA","Central African CFA Franc","Cameroon Chad Congo Gabon Central Africa"],["XCD","$","East Caribbean Dollar","Caribbean Antigua Dominica Grenada"],["XCG","Cg.","Caribbean guilder",""],["XDR","XDR","Special Drawing Rights",""],["XOF","F CFA","West African CFA Franc","Senegal Mali Niger Togo Benin West Africa"],["XPF","CFPF","CFP Franc","French Polynesia New Caledonia Pacific"],["XSU","XSU","Sucre",""],["YER","YER","Yemeni Rial","Yemen"],["ZMW","ZK","Zambian Kwacha","Zambia"],["ZWG","ZWG","Zimbabwean Gold","Zimbabwe"],["ZWL","ZWL","Zimbabwean Dollar (2009–2024)","Zimbabwe"]];
  const CURRENCY_LABEL = { en: "Currency", id: "Mata uang", es: "Moneda",
    pt: "Moeda", fr: "Devise", de: "Währung", ar: "العملة", hi: "मुद्रा",
    ja: "通貨", zh: "货币", it: "Valuta", nl: "Valuta", pl: "Waluta",
    tr: "Para birimi", ru: "Валюта", uk: "Валюта", ko: "통화", vi: "Tiền tệ",
    th: "สกุลเงิน", ms: "Mata wang" };
  const DEFAULT_CURRENCY = { en: "USD", id: "IDR", es: "EUR", pt: "EUR",
    fr: "EUR", de: "EUR", ar: "AED", hi: "INR", ja: "JPY", zh: "CNY",
    it: "EUR", nl: "EUR", pl: "PLN", tr: "TRY", ru: "RUB", uk: "UAH",
    ko: "KRW", vi: "VND", th: "THB", ms: "MYR" };
  const lang = document.documentElement.lang || "en";
  let currency = DEFAULT_CURRENCY[lang] || "USD";
  try {
    const stored = localStorage.getItem("gbt-currency");
    if (stored && CURRENCIES.some(([code]) => code === stored)) currency = stored;
  } catch (e) {}
  const currencySymbol = () =>
    (CURRENCIES.find(([code]) => code === currency) || CURRENCIES[1])[1];
  const money = (n) => new Intl.NumberFormat(locale, {
    style: "currency", currency, currencyDisplay: "narrowSymbol", maximumFractionDigits: 2 }).format(n);
  const pct = (n) => new Intl.NumberFormat(locale, { style: "percent",
    minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n / 100);
  const num = (n) => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(n);
  const formats = { money, pct, num };

  const calcForms = document.querySelectorAll("form[data-calc]");
  const rerunAll = [];
  // Remember original "$" texts (input labels, price examples) inside <main>
  // so the symbol can be swapped for the chosen currency and back.
  const symbolTexts = [];
  if (calcForms.length) {
    const main = document.querySelector("main") || document;
    main.querySelectorAll("label, p, h2, h3, span, li, summary, a").forEach((el) => {
      if (el.dataset && el.dataset.out) return;
      if (el.children && el.children.length) return;
      if (el.textContent && el.textContent.includes("$"))
        symbolTexts.push([el, el.textContent]);
    });
  }
  const applyCurrencySymbol = () => {
    const symbol = currencySymbol();
    const spaced = /[A-Za-z]$/.test(symbol) ? symbol + " " : symbol;
    symbolTexts.forEach(([el, original]) => {
      el.textContent = original.replace(/\$(?=\d)/g, spaced).replace(/\$/g, symbol);
    });
  };
  if (calcForms.length) {
    const picker = document.createElement("label");
    picker.className = "currency-picker";
    const caption = document.createElement("span");
    caption.textContent = "💱 " + (CURRENCY_LABEL[lang] || CURRENCY_LABEL.en);
    const select = document.createElement("select");
    select.id = "currency-select";
    select.setAttribute("aria-label", CURRENCY_LABEL[lang] || CURRENCY_LABEL.en);
    const search = document.createElement("input");
    search.type = "search";
    search.id = "currency-search";
    search.className = "currency-search";
    search.placeholder = "🔍 IDR / Indonesia / Rupiah";
    search.setAttribute("aria-label", (CURRENCY_LABEL[lang] || CURRENCY_LABEL.en) + " search");
    CURRENCIES.forEach(([code, symbol, name, country]) => {
      const opt = document.createElement("option");
      opt.value = code;
      // Closed dropdown shows ONLY the symbol; the full text is swapped in
      // while the dropdown is being opened (focus/mousedown/keydown).
      opt.dataset.symbol = symbol;
      opt.dataset.full = `${code} ${symbol} — ${name}`;
      opt.dataset.search = `${code} ${symbol} ${name} ${country || ""}`.toLowerCase();
      opt.textContent = symbol;
      if (code === currency) opt.selected = true;
      select.appendChild(opt);
    });
    select.value = currency;
    const setOptionText = (full) => {
      [...select.children].forEach((opt) => {
        opt.textContent = full ? opt.dataset.full : opt.dataset.symbol;
      });
    };
    select.addEventListener("focus", () => setOptionText(true));
    select.addEventListener("mousedown", () => setOptionText(true));
    select.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { setOptionText(false); select.blur(); }
      else setOptionText(true);
    });
    select.addEventListener("blur", () => setOptionText(false));
    select.addEventListener("change", () => {
      currency = select.value;
      try { localStorage.setItem("gbt-currency", currency); } catch (e) {}
      setOptionText(false);
      applyCurrencySymbol();
      rerunAll.forEach((run) => run());
    });
    search.addEventListener("input", () => {
      const q = search.value.trim().toLowerCase();
      [...select.children].forEach((opt) => {
        opt.hidden = q !== "" && !opt.dataset.search.includes(q);
      });
      const first = [...select.children].find((opt) => !opt.hidden);
      if (q && first) select.value = first.value;
    });
    search.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        select.dispatchEvent(new Event("change"));
      }
    });
    picker.appendChild(caption);
    picker.appendChild(search);
    picker.appendChild(select);
    const firstForm = calcForms[0];
    firstForm.insertBefore(picker, firstForm.firstChild || null);
    applyCurrencySymbol();
  }

  calcForms.forEach((form) => {
    const name = form.dataset.calc;
    const errorBox = form.querySelector(".form-error");
    const run = () => {
      const values = {}; let error = "";
      form.querySelectorAll("input[name]").forEach((input) => {
        const raw = input.value.trim();
        const v = raw === "" ? NaN : Number(raw);
        const min = input.dataset.min !== undefined ? Number(input.dataset.min) : 0;
        const max = input.dataset.max !== undefined ? Number(input.dataset.max) : Infinity;
        const label = form.querySelector(`label[for="${input.id}"]`)?.textContent || input.name;
        if (!Number.isFinite(v)) error = msg(0, { label });
        else if (v < min) error = msg(1, { label, min });
        else if (v > max) error = msg(2, { label, max });
        values[input.name] = v;
      });
      if (!error && name === "breakEven" && values.price <= values.variableCost)
        error = msg(3, {});
      if (!error && name === "foodCost" && values.portions <= 0)
        error = msg(4, {});
      if (error) { errorBox.textContent = error; errorBox.hidden = false; return; }
      errorBox.hidden = true;
      const result = Calc[name](values);
      if (Object.values(result).some((v) => !Number.isFinite(v))) {
        errorBox.textContent = msg(5, {});
        errorBox.hidden = false; return;
      }
      (form.closest("main") || document).querySelectorAll("[data-out]").forEach((el) => {
        const v = result[el.dataset.out];
        el.textContent = Number.isFinite(v) ? formats[el.dataset.format || "money"](v) : "—";
        el.classList.toggle("negative", v < 0);
      });
    };
    form.addEventListener("input", run);
    form.addEventListener("submit", (e) => { e.preventDefault(); run(); });
    rerunAll.push(run);
    run();
  });

  // Tools search / filter
  const search = document.getElementById("tool-search");
  const category = document.getElementById("tool-category");
  if (search && category) {
    const cards = [...document.querySelectorAll(".tool-card")];
    const empty = document.getElementById("tools-empty");
    const filter = () => {
      const q = search.value.trim().toLowerCase();
      const c = category.value;
      let visible = 0;
      cards.forEach((card) => {
        const show = (c === "all" || card.dataset.category === c) &&
          card.textContent.toLowerCase().includes(q);
        card.hidden = !show; if (show) visible++;
      });
      if (empty) empty.hidden = visible !== 0;
    };
    search.addEventListener("input", filter);
    category.addEventListener("change", filter);
  }

  // Mobile nav
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");
  if (toggle && nav) toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
}

  // Language selector: persist choice, navigate to same page in chosen language
  const langSelect = typeof document !== "undefined" ? document.getElementById("lang-select") : null;
  if (langSelect) {
    // Searchable language selector (native names, ISO 639 codes).
    const langSearch = document.createElement("input");
    langSearch.type = "search";
    langSearch.id = "lang-search";
    langSearch.className = "lang-search";
    langSearch.placeholder = "🔍 Language";
    langSearch.setAttribute("aria-label", "Search language");
    langSearch.hidden = true;
    const globe = langSelect.closest(".lang-picker")?.querySelector("span");
    if (globe) {
      globe.style.cursor = "pointer";
      globe.title = "Search language";
      globe.addEventListener("click", () => {
        langSearch.hidden = !langSearch.hidden;
        if (!langSearch.hidden) langSearch.focus();
      });
    }
    langSelect.parentNode.insertBefore(langSearch, langSelect);
    langSearch.addEventListener("input", () => {
      const q = langSearch.value.trim().toLowerCase();
      [...langSelect.options].forEach((opt) => {
        opt.hidden = q !== "" &&
          !(opt.textContent.toLowerCase().includes(q) || opt.value.includes(q));
      });
    });
    langSearch.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        const first = [...langSelect.options].find((opt) => !opt.hidden);
        if (first) { langSelect.value = first.value;
          langSelect.dispatchEvent(new Event("change")); }
      }
    });
    langSelect.addEventListener("change", () => {
      const opt = langSelect.selectedOptions[0];
      try { localStorage.setItem("gbt-lang", opt.value); } catch (e) {}
      if (opt.dataset.url) location.href = opt.dataset.url;
    });
    // Gentle redirect: only on English homepage, only if a preference was stored
    if (document.documentElement.lang === "en" && location.pathname === "/") {
      let stored = null;
      try { stored = localStorage.getItem("gbt-lang"); } catch (e) {}
      if (stored && stored !== "en") {
        const opt = [...langSelect.options].find((o) => o.value === stored);
        if (opt && opt.dataset.url) location.replace(opt.dataset.url);
      }
    }
  }
