import { gsap } from 'gsap';
import { Application, BlurFilter, Container, Graphics, Sprite } from 'pixi.js';
import { REELS, ROWS, PAYLINES, type SymbolId } from '../engine/config';
import type { Grid, LineWin } from '../engine/evaluate';
import { symbolTexture } from './textures';
import { perfLevel, reducedMotion } from './perf';

import { CELL, GAP, PAD, DESIGN_W, DESIGN_H } from './geometry';
import { OverdriveLayer } from './overdriveLayer';
export { CELL, GAP, PAD, DESIGN_W, DESIGN_H };
const SYMBOL_SCALE = (CELL * 0.92) / 320;

/** Motion profile: accelerates smoothly, runs at constant speed, then decelerates to a gentle residual speed. */
function buildProfile(accel: number, decel: number, endSpeed: number): (u: number) => number {
  const N = 256;
  const sm = (x: number) => x * x * (3 - 2 * x);
  const cum = new Float64Array(N + 1);
  for (let i = 1; i <= N; i++) {
    const u = (i - 0.5) / N;
    const v = u < accel ? sm(u / accel) : u > 1 - decel ? endSpeed + (1 - endSpeed) * sm((1 - u) / decel) : 1;
    cum[i] = cum[i - 1] + v / N;
  }
  const total = cum[N];
  return (u: number) => {
    const x = Math.min(1, Math.max(0, u)) * N;
    const i = Math.min(N - 1, Math.floor(x));
    return (cum[i] + (cum[i + 1] - cum[i]) * (x - i)) / total;
  };
}
const PROFILE = buildProfile(0.14, 0.26, 0.2);

interface ReelState {
  container: Container;
  strip: Container;
  blur: BlurFilter;
  sprites: Sprite[];
  visible: Sprite[];
  column: SymbolId[];
  glow: Graphics;
  tween: gsap.core.Timeline | null;
  finish: (() => void) | null;
}

export interface SpinPlan {
  target: Grid;
  /** The physical strips and stop positions, so the ribbon reads the real reel strip. */
  strips: SymbolId[][];
  stops: number[];
  turbo: boolean;
  /** Reel indices that should build anticipation (a possible feature trigger is still on the table). */
  anticipate: number[];
  onStart?: (reel: number) => void;
  onStop?: (reel: number, column: SymbolId[]) => void;
  onAnticipate?: (reel: number) => void;
}

export class ReelsView {
  app!: Application;
  private root = new Container();
  private reels: ReelState[] = [];
  private fx = new Container();
  private ro?: ResizeObserver;
  private spinning = false;
  private highlight: { kill: () => void }[] = [];
  private lastP: number[] = [];
  /** OVERDRIVE reel overlays. Each one is a child of its reel, so it moves with the reel and stays aligned. */
  readonly overdrive = new OverdriveLayer();

