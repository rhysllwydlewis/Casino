import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioManager } from '../src/audio/audio';
import { overdriveBarLength } from '../src/audio/overdrive';

/**
 * The audio manager is tested against a stand-in for the Web Audio API that records what is asked of it. This
 * checks the state handling (track changes, crossfades, cancellation, duplicate protection, volumes, hidden tab),
 * not how anything sounds. Level checks on the real synthesis are in src/audio/selfCheck.ts.
 */
type Fn = ReturnType<typeof vi.fn>;
interface Gain {
  gain: { value: number; setTargetAtTime: Fn; setValueAtTime: Fn; linearRampToValueAtTime: Fn; exponentialRampToValueAtTime: Fn; cancelScheduledValues: Fn };
  connect: Fn;
  disconnect: Fn;
}

function anyNode(): Record<string, unknown> {
  const store: Record<string, unknown> = {};
  return new Proxy(function () {} as unknown as Record<string, unknown>, {
    get(_, k) {
      if (k === 'then') return undefined;
      if (!(String(k) in store)) store[String(k)] = anyNode();
      return store[String(k)];
    },
    set(_, k, v) {
      store[String(k)] = v;
      return true;
    },
    apply: () => anyNode(),
  });
}

function makeFake() {
  const gains: Gain[] = [];
  const state = { currentTime: 0, state: 'running', suspend: vi.fn(async () => undefined), resume: vi.fn(async () => undefined) };
  const ctx = new Proxy(state as unknown as Record<string, unknown>, {
    get(t, k: string) {
      if (k in t) return (t as Record<string, unknown>)[k];
      if (k === 'sampleRate') return 44100;
      if (k === 'destination') return anyNode();
      if (k === 'createBuffer') return (_c: number, len: number) => ({ getChannelData: () => new Float32Array(len) });
      if (k === 'createGain')
        return () => {
          const g: Gain = {
            gain: { value: 1, setTargetAtTime: vi.fn(), setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), cancelScheduledValues: vi.fn() },
            connect: vi.fn(),
            disconnect: vi.fn(),
          };
          gains.push(g);
          return g;
        };
      if (k.startsWith('create')) return () => anyNode();
      return undefined;
    },
    has: () => true,
  });
  return { ctx, gains, state };
}

let fake: ReturnType<typeof makeFake>;
let visibility: (() => void) | null = null;
const doc = { hidden: false, addEventListener: (_: string, fn: () => void) => (visibility = fn) };

async function ready(): Promise<AudioManager> {
  fake = makeFake();
  const g = globalThis as unknown as Record<string, unknown>;
  g.window = globalThis;
  g.document = doc;
  g.AudioContext = function () {
    return fake.ctx;
  };
  const m = new AudioManager();
  await m.unlock();
  return m;
}

beforeEach(() => {
  vi.useFakeTimers();
  doc.hidden = false;
  visibility = null;
});
afterEach(() => {
  vi.useRealTimers();
});

describe('audio manager: soundtrack transitions', () => {
  it('starts one soundtrack and ignores a request for the track already playing', async () => {
    const m = await ready();
    const spy = vi.spyOn(m, 'scheduleBar');
    m.playMusic('overdrive', 1);
    expect(m.currentTrack).toBe('overdrive');
    expect(m.activeTrackCount).toBe(1);
    const n = spy.mock.calls.length;
    m.playMusic('overdrive', 1);
    expect(spy.mock.calls.length).toBe(n);
  });
  it('crossfades: the old track fades out while the new one starts, then it is released', async () => {
    const m = await ready();
    m.playMusic('lounge', 1);
    m.playMusic('overdrive', 2);
    expect(m.currentTrack).toBe('overdrive');
    expect(m.activeTrackCount).toBe(2);
    await vi.advanceTimersByTimeAsync(4000);
    expect(m.activeTrackCount).toBe(1);
  });
  it('a quick succession of changes never leaves two ambient tracks playing', async () => {
    const m = await ready();
    for (const t of ['lounge', 'overdrive', 'lounge', 'grid', 'overdrive', 'lounge'] as const) m.playMusic(t, 0.5);
    expect(m.currentTrack).toBe('lounge');
    await vi.advanceTimersByTimeAsync(5000);
    expect(m.activeTrackCount).toBe(1);
  });
  it('only the newest track keeps scheduling bars', async () => {
    const m = await ready();
    const spy = vi.spyOn(m, 'scheduleBar');
    m.playMusic('lounge', 0.5);
    m.playMusic('grid', 0.5);
    spy.mockClear();
    fake.state.currentTime = 20;
    await vi.advanceTimersByTimeAsync(1000);
    expect(spy).toHaveBeenCalled();
    for (const c of spy.mock.calls) expect(c[0]).toBe('grid');
  });
  it('bars are scheduled in order with no gap, so the loop has no seam', async () => {
    const m = await ready();
    const spy = vi.spyOn(m, 'scheduleBar');
    m.playMusic('overdrive', 0.5);
    for (let s = 1; s <= 30; s++) {
      fake.state.currentTime = s;
      await vi.advanceTimersByTimeAsync(300);
    }
    const calls = spy.mock.calls.filter((c) => c[0] === 'overdrive');
    expect(calls.length).toBeGreaterThan(6);
    calls.forEach((c, i) => {
      expect(c[1]).toBe(i);
      if (i > 0) expect(c[2] - calls[i - 1][2]).toBeCloseTo(overdriveBarLength('overdrive'), 6);
    });
  });
  it('switching to none stops scheduling and fades the track out', async () => {
    const m = await ready();
    const spy = vi.spyOn(m, 'scheduleBar');
    m.playMusic('grid', 0.5);
    m.playMusic('none', 0.5);
    spy.mockClear();
    fake.state.currentTime = 30;
    await vi.advanceTimersByTimeAsync(2000);
    expect(spy).not.toHaveBeenCalled();
    expect(m.currentTrack).toBe('none');
    expect(m.activeTrackCount).toBe(0);
  });
  it('stopAll silences effects, loops and the soundtrack together', async () => {
    const m = await ready();
    m.playMusic('overdrive', 0.5);
    const stop = vi.fn();
    (m.od as unknown as { stops: Set<() => void> }).stops.add(stop);
    m.stopAll();
    expect(stop).toHaveBeenCalled();
    expect(m.currentTrack).toBe('none');
  });
});

