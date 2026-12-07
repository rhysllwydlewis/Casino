import { gsap } from 'gsap';
import { audio } from '../audio/audio';
import {
  JACKPOT_LEVELS,
  JACKPOTS,
  REELS,
  ROWS,
  START_BALANCE,
  STAKES,
  type JackpotLevel,
  type SymbolId,
} from '../engine/config';
import type { Grid } from '../engine/evaluate';
import type { FsSpin } from '../engine/freeSpins';
import { CryptoRng, SeededRng } from '../engine/rng';
import { classify, playRound, type Feature, type RoundResult } from '../engine/round';
import { getScenario } from '../engine/scenarios';
import { STRIPS } from '../engine/strips';
import { Wallet } from '../engine/wallet';
import { PG_MAX_PULSES } from '../engine/overdrive/config';
import { playPowerGrid, snapshotAfter, type PgResult } from '../engine/overdrive/powerGrid';
import { playOverdriveRound, type OverdriveRoundResult } from '../engine/overdrive/round';
import { getOdScenario, OD_SCENARIOS } from '../engine/overdrive/scenarios';
import { stakeBreakdown } from '../engine/overdrive/stake';
import type { PowerGridScene } from '../render/powergrid';
import { fx } from '../render/fx';
import { reducedMotion, startPerfMonitor } from '../render/perf';
import { ReelsView, type SpinPlan } from '../render/reels';
import { shouldStopAuto, type AutoConfig } from './autoplay';
import { reminderDue } from './prefs';
import { loadSymbols } from '../render/textures';
import type { BoardScene } from '../render/board3d';
import { Cancelled, cancelOverlays, closeOverlay, hooks, showOverlay } from './overlays';
import { gbp, signedGbp, store, stakeOf, type GridHud, type MsgKind, type ReactorHud, type Theme } from './store';

const INITIAL_GRID: Grid = [
  ['ACE', 'KEY', 'TEN'],
  ['KING', 'HOTEL', 'JACK'],
  ['QUEEN', 'TYCOON', 'HAT'],
  ['JACK', 'VAULT', 'KING'],
  ['TEN', 'DEED_MF', 'ACE'],
];

export const BIG_WIN_AT = 10;
export const MEGA_WIN_AT = 25;
export const EPIC_WIN_AT = 75;

export class GameController {
  readonly wallet = new Wallet();
  private rng = new CryptoRng();
  reels = new ReelsView();
  private board: BoardScene | null = null;
  private epoch = 0;
  private roundId: number | null = null;
  private counted = true;
  private budget = 0;
  private skipFlag = false;
  private timers = new Set<{ id: number; resolve: () => void }>();
  private queued: string | null = null;
  private rollResolve: (() => void) | null = null;
  lastRound: RoundResult | null = null;
  /** The OVERDRIVE half of the current paid spin, when the mode is on. */
  lastOverdrive: OverdriveRoundResult | null = null;
  private reelLoopStop: (() => void) | null = null;
  private queuedOd: string | null = null;
  private odBudget = 0;
  private grid: PowerGridScene | null = null;
  private gridLoading: Promise<void> | null = null;
  private chargeResolve: (() => void) | null = null;

  // ----------------------------------------------------------------------------------------------------
  // Boot
  // ----------------------------------------------------------------------------------------------------
  async load(host: HTMLElement, fxCanvas: HTMLCanvasElement): Promise<void> {
    startPerfMonitor();
    const set = (p: number, label: string) => store.set({ loadProgress: p, loadLabel: label });
    set(0.02, 'Polishing the brass');
    await document.fonts.load('700 20px Cinzel');
    await document.fonts.load('600 20px "Cormorant Garamond"');
    set(0.08, 'Engraving the symbols');
    await loadSymbols((p) => set(0.08 + p * 0.5, 'Engraving the symbols'));
    set(0.6, 'Laying out the reels');
    await this.reels.init(host, INITIAL_GRID);
    set(0.75, 'Lighting the chandeliers');
    fx.init(fxCanvas);
    set(0.82, 'Building the Grand Tour board');
    try {
      const mod = await import('../render/board3d');
      this.board = new mod.BoardScene();
      await this.board.preload();
    } catch (e) {
      console.warn('Board scene unavailable', e);
    }
    set(1, 'Ready');
    this.wallet.listeners.add(() => this.syncWallet());
    this.syncWallet();
    store.set({ phase: 'title' });
  }

  private syncWallet() {
    const w = this.wallet;
    store.set({
      balance: w.balance,
      sessionNet: w.sessionNet,
      sessionStaked: w.sessionStaked,
      sessionReturned: w.sessionReturned,
      rounds: w.roundsPlayed,
    });
  }

  /** Called from the title screen button, which provides the user gesture audio needs. */
  async start() {
    await audio.unlock();
    store.set({ phase: 'idle', audioReady: audio.ready });
    audio.playMusic('lounge');
    this.checkBroke();
  }

  get stake() {
    return stakeOf(store.state);
  }

  // ----------------------------------------------------------------------------------------------------
  // Timing that respects reset and skipping
  // ----------------------------------------------------------------------------------------------------
  private sleep(ms: number, skippable = false): Promise<void> {
    const ep = this.epoch;
    return new Promise<void>((resolve, reject) => {
      if (ep !== this.epoch) return reject(new Cancelled());
      if (skippable && this.skipFlag) return resolve();
      const entry = {
        id: 0,
        resolve: () => {
          window.clearTimeout(entry.id);
          this.timers.delete(entry);
          if (ep !== this.epoch) reject(new Cancelled());
          else resolve();
        },
      };
      entry.id = window.setTimeout(entry.resolve, reducedMotion() ? Math.min(ms, 300) : ms);
      this.timers.add(entry);
      if (skippable) {
        const poll = window.setInterval(() => {
          if (this.skipFlag || ep !== this.epoch || !this.timers.has(entry)) {
            window.clearInterval(poll);
            if (this.timers.has(entry)) entry.resolve();
          }
        }, 40);
      }
    });
  }

