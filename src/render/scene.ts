import { star4, text, DEFS } from './svgkit';

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const W = 1600;
const H = 900;
const wrap = (body: string, defs = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" width="100%" height="100%"><defs>${DEFS}${defs}</defs>${body}</svg>`;

/** Sky: moon, stars and thin cloud bands. */
export function skyLayer(): string {
  const r = rng(11);
  let stars = '';
  for (let i = 0; i < 110; i++) {
    const x = r() * W;
    const y = r() * 520;
    const s = 0.6 + r() * 1.7;
    stars += `<circle class="tw" style="animation-delay:${(r() * 6).toFixed(2)}s;animation-duration:${(2.5 + r() * 4).toFixed(2)}s" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${s.toFixed(1)}" fill="#fff6d8" opacity="${(0.4 + r() * 0.6).toFixed(2)}"/>`;
  }
  return wrap(`
    <defs><radialGradient id="moonG" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff4c8" stop-opacity=".9"/><stop offset=".3" stop-color="#f3d37a" stop-opacity=".25"/><stop offset="1" stop-color="#f3d37a" stop-opacity="0"/></radialGradient></defs>
    ${stars}
    <circle cx="1240" cy="170" r="190" fill="url(#moonG)"/>
    <circle cx="1240" cy="170" r="48" fill="#fff1c2"/><circle cx="1224" cy="158" r="9" fill="#e9d79c" opacity=".7"/><circle cx="1256" cy="184" r="6" fill="#e9d79c" opacity=".6"/><circle cx="1250" cy="150" r="5" fill="#e9d79c" opacity=".5"/>
    <path d="M0 340 Q300 310 620 346 T1300 330 T1600 350" stroke="#ffd98a" stroke-opacity=".08" stroke-width="26" fill="none"/>
    <path d="M0 420 Q400 390 800 430 T1600 410" stroke="#ff9a7a" stroke-opacity=".07" stroke-width="40" fill="none"/>`);
}

const lit = (r: () => number, x: number, y: number, w: number, h: number, step: number, p = 0.45, col = '#ffd98a') => {
  let out = '';
  for (let yy = y; yy < y + h - 10; yy += step) {
    for (let xx = x; xx < x + w - 8; xx += step * 0.72) {
      if (r() < p) out += `<rect x="${xx.toFixed(0)}" y="${yy.toFixed(0)}" width="3.2" height="4.6" fill="${col}" opacity="${(0.35 + r() * 0.65).toFixed(2)}"/>`;
    }
  }
  return out;
};

/** The far skyline: Elizabeth Tower, a dome, a glass spire, a gherkin-shaped tower, a big wheel and a bridge. */
export function skylineLayer(): string {
  const r = rng(42);
  const base = 660;
  const fill = 'url(#sk)';
  let s = `<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17383a"/><stop offset="1" stop-color="#0a1c1f"/></linearGradient>
  <linearGradient id="haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e7a35a" stop-opacity="0"/><stop offset="1" stop-color="#e7a35a" stop-opacity=".30"/></linearGradient></defs>`;
  // generic blocks
  let x = -20;
  while (x < W + 40) {
    const w = 38 + r() * 70;
    const h = 90 + r() * 190;
    s += `<rect x="${x.toFixed(0)}" y="${(base - h).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="${fill}"/>`;
    s += lit(r, x + 5, base - h + 8, w - 8, h - 14, 15, 0.3);
    x += w + r() * 10;
  }
  // Elizabeth Tower
  const bx = 250;
  s += `<g fill="#102c2f"><rect x="${bx - 28}" y="${base - 330}" width="56" height="330"/><rect x="${bx - 34}" y="${base - 362}" width="68" height="34"/><path d="M${bx - 34} ${base - 362} L${bx} ${base - 470} L${bx + 34} ${base - 362}Z"/><rect x="${bx - 2}" y="${base - 500}" width="4" height="34"/>
  <rect x="${bx - 40}" y="${base - 60}" width="80" height="60"/><path d="M${bx - 30} ${base - 330} h60 v8 h-60z"/></g>
  <circle cx="${bx}" cy="${base - 318}" r="19" fill="#ffe7a0"/><circle cx="${bx}" cy="${base - 318}" r="19" fill="none" stroke="#7a5a10" stroke-width="2"/><path d="M${bx} ${base - 330} V${base - 318} L${bx + 8} ${base - 313}" stroke="#4a3200" stroke-width="2" fill="none"/>
  <circle cx="${bx}" cy="${base - 318}" r="44" fill="#ffd98a" opacity=".12"/>`;
  // dome
  const dx = 520;
  s += `<g fill="#102c2f"><rect x="${dx - 90}" y="${base - 120}" width="180" height="120"/><rect x="${dx - 56}" y="${base - 170}" width="112" height="54"/>
  <ellipse cx="${dx}" cy="${base - 172}" rx="56" ry="64" /><rect x="${dx - 9}" y="${base - 250}" width="18" height="20"/><path d="M${dx - 12} ${base - 250} L${dx} ${base - 280} L${dx + 12} ${base - 250}Z"/><rect x="${dx - 1.5}" y="${base - 300}" width="3" height="24"/><rect x="${dx - 8}" y="${base - 294}" width="16" height="3"/>
  <rect x="${dx - 120}" y="${base - 70}" width="40" height="70"/><rect x="${dx + 80}" y="${base - 70}" width="40" height="70"/></g>
  ${Array.from({ length: 9 }, (_, i) => `<rect x="${dx - 70 + i * 17}" y="${base - 112}" width="3" height="40" fill="#1d4a46" opacity=".8"/>`).join('')}`;
  // glass spire
  const sx = 820;
  s += `<path d="M${sx - 40} ${base} L${sx} ${base - 560} L${sx + 40} ${base}Z" fill="#123436"/><path d="M${sx} ${base - 560} L${sx + 40} ${base} L${sx + 6} ${base}Z" fill="#1e5654" opacity=".7"/>
  ${[0.15, 0.3, 0.45, 0.6, 0.75].map((f) => `<line x1="${sx - 40 * (1 - f) * 0.9}" y1="${base - 560 * f}" x2="${sx + 40 * (1 - f) * 0.9}" y2="${base - 560 * f}" stroke="#7fd6c8" stroke-opacity=".28" stroke-width="1"/>`).join('')}
  <circle cx="${sx}" cy="${base - 558}" r="4" fill="#ff7a6a"><animate attributeName="opacity" values="1;.2;1" dur="2.4s" repeatCount="indefinite"/></circle>`;
  // gherkin
  const gx = 1010;
  s += `<path d="M${gx - 36} ${base} C${gx - 56} ${base - 140} ${gx - 40} ${base - 260} ${gx} ${base - 330} C${gx + 40} ${base - 260} ${gx + 56} ${base - 140} ${gx + 36} ${base}Z" fill="#123436"/>
  ${Array.from({ length: 12 }, (_, i) => `<path d="M${gx - 50 + i * 2} ${base - 20 - i * 25} Q${gx} ${base - 50 - i * 25} ${gx + 50 - i * 2} ${base - 20 - i * 25}" stroke="#7fd6c8" stroke-opacity=".3" fill="none" stroke-width="1"/>`).join('')}`;
  // London Eye
  const ex = 1290;
  const ey = base - 190;
  s += `<g stroke="#8fe0d0" stroke-opacity=".75" fill="none"><circle cx="${ex}" cy="${ey}" r="150" stroke-width="3"/><circle cx="${ex}" cy="${ey}" r="136" stroke-width="1" stroke-opacity=".5"/>
  ${Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return `<line x1="${ex}" y1="${ey}" x2="${ex + Math.cos(a) * 150}" y2="${ey + Math.sin(a) * 150}" stroke-width=".8" stroke-opacity=".5"/>`; }).join('')}
  <path d="M${ex} ${ey} L${ex - 60} ${base} M${ex} ${ey} L${ex + 60} ${base}" stroke-width="4" stroke="#8fe0d0" stroke-opacity=".45"/></g>
  ${Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return `<circle cx="${ex + Math.cos(a) * 150}" cy="${ey + Math.sin(a) * 150}" r="5" fill="#ffe7a0" opacity=".9"/>`; }).join('')}`;
  // Tower Bridge
  const tx = 1500;
  s += `<g fill="#102c2f"><rect x="${tx - 140}" y="${base - 150}" width="36" height="150"/><rect x="${tx + 104}" y="${base - 150}" width="36" height="150"/>
  <path d="M${tx - 144} ${base - 150} L${tx - 122} ${base - 195} L${tx - 100} ${base - 150}Z"/><path d="M${tx + 100} ${base - 150} L${tx + 122} ${base - 195} L${tx + 144} ${base - 150}Z"/>
  <rect x="${tx - 104}" y="${base - 120}" width="208" height="8"/><rect x="${tx - 104}" y="${base - 60}" width="208" height="10"/></g>
  <path d="M${tx - 104} ${base - 118} Q${tx} ${base - 50} ${tx + 104} ${base - 118}" stroke="#8fe0d0" stroke-opacity=".4" fill="none" stroke-width="2"/>`;
  s += `<rect x="0" y="${base - 380}" width="${W}" height="${380}" fill="url(#haze)"/>`;
  return wrap(s);
}

/** Mayfair: stepped Art Deco and Georgian townhouses with glowing windows and gold lanterns. */
export function mayfairLayer(): string {
  const r = rng(7);
  const base = 800;
  let s = `<defs><linearGradient id="stone" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#26433f"/><stop offset=".5" stop-color="#335650"/><stop offset="1" stop-color="#1b322f"/></linearGradient>
  <linearGradient id="stone2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a2a30"/><stop offset=".5" stop-color="#523a42"/><stop offset="1" stop-color="#2a1d22"/></linearGradient>
  <radialGradient id="lamp" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe7a0" stop-opacity=".9"/><stop offset="1" stop-color="#ffd24a" stop-opacity="0"/></radialGradient></defs>`;
  let x = -30;
  let i = 0;
  while (x < W + 30) {
    const w = 110 + Math.floor(r() * 70);
    const h = 270 + Math.floor(r() * 150);
    const deco = r() > 0.5;
    const fillId = i % 3 === 1 ? 'stone2' : 'stone';
    s += `<g>`;
    s += `<rect x="${x}" y="${base - h}" width="${w}" height="${h}" fill="url(#${fillId})"/>`;
    if (deco) {
      // stepped crown
      s += `<rect x="${x + 12}" y="${base - h - 22}" width="${w - 24}" height="22" fill="url(#${fillId})"/><rect x="${x + 28}" y="${base - h - 40}" width="${w - 56}" height="18" fill="url(#${fillId})"/><rect x="${x + 44}" y="${base - h - 54}" width="${w - 88}" height="14" fill="url(#${fillId})"/>`;
      s += `<path d="M${x + 12} ${base - h - 22} H${x + w - 12} M${x + 28} ${base - h - 40} H${x + w - 28} M${x + 44} ${base - h - 54} H${x + w - 44}" stroke="#e8c25a" stroke-width="2" opacity=".85"/>`;
      for (let c = 0; c < 3; c++) s += `<line x1="${x + w * (0.25 + c * 0.25)}" y1="${base - h - 54 + 14}" x2="${x + w * (0.25 + c * 0.25)}" y2="${base - 30}" stroke="#e8c25a" stroke-opacity=".28" stroke-width="3"/>`;
    } else {
      s += `<path d="M${x - 4} ${base - h} H${x + w + 4} V${base - h - 12} H${x - 4}Z" fill="#3c5f58"/><path d="M${x - 4} ${base - h - 12} H${x + w + 4}" stroke="#e8c25a" stroke-width="2" opacity=".7"/>`;
      s += `<rect x="${x + w * 0.2}" y="${base - h - 40}" width="10" height="28" fill="#1b322f"/><rect x="${x + w * 0.62}" y="${base - h - 34}" width="10" height="22" fill="#1b322f"/>`;
    }
    // windows
    const cols = Math.floor((w - 20) / 30);
    const rows = Math.floor((h - 90) / 52);
    for (let rr = 0; rr < rows; rr++) {
      for (let c = 0; c < cols; c++) {
        const wx = x + 14 + c * ((w - 28) / cols) + 2;
        const wy = base - h + 22 + rr * 52;
        const on = r() < 0.62;
        s += `<rect x="${wx.toFixed(0)}" y="${wy}" width="18" height="30" rx="${deco ? 1 : 9}" fill="${on ? '#ffd98a' : '#0d1f1d'}" ${on ? `class="win" style="animation-delay:${(r() * 8).toFixed(1)}s"` : ''} opacity="${on ? (0.55 + r() * 0.45).toFixed(2) : 0.9}"/>`;
        s += `<rect x="${wx.toFixed(0)}" y="${wy}" width="18" height="30" rx="${deco ? 1 : 9}" fill="none" stroke="#e8c25a" stroke-opacity=".5" stroke-width="1.4"/>`;
        if (rr === 0 && !deco) s += `<rect x="${wx - 3}" y="${wy + 31}" width="24" height="3" fill="#e8c25a" opacity=".6"/>`;
      }
    }
    // door + lantern
    const dx = x + w / 2 - 12;
    s += `<rect x="${dx}" y="${base - 74}" width="24" height="74" rx="12" fill="#0a1514"/><rect x="${dx + 3}" y="${base - 70}" width="18" height="70" rx="9" fill="#5a1a26"/><rect x="${dx - 4}" y="${base - 6}" width="32" height="6" fill="#e8c25a" opacity=".6"/>`;
    s += `<circle cx="${dx - 12}" cy="${base - 58}" r="26" fill="url(#lamp)"/><circle cx="${dx - 12}" cy="${base - 58}" r="4" fill="#fff0b0"/>`;
    s += `</g>`;
    x += w + 4;
    i++;
  }
  // street lamps
  for (let k = 0; k < 7; k++) {
    const lx = 90 + k * 245;
    s += `<g><rect x="${lx - 2}" y="${base - 150}" width="4" height="150" fill="#10231f"/><path d="M${lx - 10} ${base - 150} h20" stroke="#e8c25a" stroke-width="3"/><circle cx="${lx}" cy="${base - 164}" r="38" fill="url(#lamp)"/><rect x="${lx - 6}" y="${base - 176}" width="12" height="16" rx="3" fill="#ffe7a0"/><path d="M${lx - 9} ${base - 176} L${lx} ${base - 186} L${lx + 9} ${base - 176}Z" fill="#e8c25a"/></g>`;
  }
  s += `<rect x="0" y="${base - 2}" width="${W}" height="${H - base + 2}" fill="#07100f"/>`;
  return wrap(s);
}

/** The casino frame: marble columns, velvet valance, chandeliers and the polished floor. */
export function frameLayer(): string {
  let s = `<defs>
  <linearGradient id="marble" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9fb8ad"/><stop offset=".25" stop-color="#e7efe6"/><stop offset=".5" stop-color="#bfd1c6"/><stop offset=".78" stop-color="#e2ebe0"/><stop offset="1" stop-color="#7f998d"/></linearGradient>
  <linearGradient id="velvet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d1730"/><stop offset=".6" stop-color="#4d0c1d"/><stop offset="1" stop-color="#2e0612"/></linearGradient>
  <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b2a22"/><stop offset="1" stop-color="#020a08"/></linearGradient>
  <radialGradient id="chg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff0b0" stop-opacity=".6"/><stop offset="1" stop-color="#ffd24a" stop-opacity="0"/></radialGradient></defs>`;
  // floor
  s += `<rect x="0" y="780" width="${W}" height="120" fill="url(#floor)"/>`;
  for (let k = 0; k < 14; k++) {
    s += `<path d="M${800 + (k - 7) * 30} 780 L${800 + (k - 7) * 230} 900" stroke="#e8c25a" stroke-opacity=".08" stroke-width="1.5"/>`;
  }
  for (let k = 0; k < 5; k++) s += `<line x1="0" y1="${790 + k * k * 4 + k * 8}" x2="${W}" y2="${790 + k * k * 4 + k * 8}" stroke="#e8c25a" stroke-opacity=".06"/>`;
  // columns
  const column = (cx: number) => `<g>
    <rect x="${cx - 64}" y="780" width="128" height="26" fill="#d8c48a"/><rect x="${cx - 72}" y="798" width="144" height="16" fill="url(#gold)"/>
    <rect x="${cx - 46}" y="120" width="92" height="662" fill="url(#marble)"/>
    ${[-30, -10, 10, 30].map((o) => `<line x1="${cx + o}" y1="120" x2="${cx + o}" y2="780" stroke="#1d3a30" stroke-opacity=".18" stroke-width="2"/>`).join('')}
    <path d="M${cx - 40} 220 q20 40 8 90 t20 120 M${cx + 20} 160 q-12 60 10 110 t-8 150" stroke="#3a5a4c" stroke-opacity=".25" fill="none" stroke-width="2"/>
    <rect x="${cx - 62}" y="96" width="124" height="26" fill="url(#gold)"/><rect x="${cx - 74}" y="76" width="148" height="24" fill="url(#goldD)"/><rect x="${cx - 80}" y="62" width="160" height="16" fill="url(#gold)"/>
    ${Array.from({ length: 7 }, (_, i) => `<path d="M${cx - 60 + i * 20} 122 q0 12 8 12" stroke="#6b4300" fill="none" stroke-width="2"/>`).join('')}
  </g>`;
  s += column(70) + column(W - 70);
  // valance
  s += `<path d="M0 0 H${W} V70 Q${W * 0.9} 130 ${W * 0.8} 70 T${W * 0.6} 70 T${W * 0.4} 70 T${W * 0.2} 70 T0 70Z" fill="url(#velvet)"/>`;
  s += `<path d="M0 70 Q${W * 0.1} 130 ${W * 0.2} 70 T${W * 0.4} 70 T${W * 0.6} 70 T${W * 0.8} 70 T${W} 70" fill="none" stroke="url(#gold)" stroke-width="5"/>`;
  s += Array.from({ length: 40 }, (_, i) => `<line x1="${i * 40 + 10}" y1="${72 + Math.abs(Math.sin(i * 0.8)) * 44}" x2="${i * 40 + 10}" y2="${86 + Math.abs(Math.sin(i * 0.8)) * 44}" stroke="#e8c25a" stroke-width="2.4"/>`).join('');
  s += `<rect x="0" y="0" width="${W}" height="26" fill="url(#gold)"/><rect x="0" y="26" width="${W}" height="5" fill="#4a2c00" opacity=".6"/>`;
  // chandeliers
  const chand = (cx: number, drop: number, sc: number) => `<g class="sway" style="transform-origin:${cx}px 30px"><line x1="${cx}" y1="30" x2="${cx}" y2="${drop}" stroke="url(#gold)" stroke-width="3"/>
    <g transform="translate(${cx} ${drop}) scale(${sc})"><circle r="120" fill="url(#chg)"/>
    <path d="M-70 8 Q0 -30 70 8 L52 28 Q0 12 -52 28Z" fill="url(#goldD)" stroke="#5c3a00" stroke-width="2"/>
    <path d="M-48 28 Q0 60 48 28 L34 44 Q0 70 -34 44Z" fill="url(#gold)" stroke="#5c3a00" stroke-width="1.5"/>
    ${[-62, -34, 0, 34, 62].map((o) => `<g><rect x="${o - 2}" y="-26" width="4" height="30" fill="url(#gold)"/><path d="M${o - 5} -26 q5 -16 10 0z" fill="#fff4b0"/><circle cx="${o}" cy="-36" r="9" fill="url(#glowY)"/></g>`).join('')}
    ${Array.from({ length: 14 }, (_, i) => `<path d="M${-58 + i * 9} 22 l3 ${14 + (i % 3) * 8} l3 -${14 + (i % 3) * 8}z" fill="#e9f6ff" opacity=".8" class="tw" style="animation-delay:${(i * 0.37).toFixed(2)}s"/>`).join('')}
    </g></g>`;
  s += chand(430, 150, 1) + chand(1170, 150, 1) + chand(800, 120, 0.8);
  return wrap(s);
}

/** Free-spins searchlights, drawn as soft cones. */
export function beamsLayer(): string {
  return wrap(`<defs><linearGradient id="beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe7a0" stop-opacity=".5"/><stop offset="1" stop-color="#ffe7a0" stop-opacity="0"/></linearGradient></defs>
  <g class="beam b1" style="transform-origin:300px 900px"><path d="M280 900 L120 0 L480 0 L320 900Z" fill="url(#beam)"/></g>
  <g class="beam b2" style="transform-origin:1300px 900px"><path d="M1280 900 L1120 0 L1480 0 L1320 900Z" fill="url(#beam)"/></g>`);
}

/** The game title. Letters are outline paths, so it never depends on font loading. */
export function logoSvg(): string {
  const hex = (i: number) => `M${70 + i} ${8 + i} H${690 - i} L${738 - i} ${70} L${690 - i} ${132 - i} H${70 + i} L${22 + i} ${70}Z`;
  const body = `
  <defs>
    <linearGradient id="lgRed" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5a52"/><stop offset=".45" stop-color="#d1121c"/><stop offset="1" stop-color="#7d0610"/></linearGradient>
    <linearGradient id="lgWhite" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#f1ece0"/><stop offset="1" stop-color="#bdb6a4"/></linearGradient>
  </defs>
  <g filter="url(#sh)">
    <path d="${hex(0)}" fill="url(#goldD)" stroke="#4a2c00" stroke-width="3"/>
    <path d="${hex(9)}" fill="url(#lgRed)" stroke="#5a0610" stroke-width="2.5"/>
    <path d="${hex(15)}" fill="none" stroke="#ffd9a0" stroke-opacity=".7" stroke-width="1.6"/>
  </g>
  <path d="M96 22 H664 L700 54 H60Z" fill="#fff" opacity=".16"/>
  ${text('MONOPOLY', { x: 380, y: 106, size: 96, w: 'k', anchor: 'middle', spacing: 4, fill: '#1a0b3a', stroke: '#1a0b3a', sw: 12 })}
  ${text('MONOPOLY', { x: 380, y: 104, size: 96, w: 'k', anchor: 'middle', spacing: 4, fill: 'url(#lgWhite)', stroke: '#2a1450', sw: 3 })}
  <g filter="url(#sh)">
    <path d="M120 138 H640 L660 162 L640 188 H120 L100 162Z" fill="url(#goldD)" stroke="#4a2c00" stroke-width="2.5"/>
    <path d="M126 143 H634 L648 162 L634 183 H126 L112 162Z" fill="url(#gold)" opacity=".85"/>
  </g>
  ${text('GRAND FORTUNE', { x: 380, y: 174, size: 34, w: 'k', anchor: 'middle', spacing: 6, fill: '#2b1500' })}
  <path d="M84 162 L100 162 M660 162 L676 162" stroke="url(#gold)" stroke-width="4"/>
  ${star4(70, 162, 8, '#fff6c4')}${star4(690, 162, 8, '#fff6c4')}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-30 0 820 200" width="100%" height="100%"><defs>${DEFS}</defs>${body}</svg>`;
}
