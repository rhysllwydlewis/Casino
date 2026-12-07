import { text, textWidth } from '../../src/render/svgkit';

/** Largest size (up to `size`) at which the text fits in `maxW`. Keeps lettering inside its plate. */
export function fitSize(t: string, maxW: number, size: number, w: 'b' | 'k' = 'k', spacing = 0): number {
  const cur = textWidth(t, size, w, spacing);
  return cur > maxW ? (size * maxW) / cur : size;
}

/**
 * Shared look of the OVERDRIVE graphics library. One light direction (top left), one set of metals and one palette,
 * so every part (logo, toggle, overlays, reactors, plaques) reads as the same object family.
 */
export const C = {
  navy0: '#040a1e',
  navy1: '#0a1a45',
  navy2: '#12307a',
  blue: '#2f8cff',
  cyan: '#6fd3ff',
  ice: '#dff4ff',
  white: '#f7fcff',
  violet: '#7b4dff',
  magenta: '#ff3fd0',
  red: '#c4202f',
  gold1: '#fff3b0',
  gold2: '#e8b83a',
  gold3: '#a8741a',
  gold4: '#4a2c00',
};

export const DEFS = `
<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff7c9"/><stop offset=".2" stop-color="#f7d462"/><stop offset=".48" stop-color="#cf9a1e"/><stop offset=".74" stop-color="#8a5b08"/><stop offset="1" stop-color="#e9c660"/></linearGradient>
<linearGradient id="goldH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a5a08"/><stop offset=".18" stop-color="#e8c04e"/><stop offset=".38" stop-color="#fff3b0"/><stop offset=".6" stop-color="#d4a02a"/><stop offset=".85" stop-color="#9a6a10"/><stop offset="1" stop-color="#d9b04a"/></linearGradient>
<linearGradient id="goldD" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2b5"/><stop offset=".3" stop-color="#f1c84f"/><stop offset=".55" stop-color="#b9831a"/><stop offset=".8" stop-color="#f0cd68"/><stop offset="1" stop-color="#8d5f0c"/></linearGradient>
<linearGradient id="steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4b5866"/><stop offset=".25" stop-color="#c9d4de"/><stop offset=".45" stop-color="#ffffff"/><stop offset=".7" stop-color="#8795a3"/><stop offset="1" stop-color="#3b4753"/></linearGradient>
<linearGradient id="glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9fd6ff" stop-opacity=".5"/><stop offset=".12" stop-color="#cfeaff" stop-opacity=".12"/><stop offset=".5" stop-color="#4a8cff" stop-opacity=".05"/><stop offset=".88" stop-color="#cfeaff" stop-opacity=".14"/><stop offset="1" stop-color="#9fd6ff" stop-opacity=".5"/></linearGradient>
<linearGradient id="navyV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16327f"/><stop offset=".5" stop-color="#0a1a45"/><stop offset="1" stop-color="#040a1e"/></linearGradient>
<linearGradient id="screen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#021226"/><stop offset="1" stop-color="#05213f"/></linearGradient>
<linearGradient id="energy" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#1b6bff"/><stop offset=".5" stop-color="#5fb4ff"/><stop offset="1" stop-color="#dff4ff"/></linearGradient>
<linearGradient id="energyV" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a4fd8"/><stop offset=".5" stop-color="#c9ecff"/><stop offset="1" stop-color="#2a4fd8"/></linearGradient>
<linearGradient id="plasma" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7b4dff"/><stop offset=".5" stop-color="#4aa8ff"/><stop offset="1" stop-color="#ff3fd0"/></linearGradient>
<linearGradient id="fullGold" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#e08a10"/><stop offset=".5" stop-color="#ffd35a"/><stop offset="1" stop-color="#fffbe0"/></linearGradient>
<radialGradient id="orb" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#bfe6ff"/><stop offset=".7" stop-color="#3a86ff"/><stop offset="1" stop-color="#14307a"/></radialGradient>
<radialGradient id="orbOff" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#34456e"/><stop offset=".6" stop-color="#101c40"/><stop offset="1" stop-color="#050b1e"/></radialGradient>
<radialGradient id="halo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#bfe6ff" stop-opacity=".95"/><stop offset=".35" stop-color="#4a8cff" stop-opacity=".5"/><stop offset="1" stop-color="#4a8cff" stop-opacity="0"/></radialGradient>
<radialGradient id="haloM" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd0f4" stop-opacity=".9"/><stop offset=".4" stop-color="#ff3fd0" stop-opacity=".4"/><stop offset="1" stop-color="#ff3fd0" stop-opacity="0"/></radialGradient>
<radialGradient id="haloG" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6b0" stop-opacity=".95"/><stop offset=".4" stop-color="#ffcf4a" stop-opacity=".45"/><stop offset="1" stop-color="#ffcf4a" stop-opacity="0"/></radialGradient>
<filter id="glowB" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="glowS" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="blur3"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="blur8" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="8"/></filter>
<filter id="blur16" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter>
<filter id="drop" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".6"/></filter>`;

export function svg(body: string, w: number, h: number, extraDefs = ''): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs>${DEFS}${extraDefs}</defs>${body}</svg>\n`;
}

/** Small deterministic random generator, so regenerating the library gives byte-identical files. */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** A jagged vertical or horizontal lightning path as an SVG path string. */
export function boltPath(x0: number, y0: number, x1: number, y1: number, segs: number, amp: number, seed: number): string {
  const r = rng(seed);
  const horizontal = Math.abs(x1 - x0) > Math.abs(y1 - y0);
  let d = `M${x0.toFixed(1)} ${y0.toFixed(1)}`;
  for (let i = 1; i <= segs; i++) {
    const t = i / segs;
    const j = i === segs ? 0 : (r() - 0.5) * 2 * amp;
    const x = x0 + (x1 - x0) * t + (horizontal ? 0 : j);
    const y = y0 + (y1 - y0) * t + (horizontal ? j : 0);
    d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}

/** Classic lightning-bolt emblem polygon centred on (cx, cy), `h` tall. */
export function boltShape(cx: number, cy: number, h: number): string {
  const s = h / 100;
  const P = (x: number, y: number) => `${(cx + (x - 50) * s).toFixed(1)},${(cy + (y - 50) * s).toFixed(1)}`;
  return [P(58, 0), P(18, 56), P(44, 56), P(34, 100), P(84, 38), P(55, 38), P(70, 0)].join(' ');
}

export function boltFilled(cx: number, cy: number, h: number, glow = true): string {
  const pts = boltShape(cx, cy, h);
  return `<g>${glow ? `<polygon points="${pts}" fill="#4a8cff" opacity=".9" filter="url(#glowB)"/>` : ''}<polygon points="${pts}" fill="url(#orb)" stroke="#f7fcff" stroke-width="${Math.max(0.8, h * 0.02)}" stroke-linejoin="round"/><polygon points="${pts}" fill="#fff" opacity=".35" transform="translate(${-h * 0.02},${-h * 0.02}) scale(.97)" transform-origin="${cx} ${cy}"/></g>`;
}

/** Gold ring (bevelled) around a circle. */
export function goldRing(cx: number, cy: number, r: number, w: number): string {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#3a2400" stroke-width="${w + 3}"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="url(#goldD)" stroke-width="${w}"/><circle cx="${cx}" cy="${cy}" r="${r - w * 0.28}" fill="none" stroke="#fff6c4" stroke-width="${Math.max(0.8, w * 0.14)}" opacity=".75"/>`;
}

export { text };
