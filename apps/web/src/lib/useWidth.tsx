import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/** Renders children with the container's real pixel width so SVG charts draw 1:1 (readable text on phones). */
export function Measured({ children, fallback = 720 }: { children: (width: number) => ReactNode; fallback?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(fallback);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setW(Math.max(260, Math.round(el.getBoundingClientRect().width)));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return <div ref={ref} style={{ width: '100%' }}>{children(w)}</div>;
}
