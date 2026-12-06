/**
 * Game configuration: everything the mathematics depends on lives in this file.
 * Nothing here is adjusted at runtime in response to player behaviour.
 *
 * All money is integer pence. Pays are expressed as multiples of the line bet (line wins) or of the total
 * bet (scatter pays and feature prizes).
 */

export const REELS = 5;
export const ROWS = 3;

export const SYMBOL_IDS = [
  'TEN',
  'JACK',
  'QUEEN',
  'KING',
  'ACE',
  'HOUSES',
  'TRAIN',
  'CAR',
  'DEED_PL',
  'DEED_MF',
  'HAT',
  'KEY',
  'VAULT',
  'HOTEL',
  'TYCOON',
  'WILD',
  'SCATTER',
  'CHANCE',
  'CHEST',
  'JACKPOT',
] as const;
export type SymbolId = (typeof SYMBOL_IDS)[number];

export type SymbolTier = 'low' | 'premium' | 'special';
export const SYMBOL_INFO: Record<SymbolId, { name: string; tier: SymbolTier }> = {
  TEN: { name: 'Ten', tier: 'low' },
  JACK: { name: 'Jack', tier: 'low' },
  QUEEN: { name: 'Queen', tier: 'low' },
  KING: { name: 'King', tier: 'low' },
  ACE: { name: 'Ace', tier: 'low' },
  HOUSES: { name: 'Green Houses', tier: 'premium' },
  TRAIN: { name: 'Steam Locomotive', tier: 'premium' },
  CAR: { name: 'Vintage Motorcar', tier: 'premium' },
  DEED_PL: { name: 'Park Lane Deed', tier: 'premium' },
  DEED_MF: { name: 'Mayfair Deed', tier: 'premium' },
  HAT: { name: 'Golden Top Hat', tier: 'premium' },
  KEY: { name: 'Diamond Key', tier: 'premium' },
  VAULT: { name: 'Bank Vault', tier: 'premium' },
  HOTEL: { name: 'Grand Hotel', tier: 'premium' },
  TYCOON: { name: 'The Tycoon', tier: 'premium' },
  WILD: { name: 'Wild', tier: 'special' },
  SCATTER: { name: 'Scatter', tier: 'special' },
  CHANCE: { name: 'Chance', tier: 'special' },
  CHEST: { name: 'Community Chest', tier: 'special' },
  JACKPOT: { name: 'Jackpot', tier: 'special' },
};

/** Symbols that can be substituted by WILD and that pay on lines. */
export const PAYING_SYMBOLS: SymbolId[] = SYMBOL_IDS.filter((s) => SYMBOL_INFO[s].tier !== 'special');
/** Special symbols: they never pay on lines, they break lines, and WILD never substitutes for them. */
export const SPECIAL_NON_SUB: SymbolId[] = ['SCATTER', 'CHANCE', 'CHEST', 'JACKPOT'];

/** 25 fixed paylines; each entry is the row (0 = top) used on each reel. */
export const PAYLINES: readonly (readonly number[])[] = [
  [1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0],
  [2, 2, 2, 2, 2],
  [0, 1, 2, 1, 0],
  [2, 1, 0, 1, 2],
  [0, 0, 1, 2, 2],
  [2, 2, 1, 0, 0],
  [1, 0, 0, 0, 1],
  [1, 2, 2, 2, 1],
  [0, 1, 1, 1, 0],
  [2, 1, 1, 1, 2],
  [1, 0, 1, 2, 1],
  [1, 2, 1, 0, 1],
  [0, 1, 0, 1, 0],
  [2, 1, 2, 1, 2],
  [1, 1, 0, 1, 1],
  [1, 1, 2, 1, 1],
  [0, 0, 2, 0, 0],
  [2, 2, 0, 2, 2],
  [0, 2, 2, 2, 0],
  [2, 0, 0, 0, 2],
  [1, 0, 2, 0, 1],
  [1, 2, 0, 2, 1],
  [0, 2, 0, 2, 0],
  [2, 0, 2, 0, 2],
];
export const LINE_COUNT = PAYLINES.length;

/** Line pays for 3, 4 and 5 of a kind, in multiples of the line bet (total bet / 25). */
export const PAYTABLE: Partial<Record<SymbolId, readonly [number, number, number]>> = {
  TEN: [10, 30, 150],
  JACK: [10, 30, 150],
  QUEEN: [15, 40, 200],
  KING: [15, 50, 250],
  ACE: [20, 70, 350],
  HOUSES: [25, 80, 400],
  TRAIN: [30, 100, 500],
  CAR: [40, 130, 650],
  DEED_PL: [50, 160, 800],
  DEED_MF: [50, 180, 900],
  HAT: [80, 270, 1300],
  KEY: [100, 400, 2000],
  VAULT: [140, 550, 2750],
  HOTEL: [160, 800, 4000],
  TYCOON: [250, 1250, 6000],
};

