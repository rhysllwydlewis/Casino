import { simulate } from './simulate';
import { formatReport } from './format';

const arg = (name: string, def: number) => {
  const a = process.argv.find((x) => x.startsWith(`--${name}=`));
  return a ? Number(a.split('=')[1]) : def;
};
const spins = arg('spins', 1_000_000);
const seed = arg('seed', 20260101);
const t0 = Date.now();
const stats = simulate({
  spins,
  seed,
  onProgress: (n) => process.stderr.write(`\r${n.toLocaleString('en-GB')} spins`),
});
process.stderr.write('\r');
console.log(formatReport(stats, seed));
console.log(`\n(${((Date.now() - t0) / 1000).toFixed(1)}s, ${Math.round(spins / ((Date.now() - t0) / 1000)).toLocaleString('en-GB')} spins/s)`);
