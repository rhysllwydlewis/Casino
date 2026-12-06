import { GLYPHS } from './glyphs';

/** Shared gradients and filters. Every symbol SVG embeds these so it is fully standalone. */
export const DEFS = `
<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff7c9"/><stop offset=".2" stop-color="#f7d462"/><stop offset=".48" stop-color="#cf9a1e"/><stop offset=".74" stop-color="#8a5b08"/><stop offset="1" stop-color="#e9c660"/></linearGradient>
<linearGradient id="goldD" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2b5"/><stop offset=".3" stop-color="#f1c84f"/><stop offset=".55" stop-color="#b9831a"/><stop offset=".8" stop-color="#f0cd68"/><stop offset="1" stop-color="#8d5f0c"/></linearGradient>
<linearGradient id="goldH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a5a08"/><stop offset=".18" stop-color="#e8c04e"/><stop offset=".38" stop-color="#fff3b0"/><stop offset=".6" stop-color="#d4a02a"/><stop offset=".85" stop-color="#9a6a10"/><stop offset="1" stop-color="#d9b04a"/></linearGradient>
<linearGradient id="ivory" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffef7"/><stop offset=".55" stop-color="#f2e8c8"/><stop offset="1" stop-color="#cdbd92"/></linearGradient>
<linearGradient id="red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0727a"/><stop offset=".45" stop-color="#bb2434"/><stop offset="1" stop-color="#5e0c19"/></linearGradient>
<linearGradient id="redH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5e0c19"/><stop offset=".35" stop-color="#d0404c"/><stop offset=".6" stop-color="#a81f2e"/><stop offset="1" stop-color="#4c0813"/></linearGradient>
<linearGradient id="green" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#63dba2"/><stop offset=".5" stop-color="#17925e"/><stop offset="1" stop-color="#06432b"/></linearGradient>
<linearGradient id="greenH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#06432b"/><stop offset=".4" stop-color="#2fb67b"/><stop offset=".7" stop-color="#14854f"/><stop offset="1" stop-color="#04301f"/></linearGradient>
<linearGradient id="navy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6784e8"/><stop offset=".5" stop-color="#26409f"/><stop offset="1" stop-color="#0e1a57"/></linearGradient>
<linearGradient id="onyx" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#585e64"/><stop offset=".45" stop-color="#22262a"/><stop offset="1" stop-color="#050607"/></linearGradient>
<linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbfdff"/><stop offset=".35" stop-color="#b6c0c9"/><stop offset=".6" stop-color="#6e7a86"/><stop offset="1" stop-color="#dfe6ec"/></linearGradient>
<linearGradient id="orange" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc060"/><stop offset=".5" stop-color="#f08a24"/><stop offset="1" stop-color="#b5530f"/></linearGradient>
<linearGradient id="wood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a1d12"/><stop offset=".3" stop-color="#8a3a22"/><stop offset=".55" stop-color="#6a2a18"/><stop offset="1" stop-color="#2e0f08"/></linearGradient>
<linearGradient id="skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe2c8"/><stop offset="1" stop-color="#e3ad84"/></linearGradient>
<radialGradient id="gem" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#bfe9ff"/><stop offset=".75" stop-color="#5aa6e0"/><stop offset="1" stop-color="#2a5fa8"/></radialGradient>
<radialGradient id="emerald" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#2cb77f"/><stop offset=".65" stop-color="#0d6a47"/><stop offset="1" stop-color="#04301f"/></radialGradient>
<radialGradient id="glowY" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6b0" stop-opacity=".95"/><stop offset="1" stop-color="#ffd24a" stop-opacity="0"/></radialGradient>
<filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000" flood-opacity=".55"/></filter>
<filter id="sh2" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="2" stdDeviation="1.6" flood-color="#000" flood-opacity=".6"/></filter>
<filter id="blur2"><feGaussianBlur stdDeviation="2"/></filter>
<filter id="blur5"><feGaussianBlur stdDeviation="5"/></filter>`;

