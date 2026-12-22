import { amortize, solveApr, toCents, type ScenarioResult } from '@otd/engine';
import { CREDIT_TIERS, tierById, type CreditTier } from '@otd/data';
import { motion } from 'motion/react';
import { useState } from 'react';
import { money0, money2, pct, signed } from '../lib/format';
import { AnimatedNumber } from './AnimatedNumber';
import { NumberField } from './Fields';

export function Receipt({ r, apr, term, rateLabel }: { r: ScenarioResult; apr: number; term: number; rateLabel: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    try { await navigator.clipboard.writeText(location.href); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* clipboard unavailable */ }
  };
  const o = r.otd;
  return (
    <div className="card receipt">
      <p className="eyebrow">Out-the-door price</p>
      <div className="big"><AnimatedNumber value={o.otd} /></div>
      <div className="lines num">
        {o.lines.map((l) => (
          <div key={l.key} className={l.cents < 0 ? 'neg' : ''}>
            <span>{l.label}{l.key === 'tax' ? ` · ${pct(o.taxRate)}` : ''}</span>
            <AnimatedNumber value={l.cents} format={(v) => (v < 0 ? `−${money0(-v)}` : money0(v))} />
          </div>
        ))}
        {o.tradeInValue > 0 && <div className="neg"><span>Trade-in</span><span>−{money0(o.tradeInValue)}</span></div>}
        {o.tradeInPayoff > 0 && <div><span>Trade-in payoff</span><span>{money0(o.tradeInPayoff)}</span></div>}
        {o.downPayment > 0 && <div className="neg"><span>Down payment</span><span>−{money0(o.downPayment)}</span></div>}
        <div className="rule"><span>Amount financed</span><AnimatedNumber value={o.financed} /></div>
      </div>
      <div className="stat-row">
        <div className="stat"><b><AnimatedNumber value={r.loan.payment} /></b><span>per month · {term} mo @ {pct(apr)}</span></div>
        <div className="stat hot"><b><AnimatedNumber value={r.financingCost} /></b><span>interest over the loan</span></div>
        <div className="stat"><b><AnimatedNumber value={r.totalOutlay} /></b><span>total you'll pay, start to finish</span></div>
        <div className="stat"><b>{o.financed ? pct(r.financingCost / o.financed, 1) : '0%'}</b><span>extra on top of amount financed</span></div>
      </div>
      {o.warnings.length > 0 && <div className="warn">{o.warnings.map((w) => <p key={w}>⚠ {w}</p>)}</div>}
      <p className="banner">{rateLabel}</p>
      <p style={{ marginTop: 14 }}><button type="button" className="btn" onClick={share}>{copied ? 'Link copied ✓' : 'Copy shareable link'}</button></p>
    </div>
  );
}

const GAUGE_MAX = 0.25;
const pos = (apr: number) => `${Math.min(100, Math.max(0, (apr / GAUGE_MAX) * 100))}%`;

export function Decoder({ financed, term, tier, quoted, onQuoted }: {
  financed: number; term: number; tier: CreditTier; quoted: number | null; onQuoted: (v: number | null) => void;
}) {
  const info = tierById(tier);
  const sol = quoted ? solveApr(financed, toCents(quoted), term) : null;
  const implied = sol?.ok ? sol.apr : null;
  const extra = implied != null ? amortize(financed, implied, term).totalInterest - amortize(financed, info.newApr, term).totalInterest : null;
  return (
    <div className="card">
      <h2>Dealer APR decoder</h2>
      <p className="sub">Enter the monthly payment the dealer quoted. We solve for the interest rate hiding inside it, using your amount financed of <b className="num">{money0(financed)}</b> over {term} months.</p>
      <div className="fields">
        <NumberField label="Quoted monthly payment" prefix="$" value={quoted} nullable onChange={onQuoted} placeholder="e.g. 725" />
      </div>
      <div className="gauge" aria-hidden>
        {[{ k: 'New', v: info.newApr }, { k: 'Used', v: info.usedApr }].map((t) => (
          <div className="tick" key={t.k} style={{ left: pos(t.v) }}><span>{t.k} · {pct(t.v, 1)}</span></div>
        ))}
        {implied != null && (
          <motion.div className="pin num" initial={false} animate={{ left: pos(implied) }} transition={{ type: 'spring', stiffness: 140, damping: 20 }}>{pct(implied)}</motion.div>
        )}
      </div>
      <div aria-live="polite">
        {!quoted && <p className="muted">Waiting for a payment. Typical for {info.label.toLowerCase()} credit: {pct(info.newApr, 1)} new, {pct(info.usedApr, 1)} used.</p>}
        {sol && !sol.ok && <p style={{ color: 'var(--warn)' }}>{sol.reason === 'payment-too-low' ? 'That payment is too low to even repay the amount financed in this term. Check the term, the down payment, or whether the quote is for a lease.' : 'That payment implies an APR above 100%. Double-check the numbers.'}</p>}
        {implied != null && extra != null && (
          <p className="verdict">
            This quote implies <b>{pct(implied)}</b> APR, {implied > info.newApr ? 'above' : 'at or below'} the typical {pct(info.newApr, 1)} for {info.label.toLowerCase()} new-car credit, {extra > 0 ? <>costing you about <b>{money0(extra)}</b> more in interest</> : <>saving you about <b>{money0(-extra)}</b></>} over the term.
          </p>
        )}
      </div>
    </div>
  );
}

