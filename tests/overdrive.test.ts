import { describe, expect, it } from 'vitest';
import { START_BALANCE, STAKES } from '../src/engine/config';
import { analyseOverdrive } from '../src/engine/overdrive/analysis';
import {
  OD_STAKE_PERCENT,
  OVERLAY_CHANCE,
  PG_CASH,
  PG_CORE_BONUS,
  PG_FULL_GRID,
  PG_MAX_PULSES,
  PG_MAX_WIN,
  PG_MULT,
  PG_PULSES,
  PG_REACTORS,
  PG_SEGMENTS,
} from '../src/engine/overdrive/config';
import { drawOverlays, isPowerGrid, overlayCount, overlayCountDistribution, surgePay } from '../src/engine/overdrive/overlays';
import { playPowerGrid, reactorPrizeUnits, snapshotAfter, type PgScript, type ScriptedReactor } from '../src/engine/overdrive/powerGrid';
import { playOverdriveRound } from '../src/engine/overdrive/round';
import { OD_SCENARIOS } from '../src/engine/overdrive/scenarios';
import { overdriveStake, stakeBreakdown } from '../src/engine/overdrive/stake';
import { playRound } from '../src/engine/round';
import { SeededRng } from '../src/engine/rng';
import { Wallet } from '../src/engine/wallet';
import { simulateOverdrive, simulatePowerGrid } from '../src/sim/overdriveSim';

const one = (): ScriptedReactor => ({ outcome: 'one' });
const two = (): ScriptedReactor => ({ outcome: 'two' });
const none = (): ScriptedReactor => ({ outcome: 'none' });
const cash = (v: number): ScriptedReactor => ({ outcome: 'cash', cash: v });
const mult = (v: number): ScriptedReactor => ({ outcome: 'mult', mult: v });
const all = (r: ScriptedReactor) => [r, r, r, r, r];
const script = (...p: ScriptedReactor[][]): PgScript => ({ pulses: p });

describe('OVERDRIVE stake', () => {
  it('is the base stake plus an equal extra stake, in whole pence', () => {
    expect(OD_STAKE_PERCENT).toBe(100);
    for (const s of STAKES) {
      const b = stakeBreakdown(s, true);
      expect(b.base).toBe(s);
      expect(b.overdrive).toBe(overdriveStake(s));
      expect(b.total).toBe(b.base + b.overdrive);
      expect(Number.isInteger(b.total)).toBe(true);
    }
  });
  it('adds nothing when the mode is off', () => {
    expect(stakeBreakdown(1000, false)).toEqual({ base: 1000, overdrive: 0, total: 1000 });
  });
  it('is deducted exactly once and counted in the session statistics', () => {
    const w = new Wallet();
    const b = stakeBreakdown(1000, true);
    const id = w.begin(b.total, true, b.overdrive)!;
    expect(w.balance).toBe(START_BALANCE - 2000);
    expect(w.sessionStaked).toBe(2000);
    expect(w.sessionOdStaked).toBe(1000);
    expect(w.begin(b.total, true, b.overdrive)).toBeNull();
    expect(w.balance).toBe(START_BALANCE - 2000);
    w.credit(id, 300, true, false);
    w.credit(id, 500, true, true);
    expect(w.settle(id)).toBe(800);
    expect(w.sessionReturned).toBe(800);
    expect(w.sessionOdReturned).toBe(500);
    expect(w.sessionNet).toBe(-1200);
  });
  it('refuses a spin whose total the balance cannot cover, even if the base stake is affordable', () => {
    const w = new Wallet();
    expect(w.devSetBalance(1500)).toBe(true);
    const b = stakeBreakdown(1000, true);
    expect(w.canAfford(b.base)).toBe(true);
    expect(w.canAfford(b.total)).toBe(false);
    expect(w.begin(b.total, true, b.overdrive)).toBeNull();
    expect(w.balance).toBe(1500);
    expect(w.sessionStaked).toBe(0);
  });
  it('forced test rounds are excluded from statistics', () => {
    const w = new Wallet();
    const id = w.begin(2000, false, 1000)!;
    w.credit(id, 700, false, true);
    w.settle(id);
    expect(w.sessionStaked).toBe(0);
    expect(w.sessionOdStaked).toBe(0);
    expect(w.sessionReturned).toBe(0);
    expect(w.sessionOdReturned).toBe(0);
  });
  it('the developer balance setter cannot be used during a round', () => {
    const w = new Wallet();
    w.begin(1000);
    expect(w.devSetBalance(5)).toBe(false);
  });
  it('reset clears the OVERDRIVE statistics', () => {
    const w = new Wallet();
    const id = w.begin(2000, true, 1000)!;
    w.credit(id, 10, true, true);
    w.settle(id);
    w.reset();
    expect(w.sessionOdStaked + w.sessionOdReturned).toBe(0);
    expect(w.balance).toBe(START_BALANCE);
  });
});

