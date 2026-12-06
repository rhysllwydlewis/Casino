# Simulation results

These figures come from the real game engine (`src/engine`), run with no rendering and a seeded generator
(sfc32), so every number below can be reproduced exactly:

```bash
npm run report -- --spins=50000000 --seed=20260101 --checks=4 --check-spins=10000000
npm run sim -- --spins=1000000 --seed=20260101     # quick run, prints the same report
```

Developer test scenarios are never used: every simulated spin is a normal random paid spin. Nothing in the
engine reads the player's balance, history or stake, so there is no adaptive behaviour to simulate.

## Exact analysis of the base game

The line and scatter return of the base game is computed analytically from the reel strips (every payline has the
same per-reel marginal distribution, so line RTP is the expectation for one line times 25 lines divided by 25).

| Component | Exact |
| --- | --- |
| Line wins | 52.9960% |
| Scatter pays | 1.2824% |
| Base game total | 54.2784% |

Trigger probabilities per spin (three or more symbols anywhere):

| Symbol | Probability | One in |
| --- | --- | --- |
| SCATTER | 0.5359% | 186.6 |
| JACKPOT | 0.3766% | 265.6 |
| CHEST | 0.3766% | 265.6 |
| CHANCE | 0.3766% | 265.6 |

The bonus features (free spins, Grand Tour, chests, chance cards, jackpots) are made of many random steps, so
their return is measured by simulation below.

## Headline simulation

```
Simulated spins:        50,000,000   (seed 20260101)
Total staked:           500,000,000 (fictional GBP)
Total returned:         481,232,520.5 (fictional GBP)
Observed RTP:           96.247%  (95% CI +/- 0.237%)
Volatility (SD of per-spin return multiple): 8.53
Average payout per spin: 0.9625x stake
Hit frequency (any base pay): 26.19%  (1 in 3.8)
Line-win frequency:     25.70%
Return >= stake:        14.57%
Maximum observed win:   2672.0x stake   (cap 0 rounds)

RTP by component (ordinary reel outcomes separated from bonus features):
  Line wins (base)                 53.051%
  Scatter pays (base)              1.289%
  Free spins (all)                 19.334%
  Grand Tour (excl. jackpots)      11.711%
  Jackpots (inside Grand Tour)     3.014%
  Community Chest                  4.641%
  Chance cards                     3.208%
  Base game subtotal               54.340%
  Bonus features subtotal          41.906%

Exact base-game figures (analytic, no simulation error):
  Line RTP 52.996%   Scatter RTP 1.282%
  P(3+): scatter 0.5359%  jackpot symbol 0.3766%  chest 0.3766%  chance 0.3766%

Feature frequencies (observed):
  Free spins (from reels)  1 in 186.1   retriggers 12791, avg spins played 10.4
  Grand Tour               1 in 266.7
  Community Chest          1 in 265.5
  Chance cards             1 in 264.5
  Any bonus feature        1 in 60.0
  Mini  jackpot (20x)   1 in 12065.6   (4144 hits)
  Minor jackpot (100x)   1 in 18315.0   (2730 hits)
  Major jackpot (500x)   1 in 65616.8   (762 hits)
  Grand jackpot (2500x)   1 in 162337.7   (308 hits)

Distribution of results (return as multiple of stake):
  No win                       72.884%   36,441,948
  0 - 1x (partial return)      13.861%   6,930,576
  1x - 2x                       6.020%   3,009,944
  2x - 5x                       3.386%   1,693,245
  5x - 10x                      2.082%   1,041,070
  10x - 25x                     1.101%   550,404
  25x - 50x                     0.482%   241,232
  50x - 100x                    0.142%   71,070
  100x - 500x                   0.039%   19,267
  500x - 1000x                  0.002%   912
  1000x+                        0.001%   332
```

## Independent seeds

| Seed | Spins | RTP | 95% interval | Hit frequency | Largest win |
| --- | --- | --- | --- | --- | --- |
| 8919 | 10,000,000 | 96.708% | ±0.573% | 26.20% | 2639× |
| 16838 | 10,000,000 | 96.243% | ±0.536% | 26.21% | 2642× |
| 24757 | 10,000,000 | 96.365% | ±0.550% | 26.19% | 2666× |
| 32676 | 10,000,000 | 96.680% | ±0.535% | 26.18% | 2592× |

All runs agree with the headline figure within their stated uncertainty. The game's theoretical return is
about 96%.
