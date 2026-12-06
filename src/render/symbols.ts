import type { SymbolId } from '../engine/config';
import { bevelText, crown, die, gem, star4, svg, text } from './svgkit';

const shadowEllipse = (cx = 100, cy = 178, rx = 62, ry = 8) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#000" opacity=".4" filter="url(#blur5)"/>`;

// ----------------------------------------------------------------------------------------------------------
// Playing-card plaques (Ten to Ace): bevelled enamel plates with a polished gold rim and engraved lettering.
// ----------------------------------------------------------------------------------------------------------
function plaque(letter: string, enamel: string, size: number, letterFill: string, edge: string): string {
  return svg(`
  <g filter="url(#sh)">
    <rect x="16" y="16" width="168" height="168" rx="30" fill="url(#goldD)"/>
    <rect x="22" y="22" width="156" height="156" rx="25" fill="url(#gold)" opacity=".9"/>
    <rect x="27" y="27" width="146" height="146" rx="21" fill="${enamel}"/>
  </g>
  <rect x="27" y="27" width="146" height="146" rx="21" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="2"/>
  <rect x="35" y="35" width="130" height="130" rx="15" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.5"/>
  <path d="M27 60 Q27 27 60 27 L140 27 Q60 50 27 120Z" fill="#fff" opacity=".16"/>
  ${[[40, 40], [160, 40], [40, 160], [160, 160]].map(([x, y]) => `<path d="M${x} ${y - 6} L${x + 5} ${y} L${x} ${y + 6} L${x - 5} ${y}Z" fill="url(#gold)" stroke="#6b4300" stroke-width=".8"/>`).join('')}
  ${bevelText(letter, { x: 100, y: 100 + size * 0.36, size, w: 'k', face: letterFill, edge })}
  `);
}

// ----------------------------------------------------------------------------------------------------------
// Premium symbols
// ----------------------------------------------------------------------------------------------------------
const TYCOON = svg(`
  <circle cx="100" cy="100" r="95" fill="url(#goldD)" filter="url(#sh)"/>
  <circle cx="100" cy="100" r="89" fill="url(#gold)"/>
  <circle cx="100" cy="100" r="84" fill="url(#emerald)"/>
  ${Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return `<path d="M100 100 L${100 + Math.cos(a - .07) * 84} ${100 + Math.sin(a - .07) * 84} L${100 + Math.cos(a + .07) * 84} ${100 + Math.sin(a + .07) * 84}Z" fill="#fff" opacity=".07"/>`; }).join('')}
  <clipPath id="med"><circle cx="100" cy="100" r="84"/></clipPath>
  <g clip-path="url(#med)">
    <path d="M28 200 Q34 146 76 136 L124 136 Q166 146 172 200Z" fill="url(#onyx)"/>
    <path d="M78 136 L100 178 L122 136 L112 132 L100 150 L88 132Z" fill="url(#ivory)"/>
    <path d="M62 150 L82 200 M138 150 L118 200" stroke="#fff" stroke-opacity=".12" stroke-width="3"/>
    <circle cx="100" cy="172" r="3" fill="url(#gold)"/><circle cx="100" cy="186" r="3" fill="url(#gold)"/>
    <path d="M118 148 q10 -2 12 6 q-8 4 -14 -2z" fill="url(#red)"/><circle cx="123" cy="151" r="1.6" fill="#fff6c4"/>
  </g>
  <path d="M90 128 L100 142 L110 128 L116 134 L100 148 L84 134Z" fill="url(#red)"/>
  <path d="M86 132 L100 140 L114 132 L114 144 L100 138 L86 144Z" fill="url(#red)" stroke="#3a0810" stroke-width="1"/><circle cx="100" cy="138" r="3.2" fill="url(#gold)"/>
  <ellipse cx="73" cy="98" rx="5" ry="8" fill="#e9b88f"/><ellipse cx="127" cy="98" rx="5" ry="8" fill="#e9b88f"/>
  <ellipse cx="100" cy="94" rx="28" ry="33" fill="url(#skin)" stroke="#a9704a" stroke-width="1"/>
  <path d="M72 82 Q70 108 78 118 Q74 96 78 84Z M128 82 Q130 108 122 118 Q126 96 122 84Z" fill="url(#ivory)"/>
  <path d="M82 80 Q92 74 98 80 M102 80 Q108 74 120 78" stroke="#f4eddc" stroke-width="5" stroke-linecap="round" fill="none"/>
  <ellipse cx="89" cy="87" rx="4.2" ry="3.2" fill="#fff"/><ellipse cx="111" cy="87" rx="4.2" ry="3.2" fill="#fff"/>
  <circle cx="89.5" cy="87.4" r="2.1" fill="#2a1a10"/><circle cx="111.5" cy="87.4" r="2.1" fill="#2a1a10"/>
  <circle cx="111" cy="87" r="10" fill="#bfe9ff" fill-opacity=".25" stroke="url(#gold)" stroke-width="2.6"/>
  <path d="M121 91 Q132 112 124 140" fill="none" stroke="url(#gold)" stroke-width="1.6"/>
  <path d="M100 90 Q94 104 99 108 Q106 108 106 103" fill="#eab08a" stroke="#a9704a" stroke-width="1"/>
  <ellipse cx="82" cy="104" rx="6" ry="4" fill="#e8806a" opacity=".35"/><ellipse cx="118" cy="104" rx="6" ry="4" fill="#e8806a" opacity=".35"/>
  <path d="M100 108 Q86 100 74 106 Q62 108 60 98 Q58 114 76 116 Q90 118 100 112Z" fill="url(#ivory)" stroke="#b9a878" stroke-width="1"/>
  <path d="M100 108 Q114 100 126 106 Q138 108 140 98 Q142 114 124 116 Q110 118 100 112Z" fill="url(#ivory)" stroke="#b9a878" stroke-width="1"/>
  <path d="M94 120 Q100 124 106 120" stroke="#8a4a3a" stroke-width="2" fill="none" stroke-linecap="round"/>
  <path d="M71 64 L75 18 Q100 10 125 18 L129 64Z" fill="url(#onyx)"/>
  <path d="M82 22 L80 62" stroke="#fff" stroke-opacity=".25" stroke-width="3"/>
  <path d="M72.5 52 L127.5 52 L128.6 60 L71.4 60Z" fill="url(#red)"/><rect x="94" y="50" width="12" height="12" rx="2" fill="url(#gold)" stroke="#6b4300" stroke-width="1"/>
  <ellipse cx="100" cy="64" rx="47" ry="9" fill="url(#onyx)" stroke="url(#gold)" stroke-width="1.8"/>
  ${star4(150, 40, 9, '#fff', .9)}${star4(46, 118, 6, '#fff', .7)}
  <circle cx="100" cy="100" r="95" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2"/>
`);

