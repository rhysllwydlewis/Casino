import {
  JACKPOTS,
  JACKPOT_LEVELS,
  MAX_TOUR_MULTIPLIER,
  MAX_TOUR_ROLLS,
  type JackpotLevel,
} from './config';
import {
  BOARD_SIZE,
  CHANCE_CARDS,
  CHEST_CARDS,
  DEVELOPMENT_REWARD,
  GROUPS,
  GROUP_MEMBERS,
  JAIL_SQUARE,
  PARKING_MIN,
  PARKING_RATE,
  RAIL_REWARD,
  SALARY_LAND,
  SALARY_PASS,
  SQUARES,
  UTILITY_PER_PIP,
  type CardDef,
  type GroupId,
} from './boardData';
import { pickWeighted, type Rng } from './rng';

export interface TourStamp {
  /** Running total won in the tour after this event (pence). */
  totalAfter: number;
  multAfter: number;
  rollsLeftAfter: number;
  potAfter: number;
}

export type TourEventBody =
  | { type: 'roll'; dice: [number, number]; from: number; to: number; passedGo: boolean }
  | { type: 'move'; from: number; to: number; reason: 'card' | 'jail'; passedGo: boolean }
  | { type: 'salary'; amount: number; landed: boolean }
  | { type: 'acquire'; square: number; amount: number }
  | { type: 'develop'; square: number; level: number; amount: number }
  | { type: 'rail'; square: number; owned: number; amount: number; fresh: boolean }
  | { type: 'utility'; square: number; owned: number; pips: number; amount: number; fresh: boolean }
  | { type: 'setBonus'; group: GroupId; amount: number }
  | { type: 'jackpotDraw'; square: number; level: JackpotLevel; hit: boolean; amount: number }
  | { type: 'card'; deck: 'chance' | 'chest'; card: CardDef; amount: number }
  | { type: 'multiplier'; value: number }
  | { type: 'extraRoll' }
  | { type: 'pot'; amount: number }
  | { type: 'nothing'; square: number };

export type TourEvent = TourEventBody & TourStamp;

export interface TourScript {
  /** Dice to use instead of random ones, consumed in order. */
  rolls?: [number, number][];
  /** Make the next landing on this square hit this jackpot level. */
  forceJackpot?: { square: number; level: JackpotLevel };
}

export interface TourResult {
  rollsAwarded: number;
  rollsTaken: number;
  events: TourEvent[];
  total: number;
  finalMultiplier: number;
  jackpots: { level: JackpotLevel; amount: number }[];
  jackpotTotal: number;
  owned: Record<number, number>;
}

/** Dice that move exactly `distance` squares (2..12). */
function diceFor(distance: number): [number, number] {
  const d = Math.max(2, Math.min(12, distance));
  const a = Math.min(6, d - 1);
  return [a, d - a];
}

/** Squares a scripted token may stop on while on its way somewhere: none of them draws a card or moves the token. */
const SAFE_STOP = new Set(['property', 'rail', 'utility', 'parking']);

/**
 * Build the shortest dice script that lands on `target` starting at `from`, stopping only on squares that do
 * not draw a card, tax the player or send the token to jail on the way.
 */
export function scriptTo(from: number, target: number): [number, number][] {
  const start = ((from % BOARD_SIZE) + BOARD_SIZE) % BOARD_SIZE;
  const prev = new Map<number, { from: number; step: number }>();
  const seen = new Set<number>([start]);
  let frontier = [start];
  let found = false;
  for (let depth = 0; depth < 12 && !found && frontier.length; depth++) {
    const next: number[] = [];
    for (const pos of frontier) {
      for (let step = 12; step >= 2; step--) {
        const to = (pos + step) % BOARD_SIZE;
        const ok = to === target || SAFE_STOP.has(SQUARES[to].kind);
        if (!ok) continue;
        if (to === target) {
          prev.set(-1, { from: pos, step });
          found = true;
          break;
        }
        if (seen.has(to)) continue;
        seen.add(to);
        prev.set(to, { from: pos, step });
        next.push(to);
      }
      if (found) break;
    }
    frontier = next;
  }
  const out: [number, number][] = [];
  if (!found) {
    let remaining = (target - start + BOARD_SIZE) % BOARD_SIZE;
    if (remaining < 2) remaining += BOARD_SIZE;
    while (remaining > 0) {
      const step = remaining <= 12 ? remaining : remaining === 13 ? 11 : 12;
      out.push(diceFor(step));
      remaining -= step;
    }
    return out;
  }
  let link = prev.get(-1)!;
  const steps: number[] = [link.step];
  while (link.from !== start) {
    link = prev.get(link.from)!;
    steps.push(link.step);
  }
  return steps.reverse().map(diceFor);
}

