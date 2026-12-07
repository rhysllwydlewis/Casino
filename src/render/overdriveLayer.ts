import { gsap } from 'gsap';
import { Container, Graphics, Sprite } from 'pixi.js';
import { CELL, GAP, PAD, REEL_H } from './geometry';
import { perfLevel, reducedMotion } from './perf';
import { dotTexture, odTexture } from './overdrive/art';
import { REELS } from '../engine/config';

/**
 * OVERDRIVE on the reels: the five translucent overlays (one per reel, each a child of its reel so it moves and
 * resizes with it) and the illuminated reel dividers. Nothing here ever intercepts pointer input, and nothing is
 * drawn for a reel unless the engine awarded an overlay to that reel.
 *
 * Bolts morph smoothly from one shape to the next instead of snapping, and the idle glow breathes slowly, so
 * there is no rapid flashing. With reduced motion the bolts are still and there are no sparks.
 */
const BLUE = 0x4aa8ff;
const MAGENTA = 0xff3fd0;
const VIOLET = 0x8a5bff;

function rand(seed: number) {
  // small deterministic generator so each reel's bolts are shaped differently but repeatably
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

class ReelOverlay {
  readonly root = new Container();
  private art: Sprite | null = null;
  private fallback = new Graphics();
  private bolts = new Graphics();
  private sparks: { s: Sprite; x: number; y: number; vy: number; ph: number }[] = [];
  private flash = new Graphics();
  private mask = new Graphics();
  private from: number[] = [];
  private to: number[] = [];
  private morph = 1;
  private rnd: () => number;
  private t = 0;
  active = false;

  constructor(readonly index: number) {
    this.rnd = rand(1000 + index * 77);
    this.root.visible = false;
    this.root.alpha = 0;
    this.root.eventMode = 'none';
    this.root.interactiveChildren = false;
    // fallback artwork (used until the library art has loaded): a translucent field and edges
    this.fallback.roundRect(0, 0, CELL, REEL_H, 10).fill({ color: 0x1b3cff, alpha: 0.13 });
    this.fallback.roundRect(2, 2, CELL - 4, REEL_H - 4, 9).stroke({ width: 3, color: 0xf3cf6a, alpha: 0.9 });
    this.fallback.roundRect(6, 6, CELL - 12, REEL_H - 12, 7).stroke({ width: 2, color: BLUE, alpha: 0.8 });
    this.root.addChild(this.fallback);
    this.bolts.blendMode = 'add';
    this.root.addChild(this.bolts);
    const n = perfLevel() >= 2 ? 9 : perfLevel() === 1 ? 4 : 0;
    for (let k = 0; k < n; k++) {
      const s = new Sprite(dotTexture());
      s.anchor.set(0.5);
      s.blendMode = 'add';
      s.tint = k % 3 === 0 ? MAGENTA : BLUE;
      this.root.addChild(s);
      this.sparks.push({ s, x: this.rnd() * CELL, y: this.rnd() * REEL_H, vy: -(20 + this.rnd() * 50), ph: this.rnd() * 6 });
    }
    this.flash.rect(0, 0, CELL, REEL_H).fill(0xbfdcff);
    this.flash.alpha = 0;
    this.flash.blendMode = 'add';
    this.root.addChild(this.flash);
    this.mask.rect(0, 0, CELL, REEL_H).fill(0xffffff);
    this.root.addChild(this.mask);
    this.root.mask = this.mask;
    this.reshape(true);
    this.reshape(false);
  }

  /** Picks a new target shape for the main bolt: a list of horizontal offsets, one per segment. */
  private reshape(first: boolean) {
    const N = 22;
    const amp = 20 + this.index * 2;
    const next = Array.from({ length: N + 1 }, (_, i) => (i === 0 || i === N ? 0 : (this.rnd() - 0.5) * 2 * amp));
    this.from = first ? next : this.to.length ? this.to : next;
    this.to = next;
    this.morph = first ? 1 : 0;
  }

  async loadArt() {
    try {
      const tex = await odTexture(`overlay-${this.index + 1}`, CELL * 1.5, REEL_H * 1.5);
      if (this.art) return;
      const s = new Sprite(tex);
      s.width = CELL;
      s.height = REEL_H;
      this.root.addChildAt(s, 0);
      this.art = s;
      this.fallback.visible = false;
    } catch (e) {
      console.warn('OVERDRIVE overlay art unavailable, using the drawn fallback', e);
    }
  }

  update(dt: number, animate: boolean) {
    if (!this.active) return;
    this.t += dt;
    if (animate) {
      this.morph = Math.min(1, this.morph + dt / 0.28);
      if (this.morph >= 1 && this.t % 0.9 < dt) this.reshape(false);
      // slow breathing, never below 80% so the reel never appears to flash
      const breathe = 0.9 + 0.1 * Math.sin(this.t * 2.2 + this.index);
      if (this.art) this.art.alpha = breathe;
      for (const p of this.sparks) {
        p.y += p.vy * dt;
        if (p.y < -10) {
          p.y = REEL_H + 10;
          p.x = this.rnd() * CELL;
        }
        p.s.x = p.x + Math.sin(this.t * 2 + p.ph) * 8;
        p.s.y = p.y;
        p.s.scale.set(0.16 + 0.1 * Math.sin(this.t * 3 + p.ph));
        p.s.alpha = 0.5 + 0.3 * Math.sin(this.t * 2.4 + p.ph);
      }
    }
    this.drawBolts();
  }

  private drawBolts() {
    const g = this.bolts;
    g.clear();
    const N = this.to.length - 1;
    const e = this.morph * this.morph * (3 - 2 * this.morph);
    const cx = CELL / 2;
    const pts: [number, number][] = [];
    for (let i = 0; i <= N; i++) pts.push([cx + this.from[i] + (this.to[i] - this.from[i]) * e, (i / N) * REEL_H]);
    const stroke = (w: number, color: number, alpha: number, dx = 0) => {
      g.moveTo(pts[0][0] + dx, pts[0][1]);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0] + dx, pts[i][1]);
      g.stroke({ width: w, color, alpha, join: 'round', cap: 'round' });
    };
    stroke(11, MAGENTA, 0.16);
    stroke(5, VIOLET, 0.4);
    stroke(2.4, BLUE, 0.8);
    stroke(1.1, 0xffffff, 0.95);
    // a second, thinner strand beside the first
    stroke(1.4, BLUE, 0.55, 26);
    stroke(0.8, 0xffffff, 0.6, 26);
  }

  reveal(animate: boolean) {
    this.active = true;
    this.root.visible = true;
    gsap.killTweensOf(this.root);
    gsap.killTweensOf(this.flash);
    gsap.killTweensOf(this.mask);
    if (!animate) {
      this.root.alpha = 1;
      this.mask.scale.y = 1;
      this.mask.y = 0;
      this.flash.alpha = 0;
      return;
    }
    // energise from the bottom of the reel to the top, with one soft flash
    this.root.alpha = 1;
    this.mask.scale.y = 0.02;
    this.mask.y = REEL_H * 0.98;
    gsap.to(this.mask, { y: 0, duration: 0.5, ease: 'power2.out' });
    gsap.to(this.mask.scale, { y: 1, duration: 0.5, ease: 'power2.out' });
    gsap.fromTo(this.flash, { alpha: 0.45 }, { alpha: 0, duration: 0.6, ease: 'power2.out' });
  }

  hide() {
    this.active = false;
    gsap.killTweensOf(this.root);
    gsap.killTweensOf(this.flash);
    gsap.killTweensOf(this.mask);
    gsap.killTweensOf(this.mask.scale);
    this.root.visible = false;
    this.root.alpha = 0;
  }
}

