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
    de: "de-DE", ar: "ar-EG", hi: "hi-IN", ja: "ja-JP", zh: "zh-CN" };
  const locale = LOCALES[document.documentElement.lang] || "en-US";
  const M = window.GBT_I18N || [];
  const msg = (i, vars) => (M[i] || "").replace(/\{(\w+)\}/g, (_, k) => vars[k]);
  // --- International currency selector: symbol/format only, NO exchange-rate
  // conversion. Numbers and formulas never change; only how money is shown.
  const CURRENCIES = [
    ["IDR", "Rp", "Indonesian Rupiah"], ["USD", "$", "US Dollar"],
    ["EUR", "€", "Euro"], ["JPY", "¥", "Japanese Yen"],
    ["GBP", "£", "British Pound"], ["AUD", "A$", "Australian Dollar"],
    ["CAD", "C$", "Canadian Dollar"], ["SGD", "S$", "Singapore Dollar"],
    ["MYR", "RM", "Malaysian Ringgit"], ["THB", "฿", "Thai Baht"],
    ["PHP", "₱", "Philippine Peso"], ["VND", "₫", "Vietnamese Dong"],
    ["INR", "₹", "Indian Rupee"], ["CNY", "¥", "Chinese Yuan"],
    ["KRW", "₩", "South Korean Won"], ["BRL", "R$", "Brazilian Real"],
    ["MXN", "$", "Mexican Peso"], ["ZAR", "R", "South African Rand"],
    ["AED", "د.إ", "UAE Dirham"], ["SAR", "ر.س", "Saudi Riyal"]
  ];
  const CURRENCY_LABEL = { en: "Currency", id: "Mata uang", es: "Moneda",
    pt: "Moeda", fr: "Devise", de: "Währung", ar: "العملة", hi: "मुद्रा",
    ja: "通貨", zh: "货币" };
  const DEFAULT_CURRENCY = { en: "USD", id: "IDR", es: "EUR", pt: "EUR",
    fr: "EUR", de: "EUR", ar: "AED", hi: "INR", ja: "JPY", zh: "CNY" };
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
    CURRENCIES.forEach(([code, symbol, name]) => {
      const opt = document.createElement("option");
      opt.value = code;
      // Closed dropdown shows ONLY the symbol; the full text is swapped in
      // while the dropdown is being opened (focus/mousedown/keydown).
      opt.dataset.symbol = symbol;
      opt.dataset.full = `${code} ${symbol} — ${name}`;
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
    picker.appendChild(caption);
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
