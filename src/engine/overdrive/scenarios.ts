import type { PgScript, ScriptedReactor } from './powerGrid';

/**
 * Developer test scenarios for OVERDRIVE. Like the base-game scenarios they are flagged TEST ROUND, use the real
 * payout code, and are excluded from session statistics and from every simulation.
 */
export interface OdScenario {
  id: string;
  label: string;
  group: 'Overlays' | 'Power Grid' | 'Combined with other features';
  /** Which reels get an overlay. */
  overlays: boolean[];
  grid?: PgScript;
  /** Id of a base-game scenario to run on the same spin (see ../scenarios.ts). */
  base?: string;
}

const ov = (...reels: number[]) => [0, 1, 2, 3, 4].map((i) => reels.includes(i));
const one = (): ScriptedReactor => ({ outcome: 'one' });
const two = (): ScriptedReactor => ({ outcome: 'two' });
const none = (): ScriptedReactor => ({ outcome: 'none' });
const cash = (v: number): ScriptedReactor => ({ outcome: 'cash', cash: v });
const mult = (v: number): ScriptedReactor => ({ outcome: 'mult', mult: v });
const all = (r: ScriptedReactor) => [r, r, r, r, r];

/** Every reactor reaches full charge: 2 + 2 + 1 segments, with cash and multipliers mixed in. */
const FULL_GRID: PgScript = {
  pulses: [
    [two(), cash(5), two(), mult(2), cash(10)],
    [cash(3), two(), mult(1), two(), two()],
    [one(), one(), one(), one(), one()],
    [cash(2), cash(2), cash(2), cash(2), cash(2)],
  ],
};

export const OD_SCENARIOS: OdScenario[] = [
  { id: 'od-0', label: 'Zero overlays', group: 'Overlays', overlays: ov() },
  { id: 'od-1', label: 'One overlay', group: 'Overlays', overlays: ov(2) },
  { id: 'od-2', label: 'Two overlays', group: 'Overlays', overlays: ov(0, 4) },
  { id: 'od-3', label: 'Three overlays (surge)', group: 'Overlays', overlays: ov(0, 2, 4) },
  { id: 'od-4', label: 'Four overlays (surge)', group: 'Overlays', overlays: ov(0, 1, 3, 4) },
  { id: 'od-5', label: 'Five overlays: Power Grid', group: 'Overlays', overlays: ov(0, 1, 2, 3, 4) },
  {
    id: 'pg-dead',
    label: 'Power Grid: three dead pulses (nothing won)',
    group: 'Power Grid',
    overlays: ov(0, 1, 2, 3, 4),
    grid: { pulses: [all(none()), all(none()), all(none())] },
  },
  {
    id: 'pg-segments',
    label: 'Power Grid: one and two segments',
    group: 'Power Grid',
    overlays: ov(0, 1, 2, 3, 4),
    grid: { pulses: [[one(), two(), none(), one(), two()], [none(), one(), two(), one(), none()], all(none()), all(none()), all(none())] },
  },
  {
    id: 'pg-cash',
    label: 'Power Grid: cash awards',
    group: 'Power Grid',
    overlays: ov(0, 1, 2, 3, 4),
    grid: { pulses: [[cash(1), cash(3), cash(5), cash(10), cash(50)], [cash(2), none(), cash(20), none(), cash(2)], all(none()), all(none()), all(none())] },
  },
  {
    id: 'pg-mult',
    label: 'Power Grid: multipliers (armed, not overloaded)',
    group: 'Power Grid',
    overlays: ov(0, 1, 2, 3, 4),
    grid: { pulses: [[mult(1), mult(2), mult(3), none(), mult(1)], [cash(5), cash(5), cash(5), cash(5), cash(5)], all(none()), all(none()), all(none())] },
  },
  {
    id: 'pg-one-reactor',
    label: 'Power Grid: one reactor fully charged with a multiplier',
    group: 'Power Grid',
    overlays: ov(0, 1, 2, 3, 4),
    grid: {
      pulses: [
        [none(), none(), mult(3), none(), none()],
        [none(), none(), cash(20), none(), none()],
        [none(), none(), two(), none(), none()],
        [none(), none(), two(), none(), none()],
        [none(), none(), none(), none(), none()],
        [none(), none(), none(), none(), none()],
        [none(), none(), none(), none(), none()],
      ],
    },
  },
  { id: 'pg-full-grid', label: 'Power Grid: all five reactors full (full-grid award)', group: 'Power Grid', overlays: ov(0, 1, 2, 3, 4), grid: FULL_GRID },
  {
    id: 'pg-big',
    label: 'Power Grid: big prize (cash 50 x multiplier)',
    group: 'Power Grid',
    overlays: ov(0, 1, 2, 3, 4),
    grid: {
      pulses: [
        [mult(3), mult(3), cash(50), cash(20), cash(10)],
        [cash(50), cash(50), mult(3), mult(3), cash(10)],
        [two(), two(), two(), two(), two()],
        [two(), two(), two(), two(), two()],
        [two(), two(), two(), two(), two()],
      ],
    },
  },
  {
    id: 'pg-with-freespins',
    label: 'Free spins and Power Grid on the same spin',
    group: 'Combined with other features',
    overlays: ov(0, 1, 2, 3, 4),
    base: 'scatter3',
    grid: FULL_GRID,
  },
  {
    id: 'pg-with-tour',
    label: 'Grand Tour and Power Grid on the same spin',
    group: 'Combined with other features',
    overlays: ov(0, 1, 2, 3, 4),
    base: 'tour3',
    grid: { pulses: [[cash(5), one(), two(), mult(1), cash(2)], all(none()), all(none()), all(none())] },
  },
  { id: 'surge-with-line', label: 'Line win with three overlays', group: 'Combined with other features', overlays: ov(0, 2, 4), base: 'multi-line' },
];

export function getOdScenario(id: string): OdScenario | undefined {
  return OD_SCENARIOS.find((s) => s.id === id);
}