export class OverdriveLayer {
  private overlays: ReelOverlay[] = [];
  private dividers = new Graphics();
  private rootHost: Container | null = null;
  private tick = (): void => this.update(Math.min(0.05, gsap.ticker.deltaRatio(60) / 60));
  private ticking = false;
  private mode = false;
  private t = 0;
  private artStarted = false;

  attach(i: number, reel: Container) {
    const o = new ReelOverlay(i);
    this.overlays[i] = o;
    reel.addChild(o.root);
  }

  /** The container the reels live in; the dividers sit above the reels but below the win highlights. */
  attachDividers(root: Container, before: Container) {
    this.rootHost = root;
    this.dividers.blendMode = 'add';
    this.dividers.visible = false;
    this.dividers.eventMode = 'none';
    root.addChildAt(this.dividers, Math.max(0, root.getChildIndex(before)));
    this.drawDividers(0.6);
  }

  private drawDividers(a: number) {
    const g = this.dividers;
    g.clear();
    for (let i = 0; i <= REELS; i++) {
      const x = i === 0 ? PAD - 4 : i === REELS ? PAD + REELS * CELL + (REELS - 1) * GAP + 4 : PAD + i * (CELL + GAP) - GAP / 2;
      g.moveTo(x, PAD).lineTo(x, PAD + REEL_H);
      g.stroke({ width: 7, color: BLUE, alpha: 0.12 * a });
      g.moveTo(x, PAD).lineTo(x, PAD + REEL_H);
      g.stroke({ width: 2, color: 0x9fd6ff, alpha: 0.7 * a });
    }
  }

  /** Starts loading the overlay artwork. Safe to call more than once. */
  async preload() {
    if (this.artStarted) return;
    this.artStarted = true;
    await Promise.all(this.overlays.map((o) => o.loadArt()));
  }

  setMode(on: boolean) {
    this.mode = on;
    this.dividers.visible = on;
    if (on) void this.preload();
    if (!on) this.clear();
    this.sync();
  }

  reveal(i: number) {
    const o = this.overlays[i];
    if (!o) return;
    o.reveal(!reducedMotion());
    this.sync();
  }

  clear() {
    this.overlays.forEach((o) => o.hide());
    this.sync();
  }

  get chargedCount() {
    return this.overlays.filter((o) => o.active).length;
  }

  private sync() {
    const need = this.mode || this.overlays.some((o) => o.active);
    if (need && !this.ticking) {
      gsap.ticker.add(this.tick);
      this.ticking = true;
    } else if (!need && this.ticking) {
      gsap.ticker.remove(this.tick);
      this.ticking = false;
    }
  }

  private update(dt: number) {
    const animate = !reducedMotion() && perfLevel() >= 1;
    this.t += dt;
    if (animate && this.dividers.visible) this.dividers.alpha = 0.75 + 0.25 * Math.sin(this.t * 1.8);
    for (const o of this.overlays) o.update(dt, animate);
  }

  destroy() {
    if (this.ticking) gsap.ticker.remove(this.tick);
    this.ticking = false;
    this.overlays.forEach((o) => o.hide());
    void this.rootHost;
  }
}
