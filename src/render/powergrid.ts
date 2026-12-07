import { gsap } from 'gsap';
import { Application, Container, Graphics, Sprite, Text, TilingSprite, type Texture } from 'pixi.js';
import { audio } from '../audio/audio';
import { PG_SEGMENTS } from '../engine/overdrive/config';
import type { PgPulse, ReactorPulse } from '../engine/overdrive/powerGrid';
import { gbp, type ReactorHud } from '../game/store';
import { dotTexture, odTexture } from './overdrive/art';
import { perfLevel, reducedMotion } from './perf';

/**
 * OVERDRIVE: POWER GRID, the scene. Five reactors built from the graphics library (glass, cap, coils, collar,
 * base, segments and plaques), a flowing conduit bus, a slow ambient glow and sparks.
 *
 * The scene decides nothing. Every number it shows is handed in by the controller from the result that was
 * decided before the feature began. It runs in its own canvas, which is created the first time Power Grid is
 * needed and hidden again afterwards. Layout adapts to the shape of the screen: five reactors in a row on a wide
 * screen, three above two on a tall one.
 *
 * Motion is gentle on purpose: nothing flashes faster than a slow fade, and with reduced motion there are no
 * bursts, no travelling sparks and no ambient drift. Values still change, so nothing is lost.
 */

// Reactor design units. Everything inside a reactor is placed in these, then the whole reactor is scaled.
const RW = 196;
const RH = 586;
const GLASS = { x: 36, y: 52, w: 124, h: 316 };
const SEG = { w: 90, h: 44, gap: 5, x: 53, bottom: 330 };
const BLUE = 0x6fb8ff;
const GOLD = 0xffd36a;
const MAGENTA = 0xff5fd8;
const WHITE = 0xffffff;

const segY = (k: number) => SEG.bottom - SEG.h * (k + 1) - SEG.gap * k;

interface Opts {
  quick: boolean;
  sleep: (ms: number) => Promise<void>;
  alive: () => void;
}

const font = () => getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif';
const serif = () => getComputedStyle(document.documentElement).getPropertyValue('--serif').trim() || 'Georgia, serif';

interface Texs {
  glass: Texture;
  cap: Texture;
  base: Texture;
  coil: Texture;
  segOff: Texture;
  segOn: Texture;
  segFull: Texture;
  collar: Texture;
  display: Texture;
  plaque: Texture;
  multDormant: Texture;
  multArmed: Texture;
  conduit: Texture;
  bgFar: Texture;
  floor: Texture;
  glow: Texture;
  burst: Texture;
  spark: Texture;
}

const sprite = (t: Texture, x = 0, y = 0, w?: number, h?: number) => {
  const s = new Sprite(t);
  s.x = x;
  s.y = y;
  if (w) s.width = w;
  if (h) s.height = h;
  return s;
};

class Reactor {
  readonly root = new Container();
  readonly capTip = { x: RW / 2, y: 6 };
  private segs: Sprite[] = [];
  private glowLiquid: Sprite;
  private lockGlow: Sprite;
  private baseText: Text;
  private worthText: Text;
  private multSprite: Sprite;
  private multText: Text;
  private popup = new Container();
  private popupText: Text;
  private shown: ReactorHud = { charge: 0, cashUnits: 0, multSteps: 0, full: false, worth: 0 };
  private shownWorth = 0;
  private sparks: { s: Sprite; vx: number; vy: number; life: number }[] = [];