/** Scatter pays anywhere on the grid, in multiples of the TOTAL bet. */
export const SCATTER_PAY: Record<number, number> = { 3: 2, 4: 10, 5: 50 };

export const FREE_SPINS_AWARD: Record<number, number> = { 3: 10, 4: 15, 5: 20 };
export const FREE_SPINS_RETRIGGER: Record<number, number> = { 3: 5, 4: 8, 5: 12 };
export const MAX_FREE_SPINS = 60;

/** Grand Tour rolls awarded by 3 / 4 / 5 JACKPOT symbols. */
export const TOUR_ROLLS: Record<number, number> = { 3: 6, 4: 8, 5: 10 };
export const MAX_TOUR_ROLLS = 20;
export const MAX_TOUR_MULTIPLIER = 10;

/** Number of CHANCE cards the player may turn over (3 / 4 / 5 symbols). */
export const CHANCE_PICKS: Record<number, number> = { 3: 1, 4: 2, 5: 3 };
/** Number of Community Chest vaults the player opens (3 / 4 / 5 symbols). */
export const CHEST_PICKS: Record<number, number> = { 3: 3, 4: 4, 5: 5 };
export const CHEST_COUNT = 12;
export const CHANCE_CARD_COUNT = 6;

/** Maximum total return from one paid spin (including all of its features), in multiples of the total bet. */
export const MAX_WIN_MULT = 10000;

export const STAKES = [100, 200, 500, 1000, 2000, 2500, 5000, 10000, 25000, 50000] as const;
export const DEFAULT_STAKE_INDEX = 3;
export const START_BALANCE = 1_000_000;

export type JackpotLevel = 'MINI' | 'MINOR' | 'MAJOR' | 'GRAND';
export const JACKPOT_LEVELS: JackpotLevel[] = ['MINI', 'MINOR', 'MAJOR', 'GRAND'];
export const JACKPOTS: Record<
  JackpotLevel,
  { label: string; property: string; square: number; mult: number; drawChance: number }
> = {
  MINI: { label: 'Mini', property: 'Old Kent Road', square: 1, mult: 20, drawChance: 0.25 },
  MINOR: { label: 'Minor', property: 'Regent Street', square: 31, mult: 100, drawChance: 0.1 },
  MAJOR: { label: 'Major', property: 'Park Lane', square: 37, mult: 500, drawChance: 0.04 },
  GRAND: { label: 'Grand', property: 'Mayfair', square: 39, mult: 2500, drawChance: 0.015 },
};

// ---------------------------------------------------------------------------------------------------------
// Reel strips. Each table gives the number of times a symbol appears on reel 1..5. The strip builder places
// the symbols evenly and deterministically, so the explicit strips are stable between runs and builds.
// ---------------------------------------------------------------------------------------------------------
export type StripCounts = Partial<Record<SymbolId, readonly [number, number, number, number, number]>>;

export const BASE_COUNTS: StripCounts = {
  TEN: [8, 8, 8, 8, 8],
  JACK: [8, 8, 8, 8, 8],
  QUEEN: [7, 7, 7, 7, 7],
  KING: [6, 6, 6, 6, 6],
  ACE: [6, 6, 6, 6, 6],
  HOUSES: [4, 4, 4, 4, 4],
  TRAIN: [3, 3, 3, 3, 3],
  CAR: [3, 3, 3, 3, 3],
  DEED_PL: [3, 3, 3, 3, 3],
  DEED_MF: [3, 3, 3, 3, 3],
  HAT: [3, 2, 3, 2, 3],
  KEY: [2, 2, 2, 2, 2],
  VAULT: [2, 2, 2, 2, 2],
  HOTEL: [2, 2, 2, 2, 2],
  TYCOON: [1, 2, 1, 2, 1],
  WILD: [0, 4, 4, 4, 0],
  SCATTER: [2, 2, 2, 2, 2],
  CHANCE: [1, 2, 2, 2, 2],
  CHEST: [1, 2, 2, 2, 2],
  JACKPOT: [1, 2, 2, 2, 2],
};

export const FREE_COUNTS: StripCounts = {
  TEN: [5, 5, 5, 5, 5],
  JACK: [5, 5, 5, 5, 5],
  QUEEN: [5, 5, 5, 5, 5],
  KING: [5, 5, 5, 5, 5],
  ACE: [5, 5, 5, 5, 5],
  HOUSES: [5, 5, 5, 5, 5],
  TRAIN: [4, 4, 4, 4, 4],
  CAR: [4, 4, 4, 4, 4],
  DEED_PL: [3, 3, 3, 3, 3],
  DEED_MF: [3, 3, 3, 3, 3],
  HAT: [3, 3, 3, 3, 3],
  KEY: [2, 2, 2, 2, 2],
  VAULT: [2, 2, 2, 2, 2],
  HOTEL: [2, 2, 2, 2, 2],
  TYCOON: [2, 2, 2, 2, 2],
  WILD: [0, 4, 4, 4, 0],
  SCATTER: [2, 1, 2, 1, 2],
};
