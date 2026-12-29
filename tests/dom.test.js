"use strict";
/* DOM simulation: load real assets/app.js against elements parsed from real HTML.
   Tests calculator wiring (live + submit), validation, language selector,
   tools search/filter, mobile nav — without a browser. */
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const ROOT = path.join(__dirname, "..");
const appJs = fs.readFileSync(path.join(ROOT, "assets/app.js"), "utf8");
let passed = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); passed++; };

class El {
  constructor(tag, attrs = {}) {
    this.tagName = tag.toUpperCase(); this.attrs = attrs;
    this.id = attrs.id || ""; this.name = attrs.name || "";
    this.value = attrs.value !== undefined ? attrs.value : "";
    this.textContent = attrs._text || ""; this.hidden = "hidden" in attrs;
    this.dataset = {}; this.listeners = {}; this.children = [];
    this.classList = { _s: new Set((attrs.class || "").split(/\s+/).filter(Boolean)),
      toggle(c, force) { const on = force !== undefined ? force : !this._s.has(c);
        on ? this._s.add(c) : this._s.delete(c); return on; },
      contains(c) { return this._s.has(c); } };
    for (const [k, v] of Object.entries(attrs))
      if (k.startsWith("data-")) this.dataset[k.slice(5).replace(/-(\w)/g, (_, c) => c.toUpperCase())] = v;
  }
  addEventListener(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
  appendChild(c) { this.children.push(c); return c; }
  insertBefore(c) { this.children.unshift(c); return c; }
  get firstChild() { return this.children[0] || null; }
  fire(ev, e = {}) { (this.listeners[ev] || []).forEach(fn => fn({ preventDefault() {}, ...e })); }
  setAttribute(k, v) { this.attrs[k] = v; }
  blur() { this.fire("blur"); }
  dispatchEvent(e) { this.fire(e.type, e); return true; }
  querySelectorAll(sel) { return queryAll(this._all || [], sel); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  closest(sel) { return sel === "main" ? this._main : null; }
}
function queryAll(els, sel) {
  if (sel === "form[data-calc]") return els.filter(e => e.tagName === "FORM" && e.dataset.calc);
  if (sel === "input[name]") return els.filter(e => e.tagName === "INPUT" && e.name);
  if (sel === "[data-out]") return els.filter(e => e.dataset.out);
  if (sel === ".form-error") return els.filter(e => e.classList.contains("form-error"));
  if (sel === ".tool-card") return els.filter(e => e.classList.contains("tool-card"));
  if (sel === ".nav-toggle") return els.filter(e => e.classList.contains("nav-toggle"));
  if (sel === "main") return els.filter(e => e.tagName === "MAIN");
  if (sel.includes(",")) { const tags = sel.split(",").map(t => t.trim().toUpperCase());
    return els.filter(e => tags.includes(e.tagName)); }
  const m = sel.match(/^label\[for="(.+)"\]$/);
  if (m) return els.filter(e => e.tagName === "LABEL" && e.attrs.for === m[1]);
  return [];
}
function parseAttrs(s) {
  const a = {}; const re = /([\w-]+)(?:="([^"]*)")?/g; let m;
  while ((m = re.exec(s))) a[m[1]] = m[2] !== undefined ? m[2] : "";
  return a;
}
function buildPage(rel, lang, preset = {}) {
  const html = fs.readFileSync(path.join(ROOT, rel), "utf8");
  const els = [];
  const main = new El("main"); main._all = els; els.push(main);
  // form
  const formM = html.match(/<form[^>]*data-calc="([^"]+)"[^>]*>/);
  let form = null;
  if (formM) { form = new El("form", { "data-calc": formM[1], class: "calc" }); form._main = main; els.push(form); }
  for (const m of html.matchAll(/<input([^>]*)>/g)) els.push(new El("input", parseAttrs(m[1])));
  for (const m of html.matchAll(/<label for="([^"]+)"[^>]*>([^<]*)/g))
    els.push(new El("label", { for: m[1], _text: m[2] }));
  for (const m of html.matchAll(/<span class="val" data-out="([^"]+)" data-format="([^"]+)">/g))
    els.push(new El("span", { class: "val", "data-out": m[1], "data-format": m[2], _text: "—" }));
  if (html.includes('class="form-error"')) els.push(new El("p", { class: "form-error", hidden: "" }));
  // lang select
  const selM = html.match(/<select id="lang-select"[^>]*>(.*?)<\/select>/s);
  const langSelect = new El("select", { id: "lang-select" });
  langSelect.options = [...selM[1].matchAll(/<option value="([^"]+)" data-url="([^"]+)"( selected)?>([^<]*)</g)]
    .map(m => { const o = new El("option", { value: m[1], "data-url": m[2], _text: m[4] }); o.selected = !!m[3]; return o; });
  langSelect.selectedOptions = [langSelect.options.find(o => o.selected)];
  langSelect.parentNode = new El("label", { class: "lang-picker" });
  els.push(langSelect);
  // nav
  const nav = new El("nav", { id: "site-nav" }); els.push(nav);
  const toggle = new El("button", { class: "nav-toggle", "aria-expanded": "false" }); els.push(toggle);
  // tools search/filter
  if (html.includes('id="tool-search"')) {
    els.push(new El("input", { id: "tool-search", type: "search" }));
    const cat = new El("select", { id: "tool-category" }); cat.value = "all"; els.push(cat);
    els.push(new El("p", { id: "tools-empty", hidden: "" }));
    for (const m of html.matchAll(/<article class="card tool-card" data-category="([^"]+)">([\s\S]*?)<\/article>/g)) {
      const c = new El("article", { class: "card tool-card", "data-category": m[1] });
      c.textContent = m[2].replace(/<[^>]+>/g, " "); els.push(c);
    }
  }
  if (form) form._all = els;
  const msgs = JSON.parse(html.match(/GBT_I18N=(\[.*?\]);/s)[1]);
  const store = { ...preset };
  const document = {
    documentElement: { lang }, _els: els,
    querySelectorAll: sel => queryAll(els, sel),
    querySelector: sel => queryAll(els, sel)[0] || null,
    getElementById: id => els.find(e => e.id === id) || null,
    createElement: tag => new El(tag),
  };
  const location = { pathname: lang === "en" ? "/" : `/${lang}/`, href: "", replaced: "",
    replace(u) { this.replaced = u; } };
  const sandbox = { document, window: { GBT_I18N: msgs }, location, console, Event: class { constructor(type) { this.type = type; } },
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => store[k] = v } };
  vm.createContext(sandbox); vm.runInContext(appJs, sandbox);
  return { els, form, langSelect, nav, toggle, store, location, document,
    inputs: Object.fromEntries(els.filter(e => e.tagName === "INPUT" && e.name).map(e => [e.name, e])),
    outs: Object.fromEntries(els.filter(e => e.dataset.out).map(e => [e.dataset.out, e])),
    error: els.find(e => e.classList.contains("form-error")),
    labels: els.filter(e => e.tagName === "LABEL" && e.attrs.for),
    currencySelect: (() => { const picker = form && form.children.find(c => c.className === "currency-picker");
      return picker ? picker.children.find(c => c.tagName === "SELECT") : null; })() };
}
const setVals = (page, vals) => { for (const [k, v] of Object.entries(vals)) page.inputs[k].value = String(v); };

