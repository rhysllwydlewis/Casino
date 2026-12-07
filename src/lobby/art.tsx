/**
 * Original lobby artwork. Every picture is drawn here in SVG (no photographs, no third-party images, nothing traced).
 * Gradients live in <LobbyDefs/>, rendered once. Animations are plain CSS classes from styles/lobby.css and only move
 * transforms and opacity. Each animated element sits inside a positioned <g> so the CSS transform never fights the
 * SVG transform attribute.
 */
import { useId } from 'react';
import type { ArtKey } from './games';

export function LobbyDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="lg-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff6c2" />
          <stop offset=".35" stopColor="#ffd34e" />
          <stop offset=".7" stopColor="#c4861a" />
          <stop offset="1" stopColor="#ffe28a" />
        </linearGradient>
        <linearGradient id="lg-goldv" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff2b0" />
          <stop offset=".5" stopColor="#f2b72c" />
          <stop offset="1" stopColor="#9a5d10" />
        </linearGradient>
        <linearGradient id="lg-red" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff7b7b" />
          <stop offset=".5" stopColor="#e0202c" />
          <stop offset="1" stopColor="#7a0a14" />
        </linearGradient>
        <linearGradient id="lg-blue" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8ad0ff" />
          <stop offset=".5" stopColor="#2a6ae0" />
          <stop offset="1" stopColor="#0c2a80" />
        </linearGradient>
        <linearGradient id="lg-green" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7af0b0" />
          <stop offset=".5" stopColor="#15a860" />
          <stop offset="1" stopColor="#065a33" />
        </linearGradient>
        <linearGradient id="lg-purple" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9a8ff" />
          <stop offset=".5" stopColor="#8a3dff" />
          <stop offset="1" stopColor="#3a0f80" />
        </linearGradient>
        <linearGradient id="lg-black" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a4a5e" />
          <stop offset="1" stopColor="#0b0b14" />
        </linearGradient>
        <linearGradient id="lg-card" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#d6dcea" />
        </linearGradient>
        <linearGradient id="lg-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a8642a" />
          <stop offset="1" stopColor="#4a2410" />
        </linearGradient>
        <linearGradient id="lg-ice" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".45" stopColor="#8fe3ff" />
          <stop offset="1" stopColor="#3a8fe8" />
        </linearGradient>
        <radialGradient id="rg-red" cx=".35" cy=".3" r=".8">
          <stop offset="0" stopColor="#ffb0b0" />
          <stop offset=".35" stopColor="#e0202c" />
          <stop offset="1" stopColor="#6a0510" />
        </radialGradient>
        <radialGradient id="rg-planet" cx=".35" cy=".3" r=".85">
          <stop offset="0" stopColor="#ffd0ff" />
          <stop offset=".4" stopColor="#a05cff" />
          <stop offset="1" stopColor="#2a0a70" />
        </radialGradient>
        <radialGradient id="rg-glow" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#fff6b0" stopOpacity=".95" />
          <stop offset="1" stopColor="#ffb020" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="rg-felt" cx=".5" cy=".5" r=".6">
          <stop offset="0" stopColor="#13a060" />
          <stop offset="1" stopColor="#05442b" />
        </radialGradient>
        <filter id="f-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="f-soft" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
    </svg>
  );
}

