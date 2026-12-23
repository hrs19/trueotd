import { depreciationProvider, estimateValue, priceVerdict, toCents, valueVsMiles, type ValuationRequest, type ValuationSource, type ValueProvider } from '@otd/engine';
import { KIND_LABEL, TRIMS, VEHICLES, curveOf, depRange, matchVehicle, modelById, variantOf } from '@otd/data';
import { motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ageOf } from '../components/UsedValue';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { NumberField, SelectField, TextField } from '../components/Fields';
import { money0, pct } from '../lib/format';
import { decodeVin, isVinShape, type VinDecoded } from '../lib/vin';
import { Measured } from '../lib/useWidth';

/** One figure when the sources agree (or only one exists), otherwise a range. */
const span = (s: { low: number; mid: number; high: number }) => (s.high - s.low < s.mid * 0.01 ? money0(s.mid) : `${money0(s.low)} to ${money0(s.high)}`);

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: CURRENT_YEAR - 2015 + 1 }, (_, i) => CURRENT_YEAR - i);

/**
 * Extra value sources plug in here. A market-data provider (listing comps) would call a small
 * server-side proxy that holds its API key and return a ValuationSource; it then shows next to ours.
 */
const EXTRA_PROVIDERS: ValueProvider[] = [];

type Decode = { status: 'idle' } | { status: 'loading' } | { status: 'ok'; d: VinDecoded; matched: boolean } | { status: 'error'; message: string };

function MileageChart({ req, miles, asking }: { req: ValuationRequest; miles: number; asking: number | null }) {
  return <Measured>{(W) => <MileageInner W={W} req={req} miles={miles} asking={asking} />}</Measured>;
}

