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
}

export const LEVELS: Level[] = [
  { news: [{ pic: 'hook', title: 'How to cast', text: 'Press in the water, aim, then let go. Or use ← → and Space. A miss costs 2 seconds.' }, { pic: 'tigerbarb', title: 'Minnows · 25', text: 'Small and quick to reel in.' }, { pic: 'clownfish', title: 'Reef fish · 45', text: 'Faster, and they rise and dive.' }], name: 'First Cast', hint: 'Aim ahead of a swimming fish, then let go.', quota: 600, speed: 1, fish: { small: 5, reef: 2 } },
  { news: [{ pic: 'carp', title: 'Carp · 95', text: 'Big and slow to reel. Is it worth the time?' }, { pic: 'hook', title: 'The shop', text: 'Spend points on a power-up if you have some to spare.' }], name: 'Bigger Catch', hint: 'Carp pay well but reel in slowly.', quota: 1600, speed: 1, fish: { small: 4, reef: 2, large: 2 } },
  { news: [{ pic: 'pearl', title: 'Pearl · 150', text: 'Rests deep in its shell. Reach down for it.' }, { pic: 'turtle', title: 'Turtle · 60', text: 'Heavy, so the slowest to reel in. Hook one by mistake and it eats your time.' }], name: 'Hidden Pearl', hint: 'A pearl glints in the deep. Worth the trip?', quota: 2900, speed: 1, fish: { small: 3, reef: 2, large: 2, pearl: 1, turtle: 1 } },
  { news: [{ pic: 'boot', title: 'Old boots · 0', text: 'They end your streak. Cast around them.' }], name: 'Lost Tackle', hint: 'Old boots break your streak. Cast around them.', quota: 4400, speed: 1, fish: { small: 4, reef: 2, large: 2, pearl: 1, turtle: 1, boot: 3 } },
  { news: [{ pic: 'octopus', title: 'Octopus', text: 'Hook it and it sprays ink: a miss, and nothing there can be caught for 10s.' }, { pic: 'bluetang', title: 'Quick water', text: 'Everything swims 20% faster.' }], name: 'Quick Water', hint: 'The fish are quick today.', quota: 6000, speed: 1.2, fish: { small: 4, reef: 3, large: 2, pearl: 1, turtle: 1, boot: 3 } },
  { news: [{ pic: 'angelfish', title: 'Angelfish · 70', text: 'Quick, and it glides up and down.' }], name: 'Angel Reef', hint: 'Angelfish have arrived. Fast, and worth it.', quota: 7800, speed: 1.1, fish: { small: 3, reef: 2, angel: 2, large: 2, pearl: 1, turtle: 1, boot: 2 } },
  { news: [{ pic: 'jellyfish', title: 'Jellyfish', text: 'Touch it and you cannot cast for 3 seconds.' }, { pic: 'boot', title: 'Boot graveyard', text: 'Five boots in the water. Choose your line.' }], name: 'Boot Graveyard', hint: 'Someone lost a whole cupboard of boots.', quota: 9700, speed: 1.1, fish: { small: 4, reef: 2, angel: 2, large: 2, pearl: 1, turtle: 1, boot: 5 } },
  { news: [{ pic: 'current', title: 'Water current', text: 'It carries your hook. Watch the arrows and aim against it.' }, { pic: 'pearl', title: 'Pearl beds', text: 'Three pearls, among plenty of junk.' }], name: 'Pearl Beds', hint: 'Three pearls, a long way down.', quota: 11700, speed: 1.2, fish: { small: 3, reef: 2, angel: 2, large: 1, pearl: 3, turtle: 1, boot: 4 } },
  { news: [{ pic: 'grasscarp', title: 'Slim pickings', text: 'Fewer big fish, and quicker water.' }], name: 'Slim Pickings', hint: 'Fewer fish. Make each cast count.', quota: 13800, speed: 1.3, fish: { small: 3, reef: 2, angel: 2, large: 1, pearl: 1, turtle: 1, boot: 4 } },
  { news: [{ pic: 'octopus', title: 'Lake legend', text: 'Everything at full speed. The last level.' }], name: 'Lake Legend', hint: 'Everything, at full speed.', quota: 16000, speed: 1.4, fish: { small: 3, reef: 3, angel: 2, large: 2, pearl: 1, turtle: 1, boot: 4 } },
];