const P = (cx: number, cy: number, r: number, a: number): [number, number] => {
  const t = ((a - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(t), cy + r * Math.sin(t)];
};
const sector = (r1: number, r2: number, a1: number, a2: number) => {
  const [x1, y1] = P(100, 100, r2, a1),
    [x2, y2] = P(100, 100, r2, a2),
    [x3, y3] = P(100, 100, r1, a2),
    [x4, y4] = P(100, 100, r1, a1);
  return `M${x1} ${y1}A${r2} ${r2} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${r1} ${r1} 0 0 0 ${x4} ${y4}Z`;
};

/** A four-point sparkle that twinkles. */
function Spark({ x, y, s = 1, d = 0, c = '#fff' }: { x: number; y: number; s?: number; d?: number; c?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        className="twinkle"
        style={{ animationDelay: `${d}s` }}
        fill={c}
        d="M0 -11C1 -3 3 -1 11 0C3 1 1 3 0 11C-1 3 -3 1 -11 0C-3 -1 -1 -3 0 -11Z"
      />
    </g>
  );
}

// ------------------------------------------------------------------------------------------------ roulette
function Roulette({ variant }: { variant?: string }) {
  const rim = variant === 'green' ? '#0e6b43' : variant === 'red' ? '#7a0f1c' : '#4a2410';
  return (
    <svg viewBox="0 0 200 200">
      <circle cx="100" cy="100" r="94" fill={rim} />
      <circle cx="100" cy="100" r="94" fill="none" stroke="url(#lg-gold)" strokeWidth="4" />
      <circle cx="100" cy="100" r="84" fill="#120a06" stroke="url(#lg-goldv)" strokeWidth="2" />
      <g className="spin-slow" style={{ ['--dur' as string]: '16s' }}>
        {Array.from({ length: 37 }, (_, i) => (
          <path
            key={i}
            d={sector(52, 80, (i * 360) / 37, ((i + 1) * 360) / 37)}
            fill={i === 0 ? '#12a35a' : i % 2 ? '#d41f2c' : '#15151e'}
            stroke="#e8c15a"
            strokeWidth=".6"
          />
        ))}
        <circle cx="100" cy="100" r="52" fill="url(#lg-black)" stroke="url(#lg-gold)" strokeWidth="3" />
        <circle cx="100" cy="100" r="40" fill="#1e1410" stroke="#e8c15a" strokeWidth="1" />
        {[0, 90, 180, 270].map((a) => (
          <g key={a} transform={`rotate(${a} 100 100)`}>
            <rect x="97.5" y="62" width="5" height="38" rx="2.5" fill="url(#lg-gold)" />
            <circle cx="100" cy="62" r="5" fill="url(#lg-gold)" />
          </g>
        ))}
        <circle cx="100" cy="100" r="11" fill="url(#lg-gold)" stroke="#7a4a0a" strokeWidth="1.5" />
      </g>
      <g className="spin-slow rev" style={{ ['--dur' as string]: '5s' }}>
        <circle cx="100" cy="21" r="5.2" fill="#fff" />
        <circle cx="98.6" cy="19.6" r="1.6" fill="#fff" opacity=".9" />
      </g>
      <Spark x={166} y={40} s={0.9} d={0.2} />
      <Spark x={34} y={158} s={0.7} d={0.9} />
    </svg>
  );
}

// ------------------------------------------------------------------------------------------------ cards
function Card({
  x,
  y,
  rot,
  rank,
  suit,
  red,
  d = 0,
}: {
  x: number;
  y: number;
  rot: number;
  rank: string;
  suit: string;
  red?: boolean;
  d?: number;
}) {
  const col = red ? '#d41f2c' : '#15151e';
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <g className="bob" style={{ animationDelay: `${d}s` }}>
        <rect x="-34" y="-48" width="68" height="96" rx="9" fill="url(#lg-card)" stroke="#9aa6bd" strokeWidth="1.2" />
        <text x="-24" y="-24" fill={col} fontFamily="Cinzel, serif" fontWeight="900" fontSize="24" textAnchor="middle">
          {rank}
        </text>
        <text x="-24" y="-5" fill={col} fontSize="17" textAnchor="middle">
          {suit}
        </text>
        <text x="0" y="14" fill={col} fontSize="46" textAnchor="middle">
          {suit}
        </text>
        <text
          x="24"
          y="38"
          fill={col}
          fontFamily="Cinzel, serif"
          fontWeight="900"
          fontSize="20"
          textAnchor="middle"
          transform="rotate(180 24 30)"
        >
          {rank}
        </text>
      </g>
    </g>
  );
}
function ChipStack({ x, y, n, color, edge = '#fff' }: { x: number; y: number; n: number; color: string; edge?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {Array.from({ length: n }, (_, i) => {
        const yy = -i * 8;
        return (
          <g key={i} transform={`translate(0 ${yy})`}>
            <path d="M-26 0V7C-26 13 26 13 26 7V0Z" fill={color} stroke="#0006" strokeWidth=".8" />
            <path d="M-26 0V7C-26 13 26 13 26 7V0Z" fill="none" stroke={edge} strokeWidth="1.4" strokeDasharray="5 5" opacity=".85" />
            <ellipse cx="0" cy="0" rx="26" ry="9" fill={color} stroke="#0007" strokeWidth=".8" />
            <ellipse cx="0" cy="0" rx="17" ry="5.6" fill="none" stroke={edge} strokeWidth="1.6" strokeDasharray="4 3" opacity=".9" />
          </g>
        );
      })}
    </g>
  );
}
function Cards({ variant }: { variant?: string }) {
  const three = variant === 'three';
  const bac = variant === 'baccarat';
  return (
    <svg viewBox="0 0 200 200">
      <ellipse cx="100" cy="176" rx="82" ry="12" fill="#0008" />
      {three ? (
        <>
          <Card x={56} y={96} rot={-18} rank="Q" suit="♥" red d={0.2} />
          <Card x={144} y={96} rot={18} rank="J" suit="♣" d={0.9} />
          <Card x={100} y={90} rot={0} rank="K" suit="♦" red />
        </>
      ) : bac ? (
        <>
          <Card x={62} y={92} rot={-14} rank="9" suit="♦" red d={0.3} />
          <Card x={138} y={92} rot={14} rank="K" suit="♠" d={0.8} />
          <g transform="translate(100 38)">
            <path d="M-22 12L-28 -8L-12 2L0 -14L12 2L28 -8L22 12Z" fill="url(#lg-gold)" stroke="#7a4a0a" strokeWidth="1" />
          </g>
        </>
      ) : (
        <>
          <Card x={70} y={92} rot={-12} rank="A" suit="♠" d={0.2} />
          <Card x={122} y={86} rot={10} rank="K" suit="♥" red d={0.8} />
          <ChipStack x={150} y={168} n={4} color="#d41f2c" />
          <ChipStack x={46} y={172} n={3} color="#1f5fd1" />
        </>
      )}
      <Spark x={26} y={34} s={0.9} d={0.4} c="#ffe28a" />
      <Spark x={176} y={30} s={0.7} d={1.1} c="#ffe28a" />
    </svg>
  );
}

