import { useRef, useState } from 'react';
import { SCENARIOS } from '../engine/scenarios';
import { SeededRng } from '../engine/rng';
import { OD_SCENARIOS } from '../engine/overdrive/scenarios';
import { playRound } from '../engine/round';
import { Stats } from '../sim/stats';
import { formatReport } from '../sim/format';
import { game } from '../game/controller';
import { gbp, signedGbp, store, useGame } from '../game/store';
import { Icon } from '../ui/icons';
import { formatAudioCheck, runAudioCheck } from '../audio/selfCheck';

/**
 * Developer tools, opened with ?dev=1 (then Shift+D). Forced scenarios are flagged on screen as TEST ROUND and
 * never count towards session statistics. The simulator runs the real engine with a seeded generator.
 */
export function DevPanel() {
  const s = useGame((x) => x);
  const [spins, setSpins] = useState(1_000_000);
  const [seed, setSeed] = useState(20260101);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [report, setReport] = useState('');
  const stop = useRef(false);
  const [audioReport, setAudioReport] = useState('');
  const [audioBusy, setAudioBusy] = useState(false);

  const groups = Array.from(new Set(SCENARIOS.map((x) => x.group)));

  const runSim = async () => {
    setRunning(true);
    stop.current = false;
    setReport('');
    const rng = new SeededRng(seed);
    const stats = new Stats();
    const stake = 1000;
    const chunk = 20000;
    for (let done = 0; done < spins && !stop.current; done += chunk) {
      const n = Math.min(chunk, spins - done);
      for (let i = 0; i < n; i++) stats.add(playRound(rng, stake));
      setProgress((done + n) / spins);
      await new Promise((r) => setTimeout(r, 0));
    }
    setReport(formatReport(stats, seed));
    setRunning(false);
  };

  return (
    <div className="modal-back" onClick={() => store.set({ modal: null })}>
      <div className="modal wide dev" role="dialog" aria-modal="true" aria-label="Developer tools" onClick={(e) => e.stopPropagation()}>
        <header>
          <h2>Developer tools</h2>
          <button className="tool" aria-label="Close" onClick={() => store.set({ modal: null })}><Icon name="close" /></button>
        </header>
        <div className="modal-scroll">
          <p className="note">Forced rounds use the normal payout code, are marked <b>TEST ROUND</b>, and are excluded from session statistics and from every simulation.</p>
          <h3 className="sec">Force the next spin</h3>
          {groups.map((g) => (
            <div key={g} className="dev-group">
              <h4>{g}</h4>
              <div className="dev-btns">
                {SCENARIOS.filter((x) => x.group === g).map((x) => (
                  <button key={x.id} className="dev-btn" onClick={() => { game.forceNext(x.id); store.set({ modal: null }); void game.spin(); }}>{x.label}</button>
                ))}
              </div>
            </div>
          ))}
          <h3 className="sec">OVERDRIVE</h3>
          <p className="note">Forced OVERDRIVE rounds switch the mode on, take the real total stake, use the real payout code, are marked <b>TEST ROUND</b> and are excluded from session statistics and from every simulation. A preview is visual only: no stake, no payout.</p>
          <div className="dev-group">
            <h4>Balance (idle only)</h4>
            <div className="dev-btns">
              {[1000, 2500, 1000000].map((p) => (
                <button key={p} className="dev-btn" onClick={() => game.devSetBalance(p)}>{gbp(p)}</button>
              ))}
            </div>
          </div>
          {Array.from(new Set(OD_SCENARIOS.map((x) => x.group))).map((g) => (
            <div key={g} className="dev-group">
              <h4>{g}</h4>
              <div className="dev-btns">
                {OD_SCENARIOS.filter((x) => x.group === g).map((x) => (
                  <span key={x.id} className="dev-pair">
                    <button className="dev-btn" onClick={() => { game.forceOdNext(x.id); store.set({ modal: null }); void game.spin(); }}>{x.label}</button>
                    {x.grid && <button className="dev-btn alt" aria-label={`Preview: ${x.label}`} title="Visual preview only" onClick={() => { store.set({ modal: null }); void game.previewPowerGrid(x.id); }}>Preview</button>}
                  </span>
                ))}
              </div>
            </div>
          ))}
          <div className="dev-group">
            <h4>Audio self-check (offline render, measures levels only)</h4>
            <div className="dev-btns">
              <button className="dev-btn" disabled={audioBusy} onClick={() => { setAudioBusy(true); setAudioReport('Rendering…'); runAudioCheck().then((r) => setAudioReport(formatAudioCheck(r))).catch((e) => setAudioReport(`Failed: ${String(e)}`)).finally(() => setAudioBusy(false)); }}>Run audio check</button>
            </div>
            {audioReport && <pre className="report" data-testid="audio-report">{audioReport}</pre>}
          </div>
          <h3 className="sec">Session (normal rounds only)</h3>
          <ul className="facts">
            <li><span>Rounds</span><b>{s.rounds}</b></li>
            <li><span>Staked</span><b>{gbp(s.sessionStaked)}</b></li>
            <li><span>Returned</span><b>{gbp(s.sessionReturned)}</b></li>
            <li><span>Net</span><b>{signedGbp(s.sessionNet)}</b></li>
            <li><span>Session RTP</span><b>{s.sessionStaked ? ((s.sessionReturned / s.sessionStaked) * 100).toFixed(2) + '%' : 'n/a'}</b></li>
          </ul>
          <h3 className="sec">Simulator</h3>
          <div className="dev-sim">
            <label>Spins <input type="number" min={1000} step={100000} value={spins} onChange={(e) => setSpins(Math.max(1000, Number(e.target.value)))} /></label>
            <label>Seed <input type="number" value={seed} onChange={(e) => setSeed(Number(e.target.value))} /></label>
            {!running ? <button className="gold-btn small" onClick={() => void runSim()}>RUN</button> : <button className="gold-btn small" onClick={() => { stop.current = true; }}>STOP</button>}
          </div>
          {running && <div className="bar"><i style={{ width: `${Math.round(progress * 100)}%` }} /></div>}
          {report && <pre className="report">{report}</pre>}
        </div>
      </div>
    </div>
  );
}
