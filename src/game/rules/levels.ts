import type { FishKind } from './types';

export interface Level {
  name: string;
  hint: string;
  quota: number;
  speed: number;
  fish: Partial<Record<FishKind, number>>;
}

export const LEVELS: Level[] = [
  { name: 'First Cast', hint: 'Aim ahead of a swimming fish, then let go.', quota: 350, speed: 1, fish: { small: 5, reef: 2 } },
  { name: 'Bigger Catch', hint: 'Carp pay well but reel in slowly.', quota: 800, speed: 1, fish: { small: 4, reef: 2, large: 2 } },
  { name: 'Hidden Pearl', hint: 'A pearl glints in the deep. Worth the trip?', quota: 950, speed: 1, fish: { small: 3, reef: 2, large: 2, pearl: 1 } },
  { name: 'Lost Tackle', hint: 'Old boots break your streak. Cast around them.', quota: 900, speed: 1, fish: { small: 4, reef: 2, large: 2, pearl: 1, boot: 3 } },
  { name: 'Lake Challenge', hint: 'The fish are quick today.', quota: 1000, speed: 1.2, fish: { small: 4, reef: 3, large: 2, pearl: 1, boot: 3 } },
];