// --- 7 calculators x 20 languages: defaults render, live + submit work ---
const LANGS = ["en","id","es","pt","fr","de","ar","hi","ja","zh","it","nl","pl","tr","ru","uk","ko","vi","th","ms"];
const CALC_PAGES = ["profit-calculator","profit-margin-calculator","product-pricing-calculator",
  "marketplace-fee-calculator","business-expense-calculator","food-cost-calculator","break-even-calculator"];
for (const lang of LANGS) for (const slug of CALC_PAGES) {
  const rel = (lang === "en" ? "" : lang + "/") + slug + "/index.html";
  const page = buildPage(rel, lang);
  for (const [k, el] of Object.entries(page.outs))
    ok(el.textContent !== "—" && !/NaN|Infinity/.test(el.textContent),
       `${rel} default out ${k} = ${el.textContent}`);
  ok(page.error.hidden, `${rel} default no error`);
}
// --- Mandatory profit case (id) + manual checks each calculator (en) ---
let p = buildPage("id/profit-calculator/index.html", "id");
setVals(p, { price: 100, unitCost: 60, quantity: 10, fixedCosts: 0 });
p.form.fire("submit");
ok(p.outs.revenue.textContent.includes("1.000"), `id revenue ${p.outs.revenue.textContent}`);
ok(p.outs.totalCosts.textContent.includes("600"), "id costs 600");
ok(p.outs.profit.textContent.includes("400"), "id profit 400");
ok(p.outs.profitPerUnit.textContent.includes("40"), "id ppu 40");
ok(p.outs.margin.textContent.includes("40"), `id margin ${p.outs.margin.textContent}`);
// live calc on input event
setVals(p, { quantity: 20 }); p.form.fire("input");
ok(p.outs.profit.textContent.includes("800"), `live profit ${p.outs.profit.textContent}`);
// validation: empty, negative, non-numeric
for (const bad of ["", "-5", "abc"]) {
  setVals(p, { price: bad }); p.form.fire("submit");
  ok(!p.error.hidden && p.error.textContent.length > 3, `validation '${bad}' shows error`);
}
setVals(p, { price: 50, unitCost: 80, quantity: 10, fixedCosts: 0 }); p.form.fire("submit");
ok(p.outs.profit.textContent.includes("300") && p.outs.profit.classList.contains("negative"),
   `negative profit shown ${p.outs.profit.textContent}`);

