import { ART_URL } from '../render/art';
import { useEffect, useMemo, useRef, useState } from 'react';
import { audio } from '../audio/audio';
import { JACKPOT_LEVELS, JACKPOTS, STAKES, type JackpotLevel } from '../engine/config';
import { PLOTS } from '../engine/freeSpins';
import { GROUPS } from '../engine/boardData';
import { game } from '../game/controller';
import { gbp, signedGbp, store, useGame } from '../game/store';
import { stakeBreakdown } from '../engine/overdrive/stake';
import { OVERLAY_CHANCE } from '../engine/overdrive/config';
import { odUrl } from '../render/overdrive/art';
import { beamsLayer, logoSvg } from '../render/scene';
import { fx } from '../render/fx';
import { DevPanel } from '../dev/DevPanel';
import { Icon, IconDefs } from './icons';
import { useTween } from './hooks';
import { Modals } from './Modals';
import { Overlays } from './Overlays';
import { Lobby } from '../lobby/Lobby';

const BEAMS = beamsLayer();
const LOGO_FALLBACK = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(logoSvg());

function BrandLogo() {
  return <img src={ART_URL.eLogo} alt="MON-OPOLY: Grand Fortune" onError={(e) => {
    const el = e.currentTarget;
    if (el.dataset.fallback) return;
    el.dataset.fallback = 'true';
    el.src = LOGO_FALLBACK;
  }} />;
}

// ------------------------------------------------------------------------------------------------------
// Environment: layered London scene with pointer parallax
// ------------------------------------------------------------------------------------------------------
function Environment() {
  const theme = useGame((s) => s.theme);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const move = (e: PointerEvent) => {
      tx = (e.clientX / window.innerWidth - 0.5) * 2;
      ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const tilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      tx = Math.max(-1, Math.min(1, e.gamma / 25));
      ty = Math.max(-1, Math.min(1, (e.beta - 45) / 25));
    };
    const loop = () => {
      cx += (tx - cx) * 0.05;
      cy += (ty - cy) * 0.05;
      el.style.setProperty('--px', cx.toFixed(3));
      el.style.setProperty('--py', cy.toFixed(3));
      raf = requestAnimationFrame(loop);
    };
    if (!reduce) {
      window.addEventListener('pointermove', move, { passive: true });
      window.addEventListener('deviceorientation', tilt, { passive: true });
      raf = requestAnimationFrame(loop);
    }
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('deviceorientation', tilt);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <div ref={ref} className={`env theme-${theme}`} aria-hidden="true">
      <div className="layer table" style={{ ['--d' as string]: 0.5, backgroundImage: `url(${ART_URL.eStreet}), url(${ART_URL.table})` }} />
      <div className="layer beams" style={{ ['--d' as string]: 0.7 }} dangerouslySetInnerHTML={{ __html: BEAMS }} />
      <div className="vignette" />
    </div>
  );
}

// ------------------------------------------------------------------------------------------------------
// Jackpots
// ------------------------------------------------------------------------------------------------------
function Jackpot({ level, stake }: { level: JackpotLevel; stake: number }) {
  const j = JACKPOTS[level];
  const v = useTween(Math.round(j.mult * stake), 450);
  const flash = useGame((s) => s.jackpotFlash === level);
  return (
    <div className={`jp jp-${level.toLowerCase()} ${flash ? 'flash' : ''}`}>
      <div className="jp-head">
        <span className="jp-name">{j.label.toUpperCase()}</span>
        <span className="jp-prop">{j.property}</span>
      </div>
      <div className="jp-val">{gbp(v)}</div>
    </div>
  );
}

function JackpotBar() {
  const idx = useGame((s) => s.stakeIndex);
  const stake = STAKES[idx];
  return (
    <section className="jackpots" aria-label="Jackpots">
      {JACKPOT_LEVELS.map((l) => (
        <Jackpot key={l} level={l} stake={stake} />
      ))}
    </section>
  );
}