  constructor(
    readonly index: number,
    private t: Texs,
    private tw: (target: object, vars: gsap.TweenVars) => Promise<void>,
  ) {
    const r = this.root;
    r.eventMode = 'none';

    // dark tube interior, then the glowing charge, then the segments, then the glass on top
    const inside = new Graphics().roundRect(GLASS.x + 8, GLASS.y + 10, GLASS.w - 16, GLASS.h - 20, 14).fill({ color: 0x050a1c, alpha: 0.82 });
    r.addChild(inside);
    this.glowLiquid = sprite(dotTexture(), RW / 2, GLASS.y + GLASS.h - 40);
    this.glowLiquid.anchor.set(0.5);
    this.glowLiquid.blendMode = 'add';
    this.glowLiquid.tint = BLUE;
    this.glowLiquid.scale.set(0);
    this.glowLiquid.alpha = 0;
    r.addChild(this.glowLiquid);
    for (let k = 0; k < PG_SEGMENTS; k++) {
      const s = new Sprite(t.segOff);
      s.anchor.set(0.5);
      s.scale.set(SEG.w / t.segOff.width, SEG.h / t.segOff.height);
      s.x = SEG.x + SEG.w / 2;
      s.y = segY(k) + SEG.h / 2;
      this.segs.push(s);
      r.addChild(s);
    }
    r.addChild(sprite(t.glass, GLASS.x, GLASS.y, 124, 316));
    r.addChild(sprite(t.coil, 14, 52, 168, 34));
    r.addChild(sprite(t.coil, 14, 332, 168, 34));
    r.addChild(sprite(t.cap, 10, 0, 176, 64));
    r.addChild(sprite(t.collar, 16, 350, 164, 44));
    r.addChild(sprite(t.base, 0, 372, 196, 96));

    this.lockGlow = sprite(dotTexture(), RW / 2, GLASS.y + GLASS.h / 2);
    this.lockGlow.anchor.set(0.5);
    this.lockGlow.blendMode = 'add';
    this.lockGlow.tint = GOLD;
    this.lockGlow.scale.set(5.4, 7.4);
    this.lockGlow.alpha = 0;
    r.addChild(this.lockGlow);

    const label = { fontFamily: font(), fontWeight: '800', fill: 0xbfe0ff, fontSize: 30, letterSpacing: 2 } as const;
    this.baseText = new Text({ text: `0/${PG_SEGMENTS}`, style: label });
    this.baseText.anchor.set(0.5);
    this.baseText.x = RW / 2;
    this.baseText.y = 372 + 46;
    r.addChild(this.baseText);

    r.addChild(sprite(t.plaque, 0, 474, 196, 62));
    this.worthText = new Text({ text: gbp(0), style: { fontFamily: serif(), fontWeight: '900', fill: 0xffe6a0, fontSize: 28, stroke: { color: 0x1a0f00, width: 3 } } });
    this.worthText.anchor.set(0.5);
    this.worthText.x = RW / 2;
    this.worthText.y = 474 + 31;
    r.addChild(this.worthText);

    this.multSprite = sprite(t.multDormant, (RW - 104) / 2, 542, 104, 44);
    r.addChild(this.multSprite);
    this.multText = new Text({ text: '×1', style: { fontFamily: serif(), fontWeight: '900', fill: 0xd9def0, fontSize: 24 } });
    this.multText.anchor.set(0.5);
    this.multText.x = RW / 2;
    this.multText.y = 542 + 22;
    r.addChild(this.multText);

    // award read-out that rises from the reactor (cash and bonuses)
    const pd = sprite(t.display, 0, 0, 156, 75);
    pd.anchor.set(0.5);
    this.popup.addChild(pd);
    this.popupText = new Text({ text: '', style: { fontFamily: serif(), fontWeight: '900', fill: 0xbfe6ff, fontSize: 24 } });
    this.popupText.anchor.set(0.5);
    this.popup.addChild(this.popupText);
    this.popup.x = RW / 2;
    this.popup.y = 250;
    this.popup.alpha = 0;
    r.addChild(this.popup);
    r.pivot.set(RW / 2, 0);
  }

  private segTex(k: number, hud: ReactorHud) {
    if (k >= hud.charge) return this.t.segOff;
    return hud.full ? this.t.segFull : this.t.segOn;
  }

  /** Sets every part to match `hud`, without animation. */
  setState(hud: ReactorHud) {
    this.shown = { ...hud };
    for (let k = 0; k < PG_SEGMENTS; k++) {
      this.segs[k].texture = this.segTex(k, hud);
      this.segs[k].scale.set(SEG.w / this.segs[k].texture.width, SEG.h / this.segs[k].texture.height);
    }
    this.syncLiquid();
    this.lockGlow.alpha = hud.full ? 0.45 : 0;
    this.baseText.text = hud.full ? 'FULL' : `${hud.charge}/${PG_SEGMENTS}`;
    this.baseText.style.fill = hud.full ? 0xffe39a : 0xbfe0ff;
    this.setWorth(hud.worth);
    this.setMult(hud);
  }

