import { boltFilled, boltPath, C, rng, svg, text } from './common';

/** Cylindrical glass chamber, 124 x 316. Transparent in the middle so the energy inside shows through. */
export function reactorGlass(): string {
  const body = `
  <rect x="2" y="2" width="120" height="312" rx="22" fill="url(#glass)"/>
  <rect x="2" y="2" width="120" height="312" rx="22" fill="none" stroke="#cfeaff" stroke-width="2" opacity=".7"/>
  <rect x="8" y="8" width="108" height="300" rx="17" fill="none" stroke="#6fd3ff" stroke-width="1" opacity=".35"/>
  <rect x="14" y="14" width="9" height="260" rx="4.5" fill="#fff" opacity=".55"/>
  <rect x="26" y="22" width="3" height="190" rx="1.5" fill="#fff" opacity=".3"/>
  <rect x="100" y="30" width="5" height="220" rx="2.5" fill="#cfeaff" opacity=".28"/>
  <ellipse cx="62" cy="12" rx="48" ry="7" fill="#fff" opacity=".22"/>
  <ellipse cx="62" cy="304" rx="48" ry="6" fill="#6fd3ff" opacity=".18"/>`;
  return svg(body, 124, 316);
}

/** Gold cap with a lightning rod and electrode, 176 x 64. */
export function reactorCap(): string {
  const body = `
  <rect x="86" y="2" width="4" height="26" fill="url(#steel)"/>
  <circle cx="88" cy="5" r="5" fill="url(#orb)" stroke="#fff" stroke-width="1"/>
  <path d="M10 62 L10 44 Q10 30 26 30 L150 30 Q166 30 166 44 L166 62 Z" fill="#3a2400" filter="url(#drop)"/>
  <path d="M12 60 L12 44 Q12 32 26 32 L150 32 Q164 32 164 44 L164 60 Z" fill="url(#goldH)"/>
  <rect x="12" y="32" width="152" height="9" rx="4.5" fill="#fff" opacity=".4"/>
  <rect x="18" y="46" width="140" height="10" rx="5" fill="url(#gold)" stroke="#6b4300" stroke-width="1"/>
  ${[24, 56, 120, 152].map((x) => `<circle cx="${x}" cy="51" r="3.2" fill="#3a2400"/><circle cx="${x - 0.6}" cy="50.4" r="1.6" fill="#fff6c4"/>`).join('')}
  <path d="M60 36 h56" stroke="${C.cyan}" stroke-width="2" opacity=".9"/>`;
  return svg(body, 176, 64);
}

/** Gold base with a recessed display bay and vents, 196 x 96. */
export function reactorBase(): string {
  const body = `
  <path d="M6 94 L16 18 Q18 8 30 8 L166 8 Q178 8 180 18 L190 94 Z" fill="#3a2400" filter="url(#drop)"/>
  <path d="M10 92 L19 20 Q21 11 31 11 L165 11 Q175 11 177 20 L186 92 Z" fill="url(#goldH)"/>
  <rect x="19" y="11" width="158" height="9" rx="4.5" fill="#fff" opacity=".4"/>
  <rect x="30" y="28" width="136" height="52" rx="9" fill="#2a1a00"/>
  <rect x="33" y="31" width="130" height="46" rx="7" fill="url(#navyV)"/>
  ${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${40 + i * 20}" y="68" width="12" height="4" rx="2" fill="#050b1e" stroke="#3a4a7a" stroke-width=".6"/>`).join('')}
  <path d="M6 94 L190 94" stroke="#3a2400" stroke-width="4"/>
  ${[22, 174].map((x) => `<circle cx="${x}" cy="30" r="4" fill="#3a2400"/><circle cx="${x - 0.8}" cy="29.2" r="2" fill="#fff6c4"/>`).join('')}`;
  return svg(body, 196, 96);
}

/** Coil ring that wraps the glass, 168 x 34. */
export function reactorCoil(): string {
  const turns = Array.from({ length: 7 }, (_, i) => {
    const x = 18 + i * 22;
    return `<rect x="${x}" y="6" width="14" height="22" rx="7" fill="#3a2400"/><rect x="${x + 1}" y="5" width="12" height="22" rx="6" fill="url(#goldH)"/><rect x="${x + 3}" y="8" width="3" height="16" rx="1.5" fill="#fff" opacity=".5"/>`;
  }).join('');
  return svg(
    `<rect x="4" y="12" width="160" height="10" rx="5" fill="#2a1a00"/>${turns}<rect x="2" y="9" width="12" height="16" rx="4" fill="url(#steel)" stroke="#2a3340"/><rect x="154" y="9" width="12" height="16" rx="4" fill="url(#steel)" stroke="#2a3340"/>`,
    168,
    34,
  );
}

/** One charge cell: off (dark glass), on (electric blue, white-hot centre) or full (gold-white). 100 x 52. */
export function reactorSegment(state: 'off' | 'on' | 'full'): string {
  const fill = state === 'off' ? 'url(#navyV)' : state === 'on' ? 'url(#energy)' : 'url(#fullGold)';
  const core = state === 'off' ? '' : `<rect x="12" y="14" width="76" height="24" rx="11" fill="#fff" opacity=".6" filter="url(#blur3)"/>`;
  const edge = state === 'off' ? '#2a3a6a' : state === 'on' ? '#dff4ff' : '#fffbe0';
  const halo = state === 'off' ? '' : `<rect x="0" y="0" width="100" height="52" rx="16" fill="${state === 'on' ? C.blue : '#ffcf4a'}" opacity=".5" filter="url(#blur8)"/>`;
  const arcs = state === 'off' ? '' : `<path d="${boltPath(10, 26, 90, 26, 8, 9, state === 'on' ? 21 : 33)}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".85"/>`;
  return svg(
    `${halo}<rect x="3" y="3" width="94" height="46" rx="13" fill="${fill}" stroke="${edge}" stroke-width="1.6"/>${core}${arcs}<rect x="8" y="6" width="84" height="8" rx="4" fill="#fff" opacity="${state === 'off' ? 0.06 : 0.35}"/>`,
    100,
    52,
  );
}

