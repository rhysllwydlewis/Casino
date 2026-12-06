import type { SymbolId } from './config';
import type { FsScript } from './freeSpins';
import { scriptTo, type TourScript } from './board';
import { JACKPOTS, type JackpotLevel } from './config';

export type Inject = [reel: number, row: number, symbol: SymbolId][];

/**
 * Developer test scenarios. A forced round is clearly flagged, uses the same payout code as a normal round,
 * and is excluded from every statistic and from the RTP simulation.
 */
export interface Scenario {
  id: string;
  label: string;
  group: 'Line wins' | 'Scatter and free spins' | 'Bonus games' | 'Jackpots';
  inject: Inject;
  fs?: FsScript;
  tour?: TourScript;
  /** Replace special symbols in the random base grid first, so that only the injected ones are present. */
  sanitize?: boolean;
}

const row = (r: number, sym: SymbolId, from = 0, to = 4): Inject => {
  const out: Inject = [];
  for (let i = from; i <= to; i++) out.push([i, r, sym]);
  return out;
};
const scatters = (n: number): Inject =>
  ([[0, 0, 'SCATTER'], [2, 1, 'SCATTER'], [4, 2, 'SCATTER'], [1, 2, 'SCATTER'], [3, 0, 'SCATTER']] as Inject).slice(0, n);
const syms = (s: SymbolId, n: number): Inject =>
  ([[0, 1, s], [2, 0, s], [4, 1, s], [1, 2, s], [3, 1, s]] as Inject).slice(0, n);

const houseSpin: Inject = [
  [0, 0, 'HOUSES'],
  [1, 2, 'HOUSES'],
  [2, 0, 'HOUSES'],
  [3, 2, 'HOUSES'],
];

function jackpotScenario(level: JackpotLevel): Scenario {
  const j = JACKPOTS[level];
  return {
    id: `jackpot-${level.toLowerCase()}`,
    label: `${j.label} jackpot (${j.property})`,
    group: 'Jackpots',
    inject: syms('JACKPOT', 3),
    sanitize: true,
    tour: { rolls: scriptTo(0, j.square), forceJackpot: { square: j.square, level } },
  };
}

export const SCENARIOS: Scenario[] = [
  { id: 'line3', label: 'Three of a kind', group: 'Line wins', sanitize: true, inject: [[0, 1, 'HOTEL'], [1, 1, 'HOTEL'], [2, 1, 'HOTEL']] },
  { id: 'wild-line', label: 'Wild substitution', group: 'Line wins', sanitize: true, inject: [[0, 0, 'KEY'], [1, 0, 'WILD'], [2, 0, 'KEY'], [3, 0, 'WILD'], [4, 0, 'KEY']] },
  { id: 'multi-line', label: 'Multiple lines', group: 'Line wins', sanitize: true, inject: [...row(0, 'ACE'), ...row(1, 'KING'), ...row(2, 'QUEEN')] },
  { id: 'big-win', label: 'Big win (three lines)', group: 'Line wins', sanitize: true, inject: [...row(1, 'TYCOON'), ...row(0, 'HOTEL'), ...row(2, 'VAULT')] },
  { id: 'epic-win', label: 'Epic win (full screen)', group: 'Line wins', sanitize: true, inject: [...row(0, 'TYCOON'), ...row(1, 'TYCOON'), ...row(2, 'TYCOON')] },
  { id: 'scatter3', label: '3 scatters: 10 free spins', group: 'Scatter and free spins', sanitize: true, inject: scatters(3) },
  { id: 'scatter4', label: '4 scatters: 15 free spins', group: 'Scatter and free spins', sanitize: true, inject: scatters(4) },
  { id: 'scatter5', label: '5 scatters: 20 free spins', group: 'Scatter and free spins', sanitize: true, inject: scatters(5) },
  {
    id: 'retrigger',
    label: 'Free spins with a retrigger',
    group: 'Scatter and free spins',
    sanitize: true,
    inject: scatters(3),
    fs: { inject: { 1: scatters(3) } },
  },
  {
    id: 'hotels',
    label: 'Free spins: build hotels',
    group: 'Scatter and free spins',
    sanitize: true,
    inject: scatters(3),
    fs: { inject: { 0: houseSpin, 1: houseSpin, 2: houseSpin, 3: houseSpin, 4: houseSpin } },
  },
  { id: 'tour3', label: 'Grand Tour (3 symbols)', group: 'Bonus games', sanitize: true, inject: syms('JACKPOT', 3) },
  { id: 'tour5', label: 'Grand Tour (5 symbols)', group: 'Bonus games', sanitize: true, inject: syms('JACKPOT', 5) },
  { id: 'chest3', label: 'Community Chest (3)', group: 'Bonus games', sanitize: true, inject: syms('CHEST', 3) },
  { id: 'chest5', label: 'Community Chest (5)', group: 'Bonus games', sanitize: true, inject: syms('CHEST', 5) },
  { id: 'chance3', label: 'Chance cards (3)', group: 'Bonus games', sanitize: true, inject: syms('CHANCE', 3) },
  { id: 'chance5', label: 'Chance cards (5)', group: 'Bonus games', sanitize: true, inject: syms('CHANCE', 5) },
  jackpotScenario('MINI'),
  jackpotScenario('MINOR'),
  jackpotScenario('MAJOR'),
  jackpotScenario('GRAND'),
];

export function getScenario(id: string): Scenario | undefined {
  return SCENARIOS.find((s) => s.id === id);
}
