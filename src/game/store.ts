import { DEFAULT_AUTO, type AutoConfig } from './autoplay';
import { DEFAULT_REMINDER_MINS } from './prefs';
import { useSyncExternalStore } from 'react';
import { DEFAULT_STAKE_INDEX, START_BALANCE, STAKES } from '../engine/config';
import type { FsSpin } from '../engine/freeSpins';
import type { ChanceResult, ChestResult } from '../engine/cardFeatures';
import type { PgResult } from '../engine/overdrive/powerGrid';

export type Phase = 'loading' | 'title' | 'idle' | 'spinning' | 'presenting' | 'feature' | 'resetting';
export type Theme = 'base' | 'free' | 'bonus' | 'grid';
export type MsgKind = 'info' | 'win' | 'net-win' | 'returned' | 'partial' | 'none' | 'error' | 'feature';
export type Modal = null | 'paytable' | 'rules' | 'settings' | 'dev' | 'stakes' | 'reminder';

export interface FsHud {
  spinsLeft: number;
  spinsDone: number;
  total: number;
  multiplier: number;
  houses: number[];
  hotels: boolean[];
  banner: string | null;
}

export interface TourHud {
  rollsLeft: number;
  mult: number;
  total: number;
  pot: number;
  banner: string | null;
  canRoll: boolean;
  owned: Record<number, number>;
  sub: string | null;
}

/** One reactor as the Power Grid screen shows it. Everything here is read from the decided result. */
export interface ReactorHud {
  charge: number;
  cashUnits: number;
  multSteps: number;
  full: boolean;
  /** Pence the reactor is worth right now (cash, with the multiplier and core bonus once full). */
  worth: number;
}

export type GridStage = 'intro' | 'awaiting' | 'pulsing' | 'collecting' | 'result';

export interface GridHud {
  stage: GridStage;
  /** Pulses still available, and the number of the pulse about to be (or being) played. */
  pulsesLeft: number;
  pulseNo: number;
  maxPulses: number;
  reactors: ReactorHud[];
  /** What the feature is worth right now, in pence. */
  total: number;
  fullGridAward: number;
  canCharge: boolean;
  banner: string | null;
  /** Visual-only preview from the developer panel: no stake, no payout. */
  preview: boolean;
  stake: number;
}

/** The OVERDRIVE mode, as the screen and the controls see it. */
export interface OdHud {
  /** Overlays revealed so far on the current spin (one entry per reel, in reel order). */
  charged: boolean[];
  /** True once all five reels have stopped and the count is final. */
  final: boolean;
  /** Surge paid on this spin, in pence (0 until it is presented). */
  surge: number;
}

export type OverlayState =
  | null
  | { kind: 'gridIntro'; stake: number }
  | { kind: 'gridSummary'; result: PgResult; totalStake: number; odStake: number; preview: boolean }
  | { kind: 'fsIntro'; spins: number; trigger: number; source: 'reels' | 'chance' }
  | { kind: 'fsSummary'; total: number; spins: number; hotels: number; multiplier: number; stake: number; retriggers: number }
  | { kind: 'tourIntro'; rolls: number; source: 'reels' | 'chance' }
  | { kind: 'tourSummary'; total: number; rolls: number; stake: number; jackpots: string[]; multiplier: number }
  | { kind: 'chest'; result: ChestResult; stake: number }
  | { kind: 'chance'; result: ChanceResult; stake: number }
  | { kind: 'bigwin'; tier: 'big' | 'mega' | 'epic'; amount: number; stake: number }
  | { kind: 'jackpot'; level: 'MINI' | 'MINOR' | 'MAJOR' | 'GRAND'; amount: number; stake: number }
  | { kind: 'maxwin'; amount: number };

export interface GameState {
  phase: Phase;
  theme: Theme;
  balance: number;
  stakeIndex: number;
  lastWin: number;
  roundWin: number;
  sessionNet: number;
  sessionStaked: number;
  sessionReturned: number;
  rounds: number;
  turbo: boolean;
  message: { text: string; sub?: string; kind: MsgKind };
  modal: Modal;
  overlay: OverlayState;
  fs: FsHud | null;
  tour: TourHud | null;
  tourActive: boolean;
  /** Forced developer round in progress: all stats are excluded. */
  forced: string | null;
  devEnabled: boolean;
  fsSpin: FsSpin | null;
  audioReady: boolean;
  fullscreen: boolean;
  loadProgress: number;
  loadLabel: string;
  jackpotFlash: string | null;
  winLines: { text: string } | null;
  ctaReset: boolean;
  /** Autoplay: on while true; autoCount counts the spins played in this run. */
  auto: boolean;
  autoCount: number;
  autoCfg: AutoConfig;
  /** OVERDRIVE is switched on. Off on every fresh page load. */
  od: boolean;
  odHud: OdHud;
  grid: GridHud | null;
  /** The Power Grid screen is showing. */
  gridActive: boolean;
  /** Screen-reader announcement for OVERDRIVE events (mode changes, overlays, results). */
  odAnnounce: string;
  /** Session reminder: how often it appears in minutes (0 = off), when the session began, and when it last showed. */
  reminderMins: number;
  sessionStart: number;
  lastReminder: number;
}

export const initialState = (): GameState => ({
  phase: 'loading',
  theme: 'base',
  balance: START_BALANCE,
  stakeIndex: DEFAULT_STAKE_INDEX,
  lastWin: 0,
  roundWin: 0,
  sessionNet: 0,
  sessionStaked: 0,
  sessionReturned: 0,
  rounds: 0,
  turbo: false,
  message: { text: 'PLACE YOUR BET', kind: 'info' },
  modal: null,
  overlay: null,
  fs: null,
  tour: null,
  tourActive: false,
  forced: null,
  devEnabled: new URLSearchParams(location.search).has('dev'),
  fsSpin: null,
  audioReady: false,
  fullscreen: false,
  loadProgress: 0,
  loadLabel: 'Preparing the table',
  jackpotFlash: null,
  winLines: null,
  ctaReset: false,
  auto: false,
  autoCount: 0,
  autoCfg: { ...DEFAULT_AUTO },
  od: false,
  odHud: { charged: [false, false, false, false, false], final: false, surge: 0 },
  grid: null,
  gridActive: false,
  odAnnounce: '',
  reminderMins: DEFAULT_REMINDER_MINS,
  sessionStart: Date.now(),
  lastReminder: Date.now(),
});

type Listener = () => void;
class Store {
  state: GameState = initialState();
  private ls = new Set<Listener>();
  get = () => this.state;
  set(patch: Partial<GameState>) {
    this.state = { ...this.state, ...patch };
    this.ls.forEach((l) => l());
  }
  subscribe = (l: Listener) => {
    this.ls.add(l);
    return () => this.ls.delete(l);
  };
}

export const store = new Store();

export function useGame<T>(sel: (s: GameState) => T): T {
  return useSyncExternalStore(store.subscribe, () => sel(store.state));
}

export const stakeOf = (s: GameState) => STAKES[s.stakeIndex];

const nf = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nf0 = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: 0, maximumFractionDigits: 0 });

/** Formats integer pence as GBP. */
export function gbp(pence: number, compact = false): string {
  if (compact && pence % 100 === 0) return nf0.format(pence / 100);
  return nf.format(pence / 100);
}

export function signedGbp(pence: number): string {
  if (pence === 0) return gbp(0);
  return (pence > 0 ? '+' : '−') + gbp(Math.abs(pence));
}
