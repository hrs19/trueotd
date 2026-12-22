import { computeScenario, toCents } from '@otd/engine';
import { DATA_AS_OF, DATA_SOURCES, RATES_AS_OF, STATES, stateByCode, tierById, zipToState, type CreditTier } from '@otd/data';
import { motion } from 'motion/react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AmortChart, Waterfall } from './components/Charts';
import { AnimatedNumber } from './components/AnimatedNumber';
import { Chips, NumberField, SelectField, TextField } from './components/Fields';
import { Compare, Decoder, Receipt, TIER_OPTIONS } from './components/Panels';
import { OwnershipCost } from './components/OwnershipCost';
import { UsedValue } from './components/UsedValue';
import { money0, pct } from './lib/format';
import { DEFAULT_FORM, decodeForm, encodeForm, newApr, primaryScenario, usedApr, usedScenario, type Form } from './lib/model';
import { THEMES, useTheme } from './lib/theme';

const ADDON_PRESETS = [
  { label: 'GAP', amount: 800 },
  { label: 'Extended warranty', amount: 2500 },
  { label: 'Paint & fabric protection', amount: 700 },
  { label: 'Other add-on', amount: 400 },
];

function initialForm(): Form {
  const h = location.hash.match(/s=([^&]+)/);
  return (h && decodeForm(h[1]!)) || DEFAULT_FORM;
}

/** Phone-only sticky summary so the answer stays visible while editing a long form. */
function MiniBar({ otd, payment }: { otd: number; payment: number }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const el = document.getElementById('receipt');
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShow(!e!.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const go = () => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('receipt')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };
  return (
    <button type="button" className={`minibar${show ? ' on' : ''}`} onClick={go} aria-hidden={!show} tabIndex={show ? 0 : -1}>
      <span><small>Out the door</small><b><AnimatedNumber value={otd} /></b></span>
      <span><small>Per month</small><b><AnimatedNumber value={payment} /></b></span>
      <span className="go">Details ↑</span>
    </button>
  );
}

function Reveal({ children }: { children: ReactNode }) {
  // Fade in on scroll, but never stay hidden: a fast fling or jump can skip the viewport trigger,
  // so a timer reveals the section anyway.
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setShown(true), 2500);
    return () => clearTimeout(t);
  }, []);
  return (
    <motion.section className="section" initial={false} animate={shown ? { opacity: 1, y: 0 } : { opacity: 0, y: 28 }} onViewportEnter={() => setShown(true)} viewport={{ once: true, margin: '0px 0px -60px 0px' }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.section>
  );
}

