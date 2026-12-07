import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ART_URL } from '../render/art';
import { TileArt, LobbyDefs } from './art';
import { HOT, JACKPOTS, LIVE, SLOTS, TABLES, WINNERS, type Tile } from './games';

/**
 * The casino lobby. Only the featured game at the top can be opened. Everything else is illustration: the
 * navigation, search, categories, game tiles, promotions and the winners feed are not interactive, are not exposed
 * to assistive technology as controls, and say so on the page. All names and figures here are invented.
 */

const gbp = (n: number) => '£' + n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ------------------------------------------------------------------------------------------------ sparkles
/** A light layer of drifting gold and pink sparkles behind the page. Off for reduced motion and when hidden. */
function Sparkles() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext('2d');
    if (!ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let w = 0,
      h = 0,
      raf = 0,
      last = 0;
    const cols = ['255,214,90', '255,255,255', '255,74,184', '90,214,255'];
    type P = { x: number; y: number; r: number; vy: number; vx: number; ph: number; sp: number; c: string };
    let ps: P[] = [];
    const spawn = (anywhere: boolean): P => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : h + 10,
      r: 1 + Math.random() * 2.6,
      vy: -(8 + Math.random() * 26),
      vx: (Math.random() - 0.5) * 8,
      ph: Math.random() * 6.28,
      sp: 1 + Math.random() * 2.4,
      c: cols[Math.floor(Math.random() * cols.length)],
    });
    const resize = () => {
      w = cv.width = window.innerWidth;
      h = cv.height = window.innerHeight;
      const n = Math.min(90, Math.round((w * h) / 16000));
      ps = Array.from({ length: n }, () => spawn(true));
    };
    resize();
    window.addEventListener('resize', resize);
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
      last = t;
      if (document.hidden) return;
      ctx.clearRect(0, 0, w, h);
      for (const p of ps) {
        p.y += p.vy * dt;
        p.x += p.vx * dt;
        if (p.y < -12) Object.assign(p, spawn(false));
        const a = 0.25 + 0.75 * Math.abs(Math.sin((t / 1000) * p.sp + p.ph));
        ctx.fillStyle = `rgba(${p.c},${a * 0.8})`;
        ctx.beginPath();
        // a four-point star, drawn as two thin diamonds
        const r = p.r * (0.7 + a * 0.6);
        ctx.moveTo(p.x, p.y - r * 2.4);
        ctx.lineTo(p.x + r * 0.5, p.y);
        ctx.lineTo(p.x, p.y + r * 2.4);
        ctx.lineTo(p.x - r * 0.5, p.y);
        ctx.closePath();
        ctx.moveTo(p.x - r * 2.4, p.y);
        ctx.lineTo(p.x, p.y + r * 0.5);
        ctx.lineTo(p.x + r * 2.4, p.y);
        ctx.lineTo(p.x, p.y - r * 0.5);
        ctx.closePath();
        ctx.fill();
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);
  return <canvas ref={ref} className="lobby-fx" aria-hidden="true" />;
}

// ------------------------------------------------------------------------------------------------ header
function Header() {
  return (
    <header className="lb-top" aria-hidden="true">
      <div className="lb-brand">
        <svg viewBox="0 0 48 48" className="lb-mark">
          <circle cx="24" cy="24" r="22" fill="#12041f" stroke="url(#lg-gold)" strokeWidth="2.5" />
          <path
            d="M24 9C24 9 11 19 11 28C11 33 15 36 19 35C19 38 17 40 15 41H33C31 40 29 38 29 35C33 36 37 33 37 28C37 19 24 9 24 9Z"
            fill="url(#lg-gold)"
          />
        </svg>
        <div>
          <b>GRAND FORTUNE</b>
          <i>CASINO &amp; RESORT</i>
        </div>
      </div>
      <nav className="lb-nav">
        <span className="on">Lobby</span>
        <span>Slots</span>
        <span>Table Games</span>
        <span>Live Casino</span>
        <span>Jackpots</span>
        <span>Promotions</span>
        <span className="vip">VIP</span>
      </nav>
      <div className="lb-right">
        <div className="lb-search">
          <svg viewBox="0 0 24 24">
            <circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
            <path d="M15 15L21 21" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
          Search games
        </div>
        <div className="lb-bal">
          <i>DEMO CREDIT</i>
          <b>£10,000.00</b>
        </div>
        <div className="lb-avatar">G</div>
      </div>
    </header>
  );
}