describe('OVERDRIVE overlays', () => {
  it('uses 35% per reel, so five of five is 0.35^5', () => {
    expect(OVERLAY_CHANCE).toEqual([0.35, 0.35, 0.35, 0.35, 0.35]);
    const d = overlayCountDistribution();
    expect(d[5]).toBeCloseTo(0.0052521875, 12);
    expect(1 / d[5]).toBeCloseTo(190.4, 1);
    expect(d.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
  });
  it('simulated per-reel and count frequencies match, and reels are independent', () => {
    const rng = new SeededRng(99);
    const n = 400_000;
    const per = [0, 0, 0, 0, 0];
    const counts = new Array(6).fill(0) as number[];
    let both01 = 0;
    for (let i = 0; i < n; i++) {
      const o = drawOverlays(rng);
      o.forEach((x, k) => x && per[k]++);
      counts[overlayCount(o)]++;
      if (o[0] && o[1]) both01++;
    }
    for (const p of per) expect(Math.abs(p / n - 0.35)).toBeLessThan(0.004);
    overlayCountDistribution().forEach((p, k) => expect(Math.abs(counts[k] / n - p)).toBeLessThan(0.004));
    expect(Math.abs(both01 / n - 0.35 * 0.35)).toBeLessThan(0.004);
  });
  it('does not depend on what came before (no accumulation, no streak correction)', () => {
    const rng = new SeededRng(7);
    const n = 600_000;
    let afterZero = 0;
    let afterZeroHits = 0;
    let afterFive = 0;
    let afterFiveHits = 0;
    let prev = -1;
    for (let i = 0; i < n; i++) {
      const o = drawOverlays(rng);
      if (prev === 0) {
        afterZero++;
        if (o[0]) afterZeroHits++;
      }
      if (prev === 5) {
        afterFive++;
        if (isPowerGrid(o)) afterFiveHits++;
      }
      prev = overlayCount(o);
    }
    expect(Math.abs(afterZeroHits / afterZero - 0.35)).toBeLessThan(0.006);
    if (afterFive > 500) expect(Math.abs(afterFiveHits / afterFive - 0.0052521875)).toBeLessThan(0.006);
  });
  it('pays a surge only for three or four overlays, from the OVERDRIVE stake, in whole pence', () => {
    for (const s of [100, 1000, 7777]) {
      expect(surgePay(0, s)).toBe(0);
      expect(surgePay(1, s)).toBe(0);
      expect(surgePay(2, s)).toBe(0);
      expect(surgePay(3, s)).toBe(Math.round(s * 0.5));
      expect(surgePay(4, s)).toBe(Math.round(s * 4));
      expect(surgePay(5, s)).toBe(0);
    }
  });
  it('leaves the base game untouched: the same seed gives the same base round as without OVERDRIVE', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const a = playRound(new SeededRng(seed), 1000);
      const b = playOverdriveRound(new SeededRng(seed), 1000).base;
      expect(b).toEqual(a);
    }
  });
  it('rewards come from the extra stake and the base is still worked out on the base stake', () => {
    const r = playOverdriveRound(new SeededRng(3), 2000, { force: { overlays: [true, true, true, false, false] } });
    expect(r.baseStake).toBe(2000);
    expect(r.odStake).toBe(2000);
    expect(r.totalStake).toBe(4000);
    expect(r.surge).toBe(surgePay(3, 2000));
    expect(r.odWin).toBe(r.surge);
    expect(r.totalWin).toBe(r.base.totalWin + r.odWin);
    expect(r.powerGrid).toBeNull();
  });
  it('five overlays always start Power Grid, fewer never do', () => {
    for (let k = 0; k < 5; k++) {
      const o = [0, 1, 2, 3, 4].map((i) => i !== k);
      expect(playOverdriveRound(new SeededRng(1), 1000, { force: { overlays: o } }).powerGrid).toBeNull();
    }
    expect(playOverdriveRound(new SeededRng(1), 1000, { force: { overlays: [true, true, true, true, true] } }).powerGrid).not.toBeNull();
  });
});

