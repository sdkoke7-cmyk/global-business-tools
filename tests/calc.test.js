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
