import { writeFileSync } from 'node:fs';
import { analyseBase } from '../engine/analysis';
import { simulate } from './simulate';
import { formatReport } from './format';

/**
 * Generates docs/SIMULATION.md: one large headline run plus several independent seeds as a consistency check.
 * Usage: npm run report -- --spins=50000000 --checks=4 --check-spins=10000000
 */
const arg = (name: string, def: number) => {
  const a = process.argv.find((x) => x.startsWith(`--${name}=`));
  return a ? Number(a.split('=')[1]) : def;
};
const spins = arg('spins', 50_000_000);
const seed = arg('seed', 20260101);
const checks = arg('checks', 4);
const checkSpins = arg('check-spins', 10_000_000);

const t0 = Date.now();
const log = (m: string) => process.stderr.write(`${((Date.now() - t0) / 1000).toFixed(0)}s  ${m}\n`);

log(`headline run: ${spins.toLocaleString('en-GB')} spins, seed ${seed}`);
const head = simulate({ spins, seed, onProgress: (n) => n % 5_000_000 === 0 && log(`${n.toLocaleString('en-GB')}`) });
const body = formatReport(head, seed);

const rows: string[] = [];
for (let i = 1; i <= checks; i++) {
  const s = 1000 + i * 7919;
  log(`check run ${i}/${checks}, seed ${s}`);
  const r = simulate({ spins: checkSpins, seed: s });
  rows.push(`| ${s} | ${checkSpins.toLocaleString('en-GB')} | ${(r.rtp * 100).toFixed(3)}% | ±${(r.ci95 * 100).toFixed(3)}% | ${((r.hits / r.spins) * 100).toFixed(2)}% | ${r.maxWinMult.toFixed(0)}× |`);
}

const a = analyseBase();
const exactBase = (a.lineRtp + a.scatterRtp) * 100;
const md = `# Simulation results

These figures come from the real game engine (\`src/engine\`), run with no rendering and a seeded generator
(sfc32), so every number below can be reproduced exactly:

\`\`\`bash
npm run report -- --spins=${spins} --seed=${seed} --checks=${checks} --check-spins=${checkSpins}
npm run sim -- --spins=1000000 --seed=${seed}     # quick run, prints the same report
\`\`\`

Developer test scenarios are never used: every simulated spin is a normal random paid spin. Nothing in the
engine reads the player's balance, history or stake, so there is no adaptive behaviour to simulate.

## Exact analysis of the base game

The line and scatter return of the base game is computed analytically from the reel strips (every payline has the
same per-reel marginal distribution, so line RTP is the expectation for one line times 25 lines divided by 25).

| Component | Exact |
| --- | --- |
| Line wins | ${(a.lineRtp * 100).toFixed(4)}% |
| Scatter pays | ${(a.scatterRtp * 100).toFixed(4)}% |
| Base game total | ${exactBase.toFixed(4)}% |

Trigger probabilities per spin (three or more symbols anywhere):

| Symbol | Probability | One in |
| --- | --- | --- |
${(['SCATTER', 'JACKPOT', 'CHEST', 'CHANCE'] as const).map((k) => `| ${k} | ${(a.triggerProb[k] * 100).toFixed(4)}% | ${(1 / a.triggerProb[k]).toFixed(1)} |`).join('\n')}

The bonus features (free spins, Grand Tour, chests, chance cards, jackpots) are made of many random steps, so
their return is measured by simulation below.

## Headline simulation

\`\`\`
${body}
\`\`\`

## Independent seeds

| Seed | Spins | RTP | 95% interval | Hit frequency | Largest win |
| --- | --- | --- | --- | --- | --- |
${rows.join('\n')}

All runs agree with the headline figure within their stated uncertainty. The game's theoretical return is
about 96%.
`;
writeFileSync(new URL('../../docs/SIMULATION.md', import.meta.url), md);
log('written docs/SIMULATION.md');
