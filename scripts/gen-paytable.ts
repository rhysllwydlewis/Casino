import { writeFileSync } from 'node:fs';
import {
  CHANCE_PICKS, CHEST_PICKS, FREE_SPINS_AWARD, FREE_SPINS_RETRIGGER, JACKPOT_LEVELS, JACKPOTS, LINE_COUNT, MAX_FREE_SPINS, MAX_TOUR_MULTIPLIER,
  MAX_WIN_MULT, PAYLINES, PAYTABLE, SCATTER_PAY, STAKES, SYMBOL_INFO, TOUR_ROLLS, type SymbolId,
} from '../src/engine/config';
import { CHANCE_TABLE, CHEST_PRIZE_TABLE } from '../src/engine/cardFeatures';
import { GROUP_AWARD, PLOTS } from '../src/engine/freeSpins';
import { GROUPS } from '../src/engine/boardData';
import {
  OD_STAKE_PERCENT, OVERLAY_CHANCE, PG_CASH, PG_CORE_BONUS, PG_FULL_GRID, PG_MAX_PULSES, PG_MAX_WIN, PG_MULT, PG_OUTCOMES, PG_PULSES, PG_REACTORS,
  PG_SEGMENTS, PG_WEIGHT_TOTAL, SURGE_PERMILLE,
} from '../src/engine/overdrive/config';

/** Regenerates docs/PAYTABLE.md from the engine configuration, so the document can never drift from the game. */
const order: SymbolId[] = ['TYCOON', 'HOTEL', 'VAULT', 'KEY', 'HAT', 'DEED_MF', 'DEED_PL', 'CAR', 'TRAIN', 'HOUSES', 'ACE', 'KING', 'QUEEN', 'JACK', 'TEN'];
const x = (n: number) => `${(n / LINE_COUNT).toFixed(2).replace(/\.?0+$/, '')}×`;
const gbp = (p: number) => `£${(p / 100).toLocaleString('en-GB', { minimumFractionDigits: 2 })}`;

