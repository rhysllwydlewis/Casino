# Technical notes

## Stack

| Layer | Library |
| --- | --- |
| App shell, HUD, overlays, modals | React 19 + TypeScript (strict), plain CSS |
| Reels | PixiJS 8 (WebGL), `BlurFilter` for motion blur |
| Bonus board | Three.js (PBR materials, PMREM environment from `RoomEnvironment`, soft shadows, ACES tone mapping) |
| Tweening | GSAP (timelines for the reels, camera moves, dice, token hops) |
| Audio | Web Audio API, fully procedural (no sample files) |
| Build / test | Vite 7, Vitest, tsx |

There are no image, audio or video assets. Symbols, logo, scene layers and board textures are SVG or canvas
drawings built in code; the only downloaded files are the two bundled web fonts (Cinzel, Cormorant Garamond).
Glyph shapes inside the symbols are converted to SVG paths at build time (`scripts/gen-glyphs.mjs` →
`src/render/glyphs.ts`), so symbol artwork never depends on a font being loaded.

## Layout of the code

```
src/engine      Pure game logic. No DOM, no rendering. Runs in the browser, in tests and in Node.
  config.ts       Every number the maths depends on: symbols, paylines, pays, strip counts, features, jackpots
  strips.ts       Deterministic reel-strip builder
  evaluate.ts     Payline and scatter evaluation
  analysis.ts     Exact base-game RTP and trigger probabilities
  freeSpins.ts    Free spins and the property portfolio
  board.ts        Grand Tour (40 squares, cards, jackpots) and scripted dice for tests
  cardFeatures.ts Community Chest and Chance
  round.ts        playRound(): decides a whole paid spin (base + all features + the win cap)
  scenarios.ts    Developer test scenarios
  wallet.ts       Fictional-credit wallet with one-shot begin/credit/settle
  rng.ts          CryptoRng (browser) and SeededRng (tests, simulation)
src/sim         Simulator, statistics and report writer
src/render      Pixi reels, Three board, SVG artwork, particles, performance monitor
src/audio       Procedural sound and music
src/game        State store, overlay manager and the controller that sequences presentations
src/ui          React components
src/dev         Developer panel
tests           Vitest suites
```

## How a spin works

1. The controller asks the wallet to `begin()` a round. The stake is deducted exactly once; a second `begin()` while a
   round is open returns `null`.
2. `playRound(rng, stake)` decides **everything up front**: the reel stops, line wins, scatter pay, and every feature
   the grid triggers (Chance → Community Chest → Grand Tour → Free Spins, in that order) including all their
   internal random choices. A cap of 10,000× the stake is applied by trimming the last features first.
3. The reels are animated to those stops. The presentation then walks through the already-decided result, crediting the
   wallet as each part is shown. Stopping early, quick mode, skipping and resetting can only change *when* things are
   shown, never *what* was won. Anything not yet credited is credited when the round is settled.
4. `settle()` closes the round. Calling it again does nothing, so a win can never be paid twice.

Cancelling (Reset demo, or navigating away) increments an epoch counter. Every await in the presentation re-checks it
and throws a `Cancelled` error, so a reset in the middle of free spins or the board bonus unwinds cleanly: timers,
overlays, GSAP timelines and the 3D scene are all torn down and the wallet is restored.

## Reel animation

Each spin builds a ribbon of cells: the new three symbols, filler symbols taken from the real reel strip, then the three
symbols currently showing. The ribbon scrolls with a custom velocity profile (accelerate, cruise, decelerate with a
slow final approach), a short upward wind-up, an overshoot-and-settle bounce, and a vertical blur proportional to
speed. Reels stop left to right with a stagger; an anticipation glow and slower stop is used when two scatters (or two
bonus symbols) are already showing and a third could land. A slam-stop jumps straight to the final position.

## Mathematics

* Paylines: 25 fixed lines (`PAYLINES`). Pays are multiples of the line bet (stake ÷ 25).
* Reels are **fixed strips** built from per-reel symbol counts (`BASE_COUNTS`, `FREE_COUNTS`). A stop is a uniform
  random position on each strip, drawn with `crypto.getRandomValues` and rejection sampling (no modulo bias).
