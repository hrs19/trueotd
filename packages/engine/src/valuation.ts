import { estimateValue, type CurvePoints } from './depreciation';
import type { Cents } from './finance';

/** What a valuation source needs to know about the car. */
export interface ValuationRequest {
  /** New price of this exact trim (the reference depreciation is measured against). */
  newPriceCents: Cents;
  ageYears: number;
  /** Odometer; defaults to typical mileage for the age. */
  miles?: number;
  /** 5-year depreciation: mean with a low/high band from the data sources. */
  dep: { low: number; mid: number; high: number };
  curvePoints?: CurvePoints;
}

export interface ValuationSource {
  id: string;
  label: string;
  kind: 'model' | 'market';
  low: Cents;
  mid: Cents;
  high: Cents;
  note?: string;
}

/**
 * A pluggable value source. Today only the built-in depreciation model exists. A market-data
 * provider (listing comps from MarketCheck, VinAudit etc.) would implement this same signature,
 * calling a server-side proxy that holds its API key, and its result would appear next to the model's.
 */
export type ValueProvider = (req: ValuationRequest) => ValuationSource[] | Promise<ValuationSource[]>;

export const depreciationProvider: ValueProvider = (req) => {
  const at = (dep5: number) => estimateValue({ newPriceCents: req.newPriceCents, ageYears: req.ageYears, miles: req.miles, dep5, curvePoints: req.curvePoints }).value;
  return [{ id: 'trueotd-model', label: 'TrueOTD depreciation model', kind: 'model', low: at(req.dep.high), mid: at(req.dep.mid), high: at(req.dep.low), note: 'Average of iSeeCars and CarEdge depreciation, adjusted for mileage.' }];
};

/** Estimated value across a range of odometer readings, for the same car. */
export function valueVsMiles(req: ValuationRequest, maxMiles: number, points = 24) {
  const out: { miles: number; low: Cents; mid: Cents; high: Cents }[] = [];
  for (let i = 0; i <= points; i++) {
    const miles = Math.round((maxMiles * i) / points);
    const at = (dep5: number) => estimateValue({ newPriceCents: req.newPriceCents, ageYears: req.ageYears, miles, dep5, curvePoints: req.curvePoints }).value;
    out.push({ miles, low: at(req.dep.high), mid: at(req.dep.mid), high: at(req.dep.low) });
  }
  return out;
}
