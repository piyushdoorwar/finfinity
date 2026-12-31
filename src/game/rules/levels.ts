import type { Species } from '../view/species';
import type { FishKind } from './types';

export type Pic = Species | 'hook' | 'pearl' | 'boot' | 'turtle' | 'octopus' | 'jellyfish' | 'current';

export interface News {
  pic: Pic;
  title: string;
  text: string;
}

export interface Level {
  /** What this level brings that the player has not met. */
  news: News[];
  name: string;
  hint: string;
  /** Total score the run must have reached by the end of this level. */
  quota: number;
  speed: number;
  fish: Partial<Record<FishKind, number>>;
  /** J1. */
  jellies?: number;
  /** W1: the furthest the hook is carried sideways. */
  current?: number;
}

export const LEVELS: Level[] = [
  { news: [{ pic: 'hook', title: 'How to cast', text: 'Press in the water, aim, then let go. Or use ← → and Space. A miss costs 2 seconds.' }, { pic: 'tigerbarb', title: 'Minnows · 25', text: 'Small and quick to reel in.' }, { pic: 'clownfish', title: 'Reef fish · 45', text: 'Faster, and they rise and dive.' }], name: 'First Cast', hint: 'Aim ahead of a swimming fish, then let go.', quota: 600, speed: 1, fish: { small: 5, reef: 2 } },
  { news: [{ pic: 'carp', title: 'Carp · 95', text: 'Big and slow to reel. Is it worth the time?' }, { pic: 'hook', title: 'The shop', text: 'Spend points on a power-up if you have some to spare.' }], name: 'Bigger Catch', hint: 'Carp pay well but reel in slowly.', quota: 1600, speed: 1, fish: { small: 4, reef: 2, large: 2 } },
  { news: [{ pic: 'pearl', title: 'Pearl · 150', text: 'Rests deep in its shell. Reach down for it.' }, { pic: 'turtle', title: 'Turtle · 60', text: 'Heavy, so the slowest to reel in. Hook one by mistake and it eats your time.' }], name: 'Hidden Pearl', hint: 'A pearl glints in the deep. Worth the trip?', quota: 2900, speed: 1, fish: { small: 3, reef: 2, large: 2, pearl: 1, turtle: 1 } },
  { news: [{ pic: 'boot', title: 'Old boots · 0', text: 'They end your streak. Cast around them.' }], name: 'Lost Tackle', hint: 'Old boots break your streak. Cast around them.', quota: 4400, speed: 1, fish: { small: 4, reef: 2, large: 2, pearl: 1, turtle: 1, boot: 3 } },
  { news: [{ pic: 'octopus', title: 'Octopus', text: 'Hook it and it sprays ink: a miss, and nothing there can be caught for 10s.' }, { pic: 'bluetang', title: 'Quick water', text: 'Everything swims 20% faster.' }], name: 'Quick Water', hint: 'The fish are quick today.', quota: 6000, speed: 1.2, fish: { small: 4, reef: 3, large: 2, pearl: 1, turtle: 1, boot: 3 } },
  { news: [{ pic: 'angelfish', title: 'Angelfish · 70', text: 'Quick, and it glides up and down.' }], name: 'Angel Reef', hint: 'Angelfish have arrived. Fast, and worth it.', quota: 7800, speed: 1.1, fish: { small: 3, reef: 2, angel: 2, large: 2, pearl: 1, turtle: 1, boot: 2 } },
  { news: [{ pic: 'jellyfish', title: 'Jellyfish', text: 'Touch it and you cannot cast for 3 seconds.' }, { pic: 'boot', title: 'Boot graveyard', text: 'Five boots in the water. Choose your line.' }], name: 'Boot Graveyard', hint: 'Someone lost a whole cupboard of boots.', quota: 9700, speed: 1.1, fish: { small: 4, reef: 2, angel: 2, large: 2, pearl: 1, turtle: 1, boot: 5 }, jellies: 1 },
  { news: [{ pic: 'current', title: 'Water current', text: 'It carries your hook. Watch the arrows and aim against it.' }, { pic: 'pearl', title: 'Pearl beds', text: 'Three pearls, among plenty of junk.' }], name: 'Pearl Beds', hint: 'Three pearls, a long way down.', quota: 11700, speed: 1.2, fish: { small: 3, reef: 2, angel: 2, large: 1, pearl: 3, turtle: 1, boot: 4 }, jellies: 1, current: 70 },
  { news: [{ pic: 'grasscarp', title: 'Slim pickings', text: 'Fewer big fish, and quicker water.' }], name: 'Slim Pickings', hint: 'Fewer fish. Make each cast count.', quota: 13800, speed: 1.3, fish: { small: 3, reef: 2, angel: 2, large: 1, pearl: 1, turtle: 1, boot: 4 }, jellies: 2, current: 90 },
  { news: [{ pic: 'octopus', title: 'Lake legend', text: 'Everything at full speed. Past this, the rounds never end.' }], name: 'Lake Legend', hint: 'Everything, at full speed.', quota: 16000, speed: 1.4, fish: { small: 3, reef: 3, angel: 2, large: 2, pearl: 1, turtle: 1, boot: 4 }, jellies: 2, current: 110 },
];

