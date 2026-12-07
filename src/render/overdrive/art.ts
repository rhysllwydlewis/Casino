import { Texture } from 'pixi.js';

/**
 * The OVERDRIVE graphics library lives in src/assets/overdrive as standalone SVG files (written by
 * scripts/overdrive/generate.mjs). They are loaded lazily, the first time OVERDRIVE is needed, so players who never
 * switch it on download none of it. Pixi textures are rasterised from the SVG at the size the screen needs.
 */
const raw = import.meta.glob('../../assets/overdrive/*.svg', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>;
const urls = import.meta.glob('../../assets/overdrive/*.svg', { query: '?url', import: 'default', eager: true }) as Record<string, string>;

const key = (name: string) => `../../assets/overdrive/${name}.svg`;

/** URL of a library file, for use in <img src>. */
export function odUrl(name: string): string {
  const u = urls[key(name)];
  if (!u) throw new Error(`OVERDRIVE asset missing: ${name}`);
  return u;
}

const svgCache = new Map<string, Promise<string>>();
export function loadSvg(name: string): Promise<string> {
  let p = svgCache.get(name);
  if (!p) {
    const loader = raw[key(name)];
    if (!loader) return Promise.reject(new Error(`OVERDRIVE asset missing: ${name}`));
    p = loader();
    svgCache.set(name, p);
  }
  return p;
}

/** Rasterises an SVG string to a canvas of the given pixel size. */
export async function rasteriseSize(svg: string, w: number, h: number): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const texCache = new Map<string, Promise<Texture>>();
/** A Pixi texture for a library file at `w` x `h` pixels. Cached by name and size. */
export function odTexture(name: string, w: number, h: number): Promise<Texture> {
  const k = `${name}@${Math.round(w)}x${Math.round(h)}`;
  let p = texCache.get(k);
  if (!p) {
    p = loadSvg(name).then((svg) => rasteriseSize(svg, w, h)).then((c) => {
      const t = Texture.from(c);
      t.source.scaleMode = 'linear';
      return t;
    });
    texCache.set(k, p);
  }
  return p;
}

/** Soft round dot used for sparks and glows. Drawn once in code: it is a gradient, not artwork. */
let dot: Texture | null = null;
export function dotTexture(): Texture {
  if (dot) return dot;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.25, 'rgba(190,225,255,.85)');
  gr.addColorStop(1, 'rgba(120,160,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  dot = Texture.from(c);
  return dot;
}
