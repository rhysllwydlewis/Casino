import { describe, expect, it } from 'vitest';
import { DEFAULT_AUTO, shouldStopAuto, type AutoConfig, type AutoContext, type AutoRound } from '../src/game/autoplay';

const round = (o: Partial<AutoRound> = {}): AutoRound => ({ totalWin: 0, stake: 1000, featureCount: 0, capped: false, ...o });
const ctx = (o: Partial<AutoContext> = {}): AutoContext => ({ played: 1, balance: 990_000, startBalance: 1_000_000, canAffordNext: true, ...o });
const cfg = (o: Partial<AutoConfig> = {}): AutoConfig => ({ ...DEFAULT_AUTO, ...o });

describe('autoplay rules', () => {
  it('carries on after an ordinary round', () => {
    expect(shouldStopAuto(cfg(), round(), ctx())).toBeNull();
    expect(shouldStopAuto(cfg(), round({ totalWin: 2500 }), ctx())).toBeNull();
  });

  it('stops when a feature starts, unless told not to', () => {
    expect(shouldStopAuto(cfg(), round({ featureCount: 1 }), ctx())).toMatch(/feature/);
    expect(shouldStopAuto(cfg({ stopOnFeature: false }), round({ featureCount: 1 }), ctx())).toBeNull();
  });

  it('stops on a single big win at exactly the threshold', () => {
    expect(shouldStopAuto(cfg({ stopOnWinX: 50 }), round({ totalWin: 49_999 }), ctx())).toBeNull();
    expect(shouldStopAuto(cfg({ stopOnWinX: 50 }), round({ totalWin: 50_000 }), ctx())).toMatch(/big win/);
    expect(shouldStopAuto(cfg({ stopOnWinX: 0 }), round({ totalWin: 900_000 }), ctx())).toBeNull();
  });

  it('always stops at the maximum win', () => {
    expect(shouldStopAuto(cfg({ stopOnFeature: false, stopOnWinX: 0 }), round({ capped: true }), ctx())).toMatch(/maximum/);
  });

  it('stops when the loss limit is reached, counted from where autoplay started', () => {
    const c = cfg({ lossLimit: 10_000 });
    expect(shouldStopAuto(c, round(), ctx({ balance: 990_001 }))).toBeNull();
    expect(shouldStopAuto(c, round(), ctx({ balance: 990_000 }))).toMatch(/loss limit/);
    expect(shouldStopAuto(cfg({ lossLimit: 0 }), round(), ctx({ balance: 1 }))).toBeNull();
  });

  it('stops when the next stake cannot be afforded', () => {
    expect(shouldStopAuto(cfg(), round(), ctx({ canAffordNext: false }))).toMatch(/balance too low/);
  });

  it('finishes after the chosen number of spins', () => {
    const c = cfg({ spins: 10 });
    expect(shouldStopAuto(c, round(), ctx({ played: 9 }))).toBeNull();
    expect(shouldStopAuto(c, round(), ctx({ played: 10 }))).toMatch(/finished/);
    expect(shouldStopAuto(cfg({ spins: 0 }), round(), ctx({ played: 10_000 }))).toBeNull();
  });
});
