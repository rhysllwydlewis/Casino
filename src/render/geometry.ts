import { REELS, ROWS } from '../engine/config';

/** Reel geometry in design pixels. The Pixi stage is scaled as a whole, so everything that is aligned to a reel uses these. */
export const CELL = 172;
export const GAP = 10;
export const PAD = 14;
export const DESIGN_W = PAD * 2 + REELS * CELL + (REELS - 1) * GAP;
export const DESIGN_H = PAD * 2 + ROWS * CELL;
export const REEL_H = ROWS * CELL;