  private alive(ep: number) {
    if (ep !== this.epoch) throw new Cancelled();
  }

  // ----------------------------------------------------------------------------------------------------
  // Player actions
  // ----------------------------------------------------------------------------------------------------
  setStakeIndex(i: number) {
    const s = store.state;
    if (s.phase !== 'idle') return;
    const idx = Math.max(0, Math.min(STAKES.length - 1, i));
    if (idx !== s.stakeIndex) audio.click();
    store.set({ stakeIndex: idx });
  }
  stakeStep(d: number) {
    this.setStakeIndex(store.state.stakeIndex + d);
  }
  toggleTurbo() {
    audio.toggle(!store.state.turbo);
    store.set({ turbo: !store.state.turbo });
  }

  /** True only when the game is idle, so the mode cannot change during a spin, a win, a bonus or autoplay. */
  get canSwitchOverdrive(): boolean {
    const s = store.state;
    return s.phase === 'idle' && !s.auto && !s.fs && !s.tourActive && !s.gridActive && !s.overlay && !this.wallet.activeRound;
  }

  /** The OVERDRIVE switch. Does nothing (and says why) unless the game is idle. */
  toggleOverdrive() {
    if (!this.canSwitchOverdrive) {
      store.set({ odAnnounce: 'OVERDRIVE can only be switched between spins.' });
      return;
    }
    this.setOverdrive(!store.state.od);
  }

  private setOverdrive(on: boolean) {
    if (store.state.od === on) return;
    this.cancelAnimations();
    const bd = stakeBreakdown(this.stake, true);
    store.set({
      od: on,
      odHud: { charged: [false, false, false, false, false], final: false, surge: 0 },
      odAnnounce: on
        ? `OVERDRIVE on. Each spin costs ${gbp(bd.total)}: ${gbp(bd.base)} stake plus ${gbp(bd.overdrive)} OVERDRIVE.`
        : `OVERDRIVE off. Each spin costs ${gbp(bd.base)}.`,
    });
    this.reels.overdrive.setMode(on);
    this.reels.overdrive.clear();
    audio.od.switchMode(on);
    audio.playMusic(on ? 'overdrive' : 'lounge', 1.8);
    this.msg(on ? 'OVERDRIVE ON' : 'OVERDRIVE OFF', 'info', on ? `Each paid spin now costs ${gbp(bd.total)}: ${gbp(bd.base)} + ${gbp(bd.overdrive)} OVERDRIVE` : 'Standard play. The extra stake is no longer charged');
    if (on) void this.ensureGrid();
  }

  /** The soundtrack that belongs to the idle screen in the current mode. */
  private baseTrack() {
    return store.state.od ? ('overdrive' as const) : ('lounge' as const);
  }

  private cancelAnimations() {
    this.reels.overdrive.clear();
  }

  /** The main button: spin when idle, slam-stop while reels turn, skip the celebration while presenting. */
  async onSpinPressed() {
    await audio.unlock();
    const s = store.state;
    if (s.auto) {
      this.stopAuto('Autoplay stopped');
      if (s.phase === 'spinning') this.reels.skip();
      return;
    }
    if (s.phase === 'spinning') {
      this.reels.skip();
      return;
    }
    if (s.phase === 'presenting') {
      this.skipFlag = true;
      return;
    }
    if (s.phase !== 'idle') return;
    void this.spin();
  }

  private autoStartBalance = 0;
  /** Balance just before the most recent paid round took its stake. */
  private roundStartBalance = 0;

  /** Hold the spin button to start autoplay. The rules for stopping are in autoplay.ts and the settings. */
  async startAuto() {
    await audio.unlock();
    if (store.state.auto || store.state.phase === 'loading' || store.state.phase === 'title') return;
    // Holding Space spins first and starts autoplay 0.6 s later, so a round may already have taken its stake.
    // Count that round, since autoNext() does, by measuring from before its stake was taken.
    this.autoStartBalance = store.state.phase === 'idle' ? this.wallet.balance : this.roundStartBalance;
    store.set({ auto: true, autoCount: 0 });
    this.msg('AUTOPLAY ON', 'info', 'Press the button to stop');
    if (store.state.phase === 'idle') void this.spin();
  }

  stopAuto(reason?: string) {
    if (!store.state.auto) return;
    store.set({ auto: false });
    if (reason) this.msg(reason.toUpperCase(), 'info');
  }

  setAutoConfig(patch: Partial<AutoConfig>) {
    store.set({ autoCfg: { ...store.state.autoCfg, ...patch } });
  }

  setReminder(mins: number) {
    store.set({ reminderMins: mins, lastReminder: Date.now() });
  }

  /** Called every few seconds. Shows the session reminder between rounds once it is due, and stops autoplay. */
  checkReminder() {
    const s = store.state;
    if (!reminderDue(Date.now(), s.lastReminder, s.reminderMins)) return;
    if (s.phase !== 'idle' || s.modal || s.overlay || s.tourActive) return;
    this.stopAuto();
    store.set({ modal: 'reminder', lastReminder: Date.now() });
  }

  /** Decides after each round whether autoplay carries on. */
  private autoNext(result: RoundResult, od: OverdriveRoundResult | null) {
    if (!store.state.auto) return;
    const played = store.state.autoCount + 1;
    store.set({ autoCount: played });
    // With OVERDRIVE on, the stake for every stop condition is the actual total stake, and the win is the gross
    // return of the whole spin.
    const totalStake = od ? od.totalStake : result.stake;
    const totalWin = od ? od.totalWin : result.totalWin;
    const why = shouldStopAuto(
      store.state.autoCfg,
      { totalWin, stake: totalStake, featureCount: result.features.length + (od?.powerGrid ? 1 : 0), capped: result.capped || !!od?.powerGrid?.capped },
      { played, balance: this.wallet.balance, startBalance: this.autoStartBalance, canAffordNext: this.wallet.canAfford(stakeBreakdown(this.stake, store.state.od).total) },
    );
    if (why) {
      this.stopAuto(why);
      return;
    }
    const ep = this.epoch;
    const delay = result.totalWin > 0 ? 1100 : 350;
    setTimeout(() => {
      if (ep === this.epoch && store.state.auto && store.state.phase === 'idle') void this.spin();
    }, delay);
  }