// ------------------------------------------------------------------------------------------------ hero
const REEL_SETS: string[][] = [
  ['eHat', 'eAce', 'eCar', 'eKing', 'eTrain', 'eQueen', 'eHotel', 'eJack'],
  ['eKing', 'eHotel', 'eTen', 'eHat', 'eQueen', 'eCar', 'eAce', 'eHouse'],
  ['eTrain', 'eJack', 'eHat', 'eHotel', 'eTen', 'eKing', 'eCar', 'eQueen'],
  ['eQueen', 'eCar', 'eHouse', 'eAce', 'eHat', 'eTen', 'eTrain', 'eKing'],
  ['eHotel', 'eTen', 'eKing', 'eTrain', 'eJack', 'eHat', 'eAce', 'eCar'],
];

function MiniReels() {
  return (
    <div className="mini-reels" aria-hidden="true">
      {REEL_SETS.map((set, i) => (
        <div className="mr-col" key={i}>
          <div className="mr-strip" style={{ animationDuration: `${7 + i * 1.7}s`, animationDirection: i % 2 ? 'reverse' : 'normal' }}>
            {[...set, ...set].map((k, j) => (
              <img key={j} src={ART_URL[k as keyof typeof ART_URL]} alt="" draggable={false} />
            ))}
          </div>
        </div>
      ))}
      <i className="mr-line" />
    </div>
  );
}

function Hero({ onPlay, leaving }: { onPlay: () => void; leaving: boolean }) {
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stage.current!;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !window.matchMedia('(hover: hover)').matches) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width - 0.5) * 2;
      const y = ((e.clientY - r.top) / r.height - 0.5) * 2;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--px', x.toFixed(3));
        el.style.setProperty('--py', y.toFixed(3));
      });
    };
    const leave = () => {
      cancelAnimationFrame(raf);
      el.style.setProperty('--px', '0');
      el.style.setProperty('--py', '0');
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <section className="lb-hero" aria-labelledby="featured-title">
      <div className="bulbs" aria-hidden="true" />
      <div className="hero-copy">
        <div className="hero-eyebrow">
          <span className="star">★</span> FEATURED GAME <em>NEW · OVERDRIVE</em>
        </div>
        <h1 id="featured-title" className="hero-title">
          <img src={ART_URL.eLogo} alt="MON-OPOLY: Grand Fortune" draggable={false} />
        </h1>
        <p className="hero-tag">Spin the board. Build the empire. Chase four jackpots through the 3D Grand Tour.</p>
        <ul className="hero-feats">
          <li>
            <b>5</b> reels · <b>25</b> lines
          </li>
          <li>Free Spins portfolio</li>
          <li>3D Grand Tour bonus</li>
          <li>Four jackpots</li>
          <li className="od">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M13 2L4 14h6l-1 8 9-12h-6z" fill="currentColor" />
            </svg>
            OVERDRIVE power-up
          </li>
        </ul>
        <div className="hero-cta">
          <button className={leaving ? 'lobby-play go' : 'lobby-play'} onClick={onPlay} autoFocus>
            <span className="shine" aria-hidden="true" />
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 4l14 8-14 8z" fill="currentColor" />
            </svg>
            <b>PLAY NOW</b>
          </button>
          <p>
            Free to play with £10,000 of fictional credit.
            <br />
            No real money. Resets on refresh.
          </p>
        </div>
      </div>
      <div className="hero-stage" ref={stage} aria-hidden="true">
        <div className="hs-bg" style={{ backgroundImage: `url(${ART_URL.eStreet})` }} />
        <div className="hs-rays" />
        <div className="hs-glow" />
        <div className="hs-cab">
          <div className="hs-frame">
            <MiniReels />
          </div>
        </div>
        <img className="prop p-crown" src={ART_URL.crown} alt="" draggable={false} />
        <img className="prop p-dice" src={ART_URL.dice} alt="" draggable={false} />
        <img className="prop p-key" src={ART_URL.key} alt="" draggable={false} />
        <img className="prop p-vault" src={ART_URL.vault} alt="" draggable={false} />
        <img className="prop p-hat" src={ART_URL.tycoon} alt="" draggable={false} />
        <div className="hs-badge">
          <svg viewBox="0 0 24 24">
            <path d="M13 2L4 14h6l-1 8 9-12h-6z" fill="currentColor" />
          </svg>
          <b>OVERDRIVE</b>
          <i>NEW</i>
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------------------------------------ jackpots
function Jackpots() {
  const [v, setV] = useState(() => JACKPOTS.map((j) => j.start));
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => {
      setV((cur) => cur.map((x, i) => x + Math.random() * [0.08, 0.6, 3.2, 14][i]));
    }, 700);
    return () => window.clearInterval(id);
  }, []);
  return (
    <section className="lb-jps" aria-label="Sample jackpot totals (fictional)">
      <div className="jp-label">
        <b>
          <span className="live-dot" aria-hidden="true" />
          SAMPLE JACKPOTS
        </b>
        <i>fictional credit</i>
      </div>
      {JACKPOTS.map((j, i) => (
        <div key={j.id} className={`jp-cell lbj-${j.id}`} style={{ ['--jc' as string]: j.c } as CSSProperties}>
          <i>{j.label}</i>
          <b>{gbp(v[i])}</b>
        </div>
      ))}
    </section>
  );
}