const VAULT = svg(`
  ${shadowEllipse(100, 184, 70, 7)}
  <g filter="url(#sh)">
    <rect x="14" y="14" width="172" height="168" rx="16" fill="url(#steel)"/>
    <rect x="20" y="20" width="160" height="156" rx="12" fill="url(#onyx)"/>
    <rect x="12" y="46" width="14" height="26" rx="3" fill="url(#gold)" stroke="#6b4300" stroke-width="1"/><rect x="12" y="116" width="14" height="26" rx="3" fill="url(#gold)" stroke="#6b4300" stroke-width="1"/>
  </g>
  <circle cx="100" cy="98" r="70" fill="url(#goldD)" stroke="#5c3a00" stroke-width="2"/>
  <circle cx="100" cy="98" r="63" fill="url(#gold)"/>
  ${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<circle cx="${100 + Math.cos(a) * 56}" cy="${98 + Math.sin(a) * 56}" r="3.6" fill="url(#steel)" stroke="#5c3a00" stroke-width=".8"/>`; }).join('')}
  <circle cx="100" cy="98" r="46" fill="url(#onyx)" stroke="url(#goldH)" stroke-width="4"/>
  <circle cx="100" cy="98" r="40" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="1"/>
  ${Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2 + 0.3; return `<g><line x1="100" y1="98" x2="${100 + Math.cos(a) * 38}" y2="${98 + Math.sin(a) * 38}" stroke="url(#gold)" stroke-width="6" stroke-linecap="round"/><circle cx="${100 + Math.cos(a) * 38}" cy="${98 + Math.sin(a) * 38}" r="6" fill="url(#gold)" stroke="#5c3a00" stroke-width="1"/></g>`; }).join('')}
  <circle cx="100" cy="98" r="14" fill="url(#goldD)" stroke="#5c3a00" stroke-width="1.5"/><circle cx="100" cy="98" r="7" fill="url(#onyx)"/>
  <rect x="146" y="150" width="30" height="14" rx="4" fill="url(#gold)" stroke="#5c3a00" stroke-width="1"/>
  ${text('£', { x: 161, y: 162, size: 12, w: 'k', fill: '#3a2300', anchor: 'middle' })}
  <path d="M40 54 Q60 32 100 30 Q60 44 46 74Z" fill="#fff" opacity=".35"/>
  ${star4(148, 42, 10, '#fff', .9)}
