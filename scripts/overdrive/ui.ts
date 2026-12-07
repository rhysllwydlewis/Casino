import { boltFilled, boltPath, boltShape, C, fitSize, goldRing, rng, svg, text } from './common';

/** Logo wordmark: gold lettering with an electric underline and the bolt emblem. */
export function logo(): string {
  const body = `
  <ellipse cx="320" cy="108" rx="300" ry="46" fill="url(#halo)" opacity=".55" filter="url(#blur16)"/>
  <g transform="translate(14,24)">${emblemBody(0, 0, 66)}</g>
  <g filter="url(#drop)">
    ${text('OVERDRIVE', { x: 392, y: 118, size: fitSize('OVERDRIVE', 470, 92, 'k', 5), w: 'k', anchor: 'middle', spacing: 5, fill: '#3a2400', stroke: '#3a2400', sw: 9 })}
    ${text('OVERDRIVE', { x: 392, y: 118, size: fitSize('OVERDRIVE', 470, 92, 'k', 5), w: 'k', anchor: 'middle', spacing: 5, fill: 'url(#gold)', stroke: '#6b4300', sw: 2.4 })}
  </g>
  <path d="M170 134 L614 134" stroke="#4a8cff" stroke-width="7" opacity=".5" filter="url(#glowB)"/>
  <path d="M170 134 L614 134" stroke="#dff4ff" stroke-width="2.4"/>
  <path d="${boltPath(170, 134, 614, 134, 26, 5, 7)}" stroke="#ff3fd0" stroke-width="1.4" fill="none" opacity=".8"/>
  ${text('MON-OPOLY: GRAND FORTUNE', { x: 392, y: 168, size: 18, w: 'b', anchor: 'middle', spacing: 5, fill: '#bfe6ff' })}`;
  return svg(body, 640, 190);
}

/** The medallion: gold ring, midnight disc, white-hot bolt. */
function emblemBody(cx: number, cy: number, r: number): string {
  const R = r;
  return `
  <circle cx="${R + cx}" cy="${R + cy}" r="${R * 1.25}" fill="url(#halo)" opacity=".7"/>
  <circle cx="${R + cx}" cy="${R + cy}" r="${R}" fill="url(#navyV)"/>
  <circle cx="${R + cx}" cy="${R + cy}" r="${R * 0.82}" fill="url(#halo)" opacity=".85"/>
  ${boltFilled(R + cx, R + cy, R * 1.25)}
  ${goldRing(R + cx, R + cy, R * 0.94, R * 0.15)}
  <path d="M${R + cx - R * 0.9} ${R + cy - R * 0.2} A${R * 0.92} ${R * 0.92} 0 0 1 ${R + cx + R * 0.2} ${R + cy - R * 0.9}" fill="none" stroke="#fff" stroke-width="${R * 0.05}" opacity=".5" stroke-linecap="round"/>`;
}

export function emblem(): string {
  return svg(emblemBody(8, 8, 120), 256, 256);
}

export function boltMark(): string {
  return svg(boltFilled(64, 64, 110), 128, 128);
}