  /** Developer: sets the balance while idle (for testing insufficient-funds paths). Not counted in any statistic. */
  devSetBalance(pence: number) {
    if (store.state.phase !== 'idle') return;
    this.wallet.devSetBalance(pence);
  }

  forceNext(id: string | null) {
    this.queued = id;
  }
  /** Developer: force the next spin's OVERDRIVE outcome (switches the mode on if it is off). */
  forceOdNext(id: string | null) {
    this.queuedOd = id;
  }

  async spin(): Promise<void> {
    const s = store.state;
    if (s.phase !== 'idle') return;
    const base = this.stake;
    const odScenario = this.queuedOd ? getOdScenario(this.queuedOd) : undefined;
    const baseScenarioId = this.queued ?? odScenario?.base ?? null;
    const odOn = s.od || !!odScenario;
    const bd = stakeBreakdown(base, odOn);
    if (!this.wallet.canAfford(bd.total)) {
      audio.error();
      const cost = odOn
        ? `This spin costs ${gbp(bd.total)} (${gbp(bd.base, true)} stake + ${gbp(bd.overdrive, true)} OVERDRIVE), more than your balance. Choose a lower stake or switch OVERDRIVE off`
        : `Your balance is below the ${gbp(base, true)} stake. Choose a lower stake`;
      this.msg('INSUFFICIENT BALANCE', 'error', `${cost}${this.wallet.balance < STAKES[0] ? ' or reset the demo' : ''}.`);
      this.checkBroke();
      return;
    }
    this.queued = null;
    this.queuedOd = null;
    const scenario = baseScenarioId ? getScenario(baseScenarioId) : undefined;
    const forcedLabel = scenario?.label ?? odScenario?.label ?? null;
    this.counted = !scenario && !odScenario;
    if (odScenario && !s.od) this.setOverdrive(true);
    const balanceBefore = this.wallet.balance;
    // One deduction, once: base stake plus the OVERDRIVE stake when the mode is on.
    const id = this.wallet.begin(bd.total, this.counted, bd.overdrive);
    if (id === null) return;
    this.roundStartBalance = balanceBefore;
    this.roundId = id;
    const ep = this.epoch;
    this.skipFlag = false;
    store.set({
      phase: 'spinning',
      lastWin: 0,
      roundWin: 0,
      forced: scenario?.id ?? odScenario?.id ?? null,
      ctaReset: false,
      odHud: { charged: [false, false, false, false, false], final: false, surge: 0 },
    });
    this.msg(forcedLabel ? `TEST ROUND: ${forcedLabel.toUpperCase()}` : 'GOOD LUCK', 'info', odOn ? `Total stake ${gbp(bd.total)}: ${gbp(bd.base, true)} + ${gbp(bd.overdrive, true)} OVERDRIVE` : undefined);
    this.reels.killHighlights();
    this.reels.overdrive.clear();
    audio.spinStart();

    // The whole outcome is decided here, before any animation starts.
    let od: OverdriveRoundResult | null = null;
    let result: RoundResult;
    if (odOn) {
      od = playOverdriveRound(this.rng, base, {
        scenario,
        force: odScenario ? { overlays: odScenario.overlays, grid: odScenario.grid } : undefined,
      });
      result = od.base;
    } else {
      result = playRound(this.rng, base, { scenario });
    }
    this.lastRound = result;
    this.lastOverdrive = od;
    this.budget = result.totalWin;
    this.odBudget = od?.odWin ?? 0;
    try {
      await this.runRound(result, od, ep);
      this.finishRound(result, od);
    } catch (e) {
      if (e instanceof Cancelled) return;
      console.error(e);
      this.abortRound();
    }
  }

  private abortRound() {
    // Defensive: if anything unexpected throws, settle what the engine already decided so no win is lost.
    if (this.roundId !== null && this.budget > 0) this.creditPaid(this.budget);
    if (this.roundId !== null && this.odBudget > 0) this.creditOd(this.odBudget);
    if (this.roundId !== null) this.wallet.settle(this.roundId);
    this.roundId = null;
    this.odBudget = 0;
    this.grid?.abort();
    audio.cancelScheduled();
    store.set({ phase: 'idle', theme: 'base', overlay: null, fs: null, tourActive: false, grid: null, gridActive: false });
    audio.playMusic(this.baseTrack());
  }

  /** Pays part of the OVERDRIVE winnings (surge or Power Grid) from the amount the engine decided. */
  private creditOd(amount: number) {
    if (this.roundId === null) return;
    const a = Math.max(0, Math.min(amount, this.odBudget));
    if (a <= 0) return;
    this.odBudget -= a;
    this.wallet.credit(this.roundId, a, this.counted, true);
    store.set({ roundWin: store.state.roundWin + a, lastWin: store.state.roundWin + a });
  }

  private creditPaid(amount: number) {
    if (this.roundId === null) return;
    const a = Math.max(0, Math.min(amount, this.budget));
    if (a <= 0) return;
    this.budget -= a;
    this.wallet.credit(this.roundId, a, this.counted);
    store.set({ roundWin: store.state.roundWin + a, lastWin: store.state.roundWin + a });
  }