`);

const KEY = svg(`
  ${shadowEllipse(100, 186, 56, 6)}
  <g filter="url(#sh)" transform="translate(100 104) scale(1.2) rotate(-38) translate(-100 -103)">
    <rect x="90" y="86" width="20" height="104" rx="6" fill="url(#goldH)" stroke="#5c3a00" stroke-width="1.5"/>
    <rect x="84" y="148" width="32" height="8" rx="3" fill="url(#goldD)" stroke="#5c3a00" stroke-width="1"/>
    <path d="M110 150 h22 v12 h-10 v8 h12 v14 h-24z" fill="url(#goldH)" stroke="#5c3a00" stroke-width="1.5"/>
    <path d="M110 174 h14 v10 h-14z" fill="url(#goldH)" stroke="#5c3a00" stroke-width="1.2"/>
    <circle cx="100" cy="58" r="42" fill="url(#goldD)" stroke="#5c3a00" stroke-width="2"/>
    <circle cx="100" cy="58" r="33" fill="url(#onyx)"/>
    <circle cx="100" cy="58" r="37.5" fill="none" stroke="url(#gold)" stroke-width="3"/>
    ${Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return gem(100 + Math.cos(a) * 38, 58 + Math.sin(a) * 38, 4.2); }).join('')}
    ${gem(100, 58, 24)}
    ${gem(100, 112, 5)}${gem(100, 128, 4.4)}${gem(100, 143, 3.8)}
  </g>
  ${star4(152, 30, 13, '#fff', .95)}${star4(52, 140, 8, '#fff', .8)}${star4(162, 118, 6, '#bfe9ff', .9)}
`);

const HOTEL = svg(`
  ${shadowEllipse(100, 184, 76, 8)}
  <g filter="url(#sh)">
    <path d="M100 6 L106 34 L94 34Z" fill="url(#gold)"/><rect x="99" y="2" width="2" height="14" fill="url(#gold)"/>
    <path d="M76 44 Q100 22 124 44Z" fill="url(#gold)" stroke="#6b4300" stroke-width="1.2"/>
    <rect x="78" y="42" width="44" height="46" fill="url(#red)" stroke="#4a0812" stroke-width="1.2"/>
    <rect x="68" y="84" width="64" height="12" fill="url(#gold)" stroke="#6b4300" stroke-width="1"/>
    <rect x="46" y="94" width="108" height="82" fill="url(#red)" stroke="#4a0812" stroke-width="1.5"/>
    <rect x="22" y="116" width="26" height="60" fill="url(#redH)" stroke="#4a0812" stroke-width="1.2"/>
    <rect x="152" y="116" width="26" height="60" fill="url(#redH)" stroke="#4a0812" stroke-width="1.2"/>
    <rect x="16" y="110" width="38" height="9" fill="url(#gold)" stroke="#6b4300" stroke-width="1"/><rect x="146" y="110" width="38" height="9" fill="url(#gold)" stroke="#6b4300" stroke-width="1"/>
    <rect x="40" y="88" width="120" height="9" fill="url(#gold)" stroke="#6b4300" stroke-width="1"/>
  </g>
  <rect x="79" y="61" width="42" height="15" rx="2" fill="url(#onyx)" stroke="url(#gold)" stroke-width="1.4"/>
  ${text('HOTEL', { x: 100, y: 72.5, size: 10, w: 'k', fill: 'url(#gold)', anchor: 'middle', spacing: 0.5 })}
  ${[0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((c) => c === 2 && r === 2 ? '' : `<rect x="${54 + c * 20}" y="${106 + r * 20}" width="12" height="14" rx="1.5" fill="url(#glowY)" stroke="#fff3b0" stroke-width=".8"/><rect x="${54 + c * 20}" y="${106 + r * 20}" width="12" height="14" rx="1.5" fill="#ffd24a" opacity=".8"/><line x1="${60 + c * 20}" y1="${106 + r * 20}" x2="${60 + c * 20}" y2="${120 + r * 20}" stroke="#7a4a00" stroke-width=".8"/>`).join('')).join('')}
  ${[0, 1].map((r) => [0, 1].map((c) => `<rect x="${28 + c * 14}" y="${126 + r * 22}" width="9" height="13" rx="1.5" fill="#ffd24a" opacity=".85"/><rect x="${156 + c * 14}" y="${126 + r * 22}" width="9" height="13" rx="1.5" fill="#ffd24a" opacity=".85"/>`).join('')).join('')}
  <rect x="83" y="82" width="8" height="10" rx="1" fill="#ffd24a" opacity=".85"/><rect x="109" y="82" width="8" height="10" rx="1" fill="#ffd24a" opacity=".85"/><rect x="96" y="50" width="8" height="8" rx="1" fill="#ffd24a" opacity=".85"/>
  <path d="M88 176 L88 150 Q100 136 112 150 L112 176Z" fill="url(#onyx)" stroke="url(#gold)" stroke-width="2.4"/>
  <path d="M92 176 L92 152 Q100 144 108 152 L108 176Z" fill="url(#glowY)"/>
  <path d="M80 140 L120 140 L124 150 L76 150Z" fill="url(#gold)" stroke="#6b4300" stroke-width="1"/>
  ${Array.from({ length: 7 }, (_, i) => `<path d="M${76 + i * 7} 150 L${76 + (i + 0.5) * 7 + 0} 150" stroke="#8a1a28" stroke-width="2"/>`).join('')}
  <rect x="74" y="174" width="52" height="6" fill="url(#ivory)"/>
  ${star4(160, 56, 9, '#fff', .85)}
