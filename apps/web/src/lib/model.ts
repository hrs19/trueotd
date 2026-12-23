import { type AddOn, type OtdInput, type ScenarioInput, toCents } from '@otd/engine';
import { type CreditTier, stateByCode, tierById } from '@otd/data';

export interface AddOnForm { id: string; label: string; amount: number; taxable: boolean }

/** Settings for the multi-year cost-to-own comparison. Running-cost defaults are AAA's 2025 averages. */
export interface Own {
  holdYears: number;
  milesPerYear: number;
  /** Percent knocked off sale price (e.g. 10 for a dealer trade-in instead of a private sale). */
  haircutPct: number;
  /** Used-car resale basis: 'paid' scales the price you pay; 'estimate' uses the model's market-value estimate. */
  resaleBasis: 'paid' | 'estimate';
  includeRunning: boolean;
  insuranceYear: number;
  insuranceUsedYear: number;
  fuelCentsPerMile: number;
  maintNewCentsPerMile: number;
  maintUsedCentsPerMile: number;
}

export const DEFAULT_OWN: Own = { holdYears: 5, milesPerYear: 12000, haircutPct: 0, resaleBasis: 'paid', includeRunning: true, insuranceYear: 1694, insuranceUsedYear: 1500, fuelCentsPerMile: 13, maintNewCentsPerMile: 11.04, maintUsedCentsPerMile: 13 };

export interface Form {
  zip: string;
  state: string;
  price: number;
  discount: number;
  rebate: number;
  doc: number;
  other: number;
  titleReg: number | null;
  /** Local tax rate override in percent. */
  localPct: number | null;
  addOns: AddOnForm[];
  tradeValue: number;
  tradePayoff: number;
  down: number;
  tier: CreditTier;
  /** APR override in percent for the primary (new) scenario. */
  apr: number | null;
  term: number;
  tradeInRule: 'rule' | 'full' | 'none';
  rebateRule: 'rule' | 'reduces' | 'taxed';
  compare: boolean;
  used: { price: number; apr: number | null; term: number; modelId: string; variantId: string | null; year: number | null; miles: number | null };
  quotedPayment: number | null;
  own: Own;
}

export const DEFAULT_FORM: Form = {
  zip: '',
  state: 'TX',
  price: 38000,
  discount: 0,
  rebate: 0,
  doc: 150,
  other: 0,
  titleReg: null,
  localPct: null,
  addOns: [],
  tradeValue: 0,
  tradePayoff: 0,
  down: 4000,
  tier: 'prime',
  apr: null,
  term: 60,
  tradeInRule: 'rule',
  rebateRule: 'rule',
  compare: false,
  used: { price: 26000, apr: null, term: 60, modelId: 'average', variantId: null, year: null, miles: null },
  quotedPayment: null,
  own: DEFAULT_OWN,
};

export const newApr = (f: Form) => (f.apr ?? tierById(f.tier).newApr * 100) / 100;
export const usedApr = (f: Form) => (f.used.apr ?? tierById(f.tier).usedApr * 100) / 100;

function otdInput(f: Form, price: number): OtdInput {
  const rule = stateByCode(f.state) ?? stateByCode('TX')!;
  const addOns: AddOn[] = f.addOns.map((a) => ({ label: a.label, cents: toCents(a.amount), taxable: a.taxable }));
  return {
    rule,
    priceCents: toCents(price),
    dealerDiscountCents: toCents(f.discount),
    rebateCents: toCents(f.rebate),
    docFeeCents: toCents(f.doc),
    titleRegCents: f.titleReg == null ? undefined : toCents(f.titleReg),
    otherFeesCents: toCents(f.other),
    addOns,
    tradeInValueCents: toCents(f.tradeValue),
    tradeInPayoffCents: toCents(f.tradePayoff),
    downPaymentCents: toCents(f.down),
    localRate: f.localPct == null ? undefined : f.localPct / 100,
    tradeInOverride: f.tradeInRule === 'rule' ? undefined : f.tradeInRule,
    rebateReducesTaxOverride: f.rebateRule === 'rule' ? undefined : f.rebateRule === 'reduces',
  };
}

export const primaryScenario = (f: Form): ScenarioInput => ({ otd: otdInput(f, f.price), apr: newApr(f), termMonths: f.term });
export const usedScenario = (f: Form): ScenarioInput => ({ otd: otdInput(f, f.used.price), apr: usedApr(f), termMonths: f.used.term });

/** Shareable state lives in the URL hash so it works on any static host. */
export function encodeForm(f: Form): string {
  return btoa(unescape(encodeURIComponent(JSON.stringify(f)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decodeForm(s: string): Form | null {
  try {
    const json = decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
    const parsed = JSON.parse(json) as Partial<Form>;
    return { ...DEFAULT_FORM, ...parsed, used: { ...DEFAULT_FORM.used, ...parsed.used }, own: { ...DEFAULT_OWN, ...parsed.own } };
  } catch {
    return null;
  }
}
