import { estimateValue, ownershipLoss, priceVerdict, toCents, valueCurve } from '@otd/engine';
import { AVERAGE_VEHICLE, DEP_STUDY_NOTE, SOURCE_LABEL, VEHICLES, modelById } from '@otd/data';
import { motion } from 'motion/react';
import { useMemo } from 'react';
import { money0, pct } from '../lib/format';
import { Measured } from '../lib/useWidth';
import { AnimatedNumber } from './AnimatedNumber';
import { NumberField, SelectField } from './Fields';

interface Props {
  newPrice: number;
  asking: number;
  modelId: string;
  year: number | null;
  miles: number | null;
  onChange: (patch: { modelId?: string; year?: number | null; miles?: number | null; price?: number }) => void;
}

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: CURRENT_YEAR - 2023 + 1 }, (_, i) => CURRENT_YEAR - i);
const ageOf = (year: number) => Math.max(0.25, CURRENT_YEAR - year + 0.5);

function VehicleStack({ modelId, onPick }: { modelId: string; onPick: (id: string) => void }) {
  const list = [AVERAGE_VEHICLE, ...VEHICLES];
  return (
    <div className="stack" role="radiogroup" aria-label="Vehicle model">
      {list.map((v) => (
        <button key={v.id} type="button" role="radio" aria-checked={v.id === modelId} className="vcard" onClick={() => onPick(v.id)}>
          <span className="vname">{v.name}</span>
          <span className="vbar"><motion.i initial={false} animate={{ width: `${(v.dep5 / 0.65) * 100}%` }} /></span>
          <span className="vmeta num">{pct(v.dep5, 1)} in 5 yrs{v.source === 'segment' ? ' · est.' : ''}</span>
        </button>
      ))}
    </div>
  );
}

type DepProps = { newPrice: number; dep5: number; avgDep5: number; age: number; fair: number; asking: number; miles: number };
function DepChart(props: DepProps) {
  return <Measured>{(w) => <DepInner {...props} W={w} />}</Measured>;
}