// ------------------------------------------------------------------------------------------------ tiles
function TileCard({ t, hidden }: { t: Tile; hidden?: boolean }) {
  return (
    <article
      className="tile"
      style={{ ['--c1' as string]: t.c[0], ['--c2' as string]: t.c[1], ['--c3' as string]: t.c[2] } as CSSProperties}
      aria-hidden={hidden || undefined}
      aria-label={hidden ? undefined : `${t.name}, ${t.kind.toLowerCase()} game, coming soon`}
    >
      <div className="t-bg" />
      <div className="t-art">
        <TileArt art={t.art} variant={t.variant} />
      </div>
      {t.tag && (
        <span className={`t-tag t-${t.tag.toLowerCase()}`}>
          {t.tag === 'LIVE' && <i className="live-dot" />}
          {t.tag}
        </span>
      )}
      <div className="t-info">
        <h3>{t.name}</h3>
        <p>{t.kind} · Grand Fortune Studios</p>
      </div>
      <div className="t-soon">
        <span>COMING SOON</span>
      </div>
    </article>
  );
}

function Row({ title, sub, tiles, tag }: { title: string; sub: string; tiles: Tile[]; tag?: string }) {
  return (
    <section className="lb-row" aria-label={`${title} (artwork only)`}>
      <div className="row-head">
        <h2>{title}</h2>
        <span>{sub}</span>
        {tag && <em>{tag}</em>}
      </div>
      <div className="row-grid">
        {tiles.map((t) => (
          <TileCard key={t.id} t={t} />
        ))}
      </div>
    </section>
  );
}

