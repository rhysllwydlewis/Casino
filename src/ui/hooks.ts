import { useEffect, useRef, useState } from 'react';

/** Smoothly animates a number (integer pence) towards `target`. Returns the displayed value. */
export function useTween(target: number, ms = 650): number {
  const [v, setV] = useState(target);
  const from = useRef(target);
  const cur = useRef(target);
  useEffect(() => {
    if (cur.current === target) return;
    from.current = cur.current;
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      cur.current = Math.round(from.current + (target - from.current) * e);
      setV(cur.current);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

/** Count-up for celebrations. `skip()` jumps to the true final figure. */
export function useCountUp(target: number, ms: number) {
  const [v, setV] = useState(0);
  const [done, setDone] = useState(false);
  const skipRef = useRef(false);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      if (skipRef.current) {
        setV(target);
        setDone(true);
        return;
      }
      const k = Math.min(1, (t - t0) / ms);
      setV(Math.round(target * (1 - Math.pow(1 - k, 2.4))));
      if (k < 1) raf = requestAnimationFrame(tick);
      else {
        setV(target);
        setDone(true);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return { value: v, done, skip: () => { skipRef.current = true; setV(target); setDone(true); } };
}
