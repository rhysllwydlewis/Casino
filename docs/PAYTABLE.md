# Paytable

Generated from `src/engine/config.ts` by `npx tsx scripts/gen-paytable.ts`. Do not edit by hand.

All wins are in fictional credit. 25 fixed paylines, always active. Line pays are multiples of the line bet
(total stake ÷ 25); the column on the right gives the same pay as a multiple of the total stake.

## Symbols

| Symbol | 3 of a kind | 4 of a kind | 5 of a kind | 5 of a kind, × total stake |
| --- | --- | --- | --- | --- |
| Tycoon Hat | 250 | 1250 | 6000 | 240× |
| Grand Hotel | 160 | 800 | 4000 | 160× |
| Money Sack | 140 | 550 | 2750 | 110× |
| Brass Key | 100 | 400 | 2000 | 80× |
| Silver Top Hat | 80 | 270 | 1300 | 52× |
| Mayfair Deed | 50 | 180 | 900 | 36× |
| Park Lane Deed | 50 | 160 | 800 | 32× |
| Vintage Motorcar | 40 | 130 | 650 | 26× |
| Steam Locomotive | 30 | 100 | 500 | 20× |
| Green Houses | 25 | 80 | 400 | 16× |
| Ace | 20 | 70 | 350 | 14× |
| King | 15 | 50 | 250 | 10× |
| Queen | 15 | 40 | 200 | 8× |
| Jack | 10 | 30 | 150 | 6× |
| Ten | 10 | 30 | 150 | 6× |

Wins pay left to right on adjacent reels starting from reel 1. Only the highest win on each line is paid and wins on
different lines are added together.

## Special symbols

| Symbol | Rule |
| --- | --- |
| Wild | Appears on reels 2, 3 and 4 only. Substitutes for every paying symbol. Never substitutes for a special symbol. |
| Scatter | Pays anywhere: 3 / 4 / 5 scatters pay 2× / 10× / 50× the total stake and award 10 / 15 / 20 free spins. |
| Jackpot (property deed with crown) | 3 / 4 / 5 anywhere start the Grand Tour with 6 / 8 / 10 rolls. |
| Community Chest | 3 / 4 / 5 anywhere open 3 / 4 / 5 of 12 chests. |
| Chance | 3 / 4 / 5 anywhere turn 1 / 2 / 3 of 6 cards. |
| Houses | Pays as a normal symbol. During free spins each House adds a house to the next plot in the portfolio. |

Special symbols are never substituted by the wild and they break a payline run.

## Paylines

```
 1: M M M M M
 2: T T T T T
 3: B B B B B
 4: T M B M T
 5: B M T M B
 6: T T M B B
 7: B B M T T
 8: M T T T M
 9: M B B B M
10: T M M M T
11: B M M M B
12: M T M B M
13: M B M T M
14: T M T M T
15: B M B M B
16: M M T M M
17: M M B M M
18: T T B T T
19: B B T B B
20: T B B B T
21: B T T T B
22: M T B T M
23: M B T B M
24: T B T B T
25: B T B T B
```

T = top row, M = middle row, B = bottom row, listed reel 1 to reel 5.

## Free spins

* 10, 15 or 20 spins at the stake that triggered them. Three or more scatters during the feature add
  5 / 8 / 12 spins, up to 60 in total.
* Property portfolio: Old Kent Road, Whitechapel Road, Regent Street, Oxford Street, Bond Street, Park Lane, Mayfair. Four houses build a hotel and each hotel adds 1 to the
  win multiplier (the multiplier starts at ×1).
* Completing a colour group pays a bonus: brown 10× stake, green 40× stake, dblue 150× stake.
* Free spins use their own reel strips (see docs/TECHNICAL.md).

## Grand Tour

A 40-square board. Rewards are multiples of the total stake and of the tour multiplier (capped at 10×).

| Colour group | Base reward | Complete-set bonus |
| --- | --- | --- |
| Brown | 1× | 5× |
| Light blue | 2× | 8× |
| Pink | 3× | 10× |
| Orange | 4× | 12× |
| Red | 5× | 15× |
| Yellow | 6× | 20× |
| Green | 8× | 30× |
| Dark blue | 12× | 50× |

## Jackpots

Each time the token lands on a jackpot square there is a fixed chance of winning that jackpot.

| Jackpot | Square | Value | Chance per landing |
| --- | --- | --- | --- |
| MINI | Old Kent Road | 20× stake | 25.0% |
| MINOR | Regent Street | 100× stake | 10.0% |
| MAJOR | Park Lane | 500× stake | 4.0% |
| GRAND | Mayfair | 2500× stake | 1.5% |

At the default £10 stake: Mini £200.00, Minor £1,000.00, Major £5,000.00, Grand £25,000.00. Jackpot amounts scale with the stake and are fixed
multiples, not progressive pools: nothing accumulates between spins.

## Community Chest prizes

| Prize | Weight |
| --- | --- |
| 1× stake | 30 |
| 2× stake | 24 |
| 3× stake | 18 |
| 5× stake | 12 |
| 8× stake | 8 |
| 12× stake | 5 |
| 20× stake | 2 |
| 50× stake | 1 |
| Double everything collected so far | 4 |

## Chance cards

| Card | Weight |
| --- | --- |
| 3× stake: Bank pays you a dividend | 30 |
| 5× stake: You win a crossword competition | 25 |
| 10× stake: Your building loan matures | 18 |
| 20× stake: Sale of stock | 10 |
| 50× stake: Bank error in your favour | 3 |
| Advance to GO: a five-roll Grand Tour | 3 |
| Grand Opera night: six free spins | 2 |

## OVERDRIVE (optional extra stake)

OVERDRIVE is off on every load. When it is on, each paid spin costs the base stake plus an extra stake of 100% of it.
The base reels, base pays and base features are not changed. Prizes below are multiples of the OVERDRIVE (extra) stake.

| Overlays on one spin | What happens |
| --- | --- |
| 0, 1 or 2 | Nothing extra |
| 3 | Surge: 0.5× the OVERDRIVE stake |
| 4 | Surge: 4× the OVERDRIVE stake |
| 5 | OVERDRIVE: POWER GRID |

Each reel has an independent 35% chance of an overlay.

### Power Grid

5 reactors of 5 segments each. You start with 3 pulses; a pulse that charges anything restores 3. At most 12 pulses.

| Pulse outcome (per open reactor) | Weight (of 1000) | Segments |
| --- | --- | --- |
| none | 640 | 0 |
| one | 150 | 1 |
| two | 30 | 2 |
| cash | 110 | 1 |
| mult | 70 | 1 |

* Cash awards: 1× (weight 30), 2× (weight 25), 3× (weight 18), 5× (weight 12), 10× (weight 8), 20× (weight 4), 50× (weight 2), 100× (weight 1).
* Multiplier steps: +1 (weight 55), +2 (weight 30), +3 (weight 15).
* A full reactor pays its cash × (1 + multiplier steps) plus a core bonus of 12×. A reactor that is not full pays its cash only.
* All 5 reactors full adds 1150×. Power Grid pays at most 5000× the OVERDRIVE stake.
* Free spins and Power Grid rounds take no extra stake.

Exact and simulated return figures are in [OVERDRIVE.md](OVERDRIVE.md).

## Limits

* Stakes: £1, £2, £5, £10, £20, £25, £50, £100, £250, £500.
* Maximum win for one paid spin including every feature it starts: 10,000× the stake.
