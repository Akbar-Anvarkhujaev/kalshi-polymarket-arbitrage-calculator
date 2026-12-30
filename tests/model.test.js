// Checks the calculator's maths against fee examples published by each exchange.
// Run with: node --test tests/model.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// The model lives inside index.html so the page stays a single file.
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const model = html.slice(html.indexOf('/* ---- model'), html.indexOf('/* ---- data'));
const { bank, kFee, pFee, calc, goals, solve, afford } = new Function(
  `${model}; return { bank, kFee, pFee, calc, goals, solve, afford };`
)();

const base = {
  us: false, rate: 0.05, tier: 0.11, kOrd: 'take', pOrd: 'take', hold: true, days: 30,
  kApy: 0, pApy: 3.25, other: 0, idle: 3.65, target: 10, kSlip: 0, pSlip: 0,
  kMult: 1, rebate: 0, kDep: 0, pDep: 0, fixed: 0, risk: 0,
};
const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test('Kalshi fees round up to $0.0001', () => {
  near(kFee(base, 1, 0.055), 0.0037);
  near(kFee(base, 100, 0.5), 1.75);
  near(kFee({ ...base, kOrd: 'restfee' }, 100, 0.5), 0.4375);
  near(kFee({ ...base, kOrd: 'rest' }, 100, 0.5), 0);
});

test('Polymarket fees match the published 100-share table', () => {
  for (const [p, fee] of [[0.05, 0.24], [0.1, 0.45], [0.15, 0.64], [0.3, 1.05], [0.35, 1.14], [0.5, 1.25]])
    near(pFee(base, 100, p), fee, 0.00501);
  for (const [p, fee] of [[0.1, 0.09], [0.35, 0.23], [0.5, 0.25]])
    near(pFee({ ...base, rate: 0.01 }, 100, p), fee, 0.00501);
  near(pFee({ ...base, pOrd: 'rest' }, 100, 0.5), 0);
});

test('Polymarket US fees match the published 0.0695 table', () => {
  const us = { ...base, us: true, tier: 0.0695 };
  for (const [p, fee] of [[0.01, 0.07], [0.1, 0.63], [0.3, 1.46], [0.44, 1.71], [0.5, 1.74], [0.65, 1.58], [0.9, 0.63]])
    near(pFee(us, 100, p), fee);
  near(bank(0.025), 0.02);
  near(bank(0.035), 0.04);
});

test('interest follows each exchange’s rules', () => {
  near(calc({ ...base, days: 1 / 24 }, 30000, 0.3, 0.53).pi, (15900 * 0.0325) / 365 / 24);
  const us = { ...base, us: true, pApy: 3.5 };
  near(calc(us, 6000000, 0.3, 0.5).pi, 8630, 1);
  assert.equal(calc(us, 1000, 0.3, 0.5).pi, 0, 'nothing below $25,000 open');
});

test('example trade: 1,000 shares at 42¢ and 54¢ for 30 days', () => {
  const r = calc(base, 1000, 0.42, 0.54);
  near(r.kf, 17.052);
  near(r.pf, 12.42);
  near(r.net, 11.97, 0.005);
});

test('break-even price is the dearest one that still meets the goal', () => {
  for (const us of [false, true])
    for (const goal of ['even', 'idle', 'want'])
      for (const k of [0.05, 0.42, 0.9]) {
        const s = { ...base, us };
        const p = solve(s, 1000, k, goal);
        const at = goals[goal](calc(s, 1000, k, p));
        assert.ok(at >= 0 && at < 0.02);
        assert.ok(goals[goal](calc(s, 1000, k, p + 0.0005)) < 0);
      }
});

test('a budget buys the most whole shares it can cover', () => {
  for (const cash of [50, 1000, 12345.67]) {
    const n = afford(base, cash, 0.42, 0.54);
    assert.ok(calc(base, n, 0.42, 0.54).cap <= cash);
    assert.ok(calc(base, n + 1, 0.42, 0.54).cap > cash);
  }
});