`);

function house(x: number, y: number, s: number, tone = 'green'): string {
  return `<g transform="translate(${x},${y}) scale(${s})">
    <path d="M-30 4 L0 -30 L30 4Z" fill="url(#${tone === 'green' ? 'greenH' : 'redH'})" stroke="#042a1a" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M-30 4 L0 -30 L0 4Z" fill="#fff" opacity=".14"/>
    <rect x="12" y="-30" width="9" height="18" fill="url(#ivory)" stroke="#8a7a50" stroke-width="1"/>
    <rect x="-24" y="4" width="48" height="34" fill="url(#${tone === 'green' ? 'green' : 'red'})" stroke="#042a1a" stroke-width="1.5"/>
    <rect x="-24" y="4" width="48" height="5" fill="#000" opacity=".2"/>
    <rect x="-8" y="18" width="16" height="20" rx="2" fill="url(#onyx)" stroke="url(#gold)" stroke-width="1.6"/><circle cx="4" cy="29" r="1.4" fill="url(#gold)"/>
    <rect x="-20" y="14" width="9" height="10" rx="1" fill="#ffd24a"/><rect x="11" y="14" width="9" height="10" rx="1" fill="#ffd24a"/>
    <line x1="-15.5" y1="14" x2="-15.5" y2="24" stroke="#7a4a00" stroke-width=".8"/><line x1="15.5" y1="14" x2="15.5" y2="24" stroke="#7a4a00" stroke-width=".8"/>
    <path d="M-34 6 L0 -34 L34 6" fill="none" stroke="url(#gold)" stroke-width="2.4" stroke-linejoin="round"/>
  </g>`;
}
const HOUSES = svg(`
  ${shadowEllipse(100, 178, 80, 9)}
  <ellipse cx="100" cy="168" rx="94" ry="20" fill="#0f7a4a" stroke="#06402b" stroke-width="2"/>
  <ellipse cx="100" cy="163" rx="88" ry="15" fill="#2fb67b" opacity=".7"/>
  <g filter="url(#sh)">${house(44, 100, 0.8)}${house(156, 100, 0.8)}${house(100, 112, 1.32)}</g>
  ${star4(162, 40, 8, '#fff', .85)}
`);

const TRAIN = svg(`
  ${shadowEllipse(100, 184, 86, 7)}
  <g filter="url(#sh)">
    <path d="M10 160 L30 160 L30 168 L10 168Z" fill="url(#onyx)"/>
    <rect x="22" y="70" width="48" height="82" rx="3" fill="url(#redH)" stroke="#3a0810" stroke-width="1.5"/>
    <rect x="16" y="62" width="60" height="12" rx="2" fill="url(#gold)" stroke="#6b4300" stroke-width="1"/>
    <rect x="30" y="82" width="26" height="28" rx="3" fill="url(#onyx)" stroke="url(#gold)" stroke-width="2.4"/><rect x="33" y="85" width="20" height="22" rx="2" fill="#ffd24a" opacity=".75"/>
    <rect x="66" y="96" width="106" height="48" rx="6" fill="url(#greenH)" stroke="#04301f" stroke-width="1.5"/>
    <rect x="150" y="92" width="32" height="56" rx="8" fill="url(#onyx)" stroke="#000" stroke-width="1.2"/>
    ${[88, 116, 142].map((x) => `<rect x="${x}" y="95" width="7" height="50" fill="url(#gold)" stroke="#6b4300" stroke-width=".8"/>`).join('')}
    <path d="M104 96 Q112 78 122 96Z" fill="url(#gold)" stroke="#6b4300" stroke-width="1"/>
    <path d="M154 94 L158 66 L174 66 L178 94Z" fill="url(#onyx)" stroke="url(#gold)" stroke-width="2"/><rect x="153" y="60" width="26" height="8" rx="2" fill="url(#gold)" stroke="#6b4300" stroke-width="1"/>
    <rect x="66" y="144" width="116" height="9" rx="2" fill="url(#gold)" stroke="#6b4300" stroke-width="1"/>
    <path d="M182 150 L196 168 L182 168Z" fill="url(#steel)" stroke="#444" stroke-width="1"/>
    <circle cx="184" cy="118" r="8" fill="url(#glowY)"/><circle cx="184" cy="118" r="5" fill="#fff6c4" stroke="url(#gold)" stroke-width="2"/>
    ${[[52, 148, 17], [92, 148, 17], [132, 148, 17], [170, 156, 10]].map(([x, y, r]) => `<g><circle cx="${x}" cy="${y}" r="${r}" fill="url(#red)" stroke="#2a0810" stroke-width="1.8"/><circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="none" stroke="url(#gold)" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${r * 0.22}" fill="url(#gold)"/>${[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2; return `<line x1="${x}" y1="${y}" x2="${x + Math.cos(a) * r * 0.9}" y2="${y + Math.sin(a) * r * 0.9}" stroke="#2a0810" stroke-width="1.4"/>`; }).join('')}</g>`).join('')}
    <line x1="52" y1="156" x2="132" y2="156" stroke="url(#steel)" stroke-width="3"/>
  </g>
  <g opacity=".95"><circle cx="160" cy="46" r="14" fill="url(#ivory)"/><circle cx="144" cy="30" r="17" fill="url(#ivory)" opacity=".9"/><circle cx="124" cy="18" r="13" fill="url(#ivory)" opacity=".75"/><circle cx="108" cy="10" r="9" fill="url(#ivory)" opacity=".55"/></g>
  ${text('1925', { x: 118, y: 126, size: 11, w: 'k', fill: 'url(#gold)', anchor: 'middle', spacing: 1 })}
