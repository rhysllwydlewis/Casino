import { OD_STAKE_PERCENT } from './config';

/** Extra OVERDRIVE stake in pence for a base stake in pence. Rounded once. */
export function overdriveStake(base: number): number {
  return Math.round((base * OD_STAKE_PERCENT) / 100);
}

export interface StakeBreakdown {
  base: number;
  overdrive: number;
  total: number;
}

/** The three amounts shown to the player before a spin. With OVERDRIVE off the extra stake is zero. */
export function stakeBreakdown(base: number, overdriveOn: boolean): StakeBreakdown {
  const overdrive = overdriveOn ? overdriveStake(base) : 0;
  return { base, overdrive, total: base + overdrive };
}
