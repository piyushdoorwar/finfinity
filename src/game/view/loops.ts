/** Z10: creatures that move play a loop of ready frames. Free of the page, so a worker can paint them. */
import * as creatures from './creatures';

/** Textures are painted larger than world size so they stay sharp when scaled up. */
export const RES = 2.5;

export const LOOPS = {
  octopus: { size: creatures.OCTOPUS_ART, count: 32, seconds: 1.9, draw: creatures.paintOctopus },
  jellyfish: { size: creatures.JELLY_ART, count: 24, seconds: 2, draw: creatures.paintJellyfish },
  anemone: { size: creatures.ANEMONE, count: 24, seconds: 4.8, draw: creatures.paintAnemone },
  turtle: { size: creatures.TURTLE, count: 24, seconds: 3.6, draw: creatures.paintTurtle },
};
export type LoopName = keyof typeof LOOPS;

export const frameAt = (name: LoopName, time: number) => Math.floor((time / LOOPS[name].seconds) * LOOPS[name].count) % LOOPS[name].count;