/** The switch artwork. `on` lights the track and moves the knob. 360 x 140. */
export function toggle(on: boolean): string {
  const kx = on ? 262 : 98;
  const track = on
    ? `<rect x="30" y="30" width="300" height="80" rx="40" fill="url(#navyV)"/>
       <rect x="30" y="30" width="300" height="80" rx="40" fill="url(#plasma)" opacity=".5"/>
       <rect x="38" y="38" width="284" height="64" rx="32" fill="none" stroke="#9fd6ff" stroke-width="2" opacity=".9" filter="url(#glowS)"/>
       <path d="${boltPath(168, 70, 218, 70, 7, 11, 11)}" fill="none" stroke="#dff4ff" stroke-width="2.2" filter="url(#glowS)"/>
       <path d="${boltPath(168, 70, 218, 70, 7, 9, 29)}" fill="none" stroke="#ff3fd0" stroke-width="1.2" opacity=".8"/>`
    : `<rect x="30" y="30" width="300" height="80" rx="40" fill="url(#navyV)"/>
       <rect x="30" y="30" width="300" height="80" rx="40" fill="#000" opacity=".35"/>
       <rect x="38" y="38" width="284" height="64" rx="32" fill="none" stroke="#3a4a7a" stroke-width="2" opacity=".8"/>`;
  const label = on
    ? `<g filter="url(#glowS)">${text('ON', { x: 98, y: 84, size: 34, w: 'k', anchor: 'middle', spacing: 3, fill: '#9fd6ff', opacity: 0.9 })}</g>` + text('ON', { x: 98, y: 84, size: 34, w: 'k', anchor: 'middle', spacing: 3, fill: '#f7fcff' })
    : text('OFF', { x: 252, y: 84, size: 34, w: 'k', anchor: 'middle', spacing: 3, fill: '#5d6f9d' });
  const body = `
  ${on ? '<ellipse cx="180" cy="70" rx="176" ry="62" fill="url(#halo)" opacity=".55" filter="url(#blur8)"/>' : ''}
  <rect x="22" y="22" width="316" height="96" rx="48" fill="#3a2400" filter="url(#drop)"/>
  <rect x="24" y="24" width="312" height="92" rx="46" fill="url(#goldH)"/>
  <rect x="28" y="28" width="304" height="84" rx="42" fill="#5a3a00"/>
  ${track}
  ${label}
  <circle cx="${kx}" cy="70" r="40" fill="${on ? 'url(#halo)' : '#000'}" opacity="${on ? 0.9 : 0.35}" filter="url(#blur3)"/>
  <circle cx="${kx}" cy="70" r="33" fill="#3a2400"/>
  <circle cx="${kx}" cy="70" r="31" fill="url(#goldD)"/>
  <circle cx="${kx}" cy="70" r="23" fill="${on ? 'url(#orb)' : 'url(#navyV)'}" stroke="#fff6c4" stroke-width="1.5"/>
  <g transform="translate(${kx - 14},${56})">${on ? boltFilled(14, 14, 24, true) : `<polygon points="${boltShape(14, 14, 24)}" fill="#26356b" stroke="#4a5d94" stroke-width="1"/>`}</g>
  <path d="M${kx - 24} 56 A28 28 0 0 1 ${kx + 6} 42" stroke="#fff" stroke-width="3" fill="none" opacity=".55" stroke-linecap="round"/>`;
  return svg(body, 360, 140);
}

/** One charge indicator: a round socket that is dark when empty and a lit orb with a bolt when charged. */
export function chargeIndicator(on: boolean): string {
  const body = `
  ${on ? '<circle cx="32" cy="32" r="30" fill="url(#halo)" opacity=".9"/>' : ''}
  <circle cx="32" cy="32" r="25" fill="#3a2400"/>
  <circle cx="32" cy="32" r="24" fill="url(#goldD)"/>
  <circle cx="32" cy="32" r="18.5" fill="${on ? 'url(#orb)' : 'url(#orbOff)'}" stroke="#fff6c4" stroke-width="1.2"/>
  ${on ? boltFilled(32, 32, 22, false) : `<polygon points="${boltShape(32, 32, 22)}" fill="#1c2a55" stroke="#31447f" stroke-width="1"/>`}
  <path d="M17 26 A17 17 0 0 1 30 15" stroke="#fff" stroke-width="2" fill="none" opacity="${on ? 0.7 : 0.25}" stroke-linecap="round"/>`;
  return svg(body, 64, 64);
}

const OVERLAY_HUES = [
  { a: C.blue, b: C.violet },
  { a: C.violet, b: C.magenta },
  { a: C.cyan, b: C.blue },
  { a: C.magenta, b: C.violet },
  { a: C.blue, b: C.cyan },
];

/**
 * A full-height reel overlay, 172 x 516 (one reel). Translucent: only a faint field, metallic edges, a medallion
 * and a still bolt. Each of the five has its own bolt route, field colouring and edge details. The animated
 * lightning is drawn live on top of this.
 */