// ------------------------------------------------------------------------------------------------ gems
function Gems({ variant }: { variant?: string }) {
  const a = variant === 'green' ? '#7af0b0' : '#8fe3ff';
  const b = variant === 'green' ? '#15a860' : '#3a8fe8';
  return (
    <svg viewBox="0 0 200 200">
      <circle cx="100" cy="96" r="70" fill="url(#rg-glow)" opacity=".55" className="pulse" />
      <g className="float" style={{ ['--amp' as string]: '5px' }}>
        <g transform="translate(0 -6)">
          <polygon points="58,76 82,48 118,48 142,76" fill={a} opacity=".95" />
          <polygon points="58,76 82,48 92,76" fill="#fff" opacity=".75" />
          <polygon points="82,48 118,48 108,76 92,76" fill="url(#lg-ice)" />
          <polygon points="118,48 142,76 108,76" fill={b} opacity=".85" />
          <polygon points="58,76 142,76 100,152" fill={b} />
          <polygon points="58,76 92,76 100,152" fill={a} opacity=".9" />
          <polygon points="92,76 108,76 100,152" fill="#fff" opacity=".5" />
          <polygon points="108,76 142,76 100,152" fill="#0b3a8a" opacity=".35" />
          <polygon points="58,76 142,76 100,152 " fill="none" stroke="#fff" strokeWidth="1.2" opacity=".8" />
          <polyline points="82,48 92,76 100,152 108,76 118,48" fill="none" stroke="#fff" strokeWidth=".9" opacity=".7" />
        </g>
      </g>
      <g className="float" style={{ ['--amp' as string]: '4px', animationDelay: '-1.3s' }}>
        <polygon points="30,128 42,114 56,114 66,128 48,150" fill="url(#lg-red)" stroke="#fff6" strokeWidth="1" />
        <polygon points="30,128 66,128 48,150" fill="#7a0a14" opacity=".5" />
      </g>
      <g className="float" style={{ ['--amp' as string]: '4px', animationDelay: '-0.6s' }}>
        <polygon points="136,132 148,118 162,118 172,132 154,154" fill="url(#lg-green)" stroke="#fff6" strokeWidth="1" />
        <polygon points="136,132 172,132 154,154" fill="#065a33" opacity=".5" />
      </g>
      <Spark x={150} y={44} s={1.1} d={0.2} />
      <Spark x={48} y={52} s={0.8} d={0.7} />
      <Spark x={100} y={20} s={0.6} d={1.2} />
    </svg>
  );
}