  private syncLiquid() {
    const c = this.shown.charge / PG_SEGMENTS;
    this.glowLiquid.tint = this.shown.full ? GOLD : BLUE;
    this.glowLiquid.scale.set(c * 5.4, c * 6.2);
    this.glowLiquid.alpha = c ? 0.35 + c * 0.25 : 0;
    this.glowLiquid.y = GLASS.y + GLASS.h - 20 - (c * 250) / 2;
  }

  private setWorth(pence: number) {
    this.shownWorth = pence;
    this.worthText.text = gbp(pence);
    const f = Math.min(1, 168 / Math.max(1, this.worthText.width));
    this.worthText.scale.set(f);
  }

  private setMult(hud: ReactorHud) {
    const armed = hud.multSteps > 0;
    this.multSprite.texture = armed ? this.t.multArmed : this.t.multDormant;
    this.multText.text = `×${1 + hud.multSteps}`;
    this.multText.style.fill = armed ? 0xffd9f7 : 0xaab4d0;
  }

  /** Counts the plaque up to a new value. */
  countTo(pence: number, quick: boolean): Promise<void> {
    const o = { v: this.shownWorth };
    if (reducedMotion() || pence === this.shownWorth) {
      this.setWorth(pence);
      return Promise.resolve();
    }
    return this.tw(o, { v: pence, duration: quick ? 0.25 : 0.6, ease: 'power2.out', onUpdate: () => this.setWorth(Math.round(o.v)), onComplete: () => this.setWorth(pence) });
  }

  /** Lights segment `k` (0-based), with a small pop and a puff of light. */
  async fillSegment(k: number, hud: ReactorHud, quick: boolean) {
    const s = this.segs[k];
    s.texture = hud.full ? this.t.segFull : this.t.segOn;
    const base = SEG.w / s.texture.width;
    const baseY = SEG.h / s.texture.height;
    s.scale.set(base, baseY);
    this.shown = { ...this.shown, charge: Math.max(this.shown.charge, k + 1) };
    this.syncLiquid();
    this.baseText.text = `${this.shown.charge}/${PG_SEGMENTS}`;
    if (!reducedMotion()) {
      s.scale.set(base * 1.18, baseY * 1.3);
      await this.tw(s.scale, { x: base, y: baseY, duration: quick ? 0.12 : 0.28, ease: 'back.out(2.2)' });
    }
  }

  /** A cash award: the read-out rises above the glass. */
  async showAward(text: string, color: number, quick: boolean) {
    this.popupText.text = text;
    this.popupText.style.fill = color;
    const f = Math.min(1.3, 112 / Math.max(1, this.popupText.width));
    this.popupText.scale.set(f);
    this.popup.alpha = 0;
    this.popup.y = 270;
    this.popup.scale.set(0.7);
    const d = reducedMotion() ? 0.01 : quick ? 0.18 : 0.4;
    await this.tw(this.popup, { alpha: 1, y: 230, duration: d, ease: 'power2.out' });
    this.popup.scale.set(1);
    await this.tw(this.popup, { alpha: 0, y: 200, duration: quick ? 0.25 : 0.7, delay: quick ? 0.1 : 0.55, ease: 'power1.in' });
  }

  async awardMultiplier(hud: ReactorHud, quick: boolean) {
    this.setMult(hud);
    if (reducedMotion()) return;
    const sx = 104 / this.multSprite.texture.width;
    const sy = 44 / this.multSprite.texture.height;
    this.multSprite.anchor.set(0.5);
    this.multSprite.position.set(RW / 2, 542 + 22);
    this.multSprite.scale.set(sx * 1.4, sy * 1.4);
    await this.tw(this.multSprite.scale, { x: sx, y: sy, duration: quick ? 0.15 : 0.4, ease: 'back.out(2)' });
  }

