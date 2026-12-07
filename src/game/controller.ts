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
import { CryptoRng } from '../engine/rng';
import { classify, playRound, type Feature, type RoundResult } from '../engine/round';
import { getScenario } from '../engine/scenarios';
import { STRIPS } from '../engine/strips';
import { Wallet } from '../engine/wallet';
import { fx } from '../render/fx';
import { reducedMotion, startPerfMonitor } from '../render/perf';
import { ReelsView, type SpinPlan } from '../render/reels';
import { shouldStopAuto, type AutoConfig } from './autoplay';
import { reminderDue } from './prefs';
import { loadSymbols } from '../render/textures';
import type { BoardScene } from '../render/board3d';
import { Cancelled, cancelOverlays, closeOverlay, hooks, showOverlay } from './overlays';
import { gbp, signedGbp, store, stakeOf, type MsgKind, type Theme } from './store';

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
  private reelLoopStop: (() => void) | null = null;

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
  private autoNext(result: RoundResult) {
    if (!store.state.auto) return;
    const played = store.state.autoCount + 1;
    store.set({ autoCount: played });
    const why = shouldStopAuto(
      store.state.autoCfg,
      { totalWin: result.totalWin, stake: result.stake, featureCount: result.features.length, capped: result.capped },
      { played, balance: this.wallet.balance, startBalance: this.autoStartBalance, canAffordNext: this.wallet.canAfford(this.stake) },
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

  forceNext(id: string | null) {
    this.queued = id;
  }

  async spin(): Promise<void> {
    const s = store.state;
    if (s.phase !== 'idle') return;
    const stake = this.stake;
    if (!this.wallet.canAfford(stake)) {
      audio.error();
      this.msg('INSUFFICIENT BALANCE', 'error', `Your balance is below the ${gbp(stake, true)} stake. Choose a lower stake${this.wallet.balance < STAKES[0] ? ' or reset the demo' : ''}.`);
      this.checkBroke();
      return;
    }
    const scenarioId = this.queued;
    this.queued = null;
    const scenario = scenarioId ? getScenario(scenarioId) : undefined;
    this.counted = !scenario;
    const balanceBefore = this.wallet.balance;
    const id = this.wallet.begin(stake, this.counted);
    if (id === null) return;
    this.roundStartBalance = balanceBefore;
    this.roundId = id;
    const ep = this.epoch;
    this.skipFlag = false;
    store.set({ phase: 'spinning', lastWin: 0, roundWin: 0, forced: scenario?.id ?? null, ctaReset: false });
    this.msg(scenario ? `TEST ROUND: ${scenario.label.toUpperCase()}` : 'GOOD LUCK', 'info');
    this.reels.killHighlights();
    audio.spinStart();

    // The whole outcome is decided here, before any animation starts.
    const result = playRound(this.rng, stake, { scenario });
    this.lastRound = result;
    this.budget = result.totalWin;
    try {
      await this.runRound(result, ep);
      this.finishRound(result);
    } catch (e) {
      if (e instanceof Cancelled) return;
      console.error(e);
      this.abortRound();
    }
  }

  private abortRound() {
    // Defensive: if anything unexpected throws, settle what the engine already decided so no win is lost.
    if (this.roundId !== null && this.budget > 0) this.creditPaid(this.budget);
    if (this.roundId !== null) this.wallet.settle(this.roundId);
    this.roundId = null;
    store.set({ phase: 'idle', theme: 'base', overlay: null, fs: null, tourActive: false });
  }

  private creditPaid(amount: number) {
    if (this.roundId === null) return;
    const a = Math.max(0, Math.min(amount, this.budget));
    if (a <= 0) return;
    this.budget -= a;
    this.wallet.credit(this.roundId, a, this.counted);
    store.set({ roundWin: store.state.roundWin + a, lastWin: store.state.roundWin + a });
  }

  private finishRound(result: RoundResult) {
    if (this.roundId === null) return;
    // Pay any rounding remainder so the credited total equals the engine's total exactly.
    this.creditPaid(this.budget);
    const credited = this.wallet.settle(this.roundId);
    this.roundId = null;
    const total = result.totalWin;
    if (credited !== total) console.warn('Settlement mismatch', credited, total);
    const stake = result.stake;
    const net = total - stake;
    const kind = classify(total, stake);
    store.set({ phase: 'idle', theme: 'base', lastWin: total, forced: null });
    this.reels.killHighlights();
    if (kind === 'no-win') this.msg('NO WIN', 'none', 'Better luck on the next spin');
    else if (kind === 'partial-return') this.msg(`RETURNED ${gbp(total)}`, 'partial', `${gbp(stake - total)} less than your ${gbp(stake, true)} stake  ·  Net ${signedGbp(net)}`);
    else if (kind === 'stake-returned') this.msg('STAKE RETURNED', 'returned', `You got your ${gbp(stake, true)} back  ·  Net ${gbp(0)}`);
    else this.msg(`WIN ${gbp(total)}`, 'net-win', `Net ${signedGbp(net)} on a ${gbp(stake, true)} stake`);
    if (result.forced) this.msg(`TEST ROUND RESULT ${gbp(total)}`, 'info', 'Forced developer round: excluded from session statistics');
    this.checkBroke();
    this.autoNext(result);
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
  private async runRound(r: RoundResult, ep: number) {
    const { base } = r;
    await this.spinReels(base.grid, base.stops, STRIPS.base, ep);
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

  private async spinReels(target: Grid, stops: number[], strips: SymbolId[][], ep: number) {
    const anticipate = this.anticipation(target);
    this.reelLoopStop?.();
    this.reelLoopStop = audio.startReelLoop();
    const plan: SpinPlan = {
      target,
      strips,
      stops,
      turbo: store.state.turbo,
      anticipate,
      onStop: (i) => {
        audio.reelStop(i);
        if (i === REELS - 1) {
          this.reelLoopStop?.();
          this.reelLoopStop = null;
        }
      },
      onAnticipate: (i) => audio.anticipation(i),
    };
    await this.reels.spin(plan);
    this.reelLoopStop?.();
    this.reelLoopStop = null;
    this.alive(ep);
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
    fx.setTheme(t);
    audio.playMusic(t === 'free' ? 'free' : t === 'bonus' ? 'board' : 'lounge');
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
    gsap.globalTimeline.clear();
    fx.clear();
    this.board?.abort();
    this.roundId = null;
    this.budget = 0;
    this.queued = null;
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
