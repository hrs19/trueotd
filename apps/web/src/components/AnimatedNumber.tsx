import { animate } from 'motion';
import { useEffect, useRef } from 'react';
import { money0 } from '../lib/format';

/** Tweens between values so the receipt feels alive while the user types. */
export function AnimatedNumber({ value, format = money0 }: { value: number; format?: (v: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(value);
  useEffect(() => {
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const controls = animate(prev.current, value, {
      duration: reduce ? 0 : 0.6,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => { if (ref.current) ref.current.textContent = format(v); },
    });
    prev.current = value;
    return () => controls.stop();
  }, [value, format]);
  return <span ref={ref} className="num">{format(value)}</span>;
}
