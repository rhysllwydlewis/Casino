import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ART_URL } from '../render/art';
import { audio } from '../audio/audio';
import { JACKPOTS, type JackpotLevel } from '../engine/config';
import type { ChanceCard, ChestPrize } from '../engine/cardFeatures';
import { game } from '../game/controller';
import { closeOverlay } from '../game/overlays';
import { gbp, useGame, type OverlayState } from '../game/store';
import { fx } from '../render/fx';
import { odUrl } from '../render/overdrive/art';
import { PG_CORE_BONUS, PG_FULL_GRID, PG_MAX_PULSES, PG_MAX_WIN, PG_PULSES, PG_REACTORS, PG_SEGMENTS } from '../engine/overdrive/config';
import { useCountUp, useDialogFocus } from './hooks';

type O<K extends NonNullable<OverlayState>['kind']> = Extract<NonNullable<OverlayState>, { kind: K }>;

function Shell({ className, children, onClick, label }: { className: string; children: ReactNode; onClick?: () => void; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialogFocus(ref);
  return (
    <div ref={ref} tabIndex={-1} className={`overlay ${className}`} role="dialog" aria-modal="true" aria-label={label} onClick={onClick}>
      <div className="ov-glow" />
      <div className="ov-body" onClick={(e) => e.stopPropagation()}>{children}</div>
      <button className="ov-reset" onClick={(e) => { e.stopPropagation(); void game.resetDemo(); }}>RESET DEMO</button>
    </div>
  );
}

function Plaque({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <div className="plaque">
      <div className="corner tl" /><div className="corner tr" /><div className="corner bl" /><div className="corner br" />
      {eyebrow && <div className="eyebrow">{eyebrow}</div>}
      <h2>{title}</h2>
      {children}
    </div>
  );
}

function Continue({ label = 'CONTINUE', onClick, autoFocus = true }: { label?: string; onClick: () => void; autoFocus?: boolean }) {
  return (
    <button className="gold-btn" autoFocus={autoFocus} onClick={() => { audio.click(); onClick(); }}>
      {label}
    </button>
  );
}

/** Auto-closes after `ms` unless the player acts first. */
function useAuto(ms: number, fn: () => void) {
  const ref = useRef(fn);
  useEffect(() => {
    ref.current = fn;
  });
  useEffect(() => {
    const t = window.setTimeout(() => ref.current(), ms);
    return () => window.clearTimeout(t);
  }, [ms]);
}

// ---------------------------------------------------------------------------------------------------
function FsIntro({ o }: { o: O<'fsIntro'> }) {
  useAuto(9000, closeOverlay);
  return (
    <Shell className="ov-fs" label="Free spins awarded" onClick={closeOverlay}>
      <Plaque eyebrow={o.source === 'chance' ? 'CHANCE CARD' : `${o.trigger} SCATTERS`} title="FREE SPINS">
        <div className="big-num">{o.spins}</div>
        <p>Spins at your current stake. Four house symbols build a hotel on your property portfolio, and every hotel adds one to the multiplier. Three or more scatters add spins.</p>
        <Continue label="BEGIN" onClick={closeOverlay} />
      </Plaque>
    </Shell>
  );
}

function FsSummary({ o }: { o: O<'fsSummary'> }) {
  const c = useCountUp(o.total, 2600);
  return (
    <Shell className="ov-fs" label="Free spins complete">
      <Plaque eyebrow="FREE SPINS COMPLETE" title={gbp(c.value)}>
        <ul className="facts">
          <li><span>Spins played</span><b>{o.spins}</b></li>
          <li><span>Hotels built</span><b>{o.hotels}</b></li>
          <li><span>Final multiplier</span><b>{'×'}{o.multiplier}</b></li>
          <li><span>Retriggers</span><b>{o.retriggers}</b></li>
          <li><span>Multiple of stake</span><b>{(o.total / o.stake).toFixed(1)}{'×'}</b></li>
        </ul>
        <Continue label={c.done ? 'COLLECT' : 'SKIP'} onClick={() => (c.done ? closeOverlay() : c.skip())} />
      </Plaque>
    </Shell>
  );
}

function TourIntro({ o }: { o: O<'tourIntro'> }) {
  useAuto(9000, closeOverlay);
  return (
    <Shell className="ov-tour" label="The Grand Tour" onClick={closeOverlay}>
      <Plaque eyebrow={o.source === 'chance' ? 'CHANCE CARD' : 'THREE OR MORE JACKPOT SYMBOLS'} title="THE GRAND TOUR">
        <img className="empire-tour-art" src={ART_URL.eBoard} alt="" onError={(e) => { e.currentTarget.hidden = true; }} />
        <div className="big-num">{o.rolls}<small>rolls</small></div>
        <p>Roll the dice around the board. Acquire properties, build houses and hotels, collect rail fares and salary, draw cards, and land on the jackpot squares.</p>
        <Continue label="TO THE BOARD" onClick={closeOverlay} />
      </Plaque>
    </Shell>
  );
}

function TourSummary({ o }: { o: O<'tourSummary'> }) {
  const c = useCountUp(o.total, 2600);
  return (
    <Shell className="ov-tour" label="Grand Tour complete">
      <Plaque eyebrow="GRAND TOUR COMPLETE" title={gbp(c.value)}>
        <ul className="facts">
          <li><span>Rolls taken</span><b>{o.rolls}</b></li>
          <li><span>Final multiplier</span><b>{'×'}{o.multiplier}</b></li>
          <li><span>Jackpots won</span><b>{o.jackpots.length ? o.jackpots.join(', ') : 'None'}</b></li>
          <li><span>Multiple of stake</span><b>{(o.total / o.stake).toFixed(1)}{'×'}</b></li>
        </ul>
        <Continue label={c.done ? 'COLLECT' : 'SKIP'} onClick={() => (c.done ? closeOverlay() : c.skip())} />
      </Plaque>
    </Shell>
  );
}

// ---------------------------------------------------------------------------------------------------
// Community Chest: prizes are fixed before the player chooses, so every chest leads to the same outcome.
// ---------------------------------------------------------------------------------------------------
function prizeLabel(p: ChestPrize, stake: number) {
  return p.kind === 'cash' ? gbp(Math.round(p.mult * stake), true) : 'DOUBLE';
}

function Chest({ o }: { o: O<'chest'> }) {
  const { result, stake } = o;
  const [opened, setOpened] = useState<(number | null)[]>(() => Array(result.prizes.length).fill(null));
  const [count, setCount] = useState(0);
  const finished = count >= result.picks;
  const running = count > 0 ? result.running[count - 1] : 0;
  const open = (i: number) => {
    if (opened[i] !== null || finished) return;
    const n = count;
    const next = opened.slice();
    next[i] = n;
    setOpened(next);
    setCount(n + 1);
    const p = result.prizes[n];
    audio.chestOpen();
    if (p.kind === 'double') audio.levelUp(); else audio.coins(p.mult >= 8 ? 8 : 3, 0.5);
    const r = document.getElementById(`chest-${i}`)?.getBoundingClientRect();
    if (r) fx.sparkles(r.left + r.width / 2, r.top + r.height / 2, 22, 260);
  };
  const revealRest = finished;
  // Remaining chests show what was behind them, dimmed: it is the order of the draw, not a hidden second chance.
  const restPrizes = useMemo(() => result.prizes.slice(result.picks), [result]);
  let restIdx = 0;
  return (
    <Shell className="ov-chest" label="Community Chest">
      <Plaque eyebrow="COMMUNITY CHEST" title={finished ? 'ALL OPENED' : `OPEN ${result.picks - count} MORE`}>
        <div className="chest-grid" role="group" aria-label="Chests">
          {opened.map((n, i) => {
            const isOpen = n !== null;
            const prize = isOpen ? result.prizes[n] : revealRest ? restPrizes[restIdx++] : null;
            return (
              <button
                key={i}
                id={`chest-${i}`}
                className={`chest ${isOpen ? 'open' : ''} ${!isOpen && revealRest ? 'dim' : ''} ${prize?.kind === 'double' ? 'dbl' : ''}`}
                aria-label={isOpen ? `Chest ${i + 1}: ${prizeLabel(prize!, stake)}` : `Chest ${i + 1}, closed`}
                disabled={isOpen || finished}
                onClick={() => open(i)}
              >
                <span className="lid" />
                <span className="box"><img src={ART_URL.eChest} alt="" onError={(e) => { e.currentTarget.hidden = true; }} /></span>
                <span className="prize">{prize ? prizeLabel(prize, stake) : ''}</span>
              </button>
            );
          })}
        </div>
        <div className="chest-total">Chest total <b>{gbp(running)}</b></div>
        {finished && <Continue label="COLLECT" onClick={closeOverlay} />}
        {!finished && <p className="hint">Choose a chest. Every chest was filled before you chose, so you cannot pick a better or worse one.</p>}
      </Plaque>
    </Shell>
  );
}

function cardText(c: ChanceCard, stake: number): { head: string; text: string } {
  if (c.kind === 'cash') return { head: gbp(Math.round(c.mult * stake), true), text: c.text };
  if (c.kind === 'tour') return { head: 'GRAND TOUR', text: c.text };
  return { head: `${c.spins} FREE SPINS`, text: c.text };
}

function Chance({ o }: { o: O<'chance'> }) {
  const { result, stake } = o;
  const [flipped, setFlipped] = useState<(number | null)[]>(() => Array(result.cards.length).fill(null));
  const [count, setCount] = useState(0);
  const finished = count >= result.picks;
  const flip = (i: number) => {
    if (flipped[i] !== null || finished) return;
    const n = count;
    const next = flipped.slice();
    next[i] = n;
    setFlipped(next);
    setCount(n + 1);
    audio.card();
    if (result.cards[n].kind !== 'cash') audio.levelUp(); else audio.coins(4, 0.5);
  };
  const turned = result.cards.slice(0, count);
  const shownTotal = turned.reduce((a, c) => a + (c.kind === 'cash' ? Math.round(c.mult * stake) : 0), 0);
  const shownFollow = turned.filter((c) => c.kind !== 'cash');
  let restIdx = result.picks;
  return (
    <Shell className="ov-chance" label="Chance cards">
      <Plaque eyebrow="CHANCE" title={finished ? 'YOUR CARDS' : `TURN ${result.picks - count} CARD${result.picks - count === 1 ? '' : 'S'}`}>
        <div className="card-grid" role="group" aria-label="Chance cards">
          {flipped.map((n, i) => {
            const shown = n !== null;
            const c = shown ? result.cards[n] : finished ? result.cards[restIdx++] : null;
            const t = c ? cardText(c, stake) : null;
            return (
              <button key={i} className={`chance-card ${shown ? 'flip' : ''} ${!shown && finished ? 'dim flip' : ''}`} disabled={shown || finished} aria-label={shown ? `Card ${i + 1}: ${t!.head}` : `Card ${i + 1}, face down`} onClick={() => flip(i)}>
                <span className="face back"><i>?</i><img src={ART_URL.eChance} alt="" onError={(e) => { e.currentTarget.hidden = true; }} /></span>
                <span className="face front"><b>{t?.head}</b><em>{t?.text}</em></span>
              </button>
            );
          })}
        </div>
        <div className="chest-total">Cards total <b>{gbp(shownTotal)}</b>{shownFollow.length > 0 && <span className="follow"> + {shownFollow.map((f) => (f.kind === 'tour' ? 'Grand Tour' : 'Free spins')).join(' + ')}</span>}</div>
        {finished && <Continue label="CONTINUE" onClick={closeOverlay} />}
      </Plaque>
    </Shell>
  );
}

// ---------------------------------------------------------------------------------------------------
function BigWin({ o }: { o: O<'bigwin'> }) {
  const dur = o.tier === 'epic' ? 5200 : o.tier === 'mega' ? 4200 : 3200;
  const c = useCountUp(o.amount, dur);
  const turbo = useGame((s) => s.turbo);
  useAuto(turbo ? 2400 : dur + 1800, closeOverlay);
  useEffect(() => {
    if (o.tier !== 'big') fx.confetti(80);
  }, [o.tier]);
  const title = o.tier === 'epic' ? 'EPIC WIN' : o.tier === 'mega' ? 'MEGA WIN' : 'BIG WIN';
  return (
    <Shell className={`ov-win ${o.tier}`} label={title} onClick={() => (c.done ? closeOverlay() : c.skip())}>
      <div className="win-card">
        <div className="rays" />
        <div className="win-title">{title}</div>
        <div className="win-amount">{gbp(c.value)}</div>
        <div className="win-mult">{(o.amount / o.stake).toFixed(1)}{'×'} stake</div>
        <div className="win-hint">{c.done ? 'Tap to continue' : 'Tap to skip'}</div>
      </div>
    </Shell>
  );
}

const JP_COPY: Record<JackpotLevel, string> = {
  MINI: 'The Old Kent Road jackpot',
  MINOR: 'The Regent Street jackpot',
  MAJOR: 'The Park Lane jackpot',
  GRAND: 'The Mayfair jackpot',
};

function JackpotWin({ o }: { o: O<'jackpot'> }) {
  const c = useCountUp(o.amount, o.level === 'GRAND' ? 5200 : 3200);
  useEffect(() => {
    fx.coinShower(o.level === 'GRAND' ? 320 : o.level === 'MAJOR' ? 220 : 120);
    if (o.level !== 'MINI') fx.confetti(o.level === 'GRAND' ? 220 : 120);
  }, [o.level]);
  const j = JACKPOTS[o.level];
  return (
    <Shell className={`ov-jp jpw-${o.level.toLowerCase()}`} label={`${j.label} jackpot`}>
      <div className="jp-card">
        <div className="rays" />
        <div className="jp-eyebrow">{JP_COPY[o.level]}</div>
        <div className="jp-title">{j.label.toUpperCase()} JACKPOT</div>
        <div className="win-amount">{gbp(c.value)}</div>
        <div className="win-mult">{j.mult}{'×'} stake</div>
        <Continue label={c.done ? 'COLLECT' : 'SKIP'} onClick={() => (c.done ? closeOverlay() : c.skip())} />
      </div>
    </Shell>
  );
}

function MaxWin({ o }: { o: O<'maxwin'> }) {
  return (
    <Shell className="ov-win epic" label="Maximum win">
      <div className="win-card">
        <div className="rays" />
        <div className="win-title">MAXIMUM WIN</div>
        <div className="win-amount">{gbp(o.amount)}</div>
        <div className="win-mult">The round reached the 10,000{'×'} stake cap</div>
        <Continue label="COLLECT" onClick={closeOverlay} />
      </div>
    </Shell>
  );
}


// ---------------------------------------------------------------------------------------------------
// OVERDRIVE: POWER GRID. Every figure comes from the live stake or the decided result.
// ---------------------------------------------------------------------------------------------------
function GridIntro({ o }: { o: O<'gridIntro'> }) {
  useAuto(9000, closeOverlay);
  return (
    <Shell className="ov-grid" label="Overdrive Power Grid" onClick={closeOverlay}>
      <div className="grid-card">
        <img className="grid-title" src={odUrl('grid-title')} alt="OVERDRIVE: POWER GRID" draggable={false} />
        <p>
          All five reels carried an overlay. {PG_REACTORS} reactors, {PG_PULSES} pulses. Press CHARGE GRID to send a pulse. A pulse can add charge, a cash prize or a multiplier to each reactor that is not yet full.
          Any charge gained gives you your {PG_PULSES} pulses back, up to a limit of {PG_MAX_PULSES} pulses in all.
        </p>
        <ul className="facts">
          <li><span>Prizes are measured in your OVERDRIVE stake</span><b>{gbp(o.stake)}</b></li>
          <li><span>Full reactor core bonus</span><b>{gbp(o.stake * PG_CORE_BONUS)}</b></li>
          <li><span>Charge segments to fill each reactor (multipliers count only when full)</span><b>{PG_SEGMENTS}</b></li>
          <li><span>All five reactors full</span><b>{gbp(o.stake * PG_FULL_GRID)}</b></li>
          <li><span>Feature maximum</span><b>{gbp(o.stake * PG_MAX_WIN)}</b></li>
        </ul>
        <Continue label="BEGIN" onClick={closeOverlay} />
      </div>
    </Shell>
  );
}

function GridSummary({ o }: { o: O<'gridSummary'> }) {
  const r = o.result;
  const c = useCountUp(r.total, 2400);
  const beat = r.total > o.totalStake;
  const verdict =
    r.total === 0
      ? 'Nothing was charged this time.'
      : beat
        ? `That is ${gbp(r.total - o.totalStake)} more than the whole spin cost.`
        : `That is ${gbp(o.totalStake - r.total)} less than the whole spin cost (${gbp(o.totalStake)}). It is money back, not a net win.`;
  return (
    <Shell className="ov-grid" label="Power Grid complete">
      <div className="grid-card summary">
        <img className="grid-head" src={odUrl('summary-header')} alt="" draggable={false} />
        <div className="eyebrow">FEATURE RESULT{o.preview ? ' (PREVIEW)' : ''}</div>
        <div className="grid-total" aria-label={`Power Grid returned ${gbp(r.total)}`}>{gbp(c.value)}</div>
        <p className="grid-verdict">{verdict}</p>
        <table className="grid-table">
          <caption className="sr-only">Prize for each reactor</caption>
          <thead>
            <tr><th scope="col">Reactor</th><th scope="col">Charge</th><th scope="col">Cash</th><th scope="col">Multiplier</th><th scope="col">Core</th><th scope="col">Prize</th></tr>
          </thead>
          <tbody>
            {r.reactors.map((x) => (
              <tr key={x.index} className={x.full ? 'full' : ''}>
                <th scope="row">{x.index + 1}</th>
                <td>{x.full ? 'FULL' : `${x.charge}/${PG_SEGMENTS}`}</td>
                <td>{gbp(x.cashUnits * r.stake)}</td>
                <td>{x.full ? `×${x.applied}` : x.multSteps ? `×${1 + x.multSteps} (not full)` : '×1'}</td>
                <td>{x.full ? gbp(x.coreBonusUnits * r.stake) : '-'}</td>
                <td><b>{gbp(x.paid)}</b></td>
              </tr>
            ))}
            {r.fullGrid && (
              <tr className="full award"><th scope="row" colSpan={5}>Full grid award</th><td><b>{gbp(r.fullGridPaid)}</b></td></tr>
            )}
          </tbody>
        </table>
        <ul className="facts">
          <li><span>Pulses used</span><b>{r.pulses.length}</b></li>
          <li><span>Total stake for this spin</span><b>{gbp(o.totalStake)}</b></li>
          <li><span>Power Grid return (gross)</span><b>{gbp(r.total)}</b></li>
        </ul>
        {r.capped && <p className="hint">The feature reached its maximum of {gbp(r.stake * PG_MAX_WIN)}.</p>}
        {o.preview && <p className="hint">Preview only: no stake was taken and nothing was paid.</p>}
        <Continue label={c.done ? 'COLLECT' : 'SKIP'} onClick={() => (c.done ? closeOverlay() : c.skip())} />
      </div>
    </Shell>
  );
}

export function Overlays() {
  const o = useGame((s) => s.overlay);
  if (!o) return null;
  switch (o.kind) {
    case 'gridIntro': return <GridIntro o={o} />;
    case 'gridSummary': return <GridSummary o={o} />;
    case 'fsIntro': return <FsIntro o={o} />;
    case 'fsSummary': return <FsSummary o={o} />;
    case 'tourIntro': return <TourIntro o={o} />;
    case 'tourSummary': return <TourSummary o={o} />;
    case 'chest': return <Chest o={o} />;
    case 'chance': return <Chance o={o} />;
    case 'bigwin': return <BigWin o={o} />;
    case 'jackpot': return <JackpotWin o={o} />;
    case 'maxwin': return <MaxWin o={o} />;
  }
}