// ------------------------------------------------------------------------------------------------ sevens
function Sevens() {
  return (
    <svg viewBox="0 0 200 200">
      <rect x="14" y="48" width="172" height="104" rx="18" fill="#12060c" stroke="url(#lg-gold)" strokeWidth="4" />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${52 + i * 48} 124)`}>
          <text
            className="flicker"
            style={{ animationDelay: `${i * 0.35}s` }}
            textAnchor="middle"
            fontFamily="Cinzel, serif"
            fontWeight="900"
            fontSize="84"
            fill="url(#lg-red)"
            stroke="#fff"
            strokeWidth="2"
            filter="url(#f-glow)"
          >
            7
          </text>
        </g>
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <circle
          key={i}
          className="bulb"
          style={{ animationDelay: `${(i % 2) * 0.5}s` }}
          cx={24 + i * 14.5}
          cy={56}
          r="2.6"
          fill="#ffe28a"
        />
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <circle
          key={i}
          className="bulb"
          style={{ animationDelay: `${((i + 1) % 2) * 0.5}s` }}
          cx={24 + i * 14.5}
          cy={144}
          r="2.6"
          fill="#ffe28a"
        />
      ))}
      <Spark x={22} y={28} s={0.9} d={0.1} c="#ffb0b0" />
      <Spark x={178} y={176} s={0.9} d={0.8} c="#ffb0b0" />
    </svg>
  );
}

// ------------------------------------------------------------------------------------------------ prize wheel
function Wheel({ variant }: { variant?: string }) {
  const cols =
    variant === 'pink' ? ['#ff2d95', '#ffd35a', '#7a3cff', '#19e3ff'] : ['#ff2d95', '#ffcf4a', '#19e3ff', '#7a3cff', '#2ee59d', '#ff7a1a'];
  const n = 12;
  return (
    <svg viewBox="0 0 200 200">
      <g className="spin-slow" style={{ ['--dur' as string]: '22s', ['--oy' as string]: '4px' }}>
        <circle cx="100" cy="104" r="86" fill="url(#lg-goldv)" />
        {Array.from({ length: n }, (_, i) => (
          <path
            key={i}
            d={sector(0, 76, (i * 360) / n, ((i + 1) * 360) / n)}
            fill={cols[i % cols.length]}
            stroke="#fff"
            strokeWidth="1.4"
            transform="translate(0 4)"
          />
        ))}
        {Array.from({ length: 24 }, (_, i) => {
          const [x, y] = P(100, 104, 81, (i * 360) / 24);
          return <circle key={i} className="bulb" style={{ animationDelay: `${(i % 2) * 0.5}s` }} cx={x} cy={y} r="2.4" fill="#fff" />;
        })}
        <circle cx="100" cy="104" r="16" fill="url(#lg-gold)" stroke="#7a4a0a" strokeWidth="2" />
        <circle cx="100" cy="104" r="6" fill="#fff6c2" />
      </g>
      <path d="M100 30L90 8L110 8Z" fill="url(#lg-red)" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      <Spark x={28} y={36} s={0.9} d={0.3} />
      <Spark x={176} y={170} s={0.8} d={0.9} />
    </svg>
  );
}

// ------------------------------------------------------------------------------------------------ dice
const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
};
function Die({ x, y, s, rot, n, red, d = 0 }: { x: number; y: number; s: number; rot: number; n: number; red?: boolean; d?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <g className="tumble" style={{ animationDelay: `${d}s` }}>
        <rect
          x={-s / 2}
          y={-s / 2}
          width={s}
          height={s}
          rx={s * 0.2}
          fill={red ? 'url(#lg-red)' : 'url(#lg-card)'}
          stroke={red ? '#ffb0b0' : '#9aa6bd'}
          strokeWidth="1.4"
        />
        {PIPS[n].map(([px, py], i) => (
          <circle key={i} cx={(px * s) / 3.2} cy={(py * s) / 3.2} r={s * 0.09} fill={red ? '#fff' : '#15151e'} />
        ))}
      </g>
    </g>
  );
}
function Dice({ variant }: { variant?: string }) {
  return (
    <svg viewBox="0 0 200 200">
      {variant === 'lightning' && (
        <g filter="url(#f-glow)">
          <polygon className="pulse" points="118,14 66,106 98,106 82,188 140,86 106,86" fill="#ffe53d" stroke="#fff6b0" strokeWidth="2" />
        </g>
      )}
      {variant === 'craps' && <ellipse cx="100" cy="150" rx="86" ry="30" fill="url(#rg-felt)" stroke="#e8c15a" strokeWidth="3" />}
      <Die x={74} y={112} s={64} rot={-14} n={5} red d={0} />
      <Die x={130} y={96} s={58} rot={12} n={3} d={0.6} />
      <Spark x={30} y={46} s={0.9} d={0.2} />
      <Spark x={172} y={160} s={0.8} d={0.9} />
    </svg>
  );
}

// ------------------------------------------------------------------------------------------------ slot reels
function Sym({ k }: { k: number }) {
  switch (k % 5) {
    case 0:
      return (
        <g>
          <path d="M20 26Q26 8 34 4M32 28Q34 12 34 4" stroke="#1f8a3a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <circle cx="20" cy="34" r="10" fill="url(#rg-red)" />
          <circle cx="34" cy="36" r="10" fill="url(#rg-red)" />
          <ellipse cx="17" cy="31" rx="3" ry="2" fill="#fff" opacity=".7" />
        </g>
      );
    case 1:
      return (
        <g>
          <rect x="4" y="16" width="44" height="22" rx="4" fill="#fff" stroke="#15151e" strokeWidth="2" />
          <text x="26" y="33" textAnchor="middle" fontFamily="Cinzel, serif" fontWeight="900" fontSize="17" fill="#1f5fd1">
            BAR
          </text>
        </g>
      );
    case 2:
      return (
        <text
          x="26"
          y="42"
          textAnchor="middle"
          fontFamily="Cinzel, serif"
          fontWeight="900"
          fontSize="44"
          fill="url(#lg-red)"
          stroke="#fff"
          strokeWidth="1.4"
        >
          7
        </text>
      );
    case 3:
      return (
        <g>
          <path
            d="M26 6C16 6 12 18 12 28C12 36 8 38 8 42H44C44 38 40 36 40 28C40 18 36 6 26 6Z"
            fill="url(#lg-goldv)"
            stroke="#7a4a0a"
            strokeWidth="1.4"
          />
          <circle cx="26" cy="46" r="4.5" fill="url(#lg-gold)" />
        </g>
      );
    default:
      return (
        <g>
          <polygon points="26,8 44,22 26,46 8,22" fill="url(#lg-ice)" stroke="#fff" strokeWidth="1.4" />
          <path d="M8 22H44M26 8L18 22L26 46L34 22Z" fill="none" stroke="#fff" strokeWidth=".9" />
        </g>
      );
  }
}
function Reels() {
  // Each copy of this picture needs its own clip id, or later copies would reference the first one.
  const clip = 'reels-clip-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <svg viewBox="0 0 200 200">
      <rect x="20" y="30" width="160" height="140" rx="16" fill="url(#lg-red)" stroke="url(#lg-gold)" strokeWidth="5" />
      <rect x="32" y="42" width="136" height="116" rx="8" fill="#0d0710" />
      <clipPath id={clip}>
        <rect x="32" y="42" width="136" height="116" rx="8" />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        {[0, 1, 2].map((c) => (
          <g key={c} transform={`translate(${38 + c * 44} 42)`}>
            <g className="reelscroll" style={{ animationDuration: `${2.6 + c * 0.7}s` }}>
              {Array.from({ length: 10 }, (_, i) => (
                <g key={i} transform={`translate(0 ${i * 58})`}>
                  <Sym k={(i + c * 2) % 5} />
                </g>
              ))}
            </g>
          </g>
        ))}
      </g>
      <rect x="32" y="42" width="136" height="116" rx="8" fill="none" stroke="#fff3" strokeWidth="1.5" />
      <rect x="32" y="42" width="136" height="30" fill="#000" opacity=".35" />
      <rect x="32" y="128" width="136" height="30" fill="#000" opacity=".35" />
      <line x1="32" y1="100" x2="168" y2="100" stroke="#ffd34e" strokeWidth="1.5" strokeDasharray="4 4" opacity=".8" />
      <Spark x={176} y={26} s={0.9} d={0.4} />
    </svg>
  );
}

// ------------------------------------------------------------------------------------------------ coins
function Coins({ variant }: { variant?: string }) {
  const tint = variant === 'pink';
  return (
    <svg viewBox="0 0 200 200">
      <circle cx="100" cy="100" r="78" fill="url(#rg-glow)" opacity=".6" className="pulse" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} transform={`translate(${44 + i * 28} 126)`}>
          <circle
            className="coinrise"
            style={{ animationDelay: `${i * 0.5}s` }}
            r="7"
            fill="url(#lg-gold)"
            stroke="#7a4a0a"
            strokeWidth="1.2"
          />
        </g>
      ))}
      <g transform="translate(100 92)">
        <g className="coinflip">
          <circle r="48" fill={tint ? '#ff6ac8' : 'url(#lg-gold)'} stroke="#7a4a0a" strokeWidth="3" />
          <circle r="38" fill="none" stroke="#fff6c2" strokeWidth="2.5" opacity=".9" />
          <circle r="42" fill="none" stroke="#7a4a0a" strokeWidth="1" strokeDasharray="3 4" opacity=".7" />
          <text y="17" textAnchor="middle" fontFamily="Cinzel, serif" fontWeight="900" fontSize="52" fill="#7a4a0a">
            £
          </text>
          <text y="15" textAnchor="middle" fontFamily="Cinzel, serif" fontWeight="900" fontSize="52" fill="#fff6c2" opacity=".6">
            £
          </text>
        </g>
      </g>
      <ChipStack x={46} y={176} n={4} color="#e8a31a" edge="#fff6c2" />
      <ChipStack x={154} y={178} n={3} color="#e8a31a" edge="#fff6c2" />
      <Spark x={166} y={46} s={1} d={0.3} />
      <Spark x={36} y={60} s={0.7} d={0.9} />
    </svg>
  );
}

// ------------------------------------------------------------------------------------------------ lanterns
function Lantern({ x, h, d, s = 1 }: { x: number; h: number; d: number; s?: number }) {
  return (
    <g transform={`translate(${x} 0) scale(${s})`}>
      <g className="swing" style={{ animationDelay: `${d}s` }}>
        <line x1="0" y1="0" x2="0" y2={h} stroke="#e8c15a" strokeWidth="1.6" />
        <rect x="-11" y={h} width="22" height="8" rx="2" fill="url(#lg-goldv)" />
        <ellipse cx="0" cy={h + 38} rx="27" ry="31" fill="url(#lg-red)" stroke="#ffb0b0" strokeWidth="1" />
        <ellipse cx="0" cy={h + 38} rx="14" ry="31" fill="none" stroke="#ffd34e" strokeWidth="1.4" opacity=".8" />
        <ellipse cx="0" cy={h + 38} rx="3" ry="31" fill="none" stroke="#ffd34e" strokeWidth="1.2" opacity=".8" />
        <ellipse cx="-10" cy={h + 26} rx="5" ry="10" fill="#fff" opacity=".28" />
        <rect x="-11" y={h + 66} width="22" height="8" rx="2" fill="url(#lg-goldv)" />
        <line x1="0" y1={h + 74} x2="0" y2={h + 98} stroke="#ffd34e" strokeWidth="2.4" />
        <path d={`M-5 ${h + 98}L0 ${h + 86}L5 ${h + 98}Z`} fill="#ffd34e" />
      </g>
    </g>
  );
}
function Lanterns() {
  return (
    <svg viewBox="0 0 200 200">
      <circle cx="100" cy="100" r="80" fill="url(#rg-glow)" opacity=".4" className="pulse" />
      <line x1="10" y1="6" x2="190" y2="6" stroke="url(#lg-gold)" strokeWidth="5" strokeLinecap="round" />
      <Lantern x={44} h={22} d={0} s={0.82} />
      <Lantern x={100} h={6} d={-1.2} s={1} />
      <Lantern x={156} h={26} d={-2.1} s={0.78} />
      <Spark x={22} y={150} s={0.8} d={0.2} c="#ffe28a" />
      <Spark x={178} y={140} s={1} d={0.9} c="#ffe28a" />
    </svg>
  );
}

// ------------------------------------------------------------------------------------------------ cherries
function Cherries() {
  return (
    <svg viewBox="0 0 200 200">
      <g className="spin-slow" style={{ ['--dur' as string]: '28s' }}>
        {Array.from({ length: 12 }, (_, i) => (
          <polygon key={i} points="100,100 92,10 108,10" fill="#ffd34e" opacity=".14" transform={`rotate(${i * 30} 100 100)`} />
        ))}
      </g>
      <g className="bounce">
        <path d="M70 128Q76 70 112 36M130 134Q132 70 112 36" stroke="#1f8a3a" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M112 36Q150 14 168 40Q140 58 112 36Z" fill="url(#lg-green)" stroke="#065a33" strokeWidth="1.5" />
        <path d="M114 37Q140 36 160 40" stroke="#bff5d6" strokeWidth="1.2" fill="none" />
        <circle cx="66" cy="136" r="32" fill="url(#rg-red)" stroke="#6a0510" strokeWidth="1.5" />
        <circle cx="132" cy="142" r="32" fill="url(#rg-red)" stroke="#6a0510" strokeWidth="1.5" />
        <ellipse cx="54" cy="124" rx="9" ry="6" fill="#fff" opacity=".7" transform="rotate(-30 54 124)" />
        <ellipse cx="120" cy="130" rx="9" ry="6" fill="#fff" opacity=".7" transform="rotate(-30 120 130)" />
      </g>
      <Spark x={30} y={50} s={1} d={0.2} />
      <Spark x={176} y={116} s={0.8} d={0.8} />
    </svg>
  );
}

// ------------------------------------------------------------------------------------------------ planet
function Planet() {
  return (
    <svg viewBox="0 0 200 200">
      {Array.from({ length: 16 }, (_, i) => (
        <circle
          key={i}
          className="twinkle"
          style={{ animationDelay: `${(i % 7) * 0.4}s` }}
          cx={((i * 53) % 190) + 6}
          cy={((i * 37) % 180) + 8}
          r={i % 3 ? 1.2 : 1.9}
          fill="#fff"
        />
      ))}
      <g transform="rotate(-20 100 100)">
        <ellipse cx="100" cy="100" rx="82" ry="22" fill="none" stroke="#e7c6ff" strokeWidth="9" opacity=".5" />
      </g>
      <circle cx="100" cy="100" r="44" fill="url(#rg-planet)" />
      <path d="M62 92Q100 106 140 86M58 110Q102 126 144 106" stroke="#ffd0ff" strokeWidth="3" fill="none" opacity=".35" />
      <g transform="rotate(-20 100 100)">
        <path d="M18 100A82 22 0 0 0 182 100" fill="none" stroke="#f2d8ff" strokeWidth="9" opacity=".9" />
        <path d="M18 100A82 22 0 0 0 182 100" fill="none" stroke="#ffb0f2" strokeWidth="2" opacity=".9" />
      </g>
      <g className="spin-slow" style={{ ['--dur' as string]: '9s' }}>
        <circle cx="100" cy="22" r="8" fill="url(#lg-ice)" />
      </g>
      <Spark x={166} y={40} s={1} d={0.3} />
      <Spark x={30} y={166} s={0.8} d={0.8} />
    </svg>
  );
}

// ------------------------------------------------------------------------------------------------ chest
function Chest() {
  return (
    <svg viewBox="0 0 200 200">
      <circle cx="100" cy="100" r="84" fill="url(#rg-glow)" opacity=".8" className="pulse" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(${64 + i * 24} 104)`}>
          <circle
            className="coinrise"
            style={{ animationDelay: `${i * 0.55}s` }}
            r="8"
            fill="url(#lg-gold)"
            stroke="#7a4a0a"
            strokeWidth="1.2"
          />
        </g>
      ))}
      <g transform="translate(40 96) rotate(-38)">
        <path d="M0 0V-34Q60 -62 120 -34V0Z" fill="url(#lg-wood)" stroke="#2a1408" strokeWidth="2" />
        <path d="M60 -48V0" stroke="url(#lg-gold)" strokeWidth="9" />
        <path d="M0 -6H120" stroke="url(#lg-gold)" strokeWidth="6" />
      </g>
      <rect x="40" y="96" width="120" height="62" rx="6" fill="url(#lg-wood)" stroke="#2a1408" strokeWidth="2" />
      <ellipse cx="100" cy="98" rx="56" ry="8" fill="url(#lg-gold)" />
      <path d="M40 116H160" stroke="#2a1408" strokeWidth="1.2" opacity=".6" />
      <rect x="40" y="96" width="14" height="62" fill="url(#lg-goldv)" />
      <rect x="146" y="96" width="14" height="62" fill="url(#lg-goldv)" />
      <rect x="90" y="108" width="20" height="26" rx="4" fill="url(#lg-goldv)" stroke="#7a4a0a" strokeWidth="1.5" />
      <circle cx="100" cy="120" r="3.5" fill="#2a1408" />
      <Spark x={150} y={56} s={1.1} d={0.1} />
      <Spark x={56} y={64} s={0.8} d={0.7} />
    </svg>
  );
}

