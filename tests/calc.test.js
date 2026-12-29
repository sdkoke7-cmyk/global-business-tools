"use strict";
const assert = require("node:assert");
const Calc = require("../assets/app.js");
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.01, `${msg}: got ${a}, want ${b}`);

// 1. Profit: (25-10)*200-500 = 2500, revenue 5000, margin 50%
let r = Calc.profit({ price: 25, unitCost: 10, quantity: 200, fixedCosts: 500 });
near(r.profit, 2500, "profit"); near(r.revenue, 5000, "revenue"); near(r.margin, 50, "profit margin");
// 2. Margin: 1000/600 -> profit 400, margin 40%, markup 66.67%
r = Calc.margin({ revenue: 1000, cost: 600 });
near(r.grossProfit, 400, "gross"); near(r.margin, 40, "margin"); near(r.markup, 66.67, "markup");
// 3. Pricing: (10+2)/(1-.4)=20, profit 8
r = Calc.pricing({ unitCost: 10, extraCost: 2, targetMargin: 40 });
near(r.price, 20, "price"); near(r.profitPerUnit, 8, "pricing profit");
// 4. Marketplace: 100x50, 12% + .30, cost 18 -> payout 4370, profit 2570
r = Calc.marketplace({ salePrice: 50, quantity: 100, feePercent: 12, fixedFee: 0.3, unitCost: 18 });
near(r.payout, 4370, "payout"); near(r.totalFees, 630, "fees"); near(r.profit, 2570, "mp profit");
// 5. Expenses: total 4200, remaining 3800, 52.5%
r = Calc.expenses({ rent: 800, salaries: 2500, utilities: 200, marketing: 400, software: 120, other: 180, revenue: 8000 });
near(r.total, 4200, "expenses"); near(r.remaining, 3800, "remaining"); near(r.percentOfRevenue, 52.5, "exp %");
// 6. Food cost: 60/20+.4=3.4, price 3.4/.3=11.33
r = Calc.foodCost({ batchCost: 60, portions: 20, packagingPerPortion: 0.4, targetFoodCost: 30 });
near(r.costPerPortion, 3.4, "portion cost"); near(r.suggestedPrice, 11.33, "menu price");
// 7. Break-even: 5000/(25-10)=333.33 -> 334 units, revenue 8350
r = Calc.breakEven({ fixedCosts: 5000, price: 25, variableCost: 10 });
near(r.units, 333.33, "be units"); assert.strictEqual(r.unitsRounded, 334); near(r.revenue, 8350, "be revenue");
// Edge: zero quantity must not produce NaN/Infinity
r = Calc.profit({ price: 25, unitCost: 10, quantity: 0, fixedCosts: 500 });
assert.ok(Number.isFinite(r.profit) && Number.isFinite(r.margin), "zero-qty finite");
console.log("All 7 calculator tests passed (incl. edge case).");

// --- Extended final-QC cases: zero, decimal, large, divide-by-zero guards ---
const finite = (o, msg) => Object.values(o).forEach((v) =>
  assert.ok(Number.isFinite(v), `${msg}: non-finite ${v}`));
// Zero inputs everywhere must stay finite (UI validation rejects empties/negatives
// before these functions run; pure functions must still never emit NaN/Infinity
// for in-range zeros).
finite(Calc.profit({ price: 0, unitCost: 0, quantity: 0, fixedCosts: 0 }), "profit zero");
finite(Calc.margin({ revenue: 0, cost: 0 }), "margin zero/zero");
finite(Calc.margin({ revenue: 0, cost: 500 }), "margin zero revenue");
finite(Calc.pricing({ unitCost: 0, extraCost: 0, targetMargin: 0 }), "pricing zero");
finite(Calc.marketplace({ salePrice: 0, quantity: 0, feePercent: 0, fixedFee: 0, unitCost: 0 }), "mp zero");
finite(Calc.expenses({ rent: 0, salaries: 0, utilities: 0, marketing: 0, software: 0, other: 0, revenue: 0 }), "exp zero");
finite(Calc.breakEven({ fixedCosts: 0, price: 25, variableCost: 10 }), "be zero fixed");
// Decimals
r = Calc.profit({ price: 19.99, unitCost: 7.55, quantity: 33, fixedCosts: 99.99 });
near(r.revenue, 659.67, "decimal revenue"); near(r.profit, 310.53, "decimal profit");
r = Calc.foodCost({ batchCost: 47.50, portions: 12.5, packagingPerPortion: 0.35, targetFoodCost: 28 });
near(r.costPerPortion, 4.15, "decimal portion"); near(r.suggestedPrice, 14.82, "decimal menu");
// Large numbers
r = Calc.profit({ price: 9999, unitCost: 5000, quantity: 100000, fixedCosts: 1000000 });
near(r.profit, 498900000, "large profit"); finite(r, "large finite");
r = Calc.marketplace({ salePrice: 1000000, quantity: 1000, feePercent: 100, fixedFee: 0, unitCost: 0 });
near(r.payout, 0, "100% fee payout zero");
// Loss cases stay negative, not clamped
r = Calc.margin({ revenue: 500, cost: 800 });
near(r.margin, -60, "negative margin"); near(r.markup, -37.5, "negative markup");
r = Calc.expenses({ rent: 1000, salaries: 0, utilities: 0, marketing: 0, software: 0, other: 0, revenue: 400 });
near(r.remaining, -600, "expenses over revenue"); near(r.percentOfRevenue, 250, "exp 250%");
// Pricing near-max margin (UI caps at 99.99) still finite
r = Calc.pricing({ unitCost: 10, extraCost: 0, targetMargin: 99.99 });
finite(r, "pricing 99.99 finite"); near(r.price, 100000, "pricing 99.99 price");
// Break-even fractional contribution
r = Calc.breakEven({ fixedCosts: 100, price: 10.50, variableCost: 10.25 });
assert.strictEqual(r.unitsRounded, 400);
console.log("Extended calculator tests passed (zero/decimal/large/div-zero/loss).");