/** E4: what each round past the tenth has more of, in turn. */
const THEMES: { name: string; pic: Pic; text: string; add: { boot?: number; turtle?: number; jellies?: number; current?: number; speed?: number } }[] = [
  { name: 'Boot Tide', pic: 'boot', text: 'A tide of old boots has drifted in.', add: { boot: 3 } },
  { name: 'Jelly Bloom', pic: 'jellyfish', text: 'More jellyfish than usual. Mind the gaps.', add: { jellies: 1 } },
  { name: 'Turtle Crossing', pic: 'turtle', text: 'A family of turtles is passing. Cast around them.', add: { turtle: 2 } },
  { name: 'Hard Current', pic: 'current', text: 'The water pulls harder. Aim further against it.', add: { current: 25 } },
  { name: 'White Water', pic: 'bluetang', text: 'Everything swims faster than ever.', add: { speed: 0.15 } },
];

const GAP = { first: 2250, more: 50 };

/** The level at this index. Past the tenth they are made from the number alone, each a little harder: spec 011. */
export function levelAt(index: number): Level {
  if (index < LEVELS.length) return LEVELS[index];
  /** 1 for the first round past the tenth. */
  const n = index - LEVELS.length + 1;
  const { name, pic, text, add } = THEMES[(n - 1) % THEMES.length];
  const turn = Math.ceil(n / THEMES.length);
  /** Grows by one every so many rounds, up to a limit. */
  const grow = (from: number, every: number, most: number) => Math.min(most, from + Math.floor(n / every));
  const gap = GAP.first + GAP.more * (n - 1);
  return {
    news: [
      { pic, title: name, text },
      n === 1
        ? { pic: 'octopus', title: 'No last level', text: 'From here the rounds never end, and each is a little harder.' }
        : { pic: 'carp', title: `${gap} to the next target`, text: 'The gap grows every round, and so do the dangers.' },
    ],
    name: turn > 1 ? `${name} ${turn}` : name,
    hint: text,
    quota: LEVELS[LEVELS.length - 1].quota + n * GAP.first + (GAP.more * n * (n - 1)) / 2,
    speed: Math.min(2.2, 1.4 + 0.02 * n + (add.speed ?? 0)),
    fish: {
      small: 3,
      reef: 3,
      angel: grow(2, 6, 4),
      large: 2,
      pearl: grow(1, 8, 3),
      turtle: grow(1, 7, 3) + (add.turtle ?? 0),
      boot: grow(4, 4, 8) + (add.boot ?? 0),
    },
    jellies: grow(2, 10, 4) + (add.jellies ?? 0),
    current: Math.min(160, 110 + 2 * n) + (add.current ?? 0),
  };
}
