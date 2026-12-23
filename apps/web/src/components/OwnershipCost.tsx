import { computeScenario, estimateValue, holdAnalysis, toCents, type HoldResult, type ScenarioResult } from '@otd/engine';
import { curveOf, depRange, modelById, variantOf } from '@otd/data';
import { motion } from 'motion/react';
import { money0, pct } from '../lib/format';
import { usedScenario as usedScenarioInput, usedApr, type Form, type Own } from '../lib/model';
import { AnimatedNumber } from './AnimatedNumber';
import { Chips, NumberField } from './Fields';
import { ageOf } from './UsedValue';

interface Props {
  form: Form;
  newScenario: ScenarioResult;
  usedScenario: ScenarioResult;
  onOwn: (patch: Partial<Own>) => void;
}

const PARTS = [
  { key: 'depreciation', label: 'Depreciation', color: 'var(--accent)' },
  { key: 'taxesFees', label: 'Taxes & fees', color: 'var(--muted)' },
  { key: 'interestPaid', label: 'Interest', color: 'var(--interest)' },
  { key: 'running', label: 'Fuel, insurance, upkeep', color: 'var(--principal)' },
] as const;

function Breakdown({ title, mid, lo, hi, years }: { title: string; mid: HoldResult; lo: number; hi: number; years: number }) {
  const total = Math.max(1, PARTS.reduce((s, p) => s + Math.max(0, mid[p.key]), 0));
  return (
    <div className="card" style={{ boxShadow: 'none' }}>
      <p className="eyebrow muted">{title}</p>
      <div className="big-sm" style={{ color: 'var(--fg)' }}><AnimatedNumber value={mid.ownershipCost} /></div>
      <p className="hint">to own for {years} years · about {money0(mid.perMonth)}/mo{hi - lo > 100 ? ` · range ${money0(lo)} to ${money0(hi)}` : ''}</p>
      <div style={{ display: 'flex', height: 14, borderRadius: 99, overflow: 'hidden', margin: '14px 0', background: 'var(--surface-2)' }}>
        {PARTS.map((p) => <motion.div key={p.key} initial={false} animate={{ width: `${(Math.max(0, mid[p.key]) / total) * 100}%` }} style={{ background: p.color }} title={p.label} />)}
      </div>
      <div className="lines num">
        {PARTS.map((p) => (mid[p.key] !== 0 || p.key !== 'running') && <div key={p.key}><span><i className="dot" style={{ background: p.color }} />{p.label}</span><span>{money0(mid[p.key])}</span></div>)}
        <div className="rule"><span>Cash in (down + payments)</span><span>{money0(mid.vehicleOutlay)}</span></div>
        <div><span>Sale price after {years} yrs</span><span>{money0(mid.resale)}</span></div>
        <div><span>Loan payoff at sale</span><span>{mid.balanceAtSale ? `−${money0(mid.balanceAtSale)}` : '$0'}</span></div>
        <div className="neg"><span>Cash back at sale</span><span>{money0(mid.saleProceedsNet)}</span></div>
      </div>
      <p className="hint">Sale price is {pct(mid.resalePctOfPrice, 0)} of the price paid and {pct(mid.resalePctOfOutlay, 0)} of cash in.</p>
    </div>
  );
}

