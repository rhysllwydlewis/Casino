# Contributing

This is an unofficial, non-affiliated demonstration. Credit is fictional: there is no real money, no prize and no cash value. Keep it that way.

## Setup

```bash
npm ci
npm run dev        # http://localhost:5173
```

## Before you open a pull request

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run e2e        # needs: npx playwright install chromium
```

CI runs the same checks.

## Rules

- **Maths:** the engine decides every round before any animation runs. Do not change a paytable, reel strip or probability without re-running `npm run sim` and updating `docs/PAYTABLE.md` and `docs/SIMULATION.md`.
- **Money:** integer pence everywhere. Never floats.
- **Art:** original or properly licensed only. Do not add the Hasbro mascot, logo or token artwork. See `NOTICE.md` and `docs/ART.md`.
- **Tests:** never skip or weaken a test to get a green build. Fix the cause.
- **Accessibility:** every control needs a label, keyboard access and visible focus; changes in wins and autoplay must be announced.
- **Style:** UK English, sentence case, plain wording.
