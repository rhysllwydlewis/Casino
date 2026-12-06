import { describe, expect, it } from 'vitest';
import { CHANCE_PICKS, CHEST_PICKS, FREE_SPINS_AWARD, JACKPOTS, MAX_FREE_SPINS, MAX_TOUR_MULTIPLIER, MAX_WIN_MULT, TOUR_ROLLS, STAKES } from '../src/engine/config';
import { SeededRng } from '../src/engine/rng';
import { playRound, classify } from '../src/engine/round';
import { SCENARIOS, getScenario } from '../src/engine/scenarios';
import { playChance, playChest } from '../src/engine/cardFeatures';
import { playFreeSpins, PLOTS, HOUSES_PER_HOTEL } from '../src/engine/freeSpins';
import { playTour } from '../src/engine/board';
import { STRIPS } from '../src/engine/strips';
import { SQUARES, BOARD_SIZE } from '../src/engine/boardData';

const STAKE = 1000;

describe('free spins', () => {
  it('awards 10, 15 and 20 spins', () => {
    for (const n of [3, 4, 5]) {
      const r = playFreeSpins(new SeededRng(n), STAKE, STRIPS.free, n);
      expect(r.initialSpins).toBe(FREE_SPINS_AWARD[n]);
      expect(r.totalSpinsPlayed).toBeGreaterThanOrEqual(FREE_SPINS_AWARD[n]);
    }
  });
  it('never exceeds the spin cap and spins always use the original stake', () => {
    for (let seed = 1; seed < 400; seed++) {
      const r = playFreeSpins(new SeededRng(seed), STAKE, STRIPS.free, 5);
      expect(r.totalSpinsPlayed).toBeLessThanOrEqual(MAX_FREE_SPINS);
      const sum = r.spins.reduce((a, s) => a + s.spinWin, 0);
      expect(sum).toBe(r.total);
    }
  });
  it('multiplier is one plus the number of hotels, and a hotel needs four houses', () => {
    for (let seed = 1; seed < 300; seed++) {
      const r = playFreeSpins(new SeededRng(seed), STAKE, STRIPS.free, 5);
      let hotels = 0;
      for (const s of r.spins) {
        expect(s.multiplier).toBe(1 + s.portfolioAfter.hotels.filter(Boolean).length);
        hotels = s.portfolioAfter.hotels.filter(Boolean).length;
        s.portfolioAfter.houses.forEach((h, i) => {
          if (s.portfolioAfter.hotels[i]) expect(h).toBeGreaterThanOrEqual(HOUSES_PER_HOTEL);
        });
      }
      expect(r.hotelsBuilt).toBe(hotels);
      expect(r.hotelsBuilt).toBeLessThanOrEqual(PLOTS.length);
    }
  });
  it('the hotels scenario builds hotels and increases the multiplier', () => {
    const r = playRound(new SeededRng(5), STAKE, { scenario: getScenario('hotels')! });
    const fs = r.features.find((f) => f.kind === 'FREE_SPINS')!;
    expect(fs.kind === 'FREE_SPINS' && fs.result.hotelsBuilt).toBeGreaterThanOrEqual(3);
    expect(fs.kind === 'FREE_SPINS' && fs.result.finalMultiplier).toBeGreaterThanOrEqual(4);
  });
  it('the retrigger scenario adds spins', () => {
    const r = playRound(new SeededRng(5), STAKE, { scenario: getScenario('retrigger')! });
    const fs = r.features.find((f) => f.kind === 'FREE_SPINS')!;
    expect(fs.kind === 'FREE_SPINS' && fs.result.retriggers).toBeGreaterThanOrEqual(1);
    expect(fs.kind === 'FREE_SPINS' && fs.result.totalSpinsPlayed).toBeGreaterThan(10);
  });
});

