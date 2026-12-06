import { describe, expect, it } from 'vitest';
import { START_BALANCE } from '../src/engine/config';
import { Wallet } from '../src/engine/wallet';

describe('wallet', () => {
  it('starts at £10,000 of fictional credit', () => {
    expect(START_BALANCE).toBe(1_000_000);
    expect(new Wallet().balance).toBe(1_000_000);
  });
  it('charges the stake once and cannot open a second round', () => {
    const w = new Wallet();
    const id = w.begin(1000)!;
    expect(id).not.toBeNull();
    expect(w.balance).toBe(START_BALANCE - 1000);
    expect(w.begin(1000)).toBeNull();
    expect(w.balance).toBe(START_BALANCE - 1000);
  });
  it('credits and settles a round exactly once', () => {
    const w = new Wallet();
    const id = w.begin(1000)!;
    expect(w.credit(id, 500)).toBe(true);
    expect(w.credit(id, 250)).toBe(true);
    expect(w.settle(id)).toBe(750);
    expect(w.settle(id)).toBeNull();
    expect(w.credit(id, 999)).toBe(false);
    expect(w.balance).toBe(START_BALANCE - 1000 + 750);
    expect(w.sessionNet).toBe(-250);
  });
  it('refuses a stake the balance cannot cover and non-integer stakes', () => {
    const w = new Wallet();
    expect(w.canAfford(START_BALANCE + 1)).toBe(false);
    expect(w.begin(START_BALANCE + 1)).toBeNull();
    expect(w.begin(10.5)).toBeNull();
    expect(w.begin(-5)).toBeNull();
    expect(w.balance).toBe(START_BALANCE);
  });
  it('can spend the balance to exactly zero but not below', () => {
    const w = new Wallet();
    const id = w.begin(START_BALANCE)!;
    expect(w.balance).toBe(0);
    w.settle(id);
    expect(w.begin(100)).toBeNull();
    expect(w.balance).toBe(0);
  });
  it('forced test rounds are excluded from session statistics', () => {
    const w = new Wallet();
    const id = w.begin(1000, false)!;
    w.credit(id, 5000, false);
    w.settle(id);
    expect(w.sessionStaked).toBe(0);
    expect(w.sessionReturned).toBe(0);
    expect(w.roundsPlayed).toBe(0);
    expect(w.balance).toBe(START_BALANCE + 4000);
  });
  it('reset restores the opening balance even in the middle of a round', () => {
    const w = new Wallet();
    const id = w.begin(5000)!;
    w.credit(id, 100);
    w.reset();
    expect(w.balance).toBe(START_BALANCE);
    expect(w.activeRound).toBeNull();
    expect(w.sessionStaked).toBe(0);
    expect(w.settle(id)).toBeNull();
    expect(w.credit(id, 100)).toBe(false);
    expect(w.balance).toBe(START_BALANCE);
  });
});
