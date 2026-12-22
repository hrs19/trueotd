import { describe, expect, it } from 'vitest';
import { STATES, stateByCode, zipToState, CREDIT_TIERS } from './index';

describe('state table', () => {
  it('has 50 states + DC with unique codes', () => {
    expect(STATES.length).toBe(51);
    expect(new Set(STATES.map((s) => s.code)).size).toBe(51);
  });
  it('rates are sane', () => {
    for (const s of STATES) {
      expect(s.stateRate).toBeGreaterThanOrEqual(0);
      expect(s.stateRate + s.avgLocalRate).toBeLessThan(0.13);
    }
  });
});

describe('zipToState', () => {
  it.each([['90210', 'CA'], ['10001', 'NY'], ['77001', 'TX'], ['98101', 'WA'], ['02108', 'MA'], ['20001', 'DC'], ['99501', 'AK'], ['96813', 'HI'], ['33101', 'FL']])('%s -> %s', (z, s) => {
    expect(zipToState(z)).toBe(s);
  });
  it('rejects junk', () => { expect(zipToState('abc')).toBeNull(); expect(zipToState('123')).toBeNull(); });
  it('every mapped state exists in the table', () => {
    for (let p = 0; p < 1000; p++) {
      const s = zipToState(String(p).padStart(3, '0') + '00');
      if (s) expect(stateByCode(s)).toBeDefined();
    }
  });
});

describe('credit tiers', () => {
  it('used APR is higher than new in every tier', () => {
    for (const t of CREDIT_TIERS) expect(t.usedApr).toBeGreaterThan(t.newApr);
  });
});
