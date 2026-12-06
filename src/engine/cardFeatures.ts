import { CHANCE_CARD_COUNT, CHANCE_PICKS, CHEST_COUNT, CHEST_PICKS } from './config';
import { pickWeighted, type Rng } from './rng';

// ----------------------------------------------------------------------------------------------------------
// Community Chest: the prizes behind the chests are drawn when the feature starts. Which chest the player
// clicks never changes the outcome; the player simply reveals the prizes in the order they were drawn.
// ----------------------------------------------------------------------------------------------------------
export type ChestPrize = { kind: 'cash'; mult: number } | { kind: 'double' };

export const CHEST_PRIZE_TABLE: { weight: number; value: ChestPrize }[] = [
  { weight: 30, value: { kind: 'cash', mult: 1 } },
  { weight: 24, value: { kind: 'cash', mult: 2 } },
  { weight: 18, value: { kind: 'cash', mult: 3 } },
  { weight: 12, value: { kind: 'cash', mult: 5 } },
  { weight: 8, value: { kind: 'cash', mult: 8 } },
  { weight: 5, value: { kind: 'cash', mult: 12 } },
  { weight: 2, value: { kind: 'cash', mult: 20 } },
  { weight: 1, value: { kind: 'cash', mult: 50 } },
  { weight: 4, value: { kind: 'double' } },
];

export interface ChestResult {
  picks: number;
  /** All twelve chests' contents, in reveal order. The first `picks` are the player's prizes. */
  prizes: ChestPrize[];
  /** Running total after each of the player's picks (pence). */
  running: number[];
  total: number;
}

export function playChest(rng: Rng, stake: number, triggerCount: number): ChestResult {
  const picks = CHEST_PICKS[Math.min(triggerCount, 5)] ?? 3;
  const prizes: ChestPrize[] = [];
  for (let i = 0; i < CHEST_COUNT; i++) prizes.push(pickWeighted(rng, CHEST_PRIZE_TABLE));
  let total = 0;
  const running: number[] = [];
  for (let i = 0; i < picks; i++) {
    const p = prizes[i];
    if (p.kind === 'cash') total += Math.round(p.mult * stake);
    else total *= 2;
    running.push(total);
  }
  return { picks, prizes, running, total };
}

// ----------------------------------------------------------------------------------------------------------
// Chance cards: six face-down cards, the player turns over 1, 2 or 3 of them depending on the symbol count.
// ----------------------------------------------------------------------------------------------------------
export type ChanceCard =
  | { kind: 'cash'; mult: number; text: string }
  | { kind: 'tour'; rolls: number; text: string }
  | { kind: 'freeSpins'; spins: number; text: string };

export const CHANCE_TABLE: { weight: number; value: ChanceCard }[] = [
  { weight: 30, value: { kind: 'cash', mult: 3, text: 'Bank pays you a dividend' } },
  { weight: 25, value: { kind: 'cash', mult: 5, text: 'You win a crossword competition' } },
  { weight: 18, value: { kind: 'cash', mult: 10, text: 'Your building loan matures' } },
  { weight: 10, value: { kind: 'cash', mult: 20, text: 'Sale of stock' } },
  { weight: 3, value: { kind: 'cash', mult: 50, text: 'Bank error in your favour' } },
  { weight: 3, value: { kind: 'tour', rolls: 5, text: 'Advance to GO: a five-roll Grand Tour' } },
  { weight: 2, value: { kind: 'freeSpins', spins: 6, text: 'Grand Opera night: six free spins' } },
];

export interface ChanceResult {
  picks: number;
  cards: ChanceCard[];
  total: number;
  /** Follow-up features unlocked by the revealed cards. */
  followUps: ChanceCard[];
}

export function playChance(rng: Rng, stake: number, triggerCount: number): ChanceResult {
  const picks = CHANCE_PICKS[Math.min(triggerCount, 5)] ?? 1;
  const cards: ChanceCard[] = [];
  for (let i = 0; i < CHANCE_CARD_COUNT; i++) cards.push(pickWeighted(rng, CHANCE_TABLE));
  let total = 0;
  const followUps: ChanceCard[] = [];
  for (let i = 0; i < picks; i++) {
    const c = cards[i];
    if (c.kind === 'cash') total += Math.round(c.mult * stake);
    else followUps.push(c);
  }
  return { picks, cards, total, followUps };
}