describe('Power Grid rules', () => {
  const stake = 1000;
  it('ends after three pulses that charge nothing', () => {
    const r = playPowerGrid(new SeededRng(1), stake, script(all(none()), all(none()), all(none()), all(one())));
    expect(r.pulses).toHaveLength(PG_PULSES);
    expect(r.total).toBe(0);
    expect(r.reactors.every((x) => x.charge === 0)).toBe(true);
  });
  it('any charge restores the pulses', () => {
    const r = playPowerGrid(new SeededRng(1), stake, script(all(none()), [one(), none(), none(), none(), none()], all(none()), all(none()), all(none())));
    expect(r.pulses[0].pulsesLeftAfter).toBe(PG_PULSES - 1);
    expect(r.pulses[1].pulsesLeftAfter).toBe(PG_PULSES);
    expect(r.pulses).toHaveLength(2 + PG_PULSES);
  });
  it('the maximum number of pulses is fixed and never exceeded', () => {
    expect(PG_MAX_PULSES).toBe(12);
    const rng = new SeededRng(5);
    for (let i = 0; i < 20_000; i++) expect(playPowerGrid(rng, stake).pulses.length).toBeLessThanOrEqual(PG_MAX_PULSES);
  });
  it('charges by one or two segments, never beyond full, and a full reactor locks', () => {
    const r = playPowerGrid(
      new SeededRng(1),
      stake,
      script([two(), one(), two(), none(), one()], [two(), two(), two(), one(), one()], [two(), two(), two(), one(), one()], all(none()), all(none()), all(none())),
    );
    expect(r.reactors[0].charge).toBe(5);
    expect(r.reactors[0].full).toBe(true);
    expect(r.pulses[2].reactors[0].completed).toBe(true);
    expect(r.pulses[3].reactors[0].outcome).toBe('locked');
    expect(r.pulses[3].reactors[0].segments).toBe(0);
    for (const f of r.reactors) expect(f.charge).toBeLessThanOrEqual(PG_SEGMENTS);
  });
  it('cash and multiplier outcomes also add a charge segment', () => {
    const r = playPowerGrid(new SeededRng(1), stake, script([cash(2), mult(1), none(), none(), none()], all(none()), all(none()), all(none())));
    expect(r.reactors[0].charge).toBe(1);
    expect(r.reactors[1].charge).toBe(1);
  });
  it('a multiplier counts only on a full reactor, and the core bonus only when full', () => {
    expect(reactorPrizeUnits(10, 2, false)).toEqual({ applied: 1, prize: 10 });
    expect(reactorPrizeUnits(10, 2, true)).toEqual({ applied: 3, prize: 10 * 3 + PG_CORE_BONUS });
    expect(reactorPrizeUnits(0, 0, true).prize).toBe(PG_CORE_BONUS);
    const r = playPowerGrid(
      new SeededRng(1),
      stake,
      script([mult(3), mult(2), cash(5), none(), none()], [two(), two(), two(), none(), none()], [two(), two(), two(), none(), none()], all(none()), all(none()), all(none())),
    );
    expect(r.reactors[0].full).toBe(true);
    expect(r.reactors[0].applied).toBe(4);
    expect(r.reactors[3].full).toBe(false);
    expect(r.reactors[3].prize).toBe(0);
    // reactor 1 got mult 2 + 2 + 2 + 1 segments = 6 charge, so it is full as well; reactor 2 holds cash 5 x (1 + 0)
    expect(r.reactors[2].prize).toBe((5 + PG_CORE_BONUS) * stake);
  });
  it('awards the full-grid award exactly when every reactor is full', () => {
    const full = playPowerGrid(new SeededRng(1), stake, script(all(two()), all(two()), all(one())));
    expect(full.fullGrid).toBe(true);
    expect(full.fullGridAward).toBe(PG_FULL_GRID * stake);
    expect(full.fullGridPaid).toBe(PG_FULL_GRID * stake);
    expect(full.reactors.every((x) => x.paid === PG_CORE_BONUS * stake)).toBe(true);
    expect(full.total).toBe(5 * PG_CORE_BONUS * stake + PG_FULL_GRID * stake);
    const notFull = playPowerGrid(
      new SeededRng(1),
      stake,
      script([two(), two(), two(), two(), none()], [two(), two(), two(), two(), none()], [one(), one(), one(), one(), none()], all(none()), all(none()), all(none())),
    );
    expect(notFull.fullGrid).toBe(false);
    expect(notFull.fullGridAward).toBe(0);
  });
  it('the total is the sum of what each part is paid, whole pence, and never above the cap', () => {
    const rng = new SeededRng(2026);
    for (let i = 0; i < 60_000; i++) {
      const r = playPowerGrid(rng, stake);
      expect(r.reactors.reduce((n, x) => n + x.paid, 0) + r.fullGridPaid).toBe(r.total);
      expect(r.total).toBeLessThanOrEqual(PG_MAX_WIN * stake);
      expect(Number.isInteger(r.total)).toBe(true);
      for (const x of r.reactors) expect(x.paid).toBeGreaterThanOrEqual(0);
    }
  });
  it('the maximum-win cap cuts the full-grid award first and never pays above the cap', () => {
    const big = script(
      [cash(100), cash(100), cash(100), cash(100), cash(100)],
      [cash(100), cash(100), cash(100), cash(100), cash(100)],
      [mult(3), mult(3), mult(3), mult(3), mult(3)],
      [two(), two(), two(), two(), two()],
    );
    const r = playPowerGrid(new SeededRng(1), stake, big);
    expect(r.rawTotal).toBeGreaterThan(PG_MAX_WIN * stake);
    expect(r.capped).toBe(true);
    expect(r.total).toBe(PG_MAX_WIN * stake);
    expect(r.reactors.reduce((n, x) => n + x.paid, 0) + r.fullGridPaid).toBe(r.total);
  });
  it('is decided entirely by the engine: the same seed gives the same result and replay snapshots match the final state', () => {
    const a = playPowerGrid(new SeededRng(31337), stake);
    const b = playPowerGrid(new SeededRng(31337), stake);
    expect(a).toEqual(b);
    snapshotAfter(a, a.pulses.length).forEach((s, i) => {
      expect(s.charge).toBe(a.reactors[i].charge);
      expect(s.full).toBe(a.reactors[i].full);
    });
  });
  it('every developer scenario plays through the real engine', () => {
    for (const sc of OD_SCENARIOS) {
      const r = playOverdriveRound(new SeededRng(11), 1000, { force: { overlays: sc.overlays, grid: sc.grid } });
      expect(r.overlays).toEqual(sc.overlays);
      expect(Number.isInteger(r.totalWin)).toBe(true);
      expect(r.forced).not.toBeNull();
    }
  });
});