function MileageInner({ W, req, miles, asking }: { W: number; req: ValuationRequest; miles: number; asking: number | null }) {
  const H = W < 560 ? 220 : 260, padT = 14, padB = 34, padL = 0;
  const typical = Math.round(12000 * req.ageYears);
  const maxMiles = Math.max(60000, Math.round((Math.max(typical, miles) * 1.8) / 10000) * 10000);
  const pts = useMemo(() => valueVsMiles(req, maxMiles), [req, maxMiles]);
  const vMax = Math.max(...pts.map((p) => p.high), asking ?? 0);
  const vMin = Math.min(...pts.map((p) => p.low), asking ?? Infinity);
  const lo = Math.max(0, Math.floor((vMin * 0.9) / 100000) * 100000), hi = Math.ceil((vMax * 1.05) / 100000) * 100000;
  const x = (m: number) => padL + (m / maxMiles) * (W - padL);
  const y = (v: number) => padT + (1 - (v - lo) / (hi - lo)) * (H - padT - padB);
  const line = (k: 'low' | 'mid' | 'high') => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.miles).toFixed(1)},${y(p[k]).toFixed(1)}`).join('');
  const band = `${line('high')}${[...pts].reverse().map((p) => `L${x(p.miles).toFixed(1)},${y(p.low).toFixed(1)}`).join('')}Z`;
  const here = estimateValue({ newPriceCents: req.newPriceCents, ageYears: req.ageYears, miles, dep5: req.dep.mid, curvePoints: req.curvePoints }).value;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => lo + t * (hi - lo));
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Estimated value by odometer reading">
      {ticks.map((t) => <g key={t}><line className="grid-line" x1="0" x2={W} y1={y(t)} y2={y(t)} /><text x="2" y={y(t) - 4}>{money0(t)}</text></g>)}
      <path d={band} fill="var(--accent)" opacity="0.16" />
      <path d={line('mid')} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
      <line x1={x(typical)} x2={x(typical)} y1={padT} y2={H - padB} stroke="var(--fg)" strokeOpacity="0.25" strokeDasharray="3 4" />
      <text x={x(typical)} y={H - 18} textAnchor="middle">typical</text>
      <circle cx={x(Math.min(miles, maxMiles))} cy={y(here)} r="7" fill="var(--accent)" stroke="var(--bg)" strokeWidth="3" />
      {asking != null && <circle cx={x(Math.min(miles, maxMiles))} cy={y(asking)} r="6" fill="var(--fg)" stroke="var(--bg)" strokeWidth="3" />}
      {[0, 0.5, 1].map((t) => <text key={t} x={x(t * maxMiles)} y={H - 4} textAnchor={t === 0 ? 'start' : t === 1 ? 'end' : 'middle'}>{Math.round((t * maxMiles) / 1000)}k mi</text>)}
    </svg>
  );
}

export default function ValuePage() {
  const [vin, setVin] = useState('');
  const [decode, setDecode] = useState<Decode>({ status: 'idle' });
  const [modelId, setModelId] = useState('accord');
  const [variantId, setVariantId] = useState<string | null>(null);
  const [year, setYear] = useState<number | null>(null);
  const [trim, setTrim] = useState('');
  const [newPrice, setNewPrice] = useState<number | null>(null);
  const [miles, setMiles] = useState<number | null>(null);
  const [asking, setAsking] = useState<number | null>(null);
  const abort = useRef<AbortController | null>(null);

  const model = modelById(modelId);
  const variant = variantOf(model, variantId);
  const range = depRange(model, variant.id);
  const curve = useMemo(() => curveOf(model, variant.id), [model, variant.id]);
  const age = year ? ageOf(year) : null;
  const trims = TRIMS[model.id] ?? [];
  const trimOptions = trim && !trims.includes(trim) ? [...trims, trim] : trims;

  const onDecode = async () => {
    abort.current?.abort();
    abort.current = new AbortController();
    setDecode({ status: 'loading' });
    try {
      const d = await decodeVin(vin, abort.current.signal);
      const m = matchVehicle({ make: d.make, model: d.model, electrification: d.electrification, fuelPrimary: d.fuelPrimary, fuelSecondary: d.fuelSecondary });
      if (m.model) { setModelId(m.model.id); setVariantId(m.variantId); } else { setModelId('average'); setVariantId(null); }
      if (d.year) setYear(Math.min(d.year, CURRENT_YEAR));
      setTrim(d.trim);
      setDecode({ status: 'ok', d, matched: !!m.model });
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      setDecode({ status: 'error', message: (e as Error).message });
    }
  };

  const req: ValuationRequest | null = useMemo(
    () => (age != null && newPrice ? { newPriceCents: toCents(newPrice), ageYears: age, miles: miles ?? undefined, dep: range, curvePoints: curve } : null),
    [age, newPrice, miles, range, curve],
  );
  const mine: ValuationSource | null = req ? (depreciationProvider(req) as ValuationSource[])[0]! : null;
  const verdict = mine && asking ? priceVerdict(toCents(asking), mine.mid) : null;
  const effMiles = miles ?? (age != null ? Math.round(12000 * age) : 0);
  const label = `${year ?? ''} ${model.name}${model.variants.length > 1 ? ` ${variant.label}` : ''}${trim ? ` ${trim}` : ''}`.trim();
  const makeSlug = model.name.split(' ')[0]!.toLowerCase();
  const modelSlug = model.name.split(' ').slice(1).join('-').toLowerCase();

  return (
    <main className="wrap">
      <div className="hero" style={{ paddingBottom: 24 }}>
        <h1>Is this used car <em>priced</em> right?</h1>
        <p>Pick the exact car, add its mileage, and see what it should be worth, then compare against Edmunds, KBB and CarEdge side by side.</p>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
        <div className="card">
          <h2>1. Which car?</h2>
          <p className="sub">Paste a VIN to fill this in automatically, or choose it yourself.</p>
          <div className="vin-row">
            <TextField label="VIN (optional)" value={vin} onChange={(v) => setVin(v.replace(/[^a-zA-Z0-9]/g, '').slice(0, 17))} maxLength={17} placeholder="17 characters, on the listing or door jamb" hint="Looked up with NHTSA's free public API; the VIN is sent to NHTSA." />
            <button type="button" className="btn primary" disabled={!isVinShape(vin) || decode.status === 'loading'} onClick={onDecode} style={{ marginBottom: 22 }}>{decode.status === 'loading' ? 'Looking up…' : 'Look up'}</button>
          </div>
          <div aria-live="polite">
            {decode.status === 'ok' && (
              <p className="hint ok">
                Found: {decode.d.year} {decode.d.make} {decode.d.model}{decode.d.trim ? ` ${decode.d.trim}` : ''} ({decode.d.bodyClass || 'body type unknown'}).{' '}
                {decode.matched ? 'Filled in below.' : "We don't have depreciation data for this model, so the average vehicle is used."}{' '}
                {decode.d.warning && <span className="err">{decode.d.warning}</span>}
              </p>
            )}
            {decode.status === 'error' && <p className="hint err">{decode.message}</p>}
          </div>

          <div className="fields" style={{ marginTop: 16 }}>
            <SelectField label="Model" value={modelId} onChange={(v) => { setModelId(v); setVariantId(null); setTrim(''); }}
              options={[{ value: 'average', label: 'Other / not listed (average vehicle)' }, ...[...VEHICLES].sort((a, b) => a.name.localeCompare(b.name)).map((m) => ({ value: m.id, label: m.name }))]} />
            <SelectField label="Model year" value={year ? String(year) : ''} onChange={(v) => setYear(v ? Number(v) : null)} options={[{ value: '', label: 'Select a year' }, ...YEARS.map((y) => ({ value: String(y), label: String(y) }))]} />
            {model.variants.length > 1 && (
              <SelectField label="Powertrain" value={variant.id} onChange={(v) => setVariantId(v)} options={model.variants.map((x) => ({ value: x.id, label: `${x.label} (${KIND_LABEL[x.kind]})` }))} />
            )}
            <SelectField label="Trim" value={trim} onChange={setTrim} options={[{ value: '', label: trims.length ? 'Not set' : 'No list for this model' }, ...trimOptions.map((t) => ({ value: t, label: t }))]} hint="Common US trims, written by hand. Confirm against the listing; trim sets the new price you enter below, not the depreciation rate." />
          </div>
        </div>

        <div className="card">
          <h2>2. The numbers</h2>
          <p className="sub">The new price of this exact trim matters most, since values are estimated as a share of it.</p>
          <div className="fields">
            <NumberField label="New price of this trim" prefix="$" nullable value={newPrice} onChange={setNewPrice} placeholder="e.g. 36690" hint={`MSRP including destination for ${trim || 'this trim'} when new (or today's price for a new one). Check the manufacturer's site.`} />
            <NumberField label="Odometer (miles)" nullable value={miles} onChange={setMiles} placeholder={age ? `typical ${Math.round(12000 * age).toLocaleString()}` : 'e.g. 32000'} hint="Blank assumes 12,000 miles a year." />
            <NumberField label="Seller's asking price" prefix="$" nullable value={asking} onChange={setAsking} placeholder="optional" hint="Before tax and fees." />
          </div>
        </div>

        {!req && <p className="banner">Choose a model year and enter the trim's new price to see the estimate.</p>}
        {req && mine && (
          <>
            <div className="card">
              <h2>3. What it should be worth</h2>
              <p className="sub">{label}, {effMiles.toLocaleString()} miles</p>
              <div className="stat-row">
                <div className="stat hot"><b><AnimatedNumber value={mine.mid} /></b><span>estimated value{range.parts.length > 1 ? ` (${money0(mine.low)} to ${money0(mine.high)})` : ''}</span></div>
                <div className="stat"><b>{pct(1 - mine.mid / req.newPriceCents, 0)}</b><span>below the new price</span></div>
              </div>
              {verdict && asking && (
                <p className="verdict" aria-live="polite">
                  Asking <b>{money0(toCents(asking))}</b> is {verdict.verdict === 'great' ? <><b>{money0(-verdict.diff)} below</b> the estimate: a good sign</> : verdict.verdict === 'high' ? <><b>{money0(verdict.diff)} above</b> the estimate: worth negotiating</> : 'close to the estimate'}
                  {toCents(asking) >= mine.low && toCents(asking) <= mine.high && range.parts.length > 1 ? ', and inside the range our two depreciation sources give.' : '.'}
                </p>
              )}
              <p className="hint" style={{ marginTop: 10 }}>
                {range.parts.length > 1 ? `Based on ${range.parts.map((p) => `${p.source} ${pct(p.value, 1)}`).join(' and ')} five-year depreciation.` : `Based on one source only (${range.parts[0]?.source} ${pct(range.parts[0]!.value, 1)} five-year depreciation), so treat it as rough.`} {variant.note ?? ''}
              </p>
            </div>

            <div className="card">
              <h2>How mileage changes it</h2>
              <p className="sub">Same car at different odometer readings. The shaded band is the spread between our depreciation sources.</p>
              <MileageChart req={req} miles={effMiles} asking={asking ? toCents(asking) : null} />
            </div>

            <div className="card">
              <h2>Compare with other sources</h2>
              <p className="sub">Edmunds and KBB have no free API, so we can't show their numbers here. Open them with the same year, trim and mileage and compare by eye.</p>
              {[mine].map((s) => (
                <div className="source-row" key={s.id}><span>{s.label}<br /><small className="muted">{s.note}</small></span><b className="num">{span(s)}</b></div>
              ))}
              <ExtraSources req={req} />
              <div className="links">
                <a className="btn" href="https://www.edmunds.com/appraisal/" target="_blank" rel="noreferrer noopener">Edmunds appraisal ↗</a>
                <a className="btn" href="https://www.kbb.com/whats-my-car-worth/" target="_blank" rel="noreferrer noopener">Kelley Blue Book ↗</a>
                {model.id !== 'average' && <a className="btn" href={`https://caredge.com/${makeSlug}/${modelSlug}/depreciation`} target="_blank" rel="noreferrer noopener">CarEdge: {model.name} ↗</a>}
              </div>
              <p className="hint">These open the sites' own tools. They can't be pre-filled, so enter {label || 'the same car'} and {effMiles.toLocaleString()} miles there.</p>
            </div>
          </>
        )}
      </div>

      <footer className="footer">
        <p>An estimate from published depreciation averages, not an appraisal. Condition, options, color, location and the current market move a real price by thousands. Compare against listings of the same year, trim and mileage before negotiating.</p>
        <p>Optional VIN lookup sends the VIN to NHTSA's public API; nothing else leaves your browser.</p>
      </footer>
    </main>
  );
}

function ExtraSources({ req }: { req: ValuationRequest }) {
  const [rows, setRows] = useState<ValuationSource[]>([]);
  useEffect(() => {
    let live = true;
    void Promise.all(EXTRA_PROVIDERS.map((p) => p(req))).then((r) => { if (live) setRows(r.flat()); });
    return () => { live = false; };
  }, [req]);
  return <>{rows.map((s) => <div className="source-row" key={s.id}><span>{s.label}</span><b className="num">{span(s)}</b></div>)}</>;
}