// ------------------------------------------------------------------------------------------------------
// Free-spins HUD with the property portfolio
// ------------------------------------------------------------------------------------------------------
function FsHud() {
  const fs = useGame((s) => s.fs);
  const total = useTween(fs?.total ?? 0, 500);
  if (!fs) return null;
  return (
    <section className="fshud" aria-label="Free spins">
      <div className="fs-stats">
        <div className="fs-stat"><span>FREE SPINS LEFT</span><b>{fs.spinsLeft}</b></div>
        <div className="fs-stat mult"><span>PROPERTY MULTIPLIER</span><b key={fs.multiplier}>{'×'}{fs.multiplier}</b></div>
        <div className="fs-stat"><span>FEATURE WIN</span><b>{gbp(total)}</b></div>
      </div>
      <div className="portfolio" aria-label="Property portfolio">
        {PLOTS.map((p, i) => {
          const colour = p.group === 'BROWN' ? GROUPS.BROWN.colour : p.group === 'GREEN' ? GROUPS.GREEN.colour : GROUPS.DBLUE.colour;
          const hotel = fs.hotels[i];
          const h = fs.houses[i];
          return (
            <div key={p.name} className={`plot ${hotel ? 'hotel' : ''}`} title={p.name}>
              <div className="plot-band" style={{ background: colour }} />
              <div className="plot-body">
                {hotel ? <span className="hotel-icon" /> : Array.from({ length: 4 }, (_, k) => <span key={k} className={`pip ${k < h ? 'on' : ''}`} />)}
              </div>
              <div className="plot-name">{p.name.replace(' Road', '').replace(' Street', ' St')}</div>
            </div>
          );
        })}
      </div>
      {fs.banner && <div className="fs-banner" key={fs.banner}>{fs.banner}</div>}
    </section>
  );
}


// ------------------------------------------------------------------------------------------------------
// OVERDRIVE: switch, stake strip, charge bar, Power Grid HUD
// ------------------------------------------------------------------------------------------------------
/** True only while the game is completely idle, the only time the mode may change. */
function useCanSwitchOd() {
  return useGame((s) => s.phase === 'idle' && !s.auto && !s.fs && !s.tourActive && !s.gridActive && !s.overlay && !s.modal);
}

function OdSwitch() {
  const on = useGame((s) => s.od);
  const can = useCanSwitchOd();
  const hint = on ? 'OVERDRIVE is on: each paid spin costs double. Switch off' : 'Switch on OVERDRIVE: adds an equal extra stake and a chance of Power Grid';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="OVERDRIVE"
      aria-describedby="od-switch-help"
      className={`od-switch ${on ? 'on' : 'off'} ${can ? '' : 'locked'}`}
      aria-disabled={!can}
      title={can ? hint : 'OVERDRIVE can only be changed between spins'}
      onClick={() => game.toggleOverdrive()}
    >
      <img className="od-sw-off" src={odUrl('toggle-off')} alt="" draggable={false} />
      <img className="od-sw-on" src={odUrl('toggle-on')} alt="" draggable={false} />
    </button>
  );
}

/** Base stake, OVERDRIVE stake and the total taken, shown before the spin. */
function OdStakeStrip() {
  const on = useGame((s) => s.od);
  const idx = useGame((s) => s.stakeIndex);
  const balance = useGame((s) => s.balance);
  if (!on) return null;
  const bd = stakeBreakdown(STAKES[idx], true);
  const short = balance < bd.total;
  return (
    <div className={`od-strip ${short ? 'short' : ''}`} aria-label="Stake breakdown" title={short ? 'Not enough credit for OVERDRIVE at this stake' : undefined}>
      <span><i>BASE</i><b>{gbp(bd.base, true)}</b></span>
      <em aria-hidden="true">+</em>
      <span className="od"><i>OVERDRIVE</i><b>{gbp(bd.overdrive, true)}</b></span>
      <em aria-hidden="true">=</em>
      <span className="tot"><i>TOTAL PER SPIN</i><b>{gbp(bd.total, true)}</b></span>
      {short && <small className="sr-only" role="status">Not enough credit for OVERDRIVE at this stake. Lower the stake or switch it off.</small>}
    </div>
  );
}

