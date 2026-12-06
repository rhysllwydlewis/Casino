/**
 * Lightweight adaptive performance monitor. Level 2 = full effects, 1 = reduced, 0 = minimal.
 * Reduced motion preference forces level 0 effects for large motion (blur, shake, parallax).
 */
type Listener = (level: number) => void;
const listeners = new Set<Listener>();
let level = 2;
let frames = 0;
let acc = 0;
let last = performance.now();
let lowStreak = 0;
let started = false;

export const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
export const perfLevel = () => level;
export const onPerf = (l: Listener) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function startPerfMonitor() {
  if (started) return;
  started = true;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
  if ((mem && mem <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)) level = 1;
  const tick = (t: number) => {
    const dt = t - last;
    last = t;
    if (dt < 250) {
      frames++;
      acc += dt;
    }
    if (acc >= 2000) {
      const fps = (frames * 1000) / acc;
      frames = 0;
      acc = 0;
      if (!document.hidden) {
        if (fps < 38) lowStreak++;
        else lowStreak = Math.max(0, lowStreak - 1);
        if (lowStreak >= 2 && level > 0) {
          level--;
          lowStreak = 0;
          listeners.forEach((l) => l(level));
        }
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