  private finishRound(result: RoundResult, od: OverdriveRoundResult | null) {
    if (this.roundId === null) return;
    // Pay any rounding remainder so the credited total equals the engine's total exactly.
    this.creditPaid(this.budget);
    this.creditOd(this.odBudget);
    const credited = this.wallet.settle(this.roundId);
    this.roundId = null;
    const total = od ? od.totalWin : result.totalWin;
    if (credited !== total) console.warn('Settlement mismatch', credited, total);
    const stake = od ? od.totalStake : result.stake;
    const net = total - stake;
    const kind = classify(total, stake);
    store.set({ phase: 'idle', theme: 'base', lastWin: total, forced: null });
    this.reels.killHighlights();
    // With OVERDRIVE on, every result line says what the whole spin cost and separates gross return from net.
    const split = od ? ` (${gbp(od.baseStake, true)} + ${gbp(od.odStake, true)} OVERDRIVE)` : '';
    if (kind === 'no-win') this.msg('NO WIN', 'none', od ? `Total stake ${gbp(stake)}${split}` : 'Better luck on the next spin');
    else if (kind === 'partial-return') this.msg(`RETURNED ${gbp(total)}`, 'partial', `${gbp(stake - total)} less than your ${gbp(stake, true)} total stake${split}  ·  Net ${signedGbp(net)}`);
    else if (kind === 'stake-returned') this.msg('STAKE RETURNED', 'returned', `You got your ${gbp(stake, true)} total stake${split} back  ·  Net ${gbp(0)}`);
    else this.msg(`WIN ${gbp(total)}`, 'net-win', `Gross ${gbp(total)}  ·  Net ${signedGbp(net)} on a ${gbp(stake, true)} total stake${split}`);
    if (result.forced || od?.forced) this.msg(`TEST ROUND RESULT ${gbp(total)}`, 'info', 'Forced developer round: excluded from session statistics');
    if (od) store.set({ odAnnounce: `Spin result: gross return ${gbp(total)}, net ${signedGbp(net)} on a total stake of ${gbp(stake)}.` });
    this.checkBroke();
    this.autoNext(result, od);
  }

  private checkBroke() {
    const broke = this.wallet.balance < STAKES[0] && !this.wallet.activeRound;
    store.set({ ctaReset: broke });
    if (broke && store.state.phase === 'idle')
      this.msg('DEMO BALANCE USED UP', 'error', 'Press Reset demo to return to £10,000 of fictional credit');
  }

  private msg(text: string, kind: MsgKind, sub?: string) {
    store.set({ message: { text, kind, sub } });
  }

  // ----------------------------------------------------------------------------------------------------
  // Round presentation
  // ----------------------------------------------------------------------------------------------------
  /**
   * Feature order on one spin, always the same: reels stop (overlays appear as their reels stop), base-game wins,
   * then the existing features in the engine's order (Chance, Community Chest, Grand Tour, Free Spins), then the
   * OVERDRIVE surge, then OVERDRIVE: POWER GRID last. Every feature that was awarded is played.
   */
  private async runRound(r: RoundResult, od: OverdriveRoundResult | null, ep: number) {
    const { base } = r;
    await this.spinReels(base.grid, base.stops, STRIPS.base, ep, od);
    this.alive(ep);
    store.set({ phase: 'presenting' });
    await this.presentBaseWin(r, ep);
    this.alive(ep);

    if (r.features.length) {
      store.set({ phase: 'feature' });
      for (const f of r.features) {
        this.alive(ep);
        await this.playFeature(f, r, ep);
      }
    }
    if (r.capped) {
      await showOverlay({ kind: 'maxwin', amount: r.totalWin });
    }
    if (od) {
      store.set({ phase: 'presenting' });
      await this.presentSurge(od, ep);
      this.alive(ep);
      if (od.powerGrid) {
        store.set({ phase: 'feature' });
        await this.runPowerGrid(od.powerGrid, od, ep, false);
        this.alive(ep);
      }
    }
  }

  private async presentSurge(od: OverdriveRoundResult, ep: number) {
    if (od.surge <= 0) return;
    store.set({ odHud: { ...store.state.odHud, surge: od.surge } });
    this.msg(`OVERDRIVE SURGE ${gbp(od.surge)}`, 'win', `${od.overlayCount} reels charged. Paid on your ${gbp(od.odStake, true)} OVERDRIVE stake`);
    // A surge is only celebrated when it beats the whole spin's stake.
    if (od.surge > od.totalStake) audio.win('small');
    else audio.coins(4, 0.5);
    this.creditOd(od.surge);
    await this.sleep(1500, true);
    this.alive(ep);
  }

  private anticipation(grid: Grid): number[] {
    // A feature trigger symbol on two of the first three reels builds tension on the reels still to stop.
    const out = new Set<number>();
    for (const sym of ['SCATTER', 'JACKPOT'] as SymbolId[]) {
      let count = 0;
      for (let r = 0; r < REELS - 1; r++) {
        count += grid[r].filter((s) => s === sym).length;
        if (count >= 2 && r >= 1) for (let k = r + 1; k < REELS; k++) out.add(k);
      }
    }
    return [...out].sort();
  }

  private async spinReels(target: Grid, stops: number[], strips: SymbolId[][], ep: number, od: OverdriveRoundResult | null = null) {
    const anticipate = this.anticipation(target);
    this.reelLoopStop?.();
    this.reelLoopStop = od || store.state.od ? audio.od.startReelLoop() : audio.startReelLoop();
    const plan: SpinPlan = {
      target,
      strips,
      stops,
      turbo: store.state.turbo,
      anticipate,
      onStop: (i) => {
        audio.reelStop(i);
        if (od) audio.od.reelStop(i);
        // The overlay appears exactly when its reel stops, and only if the engine awarded it to that reel.
        if (od?.overlays[i]) this.revealOverlay(i);
        if (i === REELS - 1) {
          this.reelLoopStop?.();
          this.reelLoopStop = null;
          if (od) this.finishReveal(od);
        }
      },
      onAnticipate: (i) => audio.anticipation(i),
    };
    await this.reels.spin(plan);
    this.reelLoopStop?.();
    this.reelLoopStop = null;
    this.alive(ep);
  }

  private revealOverlay(i: number) {
    const charged = [...store.state.odHud.charged];
    charged[i] = true;
    store.set({ odHud: { ...store.state.odHud, charged } });
    this.reels.overdrive.reveal(i);
    audio.od.overlay(i);
  }