function Metric({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="stat"><b>{children}</b><span>{label}</span></div>;
}

function CmpCard({ title, r, apr, term }: { title: string; r: ScenarioResult; apr: number; term: number }) {
    const total = Math.max(r.totalOutlay, 1);
    return (
      <div className="card">
        <h2>{title}</h2>
        <p className="sub">{pct(apr)} APR · {term} months</p>
        <div className="stat-row" style={{ marginTop: 0 }}>
          <Metric label="out the door"><AnimatedNumber value={r.otd.otd} /></Metric>
          <Metric label="per month"><AnimatedNumber value={r.loan.payment} /></Metric>
          <Metric label="interest"><AnimatedNumber value={r.financingCost} /></Metric>
          <Metric label="total outlay"><AnimatedNumber value={r.totalOutlay} /></Metric>
        </div>
        <div style={{ display: 'flex', height: 14, borderRadius: 99, overflow: 'hidden', marginTop: 18, background: 'var(--surface-2)' }} title="Share of total outlay that is interest">
          <motion.div initial={false} animate={{ width: `${((r.totalOutlay - r.financingCost) / total) * 100}%` }} style={{ background: 'var(--principal)' }} />
          <motion.div initial={false} animate={{ width: `${(r.financingCost / total) * 100}%` }} style={{ background: 'var(--interest)' }} />
        </div>
        <p className="hint">Green: the car, fees and tax. Orange: interest.</p>
      </div>
    );
  }

export function Compare({ a, b, aApr, bApr, aTerm, usedPrice, usedAprOverride, usedTerm, onUsed }: {
  a: ScenarioResult; b: ScenarioResult; aApr: number; bApr: number; aTerm: number;
  usedPrice: number; usedAprOverride: number | null; usedTerm: number;
  onUsed: (patch: { price?: number; apr?: number | null; term?: number }) => void;
}) {
  const dOut = b.totalOutlay - a.totalOutlay;
  const perDollar = (r: ScenarioResult) => (r.otd.financed ? r.financingCost / r.otd.financed : 0);
  const dOtd = b.otd.otd - a.otd.otd;
  return (
    <div>
      <div className="cmp">
        <CmpCard title="New" r={a} apr={aApr} term={aTerm} />
        <CmpCard title="Used" r={b} apr={bApr} term={usedTerm} />
      </div>
      <div className="card" style={{ marginTop: 20 }}>
        <div className="fields">
          <NumberField label="Used vehicle price" prefix="$" value={usedPrice} onChange={(v) => onUsed({ price: v ?? 0 })} />
          <NumberField label="Used APR (blank = credit-tier preset)" suffix="%" nullable value={usedAprOverride} placeholder={(bApr * 100).toFixed(2)} onChange={(v) => onUsed({ apr: v })} />
          <NumberField label="Used loan term (months)" value={usedTerm} onChange={(v) => onUsed({ term: Math.max(1, Math.round(v ?? 60)) })} />
        </div>
      </div>
      <p className="verdict">
        Used is <b>{money0(Math.abs(dOtd))} {dOtd <= 0 ? 'cheaper' : 'pricier'}</b> out the door and <b>{money0(Math.abs(dOut))} {dOut <= 0 ? 'cheaper' : 'pricier'}</b> over the whole loan. But it borrows at {pct(bApr)} instead of {pct(aApr)}: <b>{(perDollar(b) * 100).toFixed(1)}¢</b> of interest per $1 borrowed, versus {(perDollar(a) * 100).toFixed(1)}¢ for new.
      </p>
      <p className="hint" style={{ marginTop: 10 }}>Monthly payment difference: {signed(b.loan.payment - a.loan.payment)}/mo ({money2(Math.abs(b.loan.payment - a.loan.payment))}).</p>
    </div>
  );
}

export const TIER_OPTIONS = CREDIT_TIERS.map((t) => ({ value: t.id, label: `${t.label} (${t.scores})` }));
