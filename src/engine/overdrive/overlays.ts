import type { Rng } from '../rng';
import { OVERLAY_CHANCE, OVERLAY_COUNT, SURGE_PERMILLE } from './config';

/**
 * Decides which reels receive an OVERDRIVE overlay on one eligible paid spin. Every reel is drawn on its own with
 * a fixed probability. Nothing here reads the balance, the history, the session length or the player's behaviour,
 * and overlays never carry over to another spin.
 */
export function drawOverlays(rng: Rng): boolean[] {
  const out: boolean[] = [];
  for (let i = 0; i < OVERLAY_COUNT; i++) out.push(rng.next() < OVERLAY_CHANCE[i]);
  return out;
}

export const overlayCount = (o: readonly boolean[]) => o.filter(Boolean).length;
export const isPowerGrid = (o: readonly boolean[]) => o.length === OVERLAY_COUNT && o.every(Boolean);

/** Surge payout in pence for a number of overlays (0 unless 3 or 4). Rounded once. */
export function surgePay(count: number, odStake: number): number {
  const pm = SURGE_PERMILLE[count] ?? 0;
  return Math.round((pm * odStake) / 1000);
}

/** Exact probability of each overlay count 0..5 (Poisson-binomial, so it also works with unequal reel chances). */
export function overlayCountDistribution(): number[] {
  let dist = [1];
  for (const p of OVERLAY_CHANCE) {
    const next = new Array(dist.length + 1).fill(0);
    dist.forEach((q, k) => {
      next[k] += q * (1 - p);
      next[k + 1] += q * p;
    });
    dist = next;
  }
  return dist;
}