export function svg(body: string, w = 200, h = 200): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs>${DEFS}</defs>${body}</svg>`;
}

export type Weight = 'b' | 'k';

export function textWidth(t: string, size: number, w: Weight = 'b', spacing = 0): number {
  const g = GLYPHS[w];
  let n = 0;
  for (const ch of t) n += (g[ch]?.a ?? 600) * (size / 1000) + spacing;
  return n - spacing;
}

export interface TextOpts {
  x: number;
  y: number;
  size: number;
  w?: Weight;
  anchor?: 'start' | 'middle' | 'end';
  spacing?: number;
  fill?: string;
  stroke?: string;
  sw?: number;
  opacity?: number;
  filter?: string;
}

/** Text as outline paths (baseline at y). Never depends on installed or loaded fonts. */
export function text(t: string, o: TextOpts): string {
  const w = o.w ?? 'b';
  const g = GLYPHS[w];
  const s = o.size / 1000;
  const total = textWidth(t, o.size, w, o.spacing ?? 0);
  const x0 = o.anchor === 'start' ? o.x : o.anchor === 'end' ? o.x - total : o.x - total / 2;
  let cx = 0;
  let paths = '';
  for (const ch of t) {
    const gl = g[ch];
    if (gl?.d) paths += `<path transform="translate(${cx.toFixed(1)},0)" d="${gl.d}"/>`;
    cx += (gl?.a ?? 600) + ((o.spacing ?? 0) / s);
  }
  const stroke = o.stroke ? ` stroke="${o.stroke}" stroke-width="${((o.sw ?? 1) / s).toFixed(1)}" stroke-linejoin="round"` : '';
  const filter = o.filter ? ` filter="url(#${o.filter})"` : '';
  const op = o.opacity !== undefined ? ` opacity="${o.opacity}"` : '';
  return `<g transform="translate(${x0.toFixed(2)},${o.y}) scale(${s})" fill="${o.fill ?? '#fff'}"${stroke}${filter}${op}>${paths}</g>`;
}

/** Embossed metallic text: dark drop, gradient face, bright top edge. */
export function bevelText(t: string, o: Omit<TextOpts, 'fill' | 'stroke'> & { face?: string; edge?: string; depth?: number }): string {
  const d = o.depth ?? Math.max(1.2, o.size * 0.035);
  const base = { ...o, fill: '#000' };
  return (
    text(t, { ...base, y: o.y + d * 1.3, fill: '#000', opacity: 0.55 }) +
    text(t, { ...base, y: o.y + d * 0.5, fill: '#4a2c00', stroke: '#4a2c00', sw: d }) +
    text(t, { ...base, fill: o.face ?? 'url(#gold)', stroke: o.edge ?? '#6b4300', sw: Math.max(0.5, d * 0.35) })
  );
}

export function star4(cx: number, cy: number, r: number, fill = '#fff', op = 1): string {
  const k = r * 0.22;
  return `<path d="M${cx} ${cy - r} Q${cx + k} ${cy - k} ${cx + r} ${cy} Q${cx + k} ${cy + k} ${cx} ${cy + r} Q${cx - k} ${cy + k} ${cx - r} ${cy} Q${cx - k} ${cy - k} ${cx} ${cy - r}Z" fill="${fill}" opacity="${op}"/>`;
}

/** A faceted brilliant-cut stone, top view. */
export function gem(cx: number, cy: number, r: number, id = 'gem'): string {
  const pts = (rr: number, n: number, rot = 0) =>
    Array.from({ length: n }, (_, i) => {
      const a = rot + (i / n) * Math.PI * 2;
      return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr] as const;
    });
  const o = pts(r, 8, Math.PI / 8);
  const m = pts(r * 0.62, 8, 0);
  const t = pts(r * 0.34, 8, Math.PI / 8);
  const poly = (p: readonly (readonly [number, number])[]) => p.map((q) => q.join(',')).join(' ');
  let facets = '';
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    facets += `<polygon points="${o[i].join(',')} ${o[j].join(',')} ${m[j].join(',')}" fill="#fff" opacity="${i % 2 ? 0.12 : 0.34}"/>`;
    facets += `<polygon points="${m[i].join(',')} ${m[j].join(',')} ${t[i].join(',')}" fill="#fff" opacity="${i % 2 ? 0.5 : 0.18}"/>`;
  }
  return `<polygon points="${poly(o)}" fill="url(#${id})" stroke="#e8f6ff" stroke-width="${Math.max(0.6, r * 0.05)}"/>${facets}<polygon points="${poly(t)}" fill="#fff" opacity=".7"/>`;
}

/** Isometric die. Pips are drawn on the three visible faces. */
export function die(cx: number, cy: number, s: number, top: number, left: number, right: number, rot = 0): string {
  const k = 0.866;
  const T0 = [cx, cy - s],
    T1 = [cx + s * k, cy - s * 0.5],
    T2 = [cx, cy],
    T3 = [cx - s * k, cy - s * 0.5],
    B3 = [cx - s * k, cy + s * 0.5],
    B2 = [cx, cy + s],
    B1 = [cx + s * k, cy + s * 0.5];
  const P = (a: number[]) => a.map((n) => n.toFixed(1)).join(',');
  const pipsFor = (n: number): [number, number][] => {
    const c: [number, number] = [0.5, 0.5];
    const tl: [number, number] = [0.27, 0.27], tr: [number, number] = [0.73, 0.27], bl: [number, number] = [0.27, 0.73], br: [number, number] = [0.73, 0.73];
    const ml: [number, number] = [0.27, 0.5], mr: [number, number] = [0.73, 0.5];
    return ({ 1: [c], 2: [tl, br], 3: [tl, c, br], 4: [tl, tr, bl, br], 5: [tl, tr, c, bl, br], 6: [tl, tr, ml, mr, bl, br] } as Record<number, [number, number][]>)[n];
  };
  const face = (o: number[], u: number[], v: number[], n: number, fill: string) => {
    const ux = u[0] - o[0], uy = u[1] - o[1], vx = v[0] - o[0], vy = v[1] - o[1];
    const pips = pipsFor(n).map(([p, q]) => `<circle cx="${p}" cy="${q}" r="0.085" fill="url(#red)"/>`).join('');
    return `<polygon points="${P(o)} ${P(u)} ${P([u[0] + vx, u[1] + vy])} ${P(v)}" fill="${fill}"/><g transform="matrix(${ux},${uy},${vx},${vy},${o[0]},${o[1]})">${pips}</g>`;
  };
  return `<g transform="rotate(${rot} ${cx} ${cy})" filter="url(#sh)">
  <polygon points="${P(T0)} ${P(T1)} ${P(B1)} ${P(B2)} ${P(B3)} ${P(T3)}" fill="url(#goldD)"/>
  ${face(T0, T1, T3, top, 'url(#ivory)')}
  ${face(T3, T2, B3, left, '#d9cba2')}
  ${face(T2, T1, B2, right, '#b3a273')}
  <polyline points="${P(T3)} ${P(T0)} ${P(T1)}" fill="none" stroke="#fff" stroke-width="1.2" opacity=".8"/>
  <polyline points="${P(T3)} ${P(T2)} ${P(T1)}" fill="none" stroke="#7a5a10" stroke-width="1" opacity=".6"/>
  <line x1="${T2[0]}" y1="${T2[1]}" x2="${B2[0]}" y2="${B2[1]}" stroke="#7a5a10" stroke-width="1" opacity=".6"/>
  </g>`;
}

export function crown(cx: number, cy: number, w: number, fill = 'url(#gold)'): string {
  const h = w * 0.62;
  const x0 = cx - w / 2;
  const y0 = cy - h / 2;
  const d = `M${x0} ${y0 + h} L${x0 - w * 0.04} ${y0 + h * 0.22} L${x0 + w * 0.24} ${y0 + h * 0.55} L${cx} ${y0} L${x0 + w * 0.76} ${y0 + h * 0.55} L${x0 + w * 1.04} ${y0 + h * 0.22} L${x0 + w} ${y0 + h}Z`;
  return `<path d="${d}" fill="${fill}" stroke="#6b4300" stroke-width="${w * 0.02}" stroke-linejoin="round"/>
  <circle cx="${cx}" cy="${y0}" r="${w * 0.045}" fill="#fff6c4" stroke="#8a5b08" stroke-width="${w * 0.015}"/>
  <circle cx="${x0 - w * 0.04}" cy="${y0 + h * 0.22}" r="${w * 0.04}" fill="#fff6c4"/><circle cx="${x0 + w * 1.04}" cy="${y0 + h * 0.22}" r="${w * 0.04}" fill="#fff6c4"/>
  <rect x="${x0}" y="${y0 + h * 0.8}" width="${w}" height="${h * 0.2}" fill="url(#red)" stroke="#6b4300" stroke-width="${w * 0.015}"/>`;
}