export function overlay(n: number): string {
  const W = 172;
  const H = 516;
  const hue = OVERLAY_HUES[n - 1];
  const r = rng(n * 131);
  const fieldId = `f${n}`;
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const y = 60 + i * 36;
    const long = (i + n) % 3 === 0;
    return `<path d="M8 ${y} h${long ? 16 : 9} M${W - 8} ${y} h${long ? -16 : -9}" stroke="${hue.a}" stroke-width="2" opacity=".8"/>`;
  }).join('');
  const emblemY = n % 2 ? 36 : H - 36;
  const x0 = W / 2 + (r() - 0.5) * 24;
  const main = boltPath(x0, 8, W / 2 + (r() - 0.5) * 24, H - 8, 20, 18, n * 17);
  const second = boltPath(W / 2 + 28, 90, W / 2 + 20 + n * 3, H - 100, 14, 12, n * 29);
  const defs = `<linearGradient id="${fieldId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hue.a}" stop-opacity=".22"/><stop offset=".5" stop-color="${hue.b}" stop-opacity=".06"/><stop offset="1" stop-color="${hue.a}" stop-opacity=".22"/></linearGradient>
  <linearGradient id="e${n}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${hue.a}" stop-opacity=".6"/><stop offset=".18" stop-color="${hue.a}" stop-opacity="0"/><stop offset=".82" stop-color="${hue.a}" stop-opacity="0"/><stop offset="1" stop-color="${hue.a}" stop-opacity=".6"/></linearGradient>`;
  const body = `
  <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="10" fill="url(#${fieldId})"/>
  <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="10" fill="url(#e${n})"/>
  <rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="10" fill="none" stroke="url(#goldH)" stroke-width="3" opacity=".95"/>
  <rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="10" fill="none" stroke="#3a2400" stroke-width="1" opacity=".7"/>
  <rect x="8" y="8" width="${W - 16}" height="${H - 16}" rx="7" fill="none" stroke="${hue.a}" stroke-width="1.6" opacity=".85" filter="url(#glowS)"/>
  ${ticks}
  <path d="${second}" fill="none" stroke="${hue.b}" stroke-width="1.6" opacity=".55" stroke-linejoin="round"/>
  <path d="${main}" fill="none" stroke="${hue.b}" stroke-width="6" opacity=".25" stroke-linejoin="round" filter="url(#blur3)"/>
  <path d="${main}" fill="none" stroke="${hue.a}" stroke-width="2.2" opacity=".7" stroke-linejoin="round"/>
  <path d="${main}" fill="none" stroke="#fff" stroke-width="1" opacity=".75" stroke-linejoin="round"/>
  <g transform="translate(${W / 2 - 22},${emblemY - 22})">${emblemBody(0, 0, 22)}</g>
  <path d="M10 ${n % 2 ? 70 : 446} h${W - 20}" stroke="${hue.a}" stroke-width="1" opacity=".4" stroke-dasharray="4 6"/>`;
  return svg(body, W, H, defs);
}

/** Dedicated button: CHARGE GRID. 420 x 120. */
export function buttonChargeGrid(enabled: boolean): string {
  const face = enabled ? 'url(#plasma)' : '#1a2547';
  const body = `
  ${enabled ? '<ellipse cx="210" cy="60" rx="206" ry="56" fill="url(#halo)" opacity=".55" filter="url(#blur8)"/>' : ''}
  <rect x="10" y="12" width="400" height="96" rx="48" fill="#3a2400" filter="url(#drop)"/>
  <rect x="12" y="14" width="396" height="92" rx="46" fill="url(#goldH)"/>
  <rect x="18" y="20" width="384" height="80" rx="40" fill="#5a3a00"/>
  <rect x="21" y="23" width="378" height="74" rx="37" fill="url(#navyV)"/>
  <rect x="21" y="23" width="378" height="74" rx="37" fill="${face}" opacity="${enabled ? 0.55 : 0.5}"/>
  <rect x="26" y="27" width="368" height="30" rx="15" fill="#fff" opacity="${enabled ? 0.2 : 0.07}"/>
  <path d="${boltPath(48, 60, 372, 60, 22, 11, 41)}" fill="none" stroke="${enabled ? '#dff4ff' : '#33436f'}" stroke-width="1.6" opacity="${enabled ? 0.55 : 0.6}"/>
  <g transform="translate(46,34)">${enabled ? boltFilled(13, 26, 50, true) : `<polygon points="${boltShape(13, 26, 50)}" fill="#26356b" stroke="#4a5d94" stroke-width="1"/>`}</g>
  ${text('CHARGE GRID', { x: 242, y: 74, size: fitSize('CHARGE GRID', 270, 40, 'k', 3), w: 'k', anchor: 'middle', spacing: 3, fill: enabled ? '#3a2400' : '#000', stroke: enabled ? '#3a2400' : '#000', sw: 5 })}
  ${text('CHARGE GRID', { x: 242, y: 74, size: fitSize('CHARGE GRID', 270, 40, 'k', 3), w: 'k', anchor: 'middle', spacing: 3, fill: enabled ? '#f7fcff' : '#5d6f9d', stroke: enabled ? '#1b3a8a' : '#2a3558', sw: 1.2 })}`;
  return svg(body, 420, 120);
}

export function buttonCollect(): string {
  const body = `
  <ellipse cx="160" cy="48" rx="156" ry="44" fill="url(#haloG)" opacity=".5" filter="url(#blur8)"/>
  <rect x="8" y="10" width="304" height="76" rx="38" fill="#3a2400" filter="url(#drop)"/>
  <rect x="10" y="12" width="300" height="72" rx="36" fill="url(#goldH)"/>
  <rect x="16" y="18" width="288" height="60" rx="30" fill="url(#gold)"/>
  <rect x="22" y="22" width="276" height="22" rx="11" fill="#fff" opacity=".35"/>
  ${text('COLLECT', { x: 160, y: 60, size: 36, w: 'k', anchor: 'middle', spacing: 4, fill: '#3a2400', stroke: '#3a2400', sw: 0.5 })}`;
  return svg(body, 320, 96);
}

