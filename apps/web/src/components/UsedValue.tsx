import { estimateValue, ownershipLoss, priceVerdict, toCents, valueCurve, type CurvePoints } from '@otd/engine';
import { AVERAGE_VEHICLE, DEP_STUDY_NOTE, KIND_LABEL, VEHICLES, curveOf, depRange, modelById, variantOf } from '@otd/data';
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
  variantId: string | null;
  year: number | null;
  miles: number | null;
  onChange: (patch: { modelId?: string; variantId?: string | null; year?: number | null; miles?: number | null; price?: number }) => void;
}

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: CURRENT_YEAR - 2023 + 1 }, (_, i) => CURRENT_YEAR - i);
export const ageOf = (year: number) => Math.max(0.25, CURRENT_YEAR - year + 0.5);

function VehicleStack({ modelId, onPick }: { modelId: string; onPick: (id: string) => void }) {
  const list = [AVERAGE_VEHICLE, ...VEHICLES];
  return (
    <div className="stack" role="radiogroup" aria-label="Vehicle model">
      {list.map((x) => {
        const r = depRange(x);
        return (
          <button key={x.id} type="button" role="radio" aria-checked={x.id === modelId} className="vcard" onClick={() => onPick(x.id)}>
            <span className="vname">{x.name}</span>
            <span className="vbar"><motion.i initial={false} animate={{ width: `${(r.mid / 0.65) * 100}%` }} /></span>
            <span className="vmeta num">{pct(r.mid, 0)} in 5 yrs{x.variants.length > 1 ? ` · ${x.variants.length} variants` : ''}</span>
          </button>
        );
      })}
    </div>
  );
}

type DepProps = { curve?: CurvePoints; newPrice: number; lo: number; mid: number; hi: number; avg: number; age: number; fair: number; asking: number; miles: number };
function DepChart(props: DepProps) {
  return <Measured>{(w) => <DepInner {...props} W={w} />}</Measured>;
}

