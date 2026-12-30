import { WATER_Y } from '../rules/config';
import type { FishKind, Game, Phase, Status } from '../rules/types';

export type GameEvent =
  | { type: 'cast' | 'hit' | 'miss' | 'quota' | 'end' }
  | { type: 'splash'; x: number }
  | { type: 'landed'; kind: FishKind; value: number; streak: number };

export interface Seen {
  phase: Phase;
  casts: number;
  hits: number;
  score: number;
  status: Status;
  x: number;
  y: number;
  caught: FishKind | null;
}

export const watch = (game: Game): Seen => ({
  phase: game.line.phase,
  casts: game.casts,
  hits: game.hits,
  score: game.score,
  status: game.status,
  x: game.line.x,
  y: game.line.y,
  caught: game.line.caught?.kind ?? null,
});

/** Works out what just happened by comparing states. It only reads the game. */
export function detect(seen: Seen, game: Game): { events: GameEvent[]; seen: Seen } {
  const now = watch(game);
  const events: GameEvent[] = [];
  if (now.casts > seen.casts) events.push({ type: 'cast' });
  if ((seen.y < WATER_Y) !== (now.y < WATER_Y) && now.casts === seen.casts) {
    events.push({ type: 'splash', x: now.y < WATER_Y ? seen.x : now.x });
  }
  if (now.hits > seen.hits) events.push({ type: 'hit' });
  if (seen.phase === 'casting' && now.phase === 'returning' && !now.caught) events.push({ type: 'miss' });
  // A boot lands too, and pays nothing.
  if (seen.phase === 'returning' && now.phase === 'ready' && seen.caught) {
    events.push({ type: 'landed', kind: seen.caught, value: now.score - seen.score, streak: game.streak });
  }
  if (seen.score < game.quota && now.score >= game.quota) events.push({ type: 'quota' });
  if (seen.status === 'playing' && now.status !== 'playing') events.push({ type: 'end' });
  return { events, seen: now };
}