/** Heavy locking collar, 164 x 44: closes round a fully charged reactor. */
export function reactorCollar(): string {
  return svg(
    `<rect x="4" y="6" width="156" height="32" rx="10" fill="#3a2400" filter="url(#drop)"/>
     <rect x="6" y="6" width="152" height="30" rx="9" fill="url(#goldH)"/>
     <rect x="6" y="6" width="152" height="9" rx="4" fill="#fff" opacity=".45"/>
     <rect x="62" y="12" width="40" height="22" rx="5" fill="#2a1a00"/>
     <rect x="66" y="16" width="32" height="14" rx="3" fill="url(#orb)" stroke="#fff" stroke-width="1"/>
     ${[16, 40, 124, 148].map((x) => `<circle cx="${x}" cy="23" r="4" fill="#3a2400"/><circle cx="${x - 0.8}" cy="22.2" r="2" fill="#fff6c4"/>`).join('')}`,
    164,
    44,
  );
}

/** Digital display bezel, 104 x 50. The digits are drawn live. */
export function reactorDisplay(): string {
  return svg(
    `<rect x="2" y="2" width="100" height="46" rx="9" fill="#3a2400"/><rect x="4" y="4" width="96" height="42" rx="8" fill="url(#goldH)"/><rect x="9" y="9" width="86" height="32" rx="5" fill="url(#screen)" stroke="#000" stroke-width="1.4"/>
     ${Array.from({ length: 8 }, (_, i) => `<path d="M9 ${12 + i * 4} h86" stroke="#6fd3ff" stroke-width=".5" opacity=".12"/>`).join('')}
     <rect x="11" y="11" width="82" height="9" rx="4" fill="#fff" opacity=".07"/>`,
    104,
    50,
  );
}

/** Reward plaque, 196 x 62. The amount is drawn live. */
export function plaqueReward(): string {
  return svg(
    `<rect x="3" y="5" width="190" height="54" rx="13" fill="#3a2400" filter="url(#drop)"/>
     <rect x="5" y="5" width="186" height="52" rx="12" fill="url(#goldH)"/>
     <rect x="5" y="5" width="186" height="14" rx="7" fill="#fff" opacity=".35"/>
     <rect x="12" y="12" width="172" height="38" rx="8" fill="url(#navyV)" stroke="#2a1a00" stroke-width="1.5"/>
     <rect x="14" y="14" width="168" height="10" rx="5" fill="#fff" opacity=".08"/>
     ${[12, 184].map((x) => `<circle cx="${x}" cy="31" r="3" fill="#3a2400"/><circle cx="${x - 0.6}" cy="30.4" r="1.4" fill="#fff6c4"/>`).join('')}`,
    196,
    62,
  );
}

/** Multiplier plaque, 104 x 44: dormant (steel, dark) or armed (magenta glow). */
export function plaqueMultiplier(armed: boolean): string {
  return svg(
    `${armed ? '<ellipse cx="52" cy="22" rx="52" ry="22" fill="url(#haloM)" filter="url(#blur8)"/>' : ''}
     <rect x="3" y="4" width="98" height="36" rx="11" fill="#2a1a00" filter="url(#drop)"/>
     <rect x="4" y="4" width="96" height="34" rx="10" fill="${armed ? 'url(#goldH)' : 'url(#steel)'}"/>
     <rect x="9" y="9" width="86" height="24" rx="7" fill="${armed ? '#3a0a45' : '#121a35'}"/>
     <rect x="9" y="9" width="86" height="24" rx="7" fill="${armed ? 'url(#haloM)' : 'none'}" opacity=".6"/>`,
    104,
    44,
  );
}

