import type { SymbolId } from '../engine/config';
import { ART, type ArtId } from './art';
import { svg, text } from './svgkit';

/**
 * Symbols are drawn the way the real game looks: photographed pewter tokens, glossy plastic houses and hotels,
 * paper money, and printed cards with the colour-group bands of a title deed. Lettering is outlined paths.
 */

const INK = '#111111';
const CREAM = '#f6f2e2';

/** A photographed game piece with a soft contact shadow. */
function piece(id: ArtId, o: { w?: number; y?: number; cx?: number; sh?: number; rot?: number } = {}): string {
  const w = o.w ?? 184;
  const cx = o.cx ?? 100;
  const y = o.y ?? 100 - w / 2;
  const rot = o.rot ? ` transform="rotate(${o.rot} ${cx} ${y + w / 2})"` : '';
  const shy = y + w * 0.9;
  return `<ellipse cx="${cx}" cy="${shy}" rx="${w * (o.sh ?? 0.34)}" ry="${w * 0.045}" fill="#000" opacity=".38" filter="url(#blur5)"/>
  <image href="${ART[id]}" x="${cx - w / 2}" y="${y}" width="${w}" height="${w}"${rot}/>`;
}

/** Banner with white outlined lettering, like the red Go and Chance headings on the board. */
function banner(label: string, y: number, size: number, fill = '#e3191f', w = 150): string {
  return `<g filter="url(#sh2)"><rect x="${100 - w / 2}" y="${y}" width="${w}" height="${size * 1.5}" rx="5" fill="${fill}" stroke="${INK}" stroke-width="3"/>
  <rect x="${100 - w / 2 + 4}" y="${y + 4}" width="${w - 8}" height="${size * 1.5 - 8}" rx="3" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.4"/></g>
  ${text(label, { x: 100, y: y + size * 1.12, size, w: 'k', anchor: 'middle', spacing: 1, fill: '#fff', stroke: INK, sw: size * 0.07 })}`;
}

/** A tall printed card: black border, coloured band, cream face. */
function card(band: string, bandContent: string, face: string, rot = 0): string {
  return `<g transform="rotate(${rot} 100 100)"><g filter="url(#sh)">
    <rect x="34" y="12" width="132" height="176" rx="5" fill="${CREAM}" stroke="${INK}" stroke-width="3.5"/></g>
    <rect x="34" y="12" width="132" height="52" rx="5" fill="${band}" stroke="${INK}" stroke-width="3.5"/>
    <rect x="34" y="40" width="132" height="24" fill="${band}"/><line x1="34" y1="64" x2="166" y2="64" stroke="${INK}" stroke-width="3.5"/>
    <rect x="34" y="12" width="132" height="176" rx="5" fill="none" stroke="${INK}" stroke-width="3.5"/>
    <rect x="41" y="19" width="118" height="162" rx="2" fill="none" stroke="${INK}" stroke-width="1"/>
    ${bandContent}${face}</g>`;
}

function rank(letter: string, band: string, size: number, light = false): string {
  return svg(
    card(
      band,
      `${text(light ? 'TITLE DEED' : 'TITLE DEED', { x: 100, y: 34, size: 8.5, w: 'b', anchor: 'middle', spacing: 1, fill: light ? INK : '#fff' })}
      ${text('FORTUNE', { x: 100, y: 54, size: 12, w: 'k', anchor: 'middle', spacing: 1.4, fill: light ? INK : '#fff' })}`,
      `${text(letter, { x: 100, y: 143, size: size, w: 'k', anchor: 'middle', fill: INK })}
      <line x1="52" y1="160" x2="148" y2="160" stroke="${INK}" stroke-width="1"/><line x1="52" y1="168" x2="148" y2="168" stroke="${INK}" stroke-width="1"/>`,
    ),
  );
}

