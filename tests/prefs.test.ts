import { describe, expect, it } from 'vitest';
import { DEFAULT_PREFS, formatDuration, reminderDue, sanitizePrefs } from '../src/game/prefs';

describe('sanitizePrefs', () => {
  it('returns the defaults for nothing, junk or the wrong type', () => {
    for (const raw of [null, undefined, 'x', 7, [], true]) expect(sanitizePrefs(raw)).toEqual(DEFAULT_PREFS);
  });

  it('keeps valid values', () => {
    const p = sanitizePrefs({
      master: 0.3,
      music: false,
      sfx: false,
      muted: true,
      turbo: true,
      auto: { spins: 25, stopOnFeature: false, stopOnWinX: 10, lossLimit: 50000 },
      reminderMins: 30,
    });
    expect(p).toEqual({
      master: 0.3,
      music: false,
      sfx: false,
      muted: true,
      turbo: true,
      auto: { spins: 25, stopOnFeature: false, stopOnWinX: 10, lossLimit: 50000 },
      reminderMins: 30,
    });
  });

  it('clamps volume and rejects values that are not on offer', () => {
    expect(sanitizePrefs({ master: 9 }).master).toBe(1);
    expect(sanitizePrefs({ master: -2 }).master).toBe(0);
    expect(sanitizePrefs({ master: NaN }).master).toBe(DEFAULT_PREFS.master);
    const p = sanitizePrefs({ auto: { spins: 7, stopOnWinX: 3, lossLimit: 1 }, reminderMins: 5 });
    expect(p.auto.spins).toBe(DEFAULT_PREFS.auto.spins);
    expect(p.auto.stopOnWinX).toBe(DEFAULT_PREFS.auto.stopOnWinX);
    expect(p.auto.lossLimit).toBe(DEFAULT_PREFS.auto.lossLimit);
    expect(p.reminderMins).toBe(DEFAULT_PREFS.reminderMins);
  });

  it('never carries a balance or session figures', () => {
    const p = sanitizePrefs({ balance: 99999999, sessionNet: 5, rounds: 10 }) as unknown as Record<string, unknown>;
    expect(p.balance).toBeUndefined();
    expect(p.sessionNet).toBeUndefined();
    expect(p.rounds).toBeUndefined();
  });

  it('does not share the default autoplay object', () => {
    const a = sanitizePrefs(null);
    a.auto.spins = 100;
    expect(DEFAULT_PREFS.auto.spins).not.toBe(100);
  });
});

describe('reminderDue', () => {
  it('is never due when off', () => expect(reminderDue(9e12, 0, 0)).toBe(false));
  it('is due once the interval has passed', () => {
    expect(reminderDue(59 * 60_000, 0, 60)).toBe(false);
    expect(reminderDue(60 * 60_000, 0, 60)).toBe(true);
    expect(reminderDue(20 * 60_000, 5 * 60_000, 15)).toBe(true);
  });
});

describe('formatDuration', () => {
  it('reads naturally', () => {
    expect(formatDuration(20_000)).toBe('under a minute');
    expect(formatDuration(60_000)).toBe('1 minute');
    expect(formatDuration(12 * 60_000)).toBe('12 minutes');
    expect(formatDuration(60 * 60_000)).toBe('1 hour');
    expect(formatDuration(65 * 60_000)).toBe('1 hour 5 minutes');
    expect(formatDuration(125 * 60_000)).toBe('2 hours 5 minutes');
  });
});
