import { Texture } from 'pixi.js';
import { SYMBOL_IDS, type SymbolId } from '../engine/config';
import { loadArt } from './art';
import { buildSymbolSvgs } from './symbols';

/** Rasterises an SVG string into a canvas at the requested pixel size. */
export async function rasterise(svg: string, px: number): Promise<HTMLCanvasElement> {
  const blob = new Blob([svg], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = px;
    c.height = px;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, px, px);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const symbolCanvas: Partial<Record<SymbolId, HTMLCanvasElement>> = {};
export const symbolTexture: Partial<Record<SymbolId, Texture>> = {};
const urlCache: Partial<Record<SymbolId, string>> = {};

export const SYMBOL_PX = 320;

/** Preloads every symbol; reports progress 0..1 so the loading screen is honest. */
export async function loadSymbols(onProgress: (p: number) => void, px = SYMBOL_PX): Promise<void> {
  await loadArt();
  const svgs = buildSymbolSvgs();
  let done = 0;
  for (const id of SYMBOL_IDS) {
    const canvas = await rasterise(svgs[id], px);
    symbolCanvas[id] = canvas;
    const tex = Texture.from(canvas);
    tex.source.scaleMode = 'linear';
    symbolTexture[id] = tex;
    done++;
    onProgress(done / SYMBOL_IDS.length);
  }
}

/** PNG data URL for use in HTML (paytable, summaries). Cached. */
export function symbolUrl(id: SymbolId): string {
  return (urlCache[id] ??= symbolCanvas[id]!.toDataURL('image/png'));
}