  private finishReveal(od: OverdriveRoundResult) {
    store.set({
      odHud: { ...store.state.odHud, charged: [...od.overlays], final: true },
      odAnnounce: `${od.overlayCount} of 5 reels charged.${od.powerGrid ? ' All five. Power Grid begins.' : ''}`,
    });
  }

  private tierOf(win: number, stake: number): 'small' | 'good' | 'big' | 'mega' | 'epic' {
    const x = win / stake;
    return x >= EPIC_WIN_AT ? 'epic' : x >= MEGA_WIN_AT ? 'mega' : x >= BIG_WIN_AT ? 'big' : x >= 3 ? 'good' : 'small';
  }

  private async presentBaseWin(r: RoundResult, ep: number) {
    const { base, stake } = r;
    if (base.win <= 0) return;
    const scatterPays = base.eval.scatterMult > 0;
    this.reels.showAllWins(base.eval.lineWins, scatterPays ? base.eval.scatterCells : []);
    const parts: string[] = [];
    if (base.lineWin > 0) parts.push(`${base.eval.lineWins.length} line${base.eval.lineWins.length === 1 ? '' : 's'} ${gbp(base.lineWin)}`);
    if (scatterPays) parts.push(`scatters ${gbp(base.scatterWin)}`);
    this.msg(`SPIN WIN ${gbp(base.win)}`, 'win', parts.join('  ·  '));
    const tier = this.tierOf(base.win, stake);
    audio.win(tier);
    fx.coinShower(tier === 'small' ? 6 : tier === 'good' ? 18 : 40);
    this.creditPaid(base.win);
    await this.sleep(1500, true);
    this.alive(ep);

    if (base.win / stake >= BIG_WIN_AT) {
      await this.celebrate(base.win, stake, tier as 'big' | 'mega' | 'epic');
      this.alive(ep);
    }
    // Cycle the individual lines once.
    if (base.eval.lineWins.length > 1 && !this.skipFlag) {
      const sorted = [...base.eval.lineWins].sort((a, b) => b.units - a.units).slice(0, 8);
      for (const w of sorted) {
        if (this.skipFlag) break;
        this.reels.showLineWin(w);
        const amt = Math.round((w.units * stake) / 25);
        this.msg(`LINE ${w.line + 1}  ${gbp(amt)}`, 'win', `${w.count} × ${w.symbol.replace('DEED_PL', 'Park Lane').replace('DEED_MF', 'Mayfair').toLowerCase()}${w.hasWild ? ' with wild' : ''}`);
        await this.sleep(950, true);
        this.alive(ep);
      }
    }
    this.msg(`SPIN WIN ${gbp(base.win)}`, 'win', parts.join('  ·  '));
  }

  private async celebrate(amount: number, stake: number, tier: 'big' | 'mega' | 'epic') {
    audio.fanfare(1);
    fx.coinShower(tier === 'big' ? 80 : tier === 'mega' ? 140 : 220);
    if (tier !== 'big') fx.confetti(100);
    await showOverlay({ kind: 'bigwin', tier, amount, stake });
  }

  // ----------------------------------------------------------------------------------------------------
  // Features
  // ----------------------------------------------------------------------------------------------------
  private async playFeature(f: Feature, r: RoundResult, ep: number) {
    const stake = r.stake;
    const cells = (sym: SymbolId) => {
      const out: [number, number][] = [];
      r.base.grid.forEach((col, i) => col.forEach((s, row) => s === sym && out.push([i, row])));
      return out;
    };
    const trigger = async (sym: SymbolId, label: string) => {
      this.reels.showTrigger(cells(sym));
      this.msg(label, 'feature');
      audio.bonusEnter();
      fx.sparkles(window.innerWidth / 2, window.innerHeight * 0.4, 40, 420);
      await this.sleep(2200);
    };

    if (f.kind === 'CHANCE') {
      if (f.trigger >= 3) await trigger('CHANCE', 'CHANCE CARDS!');
      this.alive(ep);
      await showOverlay({ kind: 'chance', result: f.result, stake });
    } else if (f.kind === 'CHEST') {
      await trigger('CHEST', 'COMMUNITY CHEST!');
      this.alive(ep);
      await showOverlay({ kind: 'chest', result: f.result, stake });
    } else if (f.kind === 'TOUR') {
      if (f.source === 'reels') await trigger('JACKPOT', 'THE GRAND TOUR!');
      this.alive(ep);
      await this.runTour(f, stake, ep);
    } else if (f.kind === 'FREE_SPINS') {
      if (f.source === 'reels') await trigger('SCATTER', 'FREE SPINS!');
      this.alive(ep);
      await this.runFreeSpins(f, stake, ep);
    }
    this.alive(ep);
    this.reels.killHighlights();
  }

  private setTheme(t: Theme) {
    store.set({ theme: t });
    fx.setTheme(t === 'grid' ? 'bonus' : t);
    audio.playMusic(t === 'free' ? 'free' : t === 'bonus' ? 'board' : t === 'grid' ? 'grid' : this.baseTrack());
  }