  /** The reactor reaches full charge: segments turn gold in a ripple, the glass glows and the reactor locks. */
  async complete(hud: ReactorHud, quick: boolean) {
    this.shown = { ...hud };
    for (let k = 0; k < PG_SEGMENTS; k++) {
      this.segs[k].texture = this.t.segFull;
      this.segs[k].scale.set(SEG.w / this.t.segFull.width, SEG.h / this.t.segFull.height);
      if (!reducedMotion()) await this.tw(this.segs[k], { alpha: 0.6, duration: 0.03 }).then(() => this.tw(this.segs[k], { alpha: 1, duration: quick ? 0.05 : 0.11 }));
    }
    this.syncLiquid();
    this.baseText.text = 'FULL';
    this.baseText.style.fill = 0xffe39a;
    this.setWorth(hud.worth);
    this.lockGlow.alpha = 0;
    await this.tw(this.lockGlow, { alpha: 0.55, duration: reducedMotion() ? 0.01 : 0.9, ease: 'sine.out' });
    if (!reducedMotion()) this.burst(18, GOLD);
  }

  /** A short shower of sparks from the reactor's cap. */
  burst(n: number, tint: number) {
    if (perfLevel() === 0 || reducedMotion()) return;
    const count = perfLevel() >= 2 ? n : Math.ceil(n / 2);
    for (let i = 0; i < count; i++) {
      const s = sprite(dotTexture(), RW / 2, 60);
      s.anchor.set(0.5);
      s.blendMode = 'add';
      s.tint = tint;
      s.scale.set(0.35 + Math.random() * 0.3);
      this.root.addChild(s);
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6;
      const sp = 140 + Math.random() * 260;
      this.sparks.push({ s, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.7 + Math.random() * 0.5 });
    }
  }

  update(dt: number, time: number) {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.life -= dt;
      p.vy += 520 * dt;
      p.s.x += p.vx * dt;
      p.s.y += p.vy * dt;
      p.s.alpha = Math.max(0, p.life);
      if (p.life <= 0) {
        p.s.destroy();
        this.sparks.splice(i, 1);
      }
    }
    if (this.shown.full && !reducedMotion()) this.lockGlow.alpha = 0.45 + 0.1 * Math.sin(time * 1.6 + this.index);
    else if (this.shown.charge && !reducedMotion()) this.glowLiquid.alpha = 0.4 + (this.shown.charge / PG_SEGMENTS) * 0.25 + 0.05 * Math.sin(time * 2.1 + this.index);
  }

  clearSparks() {
    for (const p of this.sparks) p.s.destroy();
    this.sparks = [];
  }

  get hud() {
    return this.shown;
  }
}

export class PowerGridScene {
  private host!: HTMLElement;
  private app!: Application;
  private root = new Container();
  private bgFar!: Sprite;
  private floor!: Sprite;
  private glow!: Sprite;
  private burst!: Sprite;
  private core!: Sprite;
  private buses: TilingSprite[] = [];
  private busGlow = new Graphics();
  private bolts = new Graphics();
  private ambient: { s: Sprite; x: number; y: number; vy: number; ph: number }[] = [];
  private reactors: Reactor[] = [];
  private layer = new Container();
  private t!: Texs;
  private ro?: ResizeObserver;
  private tweens = new Set<{ tween: gsap.core.Tween; resolve: () => void }>();
  private time = 0;
  private running = false;
  private flow = 1;
  private stake = 0;
  private coreAt = { x: 0, y: 0 };
  private flowTween: gsap.core.Tween | null = null;
  private ready = false;

  /** Starts a tween that resolves when it ends, or immediately if the scene is aborted. */
  private tw = (target: object, vars: gsap.TweenVars): Promise<void> =>
    new Promise<void>((resolve) => {
      const rec = { tween: null as unknown as gsap.core.Tween, resolve };
      const done = () => {
        this.tweens.delete(rec);
        resolve();
      };
      rec.tween = gsap.to(target, { ...vars, onComplete: () => { vars.onComplete?.(); done(); }, onInterrupt: done });
      this.tweens.add(rec);
    });