`);

const CAR = svg(`
  ${shadowEllipse(100, 186, 90, 6)}
  <g filter="url(#sh)" transform="translate(98 112) scale(1.0) translate(-100 -110)">
    <path d="M14 140 L14 112 Q14 102 28 102 L60 102 L66 82 Q70 74 88 74 L112 74 L122 102 L166 104 Q186 106 190 124 L190 140Z" fill="url(#red)" stroke="#2a0510" stroke-width="2"/>
    <path d="M70 100 L74 84 Q76 80 88 80 L108 80 L114 100Z" fill="#bfe9ff" opacity=".78" stroke="url(#gold)" stroke-width="2.2"/>
    <path d="M86 80 L90 100" stroke="url(#gold)" stroke-width="2"/>
    <path d="M16 118 L188 122" stroke="url(#gold)" stroke-width="3.6"/>
    <path d="M16 126 L188 130" stroke="url(#gold)" stroke-width="1.4"/>
    <path d="M22 108 Q40 102 58 106" fill="none" stroke="#fff" stroke-width="2" opacity=".5"/>
    <path d="M124 106 Q150 104 176 110" fill="none" stroke="#fff" stroke-width="2.4" opacity=".4"/>
    <rect x="30" y="138" width="150" height="9" rx="3" fill="url(#onyx)" stroke="url(#gold)" stroke-width="1.4"/>
    <path d="M4 128 L16 122 L16 144 L4 144Z" fill="url(#goldH)" stroke="#6b4300" stroke-width="1"/>
    <rect x="186" y="110" width="9" height="30" rx="2" fill="url(#steel)" stroke="#555" stroke-width=".8"/>
    ${[0, 1, 2, 3, 4].map((i) => `<line x1="${187 + 0}" y1="${114 + i * 6}" x2="${194}" y2="${114 + i * 6}" stroke="#444" stroke-width="1"/>`).join('')}
    <circle cx="188" cy="104" r="7" fill="url(#glowY)"/><circle cx="188" cy="104" r="5" fill="#fff6c4" stroke="url(#gold)" stroke-width="2.2"/>
    <path d="M128 78 L134 70 L142 74 L138 82Z" fill="url(#gold)"/>
    ${[[56, 142], [152, 142]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="21" fill="url(#onyx)" stroke="#000" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="15" fill="url(#ivory)"/><circle cx="${x}" cy="${y}" r="11" fill="url(#goldD)" stroke="#5c3a00" stroke-width="1.2"/>${Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return `<line x1="${x}" y1="${y}" x2="${x + Math.cos(a) * 11}" y2="${y + Math.sin(a) * 11}" stroke="#5c3a00" stroke-width="1"/>`; }).join('')}<circle cx="${x}" cy="${y}" r="3" fill="url(#steel)"/>`).join('')}
    <path d="M32 140 Q56 108 80 140" fill="none" stroke="url(#gold)" stroke-width="3.2"/><path d="M128 140 Q152 108 176 140" fill="none" stroke="url(#gold)" stroke-width="3.2"/>
  </g>
  ${star4(168, 80, 8, '#fff', .8)}
`);

