/** The 40 squares of the Grand Tour board. Names are generic London places; this is an unofficial fan demo. */
export type GroupId = 'BROWN' | 'LBLUE' | 'PINK' | 'ORANGE' | 'RED' | 'YELLOW' | 'GREEN' | 'DBLUE';
export type SquareKind =
  | 'go'
  | 'property'
  | 'rail'
  | 'utility'
  | 'chance'
  | 'chest'
  | 'tax'
  | 'jail'
  | 'parking'
  | 'gotojail';

export interface Square {
  index: number;
  kind: SquareKind;
  name: string;
  group?: GroupId;
}

export interface GroupInfo {
  id: GroupId;
  name: string;
  colour: string;
  /** Base reward (× total bet) for acquiring a property in the group. */
  base: number;
  /** Bonus (× total bet, × tour multiplier) for owning every property in the group. */
  setBonus: number;
}

export const GROUPS: Record<GroupId, GroupInfo> = {
  BROWN: { id: 'BROWN', name: 'Brown', colour: '#7b4a2b', base: 1, setBonus: 5 },
  LBLUE: { id: 'LBLUE', name: 'Light blue', colour: '#8fd0ea', base: 2, setBonus: 8 },
  PINK: { id: 'PINK', name: 'Pink', colour: '#d9588f', base: 3, setBonus: 10 },
  ORANGE: { id: 'ORANGE', name: 'Orange', colour: '#e8812b', base: 4, setBonus: 12 },
  RED: { id: 'RED', name: 'Red', colour: '#c4262e', base: 5, setBonus: 15 },
  YELLOW: { id: 'YELLOW', name: 'Yellow', colour: '#f0d02d', base: 6, setBonus: 20 },
  GREEN: { id: 'GREEN', name: 'Green', colour: '#1f9a5a', base: 8, setBonus: 30 },
  DBLUE: { id: 'DBLUE', name: 'Dark blue', colour: '#1f3f9a', base: 12, setBonus: 50 },
};

const p = (index: number, name: string, group: GroupId): Square => ({ index, kind: 'property', name, group });

export const SQUARES: Square[] = [
  { index: 0, kind: 'go', name: 'GO' },
  p(1, 'Old Kent Road', 'BROWN'),
  { index: 2, kind: 'chest', name: 'Community Chest' },
  p(3, 'Whitechapel Road', 'BROWN'),
  { index: 4, kind: 'tax', name: 'Income Tax' },
  { index: 5, kind: 'rail', name: "King's Cross Station" },
  p(6, 'The Angel Islington', 'LBLUE'),
  { index: 7, kind: 'chance', name: 'Chance' },
  p(8, 'Euston Road', 'LBLUE'),
  p(9, 'Pentonville Road', 'LBLUE'),
  { index: 10, kind: 'jail', name: 'Jail / Just Visiting' },
  p(11, 'Pall Mall', 'PINK'),
  { index: 12, kind: 'utility', name: 'Electric Company' },
  p(13, 'Whitehall', 'PINK'),
  p(14, 'Northumberland Avenue', 'PINK'),
  { index: 15, kind: 'rail', name: 'Marylebone Station' },
  p(16, 'Bow Street', 'ORANGE'),
  { index: 17, kind: 'chest', name: 'Community Chest' },
  p(18, 'Marlborough Street', 'ORANGE'),
  p(19, 'Vine Street', 'ORANGE'),
  { index: 20, kind: 'parking', name: 'Free Parking' },
  p(21, 'Strand', 'RED'),
  { index: 22, kind: 'chance', name: 'Chance' },
  p(23, 'Fleet Street', 'RED'),
  p(24, 'Trafalgar Square', 'RED'),
  { index: 25, kind: 'rail', name: 'Fenchurch Street Station' },
  p(26, 'Leicester Square', 'YELLOW'),
  p(27, 'Coventry Street', 'YELLOW'),
  { index: 28, kind: 'utility', name: 'Water Works' },
  p(29, 'Piccadilly', 'YELLOW'),
  { index: 30, kind: 'gotojail', name: 'Go To Jail' },
  p(31, 'Regent Street', 'GREEN'),
  p(32, 'Oxford Street', 'GREEN'),
  { index: 33, kind: 'chest', name: 'Community Chest' },
  p(34, 'Bond Street', 'GREEN'),
  { index: 35, kind: 'rail', name: 'Liverpool Street Station' },
  { index: 36, kind: 'chance', name: 'Chance' },
  p(37, 'Park Lane', 'DBLUE'),
  { index: 38, kind: 'tax', name: 'Super Tax' },
  p(39, 'Mayfair', 'DBLUE'),
];

