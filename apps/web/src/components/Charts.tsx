import { type AmortRow, type OtdLine, type Cents } from '@otd/engine';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { money0, money2 } from '../lib/format';
import { Measured } from '../lib/useWidth';

const SHORT: Record<OtdLine['key'], string> = {
  price: 'Price', discount: 'Discount', rebate: 'Rebate', tax: 'Sales tax', doc: 'Doc fee',
  titleReg: 'Title/reg', other: 'Other', addons: 'Add-ons',
};

/** Price -> OTD waterfall. Every bar is a real line item. */
type WfProps = { lines: OtdLine[]; otd: Cents };
export function Waterfall(props: WfProps) {
  return <Measured>{(w) => (w < 560 ? <WaterfallRows {...props} W={w} /> : <WaterfallCols {...props} W={w} />)}</Measured>;
}

function WaterfallCols({ lines, otd, W }: WfProps & { W: number }) {
  const H = 300, top = 34, bottom = 44;
  const bars = useMemo(() => {
    let run = 0;
    const out = lines.map((l) => {
      const start = run; run += l.cents;
      return { key: l.key as string, label: SHORT[l.key], lo: Math.min(start, run), hi: Math.max(start, run), cents: l.cents, kind: l.cents < 0 ? 'neg' : l.key === 'price' ? 'total' : 'pos' };
    });
    out.push({ key: 'otd', label: 'OTD', lo: 0, hi: otd, cents: otd, kind: 'total' });
    return out;
  }, [lines, otd]);
  const max = Math.max(...bars.map((b) => b.hi), 1);
  const y = (v: number) => top + (1 - v / max) * (H - top - bottom);
  const slot = W / bars.length;
  const bw = Math.min(slot * 0.62, 74);
  const color = (k: string) => (k === 'neg' ? 'var(--neg)' : k === 'pos' ? 'var(--pos)' : 'var(--total)');
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Out-the-door price waterfall">
      <line className="grid-line" x1="0" x2={W} y1={y(0)} y2={y(0)} />
      {bars.map((b, i) => {
        const x = i * slot + (slot - bw) / 2;
        return (
          <g key={b.label}>
            <motion.rect x={x} width={bw} rx={6} fill={color(b.kind)} opacity={b.key === 'otd' ? 1 : 0.88}
              initial={false} animate={{ y: y(b.hi), height: Math.max(2, y(b.lo) - y(b.hi)) }} transition={{ type: 'spring', stiffness: 160, damping: 22 }} />
            <text x={x + bw / 2} y={y(b.hi) - 8} textAnchor="middle" className={b.key === 'otd' ? 'strong' : ''}>{b.cents < 0 ? '−' : ''}{money0(Math.abs(b.cents))}</text>
            <text x={x + bw / 2} y={H - 18} textAnchor="middle" className={b.key === 'otd' ? 'strong' : ''}>{b.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Each payment split into interest vs principal, with a scrubber. */
export function AmortChart(props: { schedule: AmortRow[] }) {
  return <Measured>{(w) => <AmortInner {...props} W={w} />}</Measured>;
}

function AmortInner({ schedule, W }: { schedule: AmortRow[]; W: number }) {
  const H = W < 560 ? 220 : 280, padT = 14, padB = 30;
  const [hover, setHover] = useState<number | null>(null);
  const n = schedule.length;
  const data = useMemo(() => {
    let cum = 0;
    return schedule.map((r) => { cum += r.interest; return { ...r, cum }; });
  }, [schedule]);
  if (n < 2) return <p className="muted">Nothing to finance.</p>;
  const maxPay = Math.max(...schedule.map((r) => r.payment));
  const x = (i: number) => (i / (n - 1)) * W;
  const y = (v: number) => padT + (1 - v / maxPay) * (H - padT - padB);
  const intLine = data.map((r, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(r.interest).toFixed(1)}`).join('');
  const intArea = `${intLine}L${W},${y(0)}L0,${y(0)}Z`;
  const topLine = data.map((r, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(r.payment).toFixed(1)}`).join('');
  const prinArea = `${topLine}${[...data].reverse().map((r, k) => `L${x(n - 1 - k).toFixed(1)},${y(r.interest).toFixed(1)}`).join('')}Z`;
  const idx = hover ?? 0;
  const cur = data[idx]!;
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setHover(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width) * (n - 1)))));
  };
  return (
    <div>
      <div className="legend">
        <span><i style={{ background: 'var(--principal)' }} />Principal</span>
        <span><i style={{ background: 'var(--interest)' }} />Interest</span>
      </div>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerLeave={() => setHover(null)} role="img" aria-label="Interest versus principal in each monthly payment" style={{ touchAction: 'pan-y' }}>
        <motion.path key={n} d={prinArea} fill="var(--principal)" opacity={0.85} initial={{ opacity: 0 }} animate={{ opacity: 0.85 }} />
        <motion.path key={`i${n}`} d={intArea} fill="var(--interest)" opacity={0.95} initial={{ opacity: 0 }} animate={{ opacity: 0.95 }} />
        <line className="grid-line" x1="0" x2={W} y1={y(0)} y2={y(0)} />
        <line x1={x(idx)} x2={x(idx)} y1={padT} y2={y(0)} stroke="var(--fg)" strokeWidth="1.5" />
        <circle cx={x(idx)} cy={y(cur.interest)} r="5" fill="var(--bg)" stroke="var(--fg)" strokeWidth="2" />
        <text x="0" y={H - 8}>Month 1</text>
        <text x={W} y={H - 8} textAnchor="end">Month {n}</text>
      </svg>
      <div className="readout num" aria-live="polite">
        <span><span className="muted">Month</span><b>{cur.month}</b></span>
        <span><span className="muted">Interest this month</span><b style={{ color: 'var(--interest)' }}>{money2(cur.interest)}</b></span>
        <span><span className="muted">Principal this month</span><b style={{ color: 'var(--principal)' }}>{money2(cur.principal)}</b></span>
        <span><span className="muted">Interest paid so far</span><b>{money0(cur.cum)}</b></span>
        <span><span className="muted">Balance left</span><b>{money0(cur.balance)}</b></span>
      </div>
    </div>
  );
}

/** Phone layout: one row per line item, bars on a shared scale. */
function WaterfallRows({ lines, otd, W }: WfProps & { W: number }) {
  const rows = [
    ...lines.map((l) => ({ key: l.key as string, label: SHORT[l.key], cents: l.cents, kind: l.cents < 0 ? 'neg' : l.key === 'price' ? 'total' : 'pos' })),
    { key: 'otd', label: 'OTD', cents: otd, kind: 'total' },
  ];
  const rowH = 38, labelW = 78, valueW = 74;
  const barW = Math.max(60, W - labelW - valueW - 8);
  const max = Math.max(...rows.map((r) => Math.abs(r.cents)), 1);
  const color = (k: string) => (k === 'neg' ? 'var(--neg)' : k === 'pos' ? 'var(--pos)' : 'var(--total)');
  return (
    <svg className="chart" width={W} height={rows.length * rowH} viewBox={`0 0 ${W} ${rows.length * rowH}`} role="img" aria-label="Out-the-door price breakdown">
      {rows.map((r, i) => (
        <g key={r.key} transform={`translate(0 ${i * rowH})`}>
          <text x="0" y={rowH / 2 + 4} style={{ fontSize: 13 }} className={r.key === 'otd' ? 'strong' : ''}>{r.label}</text>
          <motion.rect x={labelW} y={9} height={20} rx={6} fill={color(r.kind)} initial={false} animate={{ width: Math.max(3, (Math.abs(r.cents) / max) * barW) }} transition={{ type: 'spring', stiffness: 160, damping: 22 }} />
          <text x={W} y={rowH / 2 + 4} textAnchor="end" style={{ fontSize: 13 }} className={r.key === 'otd' ? 'strong' : ''}>{r.cents < 0 ? '−' : ''}{money0(Math.abs(r.cents))}</text>
        </g>
      ))}
    </svg>
  );
}