const HAT = svg(`
  ${shadowEllipse(100, 178, 74, 9)}
  <g filter="url(#sh)">
    <ellipse cx="100" cy="132" rx="76" ry="22" fill="url(#goldH)" stroke="#5c3a00" stroke-width="2"/>
    <ellipse cx="100" cy="128" rx="62" ry="14" fill="#000" opacity=".35"/>
    <path d="M58 128 L64 48 Q100 36 136 48 L142 128 Q100 144 58 128Z" fill="url(#goldH)" stroke="#5c3a00" stroke-width="2"/>
    <path d="M60 108 Q100 126 140 108 L142 128 Q100 144 58 128Z" fill="url(#red)" stroke="#2a0510" stroke-width="1.5"/>
    <path d="M60 110 Q100 128 140 110" fill="none" stroke="url(#gold)" stroke-width="2.2"/>
    <ellipse cx="100" cy="46" rx="37" ry="11" fill="url(#gold)" stroke="#5c3a00" stroke-width="2"/>
    <ellipse cx="100" cy="46" rx="29" ry="7" fill="#fff6c4" opacity=".55"/>
    <rect x="86" y="112" width="28" height="22" rx="3" fill="url(#gold)" stroke="#5c3a00" stroke-width="1.6"/><rect x="91" y="117" width="18" height="12" rx="2" fill="url(#red)" stroke="#5c3a00" stroke-width="1"/>
    ${gem(100, 123, 4)}
    <path d="M72 52 Q66 90 72 124" fill="none" stroke="#fff" stroke-width="5" opacity=".5" stroke-linecap="round"/>
    <path d="M122 54 Q128 88 124 118" fill="none" stroke="#6b4300" stroke-width="4" opacity=".35" stroke-linecap="round"/>
  </g>
  ${star4(46, 62, 10, '#fff', .95)}${star4(154, 36, 12, '#fff', .9)}${star4(166, 138, 6, '#fff', .8)}
`);

function deed(id: 'DEED_MF' | 'DEED_PL'): string {
  const mf = id === 'DEED_MF';
  const band = mf ? '#2a2480' : '#1b64c4';
  const name = mf ? 'MAYFAIR' : 'PARK LANE';
  const emblem = mf
    ? crown(100, 112, 34)
    : `<g><rect x="97" y="96" width="6" height="34" fill="url(#onyx)"/><rect x="88" y="92" width="24" height="8" rx="2" fill="url(#gold)" stroke="#6b4300" stroke-width=".8"/><rect x="91" y="84" width="18" height="10" rx="2" fill="#ffd24a" stroke="#6b4300" stroke-width=".8"/><rect x="92" y="128" width="16" height="4" fill="url(#onyx)"/></g>`;
  return svg(`
  <g transform="rotate(${mf ? -5 : 5} 100 100)">
    <g filter="url(#sh)">
      <rect x="38" y="14" width="124" height="172" rx="7" fill="url(#goldD)"/>
      <rect x="42" y="18" width="116" height="164" rx="5" fill="url(#ivory)"/>
    </g>
    <rect x="48" y="24" width="104" height="48" rx="2" fill="${band}" stroke="#0a0a2a" stroke-width="1.5"/>
    <rect x="48" y="24" width="104" height="48" rx="2" fill="url(#navy)" opacity=".35"/>
    <rect x="51" y="27" width="98" height="42" fill="none" stroke="url(#gold)" stroke-width="1"/>
    ${text('TITLE DEED', { x: 100, y: 39, size: 9, w: 'b', fill: '#f6e9b8', anchor: 'middle', spacing: 1.2 })}
    ${bevelText(name, { x: 100, y: 62, size: mf ? 17 : 14.5, w: 'k', anchor: 'middle', spacing: 0.6, depth: 0.8 })}
    <line x1="56" y1="82" x2="144" y2="82" stroke="#8a7a50" stroke-width="1.2"/>
    ${emblem}
    <line x1="56" y1="142" x2="144" y2="142" stroke="#8a7a50" stroke-width="1"/>
    ${text('RENT  £50', { x: 100, y: 156, size: 9, w: 'b', fill: '#4a3a1a', anchor: 'middle', spacing: 0.8 })}
    ${text('WITH HOTEL  £2000', { x: 100, y: 168, size: 7.5, w: 'b', fill: '#6a5a3a', anchor: 'middle', spacing: 0.6 })}
    <path d="M42 18 H158 V26 Q80 40 42 110Z" fill="#fff" opacity=".22"/>
  </g>
  ${star4(160, 30, 8, '#fff', .9)}`);
}

