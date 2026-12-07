# Audit and delivery plan

Status updated after the four pull requests were opened. Audited 7 December 2026 against `main` at `7e5d83c`, by running every screen at desktop (1440×900), phone portrait (390×844) and phone landscape (844×390) in headless Chromium, and by reading the repository. Each finding names the pull request that fixes it.

## What was checked and works

- 50 unit tests pass; the typecheck and the production build are clean.
- Loading, title, spin, free spins, the Grand Tour (all four jackpot flows), Community Chest, Chance, paytable, stake menu and reset all run without console errors.
- Autoplay: hold the spin button (or press A); verified it plays on its own and stops on a press.

## Findings

| # | Area | Finding | Severity | Fixed in | Status |
|---|------|---------|----------|----------|--------|
| A1 | Art | Art-generation and cut-out scripts and prompts exist only outside the repository, so the pack cannot be reproduced or extended. | High | PR 1 | Done |
| A2 | Art | Symbol display names no longer match the art (Golden Top Hat is silver, Diamond Key is brass, Bank Vault is a money sack, The Tycoon is a gold hat). The paytable, rules and docs repeat the wrong names. | High | PR 1 | Done |
| A3 | Art | The money-sack symbol shows an unreadable currency glyph instead of a pound sign. | Medium | PR 1 | Done |
| A4 | Performance | Every photo is inlined into the JavaScript bundle as a data URL (main chunk about 890 kB, 480 kB gzipped). The images are not cached separately. | Medium | PR 1 | Done |
| A5 | Art | Piece scale varies between symbols; the roadster is partly transparent in the wheels and windscreen, and the silver hat band has a blue fringe from the keying. An unused thimble cut-out is not in the set. | Medium | PR 1 | Done |
| B1 | Theme | The title and loading screens are still dark green and gold, unlike the bright London, navy and gold game. | High | PR 2 | Done |
| B2 | Theme | Paytable, Rules, Settings and the developer panel are still dark green. | High | PR 2 | Done |
| B3 | Theme | Free-spins HUD, free-spins intro and summary, Big win, Jackpot, Max win and Grand Tour intro and summary overlays are not on the new theme. | High | PR 2 | Done |
| B4 | Layout | Phone portrait leaves empty space between the jackpots and the reels; in developer mode the dev button overlaps the tools. | Medium | PR 2 | Done |
| B5 | Autoplay | Autoplay has no visible hint, no spin count choice, no loss limit and no settings entry. Holding Space does not start it. | High | PR 2 | Done |
| C1 | 3D board | The Grand Tour board is still the dark Art Deco table in a black void. It should look like the classic board in the same bright London setting. | High | PR 3 | Done |
| C2 | 3D board | The opening camera clips the centre lettering ("FFICIAL DEMONSTRATION"); tile text is small and low contrast at oblique angles. | High | PR 3 | Done |
| C3 | 3D board | The token is an untextured gold blob; houses and hotels do not appear on owned tiles; the card piles are plain. | High | PR 3 | Done |
| D1 | Quality | No continuous integration, linting or formatting. | High | PR 4 | Done |
| D2 | Quality | No browser tests. Autoplay, the controller and the overlays have no automated coverage. | High | PR 4 | Done |
| D3 | Accessibility | One live region only; win and autoplay changes are not announced; no automated accessibility scan; focus handling in overlays is unchecked. | High | PR 4 | Done in the improvement pass: autoplay is announced, dialogs and bonus overlays trap Tab and return focus (end-to-end tested), and an axe scan covers the game screen, paytable and settings. |
| D4 | Docs | Screenshots and the README describe the earlier design; no CHANGELOG, LICENSE, NOTICE or contributing notes. | Medium | PR 4 | Done |
| D5 | Delivery | No deploy workflow for a static host. | Low | PR 4 | Done |

## Still open

- A manual screen-reader pass of the bonus overlays (free spins, chests, Chance, jackpots). Focus order is now handled and tested, but nobody has listened to it with a screen reader.
- GitHub Pages: set Settings > Pages > Source: GitHub Actions and the repository variable `ENABLE_PAGES` = `true` to publish the demo.
- LICENSE: no licence has been chosen for the code. That is the repository owner's decision.

## Not verifiable here (needs a person on a real device)

- Sound by ear, real fullscreen, real GPU frame rates, a physical phone, and the 3D board inside the claude.ai artifact viewer.

## Order of work

Four stacked pull requests, each branched from the previous one: PR 1 art pipeline and symbol polish, PR 2 theme and autoplay, PR 3 Grand Tour board, PR 4 quality, accessibility and docs. Merge them in that order.

## Improvement pass (after the four pull requests merged)

- Pages deploy failed on every push to `main` while Pages was off; it now skips until `ENABLE_PAGES` is set.
- `npm audit` reported a critical advisory in a dev-only dependency (vitest's tinypool); upgraded vitest to 5.1.2 (0 vulnerabilities, all 57 tests pass).
- Dialog and overlay focus: Tab is trapped and focus returns to the opener on close.
- Phone portrait: the Grand Tour camera pulls back so the whole board fits across the width.