// ------------------------------------------------------------------------------------------------ horseshoe
function Horseshoe() {
  return (
    <svg viewBox="0 0 200 200">
      <g className="sway">
        <path d="M54 34V98A46 46 0 0 0 146 98V34" fill="none" stroke="#7a4a0a" strokeWidth="30" strokeLinecap="butt" />
        <path d="M54 34V98A46 46 0 0 0 146 98V34" fill="none" stroke="url(#lg-gold)" strokeWidth="24" strokeLinecap="butt" />
        <path
          d="M54 34V98A46 46 0 0 0 146 98V34"
          fill="none"
          stroke="#fff6c2"
          strokeWidth="2.5"
          strokeDasharray="1 11"
          strokeLinecap="round"
          opacity=".9"
        />
        {[
          [54, 52],
          [54, 78],
          [62, 112],
          [82, 138],
          [118, 138],
          [138, 112],
          [146, 78],
          [146, 52],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="3.3" fill="#3a2008" />
        ))}
      </g>
      <g transform="translate(100 150)">
        <g className="spin-fill" style={{ ['--dur' as string]: '12s' }}>
          <polygon
            points="0,-26 7,-9 26,-8 11,3 16,22 0,12 -16,22 -11,3 -26,-8 -7,-9"
            fill="url(#lg-gold)"
            stroke="#7a4a0a"
            strokeWidth="1.5"
          />
          {[
            [0, -26],
            [26, -8],
            [16, 22],
            [-16, 22],
            [-26, -8],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="3.4" fill="#fff6c2" />
          ))}
        </g>
      </g>
      <Spark x={28} y={142} s={0.8} d={0.4} />
      <Spark x={174} y={140} s={1} d={1} />
    </svg>
  );
}