// ----------------------------------------------------------------------------------------------------------
// Special symbols
// ----------------------------------------------------------------------------------------------------------
const WILD = svg(`
  <g filter="url(#sh)">
  ${Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; const a2 = ((i + 0.5) / 20) * Math.PI * 2; return `<path d="M100 100 L${100 + Math.cos(a) * 96} ${100 + Math.sin(a) * 96} L${100 + Math.cos(a2) * 74} ${100 + Math.sin(a2) * 74}Z" fill="url(#goldD)" stroke="#6b4300" stroke-width=".8"/>`; }).join('')}
  <circle cx="100" cy="100" r="68" fill="url(#goldD)" stroke="#5c3a00" stroke-width="2"/>
  <circle cx="100" cy="100" r="62" fill="url(#emerald)" stroke="url(#gold)" stroke-width="3"/>
  </g>
  <circle cx="100" cy="100" r="54" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="1"/>
  ${crown(100, 52, 46)}
  <g filter="url(#sh)">
    <path d="M10 98 L42 90 L42 124 L10 132 L22 111Z" fill="url(#red)" stroke="#2a0510" stroke-width="1.5"/>
    <path d="M190 98 L158 90 L158 124 L190 132 L178 111Z" fill="url(#red)" stroke="#2a0510" stroke-width="1.5"/>
    <path d="M36 88 L164 88 L164 122 L36 122Z" fill="url(#red)" stroke="#2a0510" stroke-width="1.5"/>
    <path d="M36 88 L164 88 L164 94 L36 94Z" fill="#fff" opacity=".18"/>
  </g>
  ${bevelText('WILD', { x: 100, y: 116, size: 38, w: 'k', anchor: 'middle', spacing: 2, depth: 1.4 })}
  ${[[62, 142], [100, 148], [138, 142]].map(([x, y]) => star4(x, y, 7, '#fff6c4', .95)).join('')}
`);

const SCATTER = svg(`
  ${shadowEllipse(100, 170, 70, 8)}
  ${die(128, 80, 40, 3, 2, 6, 14)}
  ${die(80, 112, 52, 5, 4, 1, -10)}
  <g filter="url(#sh)">
    <rect x="42" y="166" width="116" height="26" rx="6" fill="url(#redH)" stroke="url(#gold)" stroke-width="2.4"/>
  </g>
  ${bevelText('SCATTER', { x: 100, y: 185, size: 19, w: 'k', anchor: 'middle', spacing: 1.2, depth: 0.8 })}
  ${star4(166, 28, 11, '#fff', .95)}${star4(30, 70, 7, '#fff', .8)}
`);

const CHANCE = svg(`
  <g transform="rotate(7 100 100)">
    <g filter="url(#sh)">
      <rect x="30" y="20" width="140" height="160" rx="12" fill="url(#goldD)"/>
      <rect x="35" y="25" width="130" height="150" rx="9" fill="url(#orange)"/>
    </g>
    <rect x="42" y="32" width="116" height="136" rx="5" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>
    <rect x="42" y="32" width="116" height="136" rx="5" fill="none" stroke="#7a3a08" stroke-opacity=".5" stroke-width="1" transform="translate(1,1)"/>
    ${bevelText('CHANCE', { x: 100, y: 58, size: 23, w: 'k', anchor: 'middle', spacing: 1.2, depth: 1, face: 'url(#ivory)', edge: '#7a3a08' })}
    <circle cx="100" cy="112" r="40" fill="url(#ivory)" stroke="url(#gold)" stroke-width="3"/>
    <circle cx="100" cy="112" r="34" fill="none" stroke="#c4262e" stroke-width="1.2" opacity=".6"/>
    ${text('?', { x: 100, y: 142, size: 86, w: 'k', anchor: 'middle', fill: '#000', opacity: 0.35 }).replace('translate(', 'translate(2,')}
    ${text('?', { x: 100, y: 140, size: 86, w: 'k', anchor: 'middle', fill: 'url(#red)', stroke: '#3a0810', sw: 1.4 })}
    <path d="M35 25 H165 V40 Q80 52 35 110Z" fill="#fff" opacity=".22"/>
    ${[[44, 38], [156, 38], [44, 162], [156, 162]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="url(#gold)" stroke="#6b4300" stroke-width=".8"/>`).join('')}
  </g>
  ${star4(168, 24, 9, '#fff', .9)}