const cases = [
  ["profit-margin-calculator", { revenue: 1000, cost: 600 }, { grossProfit: "400", margin: "40", markup: "66" }],
  ["product-pricing-calculator", { unitCost: 10, extraCost: 2, targetMargin: 40 }, { price: "20", profitPerUnit: "8" }],
  ["marketplace-fee-calculator", { salePrice: 50, quantity: 100, feePercent: 12, fixedFee: 0.3, unitCost: 18 },
    { payout: "4,370", totalFees: "630", profit: "2,570" }],
  ["business-expense-calculator", { rent: 800, salaries: 2500, utilities: 200, marketing: 400, software: 120, other: 180, revenue: 8000 },
    { total: "4,200", remaining: "3,800", percentOfRevenue: "52" }],
  ["food-cost-calculator", { batchCost: 60, portions: 20, packagingPerPortion: 0.4, targetFoodCost: 30 },
    { costPerPortion: "3.40", suggestedPrice: "11.33" }],
  ["break-even-calculator", { fixedCosts: 5000, price: 25, variableCost: 10 },
    { unitsRounded: "334", revenue: "8,350", contribution: "15" }],
];
for (const [slug, vals, expect] of cases) {
  const page = buildPage(slug + "/index.html", "en");
  setVals(page, vals); page.form.fire("submit");
  for (const [k, v] of Object.entries(expect))
    ok(page.outs[k].textContent.includes(v), `${slug} ${k}=${page.outs[k].textContent} want ${v}`);
}
// divide-by-zero / impossible guards
p = buildPage("break-even-calculator/index.html", "en");
setVals(p, { fixedCosts: 1000, price: 10, variableCost: 10 }); p.form.fire("submit");
ok(!p.error.hidden, "break-even price==variableCost error");
p = buildPage("food-cost-calculator/index.html", "en");
setVals(p, { portions: 0 }); p.form.fire("submit");
ok(!p.error.hidden, "food portions 0 error");
setVals(p, { portions: 10, targetFoodCost: 0 }); p.form.fire("submit");
ok(!p.error.hidden, "food target 0 error");
p = buildPage("product-pricing-calculator/index.html", "en");
setVals(p, { targetMargin: 100 }); p.form.fire("submit");
ok(!p.error.hidden, "pricing margin 100 rejected by max");
p = buildPage("marketplace-fee-calculator/index.html", "en");
setVals(p, { feePercent: 101 }); p.form.fire("submit");
ok(!p.error.hidden, "fee >100 rejected");
// huge numbers -> finite or clear error, never Infinity/NaN displayed
p = buildPage("profit-calculator/index.html", "en");
setVals(p, { price: 1e308, unitCost: 0, quantity: 1e308, fixedCosts: 0 }); p.form.fire("submit");
ok(!p.error.hidden || !/Infinity|NaN/.test(p.outs.profit.textContent), "huge numbers guarded");