let md = `# Paytable

Generated from \`src/engine/config.ts\` by \`npx tsx scripts/gen-paytable.ts\`. Do not edit by hand.

All wins are in fictional credit. ${LINE_COUNT} fixed paylines, always active. Line pays are multiples of the line bet
(total stake ÷ ${LINE_COUNT}); the column on the right gives the same pay as a multiple of the total stake.

## Symbols

| Symbol | 3 of a kind | 4 of a kind | 5 of a kind | 5 of a kind, × total stake |
| --- | --- | --- | --- | --- |
`;
for (const s of order) {
  const p = PAYTABLE[s]!;
  md += `| ${SYMBOL_INFO[s].name} | ${p[0]} | ${p[1]} | ${p[2]} | ${x(p[2])} |\n`;
}
md += `
Wins pay left to right on adjacent reels starting from reel 1. Only the highest win on each line is paid and wins on
different lines are added together.

## Special symbols

| Symbol | Rule |
| --- | --- |
| Wild | Appears on reels 2, 3 and 4 only. Substitutes for every paying symbol. Never substitutes for a special symbol. |
| Scatter | Pays anywhere: 3 / 4 / 5 scatters pay ${SCATTER_PAY[3]}× / ${SCATTER_PAY[4]}× / ${SCATTER_PAY[5]}× the total stake and award ${FREE_SPINS_AWARD[3]} / ${FREE_SPINS_AWARD[4]} / ${FREE_SPINS_AWARD[5]} free spins. |
| Jackpot (property deed with crown) | 3 / 4 / 5 anywhere start the Grand Tour with ${TOUR_ROLLS[3]} / ${TOUR_ROLLS[4]} / ${TOUR_ROLLS[5]} rolls. |
| Community Chest | 3 / 4 / 5 anywhere open ${CHEST_PICKS[3]} / ${CHEST_PICKS[4]} / ${CHEST_PICKS[5]} of 12 chests. |
| Chance | 3 / 4 / 5 anywhere turn ${CHANCE_PICKS[3]} / ${CHANCE_PICKS[4]} / ${CHANCE_PICKS[5]} of 6 cards. |
| Houses | Pays as a normal symbol. During free spins each House adds a house to the next plot in the portfolio. |

Special symbols are never substituted by the wild and they break a payline run.

## Paylines

\`\`\`
${PAYLINES.map((l, i) => `${String(i + 1).padStart(2, ' ')}: ${l.map((r) => 'TMB'[r]).join(' ')}`).join('\n')}
\`\`\`

T = top row, M = middle row, B = bottom row, listed reel 1 to reel 5.

## Free spins

* ${FREE_SPINS_AWARD[3]}, ${FREE_SPINS_AWARD[4]} or ${FREE_SPINS_AWARD[5]} spins at the stake that triggered them. Three or more scatters during the feature add
  ${FREE_SPINS_RETRIGGER[3]} / ${FREE_SPINS_RETRIGGER[4]} / ${FREE_SPINS_RETRIGGER[5]} spins, up to ${MAX_FREE_SPINS} in total.
* Property portfolio: ${PLOTS.map((p) => p.name).join(', ')}. Four houses build a hotel and each hotel adds 1 to the
  win multiplier (the multiplier starts at ×1).
* Completing a colour group pays a bonus: ${(Object.keys(GROUP_AWARD) as (keyof typeof GROUP_AWARD)[]).map((g) => `${g.toLowerCase()} ${GROUP_AWARD[g]}× stake`).join(', ')}.
* Free spins use their own reel strips (see docs/TECHNICAL.md).

## Grand Tour

A 40-square board. Rewards are multiples of the total stake and of the tour multiplier (capped at ${MAX_TOUR_MULTIPLIER}×).

| Colour group | Base reward | Complete-set bonus |
| --- | --- | --- |
${Object.values(GROUPS).map((g) => `| ${g.name} | ${g.base}× | ${g.setBonus}× |`).join('\n')}

## Jackpots

Each time the token lands on a jackpot square there is a fixed chance of winning that jackpot.

| Jackpot | Square | Value | Chance per landing |
| --- | --- | --- | --- |
${JACKPOT_LEVELS.map((l) => `| ${JACKPOTS[l].label.toUpperCase()} | ${JACKPOTS[l].property} | ${JACKPOTS[l].mult}× stake | ${(JACKPOTS[l].drawChance * 100).toFixed(1)}% |`).join('\n')}

At the default £10 stake: ${JACKPOT_LEVELS.map((l) => `${JACKPOTS[l].label} ${gbp(JACKPOTS[l].mult * 1000)}`).join(', ')}. Jackpot amounts scale with the stake and are fixed
multiples, not progressive pools: nothing accumulates between spins.

## Community Chest prizes

| Prize | Weight |
| --- | --- |
${CHEST_PRIZE_TABLE.map((p) => `| ${p.value.kind === 'cash' ? `${p.value.mult}× stake` : 'Double everything collected so far'} | ${p.weight} |`).join('\n')}

## Chance cards

| Card | Weight |
| --- | --- |
${CHANCE_TABLE.map((p) => `| ${p.value.kind === 'cash' ? `${p.value.mult}× stake: ${p.value.text}` : p.value.text} | ${p.weight} |`).join('\n')}

## OVERDRIVE (optional extra stake)

OVERDRIVE is off on every load. When it is on, each paid spin costs the base stake plus an extra stake of ${OD_STAKE_PERCENT}% of it.
The base reels, base pays and base features are not changed. Prizes below are multiples of the OVERDRIVE (extra) stake.

| Overlays on one spin | What happens |
| --- | --- |
| 0, 1 or 2 | Nothing extra |
| 3 | Surge: ${SURGE_PERMILLE[3] / 1000}× the OVERDRIVE stake |
| 4 | Surge: ${SURGE_PERMILLE[4] / 1000}× the OVERDRIVE stake |
| 5 | OVERDRIVE: POWER GRID |

Each reel has an independent ${(OVERLAY_CHANCE[0] * 100).toFixed(0)}% chance of an overlay.

### Power Grid

${PG_REACTORS} reactors of ${PG_SEGMENTS} segments each. You start with ${PG_PULSES} pulses; a pulse that charges anything restores ${PG_PULSES}. At most ${PG_MAX_PULSES} pulses.

| Pulse outcome (per open reactor) | Weight (of ${PG_WEIGHT_TOTAL}) | Segments |
| --- | --- | --- |
${PG_OUTCOMES.map((o) => `| ${o.id} | ${o.weight} | ${o.segments} |`).join('\n')}

* Cash awards: ${PG_CASH.map((c) => `${c.value}× (weight ${c.weight})`).join(', ')}.
* Multiplier steps: ${PG_MULT.map((m) => `+${m.value} (weight ${m.weight})`).join(', ')}.
* A full reactor pays its cash × (1 + multiplier steps) plus a core bonus of ${PG_CORE_BONUS}×. A reactor that is not full pays its cash only.
* All ${PG_REACTORS} reactors full adds ${PG_FULL_GRID}×. Power Grid pays at most ${PG_MAX_WIN}× the OVERDRIVE stake.
* Free spins and Power Grid rounds take no extra stake.

Exact and simulated return figures are in [OVERDRIVE.md](OVERDRIVE.md).

## Limits

* Stakes: ${STAKES.map((s) => gbp(s).replace('.00', '')).join(', ')}.
* Maximum win for one paid spin including every feature it starts: ${MAX_WIN_MULT.toLocaleString('en-GB')}× the stake.
`;
writeFileSync(new URL('../docs/PAYTABLE.md', import.meta.url), md);
console.log('written docs/PAYTABLE.md');