/** Five charge lamps that fill as reels stop with an overlay. Five of five starts Power Grid. */
function OdStatus() {
  const on = useGame((s) => s.od);
  const fs = useGame((s) => !!s.fs);
  const hud = useGame((s) => s.odHud);
  if (!on || fs) return null;
  const n = hud.charged.filter(Boolean).length;
  const pct = (OVERLAY_CHANCE[0] * 100).toFixed(0);
  return (
    <section className={`od-status ${hud.final && n === 5 ? 'full' : ''}`} aria-label="OVERDRIVE charge">
      <div className="od-lamps" role="img" aria-label={`${n} of 5 reels charged`}>
        {hud.charged.map((c, i) => (
          <img key={i} className={c ? 'lit' : ''} src={odUrl(c ? 'charge-indicator-on' : 'charge-indicator-off')} alt="" draggable={false} />
        ))}
      </div>
      <b className="od-count">{n}<small>/5</small></b>
      <span className="od-note">Five overlays on one spin trigger <strong>POWER GRID</strong><span className="od-chance"> (each reel {pct}%)</span></span>
      <OdStakeStrip />
    </section>
  );
}

function OdAnnouncer() {
  const t = useGame((s) => s.odAnnounce);
  return <div className="sr-only" role="status" aria-live="polite">{t}</div>;
}