  async init(host: HTMLElement): Promise<void> {
    this.host = host;
    const [bgFar, floor, glow, burst, spark, glass, cap, base, coil, segOff, segOn, segFull, collar, display, plaque, multDormant, multArmed, conduit] = await Promise.all([
      odTexture('grid-bg-far', 1280, 720),
      odTexture('grid-floor', 1280, 300),
      odTexture('grid-glow', 1280, 720),
      odTexture('transition-burst', 1280, 720),
      odTexture('particle-spark', 64, 64),
      odTexture('reactor-glass', 248, 632),
      odTexture('reactor-cap', 352, 128),
      odTexture('reactor-base', 392, 192),
      odTexture('reactor-coil', 336, 68),
      odTexture('reactor-segment-off', 200, 104),
      odTexture('reactor-segment-on', 200, 104),
      odTexture('reactor-segment-full', 200, 104),
      odTexture('reactor-collar', 328, 88),
      odTexture('reactor-display', 208, 100),
      odTexture('plaque-reward', 392, 124),
      odTexture('plaque-multiplier-dormant', 208, 88),
      odTexture('plaque-multiplier-armed', 208, 88),
      odTexture('conduit-tile', 128, 32),
    ]);
    this.t = { glass, cap, base, coil, segOff, segOn, segFull, collar, display, plaque, multDormant, multArmed, conduit, bgFar, floor, glow, burst, spark };

    this.app = new Application();
    const dpr = Math.min(window.devicePixelRatio || 1, perfLevel() >= 2 ? 2 : 1.25);
    await this.app.init({ resizeTo: host, backgroundAlpha: 0, antialias: true, resolution: dpr, autoDensity: true });
    host.appendChild(this.app.canvas);
    this.app.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none';
    this.app.ticker.stop();
    this.app.stage.addChild(this.root);

    this.bgFar = new Sprite(bgFar);
    this.floor = new Sprite(floor);
    this.glow = new Sprite(glow);
    this.glow.blendMode = 'add';
    this.burst = new Sprite(burst);
    this.burst.blendMode = 'add';
    this.burst.alpha = 0;
    this.core = new Sprite(dotTexture());
    this.core.anchor.set(0.5);
    this.core.blendMode = 'add';
    this.core.tint = BLUE;
    this.bolts.blendMode = 'add';
    this.busGlow.blendMode = 'add';
    this.root.addChild(this.bgFar, this.glow, this.floor, this.busGlow, this.layer, this.bolts, this.core, this.burst);

    for (let i = 0; i < 5; i++) {
      const r = new Reactor(i, this.t, this.tw);
      this.reactors.push(r);
      this.layer.addChild(r.root);
    }
    const n = reducedMotion() ? 0 : perfLevel() >= 2 ? 26 : perfLevel() === 1 ? 10 : 0;
    for (let k = 0; k < n; k++) {
      const s = new Sprite(dotTexture());
      s.anchor.set(0.5);
      s.blendMode = 'add';
      s.tint = k % 4 === 0 ? MAGENTA : BLUE;
      s.scale.set(0.12 + Math.random() * 0.2);
      this.root.addChildAt(s, 3);
      this.ambient.push({ s, x: Math.random(), y: Math.random(), vy: 0.015 + Math.random() * 0.03, ph: Math.random() * 6 });
    }
    for (let k = 0; k < 2; k++) {
      const b = new TilingSprite({ texture: conduit, width: 100, height: 16 });
      b.tileScale.set(0.5);
      this.buses.push(b);
      this.layer.addChildAt(b, 0);
    }
    this.ro = new ResizeObserver(() => this.layout());
    this.ro.observe(host);
    this.ready = true;
    this.root.visible = false;
  }

