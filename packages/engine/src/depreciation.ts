import type { Cents } from './finance';

/**
 * Residual value (share of new price) by vehicle age in years, 0..10.
 * Years 1-5 follow Kelley Blue Book's published residual table (84/72/61/52/45%);
 * years 6-10 are an extrapolation of the same decaying slope. Used only for the
 * SHAPE of the curve: each model is rescaled so its 5-year loss matches its own data.
 */
const BASELINE_RESIDUAL = [1, 0.84, 0.72, 0.61, 0.52, 0.45, 0.4, 0.36, 0.32, 0.29, 0.26];
const BASELINE_5YR_LOSS = 1 - BASELINE_RESIDUAL[5]!;

/** Fraction of the 5-year depreciation reached at `age` years (1.0 at age 5, >1 beyond). */
export function depreciationShape(ageYears: number): number {
  const a = Math.min(10, Math.max(0, ageYears));
  const lo = Math.floor(a);
  const hi = Math.min(10, lo + 1);
  const resid = BASELINE_RESIDUAL[lo]! + (BASELINE_RESIDUAL[hi]! - BASELINE_RESIDUAL[lo]!) * (a - lo);
  return (1 - resid) / BASELINE_5YR_LOSS;
}

/** A model's own depreciation at 3, 5, 7 and 10 years (decimals), e.g. from iSeeCars' per-model pages. */
export interface CurvePoints { y3: number; y5: number; y7: number; y10: number }

/**
 * How much weight a model's own curve gets versus the generic curve. Per-model points are noisy
 * (small samples, redesign years, price changes), so they are damped toward the generic shape.
 * This is a judgement call, not a fitted value.
 */
export const MODEL_CURVE_WEIGHT = 0.5;

/** Model-specific shape: fraction of the 5-year loss reached at `age`, from the model's own points. */
export function modelShape(p: CurvePoints, ageYears: number): number {
  const raw = [[0, 0], [3, p.y3], [5, p.y5], [7, p.y7], [10, p.y10]] as const;
  let hi = 0;
  const knots = raw.map(([a, d]) => [a, (hi = Math.max(hi, d))] as const); // losses never shrink
  const a = Math.min(10, Math.max(0, ageYears));
  for (let k = 1; k < knots.length; k++) {
    const [a0, d0] = knots[k - 1]!;
    const [a1, d1] = knots[k]!;
    if (a <= a1) return (d0 + ((d1 - d0) * (a - a0)) / (a1 - a0)) / p.y5;
  }
  return p.y10 / p.y5;
}

/** Generic curve blended with the model's own curve when available. Equals 1 at age 5 either way. */
export function blendedShape(ageYears: number, p?: CurvePoints): number {
  const generic = depreciationShape(ageYears);
  if (!p || !(p.y5 > 0)) return generic;
  return MODEL_CURVE_WEIGHT * modelShape(p, ageYears) + (1 - MODEL_CURVE_WEIGHT) * generic;
}

export interface ValueInput {
  newPriceCents: Cents;
  ageYears: number;
  /** Odometer reading. Defaults to the expected miles for the age. */
  miles?: number;
  /** The model's 5-year depreciation as a decimal (0.30 = loses 30% in 5 years). */
  dep5: number;
  expectedMilesPerYear?: number;
  /** The model's own 3/5/7/10-year depreciation, if known. */
  curvePoints?: CurvePoints;
  /**
   * Value change per 1,000 miles vs expected, as a share of new price. Default 0.2%,
   * roughly $0.08/mile on a ~$40k vehicle (derived from AAA's per-mile ownership figures).
   */
  mileageRatePerK?: number;
}

export interface ValueEstimate {
  value: Cents;
  /** Total depreciation vs new price, 0..1, including the mileage effect. */
  depreciation: number;
  expectedMiles: number;
  miles: number;
  /** Positive = low miles add value; negative = high miles subtract. */
  mileageAdjustment: Cents;
  ageValue: Cents;
}

export function estimateValue(i: ValueInput): ValueEstimate {
  const mpy = i.expectedMilesPerYear ?? 12000;
  const rate = i.mileageRatePerK ?? 0.002;
  const expectedMiles = Math.round(mpy * i.ageYears);
  const miles = i.miles ?? expectedMiles;
  const loss = Math.min(0.9, Math.max(0, i.dep5 * blendedShape(i.ageYears, i.curvePoints)));
  const ageValue = Math.round(i.newPriceCents * (1 - loss));
  const cap = 0.15 * i.newPriceCents;
  const adj = Math.round(Math.max(-cap, Math.min(cap, i.newPriceCents * rate * ((expectedMiles - miles) / 1000))));
  const value = Math.max(Math.round(i.newPriceCents * 0.05), ageValue + adj);
  return { value, depreciation: 1 - value / i.newPriceCents, expectedMiles, miles, mileageAdjustment: adj, ageValue };
}

/** Value curve by age, for charting. Mileage deviation is held constant in dollars. */
export function valueCurve(i: Omit<ValueInput, 'ageYears'>, ageForOffset: number, maxAge = 10, step = 0.5) {
  const base = estimateValue({ ...i, ageYears: ageForOffset });
  const offset = base.mileageAdjustment;
  const pts: { age: number; value: Cents }[] = [];
  for (let a = 0; a <= maxAge + 1e-9; a += step) {
    const v = estimateValue({ ...i, ageYears: a, miles: undefined });
    pts.push({ age: a, value: Math.max(Math.round(i.newPriceCents * 0.05), v.ageValue + (a === 0 ? 0 : offset)) });
  }
  return pts;
}

/** Dollars of value lost over the next `holdYears` of ownership, from the given starting age. */
export function ownershipLoss(i: ValueInput, holdYears = 5): { start: Cents; end: Cents; loss: Cents; lossPct: number } {
  const mpy = i.expectedMilesPerYear ?? 12000;
  const start = estimateValue(i);
  const end = estimateValue({ ...i, ageYears: i.ageYears + holdYears, miles: start.miles + mpy * holdYears });
  return { start: start.value, end: end.value, loss: start.value - end.value, lossPct: (start.value - end.value) / start.value };
}

export type PriceVerdict = 'great' | 'fair' | 'high';
/** Compare an asking price to the estimated value. +/-5% is "fair". */
export function priceVerdict(asking: Cents, estimated: Cents): { verdict: PriceVerdict; diff: Cents } {
  const diff = asking - estimated;
  const r = estimated ? diff / estimated : 0;
  return { verdict: r < -0.05 ? 'great' : r > 0.05 ? 'high' : 'fair', diff };
}