/** Power Grid controls over the reactor scene. The reactors themselves are drawn by the scene. */
function GridHud() {
  const g = useGame((s) => s.grid);
  const active = useGame((s) => s.gridActive);
  const muted = audio.settings.muted;
  const [, bump] = useState(0);
  useEffect(() => {
    const l = () => bump((n) => n + 1);
    audio.listeners.add(l);
    return () => void audio.listeners.delete(l);
  }, []);
  const total = useTween(g?.total ?? 0, 500);
  if (!active || !g) return null;
  const ended = g.stage === 'result' || g.stage === 'collecting';
  const pulseTxt = ended ? 'COMPLETE' : `${g.pulseNo}`;
  return (
    <div className={`gridhud stage-${g.stage}`}>
      <div className="gh-top">
        <div className="gh-stat"><span>PULSES LEFT</span><b key={ended ? 'end' : g.pulsesLeft}>{ended ? 0 : g.pulsesLeft}</b></div>
        <div className="gh-stat"><span>PULSE</span><b>{pulseTxt}</b></div>
        <div className="gh-stat total"><span>FEATURE TOTAL</span><b>{gbp(total)}</b></div>
        <div className="gh-stat"><span>FULL GRID AWARD</span><b>{gbp(g.fullGridAward)}</b></div>
      </div>
      {g.preview && <div className="gh-preview">PREVIEW ONLY: no stake taken, nothing paid</div>}
      {g.banner && <div className="gh-banner" key={g.banner}>{g.banner}</div>}
      <ul className="sr-only" aria-label="Reactors">
        {g.reactors.map((r, i) => (
          <li key={i}>{`Reactor ${i + 1}: ${r.full ? 'full' : `${r.charge} of 5 charged`}, worth ${gbp(r.worth)}${r.multSteps ? `, multiplier ×${1 + r.multSteps}` : ''}`}</li>
        ))}
      </ul>
      <div className="gh-bottom">
        <button className="th-side" aria-label="Reset demo balance" title="Reset demo" onClick={() => void game.resetDemo()}>
          <Icon name="reset" size={22} /><span>RESET DEMO</span>
        </button>
        <button className={`charge-btn ${g.canCharge ? 'ready' : ''}`} disabled={!g.canCharge} onClick={() => game.pressCharge()} aria-label={g.canCharge ? `Charge grid, pulse ${g.pulseNo}` : 'Charge grid, not ready'}>
          <img src={odUrl(g.canCharge ? 'button-charge-grid' : 'button-charge-grid-disabled')} alt="" draggable={false} />
        </button>
        <button className="th-side right" aria-label={muted ? 'Unmute' : 'Mute'} title="Sound" onClick={() => audio.setMuted(!muted)}>
          <Icon name={muted ? 'soundOff' : 'sound'} size={22} />
        </button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------------
// Cabinet
// ------------------------------------------------------------------------------------------------------
function Cabinet({ hostRef }: { hostRef: React.RefObject<HTMLDivElement | null> }) {
  const theme = useGame((s) => s.theme);
  const fsActive = useGame((s) => !!s.fs);
  const forced = useGame((s) => s.forced);
  const od = useGame((s) => s.od && !s.fs);
  return (
    <main className={`cabinet theme-${theme} ${od ? 'od' : ''}`}>
      <header className="title">
        <div className="logo"><BrandLogo /></div>
        {od && <img className="od-logo" src={odUrl('logo-overdrive')} alt="" draggable={false} />}
      </header>
      {fsActive ? <FsHud /> : <JackpotBar />}
      <OdStatus />
      <section className="reel-area">
        <div className="frame">
          {od && <div className="od-edge" aria-hidden="true"><i className="c tl" /><i className="c tr" /><i className="c bl" /><i className="c br" /></div>}
          <div className="marquee" />
          <div className="reel-well">
            <div className="reel-bg">{Array.from({ length: 5 }, (_, i) => <i key={i} />)}</div>
            <div ref={hostRef} className="reels-host" />
            <div className="reel-shade" />
          </div>
          {forced && <div className="test-badge">TEST ROUND</div>}
        </div>
      </section>
    </main>
  );
}

// ------------------------------------------------------------------------------------------------------
// Control panel
// ------------------------------------------------------------------------------------------------------
function Money({ pence, className }: { pence: number; className?: string }) {
  const v = useTween(pence, 600);
  return <span className={className}>{gbp(v)}</span>;
}

function StakePicker() {
  const idx = useGame((s) => s.stakeIndex);
  const modal = useGame((s) => s.modal);
  const phase = useGame((s) => s.phase);
  const disabled = phase !== 'idle';
  return (
    <div className="stake">
      <button className="step" aria-label="Decrease stake" disabled={disabled || idx === 0} onClick={() => game.stakeStep(-1)}>
        <Icon name="minus" size={22} />
      </button>
      <button className="stake-val" aria-haspopup="listbox" aria-expanded={modal === 'stakes'} disabled={disabled} onClick={() => { audio.click(); store.set({ modal: modal === 'stakes' ? null : 'stakes' }); }}>
        <span className="lbl">STAKE</span>
        <b>{gbp(STAKES[idx], true)}</b>
      </button>
      <button className="step" aria-label="Increase stake" disabled={disabled || idx === STAKES.length - 1} onClick={() => game.stakeStep(1)}>
        <Icon name="plus" size={22} />
      </button>
      {modal === 'stakes' && (
        <div className="stake-menu" role="listbox" aria-label="Choose stake">
          {STAKES.map((s, i) => (
            <button key={s} role="option" aria-selected={i === idx} className={i === idx ? 'sel' : ''} onClick={() => { game.setStakeIndex(i); store.set({ modal: null }); }}>
              {gbp(s, true)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function SpinButton() {
  const phase = useGame((s) => s.phase);
  const balance = useGame((s) => s.balance);
  const idx = useGame((s) => s.stakeIndex);
  const auto = useGame((s) => s.auto);
  const autoCount = useGame((s) => s.autoCount);
  const cfgSpins = useGame((s) => s.autoCfg.spins);
  const od = useGame((x) => x.od);
  const broke = balance < stakeBreakdown(STAKES[idx], od).total && phase === 'idle';
  const label = auto ? 'AUTO' : phase === 'spinning' ? 'STOP' : phase === 'presenting' ? 'SKIP' : 'SPIN';
  const enabled = auto || phase === 'idle' || phase === 'spinning' || phase === 'presenting';
  const [holding, setHolding] = useState(false);
  const timer = useRef<number | null>(null);
  const fired = useRef(false);
  const clear = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };
  const down = () => {
    if (store.state.auto) return;
    fired.current = false;
    setHolding(true);
    timer.current = window.setTimeout(() => {
      fired.current = true;
      setHolding(false);
      void game.startAuto();
    }, 600);
  };
  return (
    <button
      className={`spin ${phase} ${broke ? 'broke' : ''} ${auto ? 'auto' : ''} ${holding ? 'holding' : ''}`}
      aria-label={auto ? 'Stop autoplay' : label === 'SPIN' ? 'Spin the reels. Hold to start autoplay' : label === 'STOP' ? 'Stop the reels' : 'Skip the win presentation'}
      disabled={!enabled}
      title={auto ? 'Stop autoplay' : 'Hold for autoplay'}
      onPointerDown={down}
      onPointerUp={clear}
      onPointerLeave={clear}
      onPointerCancel={clear}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        if (fired.current) {
          fired.current = false;
          return;
        }
        void game.onSpinPressed();
      }}
    >
      <span className="spin-ring" />
      <span className="spin-hold" />
      <span className="spin-core">
        <Icon name={auto ? 'stop' : phase === 'spinning' ? 'stop' : 'spin'} size={46} />
        {phase === 'idle' && !auto && !broke && <img className="empire-spin-art" src={ART_URL.eSpin} alt="" onError={(e) => { e.currentTarget.hidden = true; }} />}
        <em>{label}</em>
        {auto && <small className="auto-count">{cfgSpins > 0 ? `${autoCount}/${cfgSpins}` : autoCount}</small>}
      </span>
    </button>
  );
}

function Panel() {
  const s = useGame((x) => x);
  const muted = useGame((x) => x.fullscreen);
  void muted;
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    audio.listeners.add(l);
    return () => void audio.listeners.delete(l);
  }, []);
  useEffect(() => {
    const onFs = () => store.set({ fullscreen: !!document.fullscreenElement });
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);
  const m = s.message;
  const net = s.sessionNet;
  const idle = s.phase === 'idle';
  return (
    <footer className="panel">
      <div className={`msg k-${m.kind}`} role="status" aria-live="polite" key={m.text + (m.sub ?? '')}>
        <b>{m.text}</b>
        {m.sub && <span>{m.sub}</span>}
        {s.ctaReset && (
          <button className="cta" onClick={() => void game.resetDemo()}>Reset demo</button>
        )}
      </div>
      <div className="panel-row">
        <div className="tools">
          <button className="tool" aria-label="Paytable" title="Paytable" onClick={() => { audio.click(); store.set({ modal: 'paytable' }); }}><Icon name="info" /></button>
          <button className="tool" aria-label="Game rules" title="Game rules" onClick={() => { audio.click(); store.set({ modal: 'rules' }); }}><Icon name="book" /></button>
          <button className="tool" aria-label="Sound settings" title="Sound settings" onClick={() => { audio.click(); store.set({ modal: 'settings' }); }}><Icon name={audio.settings.muted ? 'soundOff' : 'sound'} /></button>
          <button className="tool" aria-label="Toggle full screen" title="Full screen" onClick={() => void game.toggleFullscreen()}><Icon name={s.fullscreen ? 'exitFs' : 'fullscreen'} /></button>
          <button className="tool" aria-label="Reset demo balance" title="Reset demo" onClick={() => void game.resetDemo()}><Icon name="reset" /></button>
        </div>
        <div className="readouts">
          <div className="ro balance"><span className="lbl">BALANCE</span><Money pence={s.balance} /></div>
          <StakePicker />
          <div className="ro win"><span className="lbl">LAST WIN</span><Money pence={s.lastWin} className={s.lastWin > 0 ? 'pos' : ''} /></div>
          <div className="ro session"><span className="lbl">SESSION NET</span><b className={net > 0 ? 'pos' : net < 0 ? 'neg' : ''}>{signedGbp(net)}</b></div>
        </div>
        <div className="actions">
          <div className="act-side">
            <OdSwitch />
            <button className={`turbo ${s.turbo ? 'on' : ''}`} aria-pressed={s.turbo} onClick={() => game.toggleTurbo()} title="Quick spin">
              <Icon name="bolt" size={22} /><span>QUICK</span>
            </button>
          </div>
          <SpinButton />
        </div>
      </div>
      <div className="legal">Unofficial, non-affiliated demonstration. Fictional credits only: no real money, no prizes, no cash value. Balance resets on refresh.{idle ? '' : ''}</div>
    </footer>
  );
}

// ------------------------------------------------------------------------------------------------------
// Grand Tour HUD (over the 3D board)
// ------------------------------------------------------------------------------------------------------
function TourHud() {
  const [, bump] = useState(0);
  useEffect(() => {
    const l = () => bump((n) => n + 1);
    audio.listeners.add(l);
    return () => void audio.listeners.delete(l);
  }, []);
  const t = useGame((s) => s.tour);
  const active = useGame((s) => s.tourActive);
  const total = useTween(t?.total ?? 0, 500);
  if (!active || !t) return null;
  const ownedCount = Object.keys(t.owned).length;
  return (
    <div className="tourhud">
      <div className="th-top">
        <div className="th-stat"><span>ROLLS LEFT</span><b>{t.rollsLeft}</b></div>
        <div className="th-stat mult"><span>MULTIPLIER</span><b key={t.mult}>{'×'}{t.mult}</b></div>
        <div className="th-stat"><span>TOUR WIN</span><b>{gbp(total)}</b></div>
        <div className="th-stat"><span>FREE PARKING POT</span><b>{gbp(t.pot)}</b></div>
        <div className="th-stat"><span>PROPERTIES</span><b>{ownedCount}</b></div>
      </div>
      {t.banner && (
        <div className="th-banner" key={t.banner + (t.sub ?? '')}>
          <b>{t.banner}</b>
          {t.sub && <span>{t.sub}</span>}
        </div>
      )}
      <div className="th-bottom">
        <button className="th-side" aria-label="Reset demo balance" title="Reset demo" onClick={() => void game.resetDemo()}>
          <Icon name="reset" size={22} /><span>RESET DEMO</span>
        </button>
        <button className="roll" disabled={!t.canRoll} onClick={() => game.pressRoll()}>
          <Icon name="dice" size={34} /> <span>ROLL</span>
        </button>
        <button className="th-side right" aria-label={audio.settings.muted ? 'Unmute' : 'Mute'} title="Sound" onClick={() => audio.setMuted(!audio.settings.muted)}>
          <Icon name={audio.settings.muted ? 'soundOff' : 'sound'} size={22} />
        </button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------------
// Loading and title
// ------------------------------------------------------------------------------------------------------
function Intro({ lobbyOpen }: { lobbyOpen: boolean }) {
  const enterRef = useRef<HTMLButtonElement>(null);
  const phase = useGame((s) => s.phase);
  const p = useGame((s) => s.loadProgress);
  const label = useGame((s) => s.loadLabel);
  const [gone, setGone] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const ready = phase !== 'loading';
  useEffect(() => {
    if (!gone && ready && !lobbyOpen) enterRef.current?.focus();
  }, [gone, ready, lobbyOpen]);
  if (gone) return null;
  const begin = async () => {
    setLeaving(true);
    await game.start();
    window.setTimeout(() => setGone(true), 1300);
  };
  return (
    <div className={`intro ${leaving ? 'leaving' : ''}`}>
      <div className="intro-inner">
        <div className="intro-logo"><BrandLogo /></div>
        <div className="intro-tag">An unofficial fictional-credit demonstration</div>
        {!ready ? (
          <div className="loader" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p * 100)}>
            <div className="bar"><i style={{ width: `${Math.round(p * 100)}%` }} /></div>
            <div className="lab">{label}…</div>
          </div>
        ) : (
          <button className="enter" ref={enterRef} onClick={() => void begin()}>
            <span>ENTER THE TABLE</span>
          </button>
        )}
        <p className="intro-legal">
          Strictly a private demonstration. Every balance, jackpot and prize is fictional and has no monetary value. There are no deposits,
          withdrawals or payments. Not affiliated with, endorsed by or connected to Hasbro or any official MONOPOLY product.
        </p>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------------
// Root
// ------------------------------------------------------------------------------------------------------
let spaceHold = 0;

/** Tells screen reader users when autoplay starts and stops (the spin button label changes, but that is not announced). */
function AutoAnnouncer() {
  const auto = useGame((x) => x.auto);
  const [text, setText] = useState('');
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setText(auto ? 'Autoplay on. Press the spin button to stop.' : 'Autoplay off.');
  }, [auto]);
  return (
    <div className="sr-only" role="status" aria-live="polite">
      {text}
    </div>
  );
}

export function App() {
  const hostRef = useRef<HTMLDivElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);
  const started = useRef(false);
  const modal = useGame((s) => s.modal);
  const devEnabled = useGame((s) => s.devEnabled);
  const theme = useGame((s) => s.theme);
  const od = useGame((s) => s.od && !s.fs);
  // The lobby is the first screen. The game loads behind it, so it is usually ready by the time Play is pressed.
  const [lobby, setLobby] = useState(true);
  const lobbyOpen = useRef(true);
  useEffect(() => {
    lobbyOpen.current = lobby;
  }, [lobby]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void game.load(hostRef.current!, fxRef.current!).catch((e) => {
      console.error(e);
      store.set({ loadLabel: 'Something went wrong while loading. Please refresh' });
    });
    return () => fx.destroy();
  }, []);

  useEffect(() => {
    const t = window.setInterval(() => game.checkReminder(), 5000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const s = store.state;
      // The lobby is the only thing on screen while it is open: no game shortcuts, including developer ones.
      if (lobbyOpen.current) return;
      // Escape closes a dialog even when focus is on one of its form controls.
      if (e.key === 'Escape' && s.modal) { store.set({ modal: null }); return; }
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      if (e.shiftKey && e.key.toLowerCase() === 'd' && s.devEnabled) { store.set({ modal: s.modal === 'dev' ? null : 'dev' }); return; }
      if (s.gridActive && !s.modal && !s.overlay) {
        if ((e.key === ' ' || e.key === 'Enter') && t?.tagName !== 'BUTTON') {
          e.preventDefault();
          if (!e.repeat) game.pressCharge();
        }
        return;
      }
      if (s.modal || s.overlay || s.tourActive || s.phase === 'loading' || s.phase === 'title') return;
      if (e.key.toLowerCase() === 'o' && !e.ctrlKey && !e.metaKey && !e.altKey) { game.toggleOverdrive(); return; }
      if (e.key === ' ' || e.key === 'Enter') {
        // A focused button (the OVERDRIVE switch, stake arrows, menu buttons) keeps its own Space and Enter.
        // Only the spin button, or nothing in particular, uses the global spin shortcut.
        if (t?.tagName === 'BUTTON' && !t.classList.contains('spin') && !t.closest('.spin')) return;
        if (t?.tagName === 'BUTTON' && e.key === 'Enter') return;
        e.preventDefault();
        if (e.repeat) return;
        const wasAuto = s.auto;
        void game.onSpinPressed();
        // Holding Space for a moment starts autoplay, like holding the button.
        if (e.key === ' ' && !wasAuto) {
          if (spaceHold) window.clearTimeout(spaceHold);
          spaceHold = window.setTimeout(() => {
            spaceHold = 0;
            if (document.hasFocus() && !document.hidden) void game.startAuto();
          }, 600);
        }
      } else if (e.key === 'ArrowUp') game.stakeStep(1);
      else if (e.key === 'ArrowDown') game.stakeStep(-1);
      else if (e.key === 'a' || e.key === 'A') { if (s.auto) game.stopAuto('Autoplay stopped'); else void game.startAuto(); }
      else if (e.key.toLowerCase() === 'm') audio.setMuted(!audio.settings.muted);
      else if (e.key.toLowerCase() === 'f') void game.toggleFullscreen();
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === ' ' && spaceHold) {
        window.clearTimeout(spaceHold);
        spaceHold = 0;
      }
    };
    // A keyup is not delivered if the player leaves the window mid-press, so cancel the pending hold.
    const cancelHold = () => {
      if (spaceHold) window.clearTimeout(spaceHold);
      spaceHold = 0;
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', cancelHold);
    document.addEventListener('visibilitychange', cancelHold);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', cancelHold);
      document.removeEventListener('visibilitychange', cancelHold);
    };
  }, []);

  // Unlock audio on the very first interaction anywhere (autoplay policy).
  useEffect(() => {
    const unlock = () => void audio.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  const memo = useMemo(() => <IconDefs />, []);
  return (
    <>
      <div className={`app theme-${theme} ${od ? 'od-on' : ''}`} inert={lobby}>
        {memo}
        <Environment />
        <Cabinet hostRef={hostRef} />
        <Panel />
        <AutoAnnouncer />
        <div id="board-layer" />
        <div id="grid-layer" aria-hidden="true" />
        <GridHud />
        <OdAnnouncer />
        <canvas ref={fxRef} className="fx" aria-hidden="true" />
        <TourHud />
        <Overlays />
        <Modals />
        {devEnabled && !modal && (
          <button className="dev-tab" onClick={() => store.set({ modal: 'dev' })} aria-label="Open developer tools"><Icon name="wrench" size={20} /></button>
        )}
        {devEnabled && modal === 'dev' && <DevPanel />}
        <Intro lobbyOpen={lobby} />
      </div>
      {lobby && <Lobby onEnter={() => setLobby(false)} />}
    </>
  );
}
