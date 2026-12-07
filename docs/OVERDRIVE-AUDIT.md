# OVERDRIVE: manual audit

Audited 7 December 2026 on the branch that adds OVERDRIVE, in headless Chromium (software WebGL, no GPU, no speakers).
This page says what was looked at, what was found and fixed, and, just as important, what could **not** be checked.

## What this audit could and could not do

| Could do | Could not do |
| --- | --- |
| Run the real production build in a real browser engine and read the screenshots below with my own eyes. | **Listen to anything.** There is no audio output. Every sound was checked by numbers only (see "Sound"), never by ear. Whether the sounds are pleasant, balanced and well timed is **not verified**. |
| Measure the layout with code (text clipped, page overflow, spin button on screen) at 12 viewport sizes, with OVERDRIVE on and off, and compare each with the untouched base game. | Use a real phone or tablet. "iPhone", "Android" and "iPad" are Chromium windows of those sizes with touch emulation. Real Safari, real touch feel, notches and browser toolbars are **not verified**. |
| Drive every OVERDRIVE state with the developer tools (0 to 5 overlays, Power Grid cases, free spins with Power Grid, reset in each stage). | Judge real-GPU frame rates. Software WebGL is far slower than a phone GPU, so smoothness is **not verified**. |
| Check keyboard use, focus, announcements and an axe accessibility scan. | Run with a screen reader. The announcements are present in the page and tested for existence, not heard. |
| Build with relative asset paths and serve the static `dist/`. | Deploy to Railway. The static build works from any path; the Railway deployment itself is **not verified**. |

## Screenshots

All are real captures of the final build, made by `scripts/overdrive-screenshots.mjs` (`docs/screenshots/overdrive`).
Reactor graphics and totals in the Power Grid shots use developer scenarios (labelled in the interface), so the amounts
are scripted, not random.

| File | Shows |
| --- | --- |
| `01-off-default.png` | Default state: OVERDRIVE off, base game as before. |
| `02-on-idle.png` | OVERDRIVE on, idle: logo, frame, five lamps, base + OVERDRIVE = total. |
| `03-overlays-while-spinning.png` | Overlays appearing as reels stop (2 of 5 lit while the rest turn). |
| `04-three-overlays-surge.png`, `05-four-overlays-surge.png` | 3 and 4 overlay results; four overlays paid £40.00 on a £10.00 extra stake. |
| `06-paytable-overdrive-tab.png`, `07-rules-overdrive.png` | The OVERDRIVE paytable tab and the rules section. |
| `08-grid-intro.png` to `13-full-grid-summary.png` | Power Grid intro, ready, after two pulses, near full, results with a full-grid award (£12,440.00 gross on a £20.00 spin). |
| `14-cannot-afford-*.png` | Balance covers the base stake but not the total: refusal at 1440×900, 390×844 and 844×390. |
| `20-*`, `21-*` | OVERDRIVE on, and Power Grid, on a phone (390×844, 360×780, 844×390) and tablet (820×1180, 1180×820). |
| `30-*`, `31-*` | Reduced motion: switch on, and Power Grid. |

Arithmetic in the full-grid result was checked by hand: reactor 1 is 50 × 1 + 120 = 170; the five reactors add to 940;
adding the 11,500 full-grid award gives 12,440, and 12,440 − 20 = 12,420, which is the "more than the whole spin cost" line.

## Found and fixed during this audit