export const BOARD_SIZE = SQUARES.length;
export const JAIL_SQUARE = 10;

export const GROUP_MEMBERS: Record<GroupId, number[]> = (() => {
  const m = {} as Record<GroupId, number[]>;
  for (const s of SQUARES) if (s.group) (m[s.group] ??= []).push(s.index);
  return m;
})();

/** Reward multiplier (× group base) after a property reaches development level 0..5 (5 = hotel). */
export const DEVELOPMENT_REWARD = [1, 2, 3, 4, 5, 8] as const;
export const RAIL_REWARD = [2, 5, 10, 20] as const;
export const SALARY_PASS = 3;
export const SALARY_LAND = 5;
export const PARKING_MIN = 2;
export const PARKING_RATE = 0.1;
export const UTILITY_PER_PIP = 0.5;

export type CardKind = 'cash' | 'multPlus' | 'multDouble' | 'extraRoll' | 'advance' | 'jail';
export interface CardDef {
  id: string;
  text: string;
  kind: CardKind;
  weight: number;
  /** cash: multiple of total bet. */
  mult?: number;
  /** advance: destination square. */
  target?: number;
}

export const CHANCE_CARDS: CardDef[] = [
  { id: 'c-div5', text: 'Bank pays you a dividend', kind: 'cash', weight: 18, mult: 5 },
  { id: 'c-cross', text: 'You win a crossword competition', kind: 'cash', weight: 12, mult: 10 },
  { id: 'c-loan', text: 'Your building loan matures', kind: 'cash', weight: 6, mult: 25 },
  { id: 'c-error', text: 'Bank error in your favour', kind: 'cash', weight: 1.5, mult: 75 },
  { id: 'c-boost', text: 'Property boom: multiplier +1', kind: 'multPlus', weight: 12 },
  { id: 'c-double', text: 'Market surge: multiplier doubles', kind: 'multDouble', weight: 3 },
  { id: 'c-turn', text: 'Take another turn', kind: 'extraRoll', weight: 10 },
  { id: 'c-go', text: 'Advance to GO', kind: 'advance', weight: 6, target: 0 },
  { id: 'c-mayfair', text: 'Advance to Mayfair', kind: 'advance', weight: 3, target: 39 },
  { id: 'c-kings', text: "Take a trip to King's Cross Station", kind: 'advance', weight: 5, target: 5 },
  { id: 'c-parking', text: 'Advance to Free Parking', kind: 'advance', weight: 4, target: 20 },
  { id: 'c-jail', text: 'Go directly to Jail. No penalty', kind: 'jail', weight: 5 },
];

export const CHEST_CARDS: CardDef[] = [
  { id: 'h-3', text: 'Sale of stock: collect', kind: 'cash', weight: 24, mult: 3 },
  { id: 'h-8', text: 'Income tax refund', kind: 'cash', weight: 16, mult: 8 },
  { id: 'h-20', text: 'You inherit a townhouse', kind: 'cash', weight: 8, mult: 20 },
  { id: 'h-50', text: 'You win second prize in a beauty contest', kind: 'cash', weight: 2, mult: 50 },
  { id: 'h-boost', text: 'Doctor’s fees waived: multiplier +1', kind: 'multPlus', weight: 10 },
  { id: 'h-turn', text: 'Grand Opera night: take another turn', kind: 'extraRoll', weight: 10 },
  { id: 'h-go', text: 'Advance to GO', kind: 'advance', weight: 4, target: 0 },
  { id: 'h-jail', text: 'Go directly to Jail. No penalty', kind: 'jail', weight: 3 },
];
