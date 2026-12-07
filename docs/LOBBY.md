# Casino lobby

The game now opens on a demo casino lobby, "Grand Fortune Casino & Resort". **MON-OPOLY: Grand Fortune** is featured at
the top. Its **PLAY NOW** button is the only working control on the page. Pressing it closes the lobby and shows the
game's usual "ENTER THE TABLE" title card.

Everything else is decoration, and the page says so:

- A notice under the header: only the featured game is playable and everything else is illustration.
- Every tile carries an accessible label ending "coming soon" and shows a COMING SOON overlay on hover.
- Jackpots, recent wins and offers are labelled "sample" or "fictional credit". The jackpot figures tick up on the page
  only; they are not connected to the game.
- The footer carries an 18+ mark and a disclaimer: not a real casino, no deposits, accounts or prizes, and no
  affiliation with Hasbro or any official MONOPOLY product.

## What is on the page

| Section | Notes |
| --- | --- |
| Header | Brand, navigation, search and demo balance. All hidden from assistive technology and not focusable. |
| Featured game | The game logo, tagline, feature pills, the Play button, and a tilting cabinet with attract-mode reels made from the game's own symbol art. A marquee of chasing bulbs frames it. |
| Sample jackpots | Four neon cells (Mini, Minor, Major, Grand) with ticking values. |
| Category chips | Decorative. |
| Hot right now | A slow, endless row of tiles (pauses on hover). |
| Slots, Table games, Live casino | Tile grids. |
| Offers | Three banners marked "sample only". |
| Recent wins | A scrolling ticker of invented rows ("Player 0377 won £3,280 on Diamond Rush"), labelled sample data. |

## Original artwork

All tile art is drawn in code (`src/lobby/art.tsx`): roulette wheel, cards and chips, gems, sevens, prize wheel, dice,
coins, lanterns, planet, treasure chest, horseshoe, crown and a cherry reel. Shared gradients and glow filters live in
one hidden SVG. Game names (`src/lobby/games.ts`) are invented. Nothing is traced from, or named after, a real
casino, studio or game. The featured game's logo and symbols are the game's existing art.

## Motion

Every animation moves only `transform` or `opacity`, so none of them forces layout (hover effects use short
transitions). Under `prefers-reduced-motion` all lobby animation stops and the sparkle canvas is not drawn. The sparkle
loop stops drawing while the tab is hidden.

## How it plugs in

- `src/lobby/` holds the lobby; `src/styles/lobby.css` holds its styles. Its class names were checked against
  `main.css` and `overdrive.css`; two clashes (`.marquee`, `.jp-grand`) were found and renamed.
- `App.tsx` shows the lobby first, sets `inert` on the game until it closes, and ignores all keyboard shortcuts while it is open. When it closes, focus moves to the
  title card's Enter button.
- Tests: `e2e/lobby.spec.ts` checks that Play is the only interactive element, tiles do nothing, the lobby opens first,
  keyboard use, the demo wording, an axe scan and reduced motion. The other end-to-end tests and the screenshot
  scripts pass through the lobby first (`passLobby` in `e2e/helpers.ts`).

## Screenshots

`docs/screenshots/lobby/` has real captures of the final build: desktop (hero, hot and slots, tables to footer), phone
portrait (390×844), tablet portrait (820×1180) and phone landscape (844×390).

## What was not checked

- Headless Chromium with software WebGL only. No real phone, tablet, Safari or Firefox, and no GPU, so smoothness of the
  many animations on real devices is **not verified**.
- No screen reader was used. The axe scan found no serious or critical issues.
- Contrast of text over the animated backgrounds was judged by eye in screenshots, not measured everywhere.
