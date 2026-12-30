import { WATER_Y } from '../rules/config';
import type { FishKind, Game, Phase, Status } from '../rules/types';

export type GameEvent =
  | { type: 'cast' | 'hit' | 'miss' | 'ink' | 'sting' | 'quota' | 'end' }
  | { type: 'splash'; x: number }
  | { type: 'tick'; left: number }
  | { type: 'landed'; fish: Caught[]; value: number; streak: number };
type Caught = { id: number; kind: FishKind };

/** S1: how many countdown beats have sounded: one a second from 10, two from 5, four from 3. */
export function countdownBeat(left: number): number {
  if (left > 10 || left <= 0) return 0;
  if (left > 5) return Math.floor(11 - left);
  if (left > 3) return 6 + Math.floor((5 - left) * 2);
  return 10 + Math.floor((3 - left) * 4);
}

export interface Seen {
  phase: Phase;
  casts: number;
  hits: number;
  score: number;
  status: Status;
  /** Ticks left on the newest ink cloud. */
  ink: number;
  beat: number;
  stings: number;
  x: number;
  y: number;
  caught: Caught[];
}

export const watch = (game: Game): Seen => ({
  phase: game.line.phase,
  casts: game.casts,
  hits: game.hits,
  score: game.score,
  status: game.status,
  ink: game.ink.at(-1)?.ticks ?? 0,
  beat: countdownBeat(game.timeLeft),
  stings: game.stings,
  x: game.line.x,
  y: game.line.y,
  caught: game.line.caught.flatMap((f) => (f ? [{ id: f.id, kind: f.kind }] : [])),
});

/** Works out what just happened by comparing states. It only reads the game. */
export function detect(seen: Seen, game: Game): { events: GameEvent[]; seen: Seen } {
  const now = watch(game);
  const events: GameEvent[] = [];
  if (now.beat > seen.beat) events.push({ type: 'tick', left: game.timeLeft });
  if (now.casts > seen.casts) events.push({ type: 'cast' });
  if ((seen.y < WATER_Y) !== (now.y < WATER_Y) && now.casts === seen.casts) {
    events.push({ type: 'splash', x: now.y < WATER_Y ? seen.x : now.x });
  }
  if (now.hits > seen.hits) events.push({ type: 'hit' });
  const sprayed = now.ink > seen.ink;
  if (sprayed) events.push({ type: 'ink' });
  const stung = now.stings > seen.stings;
  if (stung) events.push({ type: 'sting' });
  if (seen.phase === 'casting' && now.phase === 'returning' && !now.caught.length && !sprayed && !stung) events.push({ type: 'miss' });
  // A boot lands too, and pays nothing.
  if (seen.phase === 'returning' && now.phase === 'ready' && seen.caught.length) {
    events.push({ type: 'landed', fish: seen.caught, value: now.score - seen.score, streak: game.streak });
  }
  if (seen.score < game.quota && now.score >= game.quota) events.push({ type: 'quota' });
  if (seen.status === 'playing' && now.status !== 'playing') events.push({ type: 'end' });
  return { events, seen: now };
}
