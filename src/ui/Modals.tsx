import { useEffect, useRef, useState, type ReactNode } from 'react';
import { audio } from '../audio/audio';
import {
  CHANCE_PICKS, CHEST_COUNT, CHEST_PICKS, FREE_SPINS_AWARD, FREE_SPINS_RETRIGGER, JACKPOT_LEVELS, JACKPOTS, LINE_COUNT, MAX_FREE_SPINS,
  MAX_TOUR_MULTIPLIER, MAX_WIN_MULT, PAYLINES, PAYTABLE, SCATTER_PAY, SYMBOL_INFO, TOUR_ROLLS, STAKES, type SymbolId,
} from '../engine/config';
import { GROUP_AWARD, PLOTS } from '../engine/freeSpins';
import { formatDuration, REMINDER_CHOICES } from '../game/prefs';
import { AUTO_LOSS_CHOICES, AUTO_SPIN_CHOICES, AUTO_WIN_CHOICES } from '../game/autoplay';
import { game } from '../game/controller';
import { gbp, signedGbp, store, useGame } from '../game/store';
import { overdriveStake } from '../engine/overdrive/stake';
import { symbolUrl } from '../render/textures';
import { OVERLAY_CHANCE, PG_CORE_BONUS, PG_FULL_GRID, PG_MAX_PULSES, PG_MAX_WIN, PG_PULSES, PG_REACTORS, PG_SEGMENTS, SURGE_PERMILLE, OD_STAKE_PERCENT, PG_CASH, PG_MULT, PG_OUTCOMES, PG_WEIGHT_TOTAL } from '../engine/overdrive/config';
import { useDialogFocus } from './hooks';
import { Icon } from './icons';

const PAY_ORDER: SymbolId[] = ['TYCOON', 'HOTEL', 'VAULT', 'KEY', 'HAT', 'DEED_MF', 'DEED_PL', 'CAR', 'TRAIN', 'HOUSES', 'ACE', 'KING', 'QUEEN', 'JACK', 'TEN'];
const SPECIALS: { id: SymbolId; text: string }[] = [
  { id: 'WILD', text: 'Substitutes for every paying symbol on reels 2, 3 and 4. It never replaces a special symbol.' },
  { id: 'SCATTER', text: `Pays anywhere on the grid: 3, 4 or 5 scatters pay ${SCATTER_PAY[3]}×, ${SCATTER_PAY[4]}× and ${SCATTER_PAY[5]}× your total stake, and award ${FREE_SPINS_AWARD[3]}, ${FREE_SPINS_AWARD[4]} or ${FREE_SPINS_AWARD[5]} free spins.` },
  { id: 'JACKPOT', text: `3, 4 or 5 anywhere start the Grand Tour on the property board with ${TOUR_ROLLS[3]}, ${TOUR_ROLLS[4]} or ${TOUR_ROLLS[5]} dice rolls.` },
  { id: 'CHEST', text: `3, 4 or 5 anywhere open the Community Chest: you open ${CHEST_PICKS[3]}, ${CHEST_PICKS[4]} or ${CHEST_PICKS[5]} of ${CHEST_COUNT} chests.` },
  { id: 'CHANCE', text: `3, 4 or 5 anywhere deal Chance cards: you turn over ${CHANCE_PICKS[3]}, ${CHANCE_PICKS[4]} or ${CHANCE_PICKS[5]}. Cards can carry cash, a Grand Tour or free spins.` },
];

