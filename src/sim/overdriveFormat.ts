import type { OverdriveAnalysis } from '../engine/overdrive/analysis';
import { OVERLAY_COUNT, PG_REACTORS } from '../engine/overdrive/config';
import type { OverdriveStats, PowerGridStats } from './overdriveStats';

const pct = (x: number, d = 3) => `${(x * 100).toFixed(d)}%`;
const n = (x: number) => x.toLocaleString('en-GB');
const oneIn = (p: number) => (p > 0 ? `1 in ${(1 / p).toFixed(1)}` : 'never seen');

/** Report for full paid spins with OVERDRIVE on. Exact figures sit beside the simulated ones. */
export function formatOverdrive(s: OverdriveStats, a: OverdriveAnalysis, seed: number): string {
  const L: string[] = [];
  L.push(`Full paid spins with OVERDRIVE on: ${n(s.spins)} spins, seed ${seed}`);
  L.push(`Total staked ${n(s.staked / 100)} (base ${n(s.baseStaked / 100)}, OVERDRIVE ${n(s.odStaked / 100)}), returned ${n(s.returned / 100)}`);
  L.push('');
  L.push('Return to player            simulated        95% interval     exact/documented');
  L.push(`  OVERDRIVE (extra stake)   ${pct(s.odRtp).padEnd(15)}  ±${pct(s.odOnly.ci95).padEnd(13)}  ${pct(a.overdriveRtp)}`);
  L.push(`    of which surge          ${pct(s.surgeReturned / s.odStaked).padEnd(15)}  ${''.padEnd(15)}  ${pct(a.surgeRtp)}`);
  L.push(`    of which Power Grid     ${pct(s.pgReturned / s.odStaked).padEnd(15)}  ${''.padEnd(15)}  ${pct(a.powerGridRtp)}`);
  L.push(`  Base game (base stake)    ${pct(s.baseRtp).padEnd(15)}  ±${pct(s.baseOnly.ci95).padEnd(13)}  (documented in SIMULATION.md)`);
  L.push(`  Combined (total stake)    ${pct(s.combinedRtp).padEnd(15)}  ±${pct(s.combined.ci95).padEnd(13)}  ${pct(a.combinedRtp(0.9625))} using base 96.25%`);
  L.push('');
  L.push('Overlays per spin           simulated        exact');
  for (let k = 0; k <= OVERLAY_COUNT; k++) L.push(`  ${k} overlays              ${pct(s.overlayDist[k] / s.spins, 4).padEnd(15)}  ${pct(a.overlayDist[k], 4)}`);
  L.push('');
  L.push(`Power Grid triggered ${n(s.pgTriggers)} times (${oneIn(s.pgTriggers / s.spins)}; exact ${oneIn(a.triggerProb)})`);
  L.push(`Full grids ${n(s.fullGrids)}, capped ${n(s.pgCapped)}`);
  L.push(`Largest return on one spin: ${s.maxCombinedMult.toFixed(1)}x the total stake`);
  return L.join('\n');
}

/** Report for Power Grid rounds played alone. */
export function formatPowerGrid(s: PowerGridStats, a: OverdriveAnalysis, seed: number): string {
  const L: string[] = [];
  L.push(`Power Grid alone: ${n(s.runs)} rounds, seed ${seed} (prizes in units of the OVERDRIVE stake)`);
  L.push(`  Mean prize          simulated ${s.units.mean.toFixed(4)} ±${s.units.ci95.toFixed(4)}   exact ${a.pg.expectedUnits.toFixed(4)}`);
  L.push(`  Mean pulses         simulated ${s.pulses.mean.toFixed(4)}   exact ${a.pg.expectedPulses.toFixed(4)}`);
  L.push(`  Full grid           simulated ${pct(s.fullGrid / s.runs, 4)}   exact ${pct(a.pg.fullGridProb, 4)}`);
  L.push(`  Nothing paid        ${pct(s.zeroPrize / s.runs, 3)}`);
  L.push(`  Largest seen        ${s.maxUnits.toFixed(1)} units (cap ${a.pg.maxPaidUnits}, highest possible before cap ${a.pg.maxRawUnits})`);
  L.push(`  Capped              ${n(s.capped)}`);
  L.push('  Full reactors at the end   simulated        exact');
  for (let k = 0; k <= PG_REACTORS; k++) L.push(`    ${k}                      ${pct(s.fullCount[k] / s.runs, 4).padEnd(15)}  ${pct(a.pg.fullCountDist[k], 4)}`);
  return L.join('\n');
}
