# MONOPOLY: Grand Fortune

A Monopoly-themed video slot **demonstration**: 5 reels, 3 rows, 25 paylines, free spins with a property
portfolio, a full 3D property-board bonus (the Grand Tour), Chance and Community Chest features and four jackpots.

> **This is an unofficial, non-affiliated private demonstration.** It uses **fictional credit only**. There are no
> real-money wagers, deposits, withdrawals, payments, accounts or prizes. Your balance is £10,000 of play money on
> every page load and is never saved. It is not affiliated with, endorsed by or connected to Hasbro or any official
> MONOPOLY product. All artwork, music and sound are original and generated in the browser.

## Play

```bash
npm install
npm run dev          # http://localhost:5173
```

Or build a static copy and serve it from anywhere:

```bash
npm run build        # type-checks, then writes ./dist
npm run preview      # serves ./dist at http://localhost:4173
```

Press **Enter the table** (this also unlocks browser audio), pick a stake with − / + or the stake button, and press
**Spin** (or Space). Press again while the reels turn to stop them. **Quick** switches to the fast mode.

| Control | Action |
| --- | --- |
| Space / Enter | Spin, stop the reels, or skip a win presentation |
| ↑ / ↓ | Raise or lower the stake |
| M | Mute |
| F | Full screen |
| Esc | Close a window |

The round buttons open the paytable, the rules, the sound settings, full screen, and **Reset demo** (restores the
£10,000 balance and cancels anything in progress, including a bonus game).

## Screenshots

| | |
| --- | --- |
| ![Base game](docs/screenshots/01-base-game.png) | ![Reels spinning](docs/screenshots/02-reels-spinning.png) |
| ![Free spins with the property portfolio](docs/screenshots/03-free-spins.png) | ![The Grand Tour 3D board](docs/screenshots/04-grand-tour-board.png) |
| ![Paytable](docs/screenshots/05-paytable.png) | ![Grand jackpot](docs/screenshots/07-grand-jackpot.png) |

## Documentation

| File | Contents |
| --- | --- |
| [docs/RULES.md](docs/RULES.md) | How to play, every feature, honest result messages |
| [docs/PAYTABLE.md](docs/PAYTABLE.md) | Pays, paylines, jackpots, prize tables (generated from the engine config) |
| [docs/TECHNICAL.md](docs/TECHNICAL.md) | Architecture, mathematics, rendering, audio, performance, deployment |
| [docs/SIMULATION.md](docs/SIMULATION.md) | Exact analysis and large-scale simulation results (RTP, hit frequency, distribution) |

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with hot reload |
| `npm run build` | Type-check and produce the static site in `dist/` |
| `npm run preview` | Serve `dist/` locally |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Unit tests (RNG, evaluator, wallet, features, RTP) |
| `npm run sim -- --spins=10000000 --seed=1` | Run the simulator from the command line |
| `npm run report` | Regenerate `docs/SIMULATION.md` (50M spins by default, takes several minutes) |

### Developer tools

Open the game with `?dev=1` (for example `http://localhost:5173/?dev=1`) to get the wrench button, or press
**Shift+D**. It can force the next spin into any feature (line wins, scatters, free spins, hotels, the Grand Tour,
chests, Chance, all four jackpots), shows session statistics, and runs the simulator in the browser.
Forced rounds are labelled **TEST ROUND**, use the normal payout code, and are excluded from all session figures and
from every simulation.

## Deploy

The build is a plain static site (relative asset paths, no server, no environment variables). Copy `dist/` to any
static host: GitHub Pages, Netlify, Cloudflare Pages, S3 plus a CDN, or `python3 -m http.server -d dist`.
The 3D bonus needs WebGL; if it is unavailable the game still pays the pre-calculated result with a summary.

## Mathematics in one paragraph

Every spin is decided by a cryptographic random number generator before any animation starts, using fixed reel
strips and fixed weights. Nothing reads the balance, the history or the stake, so odds never adapt. The theoretical
return is about **96%** at every stake (50 million simulated spins: 96.25% ± 0.24%; exact base game 54.28%, bonus
features about 41.9%; hit frequency 26.2%). The base-game return is computed exactly; features are measured by
simulation of the real engine (see [docs/SIMULATION.md](docs/SIMULATION.md)).


## Art

The symbol art is a photographic pack: pewter-style tokens, plastic houses and hotels, dice, keys and paper money were generated with Higgsfield (Soul) and cut out onto transparency; the title-deed and Chance/Community Chest cards, logo and lettering are original SVG. Sources and the cut-out step live in `src/assets/art` (384px WebP, inlined at build time via `src/render/art.ts`). Hold the spin button for 0.6 seconds (or press A) to start autoplay; any press stops it, and it also stops on a feature, a win of 50× stake or more, or a low balance. Nothing is taken from Hasbro's artwork (the supplied reference pack was used only for layout and colour, not its mascot or logo); this remains an unofficial, non-affiliated demonstration.