  // -------------------------------------------------------------------------------------------------------
  // Layout
  // -------------------------------------------------------------------------------------------------------
  private layout() {
    if (!this.ready) return;
    const W = this.host.clientWidth;
    const H = this.host.clientHeight;
    if (!W || !H) return;
    this.app.renderer.resize(W, H);

    // backdrop: cover the screen
    const cover = Math.max(W / 1280, H / 720);
    this.bgFar.scale.set(cover);
    this.bgFar.x = (W - 1280 * cover) / 2;
    this.bgFar.y = (H - 720 * cover) / 2;
    this.glow.scale.set(cover);
    this.glow.x = this.bgFar.x;
    this.glow.y = this.bgFar.y;
    this.burst.scale.set(cover);
    this.burst.x = this.bgFar.x;
    this.burst.y = this.bgFar.y;
    const fw = W / 1280;
    this.floor.scale.set(fw);
    this.floor.x = 0;
    this.floor.y = H - 300 * fw * 0.8;

    // the HUD (DOM) sits above and below the reactors; leave it room
    const tall = W / H < 0.95;
    const top = tall ? 132 : Math.max(64, H * 0.13);
    const bottom = tall ? 96 : Math.max(84, H * 0.17);
    const bandH = Math.max(80, H - top - bottom);
    const gap = 18;
    const busRoom = 26;
    const rows = tall ? [3, 2] : [5];
    const rowH = RH + busRoom;
    const needW = tall ? 3 * RW + 2 * gap : 5 * RW + 4 * gap;
    const needH = rows.length * rowH + (rows.length - 1) * 14;
    const s = Math.min(1.1, (W - 16) / needW, bandH / needH);
    const usedH = needH * s;
    let y0 = top + (bandH - usedH) / 2;
    let idx = 0;
    this.buses.forEach((b) => (b.visible = false));
    rows.forEach((count, ri) => {
      const rowW = (count * RW + (count - 1) * gap) * s;
      let x0 = (W - rowW) / 2;
      const ry = y0 + busRoom * s;
      for (let c = 0; c < count; c++) {
        const r = this.reactors[idx++];
        r.root.scale.set(s);
        r.root.x = x0 + (RW / 2) * s;
        r.root.y = ry;
        x0 += (RW + gap) * s;
      }
      const first = this.reactors[idx - count];
      const last = this.reactors[idx - 1];
      const bus = this.buses[ri];
      bus.visible = true;
      bus.x = first.root.x;
      bus.y = ry - 14 * s;
      bus.width = Math.max(1, last.root.x - first.root.x);
      bus.height = 16 * s;
      bus.tileScale.set(0.5 * s);
      y0 += rowH * s + 14 * s;
    });
    // energy source above the first row
    this.coreAt = { x: W / 2, y: top + (bandH - usedH) / 2 - 6 };
    this.coreAt.y = Math.max(18, this.coreAt.y);
    this.core.x = this.coreAt.x;
    this.core.y = this.coreAt.y;
    this.core.scale.set(Math.max(0.6, s) * 1.4);
    this.drawBus();
    this.render();
  }

  private drawBus() {
    const g = this.busGlow;
    g.clear();
    for (const b of this.buses) {
      if (!b.visible) continue;
      g.rect(b.x - 4, b.y - 4, b.width + 8, b.height + 8).fill({ color: 0x3a7cff, alpha: 0.12 });
    }
    // a drop from each reactor's cap up to its bus
    for (const r of this.reactors) {
      const s = r.root.scale.x;
      g.rect(r.root.x - 2 * s, r.root.y - 14 * s, 4 * s, 16 * s).fill({ color: 0x6fb8ff, alpha: 0.5 });
    }
  }

  private render() {
    if (this.ready) this.app.renderer.render(this.app.stage);
  }

  // -------------------------------------------------------------------------------------------------------
  // Ticker
  // -------------------------------------------------------------------------------------------------------
  private tick = () => {
    if (!this.running) return;
    const dt = Math.min(0.05, gsap.ticker.deltaRatio(60) / 60);
    this.time += dt;
    const W = this.host.clientWidth;
    const H = this.host.clientHeight;
    const calm = reducedMotion();
    if (!calm) {
      this.glow.alpha = 0.7 + 0.2 * Math.sin(this.time * 0.9);
      this.core.alpha = 0.7 + 0.2 * Math.sin(this.time * 1.7);
      for (const b of this.buses) b.tilePosition.x += 40 * this.flow * dt * b.tileScale.x * 2;
      for (const p of this.ambient) {
        p.y -= p.vy * dt;
        if (p.y < -0.05) {
          p.y = 1.05;
          p.x = Math.random();
        }
        p.s.x = p.x * W + Math.sin(this.time * 0.8 + p.ph) * 12;
        p.s.y = p.y * H;
        p.s.alpha = 0.25 + 0.2 * Math.sin(this.time * 1.5 + p.ph);
      }
    } else {
      this.glow.alpha = 0.75;
    }
    for (const r of this.reactors) r.update(dt, this.time);
    this.render();
  };

  private start() {
    if (this.running) return;
    this.running = true;
    gsap.ticker.add(this.tick);
  }

  private stop() {
    this.running = false;
    gsap.ticker.remove(this.tick);
  }