// ------------------------------------------------------------------------------------------------ crown
function Crown() {
  return (
    <svg viewBox="0 0 200 200">
      <g className="spin-slow" style={{ ['--dur' as string]: '30s', ['--oy' as string]: '4px' }}>
        {Array.from({ length: 10 }, (_, i) => (
          <polygon key={i} points="100,104 90,6 110,6" fill="#fff6b0" opacity=".13" transform={`rotate(${i * 36} 100 104)`} />
        ))}
      </g>
      <g className="float" style={{ ['--amp' as string]: '5px' }}>
        <path
          d="M34 140L26 64L66 96L100 44L134 96L174 64L166 140Z"
          fill="url(#lg-gold)"
          stroke="#7a4a0a"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M34 140L26 64L66 96L100 44" fill="#fff" opacity=".18" />
        <rect x="32" y="140" width="136" height="22" rx="5" fill="url(#lg-goldv)" stroke="#7a4a0a" strokeWidth="3" />
        {[
          [26, 64],
          [100, 44],
          [174, 64],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y - 2} r="8" fill="url(#lg-red)" stroke="#fff" strokeWidth="1.5" />
        ))}
        <circle cx="64" cy="151" r="6" fill="url(#lg-blue)" stroke="#fff" strokeWidth="1.2" />
        <circle cx="100" cy="151" r="7.5" fill="url(#lg-red)" stroke="#fff" strokeWidth="1.2" />
        <circle cx="136" cy="151" r="6" fill="url(#lg-green)" stroke="#fff" strokeWidth="1.2" />
        <path d="M100 74L112 100L100 126L88 100Z" fill="url(#lg-ice)" stroke="#fff" strokeWidth="1.2" />
      </g>
      <Spark x={22} y={30} s={1.1} d={0.2} />
      <Spark x={176} y={30} s={1.1} d={0.8} />
      <Spark x={150} y={180} s={0.8} d={1.3} />
    </svg>
  );
}

