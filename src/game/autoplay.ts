/** Autoplay rules. Pure, so they are unit-tested without a browser. Money is in pence, as everywhere else. */
export interface AutoConfig {
  /** Spins to play; 0 means until stopped. */
  spins: number;
  stopOnFeature: boolean;
  /** Stop after a single round that wins at least this many times the stake; 0 turns it off. */
  stopOnWinX: number;
  /** Stop once the balance has fallen this far below where autoplay started; 0 turns it off. */
  lossLimit: number;
}

export const DEFAULT_AUTO: AutoConfig = { spins: 0, stopOnFeature: true, stopOnWinX: 50, lossLimit: 0 };
export const AUTO_SPIN_CHOICES = [10, 25, 50, 100, 0] as const;
export const AUTO_WIN_CHOICES = [0, 10, 25, 50, 100] as const;
export const AUTO_LOSS_CHOICES = [0, 10_000, 50_000, 100_000, 250_000] as const;

export interface AutoRound {
  totalWin: number;
  stake: number;
  featureCount: number;
  capped: boolean;
}

export interface AutoContext {
  /** Rounds played in this autoplay run, including the one that just finished. */
  played: number;
  balance: number;
  startBalance: number;
  canAffordNext: boolean;
}

/** Returns why autoplay should stop after this round, or null to carry on. */
export function shouldStopAuto(cfg: AutoConfig, round: AutoRound, ctx: AutoContext): string | null {
  if (round.capped) return 'Autoplay stopped: maximum win reached';
  if (cfg.stopOnFeature && round.featureCount > 0) return 'Autoplay stopped: feature played';
  if (cfg.stopOnWinX > 0 && round.totalWin >= round.stake * cfg.stopOnWinX) return 'Autoplay stopped: big win';
  if (cfg.lossLimit > 0 && ctx.startBalance - ctx.balance >= cfg.lossLimit) return 'Autoplay stopped: loss limit reached';
  if (!ctx.canAffordNext) return 'Autoplay stopped: balance too low';
  if (cfg.spins > 0 && ctx.played >= cfg.spins) return 'Autoplay finished';
  return null;
}
