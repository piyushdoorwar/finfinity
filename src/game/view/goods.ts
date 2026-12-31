/** Spec 010, R2: what the shop sells, each drawn to show what it does. */
import type { PowerUp } from '../rules/types';
import { solid } from './relief';
import { blob, fill, gradient, line } from './species';
import { HOOK, paintHook } from './tackle';

type Ctx = CanvasRenderingContext2D;
export const GOODS = { width: 64, height: 48 };
const BOX = [0, 0, GOODS.width, GOODS.height] as const;
const AQUA = '#7fe0f0';

/** A hook whose bend is at (x, y). */
function hook(c: Ctx, x: number, y: number, scale: number, flip = false) {
  c.save();
  c.translate(x, y);
  c.scale(flip ? -scale : scale, scale);
  c.translate(-HOOK.width * 0.4, -HOOK.bendY);
  paintHook(c);
  c.restore();
}

function twin(c: Ctx) {
  // Arrows chase each other round the swivel.
  line(c, 'M19 9 A19 19 0 0 1 45 9', AQUA, 2.6);
  line(c, 'M39.5 8.5 L45.4 9.4 L45.6 3.4', AQUA, 2.6);
  line(c, 'M45 41 A19 19 0 0 1 19 41', AQUA, 2.6);
  line(c, 'M24.5 41.5 L18.6 40.6 L18.4 46.6', AQUA, 2.6);
  line(c, 'M12 16 L32 24 L52 16', 'rgba(14,24,34,0.75)', 4.4);
  solid(c, BOX, { bulge: 1.2, gloss: 0.8 }, (l) => line(l, 'M12 16 L32 24 L52 16', '#cfd9e0', 2.6));
  hook(c, 11, 34, 0.86);
  hook(c, 53, 34, 0.86, true);
  solid(c, BOX, { bulge: 4, gloss: 0.9, shadow: 1 }, (l) => blob(l, 32, 24, 5.6, 5.6, '#e0a030'));
}

function bighook(c: Ctx) {
  // How far it now reaches.
  c.save();
  c.setLineDash([4.5, 5]);
  for (const [r, colour] of [[22, AQUA], [14.5, 'rgba(127,224,240,0.5)']] as const) {
    c.strokeStyle = colour;
    c.lineWidth = 2.2;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(32, 24, r, 0, Math.PI * 2);
    c.stroke();
  }
  c.restore();
  hook(c, 31, 32, 1.42);
}

function time(c: Ctx) {
  solid(c, BOX, { bulge: 2.5, gloss: 0.8 }, (l) => {
    fill(l, 'M20 2 H28 V8 H20 Z', '#d99a2b');
    fill(l, 'M35.5 8.5 L39 5.5 L42 9 L38.5 12 Z', '#d99a2b');
  });
  solid(c, BOX, { bulge: 6, gloss: 0.8, shadow: 1 }, (l) => blob(l, 24, 27, 20, 20, '#e8ab35'));
  solid(c, BOX, { bulge: 2, depth: 0.3 }, (l) => blob(l, 24, 27, 15.4, 15.4, '#fbf6e6'));
  // The time gained, as a slice of the dial.
  fill(c, 'M24 27 L24 13.6 A13.4 13.4 0 0 1 37.4 27 Z', '#4fd1a5');
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    line(c, `M${24 + Math.cos(a) * 11.6} ${27 + Math.sin(a) * 11.6} L${24 + Math.cos(a) * 13.4} ${27 + Math.sin(a) * 13.4}`, '#3a4a55', i % 3 ? 0.9 : 1.8);
  }
  line(c, 'M24 27 L24 16', '#1b2a35', 2.4);
  line(c, 'M24 27 L33 27', '#d93a28', 2);
  blob(c, 24, 27, 2.2, 2.2, '#1b2a35');
  solid(c, BOX, { bulge: 3, depth: 0.5, shadow: 1.2 }, (l) => fill(l, 'M43 29 H57 A6 6 0 0 1 63 35 V40 A6 6 0 0 1 57 46 H41 A6 6 0 0 1 35 40 V35 A6 6 0 0 1 41 29 Z', '#ff8a73'));
  c.fillStyle = '#06202f';
  c.font = "800 14px 'Anek Latin Variable', system-ui, sans-serif";
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('+15', 49, 38.2);
}

function slow(c: Ctx) {
  line(c, 'M2 43 q7.5 -5 15 0 t15 0 t15 0 t15 0', AQUA, 2.8);
  solid(c, BOX, { bulge: 4, gloss: 0.5 }, (l) => {
    // Foot, neck and the two stalks.
    fill(l, 'M5 39 C10 33 20 32 34 32 C42 32 43 27 44 20 C45 13 57 13 57 21 C57 32 52 39 42 39 Z', gradient(l, 14, 39, '#f3cf8a', '#cf9a52'));
    line(l, 'M48 17 L45.5 7', '#e2b56c', 2.4);
    line(l, 'M53 17 L56 7.5', '#e2b56c', 2.4);
  });
  for (const [x, y] of [[45.3, 6], [56.3, 6.5]]) {
    blob(c, x, y, 2.7, 2.7, '#ffffff');
    blob(c, x + 0.6, y, 1.4, 1.5, '#120f08');
  }
  line(c, 'M50 26 Q53.5 27.5 55.5 24.5', '#7a4a20', 1.4);
  solid(c, BOX, { bulge: 9, detail: 0.8, gloss: 0.7, shadow: 1.4 }, (l) => {
    blob(l, 25, 21, 16, 15.4, '#c9622f');
    line(l, 'M10 25 C12 8 38 6 38 21 C38 32 18 33 18 21.5 C18 13 32 13 32 21 C32 26.5 24 27 24 21.6', '#ffd08a', 2.4);
  });
}

export const paintGoods: Record<PowerUp, (c: Ctx) => void> = { twin, bighook, time, slow };