// --- Language selector: persist + navigate; stored pref redirect on en home ---
p = buildPage("index.html", "en");
p.langSelect.selectedOptions = [p.langSelect.options.find(o => o.value === "id")];
p.langSelect.fire("change");
ok(p.store["gbt-lang"] === "id", "lang persisted");
ok(p.location.href.endsWith("/id/"), `lang navigates ${p.location.href}`);
ok(p.langSelect.options.length === 20, "20 lang options");
// --- Tools search/filter (en + id) ---
for (const rel of ["tools/index.html", "id/tools/index.html"]) {
  const page = buildPage(rel, rel.startsWith("id") ? "id" : "en");
  const search = page.document.getElementById("tool-search");
  const cards = page.els.filter(e => e.classList.contains("tool-card"));
  ok(cards.length === 7, `${rel} 7 cards`);
  search.value = "zzzz-no-match"; search.fire("input");
  ok(cards.every(c => c.hidden), `${rel} search hides all`);
  ok(!page.document.getElementById("tools-empty").hidden, `${rel} empty msg shows`);
  search.value = ""; search.fire("input");
  ok(cards.every(c => !c.hidden), `${rel} search reset shows all`);
  const cat = page.document.getElementById("tool-category");
  cat.value = cards[0].dataset.category; cat.fire("change");
  ok(cards.some(c => !c.hidden) && cards.some(c => c.hidden), `${rel} category filter`);
}
// --- Mobile nav toggle ---
p = buildPage("index.html", "en");
p.toggle.fire("click");
ok(p.nav.classList.contains("open") && p.toggle.attrs["aria-expanded"] === "true", "nav opens");
p.toggle.fire("click");
ok(!p.nav.classList.contains("open") && p.toggle.attrs["aria-expanded"] === "false", "nav closes");


// --- Currency selector: symbol/format only, persisted, all calculators ---
const changeCurrency = (page, code) => { page.currencySelect.value = code; page.currencySelect.fire("change"); };
p = buildPage("profit-calculator/index.html", "en");
ok(p.currencySelect, "currency selector injected on calculator page");
ok(p.currencySelect.children.length >= 150, `150+ ISO currencies, got ${p.currencySelect.children.length}`);
ok(p.currencySelect.value === "USD", "en default USD");
setVals(p, { price: 100, unitCost: 60, quantity: 10, fixedCosts: 0 }); p.form.fire("submit");
ok(p.outs.profit.textContent.includes("$") && p.outs.profit.textContent.includes("400"), `USD profit ${p.outs.profit.textContent}`);
for (const [code, sym] of [["IDR", "Rp"], ["JPY", "¥"], ["EUR", "€"]]) {
  changeCurrency(p, code);
  ok(p.store["gbt-currency"] === code, `${code} persisted`);
  ok(p.outs.profit.textContent.includes(sym) && p.outs.profit.textContent.includes("400"),
     `${code} profit reformatted, number unchanged: ${p.outs.profit.textContent}`);
  ok(p.labels.every(l => !l.textContent.includes("$")), `${code} no $ left in labels`);
  ok(p.labels.some(l => l.textContent.includes(sym)), `${code} symbol in labels`);
  ok(Object.values(p.outs).every(o => !o.textContent.includes("$")), `${code} no $ left in results`);
}
changeCurrency(p, "USD");
ok(p.labels.some(l => l.textContent.includes("($)")), "back to USD restores ($)");
ok(p.outs.profit.textContent.includes("$400"), `USD restored ${p.outs.profit.textContent}`);
// defaults by language + stored preference wins
p = buildPage("id/profit-calculator/index.html", "id");
ok(p.currencySelect.value === "IDR" && p.outs.profit.textContent.includes("Rp"), `id default IDR ${p.outs.profit.textContent}`);
ok(p.labels.every(l => !l.textContent.includes("$")), "id labels no $ by default");
p = buildPage("ja/profit-calculator/index.html", "ja");
ok(p.currencySelect.value === "JPY" && /[¥￥]/.test(p.outs.profit.textContent), `ja default JPY ${p.outs.profit.textContent}`);
p = buildPage("profit-calculator/index.html", "en", { "gbt-currency": "EUR" });
ok(p.currencySelect.value === "EUR" && p.outs.profit.textContent.includes("€"), "stored EUR restored");
// all 7 calculators switch to IDR: results + labels, no $
for (const slug of CALC_PAGES) {
  const page = buildPage(slug + "/index.html", "en");
  changeCurrency(page, "IDR");
  ok(Object.values(page.outs).some(o => o.textContent.includes("Rp")), `${slug} IDR in results`);
  ok(page.labels.every(l => !l.textContent.includes("$")), `${slug} labels no $ after IDR`);
  ok(Object.values(page.outs).every(o => !o.textContent.includes("$")), `${slug} results no $ after IDR`);
}