  private async runFreeSpins(f: Extract<Feature, { kind: 'FREE_SPINS' }>, stake: number, ep: number) {
    const res = f.result;
    await showOverlay({ kind: 'fsIntro', spins: res.initialSpins, trigger: f.trigger, source: f.source });
    this.alive(ep);
    this.setTheme('free');
    store.set({ phase: 'spinning' });
    let prevHouses = new Array(7).fill(0) as number[];
    let prevHotels = new Array(7).fill(false) as boolean[];
    store.set({ fs: { spinsLeft: res.initialSpins, spinsDone: 0, total: 0, multiplier: 1, houses: prevHouses, hotels: prevHotels, banner: null } });
    const banner = async (text: string | null, ms = 0) => {
      const fs = store.state.fs;
      if (fs) store.set({ fs: { ...fs, banner: text } });
      if (ms) await this.sleep(ms, true);
    };

    for (const spin of res.spins) {
      this.alive(ep);
      const before = spin.index === 0 ? res.initialSpins : res.spins[spin.index - 1].spinsLeftAfter;
      store.set({ fs: { ...store.state.fs!, spinsLeft: before, banner: null }, fsSpin: spin });
      this.msg(`FREE SPIN ${spin.index + 1}`, 'feature', `Stake ${gbp(stake, true)}  ·  multiplier ×${store.state.fs!.multiplier}`);
      audio.spinStart();
      this.reels.killHighlights();
      await this.spinReels(spin.grid, spin.stops, STRIPS.free, ep);
      this.alive(ep);
      store.set({ phase: 'presenting' });
      await this.presentFsSpin(spin, prevHouses, prevHotels, stake, ep);
      prevHouses = spin.portfolioAfter.houses;
      prevHotels = spin.portfolioAfter.hotels;
      this.alive(ep);
      if (spin.retriggerSpins > 0) {
        audio.levelUp();
        fx.coinShower(30);
        await banner(`+${spin.retriggerSpins} FREE SPINS`, 1500);
      }
      store.set({
        phase: 'spinning',
        fs: { ...store.state.fs!, spinsLeft: spin.spinsLeftAfter, spinsDone: spin.index + 1, total: spin.totalAfter, multiplier: spin.multiplier, banner: null },
      });
    }
    this.reels.killHighlights();
    store.set({ phase: 'presenting' });
    audio.fanfare(1);
    fx.coinShower(60);
    if (res.total / stake >= BIG_WIN_AT) await this.celebrate(res.total, stake, this.tierOf(res.total, stake) as 'big' | 'mega' | 'epic');
    this.alive(ep);
    await showOverlay({ kind: 'fsSummary', total: res.total, spins: res.totalSpinsPlayed, hotels: res.hotelsBuilt, multiplier: res.finalMultiplier, stake, retriggers: res.retriggers });
    this.alive(ep);
    store.set({ fs: null, fsSpin: null });
    this.setTheme('base');
    store.set({ phase: 'feature' });
  }

  private async presentFsSpin(spin: FsSpin, prevHouses: number[], prevHotels: boolean[], stake: number, ep: number) {
    const houses = [...prevHouses];
    const hotels = [...prevHotels];
    const base = spin.eval;
    // 1. property development
    if (spin.houseEvents.length) {
      // pulse the HOUSES symbols that did the building
      const cells: [number, number][] = [];
      spin.grid.forEach((col, i) => col.forEach((s, row) => s === 'HOUSES' && cells.push([i, row])));
      this.reels.showTrigger(cells);
      await this.sleep(500, true);
      for (const ev of spin.houseEvents) {
        houses[ev.plot] = ev.hotel ? 4 : ev.houses;
        if (ev.hotel) hotels[ev.plot] = true;
        const fs = store.state.fs!;
        store.set({ fs: { ...fs, houses: [...houses], hotels: [...hotels], banner: ev.hotel ? 'HOTEL BUILT' : null, multiplier: ev.hotel ? 1 + hotels.filter(Boolean).length : fs.multiplier } });
        audio.hammer();
        if (ev.hotel) { audio.levelUp(); fx.sparkles(window.innerWidth * 0.5, window.innerHeight * 0.2, 24, 300); }
        await this.sleep(ev.hotel ? 900 : 380, true);
        if (ev.groupCompleted) {
          const award = Math.round({ BROWN: 10, GREEN: 40, DBLUE: 150 }[ev.groupCompleted] * stake);
          store.set({ fs: { ...store.state.fs!, banner: `${ev.groupCompleted === 'DBLUE' ? 'DARK BLUE' : ev.groupCompleted} SET COMPLETE  +${gbp(award)}` } });
          audio.win('big');
          fx.coinShower(50);
          this.creditPaid(award);
          store.set({ fs: { ...store.state.fs!, total: store.state.fs!.total + award } });
          await this.sleep(1500, true);
        }
      }
      store.set({ fs: { ...store.state.fs!, banner: null } });
    }
    // 2. wins
    const win = spin.lineWin + spin.scatterWin;
    if (win > 0) {
      this.reels.showAllWins(base.lineWins, base.scatterMult > 0 ? base.scatterCells : []);
      audio.win(this.tierOf(win, stake));
      fx.coinShower(Math.min(60, 8 + Math.round((win / stake) * 3)));
      this.creditPaid(win);
      store.set({ fs: { ...store.state.fs!, total: store.state.fs!.total + win - 0 } });
      this.msg(`FREE SPIN WIN ${gbp(win)}`, 'win', spin.multiplier > 1 ? `Includes ×${spin.multiplier} property multiplier` : undefined);
      await this.sleep(store.state.turbo ? 700 : 1300, true);
    } else {
      await this.sleep(store.state.turbo ? 150 : 450, true);
    }
    this.reels.killHighlights();
    this.alive(ep);
  }

  private async runTour(f: Extract<Feature, { kind: 'TOUR' }>, stake: number, ep: number) {
    const res = f.result;
    await showOverlay({ kind: 'tourIntro', rolls: res.rollsAwarded, source: f.source });
    this.alive(ep);
    if (!this.board) {
      // The 3D scene could not be created (no WebGL). Pay the pre-calculated result with a plain summary.
      this.creditPaid(res.total);
    } else {
      store.set({ tourActive: true, theme: 'bonus', tour: { rollsLeft: res.rollsAwarded, mult: 1, total: 0, pot: 0, banner: null, canRoll: false, owned: {}, sub: null } });
      fx.setTheme('bonus');
      audio.playMusic('board');
      const board = this.board;
      await board.enter();
      this.alive(ep);
      await board.run(res, stake, {
        hud: (patch) => store.set({ tour: { ...store.state.tour!, ...patch } }),
        credit: (p) => this.creditPaid(p),
        waitRoll: () => this.waitRoll(),
        sleep: (ms) => this.sleep(ms, false),
        jackpot: async (level, amount) => {
          audio.jackpot(JACKPOT_LEVELS.indexOf(level));
          fx.coinShower(120);
          fx.confetti(80);
          await showOverlay({ kind: 'jackpot', level, amount, stake });
        },
        alive: () => this.alive(ep),
      }, store.state.turbo);
      this.alive(ep);
      await board.exit();
      store.set({ tourActive: false, tour: null });
    }
    this.alive(ep);
    this.setTheme('base');
    audio.fanfare(1);
    if (res.total / stake >= BIG_WIN_AT) await this.celebrate(res.total, stake, this.tierOf(res.total, stake) as 'big' | 'mega' | 'epic');
    this.alive(ep);
    await showOverlay({ kind: 'tourSummary', total: res.total, rolls: res.rollsTaken, stake, multiplier: res.finalMultiplier, jackpots: res.jackpots.map((j) => j.level) });
    this.alive(ep);
  }