function DepInner({ newPrice, dep5, avgDep5, age, fair, asking, miles, W }: DepProps & { W: number }) {
  const H = W < 560 ? 230 : 280, padT = 16, padB = 32, padL = 0;
  const input = { newPriceCents: newPrice, dep5 };
  const curve = valueCurve({ ...input, miles }, age);
  const avg = valueCurve({ newPriceCents: newPrice, dep5: avgDep5 }, age);
  const x = (a: number) => padL + (a / 10) * (W - padL);
  const y = (v: number) => padT + (1 - v / newPrice) * (H - padT - padB);
  const path = (pts: { age: number; value: number }[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.age).toFixed(1)},${y(p.value).toFixed(1)}`).join('');
  const ax = x(age);
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Estimated value by vehicle age">
      {[0, 0.25, 0.5, 0.75, 1].map((t) => <g key={t}><line className="grid-line" x1="0" x2={W} y1={y(t * newPrice)} y2={y(t * newPrice)} /><text x="2" y={y(t * newPrice) - 4}>{money0(t * newPrice)}</text></g>)}
      <path d={path(avg)} fill="none" stroke="var(--muted)" strokeWidth="1.5" strokeDasharray="5 5" />
      <motion.path key={dep5} d={path(curve)} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
      <line x1={ax} x2={ax} y1={padT} y2={H - padB} stroke="var(--fg)" strokeOpacity="0.25" strokeDasharray="3 4" />
      <circle cx={ax} cy={y(fair)} r="7" fill="var(--accent)" stroke="var(--bg)" strokeWidth="3" />
      <circle cx={ax} cy={y(asking)} r="6" fill="var(--fg)" stroke="var(--bg)" strokeWidth="3" />
      {(W < 560 ? [0, 5, 10] : [0, 2, 4, 6, 8, 10]).map((a) => <text key={a} x={x(a)} y={H - 10} textAnchor={a === 0 ? 'start' : a === 10 ? 'end' : 'middle'}>{a === 0 ? 'New' : `${a} yr`}</text>)}
    </svg>
  );
}

export function UsedValue({ newPrice, asking, modelId, year, miles, onChange }: Props) {
  const model = modelById(modelId);
  const newC = toCents(newPrice);
  const age = year ? ageOf(year) : null;
  const est = useMemo(() => (age == null ? null : estimateValue({ newPriceCents: newC, ageYears: age, miles: miles ?? undefined, dep5: model.dep5 })), [age, newC, miles, model.dep5]);
  const usedLoss = useMemo(() => (age == null || !est ? null : ownershipLoss({ newPriceCents: newC, ageYears: age, miles: est.miles, dep5: model.dep5 })), [age, newC, est, model.dep5]);
  const newLoss = useMemo(() => ownershipLoss({ newPriceCents: newC, ageYears: 0, miles: 0, dep5: model.dep5 }), [newC, model.dep5]);
  const v = est ? priceVerdict(toCents(asking), est.value) : null;
  const verdictText = v && (v.verdict === 'great' ? `${money0(-v.diff)} below` : v.verdict === 'high' ? `${money0(v.diff)} above` : 'close to');

  return (
    <details className="adv" open={year != null} style={{ marginTop: 20 }}>
      <summary>Estimate a fair used price from year and miles (optional)</summary>
      <p className="sub" style={{ marginTop: 10 }}>Pick the model, then its year and mileage. We scale the new-car price ({money0(toCents(newPrice))}) down by that model's typical depreciation, then adjust for miles.</p>
      <VehicleStack modelId={modelId} onPick={(id) => onChange({ modelId: id })} />
      <p className="hint" style={{ marginBottom: 16 }}>Top sellers by 2025 US sales. Depreciation = share of new price lost after 5 years. {DEP_STUDY_NOTE}</p>
      <div className="fields">
        <SelectField label="Model year" value={year ? String(year) : ''} onChange={(v) => onChange({ year: v ? Number(v) : null })} options={[{ value: '', label: 'Not set' }, ...YEARS.map((y) => ({ value: String(y), label: String(y) }))]} />
        <NumberField label="Odometer (miles)" value={miles} nullable onChange={(v) => onChange({ miles: v })} placeholder={age ? `typical ${Math.round(12000 * age).toLocaleString()}` : 'e.g. 24000'} hint="Blank assumes 12,000 miles a year." />
      </div>

      {est && usedLoss && v && age != null && (
        <div style={{ marginTop: 22 }}>
          <div className="stat-row">
            <div className="stat hot"><b><AnimatedNumber value={est.value} /></b><span>estimated fair value · {model.name} {year}</span></div>
            <div className="stat"><b>{pct(est.depreciation, 0)}</b><span>below the new price today</span></div>
            <div className="stat"><b>{est.mileageAdjustment >= 0 ? '+' : '−'}{money0(Math.abs(est.mileageAdjustment))}</b><span>mileage effect ({est.miles.toLocaleString()} vs {est.expectedMiles.toLocaleString()} typical)</span></div>
            <div className="stat"><b>{SOURCE_LABEL[model.source]}</b><span>{model.source === 'segment' ? 'no model-specific data; segment average used' : `${pct(model.dep5, 1)} lost in 5 years`}</span></div>
          </div>
          <p className="verdict" aria-live="polite">
            Your asking price of <b>{money0(toCents(asking))}</b> is {verdictText} the estimated value{v.verdict === 'great' ? ': a good sign' : v.verdict === 'high' ? ': worth negotiating' : ''}.
          </p>
          <p style={{ marginTop: 12 }}>
            <button type="button" className="btn" onClick={() => onChange({ price: Math.round(est.value / 100) })}>Use {money0(est.value)} as the used price</button>
          </p>
          <div className="card" style={{ marginTop: 20, boxShadow: 'none' }}>
            <h2 style={{ fontSize: '1.2rem' }}>Value over time</h2>
            <div className="legend">
              <span><i style={{ background: 'var(--accent)' }} />{model.name}</span>
              <span><i style={{ background: 'var(--muted)' }} />Average vehicle</span>
              <span><i style={{ background: 'var(--fg)' }} />Your asking price</span>
            </div>
            <DepChart newPrice={newC} dep5={model.dep5} avgDep5={AVERAGE_VEHICLE.dep5} age={age} fair={est.value} asking={toCents(asking)} miles={est.miles} />
          </div>
          <div className="cmp" style={{ marginTop: 20 }}>
            <div className="card" style={{ boxShadow: 'none' }}>
              <p className="eyebrow muted">Buy new, keep 5 years</p>
              <div className="big-sm"><AnimatedNumber value={newLoss.loss} /></div>
              <p className="hint">value lost ({pct(newLoss.lossPct, 0)} of what you paid)</p>
            </div>
            <div className="card" style={{ boxShadow: 'none' }}>
              <p className="eyebrow muted">Buy this used, keep 5 years</p>
              <div className="big-sm"><AnimatedNumber value={usedLoss.loss} /></div>
              <p className="hint">value lost ({pct(usedLoss.lossPct, 0)} of its value today)</p>
            </div>
          </div>
          <p className="verdict">The previous owner absorbed the steepest drop. Buying used, you'd lose about <b>{money0(newLoss.loss - usedLoss.loss)}</b> less to depreciation over five years.</p>
        </div>
      )}
      {!est && <p className="muted" style={{ marginTop: 14 }}>Choose a model year to see the estimate.</p>}
    </details>
  );
}