| # | Finding | Fix |
| --- | --- | --- |
| 1 | **Real bug.** Space on any focused button (including the OVERDRIVE switch) started a spin instead of pressing that button, so the switch could not be used from the keyboard. | The global shortcut now defers to every focused button except the spin button. A browser test covers Space, Enter and the `O` key. |
| 2 | Rules and Paytable scroll areas could not be reached by keyboard (axe `scrollable-region-focusable`). | The scroll area is focusable. |
| 3 | In phone landscape (844×390) the balance read "£10,00…" because the switch took room from the readouts. | The switch now sits above the Quick button in landscape; portrait is unchanged. Layout was measured against the base build so OVERDRIVE off is never worse than the base game. |
| 4 | The "not enough credit" warning inside the stake strip made the status bar break: the note squashed into a column and the strip overflowed. | The total is struck through and labelled, the full explanation is in the message line, and a screen-reader announcement carries the sentence. |
| 5 | The Power Grid intro paired the label "Multipliers count only on a full reactor" with the value "5 segments". | Relabelled. |
| 6 | The in-game rules told players to read a file in the repository. | Reworded. |
| 7 | `AudioManager` still counted a track as active after the music was set to none. | Fixed and unit tested. |
| 8 | Earlier in the work, from screenshots: orange sky from a hue rotation, logo overlap, truncated stake, summary header with a strike-through, Power Grid readouts covering reactors in portrait, reactor art twice the right size, and reel-stop, segment and travel sounds too quiet in the level check. | All fixed before the final screenshots. |

## Sound: what was measured

The developer panel can render each sound offline and report its peak level and the number of clipped samples. Last run
in this session (peak, dBFS; 0 clipped samples in every row):

| Sound | Peak |
| --- | --- |
| Switch on / off | −7.3 / −11.3 |
| Reel overlays (per reel) | about −20 to −22 |
| Power Grid entry | −10.8 |
| Full grid | −8.8 |
| Result: celebrate / neutral / none | −12.4 / −19.5 / −14.8 |
| Soundtracks: OVERDRIVE / Power Grid | −17.8 / −13.0 |

These numbers say nothing is clipped and nothing is silent. They do **not** say it sounds good. A net loss plays no
celebration, which is covered by a test. Please listen on real speakers and headphones before treating the audio as done.

## Not resolved, and known limitations

- **Pre-existing, not caused by OVERDRIVE.** At 667×375, 740×360, 320×640 and 1024×768 a balance or stake figure is clipped
  with an ellipsis in the **base game too** (measured on the untouched base commit). OVERDRIVE on or off is the same as the base at
  those sizes. Not fixed here to keep the change focused.
- In very short landscape windows the one-line note beside the lamps ("Five overlays on one spin trigger POWER GRID") is clipped
  with an ellipsis. The 0/5 count and the stake strip remain readable.
- In developer mode on a phone in portrait, the wrench button sits over the first Power Grid stat. Developer mode only.
- Power Grid almost always runs the full 12 pulses (mean 11.91), so a round is about 12 presses of Charge Grid. This follows from
  "any charge restores the pulses" and is set in the configuration, not adaptive. If it is too long, `PG_MAX_PULSES` is the lever.
- A reduced-motion player still sees all states; only travelling sparks, bursts and ambient drift are removed.
- There is no separate still for five overlays on the reels: that result goes straight into the Power Grid intro (`08`).
  The moment the last overlay lands is an animation, and it was only seen as stills.

## Conflicts with the other open pull requests

Tested with `git merge-tree` against the heads of both. Neither pull request was changed.

- **PR 8 (Railway hosting):** no conflict. `README.md` merges automatically.
- **PR 7 (artwork refresh):** two small conflicts.
  - `src/ui/App.tsx`: the logo line. PR 7 replaces the logo with `<div className="logo"><BrandLogo /></div>`. This branch keeps
    the original logo markup, gives it an OVERDRIVE-aware `aria-label`, and adds a second line,
    `<img className="od-logo" …>`. Resolve by taking PR 7's `BrandLogo` element and keeping the `od-logo` image line.
  - `docs/ART.md`: both add a section at the end. Keep both.
  - `src/main.tsx` and `src/ui/Overlays.tsx` also change on both sides but merge automatically.
  PR 7 changes art and colours; the OVERDRIVE art is separate files and its own style sheet, so a visual re-check of the logo
  area after merging is advisable.