// --- Currency picker UI: closed = symbol only, open = full info ---
p = buildPage("id/profit-calculator/index.html", "id");
const sel = p.currencySelect;
const selectedOpt = () => sel.children.find(o => o.value === sel.value);
ok(selectedOpt().textContent === "Rp", `closed shows symbol only: ${selectedOpt().textContent}`);
ok(sel.children.every(o => o.textContent.length <= 6 && !o.textContent.includes("—")), "all closed options symbol only");
sel.fire("focus");
ok(selectedOpt().textContent === "IDR Rp — Indonesian Rupiah", `open full: ${selectedOpt().textContent}`);
ok(sel.children.some(o => o.textContent === "USD $ — US Dollar"), "open list USD full");
ok(sel.children.some(o => o.textContent === "JPY ¥ — Japanese Yen"), "open list JPY full");
ok(sel.children.length >= 150, "open list still 150+");
sel.fire("blur");
ok(selectedOpt().textContent === "Rp", "blur collapses to symbol");
sel.fire("mousedown");
ok(selectedOpt().textContent.includes("Indonesian Rupiah"), "mousedown expands full");
changeCurrency(p, "EUR");
ok(selectedOpt().textContent === "€", `after change closed symbol only: ${selectedOpt().textContent}`);
ok(p.store["gbt-currency"] === "EUR", "EUR persisted after UI change");
sel.fire("keydown", { key: "Escape" });
ok(selectedOpt().textContent === "€", "Esc keeps symbol only");
ok(p.labels.every(l => !/Rupiah|Euro|Dollar/.test(l.textContent)), "labels symbol only, no currency name");


// --- ISO 4217 currency search (country/code/name) + rare currency ---
p = buildPage("profit-calculator/index.html", "en");
const picker = p.form.children.find(c => c.className === "currency-picker");
const curSearch = picker.children.find(c => c.id === "currency-search");
ok(curSearch, "currency search input injected");
for (const [q, code] of [["indonesia", "IDR"], ["japan", "JPY"], ["zloty", "PLN"], ["korean", "KRW"], ["CHF", "CHF"]]) {
  curSearch.value = q; curSearch.fire("input");
  const vis = p.currencySelect.children.filter(o => !o.hidden);
  ok(vis.some(o => o.value === code), `currency search '${q}' finds ${code}`);
  ok(vis.length < p.currencySelect.children.length, `currency search '${q}' filters`);
}
curSearch.value = ""; curSearch.fire("input");
ok(p.currencySelect.children.every(o => !o.hidden), "currency search reset shows all");
changeCurrency(p, "CHF");
ok(p.store["gbt-currency"] === "CHF", "rare currency CHF persisted");
ok(p.outs.profit.textContent.includes("CHF"), `CHF formatted ${p.outs.profit.textContent}`);
// --- Language search (native names + ISO codes) ---
p = buildPage("index.html", "en");
const langSearch = p.langSelect.parentNode.children.find(c => c.id === "lang-search");
ok(langSearch, "language search input injected");
langSearch.value = "한국"; langSearch.fire("input");
ok(p.langSelect.options.filter(o => !o.hidden).some(o => o.value === "ko"), "lang search native name finds ko");
langSearch.value = "uk"; langSearch.fire("input");
ok(p.langSelect.options.filter(o => !o.hidden).some(o => o.value === "uk"), "lang search code finds uk");
langSearch.value = ""; langSearch.fire("input");
ok(p.langSelect.options.every(o => !o.hidden), "lang search reset");
// new-language defaults: currency + rendered results
for (const [lang, code] of [["ko","KRW"],["th","THB"],["ms","MYR"],["pl","PLN"],["tr","TRY"],["vi","VND"]]) {
  const page = buildPage(lang + "/profit-calculator/index.html", lang);
  ok(page.currencySelect.value === code, `${lang} default currency ${code}`);
  ok(Object.values(page.outs).every(o => o.textContent !== "—"), `${lang} results render`);
}

console.log(`DOM simulation passed: ${passed} assertions (140 calc pages, validation, selector, search, nav).`);