describe('OVERDRIVE mathematics', () => {
  it('the exact Power Grid expectation matches a large simulation', () => {
    const a = analyseOverdrive();
    const sim = simulatePowerGrid({ runs: 500_000, seed: 8675309 });
    expect(Math.abs(sim.units.mean - Math.min(a.pg.expectedUnits, PG_MAX_WIN))).toBeLessThan(sim.units.ci95 * 1.6 + 0.02);
    expect(Math.abs(sim.fullGrid / sim.runs - a.pg.fullGridProb)).toBeLessThan(0.002);
    expect(Math.abs(sim.pulses.mean - a.pg.expectedPulses)).toBeLessThan(0.02);
  }, 120_000);
  it('the combined return is about 96%, built from a distinct extra-stake return rather than a doubled base game', () => {
    // The base-game return is the simulated figure in docs/SIMULATION.md (96.25%, 95% interval +/- 0.24%).
    const BASE_RTP_DOCUMENTED = 0.9625;
    const a = analyseOverdrive();
    const combined = a.combinedRtp(BASE_RTP_DOCUMENTED);
    expect(combined).toBeGreaterThan(0.955);
    expect(combined).toBeLessThan(0.965);
    expect(a.overdriveRtp).toBeGreaterThan(0.9);
    expect(a.overdriveRtp).toBeLessThan(1);
    expect(a.surgeRtp + a.powerGridRtp).toBeCloseTo(a.overdriveRtp, 12);
  }, 120_000);
  it('a simulation of full paid spins agrees with the exact overlay distribution', () => {
    const s = simulateOverdrive({ spins: 300_000, seed: 424242 });
    expect(s.baseStaked).toBe(300_000 * 1000);
    expect(s.odStaked).toBe(300_000 * 1000);
    expect(s.combinedRtp).toBeGreaterThan(0.9);
    expect(s.combinedRtp).toBeLessThan(1.03);
    analyseOverdrive().overlayDist.forEach((p, k) => expect(Math.abs(s.overlayDist[k] / s.spins - p)).toBeLessThan(0.005));
  }, 120_000);
  it('configuration is made of positive whole numbers', () => {
    for (const c of PG_CASH) expect(Number.isInteger(c.value) && c.value > 0 && c.weight > 0).toBe(true);
    for (const m of PG_MULT) expect(Number.isInteger(m.value) && m.value > 0 && m.weight > 0).toBe(true);
    expect(PG_REACTORS).toBe(5);
  });
});