* **Exact base RTP.** Every payline has the same per-reel marginal symbol distribution, and line wins are linear in
  expectation, so the expected line return is 25 × E(one line) ÷ 25. Scatter and trigger counts use the exact
  distribution of "how many of this symbol are in a 3-row window" per reel, convolved across the 5 reels
  (`analysis.ts`). Features are measured by Monte-Carlo simulation of the real engine.
* **No adaptive odds.** No engine function receives the balance, session history, or stake level (stake only scales
  prizes). Test scenarios are the only code path that alters an outcome; they are flagged, excluded from the
  statistics, and never used by the simulator.
* Money is integer pence throughout. `linePence` and the feature prizes round once per component.
* Results of the simulation (RTP, hit frequency, distribution, per-component return, 95% intervals) are in
  [SIMULATION.md](SIMULATION.md).

### Reproducing the simulation

```bash
npm run sim -- --spins=10000000 --seed=77
npm run report -- --spins=50000000 --seed=20260101     # regenerates docs/SIMULATION.md
```

The browser developer panel runs the same engine in chunks on the main thread (progress bar, stop button).

## Developer test mode

`?dev=1` shows a wrench button (and Shift+D). Choosing a scenario queues it (`forceNext`); the next spin injects the
scenario's symbols into an otherwise random grid, optionally scripts the free-spin grids and the Grand Tour dice, and
runs through the **same** `playRound` pay code. The wallet marks the round as uncounted, so session statistics ignore
it; the reel frame shows **TEST ROUND**. Jackpot scenarios use scripted dice that stop on the jackpot square and force
the draw, so each jackpot's presentation can be checked without waiting for chance.

## Rendering and performance

* The page uses `position: fixed` layers: environment (SVG parallax scene) → cabinet and reels → control panel → 3D board
  layer (shown during the Grand Tour) → particle canvas → overlays and windows.
* Pixi renders the reels at the device pixel ratio capped at 2; symbols are rasterised once to a 320 px canvas each.
* Three.js is a separate lazy chunk, created once during loading so that shaders compile before the player needs them.
  The board canvas is hidden (`display: none`) outside the bonus.
* A frame-time monitor (`render/perf.ts`) has three levels (full, reduced, minimal). When the frame rate stays low
  the particle layer thins out its dust, coins and sparkles, the reel blur is turned off at the lowest level and the
  renderers use a lower pixel ratio the next time they are created. Devices that report ≤ 2 GB of memory or ≤ 2 CPU
  threads start at the reduced level.
* `prefers-reduced-motion` disables parallax, reel blur, the larger particle effects and the continuous CSS
  animations, shortens waits and makes camera moves instant.
* The audio context is suspended while the tab is hidden.
* If WebGL is unavailable for the board, the controller pays the pre-calculated tour result with a plain summary
  instead of failing.

## Layouts

* Desktop and tablet landscape: three-column control panel (tools, readouts, spin).
* Phone portrait: stacked panel (stake, balance/last win/net, tools and spin), jackpots in a 2 × 2 grid.
* Phone landscape: compact panel, logo hidden to give the reels the height.
* Safe-area insets are respected. Full screen uses the Fullscreen API; on iPhone (no support) a message suggests adding
  the page to the home screen.

## Audio

`audio.ts` builds a master → (music, sfx) bus graph. Every sound is synthesised: reel loop (filtered noise with a
rising pitch), reel stops, coins, bells, dice, card flips, chest hinges, fanfares and jackpot arpeggios. Music is a
generative scheduler with three tracks (a slow lounge groove at 84 bpm for the base game, 112 bpm for free spins, 128 bpm for the board).
The `AudioContext` is created and resumed on the first pointer gesture (autoplay policy). Master volume, music, sfx
and mute are in the sound window and last for the session only.

## Deployment

`npm run build` produces a static site with relative URLs (`base: './'`), so it works from a domain root or any
sub-path. No server, database or environment variable is needed.

## Tests

`npm test` runs Vitest: RNG distribution and reproducibility, paylines and wild rules, scatter pays, wallet
double-charge and double-credit protection, balance reset during a round, every free-spin / tour / chest / chance
feature, all four forced jackpots, the maximum-win cap and component accounting, classification of results, and
statistical checks (simulated line RTP against the exact value, total RTP window, hit-frequency window).
