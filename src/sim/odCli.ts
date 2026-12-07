import { analyseOverdrive } from '../engine/overdrive/analysis';
import { simulateOverdrive, simulatePowerGrid } from './overdriveSim';
import { formatOverdrive, formatPowerGrid } from './overdriveFormat';

/**
 * Quick OVERDRIVE simulation.  npm run sim:od -- --spins=1000000 --grids=5000000 --seed=20260101
 * Spins are full paid spins with OVERDRIVE on (base game plus extra stake). Grids are Power Grid rounds on their own.
 */
const arg = (name: string, def: number) => {
  const a = process.argv.find((x) => x.startsWith(`--${name}=`));
  return a ? Number(a.split('=')[1]) : def;
};
const spins = arg('spins', 1_000_000);
const grids = arg('grids', 2_000_000);
const seed = arg('seed', 20260101);
const t0 = Date.now();
const a = analyseOverdrive();
const full = simulateOverdrive({ spins, seed });
const t1 = Date.now();
const pg = simulatePowerGrid({ runs: grids, seed: seed + 1 });
console.log(formatOverdrive(full, a, seed));
console.log('');
console.log(formatPowerGrid(pg, a, seed + 1));
console.log(`\n(spins ${((t1 - t0) / 1000).toFixed(1)}s, grids ${((Date.now() - t1) / 1000).toFixed(1)}s)`);
