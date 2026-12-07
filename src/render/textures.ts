import { Texture } from 'pixi.js';
import { SYMBOL_IDS, type SymbolId } from '../engine/config';
import { EMPIRE_SVG, loadArt, loadFallbackArt } from './art';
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
    let canvas: HTMLCanvasElement;
    try {
      canvas = await rasterise(svgs[id], px);
      // An SVG can decode successfully even when its embedded raster image is missing.
      // Ensure the texture actually contains visible pixels before accepting it.
      if (EMPIRE_SVG[id] && !canvas.getContext('2d')!.getImageData(0, 0, px, px).data.some((v, i) => i % 4 === 3 && v > 32)) {
        throw new Error('Empty Empire symbol');
      }
    } catch (error) {
      if (!EMPIRE_SVG[id]) throw error;
      console.warn(`Empire symbol ${id} failed to rasterise; using original art`, error);
      await loadFallbackArt(id);
      canvas = await rasterise(buildSymbolSvgs(false)[id], px);
    }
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
