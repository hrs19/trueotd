import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { amortize, computeOtd, compareScenarios, exactPayment, monthlyPayment, solveApr, toCents, type StateRule } from './index';

const rule: StateRule = {
  code: 'XX', name: 'Testland', stateRate: 0.06, avgLocalRate: 0.02, tradeIn: 'full',
  rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 30000, verified: true,
};

describe('payment', () => {
  it('matches known reference values', () => {
    expect(monthlyPayment(toCents(30000), 0.06, 60)).toBe(toCents(579.98));
    expect(monthlyPayment(toCents(25000), 0.05, 60)).toBe(toCents(471.78));
    expect(monthlyPayment(toCents(20000), 0, 48)).toBe(toCents(416.67));
  });
  it('handles zero principal', () => expect(monthlyPayment(0, 0.05, 60)).toBe(0));
});

describe('amortize', () => {
  it('clears to zero and totals reconcile', () => {
    const a = amortize(toCents(30000), 0.06, 60);
    expect(a.schedule.at(-1)?.balance).toBe(0);
    expect(a.totalPaid).toBe(toCents(30000) + a.totalInterest);
    expect(a.months).toBe(60);
  });
  it('extra payments shorten the loan and save interest', () => {
    const base = amortize(toCents(30000), 0.07, 72);
    const fast = amortize(toCents(30000), 0.07, 72, { extraMonthly: toCents(200) });
    expect(fast.months).toBeLessThan(base.months);
    expect(fast.totalInterest).toBeLessThan(base.totalInterest);
  });
  it('property: always ends at zero balance', () => {
    fc.assert(fc.property(
      fc.integer({ min: 100_000, max: 20_000_000 }), fc.double({ min: 0, max: 0.35, noNaN: true }), fc.integer({ min: 12, max: 96 }),
      (p, apr, n) => { const a = amortize(p, apr, n); return a.schedule.at(-1)!.balance === 0 && a.totalPaid === p + a.totalInterest; },
    ));
  });
});

describe('solveApr', () => {
  it('recovers a known APR', () => {
    const r = solveApr(toCents(30000), toCents(579.98), 60);
    expect(r.ok && r.apr).toBeCloseTo(0.06, 4);
  });
  it('returns 0 for a zero-interest payment', () => {
    expect(solveApr(toCents(20000), toCents(416.67), 48)).toEqual({ ok: true, apr: 0 });
  });
  it('rejects payments that do not even repay principal', () => {
    expect(solveApr(toCents(30000), toCents(400), 60)).toEqual({ ok: false, reason: 'payment-too-low' });
  });
  it('property: round-trips APR within a few bps', () => {
    fc.assert(fc.property(
      fc.integer({ min: 500_000, max: 15_000_000 }), fc.double({ min: 0.01, max: 0.30, noNaN: true }), fc.integer({ min: 24, max: 84 }),
      (p, apr, n) => {
        const r = solveApr(p, monthlyPayment(p, apr, n), n);
        return r.ok && Math.abs(r.apr - apr) < 0.0015;
      },
    ));
  });
  it('property: cost is monotonic in APR', () => {
    fc.assert(fc.property(fc.double({ min: 0, max: 0.2, noNaN: true }), fc.double({ min: 0.001, max: 0.1, noNaN: true }),
      (a, d) => exactPayment(2_500_000, a + d, 60) > exactPayment(2_500_000, a, 60)));
  });
});

describe('computeOtd', () => {
  it('computes tax on price - trade, with taxable doc fee', () => {
    const r = computeOtd({ rule, priceCents: toCents(30000), docFeeCents: toCents(500), tradeInValueCents: toCents(10000) });
    expect(r.taxableBase).toBe(toCents(20500));
    expect(r.salesTax).toBe(toCents(1640)); // 8%
    expect(r.otd).toBe(toCents(30000 + 1640 + 500 + 300));
    expect(r.balanceDue).toBe(r.otd - toCents(10000));
  });
  it('rebates do not reduce the tax base unless the rule says so', () => {
    const a = computeOtd({ rule, priceCents: toCents(30000), rebateCents: toCents(2000) });
    const b = computeOtd({ rule: { ...rule, rebateReducesTax: true }, priceCents: toCents(30000), rebateCents: toCents(2000) });
    expect(a.taxableBase).toBe(toCents(30000));
    expect(b.taxableBase).toBe(toCents(28000));
  });
  it('honours capped and no trade-in credit', () => {
    const none = computeOtd({ rule: { ...rule, tradeIn: 'none' }, priceCents: toCents(30000), tradeInValueCents: toCents(10000) });
    const cap = computeOtd({ rule: { ...rule, tradeIn: { capCents: toCents(5000) } }, priceCents: toCents(30000), tradeInValueCents: toCents(10000) });
    expect(none.taxableBase).toBe(toCents(30000));
    expect(cap.taxableBase).toBe(toCents(25000));
  });
  it('rolls negative equity into financing and warns', () => {
    const r = computeOtd({ rule, priceCents: toCents(30000), tradeInValueCents: toCents(8000), tradeInPayoffCents: toCents(12000), downPaymentCents: toCents(2000) });
    expect(r.tradeEquity).toBe(-toCents(4000));
    expect(r.financed).toBe(r.otd - toCents(8000) + toCents(12000) - toCents(2000));
    expect(r.warnings.join()).toMatch(/Negative equity/);
  });
  it('flags doc fee over cap and never finances below zero', () => {
    const r = computeOtd({ rule: { ...rule, docFeeCapCents: toCents(100) }, priceCents: toCents(10000), docFeeCents: toCents(400), downPaymentCents: toCents(99999) });
    expect(r.financed).toBe(0);
    expect(r.warnings.length).toBe(2);
  });
});

describe('compareScenarios', () => {
  it('used is cheaper upfront but may cost more interest per dollar', () => {
    const base = { rule, priceCents: toCents(40000) };
    const c = compareScenarios(
      { otd: base, apr: 0.05, termMonths: 60 },
      { otd: { ...base, priceCents: toCents(30000) }, apr: 0.09, termMonths: 60 },
    );
    expect(c.delta.otd).toBeLessThan(0);
    expect(c.delta.totalOutlay).toBeLessThan(0);
    expect(c.b.financingCost / c.b.otd.financed).toBeGreaterThan(c.a.financingCost / c.a.otd.financed);
  });
});

describe('overrides and caps', () => {
  it('applies tax cap and overrides', () => {
    expect(computeOtd({ rule: { ...rule, taxCapCents: 50000 }, priceCents: toCents(60000) }).salesTax).toBe(50000);
    const o = computeOtd({ rule, priceCents: toCents(30000), tradeInValueCents: toCents(10000), tradeInOverride: 'none', rebateCents: toCents(1000), rebateReducesTaxOverride: true });
    expect(o.taxableBase).toBe(toCents(29000));
  });
});