export function playTour(rng: Rng, stake: number, rollsAwarded: number, script?: TourScript): TourResult {
  const events: TourEvent[] = [];
  const owned: Record<number, number> = {}; // square -> development level (properties) or 0
  let pos = 0;
  let total = 0;
  let jackpotTotal = 0;
  let mult = 1;
  let pot = 0;
  let rollsLeft = rollsAwarded;
  let rollsTaken = 0;
  let rollsGranted = rollsAwarded;
  const jackpots: { level: JackpotLevel; amount: number }[] = [];
  const scripted = script?.rolls ? [...script.rolls] : [];
  let forced = script?.forceJackpot;

  const stamp = (): TourStamp => ({ totalAfter: total, multAfter: mult, rollsLeftAfter: rollsLeft, potAfter: pot });
  const push = (e: TourEventBody) => events.push({ ...e, ...stamp() } as TourEvent);
  const pay = (base: number, multiplied = true): number => {
    const amount = Math.round(base * stake * (multiplied ? mult : 1));
    total += amount;
    pot += Math.round(amount * PARKING_RATE);
    return amount;
  };

  const rollDie = () => rng.int(6) + 1;

  const ownedRail = () => SQUARES.filter((s) => s.kind === 'rail' && owned[s.index] !== undefined).length;
  const ownedUtil = () => SQUARES.filter((s) => s.kind === 'utility' && owned[s.index] !== undefined).length;

  const checkSet = (group: GroupId) => {
    const members = GROUP_MEMBERS[group];
    if (members.every((m) => owned[m] !== undefined)) {
      const amount = pay(GROUPS[group].setBonus);
      push({ type: 'setBonus', group, amount });
    }
  };

  const advanceTo = (target: number, reason: 'card' | 'jail', depth: number, dice: number) => {
    const from = pos;
    const passes = reason === 'card' && target !== 0 && target < from;
    pos = target;
    push({ type: 'move', from, to: target, reason, passedGo: passes });
    if (passes) {
      const amount = pay(SALARY_PASS);
      push({ type: 'salary', amount, landed: false });
    }
    if (reason === 'card') land(depth + 1, dice);
  };

  const drawCard = (deck: 'chance' | 'chest', depth: number, dice: number) => {
    const table = deck === 'chance' ? CHANCE_CARDS : CHEST_CARDS;
    const card = pickWeighted(
      rng,
      table.map((c) => ({ weight: c.weight, value: c })),
    );
    let amount = 0;
    if (card.kind === 'cash') amount = pay(card.mult ?? 0);
    push({ type: 'card', deck, card, amount });
    if (card.kind === 'multPlus') {
      mult = Math.min(MAX_TOUR_MULTIPLIER, mult + 1);
      push({ type: 'multiplier', value: mult });
    } else if (card.kind === 'multDouble') {
      mult = Math.min(MAX_TOUR_MULTIPLIER, mult * 2);
      push({ type: 'multiplier', value: mult });
    } else if (card.kind === 'extraRoll') {
      if (rollsGranted < MAX_TOUR_ROLLS) {
        rollsLeft += 1;
        rollsGranted += 1;
      }
      push({ type: 'extraRoll' });
    } else if (card.kind === 'advance') {
      advanceTo(card.target ?? 0, 'card', depth, dice);
    } else if (card.kind === 'jail') {
      advanceTo(JAIL_SQUARE, 'jail', depth, dice);
    }
  };

  const jackpotDraw = (square: number) => {
    const level = JACKPOT_LEVELS.find((l) => JACKPOTS[l].square === square);
    if (!level) return;
    let hit: boolean;
    if (forced && forced.square === square) {
      hit = true;
      if (forced.level !== level) hit = false;
      forced = undefined;
    } else {
      hit = rng.next() < JACKPOTS[level].drawChance;
    }
    let amount = 0;
    if (hit) {
      amount = Math.round(JACKPOTS[level].mult * stake);
      total += amount;
      jackpotTotal += amount;
      jackpots.push({ level, amount });
    }
    push({ type: 'jackpotDraw', square, level, hit, amount });
  };

  function land(depth: number, dice: number) {
    const sq = SQUARES[pos];
    if (depth > 3) return;
    switch (sq.kind) {
      case 'go': {
        const amount = pay(SALARY_LAND);
        mult = Math.min(MAX_TOUR_MULTIPLIER, mult + 1);
        push({ type: 'salary', amount, landed: true });
        push({ type: 'multiplier', value: mult });
        break;
      }
      case 'property': {
        const group = GROUPS[sq.group!];
        const level = owned[sq.index];
        if (level === undefined) {
          owned[sq.index] = 0;
          const amount = pay(group.base * DEVELOPMENT_REWARD[0]);
          push({ type: 'acquire', square: sq.index, amount });
          checkSet(sq.group!);
        } else {
          const next = Math.min(5, level + 1);
          owned[sq.index] = next;
          const amount = pay(group.base * DEVELOPMENT_REWARD[next]);
          push({ type: 'develop', square: sq.index, level: next, amount });
        }
        jackpotDraw(sq.index);
        break;
      }
      case 'rail': {
        const fresh = owned[sq.index] === undefined;
        owned[sq.index] = 0;
        const n = ownedRail();
        const amount = pay(RAIL_REWARD[n - 1]);
        push({ type: 'rail', square: sq.index, owned: n, amount, fresh });
        break;
      }
      case 'utility': {
        const fresh = owned[sq.index] === undefined;
        owned[sq.index] = 0;
        const n = ownedUtil();
        const amount = pay(dice * UTILITY_PER_PIP * n);
        push({ type: 'utility', square: sq.index, owned: n, pips: dice, amount, fresh });
        break;
      }
      case 'chance':
        drawCard('chance', depth, dice);
        break;
      case 'chest':
        drawCard('chest', depth, dice);
        break;
      case 'parking': {
        const amount = Math.max(pot, Math.round(PARKING_MIN * stake));
        total += amount;
        pot = 0;
        push({ type: 'pot', amount });
        break;
      }
      case 'gotojail':
        advanceTo(JAIL_SQUARE, 'jail', depth, dice);
        break;
      default:
        push({ type: 'nothing', square: sq.index });
    }
  }

  while (rollsLeft > 0 && rollsTaken < MAX_TOUR_ROLLS) {
    rollsLeft -= 1;
    rollsTaken += 1;
    const dice: [number, number] = scripted.length ? scripted.shift()! : [rollDie(), rollDie()];
    const steps = dice[0] + dice[1];
    const from = pos;
    const raw = from + steps;
    const to = raw % BOARD_SIZE;
    const passedGo = raw >= BOARD_SIZE && to !== 0;
    pos = to;
    push({ type: 'roll', dice, from, to, passedGo });
    if (passedGo) {
      const amount = pay(SALARY_PASS);
      push({ type: 'salary', amount, landed: false });
    }
    land(0, steps);
  }

  return {
    rollsAwarded,
    rollsTaken,
    events,
    total,
    finalMultiplier: mult,
    jackpots,
    jackpotTotal,
    owned,
  };
}
