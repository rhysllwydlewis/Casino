# MONOPOLY: Grand Fortune

A Monopoly-themed video slot **demonstration**: 5 reels, 3 rows, 25 paylines, free spins with a property
portfolio, a full 3D property-board bonus (the Grand Tour), Chance and Community Chest features and four jackpots.

> **This is an unofficial, non-affiliated private demonstration.** It uses **fictional credit only**. There are no
> real-money wagers, deposits, withdrawals, payments, accounts or prizes. Your balance is £10,000 of play money on
> every page load and is never saved. It is not affiliated with, endorsed by or connected to Hasbro or any official
> MONOPOLY product. The artwork is original (generated for this project; see [NOTICE.md](NOTICE.md)) and the music and
> sound are generated in the browser.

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
**Hold** the spin button (or Space) for about half a second, or press **A**, to start autoplay. Any press stops it.

| Control | Action |
| --- | --- |
| Space / Enter | Spin, stop the reels, or skip a win presentation (hold Space for autoplay) |
| A | Start or stop autoplay |
| ↑ / ↓ | Raise or lower the stake |
| M | Mute |
| F | Full screen |
| O | Switch OVERDRIVE on or off (only between spins) |
| Esc | Close a window |

Settings keeps your sound, quick-spin, autoplay and session-reminder choices in this browser (never the balance). The reminder card appears every 60 minutes by default and can be set to 15 or 30 minutes or turned off.

The round buttons open the paytable, the rules, the sound settings, full screen, and **Reset demo** (restores the
£10,000 balance and cancels anything in progress, including a bonus game).

## Casino lobby

The game opens on a demo casino lobby with this game featured at the top. **PLAY NOW** is the only working control;
the other games, offers, jackpots and wins are labelled sample artwork. See [docs/LOBBY.md](docs/LOBBY.md).

## OVERDRIVE (optional)

A lightning switch beside the spin button turns on **OVERDRIVE**. It is off on every load and only changes between
spins. With it on, each paid spin costs the base stake plus an equal extra stake, every reel has a 35% chance of an
overlay, three or four overlays pay a surge, and five overlays (about one spin in 190) start **OVERDRIVE: POWER GRID**,
a five-reactor bonus. The base game is unchanged. The combined return is about 96%. Fictional credit only. See
[docs/RULES.md](docs/RULES.md) and [docs/OVERDRIVE.md](docs/OVERDRIVE.md).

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
| [docs/OVERDRIVE.md](docs/OVERDRIVE.md) | OVERDRIVE mathematics: exact figures, simulation, uncertainty, assumptions |
| [docs/OVERDRIVE-AUDIT.md](docs/OVERDRIVE-AUDIT.md) | Manual browser audit of OVERDRIVE: what was inspected, what could not be |

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with hot reload |
| `npm run build` | Type-check and produce the static site in `dist/` |
| `npm run preview` | Serve `dist/` locally |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm run e2e` | Playwright end-to-end and accessibility tests (needs `npx playwright install chromium` and a build) |
| `npm test` | Unit tests (RNG, evaluator, wallet, features, RTP) |
| `npm run sim -- --spins=10000000 --seed=1` | Run the simulator from the command line |
| `npm run report` | Regenerate `docs/SIMULATION.md` (50M spins by default, takes several minutes) |
| `npm run sim:od -- --spins=1000000 --grids=2000000` | Simulate OVERDRIVE (full spins and Power Grid alone) |
| `npm run report:od` | Regenerate `docs/OVERDRIVE.md` (20M spins and 100M Power Grid rounds by default, takes about 20 minutes) |
| `npm run art:overdrive` | Regenerate the OVERDRIVE SVG art library |

### Developer tools

Open the game with `?dev=1` (for example `http://localhost:5173/?dev=1`) to get the wrench button, or press
**Shift+D**. It can force the next spin into any feature (line wins, scatters, free spins, hotels, the Grand Tour,
chests, Chance, all four jackpots), shows session statistics, and runs the simulator in the browser.
Forced rounds are labelled **TEST ROUND**, use the normal payout code, and are excluded from all session figures and
from every simulation.

## Deploy

For a persistent browser link on Railway, see [docs/RAILWAY.md](docs/RAILWAY.md). The repository includes a production Dockerfile, a static web server and a deployment smoke check. No database or API keys are required.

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

The OVERDRIVE graphics (switch, overlays, reactors, frames and result panels) are original SVG generated by code in
`scripts/overdrive`; see [docs/ART.md](docs/ART.md).

The symbols are photographs of game pieces generated with Higgsfield and cut out onto transparency; the cards, logo,
board and lettering are original. See [docs/ART.md](docs/ART.md) for the files, the prompts and the keying method.
Nothing is taken from Hasbro's artwork, and this remains an unofficial, non-affiliated demonstration.

## Quality

- `npm run lint`, `npm run typecheck` and `npm test` (103 tests) run on every pull request, with a production build and
  a Playwright end-to-end run that includes an axe accessibility scan. See [.github/workflows/ci.yml](.github/workflows/ci.yml).
- [docs/AUDIT.md](docs/AUDIT.md) records the audit behind the current work and what could not be verified without a real
  device (sound by ear, real GPU frame rates, a physical phone).
- Pushing to `main` can publish the demo to GitHub Pages ([pages.yml](.github/workflows/pages.yml)); it is off until you set
  Settings > Pages > Source: GitHub Actions and add the repository variable `ENABLE_PAGES` = `true`.
- See [CONTRIBUTING.md](CONTRIBUTING.md) and the [CHANGELOG](CHANGELOG.md).
