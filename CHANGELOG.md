# Changelog

All notable changes to MONOPOLY: Grand Fortune. This is an unofficial, non-affiliated demonstration using fictional credit only.

## Unreleased

### Added
- **Casino lobby**: the game now opens on a premium demo casino home page with MON-OPOLY: Grand Fortune featured at the top. Its Play button is the only working control; every other tile, offer, jackpot and win is original artwork labelled as sample or coming soon. Animated, with a reduced-motion mode. See `docs/LOBBY.md` and `docs/screenshots/lobby`.
- **OVERDRIVE** (optional, off on every load): a lightning switch beside the spin button that doubles the stake for a feature layer. Per-reel 35% overlays, a surge for three or four, and **OVERDRIVE: POWER GRID** (five reactors, charge pulses, cash, multipliers, a full-grid award, capped at 5,000× the extra stake) for five. The base reels, pays and features are unchanged. Free spins and Power Grid take no extra stake.
- OVERDRIVE maths in `src/engine/overdrive`, exact Power Grid expectation, simulation (`npm run sim:od`, `npm run report:od`) and `docs/OVERDRIVE.md`.
- Original procedural OVERDRIVE graphics library (`scripts/overdrive`, `npm run art:overdrive`) and original synthesised OVERDRIVE sound and soundtracks, with separate music and effects volumes and an offline audio level check in the developer panel.
- Developer tools for OVERDRIVE: force 0 to 5 overlays and Power Grid cases, set the balance, and preview a Power Grid with no stake and no payout. Forced rounds are labelled and excluded from statistics.
- Unit and browser tests for OVERDRIVE and the audio manager; `docs/OVERDRIVE-AUDIT.md`.
- Preferences are remembered in the browser: volume, music, sound effects, mute, quick spin, the autoplay settings and the session reminder. The balance and session figures are never saved.
- Session reminder (responsible play): every 60 minutes by default (off, 15, 30 or 60 in Settings) a card shows time played, rounds, staked, returned and the net result. It appears between rounds and stops autoplay.
- Hold-to-autoplay: hold the spin button or Space for 0.6 seconds, or press A. Settings has the number of spins, stop on a feature, stop on a win of a chosen multiple and a loss limit. Any press stops it.
- Photographic symbol set with a reproducible art pipeline (`scripts/art`, `docs/ART.md`) and art loaded as separately cached files.
- Grand Tour board redesigned as a classic printed board: pale green tiles with colour bars, a red diagonal banner, marked Chance and Community Chest spaces, a silver top hat token, and larger houses and hotels.
- GitHub Actions: lint, typecheck, unit tests, build, end-to-end and accessibility tests, and an optional GitHub Pages deploy.
- Playwright end-to-end tests and an axe accessibility scan; ESLint and Prettier configuration.
- `docs/AUDIT.md`, the audit and delivery plan behind this work.

### Changed
- Bright London, navy and gold theme across the cabinet, title, loading, paytable, settings, free-spins and Grand Tour screens.
- Symbols renamed to match the art: Silver Top Hat, Brass Key, Money Sack and Tycoon Hat.
- Main script chunk reduced from about 890 kB to about 470 kB (480 kB to 160 kB gzipped).

### Fixed
- Space and Enter on a focused button (the OVERDRIVE switch, stake arrows and so on) now activate that button instead of starting a spin.
- Scrollable dialogs (Rules, Paytable) can be scrolled with the keyboard.
- The audio manager now reports no active soundtrack after the music is set to none.
- Escape now closes a dialog even when focus is on one of its checkboxes or selects.
- Autoplay started by holding Space now counts the first spin towards the loss limit, and a pending Space hold is cancelled if the window loses focus.
- Dialogs and bonus overlays now keep keyboard focus inside and return it to the button that opened them.
- The Grand Tour board is fully visible on a phone in portrait.
- Dev-only dependency advisories cleared (vitest 5.1.2).
- Unreadable text on the free-spins and Grand Tour intro cards.
- Phone portrait layout leaving a gap under the jackpots, and the developer button overlapping the tools.
- Grand Tour centre lettering clipped by the camera.
