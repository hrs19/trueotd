/** All money is integer cents. APR is a decimal (0.065 = 6.5%). */
export type Cents = number;

export const toCents = (dollars: number): Cents => Math.round(dollars * 100);
export const toDollars = (cents: Cents): number => cents / 100;

/** Exact (unrounded) level payment in cents. */
export function exactPayment(principal: Cents, apr: number, months: number): number {
  if (months <= 0) throw new RangeError('months must be > 0');
  if (principal <= 0) return 0;
  const r = apr / 12;
  if (r < 1e-12) return principal / months;
  // expm1/log1p keep this stable for tiny rates where 1-(1+r)^-n cancels to 0.
  return (principal * r) / -Math.expm1(-months * Math.log1p(r));
}

/** Monthly payment rounded to the cent, as a lender would quote it. */
export function monthlyPayment(principal: Cents, apr: number, months: number): Cents {
  return Math.round(exactPayment(principal, apr, months));
}

export interface AmortRow {
  month: number;
  payment: Cents;
  interest: Cents;
  principal: Cents;
  balance: Cents;
}

export interface Amortization {
  payment: Cents;
  schedule: AmortRow[];
  months: number;
  totalInterest: Cents;
  totalPaid: Cents;
}

/**
 * Build a month-by-month schedule. The final payment is adjusted to clear the
 * balance exactly (as real lenders do). `extraMonthly` is applied to principal.
 */
export function amortize(
  principal: Cents,
  apr: number,
  months: number,
  opts: { extraMonthly?: Cents } = {},
): Amortization {
  const extra = opts.extraMonthly ?? 0;
  const payment = monthlyPayment(principal, apr, months);
  const r = apr / 12;
  const schedule: AmortRow[] = [];
  let balance = principal;
  let totalInterest = 0;
  let totalPaid = 0;
  for (let m = 1; m <= months && balance > 0; m++) {
    const interest = Math.round(balance * r);
    let pay = payment + extra;
    if (m === months || pay >= balance + interest) pay = balance + interest;
    const princ = pay - interest;
    balance -= princ;
    totalInterest += interest;
    totalPaid += pay;
    schedule.push({ month: m, payment: pay, interest, principal: princ, balance });
  }
  return { payment, schedule, months: schedule.length, totalInterest, totalPaid };
}

export type SolveAprResult =
  | { ok: true; apr: number }
  | { ok: false; reason: 'payment-too-low' | 'payment-too-high' | 'invalid-input' };

/**
 * Reverse solver: the APR implied by financed amount, monthly payment and term.
 * Payment is monotonic in APR, so bisection is robust (no divergence).
 */
export function solveApr(principal: Cents, payment: Cents, months: number): SolveAprResult {
  if (!(principal > 0) || !(payment > 0) || !(months > 0)) return { ok: false, reason: 'invalid-input' };
  // Payments are rounded to the cent, so allow half a cent per month of slack at 0%.
  if (payment * months < principal - months * 0.5) return { ok: false, reason: 'payment-too-low' };
  if (Math.abs(payment - principal / months) <= 0.5) return { ok: true, apr: 0 };
  const MAX_APR = 1;
  if (exactPayment(principal, MAX_APR, months) < payment) return { ok: false, reason: 'payment-too-high' };
  let lo = 0;
  let hi = MAX_APR;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (exactPayment(principal, mid, months) < payment) lo = mid;
    else hi = mid;
  }
  return { ok: true, apr: (lo + hi) / 2 };
}