// ------------------------------------------------------------------------------------------------ chips
function Chips({ variant }: { variant?: string }) {
  const gold = variant === 'gold';
  return (
    <svg viewBox="0 0 200 200">
      <ellipse cx="100" cy="178" rx="84" ry="11" fill="#0008" />
      <Card x={70} y={72} rot={-16} rank="A" suit="♠" d={0.2} />
      <Card x={128} y={68} rot={12} rank="A" suit="♥" red d={0.9} />
      <ChipStack x={52} y={172} n={5} color={gold ? '#e8a31a' : '#d41f2c'} edge={gold ? '#fff6c2' : '#fff'} />
      <ChipStack x={104} y={176} n={7} color={gold ? '#1d1d2a' : '#1f5fd1'} edge={gold ? '#ffd34e' : '#fff'} />
      <ChipStack x={152} y={170} n={4} color={gold ? '#e8a31a' : '#12a35a'} edge={gold ? '#fff6c2' : '#fff'} />
      <Spark x={176} y={36} s={0.9} d={0.4} />
    </svg>
  );
}

const ART: Record<ArtKey, (p: { variant?: string }) => React.ReactElement> = {
  roulette: Roulette,
  cards: Cards,
  gems: Gems,
  sevens: Sevens,
  wheel: Wheel,
  dice: Dice,
  reels: Reels,
  coins: Coins,
  lanterns: Lanterns,
  cherries: Cherries,
  planet: Planet,
  chest: Chest,
  horseshoe: Horseshoe,
  crown: Crown,
  chips: Chips,
};

export function TileArt({ art, variant }: { art: ArtKey; variant?: string }) {
  const C = ART[art];
  return <C variant={variant} />;
}
