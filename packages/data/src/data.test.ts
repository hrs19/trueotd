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

import { VEHICLES, modelById } from './index';
describe('vehicles', () => {
  it('unique ids and sane depreciation', () => {
    expect(new Set(VEHICLES.map((v) => v.id)).size).toBe(VEHICLES.length);
    for (const v of VEHICLES) { expect(v.dep5).toBeGreaterThan(0.1); expect(v.dep5).toBeLessThan(0.7); }
  });
  it('falls back to the average vehicle', () => expect(modelById('nope').id).toBe('average'));
});

import { DATA_SOURCES } from './index';
describe('tax data provenance', () => {
  it('flags exactly the states whose sources conflict', () => {
    expect(STATES.filter((s) => !s.verified).map((s) => s.code).sort()).toEqual(['DE', 'KY', 'MD', 'MI', 'MN']);
  });
  it('every unverified row explains why', () => {
    for (const s of STATES.filter((x) => !x.verified)) expect(s.notes?.length ?? 0).toBeGreaterThan(20);
  });
  it('lists sources and applies researched caps', () => {
    expect(DATA_SOURCES.length).toBeGreaterThanOrEqual(3);
    expect(stateByCode('CA')?.docFeeCapCents).toBe(8500);
    expect(stateByCode('SC')?.taxCapCents).toBe(50000);
    expect(stateByCode('NV')!.stateRate + stateByCode('NV')!.avgLocalRate).toBeCloseTo(0.0824, 4);
  });
});
