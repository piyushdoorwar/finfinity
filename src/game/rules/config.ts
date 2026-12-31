export const WORLD = { width: 800, height: 600 };
export const WATER_Y = 110;
/** U1: the two shapes of lake. */
export const LAYOUTS = { wide: { width: 800, height: 600, reach: 560, pace: 1 }, tall: { width: 440, height: 900, reach: 820, pace: 1.62 } };
export type Layout = keyof typeof LAYOUTS;
export const ORIGIN = { x: 400, y: 95 };
export const STEP = 1 / 60;
export const DURATION = 60;
export const LINE = { castSpeed: 600, emptyReturnSpeed: 800, reach: 560, minAngle: (10 * Math.PI) / 180 };
/** X1: what a cast that catches nothing takes off the clock. */
export const MISS_SECONDS = 2;
/** How long the bed stays empty after a pearl is landed. */
export const PEARL_SECONDS = 6;
export const STREAK = { bonus: 0.25, max: 2 };
export const POWER_UPS = {
  twin: { name: 'Twin spinner', price: 250, text: 'Two circling hooks' },
  bighook: { name: 'Big hook', price: 300, text: 'Catches from further off' },
  time: { name: 'Extra time', price: 200, text: '15 more seconds' },
  slow: { name: 'Slow water', price: 100, text: 'Fish swim slower' },
};
export const TWIN = { radius: 20, spin: 4.5, follow: 90, reach: 8, apart: 26 };
export const BIG_HOOK_REACH = 9;
export const EXTRA_SECONDS = 15;
export const SLOW_WATER = 0.65;
export const SPAWN_BAND = { top: 170, clearOfBed: 60 };
/** O1–O3. Times are in seconds. */
export const OCTOPUS = { fromLevel: 4, radius: 30, speed: 60, first: [6, 16], again: [12, 22] };
export const INK = { radius: 105, seconds: 10 };
/** J1, J2. */
export const JELLY = { fromLevel: 6, twoFromLevel: 8, radius: 22, speed: 22, pulse: 45, stun: 3 };
/** W1: the furthest the hook is carried, by level index, and how long one swing there and back takes. */
export const CURRENT = { bend: [0, 0, 0, 0, 0, 0, 0, 70, 90, 110], period: 24 };
export const FISH = {
  small: { value: 25, radius: 14, speed: 70, weight: 1, returnSpeed: 300, dip: 0 },
  reef: { value: 45, radius: 18, speed: 95, weight: 2, returnSpeed: 260, dip: 26 },
  large: { value: 95, radius: 28, speed: 45, weight: 3, returnSpeed: 150, dip: 0 },
  angel: { value: 70, radius: 22, speed: 80, weight: 2, returnSpeed: 210, dip: 14 },
  pearl: { value: 150, radius: 13, speed: 0, weight: 2, returnSpeed: 220, dip: 0 },
  turtle: { value: 60, radius: 30, speed: 30, weight: 5, returnSpeed: 75, dip: 0 },
  boot: { value: 0, radius: 19, speed: 16, weight: 3, returnSpeed: 170, dip: 0 },
};
