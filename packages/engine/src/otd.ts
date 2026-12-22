import type { Cents } from './finance';

export type TradeInTreatment = 'full' | 'none' | { capCents: Cents };

/** Per-state vehicle tax / fee rules. Pure data; see @otd/data for the table. */
export interface StateRule {
  code: string;
  name: string;
  /** State-level rate as a decimal (0.0625). */
  stateRate: number;
  /** Typical average local add-on (decimal). User can override. */
  avgLocalRate: number;
  tradeIn: TradeInTreatment;
  /** true when a manufacturer rebate lowers the taxable amount. */
  rebateReducesTax: boolean;
  docFeeTaxable: boolean;
  /** Statutory doc fee cap, if any. */
  docFeeCapCents?: Cents;
  /** Maximum total vehicle tax (e.g. SC infrastructure fee). */
  taxCapCents?: Cents;
  /** Typical title + registration, used as a default (user can override). */
  titleRegCents: Cents;
  notes?: string;
  /** false = researched-from-memory draft; needs source verification. */
  verified: boolean;
}

export interface AddOn {
  label: string;
  cents: Cents;
  taxable: boolean;
}

export interface OtdInput {
  rule: StateRule;
  priceCents: Cents;
  dealerDiscountCents?: Cents;
  rebateCents?: Cents;
  docFeeCents?: Cents;
  /** Overrides rule.titleRegCents when set. */
  titleRegCents?: Cents;
  otherFeesCents?: Cents;
  addOns?: AddOn[];
  tradeInValueCents?: Cents;
  tradeInPayoffCents?: Cents;
  downPaymentCents?: Cents;
  /** Total local rate override (decimal). Defaults to rule.avgLocalRate. */
  localRate?: number;
  /** Total state rate override (decimal). Defaults to rule.stateRate. */
  stateRate?: number;
  /** Per-scenario overrides of state rule treatments. */
  tradeInOverride?: TradeInTreatment;
  rebateReducesTaxOverride?: boolean;
}

export interface OtdLine {
  key: 'price' | 'discount' | 'rebate' | 'tax' | 'doc' | 'titleReg' | 'other' | 'addons';
  label: string;
  cents: Cents;
}

export interface OtdResult {
  lines: OtdLine[];
  taxableBase: Cents;
  taxRate: number;
  salesTax: Cents;
  /** Everything owed for the vehicle: price - discounts + fees + tax. */
  otd: Cents;
  tradeInValue: Cents;
  tradeInPayoff: Cents;
  /** value - payoff; negative = negative equity rolled into the loan. */
  tradeEquity: Cents;
  /** otd - trade value + payoff. */
  balanceDue: Cents;
  downPayment: Cents;
  /** Amount to finance after down payment (never below 0). */
  financed: Cents;
  warnings: string[];
}

const nz = (n: number | undefined): number => n ?? 0;

export function tradeCredit(treatment: TradeInTreatment, tradeInValue: Cents): Cents {
  if (treatment === 'full') return tradeInValue;
  if (treatment === 'none') return 0;
  return Math.min(tradeInValue, treatment.capCents);
}

export function computeOtd(input: OtdInput): OtdResult {
  const { rule } = input;
  const warnings: string[] = [];
  const price = input.priceCents;
  const discount = nz(input.dealerDiscountCents);
  const rebate = nz(input.rebateCents);
  const doc = nz(input.docFeeCents);
  const titleReg = input.titleRegCents ?? rule.titleRegCents;
  const other = nz(input.otherFeesCents);
  const addOns = input.addOns ?? [];
  const tradeValue = nz(input.tradeInValueCents);
  const payoff = nz(input.tradeInPayoffCents);
  const down = nz(input.downPaymentCents);

  if (rule.docFeeCapCents != null && doc > rule.docFeeCapCents) {
    warnings.push(`Doc fee exceeds the ${rule.name} cap of $${(rule.docFeeCapCents / 100).toFixed(0)}.`);
  }

  const addOnTotal = addOns.reduce((s, a) => s + a.cents, 0);
  const taxableAddOns = addOns.reduce((s, a) => s + (a.taxable ? a.cents : 0), 0);

  const credit = tradeCredit(input.tradeInOverride ?? rule.tradeIn, tradeValue);
  const rebateReduces = input.rebateReducesTaxOverride ?? rule.rebateReducesTax;
  const base = Math.max(
    0,
    price - discount - (rebateReduces ? rebate : 0) - credit + (rule.docFeeTaxable ? doc : 0) + taxableAddOns,
  );
  const taxRate = (input.stateRate ?? rule.stateRate) + (input.localRate ?? rule.avgLocalRate);
  const rawTax = Math.round(base * taxRate);
  const salesTax = rule.taxCapCents != null ? Math.min(rawTax, rule.taxCapCents) : rawTax;

  const lines: OtdLine[] = [
    { key: 'price', label: 'Vehicle price', cents: price },
    ...(discount ? [{ key: 'discount' as const, label: 'Dealer discount', cents: -discount }] : []),
    ...(rebate ? [{ key: 'rebate' as const, label: 'Rebates', cents: -rebate }] : []),
    { key: 'tax', label: 'Sales tax', cents: salesTax },
    ...(doc ? [{ key: 'doc' as const, label: 'Dealer doc fee', cents: doc }] : []),
    { key: 'titleReg', label: 'Title & registration', cents: titleReg },
    ...(other ? [{ key: 'other' as const, label: 'Other fees', cents: other }] : []),
    ...(addOnTotal ? [{ key: 'addons' as const, label: 'Add-ons', cents: addOnTotal }] : []),
  ];

  const otd = price - discount - rebate + salesTax + doc + titleReg + other + addOnTotal;
  const balanceDue = otd - tradeValue + payoff;
  const financed = Math.max(0, balanceDue - down);
  if (balanceDue - down < 0) warnings.push('Down payment exceeds the balance due; nothing to finance.');
  if (payoff > tradeValue) warnings.push('Negative equity on your trade-in is rolled into the loan.');

  return {
    lines,
    taxableBase: base,
    taxRate,
    salesTax,
    otd,
    tradeInValue: tradeValue,
    tradeInPayoff: payoff,
    tradeEquity: tradeValue - payoff,
    balanceDue,
    downPayment: down,
    financed,
    warnings,
  };
}