function DepInner({ curve: pts, newPrice, lo, mid, hi, avg, age, fair, asking, miles, W }: DepProps & { W: number }) {
  const H = W < 560 ? 230 : 280, padT = 16, padB = 32;
  const curve = (dep5: number) => valueCurve({ newPriceCents: newPrice, dep5, miles, curvePoints: pts }, age);
  const cLo = curve(lo), cMid = curve(mid), cHi = curve(hi), cAvg = valueCurve({ newPriceCents: newPrice, dep5: avg }, age);
  const x = (a: number) => (a / 10) * W;
  const y = (val: number) => padT + (1 - val / newPrice) * (H - padT - padB);
  const path = (pts: { age: number; value: number }[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.age).toFixed(1)},${y(p.value).toFixed(1)}`).join('');
  const band = `${path(cLo)}${[...cHi].reverse().map((p) => `L${x(p.age).toFixed(1)},${y(p.value).toFixed(1)}`).join('')}Z`;
  const ax = x(age);
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Estimated value by vehicle age with uncertainty band">
      {[0, 0.25, 0.5, 0.75, 1].map((t) => <g key={t}><line className="grid-line" x1="0" x2={W} y1={y(t * newPrice)} y2={y(t * newPrice)} /><text x="2" y={y(t * newPrice) - 4}>{money0(t * newPrice)}</text></g>)}
      <path d={band} fill="var(--accent)" opacity="0.16" />
      <path d={path(cAvg)} fill="none" stroke="var(--muted)" strokeWidth="1.5" strokeDasharray="5 5" />
      <motion.path key={mid} d={path(cMid)} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
      <line x1={ax} x2={ax} y1={padT} y2={H - padB} stroke="var(--fg)" strokeOpacity="0.25" strokeDasharray="3 4" />
      <circle cx={ax} cy={y(fair)} r="7" fill="var(--accent)" stroke="var(--bg)" strokeWidth="3" />
      <circle cx={ax} cy={y(asking)} r="6" fill="var(--fg)" stroke="var(--bg)" strokeWidth="3" />
      {(W < 560 ? [0, 5, 10] : [0, 2, 4, 6, 8, 10]).map((a) => <text key={a} x={x(a)} y={H - 10} textAnchor={a === 0 ? 'start' : a === 10 ? 'end' : 'middle'}>{a === 0 ? 'New' : `${a} yr`}</text>)}
    </svg>
  );
}

export function UsedValue({ newPrice, asking, modelId, variantId, year, miles, onChange }: Props) {
  const model = modelById(modelId);
  const variant = variantOf(model, variantId);
  const range = depRange(model, variant.id);
  const curve = useMemo(() => curveOf(model, variant.id), [model, variant.id]);
  const newC = toCents(newPrice);
  const age = year ? ageOf(year) : null;
  const at = (dep5: number) => (age == null ? null : estimateValue({ newPriceCents: newC, ageYears: age, miles: miles ?? undefined, dep5, curvePoints: curve }));
  const est = useMemo(() => at(range.mid), [age, newC, miles, range.mid, curve]); // eslint-disable-line react-hooks/exhaustive-deps
  const estLo = at(range.high); // more depreciation = lower value
  const estHi = at(range.low);
  const usedLoss = useMemo(() => (age == null || !est ? null : ownershipLoss({ newPriceCents: newC, ageYears: age, miles: est.miles, dep5: range.mid, curvePoints: curve })), [age, newC, est, range.mid, curve]);
  const newLoss = useMemo(() => ownershipLoss({ newPriceCents: newC, ageYears: 0, miles: 0, dep5: range.mid, curvePoints: curve }), [newC, range.mid, curve]);
  const v = est ? priceVerdict(toCents(asking), est.value) : null;
  const verdictText = v && (v.verdict === 'great' ? `${money0(-v.diff)} below` : v.verdict === 'high' ? `${money0(v.diff)} above` : 'close to');
  const title = `${model.name}${model.variants.length > 1 ? ` ${variant.label}` : ''}`;

  return (
    <details className="adv" open={year != null} style={{ marginTop: 20 }}>
      <summary>Estimate a fair used price from year and miles (optional)</summary>
      <p className="sub" style={{ marginTop: 10 }}>Pick the model (and powertrain), then its year and mileage. We scale the new-car price ({money0(toCents(newPrice))}) by that model's typical depreciation, then adjust for miles. The new car in the comparison is the same model.</p>
      <VehicleStack modelId={modelId} onPick={(id) => onChange({ modelId: id, variantId: null })} />
      {model.variants.length > 1 && (
        <div className="chips" role="radiogroup" aria-label="Powertrain" style={{ margin: '10px 0' }}>
          {model.variants.map((x) => {
            const r = depRange(model, x.id);
            return (
              <button key={x.id} type="button" role="radio" aria-checked={x.id === variant.id} className="chip" onClick={() => onChange({ variantId: x.id })}>
                {x.label} · {KIND_LABEL[x.kind]} · {pct(r.mid, 0)}
              </button>
            );
          })}
        </div>
      )}
      <p className="hint" style={{ marginBottom: 16 }}>
        {title}: {pct(range.mid, 1)} lost in 5 years{range.parts.length > 1 ? ` (range ${pct(range.low, 1)}-${pct(range.high, 1)})` : ' (one source only)'} — {range.parts.map((p) => `${p.source} ${pct(p.value, 1)}`).join(', ')}. {variant.note ?? ''} {DEP_STUDY_NOTE}
      </p>
      <div className="fields">
        <SelectField label="Model year" value={year ? String(year) : ''} onChange={(val) => onChange({ year: val ? Number(val) : null })} options={[{ value: '', label: 'Not set' }, ...YEARS.map((y) => ({ value: String(y), label: String(y) }))]} />
        <NumberField label="Odometer (miles)" value={miles} nullable onChange={(val) => onChange({ miles: val })} placeholder={age ? `typical ${Math.round(12000 * age).toLocaleString()}` : 'e.g. 24000'} hint="Blank assumes 12,000 miles a year." />
      </div>

      {est && estLo && estHi && usedLoss && v && age != null && (
        <div style={{ marginTop: 22 }}>
          <div className="stat-row">
            <div className="stat hot"><b><AnimatedNumber value={est.value} /></b><span>estimated fair value · {title} {year}{range.parts.length > 1 ? ` (${money0(estLo.value)} to ${money0(estHi.value)})` : ''}</span></div>
            <div className="stat"><b>{pct(est.depreciation, 0)}</b><span>below the new price today</span></div>
            <div className="stat"><b>{est.mileageAdjustment >= 0 ? '+' : '−'}{money0(Math.abs(est.mileageAdjustment))}</b><span>mileage effect ({est.miles.toLocaleString()} vs {est.expectedMiles.toLocaleString()} typical)</span></div>
            <div className="stat"><b>{range.parts.length}</b><span>{range.parts.length > 1 ? 'sources averaged' : 'source (treat as rough)'}</span></div>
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
              <span><i style={{ background: 'var(--accent)' }} />{title}</span>
              <span><i style={{ background: 'var(--accent)', opacity: 0.25 }} />Range between sources</span>
              <span><i style={{ background: 'var(--muted)' }} />Average vehicle</span>
              <span><i style={{ background: 'var(--fg)' }} />Your asking price</span>
            </div>
            <DepChart curve={curve} newPrice={newC} lo={range.low} mid={range.mid} hi={range.high} avg={AVERAGE_VEHICLE.variants[0]!.iseecars!} age={age} fair={est.value} asking={toCents(asking)} miles={est.miles} />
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