  async init(host: HTMLElement, initial: Grid): Promise<void> {
    this.app = new Application();
    const dpr = Math.min(window.devicePixelRatio || 1, perfLevel() >= 2 ? 2 : 1.25);
    await this.app.init({
      resizeTo: host,
      backgroundAlpha: 0,
      antialias: true,
      resolution: dpr,
      autoDensity: true,
      powerPreference: 'high-performance',
    });
    host.appendChild(this.app.canvas);
    this.app.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:manipulation';
    this.app.stage.addChild(this.root);

    for (let i = 0; i < REELS; i++) {
      const container = new Container();
      container.x = PAD + i * (CELL + GAP);
      container.y = PAD;
      const maskG = new Graphics().rect(0, 0, CELL, ROWS * CELL).fill(0xffffff);
      container.addChild(maskG);
      const strip = new Container();
      strip.mask = maskG;
      container.addChild(strip);
      const glow = new Graphics();
      glow.alpha = 0;
      container.addChild(glow);
      const blur = new BlurFilter({ strengthX: 0, strengthY: 0, quality: 3 });
      this.reels.push({ container, strip, blur, sprites: [], visible: [], column: [], glow, tween: null, finish: null });
      this.overdrive.attach(i, container);
      this.root.addChild(container);
      this.lastP.push(0);
    }
    this.root.addChild(this.fx);
    this.overdrive.attachDividers(this.root, this.fx);
    this.setGrid(initial);

    const fit = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!w || !h) return;
      this.app.renderer.resize(w, h);
      const s = Math.min(w / DESIGN_W, h / DESIGN_H);
      this.root.scale.set(s);
      this.root.x = (w - DESIGN_W * s) / 2;
      this.root.y = (h - DESIGN_H * s) / 2;
    };
    this.ro = new ResizeObserver(fit);
    this.ro.observe(host);
    fit();
  }

  destroy() {
    this.overdrive.destroy();
    this.killHighlights();
    this.reels.forEach((r) => r.tween?.kill());
    this.ro?.disconnect();
    this.app.destroy(true, { children: true });
  }

  get isSpinning() {
    return this.spinning;
  }

  /** Scale of design pixels to CSS pixels. */
  get scale() {
    return this.root.scale.x;
  }

  private makeSprite(sym: SymbolId): Sprite {
    const sp = new Sprite(symbolTexture[sym]);
    sp.anchor.set(0.5);
    sp.scale.set(SYMBOL_SCALE);
    return sp;
  }

  private layout(reel: ReelState, ribbon: SymbolId[]) {
    // ribbon[0] is the symbol at index -1 (above the window).
    reel.strip.removeChildren();
    reel.sprites = ribbon.map((s, k) => {
      const sp = this.makeSprite(s);
      sp.x = CELL / 2;
      sp.y = (k - 1) * CELL + CELL / 2;
      reel.strip.addChild(sp);
      return sp;
    });
  }

  /** Instantly shows a grid (no animation). */
  setGrid(grid: Grid, fillers?: SymbolId[]) {
    grid.forEach((col, i) => {
      const reel = this.reels[i];
      const above = fillers?.[i] ?? 'TEN';
      reel.column = [...col];
      this.layout(reel, [above, ...col, above]);
      reel.visible = reel.sprites.slice(1, 1 + ROWS);
      reel.strip.y = 0;
    });
  }

  currentGrid(): Grid {
    return this.reels.map((r) => [...r.column]);
  }

  private buildRibbon(i: number, plan: SpinPlan, D: number): SymbolId[] {
    const strip = plan.strips[i];
    const len = strip.length;
    const stop = plan.stops[i];
    const prev = this.reels[i].column;
    const ribbon: SymbolId[] = [];
    ribbon.push(strip[(stop - 1 + len) % len]); // index -1
    for (let k = 0; k < D; k++) ribbon.push(k < ROWS ? plan.target[i][k] : strip[(stop + k) % len]);
    for (let k = 0; k < ROWS; k++) ribbon.push(prev[k]);
    return ribbon;
  }

  /** Spins all reels and resolves when the last one has settled. The outcome in `plan.target` is fixed. */
  spin(plan: SpinPlan): Promise<void> {
    this.spinning = true;
    const rm = reducedMotion();
    const turbo = plan.turbo || rm;
    const blurOn = perfLevel() >= 1 && !rm;
    const stagger = turbo ? 0.07 : 0.22;
    const baseT = turbo ? 0.5 : 0.95;
    const stepT = turbo ? 0.1 : 0.3;
    let extra = 0;

    return new Promise<void>((resolve) => {
      let remaining = REELS;
      for (let i = 0; i < REELS; i++) {
        const reel = this.reels[i];
        reel.tween?.kill();
        const antic = plan.anticipate.includes(i);
        const extraT = antic ? (turbo ? 0.5 : 1.15) : 0;
        extra += extraT;
        const T = baseT + i * stepT + extra;
        const D = Math.max(8, Math.round((turbo ? 30 : 24) * T * 0.8));
        const ribbon = this.buildRibbon(i, plan, D);
        this.layout(reel, ribbon);
        const total = D;
        const state = { p: 0, u: 0 };
        let lastP = 0;
        const apply = () => {
          reel.strip.y = -(total - state.p) * CELL;
          if (blurOn) {
            const v = Math.abs(state.p - lastP);
            const strength = Math.min(26, v * 7.5);
            reel.blur.strengthY = strength;
          }
          lastP = state.p;
        };
        const lift = 0.16;
        const tl = gsap.timeline({ delay: i * stagger, onStart: () => {
          if (blurOn) reel.strip.filters = [reel.blur];
          plan.onStart?.(i);
        } });
        tl.to(state, { p: -lift, duration: 0.11, ease: 'power2.out', onUpdate: apply });
        if (antic) tl.call(() => { plan.onAnticipate?.(i); this.pulseGlow(i, T); }, [], '>-0.05');
        tl.to(state, { u: 1, duration: T, ease: 'none', onUpdate: () => { state.p = -lift + (total + lift) * PROFILE(state.u); apply(); } });
        tl.to(state, { p: total + 0.13, duration: 0.1, ease: 'power2.out', onUpdate: apply });
        tl.call(() => {
          reel.strip.filters = [];
          reel.blur.strengthY = 0;
          this.landed(i, plan);
        });
        tl.to(state, { p: total, duration: 0.2, ease: 'power2.inOut', onUpdate: apply });
        tl.call(() => {
          this.settle(i, plan);
          if (--remaining === 0) {
            this.spinning = false;
            resolve();
          }
        });
        reel.tween = tl;
        reel.finish = () => {
          tl.kill();
          state.p = total;
          apply();
          reel.strip.filters = [];
          this.landed(i, plan, true);
          this.settle(i, plan);
          if (--remaining === 0) {
            this.spinning = false;
            resolve();
          }
        };
      }
    });
  }

  /** Slam-stop: every reel still moving snaps to its (already decided) final position. */
  skip() {
    for (let i = 0; i < REELS; i++) {
      const r = this.reels[i];
      const f = r.finish;
      r.finish = null;
      if (f && r.tween && r.tween.isActive()) {
        // Resolve quickly but visibly: jump to the end state.
        f();
      }
    }
  }

  private landed(i: number, plan: SpinPlan, quiet = false) {
    const reel = this.reels[i];
    reel.finish = null;
    reel.column = [...plan.target[i]];
    plan.onStop?.(i, reel.column);
    if (quiet || reducedMotion()) return;
    // Mechanical thud: a quick squash on the three visible symbols and a tiny shake of the reel window.
    const vis = reel.sprites.slice(1, 1 + ROWS);
    gsap.fromTo(vis.map((s) => s.scale), { y: SYMBOL_SCALE * 0.93 }, { y: SYMBOL_SCALE, duration: 0.28, ease: 'back.out(3)', stagger: 0.02 });
    gsap.fromTo(reel.container, { y: PAD + 3 }, { y: PAD, duration: 0.22, ease: 'elastic.out(1.2,0.4)' });
  }

  private settle(i: number, plan: SpinPlan) {
    const reel = this.reels[i];
    const col = plan.target[i];
    const above = plan.strips[i][(plan.stops[i] - 1 + plan.strips[i].length) % plan.strips[i].length];
    this.layout(reel, [above, ...col, above]);
    reel.visible = reel.sprites.slice(1, 1 + ROWS);
    reel.strip.y = 0;
    reel.tween = null;
  }

  private pulseGlow(i: number, dur: number) {
    const r = this.reels[i];
    r.glow.clear().roundRect(-4, -4, CELL + 8, ROWS * CELL + 8, 14).stroke({ width: 5, color: 0xffd45a, alpha: 1 });
    r.glow.alpha = 1;
    gsap.fromTo(r.glow, { alpha: 0.35 }, { alpha: 1, duration: 0.22, yoyo: true, repeat: Math.floor(dur / 0.22), ease: 'sine.inOut', onComplete: () => { r.glow.alpha = 0; } });
  }

  // ---------------------------------------------------------------------------------------------------------
  // Win presentation
  // ---------------------------------------------------------------------------------------------------------
  private cellCentre(reel: number, row: number): [number, number] {
    return [PAD + reel * (CELL + GAP) + CELL / 2, PAD + row * CELL + CELL / 2];
  }

  killHighlights() {
    this.highlight.forEach((h) => h.kill());
    this.highlight = [];
    this.fx.removeChildren().forEach((c) => c.destroy());
    this.reels.forEach((r) => r.visible.forEach((s) => { gsap.killTweensOf(s); gsap.killTweensOf(s.scale); s.alpha = 1; s.rotation = 0; s.scale.set(SYMBOL_SCALE); }));
  }

  /** Dim everything except `cells`, frame the cells in gold and make them pulse. */
  highlightCells(cells: [number, number][], opts: { dim?: boolean } = {}) {
    const keep = new Set(cells.map(([r, row]) => r * 10 + row));
    const rm = reducedMotion();
    this.reels.forEach((reel, r) => reel.visible.forEach((sp, row) => {
      if (keep.has(r * 10 + row)) return;
      if (opts.dim !== false) gsap.to(sp, { alpha: 0.32, duration: 0.25 });
    }));
    for (const [r, row] of cells) {
      const sp = this.reels[r].visible[row];
      if (!sp) continue;
      const [cx, cy] = this.cellCentre(r, row);
      const frame = new Graphics();
      frame.roundRect(cx - CELL / 2 + 3, cy - CELL / 2 + 3, CELL - 6, CELL - 6, 18).fill({ color: 0xffd45a, alpha: 0.12 }).stroke({ width: 5, color: 0xffd45a, alpha: 1 });
      frame.roundRect(cx - CELL / 2 + 8, cy - CELL / 2 + 8, CELL - 16, CELL - 16, 14).stroke({ width: 1.5, color: 0xfff6c4, alpha: 0.9 });
      frame.blendMode = 'add';
      this.fx.addChild(frame);
      const t1 = gsap.fromTo(frame, { alpha: 0.5 }, { alpha: 1, duration: 0.45, yoyo: true, repeat: -1, ease: 'sine.inOut' });
      this.highlight.push({ kill: () => t1.kill() });
      if (!rm) {
        const t2 = gsap.to(sp.scale, { x: SYMBOL_SCALE * 1.1, y: SYMBOL_SCALE * 1.1, duration: 0.42, yoyo: true, repeat: -1, ease: 'sine.inOut' });
        const t3 = gsap.fromTo(sp, { rotation: -0.035 }, { rotation: 0.035, duration: 0.5, yoyo: true, repeat: -1, ease: 'sine.inOut' });
        this.highlight.push({ kill: () => { t2.kill(); t3.kill(); } });
        // Light sweep clipped to the cell.
        const shine = new Graphics().poly([-30, CELL, 10, CELL, 70, 0, 30, 0]).fill({ color: 0xffffff, alpha: 0.5 });
        const mask = new Graphics().roundRect(cx - CELL / 2 + 6, cy - CELL / 2 + 6, CELL - 12, CELL - 12, 16).fill(0xffffff);
        shine.x = cx - CELL / 2 - 40;
        shine.y = cy - CELL / 2;
        shine.blendMode = 'add';
        shine.mask = mask;
        this.fx.addChild(mask, shine);
        const t4 = gsap.to(shine, { x: cx + CELL / 2 + 10, duration: 0.9, repeat: -1, repeatDelay: 0.9, ease: 'power1.inOut' });
        this.highlight.push({ kill: () => t4.kill() });
      }
    }
  }

  /** Draws an illuminated payline across the reels. */
  drawLine(win: Pick<LineWin, 'line' | 'count'>, colour = 0xffe28a) {
    const rows = PAYLINES[win.line];
    const pts: [number, number][] = [];
    pts.push([PAD - 6, this.cellCentre(0, rows[0])[1]]);
    for (let r = 0; r < REELS; r++) pts.push(this.cellCentre(r, rows[r]));
    pts.push([DESIGN_W - PAD + 6, this.cellCentre(REELS - 1, rows[REELS - 1])[1]]);
    const g = new Graphics();
    g.blendMode = 'add';
    this.fx.addChild(g);
    const prog = { t: 0 };
    const draw = () => {
      g.clear();
      const segs = pts.length - 1;
      const upto = prog.t * segs;
      const path = (w: number, a: number, c: number) => {
        g.moveTo(pts[0][0], pts[0][1]);
        for (let s = 0; s < segs; s++) {
          if (s + 1 <= upto) g.lineTo(pts[s + 1][0], pts[s + 1][1]);
          else if (s < upto) {
            const f = upto - s;
            g.lineTo(pts[s][0] + (pts[s + 1][0] - pts[s][0]) * f, pts[s][1] + (pts[s + 1][1] - pts[s][1]) * f);
          }
        }
        g.stroke({ width: w, color: c, alpha: a, cap: 'round', join: 'round' });
      };
      path(16, 0.18, colour);
      path(7, 0.55, colour);
      path(2.6, 1, 0xffffff);
    };
    const tw = gsap.to(prog, { t: 1, duration: reducedMotion() ? 0.01 : 0.45, ease: 'power2.out', onUpdate: draw });
    this.highlight.push({ kill: () => tw.kill() });
    draw();
  }

  /** Shows one payline's win, replacing whatever was highlighted. */
  showLineWin(win: LineWin) {
    this.killHighlights();
    this.highlightCells(win.cells);
    this.drawLine(win);
  }

  showAllWins(wins: LineWin[], extra: [number, number][] = []) {
    this.killHighlights();
    const cells: [number, number][] = [...extra];
    wins.forEach((w) => cells.push(...w.cells));
    this.highlightCells(cells);
    wins.forEach((w) => this.drawLine(w));
  }

  /** Pulses scatter-like symbols (feature trigger) without dimming the rest completely. */
  showTrigger(cells: [number, number][]) {
    this.killHighlights();
    this.highlightCells(cells);
  }

  /** The screen position (CSS px, relative to the host) of a cell centre, for floating win labels. */
  cellScreen(reel: number, row: number): { x: number; y: number } {
    const [cx, cy] = this.cellCentre(reel, row);
    const s = this.root.scale.x;
    return { x: this.root.x + cx * s, y: this.root.y + cy * s };
  }
}