export function OwnershipCost({ form, newScenario, usedScenario, onOwn }: Props) {
  const own = form.own;
  const model = modelById(form.used.modelId);
  const variant = variantOf(model, form.used.variantId);
  const range = depRange(model, variant.id);
  const year = form.used.year;
  const newBase = toCents(form.price);
  const mpy = own.milesPerYear;
  const age = year ? ageOf(year) : null;
  const usedStartMiles = age == null ? 0 : estimateValue({ newPriceCents: newBase, ageYears: age, miles: form.used.miles ?? undefined, dep5: range.mid }).miles;

  const runningYear = (maintC: number, ins: number) => (own.includeRunning ? Math.round(ins * 100 + (own.fuelCentsPerMile + maintC) * mpy) : 0);
  const run = (dep5: number, isUsed: boolean): HoldResult =>
    holdAnalysis({
      scenario: isUsed ? usedScenario : newScenario,
      newBaseCents: newBase,
      startAgeYears: isUsed ? age ?? 0 : 0,
      startMiles: isUsed ? usedStartMiles : 0,
      dep5,
      curvePoints: curveOf(model, variant.id),
      holdYears: own.holdYears,
      milesPerYear: mpy,
      resaleHaircut: own.haircutPct / 100,
      anchorToPaid: isUsed && own.resaleBasis === 'paid',
      runningPerYearCents: runningYear(isUsed ? own.maintUsedCentsPerMile : own.maintNewCentsPerMile, isUsed ? own.insuranceUsedYear : own.insuranceYear),
    });

  const ready = age != null;
  // Gap (new minus used ownership cost) with the used car's price, APR or upkeep changed. Positive = used is cheaper.
  const gapWith = (o: { price?: number; apr?: number; extraCents?: number }) => {
    const base = usedScenarioInput(form);
    const sc = computeScenario({ ...base, otd: { ...base.otd, priceCents: toCents(o.price ?? form.used.price) }, apr: o.apr ?? base.apr });
    const u = holdAnalysis({
      scenario: sc, newBaseCents: newBase, startAgeYears: age ?? 0, startMiles: usedStartMiles, dep5: range.mid, curvePoints: curveOf(model, variant.id),
      holdYears: own.holdYears, milesPerYear: mpy, resaleHaircut: own.haircutPct / 100, anchorToPaid: own.resaleBasis === 'paid',
      runningPerYearCents: runningYear(own.maintUsedCentsPerMile, own.insuranceUsedYear) + Math.round((o.extraCents ?? 0) * mpy),
    });
    return nMid.ownershipCost - u.ownershipCost;
  };
  const nMid = run(range.mid, false), nLo = run(range.low, false), nHi = run(range.high, false);
  const uMid = ready ? run(range.mid, true) : null, uLo = ready ? run(range.low, true) : null, uHi = ready ? run(range.high, true) : null;

  const solve = (f: (x: number) => number, lo: number, hi: number) => {
    // f decreases as x grows; returns x where f = 0, or null when the root is outside [lo, hi].
    if (f(lo) < 0 || f(hi) > 0) return null;
    for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };
  const singleSource = range.high - range.low < 0.005;
  const breakEven = ready ? {
    gap: gapWith({}),
    price: solve((p) => gapWith({ price: p }), 1000, form.price * 1.5),
    apr: solve((a) => gapWith({ apr: a }), 0, 0.4),
    upkeep: solve((c) => gapWith({ extraCents: c }), 0, 60),
  } : null;
  const usedApr0 = usedApr(form);

  let verdict: React.ReactNode = null;
  if (uMid && uLo && uHi) {
    const diff = nMid.ownershipCost - uMid.ownershipCost;
    const clear = uHi.ownershipCost < nLo.ownershipCost ? 'used' : nHi.ownershipCost < uLo.ownershipCost ? 'new' : null;
    const cheaper = diff >= 0 ? 'used' : 'new';
    verdict = (
      <p className="verdict" aria-live="polite">
        Over {own.holdYears} years, <b>{cheaper}</b> costs about <b>{money0(Math.abs(diff))}</b> less ({money0(Math.abs(diff) / (own.holdYears * 12))}/mo).{' '}
        {singleSource
          ? `This model has only one depreciation source, so there is no range to test it against. See the break-even points below for how much room the answer has.`
          : clear ? `That holds across the whole depreciation range from the data sources.` : `But that gap is inside the uncertainty of the depreciation data, so treat it as a close call.`}
      </p>
    );
  }

  return (
    <div style={{ marginTop: 28 }}>
      <div className="section-head">
        <h2 style={{ fontSize: 'clamp(1.5rem,3vw,2.1rem)' }}>What it really costs to own</h2>
        <p>Buy, drive, then sell. Depreciation, taxes and fees, interest and running costs, net of what you get back at sale. Edmunds' True Cost to Own has no free API (and its data is copyrighted), so this is our own estimate using the same cost categories.</p>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="fields">
          <Chips label="Keep it for" value={own.holdYears} onChange={(v) => onOwn({ holdYears: v })} options={[3, 5, 7].map((y) => ({ value: y, label: `${y} years` }))} />
          <Chips label="Used car resale is based on" value={own.resaleBasis} onChange={(v) => onOwn({ resaleBasis: v })} options={[{ value: 'paid', label: 'The price I pay' }, { value: 'estimate', label: 'Estimated market value' }]} />
          <NumberField label="Miles per year" value={own.milesPerYear} onChange={(v) => onOwn({ milesPerYear: v ?? 12000 })} />
          <NumberField label="Sale price haircut" suffix="%" value={own.haircutPct} onChange={(v) => onOwn({ haircutPct: Math.min(40, v ?? 0) })} hint="0% = private-sale value. Dealer trade-in offers usually come in lower; raise this to model that." />
        </div>
        <details className="adv" open={own.includeRunning}>
          <summary>Running costs (fuel, insurance, maintenance and repairs)</summary>
          <div className="fields">
            <div className="field full"><label><input type="checkbox" checked={own.includeRunning} onChange={(e) => onOwn({ includeRunning: e.target.checked })} /> Include running costs in the comparison</label></div>
            <NumberField label="Insurance per year, new" prefix="$" value={own.insuranceYear} onChange={(v) => onOwn({ insuranceYear: v ?? 0 })} hint="AAA 2025 average for full coverage: $1,694. Yours depends on the car and driver. Get a real quote for each car." />
            <NumberField label="Insurance per year, used" prefix="$" value={own.insuranceUsedYear} onChange={(v) => onOwn({ insuranceUsedYear: v ?? 0 })} hint="Starts about 11% below new, because collision and comprehensive premiums follow the car's value. This is my assumption, not a published figure." />
            <NumberField label="Fuel (cents per mile)" suffix="¢" value={own.fuelCentsPerMile} onChange={(v) => onOwn({ fuelCentsPerMile: v ?? 0 })} hint="AAA 2025 average: 13.0¢. Hybrids and EVs are usually lower." />
            <NumberField label="Maintenance & repairs, new (¢/mile)" suffix="¢" value={own.maintNewCentsPerMile} onChange={(v) => onOwn({ maintNewCentsPerMile: v ?? 0 })} hint="AAA 2025 weighted average: 11.04¢ (includes tires)." />
            <NumberField label="Maintenance & repairs, used (¢/mile)" suffix="¢" value={own.maintUsedCentsPerMile} onChange={(v) => onOwn({ maintUsedCentsPerMile: v ?? 0 })} hint="Starts at 13¢ vs. 11.04¢ for new: older cars need more repairs and are often out of warranty. This is my assumption; check the warranty left on the car you're considering." />
          </div>
        </details>
      </div>

      {!ready && <p className="banner">Set a model year in the used-car estimator above to compare the cost of owning new vs. used.</p>}
      {ready && uMid && uLo && uHi && (
        <>
          <div className="cmp">
            <Breakdown title="Buy new" mid={nMid} lo={nLo.ownershipCost} hi={nHi.ownershipCost} years={own.holdYears} />
            <Breakdown title={`Buy used ${year}`} mid={uMid} lo={uLo.ownershipCost} hi={uHi.ownershipCost} years={own.holdYears} />
          </div>
          {verdict}
          {breakEven && (
            <div className="card" style={{ marginTop: 16 }}>
              <p className="eyebrow muted">Is the used discount worth it?</p>
              <p className="hint">How far each assumption can move before {breakEven.gap >= 0 ? 'new becomes the cheaper choice' : 'used becomes the cheaper choice'}, holding the others fixed ({own.holdYears}-year hold).</p>
              <div className="lines num">
                {breakEven.gap >= 0 ? (
                  <>
                    <div><span>Used price could rise to</span><span>{breakEven.price == null ? 'beyond the range tested' : `${money0(breakEven.price * 100)} (+${money0((breakEven.price - form.used.price) * 100)})`}</span></div>
                    <div><span>Used APR could rise to</span><span>{breakEven.apr == null ? 'beyond 40%' : `${pct(breakEven.apr, 2)} (now ${pct(usedApr0, 2)})`}</span></div>
                    <div><span>Extra upkeep on the used car</span><span>{breakEven.upkeep == null ? 'beyond 60¢/mile' : `${breakEven.upkeep.toFixed(1)}¢/mile (about ${money0(breakEven.upkeep * mpy)}/yr)`}</span></div>
                  </>
                ) : (
                  <div><span>Used would need to cost less than</span><span>{breakEven.price == null ? 'a price below $1,000' : money0(breakEven.price * 100)}</span></div>
                )}
              </div>
              <p className="hint">{singleSource ? 'Depreciation has one source for this model, so it is the least certain input here.' : 'Depreciation uncertainty is shown in the range above.'}</p>
            </div>
          )}
          <p className="hint" style={{ marginTop: 10 }}>
            Estimates assume the same model, {mpy.toLocaleString()} miles a year, and depreciation from the average of iSeeCars and CarEdge ({pct(range.mid, 1)} over 5 years). Running-cost defaults are national averages (AAA, 2025): <a href="https://newsroom.aaa.com/2025/09/aaa-new-vehicle-costs-drop-to-11577/" target="_blank" rel="noreferrer noopener">source</a>. Cash back at sale can be negative if you owe more than the car is worth. Used resale is scaled from the price you pay (a specific listing is better evidence than an average-trim estimate); switch to market value above to compare.
          </p>
        </>
      )}
    </div>
  );
}