`);

const CHEST = svg(`
  ${shadowEllipse(100, 182, 78, 8)}
  <g filter="url(#sh)">
    <path d="M26 100 L26 168 Q26 176 34 176 L166 176 Q174 176 174 168 L174 100Z" fill="url(#wood)" stroke="#1a0804" stroke-width="2"/>
    ${[48, 86, 114, 152].map((x) => `<line x1="${x}" y1="100" x2="${x}" y2="176" stroke="#1a0804" stroke-opacity=".5" stroke-width="2"/>`).join('')}
    <rect x="26" y="96" width="148" height="14" fill="url(#goldH)" stroke="#5c3a00" stroke-width="1.5"/>
    <rect x="26" y="160" width="148" height="16" rx="3" fill="url(#goldH)" stroke="#5c3a00" stroke-width="1.5"/>
    <rect x="36" y="96" width="14" height="80" fill="url(#goldH)" stroke="#5c3a00" stroke-width="1.2"/><rect x="150" y="96" width="14" height="80" fill="url(#goldH)" stroke="#5c3a00" stroke-width="1.2"/>
  </g>
  <path d="M30 98 Q20 40 100 30 Q180 40 170 98Z" fill="#ffd24a" opacity=".55" filter="url(#blur5)"/>
  <ellipse cx="100" cy="92" rx="66" ry="12" fill="url(#glowY)"/>
  ${[[60, 82], [84, 74], [112, 76], [138, 82], [100, 86]].map(([x, y], i) => `<g><ellipse cx="${x}" cy="${y}" rx="14" ry="${i % 2 ? 5 : 6}" fill="url(#goldD)" stroke="#5c3a00" stroke-width="1.2"/><ellipse cx="${x}" cy="${y - 1}" rx="9" ry="2.6" fill="#fff6c4" opacity=".7"/></g>`).join('')}
  <path d="M26 98 Q22 44 100 34 Q178 44 174 98 L26 98Z" fill="url(#wood)" stroke="#1a0804" stroke-width="2" transform="translate(0,-18) rotate(-4 100 98)" filter="url(#sh2)"/>
  <path d="M30 72 Q40 34 100 24 Q160 34 170 72" fill="none" stroke="url(#gold)" stroke-width="7" transform="translate(0,-18) rotate(-4 100 98)"/>
  <rect x="84" y="102" width="32" height="30" rx="4" fill="url(#goldD)" stroke="#5c3a00" stroke-width="1.8"/>
  <circle cx="100" cy="115" r="5" fill="url(#onyx)"/><rect x="98" y="116" width="4" height="9" fill="url(#onyx)"/>
  <rect x="38" y="140" width="124" height="22" rx="4" fill="url(#navy)" stroke="url(#gold)" stroke-width="2"/>
  ${text('COMMUNITY', { x: 100, y: 150, size: 8.6, w: 'b', anchor: 'middle', fill: '#f6e9b8', spacing: 1.4 })}
  ${bevelText('CHEST', { x: 100, y: 160, size: 11.5, w: 'k', anchor: 'middle', spacing: 2, depth: 0.5 })}
  ${star4(164, 40, 9, '#fff', .9)}
`);

const JACKPOT = svg(`
  <g filter="url(#sh)">
    <circle cx="100" cy="98" r="86" fill="url(#goldD)" stroke="#5c3a00" stroke-width="2"/>
    <circle cx="100" cy="98" r="78" fill="url(#gold)"/>
    <circle cx="100" cy="98" r="66" fill="url(#emerald)" stroke="#5c3a00" stroke-width="2"/>
  </g>
  ${[['#4ea7ff', 100, 20], ['#4cd18a', 178, 98], ['#ff5a5a', 100, 176], ['#c779ff', 22, 98]].map(([c, x, y]) => `<g><circle cx="${x}" cy="${y}" r="9" fill="${c}" stroke="url(#gold)" stroke-width="2.4"/><circle cx="${Number(x) - 2.5}" cy="${Number(y) - 2.5}" r="2.8" fill="#fff" opacity=".8"/></g>`).join('')}
  ${Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return `<circle cx="${100 + Math.cos(a) * 72}" cy="${98 + Math.sin(a) * 72}" r="1.8" fill="#fff6c4"/>`; }).join('')}
  ${crown(100, 52, 40)}
  ${bevelText('£', { x: 100, y: 124, size: 62, w: 'k', anchor: 'middle', depth: 1.4 })}
  <g filter="url(#sh)"><path d="M18 140 L182 140 L176 166 L24 166Z" fill="url(#redH)" stroke="url(#gold)" stroke-width="2.6"/></g>
  ${bevelText('JACKPOT', { x: 100, y: 161, size: 22, w: 'k', anchor: 'middle', spacing: 1.4, depth: 0.9 })}
  <path d="M30 70 Q50 30 96 18 Q56 42 44 88Z" fill="#fff" opacity=".32"/>
  ${star4(164, 36, 11, '#fff', .95)}
`);

export const SYMBOL_SVG: Record<SymbolId, string> = {
  TEN: plaque('10', 'url(#ivory)', 92, 'url(#red)', '#3a0810'),
  JACK: plaque('J', 'url(#navy)', 118, 'url(#gold)', '#4a2c00'),
  QUEEN: plaque('Q', 'url(#green)', 100, 'url(#gold)', '#4a2c00'),
  KING: plaque('K', 'url(#red)', 118, 'url(#gold)', '#4a2c00'),
  ACE: plaque('A', 'url(#onyx)', 124, 'url(#gold)', '#4a2c00'),
  HOUSES,
  TRAIN,
  CAR,
  DEED_PL: deed('DEED_PL'),
  DEED_MF: deed('DEED_MF'),
  HAT,
  KEY,
  VAULT,
  HOTEL,
  TYCOON,
  WILD,
  SCATTER,
  CHANCE,
  CHEST,
  JACKPOT,
};