  // -------------------------------------------------------------------------------------------------------
  // Public API (used by the controller)
  // -------------------------------------------------------------------------------------------------------
  /** Shows the scene with every reactor empty. */
  async enter(stake: number): Promise<void> {
    this.stake = stake;
    this.host.style.display = 'block';
    this.root.visible = true;
    const zero: ReactorHud = { charge: 0, cashUnits: 0, multSteps: 0, full: false, worth: 0 };
    this.reactors.forEach((r) => {
      r.clearSparks();
      r.setState(zero);
    });
    this.bolts.clear();
    this.layout();
    this.start();
    const calm = reducedMotion();
    this.root.alpha = 0;
    this.burst.alpha = 0;
    await this.tw(this.root, { alpha: 1, duration: calm ? 0.2 : 0.7, ease: 'sine.out' });
    if (calm) return;
    // reactors rise into place, one after another
    const rise = this.reactors.map((r, i) => {
      const y = r.root.y;
      r.root.y = y + 50;
      r.root.alpha = 0;
      return this.tw(r.root, { y, alpha: 1, duration: 0.7, delay: i * 0.12, ease: 'power3.out' });
    });
    // a soft light wash: capped at a third of full strength and slow, so it never reads as a flash
    this.burst.alpha = 0;
    const wash = this.tw(this.burst, { alpha: 0.3, duration: 0.5, ease: 'sine.in' }).then(() => this.tw(this.burst, { alpha: 0, duration: 1.1, ease: 'sine.out' }));
    await Promise.all([...rise, wash]);
  }

  async exit(): Promise<void> {
    await this.tw(this.root, { alpha: 0, duration: reducedMotion() ? 0.15 : 0.6, ease: 'sine.in' });
    this.hide();
  }

  /** Stops everything at once. Safe to call at any time, including when nothing is running. */
  abort() {
    for (const rec of [...this.tweens]) {
      rec.tween.kill();
      rec.resolve();
    }
    this.tweens.clear();
    this.hide();
  }

  private hide() {
    this.stop();
    this.flowTween?.kill();
    this.flowTween = null;
    this.flow = 1;
    this.reactors.forEach((r) => r.clearSparks());
    this.bolts?.clear();
    this.root.visible = false;
    this.root.alpha = 1;
    this.host.style.display = '';
  }

  /** One reactor's bolt from the source: an energy ball travels while a jagged line flickers behind it. */
  private async travel(i: number, quick: boolean): Promise<void> {
    const r = this.reactors[i];
    const s = r.root.scale.x;
    const to = { x: r.root.x, y: r.root.y + r.capTip.y * s };
    const from = this.coreAt;
    audio.od.travel(i);
    if (reducedMotion()) return;
    const orb = new Sprite(dotTexture());
    orb.anchor.set(0.5);
    orb.blendMode = 'add';
    orb.tint = WHITE;
    orb.scale.set(0.9 * Math.max(0.6, s));
    orb.x = from.x;
    orb.y = from.y;
    this.root.addChild(orb);
    const line = new Graphics();
    line.blendMode = 'add';
    this.root.addChildAt(line, this.root.children.length - 2);
    const o = { p: 0 };
    const mid = { x: (from.x + to.x) / 2 + (to.x - from.x) * 0.1, y: Math.min(from.y, to.y) + 10 };
    const at = (p: number) => ({
      x: (1 - p) * (1 - p) * from.x + 2 * (1 - p) * p * mid.x + p * p * to.x,
      y: (1 - p) * (1 - p) * from.y + 2 * (1 - p) * p * mid.y + p * p * to.y,
    });
    await this.tw(o, {
      p: 1,
      duration: quick ? 0.2 : 0.42,
      ease: 'power2.in',
      onUpdate: () => {
        const q = at(o.p);
        orb.x = q.x;
        orb.y = q.y;
        line.clear();
        line.moveTo(from.x, from.y);
        const steps = 12;
        for (let k = 1; k <= steps; k++) {
          const p = (k / steps) * o.p;
          const pt = at(p);
          line.lineTo(pt.x + (Math.random() - 0.5) * 9 * s, pt.y + (Math.random() - 0.5) * 9 * s);
        }
        line.stroke({ width: 3 * Math.max(0.7, s), color: 0xbfe0ff, alpha: 0.6 });
      },
    });
    orb.destroy();
    this.tw(line, { alpha: 0, duration: 0.25 }).then(() => line.destroy());
  }

