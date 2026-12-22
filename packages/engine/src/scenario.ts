import { amortize, type Amortization, type Cents } from './finance';
import { computeOtd, type OtdInput, type OtdResult } from './otd';

export interface ScenarioInput {
  otd: OtdInput;
  apr: number;
  termMonths: number;
  extraMonthly?: Cents;
}

export interface ScenarioResult {
  otd: OtdResult;
  loan: Amortization;
  /** Interest paid: how much financing adds on top of the OTD price. */
  financingCost: Cents;
  /** Down payment + every loan payment. */
  totalOutlay: Cents;
  /** Total outlay if the same balance were paid in cash up front (= balance due). */
  cashEquivalent: Cents;
}

export function computeScenario(input: ScenarioInput): ScenarioResult {
  const otd = computeOtd(input.otd);
  const loan = amortize(otd.financed, input.apr, input.termMonths, { extraMonthly: input.extraMonthly });
  return {
    otd,
    loan,
    financingCost: loan.totalInterest,
    totalOutlay: otd.downPayment + loan.totalPaid,
    cashEquivalent: otd.balanceDue,
  };
}

export interface Comparison {
  a: ScenarioResult;
  b: ScenarioResult;
  /** b - a for key metrics; negative means b is cheaper. */
  delta: { otd: Cents; payment: Cents; interest: Cents; totalOutlay: Cents };
}

export function compareScenarios(a: ScenarioInput, b: ScenarioInput): Comparison {
  const ra = computeScenario(a);
  const rb = computeScenario(b);
  return {
    a: ra,
    b: rb,
    delta: {
      otd: rb.otd.otd - ra.otd.otd,
      payment: rb.loan.payment - ra.loan.payment,
      interest: rb.financingCost - ra.financingCost,
      totalOutlay: rb.totalOutlay - ra.totalOutlay,
    },
  };
}
