import { AUTO_LOSS_CHOICES, AUTO_SPIN_CHOICES, AUTO_WIN_CHOICES, DEFAULT_AUTO, type AutoConfig } from './autoplay';

/** How often the session reminder appears, in minutes. 0 turns it off. */
export const REMINDER_CHOICES = [0, 15, 30, 60] as const;
export const DEFAULT_REMINDER_MINS = 60;

/**
 * Preferences kept in this browser between visits. The balance and every session figure are deliberately not
 * saved: the demo always starts from £10,000 of play money.
 */
export interface Prefs {
  master: number;
  music: boolean;
  sfx: boolean;
  muted: boolean;
  turbo: boolean;
  auto: AutoConfig;
  reminderMins: number;
}

export const DEFAULT_PREFS: Prefs = {
  master: 0.7,
  music: true,
  sfx: true,
  muted: false,
  turbo: false,
  auto: { ...DEFAULT_AUTO },
  reminderMins: DEFAULT_REMINDER_MINS,
};

export const PREFS_KEY = 'fm-grand-fortune-prefs-v1';

const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const oneOf = <T extends number>(v: unknown, choices: readonly T[], d: T): T => (choices.includes(v as T) ? (v as T) : d);

/** Turns whatever was stored into valid preferences. Anything missing or out of range falls back to the default. */
export function sanitizePrefs(raw: unknown): Prefs {
  const d = DEFAULT_PREFS;
  if (!raw || typeof raw !== 'object') return { ...d, auto: { ...d.auto } };
  const r = raw as Record<string, unknown>;
  const a = (r.auto && typeof r.auto === 'object' ? r.auto : {}) as Record<string, unknown>;
  const master = typeof r.master === 'number' && Number.isFinite(r.master) ? Math.min(1, Math.max(0, r.master)) : d.master;
  return {
    master,
    music: bool(r.music, d.music),
    sfx: bool(r.sfx, d.sfx),
    muted: bool(r.muted, d.muted),
    turbo: bool(r.turbo, d.turbo),
    auto: {
      spins: oneOf(a.spins, AUTO_SPIN_CHOICES, d.auto.spins),
      stopOnFeature: bool(a.stopOnFeature, d.auto.stopOnFeature),
      stopOnWinX: oneOf(a.stopOnWinX, AUTO_WIN_CHOICES, d.auto.stopOnWinX),
      lossLimit: oneOf(a.lossLimit, AUTO_LOSS_CHOICES, d.auto.lossLimit),
    },
    reminderMins: oneOf(r.reminderMins, REMINDER_CHOICES, d.reminderMins),
  };
}

export function loadPrefs(): Prefs {
  try {
    const text = localStorage.getItem(PREFS_KEY);
    return sanitizePrefs(text ? JSON.parse(text) : null);
  } catch {
    return sanitizePrefs(null);
  }
}

export function savePrefs(p: Prefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {
    /* storage can be missing or full: preferences are a convenience */
  }
}

/** True when the next session reminder is due. Pure so it can be tested without a clock. */
export function reminderDue(now: number, lastReminder: number, mins: number): boolean {
  return mins > 0 && now - lastReminder >= mins * 60_000;
}

/** "1 hour 5 minutes", "12 minutes", "under a minute". */
export function formatDuration(ms: number): string {
  const total = Math.floor(ms / 60_000);
  if (total < 1) return 'under a minute';
  const h = Math.floor(total / 60);
  const m = total % 60;
  const parts: string[] = [];
  if (h) parts.push(`${h} hour${h === 1 ? '' : 's'}`);
  if (m) parts.push(`${m} minute${m === 1 ? '' : 's'}`);
  return parts.join(' ');
}
