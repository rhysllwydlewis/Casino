import { JACKPOT_LEVELS, JACKPOTS } from '../engine/config';
import { analyseBase } from '../engine/analysis';
import { BUCKETS, type Stats } from './stats';

const pct = (x: number, d = 3) => `${(x * 100).toFixed(d)}%`;
const oneIn = (n: number, total: number) => (n > 0 ? `1 in ${(total / n).toFixed(1)}` : 'none observed');

export function formatReport(s: Stats, seed: number): string {
  const a = analyseBase();
  const L: string[] = [];
  const stakeUnits = s.staked / (s.staked / s.spins);
  L.push(`Simulated spins:        ${s.spins.toLocaleString('en-GB')}   (seed ${seed})`);
  L.push(`Total staked:           ${(s.staked / 100).toLocaleString('en-GB')} (fictional GBP)`);
  L.push(`Total returned:         ${(s.returned / 100).toLocaleString('en-GB')} (fictional GBP)`);
  L.push(`Observed RTP:           ${pct(s.rtp)}  (95% CI +/- ${pct(s.ci95)})`);
  L.push(`Volatility (SD of per-spin return multiple): ${s.sd.toFixed(2)}`);
  L.push(`Average payout per spin: ${(s.returned / s.spins / (s.staked / s.spins)).toFixed(4)}x stake`);
  L.push(`Hit frequency (any base pay): ${pct(s.hits / s.spins, 2)}  (${oneIn(s.hits, s.spins)})`);
  L.push(`Line-win frequency:     ${pct(s.lineHits / s.spins, 2)}`);
  L.push(`Return >= stake:        ${pct(s.breakEven / s.spins, 2)}`);
  L.push(`Maximum observed win:   ${s.maxWinMult.toFixed(1)}x stake   (cap ${s.capped} rounds)`);
  L.push('');
  L.push('RTP by component (ordinary reel outcomes separated from bonus features):');
  const comps: [string, number][] = [
    ['Line wins (base)', s.componentRtp('lines')],
    ['Scatter pays (base)', s.componentRtp('scatter')],
    ['Free spins (all)', s.componentRtp('freeSpins')],
    ['Grand Tour (excl. jackpots)', s.componentRtp('tour')],
    ['Jackpots (inside Grand Tour)', s.componentRtp('jackpots')],
    ['Community Chest', s.componentRtp('chest')],
    ['Chance cards', s.componentRtp('chance')],
  ];
  for (const [n, v] of comps) L.push(`  ${n.padEnd(32)} ${pct(v)}`);
  const base = s.componentRtp('lines') + s.componentRtp('scatter');
  L.push(`  ${'Base game subtotal'.padEnd(32)} ${pct(base)}`);
  L.push(`  ${'Bonus features subtotal'.padEnd(32)} ${pct(s.rtp - base)}`);
  L.push('');
  L.push('Exact base-game figures (analytic, no simulation error):');
  L.push(`  Line RTP ${pct(a.lineRtp)}   Scatter RTP ${pct(a.scatterRtp)}`);
  L.push(
    `  P(3+): scatter ${pct(a.triggerProb.SCATTER, 4)}  jackpot symbol ${pct(a.triggerProb.JACKPOT, 4)}  chest ${pct(a.triggerProb.CHEST, 4)}  chance ${pct(a.triggerProb.CHANCE, 4)}`,
  );
  L.push('');
  L.push('Feature frequencies (observed):');
  L.push(`  Free spins (from reels)  ${oneIn(s.fsTriggers, s.spins)}   retriggers ${s.retriggers}, avg spins played ${(s.fsSpinsPlayed / Math.max(1, s.fsTriggers + s.fsFromChance)).toFixed(1)}`);
  L.push(`  Grand Tour               ${oneIn(s.tourTriggers, s.spins)}`);
  L.push(`  Community Chest          ${oneIn(s.chestTriggers, s.spins)}`);
  L.push(`  Chance cards             ${oneIn(s.chanceTriggers, s.spins)}`);
  L.push(`  Any bonus feature        ${oneIn(s.anyFeature, s.spins)}`);
  for (const l of JACKPOT_LEVELS) {
    L.push(`  ${JACKPOTS[l].label.padEnd(5)} jackpot (${JACKPOTS[l].mult}x)   ${oneIn(s.jackpots[l], s.spins)}   (${s.jackpots[l]} hits)`);
  }
  L.push('');
  L.push('Distribution of results (return as multiple of stake):');
  BUCKETS.forEach((b, i) => L.push(`  ${b.label.padEnd(26)} ${pct(s.buckets[i] / s.spins, 3).padStart(9)}   ${s.buckets[i].toLocaleString('en-GB')}`));
  void stakeUnits;
  return L.join('\n');
}