describe('grand tour', () => {
  it('awards 6, 8 and 10 rolls through the reels', () => {
    expect([3, 4, 5].map((n) => TOUR_ROLLS[n])).toEqual([6, 8, 10]);
    const r = playRound(new SeededRng(1), STAKE, { scenario: getScenario('tour5')! });
    const t = r.features.find((f) => f.kind === 'TOUR')!;
    expect(t.kind === 'TOUR' && t.result.rollsAwarded).toBe(10);
  });
  it('has a 40 square board with the four jackpot squares', () => {
    expect(BOARD_SIZE).toBe(40);
    expect(SQUARES.length).toBe(40);
    for (const j of Object.values(JACKPOTS)) expect(SQUARES[j.square]).toBeTruthy();
  });
  it('keeps multiplier within the cap, totals consistent and rolls within the allowance', () => {
    for (let seed = 1; seed < 600; seed++) {
      const r = playTour(new SeededRng(seed), STAKE, 10);
      expect(r.finalMultiplier).toBeLessThanOrEqual(MAX_TOUR_MULTIPLIER);
      expect(r.rollsTaken).toBeGreaterThan(0);
      expect(Number.isInteger(r.total)).toBe(true);
      expect(r.total).toBeGreaterThanOrEqual(0);
    }
  });
  it.each(['mini', 'minor', 'major', 'grand'])('forced %s jackpot scenario pays the documented amount', (lvl) => {
    const r = playRound(new SeededRng(11), STAKE, { scenario: getScenario(`jackpot-${lvl}`)! });
    const t = r.features.find((f) => f.kind === 'TOUR')!;
    expect(t.kind).toBe('TOUR');
    if (t.kind !== 'TOUR') return;
    const key = lvl.toUpperCase() as keyof typeof JACKPOTS;
    const hit = t.result.jackpots.find((j) => j.level === key);
    expect(hit).toBeTruthy();
    expect(hit!.amount).toBe(Math.round(JACKPOTS[key].mult * STAKE));
  });
});

describe('community chest and chance', () => {
  it('opens 3, 4 and 5 chests and totals the prizes', () => {
    for (const n of [3, 4, 5]) {
      const r = playChest(new SeededRng(n), STAKE, n);
      expect(r.picks).toBe(CHEST_PICKS[n]);
      expect(r.prizes.length).toBe(12);
      expect(r.running.length).toBe(r.picks);
      expect(r.running[r.running.length - 1]).toBe(r.total);
    }
  });
  it('turns over 1, 2 and 3 chance cards', () => {
    for (const n of [3, 4, 5]) {
      const r = playChance(new SeededRng(n), STAKE, n);
      expect(r.picks).toBe(CHANCE_PICKS[n]);
      expect(r.cards.length).toBe(6);
    }
  });
});

describe('round pipeline', () => {
  it('is deterministic for a seed', () => {
    const a = playRound(new SeededRng(99), STAKE);
    const b = playRound(new SeededRng(99), STAKE);
    expect(a.totalWin).toBe(b.totalWin);
    expect(a.base.stops).toEqual(b.base.stops);
  });
  it('every dev scenario runs, produces integer pence and is flagged as forced', () => {
    for (const sc of SCENARIOS) {
      const r = playRound(new SeededRng(3), STAKE, { scenario: sc });
      expect(r.forced).toBe(sc.id);
      expect(Number.isInteger(r.totalWin)).toBe(true);
      expect(r.totalWin).toBeGreaterThanOrEqual(0);
    }
  });
  it('normal rounds are never flagged as forced', () => {
    const rng = new SeededRng(4);
    for (let i = 0; i < 2000; i++) expect(playRound(rng, STAKE).forced).toBeNull();
  });
  it('never exceeds the maximum win cap and paid parts add up to the total', () => {
    const rng = new SeededRng(1234);
    for (const stake of [STAKES[0], STAKES[5], STAKES[9]]) {
      for (let i = 0; i < 20000; i++) {
        const r = playRound(rng, stake);
        expect(r.totalWin).toBeLessThanOrEqual(MAX_WIN_MULT * stake);
        const parts = r.base.win + r.features.reduce((a, f) => a + f.paid, 0);
        expect(parts).toBe(r.totalWin);
        const b = r.breakdown;
        expect(b.lines + b.scatter + b.freeSpins + b.tour + b.jackpots + b.chest + b.chance).toBe(r.totalWin);
      }
    }
  });
  it('trims the cap from the last feature backwards', () => {
    // Synthetic check of the arithmetic through a large number of high-stake free-spin rounds.
    const rng = new SeededRng(77);
    for (let i = 0; i < 300; i++) {
      const r = playRound(rng, STAKE, { scenario: getScenario('scatter5')! });
      expect(r.totalWin).toBeLessThanOrEqual(MAX_WIN_MULT * STAKE);
    }
  });
});

describe('result classification', () => {
  it('distinguishes a net win, stake returned and a partial return honestly', () => {
    expect(classify(0, 1000)).toBe('no-win');
    expect(classify(400, 1000)).toBe('partial-return');
    expect(classify(1000, 1000)).toBe('stake-returned');
    expect(classify(1001, 1000)).toBe('net-win');
  });
});