function deed(id: 'DEED_MF' | 'DEED_PL'): string {
  const mf = id === 'DEED_MF';
  return svg(
    card(
      '#1c5fb0',
      `${text('TITLE DEED', { x: 100, y: 31, size: 8.5, w: 'b', anchor: 'middle', spacing: 1, fill: '#fff' })}
       ${text(mf ? 'MAYFAIR' : 'PARK LANE', { x: 100, y: 54, size: mf ? 17 : 14.5, w: 'k', anchor: 'middle', spacing: 0.8, fill: '#fff' })}`,
      `${text('RENT', { x: 100, y: 84, size: 10, w: 'k', anchor: 'middle', spacing: 1, fill: INK })}
       ${text(mf ? '£50' : '£35', { x: 100, y: 108, size: 22, w: 'k', anchor: 'middle', fill: INK })}
       ${['With 1 house   £200', 'With 2 houses  £600', 'With 3 houses £1400', 'With HOTEL    £2000'].map((l, i) => text(l, { x: 100, y: 128 + i * 11, size: 7, w: 'b', anchor: 'middle', spacing: 0.3, fill: INK })).join('')}`,
      mf ? 5 : -5,
    ),
  );
}

export const SYMBOL_SVG: Record<SymbolId, string> = {
  TEN: rank('10', '#955436', 74),
  JACK: rank('J', '#aae0fa', 92, true),
  QUEEN: rank('Q', '#d93a96', 88),
  KING: rank('K', '#f7941d', 92, true),
  ACE: rank('A', '#ed1b24', 96),
  HOUSES: svg(piece('houses', { w: 212, y: 10 })),
  TRAIN: svg(piece('train', { w: 212, y: 2, sh: 0.4 })),
  CAR: svg(piece('car', { w: 212, y: 4, sh: 0.4 })),
  DEED_PL: deed('DEED_PL'),
  DEED_MF: deed('DEED_MF'),
  HAT: svg(piece('hat', { w: 214, y: -8 })),
  KEY: svg(piece('key', { w: 222, y: -14, sh: 0.2 })),
  VAULT: svg(piece('vault', { w: 216, y: -8, sh: 0.36 })),
  HOTEL: svg(piece('hotel', { w: 216, y: 0, sh: 0.4 })),
  TYCOON: svg(piece('tycoon', { w: 218, y: -12 })),
  WILD: svg(`${piece('crown', { w: 170, y: -4 })}${banner('WILD', 138, 30, '#e3191f', 168)}`),
  SCATTER: svg(`${piece('dice', { w: 170, y: -6 })}${banner('SCATTER', 144, 22, '#e3191f', 176)}`),
  CHANCE: svg(
    card(
      '#f7941d',
      `${text('CHANCE', { x: 100, y: 49, size: 21, w: 'k', anchor: 'middle', spacing: 1.2, fill: '#fff', stroke: INK, sw: 1.4 })}`,
      `${text('?', { x: 100, y: 156, size: 112, w: 'k', anchor: 'middle', fill: '#f7941d', stroke: INK, sw: 3.4 })}`,
      6,
    ),
  ),
  CHEST: svg(`<g transform="rotate(-5 100 100)">
    <g filter="url(#sh)"><rect x="30" y="14" width="140" height="172" rx="5" fill="#cfe9f7" stroke="${INK}" stroke-width="3.5"/></g>
    <rect x="37" y="21" width="126" height="158" rx="2" fill="none" stroke="${INK}" stroke-width="1"/>
    ${text('COMMUNITY', { x: 100, y: 42, size: 14, w: 'k', anchor: 'middle', spacing: 0.8, fill: '#1c5fb0', stroke: INK, sw: 0.8 })}
    ${text('CHEST', { x: 100, y: 62, size: 17, w: 'k', anchor: 'middle', spacing: 1.2, fill: '#1c5fb0', stroke: INK, sw: 0.9 })}
    <image href="${ART.chest}" x="34" y="64" width="132" height="132"/></g>`),
  JACKPOT: svg(`${piece('crown', { w: 176, y: -10 })}${banner('JACKPOT', 134, 27, '#e3191f', 184)}
    ${text('£', { x: 100, y: 124, size: 40, w: 'k', anchor: 'middle', fill: '#f9d649', stroke: INK, sw: 2.2 })}`),
};