function Frame({ title, children, wide }: { title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialogFocus(ref); // must run first so it records the opener before the dialog takes focus
  useEffect(() => { ref.current?.focus(); }, []);
  const close = () => { audio.click(); store.set({ modal: null }); };
  return (
    <div className="modal-back" onClick={close}>
      <div ref={ref} tabIndex={-1} className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <header>
          <h2>{title}</h2>
          <button className="tool" aria-label="Close" onClick={close}><Icon name="close" /></button>
        </header>
        <div className="modal-scroll" tabIndex={0}>{children}</div>
      </div>
    </div>
  );
}

function LinesDiagram({ line, index }: { line: readonly number[]; index: number }) {
  return (
    <figure className="linefig" aria-label={`Payline ${index + 1}`}>
      <svg viewBox="0 0 50 30" width="50" height="30">
        {Array.from({ length: 5 }, (_, c) => Array.from({ length: 3 }, (_, r) => (
          <rect key={`${c}${r}`} x={c * 10 + 1} y={r * 10 + 1} width="8" height="8" rx="1.5" fill={line[c] === r ? '#e8b83a' : '#2b3a33'} />
        )))}
        <polyline points={line.map((r, c) => `${c * 10 + 5},${r * 10 + 5}`).join(' ')} fill="none" stroke="#fff3b0" strokeWidth="1.2" />
      </svg>
      <figcaption>{index + 1}</figcaption>
    </figure>
  );
}


/** Every figure comes from the same constants the engine uses, shown for the current stake. */
function OverdrivePaytable({ stake }: { stake: number }) {
  const od = overdriveStake(stake);
  const pct = (w: number, t: number) => `${((w / t) * 100).toFixed(1)}%`;
  const cashTotal = PG_CASH.reduce((n, c) => n + c.weight, 0);
  const multTotal = PG_MULT.reduce((n, c) => n + c.weight, 0);
  const label = (id: string) => ({ none: 'Nothing', one: 'One segment', two: 'Two segments', cash: 'Cash prize and one segment', mult: 'Multiplier and one segment' }[id] ?? id);
  return (
    <div className="prose">
      <p className="note">With OVERDRIVE on and a base stake of <b>{gbp(stake, true)}</b>, each paid spin costs <b>{gbp(stake + od, true)}</b>: {gbp(stake, true)} base plus {gbp(od, true)} OVERDRIVE. Base wins are unchanged. Everything below is paid from the OVERDRIVE stake of {gbp(od, true)}.</p>
      <h3>Reel overlays</h3>
      <ul className="facts">
        <li><span>Chance per reel (independent)</span><b>{(OVERLAY_CHANCE[0] * 100).toFixed(0)}%</b></li>
        <li><span>0, 1 or 2 overlays</span><b>No OVERDRIVE prize</b></li>
        <li><span>3 overlays: surge</span><b>{gbp(Math.round((od * SURGE_PERMILLE[3]) / 1000))}</b></li>
        <li><span>4 overlays: surge</span><b>{gbp(Math.round((od * SURGE_PERMILLE[4]) / 1000))}</b></li>
        <li><span>5 overlays</span><b>POWER GRID</b></li>
      </ul>
      <h3>Power Grid: what a pulse can give one open reactor</h3>
      <ul className="facts">
        {PG_OUTCOMES.map((o) => (<li key={o.id}><span>{label(o.id)}</span><b>{pct(o.weight, PG_WEIGHT_TOTAL)}</b></li>))}
      </ul>
      <h3>Cash prizes</h3>
      <ul className="facts">
        {PG_CASH.map((c) => (<li key={c.value}><span>{gbp(c.value * od)} ({c.value}× OVERDRIVE stake)</span><b>{pct(c.weight, cashTotal)}</b></li>))}
      </ul>
      <h3>Multipliers (count only on a full reactor)</h3>
      <ul className="facts">
        {PG_MULT.map((m) => (<li key={m.value}><span>Adds {m.value} to the reactor&apos;s multiplier</span><b>{pct(m.weight, multTotal)}</b></li>))}
      </ul>
      <ul className="facts">
        <li><span>Full reactor core bonus</span><b>{gbp(PG_CORE_BONUS * od)}</b></li>
        <li><span>All five reactors full</span><b>{gbp(PG_FULL_GRID * od)}</b></li>
        <li><span>Feature maximum</span><b>{gbp(PG_MAX_WIN * od)}</b></li>
      </ul>
    </div>
  );
}

function Paytable() {
  const stakeIdx = useGame((s) => s.stakeIndex);
  const stake = STAKES[stakeIdx];
  const lineBet = stake / LINE_COUNT;
  const [tab, setTab] = useState<'symbols' | 'features' | 'overdrive' | 'jackpots' | 'lines'>('symbols');
  const tabs = [['symbols', 'Symbols'], ['features', 'Features'], ['overdrive', 'OVERDRIVE'], ['jackpots', 'Jackpots'], ['lines', 'Paylines']] as const;
  return (
    <Frame title="Paytable" wide>
      <div className="tabs" role="tablist">
        {tabs.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => { audio.click(); setTab(id); }}>{label}</button>
        ))}
      </div>
      {tab === 'symbols' && (
        <>
          <p className="note">Wins pay on {LINE_COUNT} fixed paylines, left to right, from reel 1. Amounts below are for a stake of <b>{gbp(stake, true)}</b> (line bet {gbp(Math.round(lineBet))}). Only the highest win on each line is paid. Line wins are added together.</p>
          <div className="pay-grid">
            {PAY_ORDER.map((id) => {
              const p = PAYTABLE[id]!;
              return (
                <div className="pay-card" key={id}>
                  <img src={symbolUrl(id)} alt="" width="84" height="84" />
                  <div>
                    <h3>{SYMBOL_INFO[id].name}</h3>
                    <ul>
                      {[5, 4, 3].map((n, k) => (<li key={n}><span>{n} of a kind</span><b>{gbp(Math.round(p[2 - k] * lineBet))}</b></li>))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
          <h3 className="sec">Special symbols</h3>
          <div className="special-list">
            {SPECIALS.map((s) => (
              <div className="special" key={s.id}>
                <img src={symbolUrl(s.id)} alt="" width="76" height="76" />
                <div><h3>{SYMBOL_INFO[s.id].name}</h3><p>{s.text}</p></div>
              </div>
            ))}
          </div>
        </>
      )}
      {tab === 'features' && (
        <div className="prose">
          <h3>Free spins</h3>
          <p>{FREE_SPINS_AWARD[3]}, {FREE_SPINS_AWARD[4]} or {FREE_SPINS_AWARD[5]} free spins at the stake that triggered them. Three or more scatters during free spins add {FREE_SPINS_RETRIGGER[3]}, {FREE_SPINS_RETRIGGER[4]} or {FREE_SPINS_RETRIGGER[5]} spins, up to {MAX_FREE_SPINS} in total. Your property portfolio holds seven plots. Each House symbol on the grid adds a house to the next plot; four houses make a hotel, and every hotel adds one to the win multiplier. Completing a colour group pays a bonus.</p>
          <ul className="facts">
            {(['BROWN', 'GREEN', 'DBLUE'] as const).map((g) => (
              <li key={g}><span>{g === 'BROWN' ? 'Brown group' : g === 'GREEN' ? 'Green group' : 'Dark blue group'}: {PLOTS.filter((p) => p.group === g).map((p) => p.name).join(', ')}</span><b>{GROUP_AWARD[g]}× stake</b></li>
            ))}
          </ul>
          <h3>The Grand Tour</h3>
          <p>A 3D tour of the property board. Roll the dice and move round the 40 squares. Land on a property to acquire it and collect its reward; owning a whole colour group pays a set bonus; landing on an owned property builds a house, then a hotel. Railways pay more for each one owned, utilities pay by the dice, Free Parking collects a pot, and passing or landing on GO pays salary. Chance and Community Chest squares draw a card. The tour multiplier is capped at {MAX_TOUR_MULTIPLIER}×.</p>
          <p>Jackpot squares: Old Kent Road (Mini), Regent Street (Minor), Park Lane (Major) and Mayfair (Grand). Landing on one gives a fixed chance of the jackpot; see the Jackpots tab.</p>
          <h3>Community Chest</h3>
          <p>Twelve chests are filled before you choose. Open {CHEST_PICKS[3]}, {CHEST_PICKS[4]} or {CHEST_PICKS[5]} of them. Cash prizes are added; a DOUBLE doubles everything you have collected so far. Which chest you choose does not change your prizes.</p>
          <h3>Chance</h3>
          <p>Six cards, face down. Turn over {CHANCE_PICKS[3]}, {CHANCE_PICKS[4]} or {CHANCE_PICKS[5]}. Cards award cash, a five-roll Grand Tour or six free spins.</p>
          <h3>Maximum win</h3>
          <p>The total return from one paid spin, including every feature it starts, is capped at {MAX_WIN_MULT.toLocaleString('en-GB')}× the stake.</p>
        </div>
      )}
      {tab === 'overdrive' && <OverdrivePaytable stake={stake} />}
      {tab === 'jackpots' && (
        <div className="jp-table">
          <p className="note">Jackpots are won during the Grand Tour. Each time the token lands on a jackpot square there is a fixed chance of winning that jackpot. The values are multiples of your stake, shown here for {gbp(stake, true)}. Nothing is adjusted according to how you have played.</p>
          {JACKPOT_LEVELS.map((l) => {
            const j = JACKPOTS[l];
            return (
              <div key={l} className={`jp-row jp-${l.toLowerCase()}`}>
                <div className="jp-row-name"><b>{j.label.toUpperCase()}</b><span>{j.property}</span></div>
                <div className="jp-row-val">{gbp(j.mult * stake, true)}<small>{j.mult}× stake</small></div>
                <div className="jp-row-ch">Chance on landing<b>{(j.drawChance * 100).toFixed(j.drawChance < 0.1 ? 1 : 0)}%</b></div>
              </div>
            );
          })}
        </div>
      )}
      {tab === 'lines' && (
        <>
          <p className="note">{LINE_COUNT} fixed paylines. All lines are always active.</p>
          <div className="lines-grid">{PAYLINES.map((l, i) => <LinesDiagram key={i} line={l} index={i} />)}</div>
        </>
      )}
    </Frame>
  );
}

function Rules() {
  return (
    <Frame title="Game rules">
      <div className="prose">
        <p className="disclaimer">This is an unofficial, non-affiliated demonstration that uses fictional credit only. There are no deposits, withdrawals or payments, and nothing here has any cash value. Your balance starts at £10,000 every time the page loads.</p>
        <h3>How to play</h3>
        <ul>
          <li>Choose a stake from {gbp(STAKES[0], true)} to {gbp(STAKES[STAKES.length - 1], true)} per spin. The stake covers all {LINE_COUNT} paylines.</li>
          <li>Press Spin. Press again while the reels are turning to stop them quickly.</li>
          <li>Wins pay left to right on adjacent reels, starting from reel 1. The highest win per line is paid; wins on different lines are added.</li>
          <li>Wild substitutes for paying symbols on reels 2 to 4. Scatter, Jackpot, Chest and Chance symbols pay or trigger anywhere, and are never substituted.</li>
          <li>Quick spin shortens the reel animation and the win presentation. Outcomes do not change.</li>
        </ul>
        <h3>Fair play and return to player</h3>
        <ul>
          <li>Every spin is decided by a random number generator before any animation starts. The reels simply show the result.</li>
          <li>The theoretical return to player is about 96%. It is the same at every stake and never changes with your wins, losses or balance.</li>
          <li>Hit frequency is roughly one spin in four for any base-game win.</li>
          <li>Simulation figures are in the project documentation (docs/SIMULATION.md).</li>
        </ul>
        <h3>Reading your result</h3>
        <ul>
          <li><b>Net win</b>: the win is bigger than your stake.</li>
          <li><b>Stake returned</b>: the win equals your stake.</li>
          <li><b>Partial return</b>: a win that is smaller than your stake. Your balance still went down on that spin.</li>
        </ul>
        <h3>OVERDRIVE (optional)</h3>
        <ul>
          <li>The OVERDRIVE switch is off every time the page loads and is never switched on for you. It can only be changed between spins, never during a spin, a win presentation, free spins, a bonus or autoplay.</li>
          <li>When it is on, each paid spin also costs an extra {OD_STAKE_PERCENT}% of your stake. The control panel shows the base stake, the OVERDRIVE stake and the total before you spin, and the total is taken once. Base wins are still worked out from the base stake alone.</li>
          <li>As each reel stops it has a {(OVERLAY_CHANCE[0] * 100).toFixed(0)}% chance, independent of every other reel and of anything before, of showing an overlay. Overlays never change the symbols or their pays. Three overlays pay a small surge ({SURGE_PERMILLE[3] / 10}% of the OVERDRIVE stake), four pay {SURGE_PERMILLE[4] / 10}%, and all five start POWER GRID.</li>
          <li>POWER GRID: {PG_REACTORS} reactors with {PG_SEGMENTS} charge segments each. You get {PG_PULSES} pulses. A pulse can give each open reactor nothing, one or two segments, or a cash prize or a multiplier (each of which also adds one segment). Whenever a pulse adds any charge your pulses are restored to {PG_PULSES}, and the feature ends after {PG_MAX_PULSES} pulses at most, or when every reactor is full.</li>
          <li>Prizes are multiples of the OVERDRIVE stake. A full reactor adds a core bonus of {PG_CORE_BONUS}× and applies its multiplier. A multiplier on a reactor that never fills counts for nothing. All five reactors full adds the full-grid award of {PG_FULL_GRID}×. Power Grid pays at most {PG_MAX_WIN}× the OVERDRIVE stake.</li>
          <li>Return is shown as a gross figure, then compared with the total stake of the spin. A return below the total stake is money back, not a net win, and gets no celebration.</li>
          <li>The OVERDRIVE return to player is part of the combined figure of about 96%.  It is worked out exactly and checked by very large simulations.</li>
        </ul>
        <h3>Keyboard</h3>
        <ul>
          <li>Space: spin or stop. Up and Down arrows: change the stake. O: OVERDRIVE on or off (between spins only). M: mute. F: full screen. Esc: close a window. In Power Grid, Space or Enter presses Charge Grid.</li>
        </ul>
        <h3>Malfunctions</h3>
        <p>Because this is a demonstration, no real value is at stake. Reset demo restores the balance and cancels anything in progress.</p>
      </div>
    </Frame>
  );
}

function Settings() {
  const cfg = useGame((x) => x.autoCfg);
  const reminder = useGame((x) => x.reminderMins);
  const [, force] = useState(0);
  const s = audio.settings;
  const set = (fn: () => void) => { fn(); force((n) => n + 1); };
  const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (
    <Frame title="Settings">
      <div className="settings">
        <label className="row">
          <span>Master volume</span>
          <input type="range" min="0" max="1" step="0.01" value={s.master} onChange={(e) => set(() => audio.setMaster(Number(e.target.value)))} aria-label="Master volume" />
          <b>{Math.round(s.master * 100)}%</b>
        </label>
        <label className="row">
          <span>Music volume</span>
          <input type="range" min="0" max="1" step="0.01" value={s.musicVolume} onChange={(e) => set(() => audio.setMusicVolume(Number(e.target.value)))} aria-label="Music volume" />
          <b>{Math.round(s.musicVolume * 100)}%</b>
        </label>
        <label className="row">
          <span>Effects volume</span>
          <input type="range" min="0" max="1" step="0.01" value={s.sfxVolume} onChange={(e) => set(() => audio.setSfxVolume(Number(e.target.value)))} aria-label="Effects volume" />
          <b>{Math.round(s.sfxVolume * 100)}%</b>
        </label>
        <label className="row check"><span>Music</span><input type="checkbox" checked={s.music} onChange={(e) => set(() => audio.setMusic(e.target.checked))} /></label>
        <label className="row check"><span>Sound effects</span><input type="checkbox" checked={s.sfx} onChange={(e) => set(() => audio.setSfx(e.target.checked))} /></label>
        <label className="row check"><span>Mute everything</span><input type="checkbox" checked={s.muted} onChange={(e) => set(() => audio.setMuted(e.target.checked))} /></label>
        <h3 className="set-h">Autoplay</h3>
        <label className="row">
          <span>Number of spins</span>
          <select value={cfg.spins} onChange={(e) => game.setAutoConfig({ spins: Number(e.target.value) })} aria-label="Autoplay spins">
            {AUTO_SPIN_CHOICES.map((n) => <option key={n} value={n}>{n === 0 ? 'Until stopped' : `${n} spins`}</option>)}
          </select>
        </label>
        <label className="row check"><span>Stop when a feature starts</span><input type="checkbox" checked={cfg.stopOnFeature} onChange={(e) => game.setAutoConfig({ stopOnFeature: e.target.checked })} /></label>
        <label className="row">
          <span>Stop on a single win of</span>
          <select value={cfg.stopOnWinX} onChange={(e) => game.setAutoConfig({ stopOnWinX: Number(e.target.value) })} aria-label="Stop on win multiple">
            {AUTO_WIN_CHOICES.map((n) => <option key={n} value={n}>{n === 0 ? 'Off' : `${n}× stake or more`}</option>)}
          </select>
        </label>
        <label className="row">
          <span>Stop after losing</span>
          <select value={cfg.lossLimit} onChange={(e) => game.setAutoConfig({ lossLimit: Number(e.target.value) })} aria-label="Autoplay loss limit">
            {AUTO_LOSS_CHOICES.map((n) => <option key={n} value={n}>{n === 0 ? 'Off' : gbp(n, true)}</option>)}
          </select>
        </label>
        <h3 className="set-h">Responsible play</h3>
        <label className="row">
          <span>Remind me of my session</span>
          <select value={reminder} onChange={(e) => game.setReminder(Number(e.target.value))} aria-label="Session reminder">
            {REMINDER_CHOICES.map((n) => <option key={n} value={n}>{n === 0 ? 'Off' : `Every ${n} minutes`}</option>)}
          </select>
        </label>
        <p className="note">Your sound, quick spin, autoplay and reminder choices are remembered in this browser. Your balance is not: it always starts at £10,000 of play money.</p>
        <p className="note">Hold the spin button for a moment, or hold Space, or press A, to start autoplay. Any press stops it.</p>
        <p className="note">All sound is generated live in your browser. Nothing is downloaded.{reduce ? ' Your device asks for reduced motion, so screen shake and heavy effects are turned down.' : ''}</p>
        <button className="gold-btn" onClick={() => { audio.click(); store.set({ modal: null }); }}>DONE</button>
      </div>
    </Frame>
  );
}

function Reminder() {
  const s = useGame((x) => x);
  const [played] = useState(() => Date.now() - s.sessionStart);
  return (
    <Frame title="Session reminder">
      <div className="settings">
        <p className="lead">You have been playing for {formatDuration(played)}.</p>
        <ul className="facts">
          <li><span>Rounds played</span><b>{s.rounds}</b></li>
          <li><span>Staked</span><b>{gbp(s.sessionStaked)}</b></li>
          <li><span>Returned</span><b>{gbp(s.sessionReturned)}</b></li>
          <li><span>Net result</span><b>{signedGbp(s.sessionNet)}</b></li>
        </ul>
        <p className="note">This is a demonstration with fictional credit, but real play should never feel like a chore. Take a break whenever you like.</p>
        <div className="btn-row">
          <button className="gold-btn" onClick={() => { audio.click(); store.set({ modal: null }); }}>KEEP PLAYING</button>
          <button className="gold-btn quiet" onClick={() => { void game.resetDemo(); store.set({ modal: null }); }}>RESET DEMO</button>
        </div>
      </div>
    </Frame>
  );
}

export function Modals() {
  const m = useGame((s) => s.modal);
  if (m === 'reminder') return <Reminder />;
  if (m === 'paytable') return <Paytable />;
  if (m === 'rules') return <Rules />;
  if (m === 'settings') return <Settings />;
  return null;
}
