import { onPerf, perfLevel, reducedMotion } from './perf';

interface P {
  x: number; y: number; vx: number; vy: number; life: number; max: number;
  kind: 'dust' | 'coin' | 'spark' | 'confetti' | 'ember';
  size: number; rot: number; vr: number; hue: number; g: number;
}

/** Full-screen 2D particle layer: ambient dust, coin showers, sparkles and confetti. */
export class FxLayer {
  private ctx!: CanvasRenderingContext2D;
  private ps: P[] = [];
  private raf = 0;
  private last = 0;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private theme: 'base' | 'free' | 'bonus' = 'base';
  private dustTarget = 60;
  private running = false;

  init(canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d', { alpha: true })!;
    const resize = () => {
      this.dpr = Math.min(window.devicePixelRatio || 1, perfLevel() >= 2 ? 1.75 : 1);
      this.w = window.innerWidth;
      this.h = window.innerHeight;
      canvas.width = Math.round(this.w * this.dpr);
      canvas.height = Math.round(this.h * this.dpr);
    };
    resize();
    window.addEventListener('resize', resize);
    onPerf(() => {
      resize();
      this.adaptDust();
    });
    this.adaptDust();
    for (let i = 0; i < this.dustTarget; i++) this.spawnDust(true);
    this.running = true;
    this.last = performance.now();
    const loop = (t: number) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (t - this.last) / 1000);
      this.last = t;
      this.step(dt);
      this.draw();
    };
    this.raf = requestAnimationFrame(loop);
  }

  destroy() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  private adaptDust() {
    const lvl = perfLevel();
    this.dustTarget = reducedMotion() ? 12 : lvl >= 2 ? 70 : lvl === 1 ? 30 : 10;
  }

  setTheme(t: 'base' | 'free' | 'bonus') {
    this.theme = t;
  }

  private spawnDust(anywhere = false) {
    const free = this.theme === 'free';
    this.ps.push({
      x: Math.random() * this.w,
      y: anywhere ? Math.random() * this.h : this.h + 10,
      vx: (Math.random() - 0.5) * 8,
      vy: -(6 + Math.random() * 16) * (free ? 1.8 : 1),
      life: 0,
      max: 8 + Math.random() * 10,
      kind: 'dust',
      size: 0.8 + Math.random() * 2.2,
      rot: 0,
      vr: 0,
      hue: free ? 46 : 44,
      g: 0,
    });
  }

  coinShower(count = 60, originX?: number, originY?: number) {
    if (reducedMotion()) count = Math.min(count, 12);
    const lvl = perfLevel();
    count = Math.round(count * (lvl >= 2 ? 1 : lvl === 1 ? 0.55 : 0.25));
    for (let i = 0; i < count; i++) {
      const fromTop = originX === undefined;
      this.ps.push({
        x: fromTop ? Math.random() * this.w : originX! + (Math.random() - 0.5) * 40,
        y: fromTop ? -20 - Math.random() * 200 : originY!,
        vx: fromTop ? (Math.random() - 0.5) * 80 : (Math.random() - 0.5) * 520,
        vy: fromTop ? 120 + Math.random() * 160 : -(380 + Math.random() * 520),
        life: 0,
        max: 3.2 + Math.random() * 1.4,
        kind: 'coin',
        size: 11 + Math.random() * 10,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 12,
        hue: 44,
        g: fromTop ? 520 : 1250,
      });
    }
  }

  sparkles(x: number, y: number, n = 18, spread = 220) {
    n = Math.round(n * (perfLevel() >= 2 ? 1 : 0.5));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 40 + Math.random() * spread;
      this.ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 0.7 + Math.random() * 0.7, kind: 'spark', size: 2 + Math.random() * 4, rot: 0, vr: 0, hue: 40 + Math.random() * 14, g: 80 });
    }
  }

  confetti(n = 90, palette = [350, 44, 150, 48]) {
    n = Math.round(n * (perfLevel() >= 2 ? 1 : 0.4));
    for (let i = 0; i < n; i++) {
      this.ps.push({
        x: Math.random() * this.w, y: -10 - Math.random() * 120,
        vx: (Math.random() - 0.5) * 140, vy: 60 + Math.random() * 180,
        life: 0, max: 4 + Math.random() * 2, kind: 'confetti', size: 5 + Math.random() * 6,
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10, hue: palette[i % palette.length], g: 160,
      });
    }
  }

  clear() {
    this.ps = this.ps.filter((p) => p.kind === 'dust');
  }

  private step(dt: number) {
    let dust = 0;
    for (const p of this.ps) {
      p.life += dt;
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      if (p.kind === 'dust') {
        dust++;
        p.x += Math.sin(p.life * 1.3 + p.size) * 6 * dt;
      }
    }
    this.ps = this.ps.filter((p) => p.life < p.max && p.y < this.h + 60 && p.y > -300);
    while (dust++ < this.dustTarget && Math.random() < 0.5) this.spawnDust();
  }

  private draw() {
    const c = this.ctx;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    c.globalCompositeOperation = 'source-over';
    for (const p of this.ps) {
      const t = p.life / p.max;
      if (p.kind === 'dust') {
        const a = Math.sin(Math.PI * t) * 0.55;
        c.globalCompositeOperation = 'lighter';
        c.fillStyle = `hsla(${p.hue},90%,70%,${a})`;
        c.beginPath();
        c.arc(p.x, p.y, p.size, 0, 6.283);
        c.fill();
      } else if (p.kind === 'coin') {
        c.globalCompositeOperation = 'source-over';
        const squash = Math.abs(Math.cos(p.rot));
        c.save();
        c.translate(p.x, p.y);
        c.rotate(Math.sin(p.rot * 0.5) * 0.4);
        c.scale(Math.max(0.12, squash), 1);
        const g = c.createLinearGradient(-p.size, -p.size, p.size, p.size);
        g.addColorStop(0, '#fff3b0');
        g.addColorStop(0.5, '#e8b83a');
        g.addColorStop(1, '#9a6a10');
        c.fillStyle = g;
        c.globalAlpha = Math.min(1, (1 - t) * 3);
        c.beginPath();
        c.arc(0, 0, p.size, 0, 6.283);
        c.fill();
        c.strokeStyle = '#6b4300';
        c.lineWidth = 1.4;
        c.stroke();
        c.strokeStyle = 'rgba(255,246,196,.8)';
        c.beginPath();
        c.arc(0, 0, p.size * 0.65, 0, 6.283);
        c.stroke();
        c.restore();
        c.globalAlpha = 1;
      } else if (p.kind === 'spark') {
        c.globalCompositeOperation = 'lighter';
        const a = 1 - t;
        c.fillStyle = `hsla(${p.hue},100%,75%,${a})`;
        const s = p.size * (1 - t * 0.6);
        c.beginPath();
        c.moveTo(p.x, p.y - s * 2);
        c.lineTo(p.x + s * 0.5, p.y);
        c.lineTo(p.x, p.y + s * 2);
        c.lineTo(p.x - s * 0.5, p.y);
        c.closePath();
        c.fill();
      } else if (p.kind === 'confetti') {
        c.globalCompositeOperation = 'source-over';
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        c.scale(1, Math.abs(Math.cos(p.rot * 1.7)));
        c.fillStyle = `hsl(${p.hue},80%,55%)`;
        c.globalAlpha = Math.min(1, (1 - t) * 2.5);
        c.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        c.restore();
        c.globalAlpha = 1;
      }
    }
    c.globalCompositeOperation = 'source-over';
  }
}

export const fx = new FxLayer();