/** Far wall: midnight chamber with hex panels, 1280 x 720. */
export function gridBgFar(): string {
  const r = rng(99);
  const hex: string[] = [];
  const s = 46;
  for (let row = 0; row < 11; row++) {
    for (let col = 0; col < 18; col++) {
      const cx = col * s * 1.5 + 20;
      const cy = row * s * 0.866 * 2 + (col % 2 ? s * 0.866 : 0) - 10;
      if (cy > 470) continue;
      const pts = Array.from({ length: 6 }, (_, k) => {
        const a = (k / 6) * Math.PI * 2;
        return `${(cx + Math.cos(a) * (s - 3)).toFixed(1)},${(cy + Math.sin(a) * (s - 3)).toFixed(1)}`;
      }).join(' ');
      const lit = r() < 0.07;
      hex.push(`<polygon points="${pts}" fill="${lit ? '#1b3a8a' : '#0b1a4a'}" stroke="${lit ? C.cyan : '#1b3070'}" stroke-width="${lit ? 1.6 : 1}" opacity="${lit ? 0.85 : 0.55}"/>`);
    }
  }
  return svg(
    `<rect width="1280" height="720" fill="url(#navyV)"/>${hex.join('')}
     <rect width="1280" height="720" fill="#020618" opacity=".35"/>
     <ellipse cx="640" cy="260" rx="560" ry="300" fill="url(#halo)" opacity=".28" filter="url(#blur16)"/>
     <ellipse cx="640" cy="40" rx="260" ry="120" fill="url(#haloM)" opacity=".22" filter="url(#blur16)"/>`,
    1280,
    720,
  );
}

/** Reflective floor in perspective, 1280 x 300 (drawn under the reactors). */
export function gridFloor(): string {
  const lines: string[] = [];
  for (let i = -12; i <= 12; i++) lines.push(`<path d="M${640 + i * 36} 0 L${640 + i * 150} 300" stroke="${C.blue}" stroke-width="1.2" opacity=".35"/>`);
  for (let k = 0; k < 9; k++) {
    const y = 300 * Math.pow(k / 8, 1.8);
    lines.push(`<path d="M0 ${y.toFixed(1)} H1280" stroke="${C.blue}" stroke-width="1.2" opacity="${(0.12 + k * 0.03).toFixed(2)}"/>`);
  }
  return svg(
    `<defs/><rect width="1280" height="300" fill="url(#navyV)" opacity=".9"/>${lines.join('')}<rect width="1280" height="300" fill="url(#halo)" opacity=".06"/>
     <rect width="1280" height="30" fill="#6fd3ff" opacity=".12" filter="url(#blur8)"/>`,
    1280,
    300,
  );
}

/** Overhead light shafts and haze, 1280 x 720, drawn with additive blending. */
export function gridGlow(): string {
  const shafts = [160, 400, 640, 880, 1120]
    .map((x) => `<path d="M${x - 20} 0 L${x + 20} 0 L${x + 90} 560 L${x - 90} 560 Z" fill="url(#halo)" opacity=".16"/>`)
    .join('');
  return svg(`${shafts}<ellipse cx="640" cy="620" rx="640" ry="90" fill="url(#halo)" opacity=".22" filter="url(#blur16)"/>`, 1280, 720);
}

/** POWER GRID title wordmark, 900 x 150. */
export function gridTitle(): string {
  return svg(
    `<ellipse cx="450" cy="70" rx="420" ry="52" fill="url(#halo)" opacity=".5" filter="url(#blur16)"/>
     ${text('OVERDRIVE', { x: 450, y: 38, size: 30, w: 'b', anchor: 'middle', spacing: 14, fill: '#9fd6ff' })}
     <g filter="url(#drop)">${text('POWER GRID', { x: 450, y: 118, size: 84, w: 'k', anchor: 'middle', spacing: 6, fill: '#3a2400', stroke: '#3a2400', sw: 9 })}${text('POWER GRID', { x: 450, y: 118, size: 84, w: 'k', anchor: 'middle', spacing: 6, fill: 'url(#gold)', stroke: '#6b4300', sw: 2.2 })}</g>
     <path d="${boltPath(60, 134, 840, 134, 34, 7, 13)}" fill="none" stroke="${C.cyan}" stroke-width="2" opacity=".85" filter="url(#glowS)"/>
     <g transform="translate(24,52)">${boltFilled(26, 36, 70)}</g><g transform="translate(798,52)">${boltFilled(26, 36, 70)}</g>`,
    900,
    150,
  );
}

/** Tileable conduit segment, 64 x 16: a glass pipe with a gold clamp. */
export function conduitTile(): string {
  return svg(
    `<rect x="0" y="3" width="64" height="10" fill="url(#glass)" opacity=".8"/><rect x="0" y="3" width="64" height="10" fill="none" stroke="#6fd3ff" stroke-width="1" opacity=".6"/>
     <rect x="0" y="6" width="64" height="4" fill="url(#energyV)" opacity=".8"/>
     <rect x="26" y="0" width="12" height="16" rx="3" fill="url(#goldH)" stroke="#3a2400" stroke-width="1"/>`,
    64,
    16,
  );
}