  private waitRoll(): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const ep = this.epoch;
      const auto = window.setTimeout(() => go(), 6000);
      const go = () => {
        window.clearTimeout(auto);
        this.rollResolve = null;
        if (ep !== this.epoch) reject(new Cancelled());
        else resolve();
      };
      this.rollResolve = go;
      store.set({ tour: { ...store.state.tour!, canRoll: true } });
    });
  }

  /** The ROLL button on the board. */
  pressRoll() {
    audio.click();
    store.set({ tour: store.state.tour ? { ...store.state.tour, canRoll: false } : null });
    this.rollResolve?.();
  }

  // ----------------------------------------------------------------------------------------------------
  // OVERDRIVE: POWER GRID
  // ----------------------------------------------------------------------------------------------------
  /** Creates the Power Grid renderer the first time it is needed (a second WebGL canvas, kept hidden until used). */
  private ensureGrid(): Promise<void> {
    if (this.grid) return Promise.resolve();
    this.gridLoading ??= (async () => {
      try {
        const mod = await import('../render/powergrid');
        const scene = new mod.PowerGridScene();
        await scene.init(document.getElementById('grid-layer')!);
        this.grid = scene;
      } catch (e) {
        console.warn('Power Grid scene unavailable', e);
      } finally {
        this.gridLoading = null;
      }
    })();
    return this.gridLoading;
  }

  private reactorHuds(pg: PgResult, pulses: number): ReactorHud[] {
    return snapshotAfter(pg, pulses).map((r) => ({
      charge: r.charge,
      cashUnits: r.cashUnits,
      multSteps: r.multSteps,
      full: r.full,
      worth: Math.round(r.worthUnits * pg.stake),
    }));
  }

  private gridPatch(patch: Partial<GridHud>) {
    const g = store.state.grid;
    if (g) store.set({ grid: { ...g, ...patch } });
  }

  private liveTotal(reactors: ReactorHud[]) {
    return reactors.reduce((n, r) => n + r.worth, 0);
  }

  /** Waits for the CHARGE GRID button (or the Enter and Space keys). Autoplay presses it for the player. */
  private waitCharge(): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const ep = this.epoch;
      let auto = 0;
      const go = () => {
        window.clearTimeout(auto);
        this.chargeResolve = null;
        if (ep !== this.epoch) reject(new Cancelled());
        else resolve();
      };
      this.chargeResolve = go;
      this.gridPatch({ canCharge: true, stage: 'awaiting' });
      if (store.state.auto) auto = window.setTimeout(go, 1100);
    });
  }

  /** The CHARGE GRID button. */
  pressCharge() {
    if (!this.chargeResolve) return;
    audio.click();
    this.gridPatch({ canCharge: false });
    this.chargeResolve();
  }

  /**
   * Plays a Power Grid result that was decided before the feature began. The pulses, prizes and totals all come
   * from `pg`; this function only shows them. With `preview` set nothing is paid and no stake was taken.
   */
  private async runPowerGrid(pg: PgResult, od: OverdriveRoundResult | null, ep: number, preview: boolean) {
    const stake = pg.stake;
    const totalStake = od?.totalStake ?? stake;
    await this.ensureGrid();
    this.alive(ep);
    const scene = this.grid;
    const startHud: ReactorHud[] = this.reactorHuds(pg, 0);
    this.msg('OVERDRIVE: POWER GRID', 'feature', preview ? 'Preview only: no stake taken, nothing paid' : 'Five reels charged');
    this.reels.showTrigger([]);
    store.set({
      theme: 'grid',
      gridActive: true,
      odAnnounce: 'Power Grid. Five reactors, three pulses. Press Charge Grid for each pulse.',
      grid: {
        stage: 'intro',
        pulsesLeft: 3,
        pulseNo: 1,
        maxPulses: PG_MAX_PULSES,
        reactors: startHud,
        total: 0,
        fullGridAward: pg.fullGridAward || Math.round(pg.stake * 1150),
        canCharge: false,
        banner: null,
        preview,
        stake,
      },
    });
    fx.setTheme('bonus');
    audio.od.gridEntry();
    audio.after(3300, () => {
      if (store.state.gridActive) audio.playMusic('grid', 1.6);
    });
    if (scene) await scene.enter(stake);
    this.alive(ep);
    await showOverlay({ kind: 'gridIntro', stake });
    this.alive(ep);

    let hud = startHud;
    for (const pulse of pg.pulses) {
      this.alive(ep);
      this.gridPatch({ pulsesLeft: pulse.pulsesLeftBefore, pulseNo: pulse.n, banner: null });
      await this.waitCharge();
      this.alive(ep);
      this.gridPatch({ stage: 'pulsing', canCharge: false });
      const after = this.reactorHuds(pg, pulse.n);
      if (scene) await scene.pulse(pulse, hud, after, { quick: store.state.turbo, sleep: (ms) => this.sleep(ms), alive: () => this.alive(ep) });
      else await this.sleep(400);
      hud = after;
      this.gridPatch({ reactors: after, total: this.liveTotal(after), pulsesLeft: pulse.pulsesLeftAfter });
      this.alive(ep);
      const done = pulse.reactors.filter((r) => r.completed).length;
      if (done) store.set({ odAnnounce: `${done} reactor${done === 1 ? '' : 's'} fully charged.` });
    }

    if (pg.fullGrid) {
      this.gridPatch({ banner: 'FULL GRID', canCharge: false });
      store.set({ odAnnounce: 'All five reactors fully charged. Full grid award.' });
      audio.od.allFull();
      if (scene) await scene.fullGrid();
      else await this.sleep(1500);
      this.alive(ep);
      await this.sleep(1600);
    } else {
      this.gridPatch({ banner: pg.total > 0 ? 'FEATURE COMPLETE' : 'NO CHARGE BANKED' });
      await this.sleep(900);
    }

    // Collect: each reactor's prize is paid in turn, then the full-grid award, so the total is always the sum shown.
    this.gridPatch({ stage: 'collecting', banner: null });
    audio.od.calculating();
    await this.sleep(1200);
    let running = 0;
    for (let i = 0; i < pg.reactors.length; i++) {
      this.alive(ep);
      const f = pg.reactors[i];
      if (f.paid > 0) {
        running += f.paid;
        if (!preview) this.creditOd(f.paid);
        if (scene) await scene.collect(i, f.paid);
        else await this.sleep(300);
        this.gridPatch({ total: running });
        await this.sleep(250);
      }
    }
    if (pg.fullGridPaid > 0) {
      running += pg.fullGridPaid;
      if (!preview) this.creditOd(pg.fullGridPaid);
      this.gridPatch({ total: running, banner: 'FULL GRID AWARD' });
      audio.od.collect();
      await this.sleep(1000);
    }
    this.alive(ep);
    this.gridPatch({ stage: 'result', total: pg.total });
    // Celebrate only a return that beats the whole spin's stake; a smaller return is calm, and nothing is quiet.
    audio.od.result(pg.total > totalStake ? 'celebrate' : pg.total > 0 ? 'neutral' : 'none');
    store.set({ odAnnounce: `Power Grid returned ${gbp(pg.total)}.` });
    await showOverlay({ kind: 'gridSummary', result: pg, totalStake, odStake: stake, preview });
    this.alive(ep);

    if (scene) await scene.exit();
    store.set({ gridActive: false, grid: null });
    this.setTheme('base');
    this.reels.killHighlights();
  }

  /** Developer: shows a Power Grid scenario with no stake and no payout. */
  async previewPowerGrid(id: string) {
    if (store.state.phase !== 'idle' || this.wallet.activeRound) return;
    const sc = getOdScenario(id);
    if (!sc?.grid) return;
    const ep = this.epoch;
    store.set({ phase: 'feature', modal: null, forced: `${sc.id} (preview)` });
    this.msg('POWER GRID PREVIEW', 'info', 'Visual only: your balance is not touched');
    try {
      const pg = playPowerGrid(new SeededRng(1), 1000, sc.grid);
      this.odBudget = 0;
      await this.runPowerGrid(pg, null, ep, true);
      store.set({ phase: 'idle', forced: null });
      this.msg('PREVIEW ENDED', 'info', 'Nothing was staked or paid');
    } catch (e) {
      if (!(e instanceof Cancelled)) {
        console.error(e);
        this.grid?.abort();
        store.set({ phase: 'idle', forced: null, gridActive: false, grid: null, theme: 'base' });
      }
    }
  }

  // ----------------------------------------------------------------------------------------------------
  // Reset
  // ----------------------------------------------------------------------------------------------------
  /** Returns the demo to its opening state, whatever is happening. Safe during any animation. */
  async resetDemo() {
    this.epoch++;
    store.set({ phase: 'resetting', auto: false, autoCount: 0 });
    for (const t of [...this.timers]) t.resolve();
    this.timers.clear();
    cancelOverlays();
    this.rollResolve = null;
    this.reelLoopStop?.();
    this.reelLoopStop = null;
    this.chargeResolve = null;
    audio.cancelScheduled();
    gsap.globalTimeline.clear();
    fx.clear();
    this.board?.abort();
    this.grid?.abort();
    this.reels.overdrive.setMode(false);
    this.roundId = null;
    this.budget = 0;
    this.odBudget = 0;
    this.lastOverdrive = null;
    this.queued = null;
    this.queuedOd = null;
    this.reels.skip();
    this.reels.killHighlights();
    this.reels.setGrid(INITIAL_GRID);
    this.wallet.reset();
    store.set({
      phase: 'idle',
      theme: 'base',
      lastWin: 0,
      roundWin: 0,
      fs: null,
      fsSpin: null,
      tour: null,
      tourActive: false,
      grid: null,
      gridActive: false,
      od: false,
      odHud: { charged: [false, false, false, false, false], final: false, surge: 0 },
      odAnnounce: 'Demo reset. OVERDRIVE is off.',
      forced: null,
      winLines: null,
      ctaReset: false,
      balance: START_BALANCE,
      sessionStart: Date.now(),
      lastReminder: Date.now(),
      message: { text: 'DEMO RESET', kind: 'info', sub: 'Balance restored to £10,000 of fictional credit' },
    });
    fx.setTheme('base');
    audio.playMusic('lounge');
    audio.click();
    void OD_SCENARIOS;
  }

  closeFinalOverlay() {
    closeOverlay();
  }

  async toggleFullscreen() {
    const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> };
    const doc = document as Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => Promise<void> };
    try {
      if (!(document.fullscreenElement || doc.webkitFullscreenElement)) {
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
        else {
          this.msg('FULL SCREEN UNAVAILABLE', 'info', 'On iPhone, use Share → Add to Home Screen for a full-screen game');
          return;
        }
      } else if (document.exitFullscreen) await document.exitFullscreen();
      else await doc.webkitExitFullscreen?.();
    } catch {
      this.msg('FULL SCREEN UNAVAILABLE', 'info', 'Your browser blocked the request');
    }
  }
}

hooks.credit = () => undefined;
export const game = new GameController();
export { JACKPOTS, ROWS, type JackpotLevel };