export default function App() {
  const { theme, setTheme, mode, toggleMode } = useTheme();
  const [form, setForm] = useState<Form>(initialForm);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  // Persist scenario to the URL hash (debounced) so every state is shareable.
  useEffect(() => {
    const t = setTimeout(() => history.replaceState(null, '', `#s=${encodeForm(form)}`), 300);
    return () => clearTimeout(t);
  }, [form]);

  const rule = stateByCode(form.state) ?? STATES[0]!;
  const primary = useMemo(() => computeScenario(primaryScenario(form)), [form]);
  const used = useMemo(() => computeScenario(usedScenario(form)), [form]);
  const apr = newApr(form);
  const uApr = usedApr(form);
  const tier = tierById(form.tier);
  const localPct = form.localPct ?? rule.avgLocalRate * 100;

  const onZip = (zip: string) => {
    const st = zipToState(zip);
    setForm((f) => ({ ...f, zip, state: st && stateByCode(st) ? st : f.state }));
  };

  return (
    <>
      <header className="topbar">
        <div className="wrap">
          <div className="brand"><span className="brand-mark" />TrueOTD</div>
          <div className="tools">
            <div className="seg" role="group" aria-label="Visual style">
              {THEMES.map((t) => <button key={t.id} type="button" aria-pressed={theme === t.id} onClick={() => setTheme(t.id)}>{t.label}</button>)}
            </div>
            <button type="button" className="btn" onClick={toggleMode} aria-label="Toggle dark mode">{mode === 'light' ? '☾' : '☀'}</button>
          </div>
        </div>
      </header>

      <main className="wrap">
        <motion.div className="hero" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}>
          <h1>The <em>true</em> cost of the car, before you sign.</h1>
          <p>Out-the-door price with real taxes and fees, what financing adds on top, and the APR hiding inside any monthly payment a dealer quotes.</p>
        </motion.div>

        <div className="grid">
          <div>
            <div className="card">
              <h2>The deal</h2>
              <p className="sub">Start with the basics. Everything updates as you type.</p>
              <div className="fields">
                <NumberField label="Vehicle price" prefix="$" value={form.price} onChange={(v) => set('price', v ?? 0)} />
                <NumberField label="Down payment" prefix="$" value={form.down} onChange={(v) => set('down', v ?? 0)} />
                <TextField label="ZIP code" value={form.zip} onChange={(v) => onZip(v.replace(/\D/g, '').slice(0, 5))} maxLength={5} inputMode="numeric" placeholder="e.g. 78701" hint={form.zip.length === 5 && !zipToState(form.zip) ? 'ZIP not recognized; pick a state.' : 'Sets the state automatically.'} />
                <SelectField label="State" value={form.state} onChange={(v) => set('state', v)} options={STATES.map((s) => ({ value: s.code, label: s.name }))} hint={<>Tax {pct(rule.stateRate + localPct / 100)}{rule.notes ? ` · ${rule.notes}` : ''}{rule.verified ? '' : ' (unverified)'}</>} />
                <SelectField label="Credit tier" value={form.tier} onChange={(v) => set('tier', v as CreditTier)} options={TIER_OPTIONS} hint={`Typical APR: ${pct(tier.newApr, 1)} new, ${pct(tier.usedApr, 1)} used`} />
                <NumberField label="APR (blank = credit-tier preset)" suffix="%" nullable value={form.apr} placeholder={(tier.newApr * 100).toFixed(2)} onChange={(v) => set('apr', v)} />
                <Chips label="Loan term" value={form.term} onChange={(v) => set('term', v)} options={[36, 48, 60, 72, 84].map((m) => ({ value: m, label: `${m} mo` }))} />
              </div>

              <details className="adv">
                <summary>Fees, rebates and trade-in</summary>
                <div className="fields">
                  <NumberField label="Dealer discount" prefix="$" value={form.discount} onChange={(v) => set('discount', v ?? 0)} />
                  <NumberField label="Manufacturer rebates" prefix="$" value={form.rebate} onChange={(v) => set('rebate', v ?? 0)} />
                  <NumberField label="Dealer doc fee" prefix="$" value={form.doc} onChange={(v) => set('doc', v ?? 0)} hint={rule.docFeeCapCents ? `${rule.name} caps this around ${money0(rule.docFeeCapCents)}.` : undefined} />
                  <NumberField label="Title & registration" prefix="$" nullable value={form.titleReg} placeholder={String(rule.titleRegCents / 100)} onChange={(v) => set('titleReg', v)} hint="Blank uses a generic $350 estimate, not your state's actual fees. Check your DMV fee calculator." />
                  <NumberField label="Other fees" prefix="$" value={form.other} onChange={(v) => set('other', v ?? 0)} />
                  <NumberField label="Trade-in value" prefix="$" value={form.tradeValue} onChange={(v) => set('tradeValue', v ?? 0)} />
                  <NumberField label="Trade-in loan payoff" prefix="$" value={form.tradePayoff} onChange={(v) => set('tradePayoff', v ?? 0)} hint="If higher than value, the gap rolls into your loan." />
                </div>
              </details>

              <details className="adv">
                <summary>Add-ons (GAP, warranty, protection)</summary>
                <div className="chips" style={{ marginTop: 14 }}>
                  {ADDON_PRESETS.map((p) => (
                    <button key={p.label} type="button" className="chip" onClick={() => set('addOns', [...form.addOns, { id: crypto.randomUUID(), label: p.label, amount: p.amount, taxable: true }])}>+ {p.label}</button>
                  ))}
                </div>
                {form.addOns.map((a) => (
                  <div className="addon" key={a.id}>
                    <span>{a.label}</span>
                    <div className="input"><span className="affix">$</span>
                      <input aria-label={`${a.label} price`} inputMode="decimal" value={a.amount} onChange={(e) => set('addOns', form.addOns.map((x) => (x.id === a.id ? { ...x, amount: Number(e.target.value.replace(/[^0-9.]/g, '')) || 0 } : x)))} />
                    </div>
                    <label><input type="checkbox" checked={a.taxable} onChange={(e) => set('addOns', form.addOns.map((x) => (x.id === a.id ? { ...x, taxable: e.target.checked } : x)))} />taxable</label>
                    <button type="button" className="xbtn" aria-label={`Remove ${a.label}`} onClick={() => set('addOns', form.addOns.filter((x) => x.id !== a.id))}>×</button>
                  </div>
                ))}
              </details>

              <details className="adv">
                <summary>Tax rules for {rule.name}</summary>
                <div className="fields">
                  <NumberField label="Local tax rate" suffix="%" nullable value={form.localPct} placeholder={(rule.avgLocalRate * 100).toFixed(2)} onChange={(v) => set('localPct', v)} hint="Use your exact city/county rate for a precise number." />
                  <SelectField label="Trade-in tax credit" value={form.tradeInRule} onChange={(v) => set('tradeInRule', v as Form['tradeInRule'])} options={[{ value: 'rule', label: `State default (${typeof rule.tradeIn === 'string' ? rule.tradeIn : 'capped'})` }, { value: 'full', label: 'Full credit' }, { value: 'none', label: 'No credit' }]} />
                  <SelectField label="Rebates and tax" value={form.rebateRule} onChange={(v) => set('rebateRule', v as Form['rebateRule'])} options={[{ value: 'rule', label: 'State default (taxed before rebate)' }, { value: 'reduces', label: 'Rebate lowers taxable amount' }, { value: 'taxed', label: 'Taxed before rebate' }]} />
                </div>
                <p className="banner">
                  {rule.verified
                    ? <>State rate and trade-in treatment for {rule.name} agree across independent sources (data as of {DATA_AS_OF}). </>
                    : <><b>Unverified for {rule.name}:</b> sources disagree or only one covers it. {rule.notes} </>}
                  Local rates are averages, title/registration is a generic estimate, and rebate taxability was not verified for any state. Confirm with your dealer or state DMV before signing.
                </p>
                <ul className="sources">
                  {DATA_SOURCES.map((src) => <li key={src.url}><a href={src.url} target="_blank" rel="noreferrer noopener">{src.label}</a></li>)}
                </ul>
              </details>
            </div>
          </div>

          <aside className="sticky" id="receipt" aria-label="Results">
            <Receipt r={primary} apr={apr} term={form.term} rateLabel={`APR presets: ${RATES_AS_OF}. Estimates, not offers.`} />
          </aside>
        </div>

        <Reveal>
          <div className="section-head"><h2>Where the money goes</h2><p>Every dollar between sticker price and out-the-door, line by line.</p></div>
          <div className="card"><Waterfall lines={primary.otd.lines} otd={primary.otd.otd} /></div>
        </Reveal>

        <Reveal>
          <div className="section-head"><h2>What financing really costs</h2><p>Early payments are mostly interest. Drag across the chart to see how it shifts month by month.</p></div>
          <div className="card"><AmortChart schedule={primary.loan.schedule} /></div>
        </Reveal>

        <Reveal>
          <div className="section-head"><h2>Decode the dealer's quote</h2><p>Monthly-payment negotiating hides the rate. Work backwards to find it.</p></div>
          <Decoder financed={primary.otd.financed} term={form.term} tier={form.tier} quoted={form.quotedPayment} onQuoted={(v) => set('quotedPayment', v)} />
        </Reveal>

        <Reveal>
          <div className="section-head">
            <h2>New versus used</h2>
            <p>Used costs less up front, but usually borrows at a higher rate. See what that trade actually nets out to.</p>
            <p style={{ marginTop: 14 }}><button type="button" className="btn primary" onClick={() => set('compare', !form.compare)}>{form.compare ? 'Hide comparison' : 'Compare with a used car'}</button></p>
          </div>
          {form.compare && (
            <Compare a={primary} b={used} aApr={apr} bApr={uApr} aTerm={form.term} usedPrice={form.used.price} usedAprOverride={form.used.apr} usedTerm={form.used.term}
              onUsed={(p) => setForm((f) => ({ ...f, used: { ...f.used, ...p } }))} />
          )}
          {form.compare && (
            <UsedValue newPrice={form.price} asking={form.used.price} modelId={form.used.modelId} variantId={form.used.variantId} year={form.used.year} miles={form.used.miles}
              onChange={(p) => setForm((f) => ({ ...f, used: { ...f.used, ...p } }))} />
          )}
          {form.compare && (
            <OwnershipCost form={form} newScenario={primary} usedScenario={used} onOwn={(p) => setForm((f) => ({ ...f, own: { ...f.own, ...p } }))} />
          )}
        </Reveal>

        <MiniBar otd={primary.otd.otd} payment={primary.loan.payment} />

        <footer className="footer">
          <p>TrueOTD is an estimator, not financial, tax or legal advice. Tax and fee rules vary by city, county and vehicle; rates shown are approximations you can override.</p>
          <p>Everything runs in your browser. Your ZIP, prices and numbers are never sent anywhere. Down payment {money0(toCents(form.down))} and all inputs live only in this page's link.</p>
        </footer>
      </main>
    </>
  );
}
