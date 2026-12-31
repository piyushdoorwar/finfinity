import { describe, expect, it } from 'vitest';
import { createGame } from '../../src/game/rules/game';
import { LEVELS, levelAt, type Level } from '../../src/game/rules/levels';

const rounds = Array.from({ length: 200 }, (_, i) => levelAt(i));
const later = rounds.slice(10);
const count = (level: Level, kind: keyof Level['fish']) => level.fish[kind] ?? 0;

describe('endless rounds', () => {
  it('E1 keeps the ten levels as they are', () => {
    expect(rounds.slice(0, 10)).toEqual(LEVELS);
  });

  it('E2 makes the same round every time', () => {
    expect(levelAt(37)).toEqual(levelAt(37));
    expect(new Set(later.map((l) => l.name)).size).toBe(later.length);
  });

  it('E3 widens the gap every round', () => {
    const gaps = rounds.slice(1).map((l, i) => l.quota - rounds[i].quota).slice(9);
    expect(gaps[0]).toBe(2250);
    gaps.slice(1).forEach((gap, i) => expect(gap - gaps[i]).toBe(50));
  });

  it('E3 never gets easier from one turn of the themes to the next', () => {
    const hazards = (l: Level) => [l.speed, count(l, 'boot'), count(l, 'turtle'), l.jellies ?? 0, l.current ?? 0];
    for (let i = 5; i < later.length; i++) hazards(later[i]).forEach((value, k) => expect(value).toBeGreaterThanOrEqual(hazards(later[i - 5])[k]));
    // Every hazard has grown by round 40.
    hazards(levelAt(39)).forEach((value, k) => expect(value).toBeGreaterThan(hazards(LEVELS[9])[k]));
  });

  it('E3 stays playable: not too fast, not too full, always something to catch', () => {
    for (const l of later) {
      expect(l.speed).toBeLessThanOrEqual(2.2);
      expect(l.jellies).toBeLessThanOrEqual(5);
      expect(Object.values(l.fish).reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(30);
      expect(count(l, 'small') + count(l, 'reef') + count(l, 'angel') + count(l, 'large')).toBeGreaterThanOrEqual(10);
      expect(l.news.length).toBe(2);
    }
  });

  it('E1 starts a game at any round, in either lake', () => {
    for (const level of [10, 11, 60, 199]) {
      for (const layout of ['wide', 'tall'] as const) {
        const game = createGame(3, 60, level, 0, [], layout);
        expect([game.quota, game.jellies.length]).toEqual([levelAt(level).quota, levelAt(level).jellies]);
        for (const jelly of game.jellies) expect(jelly.x > 0 && jelly.x < game.width).toBe(true);
      }
    }
  });
});
