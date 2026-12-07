/**
 * The other titles in the lobby. They are artwork only: none of them can be opened. Names are invented for this
 * demonstration and are not taken from any real product or operator.
 */
export type ArtKey =
  | 'roulette'
  | 'cards'
  | 'gems'
  | 'sevens'
  | 'wheel'
  | 'dice'
  | 'reels'
  | 'coins'
  | 'lanterns'
  | 'cherries'
  | 'planet'
  | 'chest'
  | 'horseshoe'
  | 'crown'
  | 'chips';
export type Tag = 'HOT' | 'NEW' | 'JACKPOT' | 'LIVE' | 'EXCLUSIVE';

export interface Tile {
  id: string;
  name: string;
  kind: 'Slot' | 'Table' | 'Live';
  art: ArtKey;
  /** Three background colours for the tile (top glow, middle, base). */
  c: [string, string, string];
  tag?: Tag;
  variant?: string;
}

const t = (id: string, name: string, kind: Tile['kind'], art: ArtKey, c: Tile['c'], tag?: Tag, variant?: string): Tile => ({
  id,
  name,
  kind,
  art,
  c,
  tag,
  variant,
});

export const HOT: Tile[] = [
  t('midnight-roulette', 'Midnight Roulette', 'Table', 'roulette', ['#7a1cff', '#2a0a6b', '#0a0422'], 'HOT'),
  t('diamond-rush', 'Diamond Rush', 'Slot', 'gems', ['#19c8ff', '#0b4fa8', '#05163a'], 'NEW'),
  t('lucky-sevens', 'Lucky Sevens Deluxe', 'Slot', 'sevens', ['#ff3d5a', '#8a0f2c', '#1d0410']),
  t('mega-wheel', 'Mega Wheel Fortune', 'Live', 'wheel', ['#ffb020', '#b3380f', '#2a0a06'], 'LIVE'),
  t('royal-blackjack', 'Royal Blackjack', 'Table', 'cards', ['#14c27a', '#0a5a3a', '#03150f'], 'HOT'),
  t('gold-rush', 'Gold Rush Express', 'Slot', 'coins', ['#ffcf4a', '#a8620d', '#2a1403'], 'JACKPOT'),
  t('lightning-dice', 'Lightning Dice', 'Live', 'dice', ['#ffe53d', '#7a38ff', '#150a3a'], 'LIVE', 'lightning'),
  t('ruby-reels', 'Ruby Reels', 'Slot', 'reels', ['#ff2d95', '#7a0f58', '#1d0418']),
  t('jackpot-palace', 'Jackpot Palace', 'Slot', 'crown', ['#ffd35a', '#7a2bd6', '#1a0a3a'], 'JACKPOT'),
  t('cherry-blast', 'Cherry Blast', 'Slot', 'cherries', ['#ff5a5a', '#9a1030', '#25040d'], 'NEW'),
];

export const SLOTS: Tile[] = [
  t('lucky-lanterns', 'Lucky Lanterns', 'Slot', 'lanterns', ['#ff4a3a', '#8a1208', '#220603'], 'EXCLUSIVE'),
  t('cosmic-cash', 'Cosmic Cash', 'Slot', 'planet', ['#a05cff', '#3a1a9a', '#0a0630'], 'NEW'),
  t('treasure-tides', 'Treasure Tides', 'Slot', 'chest', ['#19d0c0', '#0a5a6b', '#03161c']),
  t('wild-west-wins', 'Wild West Wins', 'Slot', 'horseshoe', ['#ff9a3a', '#8a3a0a', '#220e03'], 'HOT'),
  t('emerald-cascade', 'Emerald Cascade', 'Slot', 'gems', ['#2ee59d', '#0a6b45', '#03180f'], undefined, 'green'),
  t('fortune-frenzy', 'Fortune Frenzy', 'Slot', 'coins', ['#ff6ac8', '#8a1a7a', '#1d0422'], 'JACKPOT', 'pink'),
];

export const TABLES: Tile[] = [
  t('neon-craps', 'Neon Craps', 'Table', 'dice', ['#19e3ff', '#0a5a8a', '#03121f'], 'NEW', 'craps'),
  t('baccarat-royale', 'Baccarat Royale', 'Table', 'cards', ['#ff3d6a', '#7a0f30', '#1d040c'], undefined, 'baccarat'),
  t('poker-night', 'Poker Night', 'Table', 'chips', ['#8a5cff', '#3a1a8a', '#0a0522'], 'HOT'),
  t('european-roulette', 'European Roulette', 'Table', 'roulette', ['#14c27a', '#0a5a3a', '#03150f'], undefined, 'green'),
  t('high-roller-bj', 'High Roller Blackjack', 'Table', 'chips', ['#ffcf4a', '#8a5a0a', '#221303'], 'EXCLUSIVE', 'gold'),
  t('three-card-showdown', 'Three Card Showdown', 'Table', 'cards', ['#19b0ff', '#0a3a8a', '#030a22'], undefined, 'three'),
];

export const LIVE: Tile[] = [
  t('live-roulette', 'Live Roulette Studio', 'Live', 'roulette', ['#ff2d4a', '#6b0a1c', '#1d0308'], 'LIVE', 'red'),
  t('live-baccarat', 'Live Baccarat Lounge', 'Live', 'cards', ['#ffd35a', '#7a4a0a', '#201003'], 'LIVE', 'baccarat'),
  t('wheel-of-riches', 'Wheel of Riches', 'Live', 'wheel', ['#ff6ac8', '#5a1aa8', '#12062a'], 'LIVE', 'pink'),
  t('thunder-dice', 'Thunder Dice', 'Live', 'dice', ['#19e3ff', '#2a2ab8', '#0a0a2a'], 'LIVE', 'lightning'),
];

export const JACKPOTS = [
  { id: 'mini', label: 'MINI', start: 1284.5, c: '#4cc3ff' },
  { id: 'minor', label: 'MINOR', start: 12973.1, c: '#19e3c0' },
  { id: 'major', label: 'MAJOR', start: 84206.75, c: '#a56bff' },
  { id: 'grand', label: 'GRAND', start: 1274355.2, c: '#ff4ab8' },
];

export const WINNERS = [
  ['Player 4821', 'Midnight Roulette', '£12,450'],
  ['Player 0377', 'Diamond Rush', '£3,280'],
  ['Player 9915', 'Gold Rush Express', '£48,900'],
  ['Player 2604', 'Royal Blackjack', '£1,750'],
  ['Player 7132', 'Mega Wheel Fortune', '£22,400'],
  ['Player 5589', 'Lucky Sevens Deluxe', '£6,115'],
  ['Player 1043', 'Jackpot Palace', '£131,200'],
  ['Player 8266', 'Lightning Dice', '£9,840'],
] as const;
