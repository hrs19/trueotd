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

import { VEHICLES, modelById, depRange, variantOf, AVERAGE_VEHICLE, curveOf } from './index';
describe('vehicles', () => {
  it('unique ids, at least one variant each, sane depreciation', () => {
    expect(new Set(VEHICLES.map((x) => x.id)).size).toBe(VEHICLES.length);
    for (const x of VEHICLES) {
      expect(x.variants.length).toBeGreaterThan(0);
      for (const va of x.variants) {
        const r = depRange(x, va.id);
        expect(r.parts.length).toBeGreaterThan(0);
        expect(r.low).toBeGreaterThan(0.1);
        expect(r.high).toBeLessThan(0.7);
        expect(r.low).toBeLessThanOrEqual(r.mid);
        expect(r.mid).toBeLessThanOrEqual(r.high);
      }
    }
  });
  it('falls back to the average vehicle and base variant', () => {
    expect(modelById('nope').id).toBe('average');
    expect(variantOf(modelById('accord'), 'zzz').id).toBe('gas');
  });
  it('Accord Hybrid depreciates more than Accord gas (iSeeCars)', () => {
    const accord = modelById('accord');
    expect(depRange(accord, 'hybrid').mid).toBeGreaterThan(depRange(accord, 'gas').mid);
  });
  it('averages two sources and exposes the band', () => {
    const r = depRange(modelById('f150'), 'gas');
    expect(r.mid).toBeCloseTo((0.379 + 0.5) / 2, 6);
    expect(r.low).toBe(0.379); expect(r.high).toBe(0.5);
    expect(depRange(AVERAGE_VEHICLE).mid).toBeCloseTo(0.418, 6);
  });
});

describe('per-model curves', () => {
  it('each curve is consistent with its variant\'s iSeeCars 5-year figure and is increasing', () => {
    let n = 0;
    for (const m of VEHICLES) for (const va of m.variants) {
      const c = curveOf(m, va.id);
      if (!c) continue;
      n++;
      expect(Math.abs(c.y5 - (va.iseecars ?? 0))).toBeLessThan(0.004);
      expect(c.y3).toBeLessThan(c.y5 + 0.01);
      expect(c.y7).toBeGreaterThan(c.y5);
      expect(c.y10).toBeGreaterThan(c.y7);
    }
    expect(n).toBe(44); // every variant with an iSeeCars page; Ram 1500 and the average have none
  });
  it('models without a page (Ram 1500, average) have no curve', () => {
    expect(curveOf(modelById('ram1500'))).toBeUndefined();
    expect(curveOf(AVERAGE_VEHICLE)).toBeUndefined();
  });
});

import { TRIMS, matchVehicle, powertrainKind } from './index';
describe('trims and VIN matching', () => {
  it('every trim list belongs to a real model and has no duplicates', () => {
    for (const [id, list] of Object.entries(TRIMS)) {
      expect(VEHICLES.some((x) => x.id === id)).toBe(true);
      expect(new Set(list).size).toBe(list.length);
    }
    expect(TRIMS.accord).toContain('Sport-L');
    expect(TRIMS.crv).toContain('EX-L');
  });
  it('detects powertrain from vPIC fields', () => {
    expect(powertrainKind({ fuelPrimary: 'Gasoline' })).toBe('gas');
    expect(powertrainKind({ electrification: 'BEV (Battery Electric Vehicle)', fuelPrimary: 'Electric' })).toBe('ev');
    expect(powertrainKind({ electrification: 'Strong HEV (Hybrid Electric Vehicle)', fuelPrimary: 'Gasoline', fuelSecondary: 'Electric' })).toBe('hybrid');
    expect(powertrainKind({ electrification: 'PHEV (Plug-in Hybrid Electric Vehicle)' })).toBe('phev');
  });
  it('maps vPIC makes and models onto our stack', () => {
    expect(matchVehicle({ make: 'HONDA', model: 'Accord' })).toMatchObject({ variantId: 'gas', model: { id: 'accord' } });
    expect(matchVehicle({ make: 'HONDA', model: 'Accord', electrification: 'Strong HEV (Hybrid Electric Vehicle)', fuelSecondary: 'Electric' })).toMatchObject({ variantId: 'hybrid' });
    expect(matchVehicle({ make: 'TESLA', model: 'Model Y', electrification: 'BEV (Battery Electric Vehicle)', fuelPrimary: 'Electric' })).toMatchObject({ model: { id: 'modely' }, variantId: 'ev' });
    expect(matchVehicle({ make: 'RAM', model: '1500' }).model?.id).toBe('ram1500');
    expect(matchVehicle({ make: 'FORD', model: 'F-150 Lightning', fuelPrimary: 'Electric' })).toMatchObject({ model: { id: 'f150' }, variantId: 'ev' });
    expect(matchVehicle({ make: 'CHEVROLET', model: 'Silverado 1500' }).model?.id).toBe('silverado');
  });
  it('does not confuse similar names, and returns null for unknown vehicles', () => {
    expect(matchVehicle({ make: 'TOYOTA', model: 'Corolla Cross' }).model).toBeNull();
    expect(matchVehicle({ make: 'TOYOTA', model: 'Corolla' }).model?.id).toBe('corolla');
    expect(matchVehicle({ make: 'BMW', model: '330i' }).model).toBeNull();
  });
});
