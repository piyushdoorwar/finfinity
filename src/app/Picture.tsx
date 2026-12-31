import { useEffect, useRef } from 'react';
import type { Pic } from '../game/rules/levels';
import { JELLY_ART, OCTOPUS_ART, paintJellyfish, paintOctopus, paintTurtle, TURTLE } from '../game/view/creatures';
import type { PowerUp } from '../game/rules/types';
import { GOODS, paintGoods } from '../game/view/goods';
import { CURRENT_ART, paintCurrent } from '../game/view/scenery';
import { BOOT, HOOK, paintBoot, paintHook, paintPearl, PEARL } from '../game/view/tackle';
import { LOOKS, paintSpecies, type Species } from '../game/view/species';

const THINGS = { hook: [HOOK, paintHook], pearl: [PEARL, paintPearl], boot: [BOOT, paintBoot], turtle: [TURTLE, paintTurtle], octopus: [OCTOPUS_ART, paintOctopus], jellyfish: [JELLY_ART, paintJellyfish], current: [CURRENT_ART, paintCurrent], twin: [GOODS, paintGoods.twin], bighook: [GOODS, paintGoods.bighook], time: [GOODS, paintGoods.time], slow: [GOODS, paintGoods.slow] } as const;
const WIDTH = 68;
const HEIGHT = 46;

/** A small portrait of something in the lake, painted by the same code as the game. */
export function Picture({ pic }: { pic: Pic | PowerUp }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!.getContext('2d')!;
    const thing = pic in THINGS ? THINGS[pic as keyof typeof THINGS] : null;
    const width = thing ? thing[0].width : 200;
    const height = thing ? thing[0].height : LOOKS[pic as Species].height;
    const fit = Math.min(WIDTH / width, HEIGHT / height);
    c.setTransform(3, 0, 0, 3, 0, 0);
    c.clearRect(0, 0, WIDTH, HEIGHT);
    c.translate((WIDTH - width * fit) / 2, (HEIGHT - height * fit) / 2);
    c.scale(fit, fit);
    if (thing) thing[1](c);
    else paintSpecies(c, pic as Species);
  }, [pic]);
  return <canvas ref={ref} width={WIDTH * 3} height={HEIGHT * 3} aria-hidden="true" />;
}