/** Electrified cabinet corner ornament. 120 x 120, top-left; mirror it for the other corners. */
export function cabinetCorner(): string {
  const body = `
  <path d="M6 114 L6 30 Q6 6 30 6 L114 6" fill="none" stroke="#3a2400" stroke-width="14" stroke-linecap="round"/>
  <path d="M6 114 L6 30 Q6 6 30 6 L114 6" fill="none" stroke="url(#goldD)" stroke-width="10" stroke-linecap="round"/>
  <path d="M6 114 L6 30 Q6 6 30 6 L114 6" fill="none" stroke="#fff6c4" stroke-width="1.6" opacity=".7" stroke-linecap="round" transform="translate(-1.5,-1.5)"/>
  <path d="M17 100 L17 33 Q17 17 33 17 L100 17" fill="none" stroke="${C.blue}" stroke-width="3" filter="url(#glowS)"/>
  <path d="M17 100 L17 33 Q17 17 33 17 L100 17" fill="none" stroke="#dff4ff" stroke-width="1"/>
  <circle cx="30" cy="30" r="15" fill="#3a2400"/><circle cx="30" cy="30" r="13" fill="url(#goldD)"/><circle cx="30" cy="30" r="8" fill="url(#orb)"/>
  <path d="${boltPath(38, 38, 96, 72, 6, 8, 5)}" fill="none" stroke="${C.cyan}" stroke-width="1.5" opacity=".8" filter="url(#glowS)"/>`;
  return svg(body, 120, 120);
}

export function particleSpark(): string {
  return svg(`<circle cx="16" cy="16" r="15" fill="url(#halo)"/><circle cx="16" cy="16" r="3" fill="#fff"/>`, 32, 32);
}
export function particleGlow(): string {
  return svg(`<circle cx="64" cy="64" r="64" fill="url(#halo)"/>`, 128, 128);
}

/** An electrical arc strip: a tileable jagged bolt with soft glow, 256 x 64. */
export function arcTexture(): string {
  const d1 = boltPath(0, 32, 256, 32, 16, 18, 3);
  const d2 = boltPath(0, 32, 256, 32, 12, 12, 9);
  return svg(
    `<path d="${d1}" fill="none" stroke="${C.violet}" stroke-width="9" opacity=".35" filter="url(#blur3)"/>
     <path d="${d1}" fill="none" stroke="${C.blue}" stroke-width="3" stroke-linejoin="round"/>
     <path d="${d1}" fill="none" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>
     <path d="${d2}" fill="none" stroke="${C.magenta}" stroke-width="1.2" opacity=".8" stroke-linejoin="round"/>`,
    256,
    64,
  );
}

export function transitionBurst(): string {
  const rays = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2;
    const len = 520 + (i % 3) * 120;
    const x = 640 + Math.cos(a) * len;
    const y = 360 + Math.sin(a) * len;
    return `<path d="M640 360 L${x.toFixed(0)} ${y.toFixed(0)}" stroke="${i % 4 === 0 ? C.magenta : C.cyan}" stroke-width="${i % 3 ? 3 : 7}" opacity="${0.18 + (i % 3) * 0.08}"/>`;
  }).join('');
  return svg(
    `<rect width="1280" height="720" fill="#020618"/><circle cx="640" cy="360" r="520" fill="url(#halo)" opacity=".9"/>${rays}
     <path d="${boltPath(640, 0, 640, 720, 24, 60, 77)}" fill="none" stroke="#dff4ff" stroke-width="5" filter="url(#glowB)"/>
     <circle cx="640" cy="360" r="90" fill="url(#orb)"/>`,
    1280,
    720,
  );
}

export function summaryHeader(): string {
  return svg(
    `<rect x="10" y="40" width="620" height="84" rx="14" fill="#3a2400" filter="url(#drop)"/>
     <rect x="12" y="42" width="616" height="80" rx="12" fill="url(#goldH)"/>
     <rect x="18" y="48" width="604" height="68" rx="9" fill="url(#navyV)"/>
     <path d="${boltPath(40, 109, 600, 109, 40, 3, 61)}" fill="none" stroke="${C.cyan}" stroke-width="1.2" opacity=".55"/>
     <g transform="translate(14,2)">${emblemBody(0, 0, 40)}</g><g transform="translate(546,2)">${emblemBody(0, 0, 40)}</g>
     ${text('POWER GRID COMPLETE', { x: 320, y: 96, size: fitSize('POWER GRID COMPLETE', 400, 36, 'k', 3), w: 'k', anchor: 'middle', spacing: 3, fill: 'url(#gold)', stroke: '#3a2400', sw: 1.6 })}`,
    640,
    140,
  );
}