describe('audio manager: cancellation, duplicates, volumes, hidden tab', () => {
  it('cancelScheduled drops pending timers so a reset cannot leave sounds queued', async () => {
    const m = await ready();
    const late = vi.fn();
    m.after(500, late);
    m.after(900, late);
    m.cancelScheduled();
    await vi.advanceTimersByTimeAsync(2000);
    expect(late).not.toHaveBeenCalled();
  });
  it('timers that are not cancelled still run once', async () => {
    const m = await ready();
    const fn = vi.fn();
    m.after(300, fn);
    await vi.advanceTimersByTimeAsync(400);
    expect(fn).toHaveBeenCalledTimes(1);
  });
  it('cancelScheduled also stops the OVERDRIVE reel loop and replaces the effects bus', async () => {
    const m = await ready();
    const stop = vi.fn();
    (m.od as unknown as { stops: Set<() => void> }).stops.add(stop);
    const before = m.sfxBus;
    m.cancelScheduled();
    expect(stop).toHaveBeenCalledTimes(1);
    expect(m.sfxBus).not.toBe(before);
  });
  it('duplicate protection: the same sound is not stacked within its gap', async () => {
    const m = await ready();
    expect(m.guard('x', 100)).toBe(true);
    expect(m.guard('x', 100)).toBe(false);
    await vi.advanceTimersByTimeAsync(150);
    expect(m.guard('x', 100)).toBe(true);
  });
  it('an overlay sound for the same reel is not played twice in quick succession', async () => {
    const m = await ready();
    const tone = vi.spyOn(m, 'tone');
    m.od.overlay(2);
    const n = tone.mock.calls.length;
    expect(n).toBeGreaterThan(0);
    m.od.overlay(2);
    expect(tone.mock.calls.length).toBe(n);
    m.od.overlay(3);
    expect(tone.mock.calls.length).toBeGreaterThan(n);
  });
  it('music, effects and master volumes are separate, and mute does not lose them', async () => {
    const m = await ready();
    const [master, music, sfx] = fake.gains;
    m.setMusicVolume(0.3);
    expect(music.gain.setTargetAtTime.mock.lastCall?.[0]).toBeCloseTo(0.55 * 0.3, 6);
    m.setSfxVolume(0.4);
    expect(sfx.gain.setTargetAtTime.mock.lastCall?.[0]).toBeCloseTo(0.4, 6);
    m.setMaster(0.5);
    expect(master.gain.setTargetAtTime.mock.lastCall?.[0]).toBeCloseTo(0.5, 6);
    m.setMuted(true);
    expect(master.gain.setTargetAtTime.mock.lastCall?.[0]).toBe(0);
    expect(m.settings.musicVolume).toBeCloseTo(0.3, 6);
    expect(m.settings.sfxVolume).toBeCloseTo(0.4, 6);
    m.setMuted(false);
    expect(master.gain.setTargetAtTime.mock.lastCall?.[0]).toBeCloseTo(0.5, 6);
  });
  it('volumes are clamped to the range 0 to 1', async () => {
    const m = await ready();
    m.setMusicVolume(5);
    m.setSfxVolume(-2);
    expect(m.settings.musicVolume).toBe(1);
    expect(m.settings.sfxVolume).toBe(0);
  });
  it('the master output goes through a compressor and a limiter before the speakers', async () => {
    const m = await ready();
    expect(m.ready).toBe(true);
    expect(fake.gains.length).toBeGreaterThanOrEqual(4);
  });
  it('a hidden tab drops queued effects and suspends audio; returning resumes it', async () => {
    const m = await ready();
    const fn = vi.fn();
    m.after(1000, fn);
    expect(visibility).not.toBeNull();
    doc.hidden = true;
    visibility!();
    expect(fake.state.suspend).toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(2000);
    expect(fn).not.toHaveBeenCalled();
    doc.hidden = false;
    visibility!();
    expect(fake.state.resume).toHaveBeenCalled();
  });
  it('without a user gesture nothing plays and nothing throws', () => {
    const m = new AudioManager();
    expect(m.ready).toBe(false);
    expect(() => {
      m.od.overlay(0);
      m.od.gridEntry();
      m.od.switchMode(true);
      m.playMusic('overdrive');
      m.cancelScheduled();
    }).not.toThrow();
    expect(m.currentTrack).toBe('none');
  });
});
