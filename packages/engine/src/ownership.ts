import { estimateValue, type CurvePoints } from './depreciation';
import type { Cents } from './finance';
import type { ScenarioResult } from './scenario';

export interface HoldInput {
  scenario: ScenarioResult;
  /** New-car reference price that depreciation is measured against. */
  newBaseCents: Cents;
  /** Age when bought (0 for new). */
  startAgeYears: number;
  /** Odometer when bought. */
  startMiles: number;
  dep5: number;
  curvePoints?: CurvePoints;
  holdYears: number;
  milesPerYear?: number;
  /** Fraction knocked off the sale price (e.g. 0.1 for a dealer trade-in vs private sale). */
  resaleHaircut?: number;
  /** Fuel + insurance + maintenance per year. */
  runningPerYearCents?: Cents;
  /**
   * Base resale on the price actually paid (net of discounts) scaled by the model's forward
   * depreciation, instead of on the model's estimated market value today. Use for a specific used
   * listing: its price is better evidence of that car's worth than an average-trim estimate.
   */
  anchorToPaid?: boolean;
}

export interface HoldResult {
  holdMonths: number;
  resale: Cents;
  balanceAtSale: Cents;
  /** Sale price minus loan payoff; negative if underwater. */
  saleProceedsNet: Cents;
  paymentsPaid: Cents;
  interestPaid: Cents;
  /** Cash in over the hold: down payment + loan payments. */
  vehicleOutlay: Cents;
  running: Cents;
  depreciation: Cents;
  taxesFees: Cents;
  /** depreciation + taxes/fees + interest + running. */
  ownershipCost: Cents;
  perMonth: Cents;
  /** Cash view: everything paid in minus net sale proceeds. Equals ownershipCost minus trade-in equity. */
  cashNetCost: Cents;
  resalePctOfPrice: number;
  resalePctOfOutlay: number;
}

export function holdAnalysis(i: HoldInput): HoldResult {
  const { scenario } = i;
  const otd = scenario.otd;
  const holdMonths = Math.round(i.holdYears * 12);
  const mpy = i.milesPerYear ?? 12000;

  const rows = scenario.loan.schedule;
  const within = rows.filter((r) => r.month <= holdMonths);
  const paymentsPaid = within.reduce((s, r) => s + r.payment, 0);
  const interestPaid = within.reduce((s, r) => s + r.interest, 0);
  const balanceAtSale = rows.length <= holdMonths ? 0 : rows[holdMonths - 1]!.balance;

  const sale = estimateValue({
    newPriceCents: i.newBaseCents,
    ageYears: i.startAgeYears + i.holdYears,
    miles: i.startMiles + mpy * i.holdYears,
    dep5: i.dep5,
    curvePoints: i.curvePoints,
    expectedMilesPerYear: mpy,
  });
  const vehicleNet = otd.lines.filter((l) => l.key === 'price' || l.key === 'discount' || l.key === 'rebate').reduce((s, l) => s + l.cents, 0);
  let baseResale = sale.value;
  if (i.anchorToPaid) {
    const now = estimateValue({ newPriceCents: i.newBaseCents, ageYears: i.startAgeYears, miles: i.startMiles, dep5: i.dep5, curvePoints: i.curvePoints, expectedMilesPerYear: mpy });
    if (now.value > 0) baseResale = (vehicleNet * sale.value) / now.value;
  }
  const resale = Math.round(baseResale * (1 - (i.resaleHaircut ?? 0)));

  const depreciation = vehicleNet - resale;
  const taxesFees = otd.otd - vehicleNet;
  const running = Math.round((i.runningPerYearCents ?? 0) * i.holdYears);
  const ownershipCost = depreciation + taxesFees + interestPaid + running;
  const vehicleOutlay = otd.downPayment + paymentsPaid;
  const saleProceedsNet = resale - balanceAtSale;

  return {
    holdMonths, resale, balanceAtSale, saleProceedsNet, paymentsPaid, interestPaid, vehicleOutlay, running,
    depreciation, taxesFees, ownershipCost,
    perMonth: Math.round(ownershipCost / holdMonths),
    cashNetCost: vehicleOutlay + running - saleProceedsNet,
    resalePctOfPrice: vehicleNet ? resale / vehicleNet : 0,
    resalePctOfOutlay: vehicleOutlay ? resale / vehicleOutlay : 0,
  };
}
