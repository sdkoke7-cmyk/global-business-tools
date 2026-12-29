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
  const money = (n) => new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(n);
  const pct = (n) => n.toFixed(2) + "%";
  const num = (n) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n);
  const formats = { money, pct, num };

  document.querySelectorAll("form[data-calc]").forEach((form) => {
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
        if (!Number.isFinite(v)) error = `Please enter a valid number for "${label}".`;
        else if (v < min) error = `"${label}" must be at least ${min}.`;
        else if (v > max) error = `"${label}" must be at most ${max}.`;
        values[input.name] = v;
      });
      if (!error && name === "breakEven" && values.price <= values.variableCost)
        error = "Selling price must be higher than variable cost per unit, otherwise break-even is impossible.";
      if (!error && name === "foodCost" && values.portions <= 0)
        error = "Portions must be greater than zero.";
      if (error) { errorBox.textContent = error; errorBox.hidden = false; return; }
      errorBox.hidden = true;
      const result = Calc[name](values);
      if (Object.values(result).some((v) => !Number.isFinite(v))) {
        errorBox.textContent = "Those numbers are too large to calculate reliably. Please use smaller values.";
        errorBox.hidden = false; return;
      }
      form.querySelectorAll("[data-out]").forEach((el) => {
        const v = result[el.dataset.out];
        el.textContent = Number.isFinite(v) ? formats[el.dataset.format || "money"](v) : "—";
        el.classList.toggle("negative", v < 0);
      });
    };
    form.addEventListener("input", run);
    form.addEventListener("submit", (e) => { e.preventDefault(); run(); });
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