function HotRow() {
  return (
    <section className="lb-row" aria-label="Popular games (artwork only)">
      <div className="row-head">
        <h2>Hot right now</h2>
        <span>Popular with players</span>
        <em>SAMPLE</em>
      </div>
      <div className="lb-marquee">
        <div className="mq-track">
          {HOT.map((t) => (
            <TileCard key={t.id} t={t} />
          ))}
          {HOT.map((t) => (
            <TileCard key={`${t.id}-b`} t={t} hidden />
          ))}
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------------------------------------ promos, winners, footer
const PROMOS = [
  { c: ['#ff2d95', '#7a1cff'], k: 'WELCOME', t: 'Welcome Showcase', s: 'A sample banner for a first-visit offer', art: 'chips' as const },
  { c: ['#19c8ff', '#2a2ab8'], k: 'WEEKEND', t: 'Weekend Reload', s: 'A sample banner for a weekly offer', art: 'coins' as const },
  { c: ['#ffcf4a', '#b3380f'], k: 'VIP', t: 'The Gold Lounge', s: 'A sample banner for a loyalty tier', art: 'crown' as const },
];

function Promos() {
  return (
    <section className="lb-promos" aria-label="Sample promotions (not available)">
      {PROMOS.map((p) => (
        <article
          key={p.k}
          className="promo"
          style={{ ['--p1' as string]: p.c[0], ['--p2' as string]: p.c[1] } as CSSProperties}
          aria-hidden="true"
        >
          <div className="promo-art">
            <TileArt art={p.art} />
          </div>
          <div className="promo-text">
            <em>{p.k}</em>
            <h3>{p.t}</h3>
            <p>{p.s}</p>
            <span className="promo-btn">SAMPLE ONLY</span>
          </div>
        </article>
      ))}
    </section>
  );
}

function Winners() {
  const items = [...WINNERS, ...WINNERS];
  return (
    <section className="lb-winners" aria-label="Sample winners feed (invented data)">
      <div className="wn-label">
        <span className="live-dot" aria-hidden="true" />
        RECENT WINS<i>sample data</i>
      </div>
      <div className="wn-track-wrap" aria-hidden="true">
        <div className="wn-track">
          {items.map((w, i) => (
            <span key={i} className="wn">
              <b>{w[0]}</b> won <em>{w[2]}</em> on {w[1]}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="lb-foot">
      <div className="foot-badge" aria-hidden="true">
        18+
      </div>
      <p>
        <b>This is a demonstration.</b> Grand Fortune Casino is not a real casino. There are no deposits, withdrawals, accounts or prizes,
        and every balance, jackpot and win shown here is fictional credit with no monetary value. Only the featured game is playable; every
        other title, offer and figure on this page is invented artwork. Not affiliated with, endorsed by or connected to Hasbro or any
        official MONOPOLY product.
      </p>
    </footer>
  );
}

// ------------------------------------------------------------------------------------------------ page
export function Lobby({ onEnter }: { onEnter: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const play = () => {
    if (leaving) return;
    setLeaving(true);
    timer.current = window.setTimeout(onEnter, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 50 : 650);
  };
  return (
    <div className={`lobby ${leaving ? 'leaving' : ''}`} role="region" aria-label="Casino lobby">
      <LobbyDefs />
      <div className="lb-aurora" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <Sparkles />
      <Header />
      <main className="lb-main">
        <p className="lb-notice">
          <span aria-hidden="true">ⓘ</span> Demo lobby: only <b>MON-OPOLY: Grand Fortune</b> is playable. Every other title, offer and
          figure on this page is illustration.
        </p>
        <Hero onPlay={play} leaving={leaving} />
        <Jackpots />
        <div className="lb-chips" aria-hidden="true">
          {['All games', 'Slots', 'Roulette', 'Blackjack', 'Live', 'Jackpots', 'New', 'Exclusive'].map((c, i) => (
            <span key={c} className={i === 0 ? 'on' : ''}>
              {c}
            </span>
          ))}
        </div>
        <HotRow />
        <Row title="Slots" sub="Reels, bonuses and big features" tiles={SLOTS} />
        <Promos />
        <Row title="Table games" sub="Roulette, blackjack, poker and more" tiles={TABLES} />
        <Row title="Live casino" sub="Studio tables and game shows" tiles={LIVE} tag="ARTWORK" />
        <Winners />
        <Footer />
      </main>
    </div>
  );
}