  /**
   * Plays one pulse. `before` and `after` are the reactors' state either side of it; `pulse` says what each one
   * received. The reactors are shown receiving energy in order, left to right, a short moment apart.
   */
  async pulse(pulse: PgPulse, before: ReactorHud[], after: ReactorHud[], o: Opts): Promise<void> {
    const q = o.quick;
    const slow = q ? 0.45 : 1;
    audio.od.pulseStart();
    this.flowTween?.kill();
    this.flow = 5;
    if (!reducedMotion()) await this.tw(this.core.scale, { x: this.core.scale.x * 1.35, y: this.core.scale.y * 1.35, duration: 0.3 * slow, yoyo: true, repeat: 1, ease: 'sine.inOut' });
    o.alive();

    const jobs: Promise<void>[] = [];
    pulse.reactors.forEach((rp, i) => {
      if (rp.outcome === 'locked') return;
      jobs.push(
        (async () => {
          if (!reducedMotion()) await o.sleep(i * 130 * slow);
          o.alive();
          await this.travel(i, q);
          o.alive();
          await this.receive(i, rp, before[i], after[i], q);
        })(),
      );
    });
    await Promise.all(jobs);
    o.alive();
    if (!pulse.charged) audio.od.dead();
    // the plaques settle on their new values
    await Promise.all(this.reactors.map((r, i) => r.countTo(after[i].worth, q)));
    this.flow = 1;
    await o.sleep(q ? 150 : 450);
    o.alive();
  }

  /** What one reactor does when the energy arrives. */
  private async receive(i: number, rp: ReactorPulse, before: ReactorHud, after: ReactorHud, quick: boolean) {
    const r = this.reactors[i];
    if (rp.outcome === 'none') {
      // a dull fizz: the reactor flickers once and takes nothing
      r.burst(4, 0x6f86c0);
      return;
    }
    const step = quick ? 0.06 : 0.14;
    const done: Promise<void>[] = [];
    for (let k = before.charge; k < rp.chargeAfter; k++) {
      audio.od.segment(k + 1, i);
      const completing = rp.completed && k === rp.chargeAfter - 1;
      await r.fillSegment(k, completing ? after : { ...before, charge: k + 1 }, quick);
      await new Promise<void>((res) => setTimeout(res, step * 1000));
    }
    if (rp.outcome === 'cash') {
      const units = rp.cash;
      audio.od.cash(units >= 10 ? 2 : units >= 3 ? 1 : 0, i);
      r.burst(8 + Math.min(14, units), BLUE);
      done.push(r.showAward(`+${gbp(units * this.stake)}`, 0xbfe6ff, quick));
    } else if (rp.outcome === 'mult') {
      audio.od.mult(i);
      r.burst(10, MAGENTA);
      done.push(r.awardMultiplier(after, quick), r.showAward(`×${1 + after.multSteps}`, 0xffc4f2, quick));
    }
    await Promise.all(done);
    if (rp.completed) {
      audio.od.full(i);
      await r.complete(after, quick);
      audio.od.lock(i);
    }
  }

  /** All five reactors are full. */
  async fullGrid(): Promise<void> {
    const calm = reducedMotion();
    this.flow = 8;
    if (!calm) {
      this.reactors.forEach((r, i) => window.setTimeout(() => r.burst(24, i % 2 ? GOLD : BLUE), i * 140));
      this.burst.alpha = 0;
      await this.tw(this.burst, { alpha: 0.3, duration: 0.6, ease: 'sine.in' });
      await this.tw(this.burst, { alpha: 0, duration: 1.4, ease: 'sine.out' });
    } else {
      await this.tw(this.glow, { alpha: 1, duration: 0.5 });
    }
    this.flow = 2;
  }

  /** A reactor's prize is banked. */
  async collect(i: number, paid: number): Promise<void> {
    const r = this.reactors[i];
    audio.od.cash(paid > this.stake * 10 ? 2 : paid > this.stake * 3 ? 1 : 0, i);
    r.burst(10, GOLD);
    await r.showAward(`+${gbp(paid)}`, 0xffe6a0, false);
  }
}
