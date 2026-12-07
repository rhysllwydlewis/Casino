# Rules

MONOPOLY: Grand Fortune is an unofficial, non-affiliated demonstration with **fictional credit only**. There is no
real money, no deposit, no withdrawal and no prize of any kind. The balance starts at £10,000 each time the page loads.

## Basics

* 5 reels × 3 rows, **25 paylines**, always active. The stake is the total for all lines.
* Stakes: £1, £2, £5, £10, £20, £25, £50, £100, £250, £500. The default is £10. The stake cannot be changed while a
  round is running.
* A **session reminder** appears between rounds every 60 minutes by default (Settings: off, 15, 30 or 60 minutes). It shows
  the time played, the rounds, the total staked and returned and the net result, and it stops autoplay.
* Wins pay left to right on adjacent reels, starting on reel 1. Three, four or five of a kind pay. The highest win on
  each line is paid and different lines are added together.
* **Wild** appears on reels 2, 3 and 4 and substitutes for every paying symbol. It does not substitute for the
  special symbols (Scatter, Jackpot, Community Chest, Chance), which also break a line.
* **Quick** mode shortens the reel animation and the win presentation. It never changes an outcome.
* The reels can be stopped early by pressing the button while they turn. The result was decided before they started.

## Reading a result

The message under the reels is honest about what happened to your balance:

| Message | Meaning |
| --- | --- |
| NET WIN | The round paid more than the stake. |
| STAKE RETURNED | The round paid exactly the stake. |
| PARTIAL RETURN | The round paid something, but less than the stake. Your balance still went down. |
| NO WIN | Nothing was paid. |

Session net (stakes against returns for normal rounds) is always shown next to the balance.

## Features

### Free spins
3, 4 or 5 scatters award 10, 15 or 20 free spins at the stake that triggered them. Three or more scatters during
the feature add 5, 8 or 12 spins (60 spins at most). Each House symbol on the reels adds a house to the next plot of
your seven-plot property portfolio. Four houses make a hotel, and every hotel adds one to the win multiplier.
Completing the brown, green or dark-blue group pays a bonus of 10×, 40× or 150× the stake.

### The Grand Tour
3, 4 or 5 Jackpot symbols open a 3D board with 6, 8 or 10 dice rolls. Land on a property to acquire it and collect a
reward. Landing on a property you own builds a house, then a hotel. Owning a full colour group pays a set bonus.
Railways pay more for each one you own, utilities pay by the dice, Free Parking collects a pot, and passing or landing
on GO pays salary. Chance and Community Chest squares draw a card (cash, a multiplier boost, another turn, or a move).
Jail has no penalty. The tour multiplier is capped at 10×.

### Jackpots
Four jackpots are won on the Grand Tour board. Each time the token lands on a jackpot square there is a fixed chance
of winning that jackpot:

| Jackpot | Square | Prize | Chance per landing |
| --- | --- | --- | --- |
| MINI | Old Kent Road | 20× stake | 25% |
| MINOR | Regent Street | 100× stake | 10% |
| MAJOR | Park Lane | 500× stake | 4% |
| GRAND | Mayfair | 2,500× stake | 1.5% |

These are fixed multiples of the stake, shown on the jackpot bar for the stake you have chosen. They are not
progressive pools and nothing is adjusted by how you have played.

### Community Chest
3, 4 or 5 Chest symbols open 3, 4 or 5 of twelve chests. The chests are filled before you choose, so the one you
click never changes your prizes. A DOUBLE doubles everything you have collected so far.

### Chance
3, 4 or 5 Chance symbols turn over 1, 2 or 3 of six cards. Cards can pay cash, start a five-roll Grand Tour or award
six free spins.

### Maximum win
The total from one paid spin, including every feature it starts, is limited to 10,000× the stake.

### OVERDRIVE (optional)
OVERDRIVE is a switch beside the spin button. It is **off every time the page loads** and is never switched on for you.
It can be changed only when the game is completely idle: not while the reels turn, a win is shown, or free spins, the
Grand Tour, a chest, a card, a jackpot or Power Grid is running. The **O** key does the same as the switch.

* **Cost.** With OVERDRIVE on, each paid spin costs the base stake plus an equal extra stake. The screen shows base,
  OVERDRIVE and total. The total is taken once. If the balance covers the base stake but not the total, the spin is
  refused with a message and nothing is taken.
* **What the base stake pays.** Reel strips, paylines, pays and base features are exactly the same as with OVERDRIVE
  off. Base wins are worked out from the base stake only.
* **Reel overlays.** After each paid spin, every reel independently has a 35% chance of an overlay. The result is
  decided before the reels turn. The overlays never change a symbol or a pay.
* **Surge.** Three overlays pay 0.5× the OVERDRIVE stake. Four overlays pay 4× the OVERDRIVE stake.
* **OVERDRIVE: POWER GRID.** Five overlays (about one spin in 190) start a feature with five reactors. Press
  **Charge grid** (or Space or Enter) for each pulse. Cash awards, multipliers and full reactors are shown as they are
  won. A full reactor pays its cash × (1 + multiplier steps) plus a core bonus. All five full pays a full-grid award.
  Power Grid pays at most 5,000× the OVERDRIVE stake. The result screen lists every reactor.
* **Free spins and Power Grid** take no extra stake. Free spins are played at the base stake.
* **Honest results.** The message compares what was paid with the **total** stake. A round can pay something and still
  be a net loss, and it is called a partial return, not a win.
* Session figures use the real total stake. Reset demo cancels everything and leaves OVERDRIVE off.

The exact mathematics and simulation results are in [OVERDRIVE.md](OVERDRIVE.md).

## Fairness

* Every outcome comes from a cryptographic random number generator (`crypto.getRandomValues`) and fixed reel strips
  and weights. The result is decided before the animation begins.
* Odds do not depend on balance, stake, previous results or time.
* Theoretical return to player is about 96%, the same at every stake. See [SIMULATION.md](SIMULATION.md).
* With OVERDRIVE on, the combined return on the total stake is also about 96%. See [OVERDRIVE.md](OVERDRIVE.md).
* Developer test rounds are labelled and excluded from all statistics.

## Reset

The reset button restores the £10,000 balance, clears session figures and cancels any animation or bonus game that is
in progress. Refreshing the page does the same.
