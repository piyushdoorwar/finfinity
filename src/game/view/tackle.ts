/** The boat, the fisher and the things on or for the hook, each built from lit parts. */
import { solid } from './relief';
import { blob, fill, gradient, line, scatter, speckle } from './species';

type Ctx = CanvasRenderingContext2D;

export const BOAT = { width: 184, height: 72, waterline: 46 };
const BOAT_BOX = [0, 0, BOAT.width, BOAT.height] as const;
const NEAR_RIM = 'M5 23 C50 38 128 38 176 19';
const FAR_RIM = 'M5 23 C44 9 132 7 176 19';

/** Wood grain along a plank. */
function grain(c: Ctx, seed: number, count: number, x0: number, x1: number, y0: number, y1: number, dark = 'rgba(60,30,10,0.35)') {
  const r = scatter(seed);
  for (let i = 0; i < count; i++) {
    const x = x0 + r() * (x1 - x0);
    const y = y0 + r() * (y1 - y0);
    line(c, `M${x} ${y} q${5 + r() * 8} ${r() - 0.5} ${10 + r() * 16} ${(r() - 0.5) * 2}`, r() < 0.65 ? dark : 'rgba(255,225,170,0.35)', 0.4 + r() * 0.6);
  }
}

/** Z5: what is seen over the near side: the inside of the hull, the benches, the crate and the far rail. */
export function paintBoatBack(c: Ctx) {
  const inside = `${NEAR_RIM} C132 7 44 9 5 23 Z`;
  fill(c, inside, gradient(c, 10, 36, '#8a5a30', '#5c3718', '#2c180a'));
  c.save();
  c.clip(new Path2D(inside));
  for (const y of [14, 18, 22.5, 27.5]) line(c, `M4 ${y + 7} C46 ${y - 3} 132 ${y - 5} 178 ${y + 3}`, 'rgba(30,14,4,0.5)', 0.9);
  grain(c, 4, 60, 8, 168, 10, 34);
  c.restore();
  // Ribs stand out from the far side.
  solid(c, BOAT_BOX, { bulge: 1.4, detail: 0.4, shadow: 1.5 }, (l) => {
    for (const [x, top] of [[34, 14.5], [58, 12], [84, 11], [110, 10.6], [136, 12], [156, 14.5]]) line(l, `M${x} ${top} Q${x + 1} ${top + 12} ${x + 3} ${top + 24}`, '#9a6838', 2.6);
  });
  const bench = (x: number, w: number) =>
    solid(c, BOAT_BOX, { bulge: 1.8, detail: 0.7, shadow: 3 }, (l) => {
      const top = `M${x} 17 L${x + w} 17 L${x + w + 4} 27 L${x - 1} 27 Z`;
      fill(l, `M${x - 1} 27 L${x + w + 4} 27 L${x + w + 4} 30 L${x - 1} 30 Z`, '#6e451f');
      fill(l, top, '#c58d52');
      l.save();
      l.clip(new Path2D(top));
      grain(l, 5 + x, 16, x - 4, x + w, 17, 27);
      l.restore();
    });
  bench(58, 17);
  bench(116, 15);
  // The catch crate: open top, front and side.
  solid(c, BOAT_BOX, { bulge: 1.4, detail: 0.7, shadow: 2 }, (l) => {
    fill(l, 'M46 13 L51 8 L51 27 L46 33 Z', '#7e5528');
    fill(l, 'M22 13 L27 8 L51 8 L46 13 Z', '#3a210c');
    line(l, 'M22 13 L27 8 L51 8', '#d9a765', 1.8);
    fill(l, 'M22 13 h24 v21 h-24 Z', '#c08a4a');
    l.save();
    l.clip(new Path2D('M22 13 h24 v21 h-24 Z'));
    grain(l, 8, 26, 20, 40, 14, 33);
    l.restore();
  });
  // Ice and a tail showing over its edge.
  solid(c, [20, 0, 34, 18], { bulge: 1.4, gloss: 0.7 }, (l) => {
    for (const [x, y, s] of [[27, 11, 2.2], [31, 10, 2.4], [42, 10.5, 2.4], [45.5, 9.8, 2]]) fill(l, `M${x - s} ${y + 2} l${s * 0.5} ${-s * 1.5} l${s * 1.3} ${s * 0.4} l${s * 0.2} ${s * 1.2} Z`, '#d8f1f8');
    fill(l, 'M35 13 C35 9 34.5 8 32 4 C35 5 36.5 5.5 37.5 6.6 C38.6 5 40.4 3.8 43 3 C40.4 7.4 39.4 9 39.6 13 Z', '#e88a3c', '#8a4414', 0.5);
  });
  for (const y of [19.5, 26.5]) line(c, `M22 ${y} h24 M46 ${y} l5 -5`, 'rgba(50,26,6,0.75)', 0.9);
  for (const x of [24, 44]) for (const y of [16, 23, 30]) blob(c, x, y, 0.6, 0.6, '#4a2c10');
  // A coil of rope in the bow.
  solid(c, BOAT_BOX, { bulge: 1.2, detail: 0.6, shadow: 1.5 }, (l) => {
    for (let i = 0; i < 4; i++) {
      l.strokeStyle = i % 2 ? '#d8bd85' : '#c4a66a';
      l.lineWidth = 2;
      l.beginPath();
      l.ellipse(148, 23.5 - i * 1.6, 8 - i * 0.7, 2.8, 0, 0, Math.PI * 2);
      l.stroke();
    }
  });
  solid(c, BOAT_BOX, { bulge: 1.8, detail: 0.4, gloss: 0.25, shadow: 2 }, (l) => line(l, FAR_RIM, '#a86c38', 3.4));
}

/** The near side of the hull, drawn over the fisher. */
export function paintBoat(c: Ctx) {
  const hull = 'M5 23 C50 38 128 38 176 19 C171 40 160 57 138 62 C112 66 72 66 48 62 C25 58 11 42 5 23 Z';
  solid(c, BOAT_BOX, { bulge: 13, detail: 1.1, gloss: 0.28, shine: 18 }, (l) => {
    fill(l, hull, '#efe6d0');
    l.save();
    l.clip(new Path2D(hull));
    fill(l, 'M0 45 C60 53 124 53 180 41 L180 70 L0 70 Z', gradient(l, 44, 63, '#e8452c', '#d23a26'));
    line(l, 'M0 44 C60 52 124 52 180 40', '#22384c', 2.6);
    // Overlapping planks: a lit lip with a dark gap under it.
    for (const y of [30, 37.5, 52, 58]) {
      const run = (dy: number) => `M0 ${y - 7 + dy} C60 ${y + 7 + dy} 124 ${y + 7 + dy} 184 ${y - 10 + dy}`;
      line(l, run(0), 'rgba(50,30,14,0.6)', 1.1);
      line(l, run(-1.1), 'rgba(255,255,255,0.5)', 0.9);
    }
    const r = scatter(21);
    // Worn paint: bare wood where it has chipped.
    for (let i = 0; i < 26; i++) {
      const [x, y, s] = [8 + r() * 164, 28 + r() * 32, 0.6 + r() * 2.2];
      blob(l, x, y, s * 1.7, s * 0.5, 'rgba(140,92,50,0.7)');
      blob(l, x + 0.4, y + 0.4, s, s * 0.3, 'rgba(96,58,26,0.7)');
    }
    grain(l, 6, 70, 0, 170, 26, 62, 'rgba(90,64,34,0.25)');
    for (const x of [26, 58, 92, 126, 156]) for (const y of [36.5, 43, 56]) blob(l, x + (y - 36) * 0.1, y, 0.7, 0.7, 'rgba(70,46,20,0.7)');
    // Weed and slime near the keel.
    l.fillStyle = gradient(l, 54, 63, 'rgba(30,60,30,0)', 'rgba(24,52,30,0.25)');
    l.fillRect(0, 54, 184, 10);
    l.restore();
  });
  // Rail.
  solid(c, BOAT_BOX, { bulge: 2.4, detail: 0.6, gloss: 0.4, shadow: 2.4 }, (l) => {
    line(l, NEAR_RIM, '#8c5526', 5);
    l.save();
    l.translate(0, 0.2);
    line(l, NEAR_RIM, '#b87a3e', 3);
    l.restore();
  });
  solid(c, BOAT_BOX, { bulge: 2, detail: 0.3, gloss: 0.3, shadow: 1 }, (l) => {
    fill(l, 'M2 17 L9 19.5 L12 31 L7 29 Z', '#9a5f2c');
    fill(l, 'M179 13 L171.5 16 L168.5 28 L174 26 Z', '#9a5f2c');
  });
  // A buoy hung over the side as a fender.
  line(c, 'M34 29 L34 36', '#e8d8b0', 1.2);
  solid(c, [24, 30, 20, 22], { bulge: 5, gloss: 0.8, shadow: 2 }, (l) => {
    blob(l, 34, 42, 6, 7, '#f0842a');
    l.save();
    l.beginPath();
    l.ellipse(34, 42, 6, 7, 0, 0, Math.PI * 2);
    l.clip();
    fill(l, 'M26 40 h16 v4 h-16 Z', '#fbf3e2');
    l.restore();
    fill(l, 'M32.5 33.5 h3 v3 h-3 Z', '#c25d14');
  });
  // The oar, held in its lock.
  solid(c, BOAT_BOX, { bulge: 1.7, detail: 0.5, gloss: 0.4, shadow: 2.6 }, (l) => {
    line(l, 'M112 22 L164 54', '#c08a50', 3);
    fill(l, 'M160 49 C167 49 178 57 180 65 C178 69 170 68 164 62 C160 58 158 53 160 49 Z', '#d29c60');
    line(l, 'M164 54 L175 63', '#9c6a34', 1.4);
  });
  solid(c, [120, 20, 18, 20], { bulge: 1.3, gloss: 1, shadow: 1 }, (l) => line(l, 'M126 28 Q126 34 129.5 34 Q133.5 34 133.5 29 M129.5 34 V38', '#a9b4bb', 1.9));
  // A brass lantern on the bow post.
  solid(c, [158, 0, 22, 22], { bulge: 1.6, gloss: 1, shadow: 1 }, (l) => {
    line(l, 'M166 6 Q169.5 0.5 173 6', '#8a6a24', 1);
    fill(l, 'M165 6 h9 l1.5 3 h-12 Z M164.5 16.5 h10 v2.5 h-10 Z', '#c9962e');
    fill(l, 'M165.5 9 h8 v7.5 h-8 Z', '#ffe9a0');
  });
  const glow = c.createRadialGradient(169.5, 12.5, 0.5, 169.5, 12.5, 9);
  glow.addColorStop(0, 'rgba(255,240,170,0.85)');
  glow.addColorStop(1, 'rgba(255,200,80,0)');
  blob(c, 169.5, 12.5, 9, 9, glow);
}

export const FISHER = { width: 48, height: 60 };

/** The fisher without the casting arm and rod; those move and are drawn each frame. */
export function paintFisher(c: Ctx) {
  const box = [0, 0, FISHER.width, FISHER.height] as const;
  // Shirt, then an open canvas vest with pockets.
  solid(c, box, { bulge: 8, detail: 0.6, shadow: 1 }, (l) => {
    const shirt = 'M10 60 C7 42 10 31 20 29 L28 29 C37 31 40 42 38 60 Z';
    fill(l, shirt, '#3d6f96');
    l.save();
    l.clip(new Path2D(shirt));
    for (let i = 0; i < 9; i++) line(l, `M${6 + i * 4.6} 26 L${5 + i * 4.8} 60`, 'rgba(16,40,66,0.4)', 1);
    for (let i = 0; i < 7; i++) line(l, `M4 ${31 + i * 5} h40`, 'rgba(160,205,232,0.35)', 1);
    l.restore();
  });
  solid(c, box, { bulge: 5, detail: 0.7, shadow: 1.6 }, (l) => {
    fill(l, 'M12 60 C9.5 44 12 33 20 30 C22 40 22 50 20.5 60 Z M37 60 C39 45 36.5 34 28.5 30 C31 40 31.5 50 31 60 Z', '#c69a4c');
    line(l, 'M20 31 C22 40 22 50 20.5 60 M28.7 31 C31 40 31.5 50 31 60', '#8a6424', 0.9);
  });
  solid(c, box, { bulge: 1.8, detail: 0.6, shadow: 1.2 }, (l) => fill(l, 'M12.5 47 h7 v7.5 h-7 Z M32 47 h5 v7.5 h-5 Z M13 38 h5 v4.5 h-5 Z', '#ad8138'));
  line(c, 'M12.5 49.2 h7 M32 49.2 h5', '#6e4e18', 0.8);
  // A lure pinned to the chest.
  blob(c, 34.2, 41, 1.3, 1.3, '#e8402c');
  line(c, 'M34.2 42 q1.5 2 0.2 3', '#e9eef0', 0.6);
  // Neck, head and ear.
  solid(c, box, { bulge: 5, gloss: 0.15, shadow: 1.4 }, (l) => fill(l, 'M20 24 h8 v7 C26 33.5 22 33.5 20 31 Z', '#c4875c'));
  solid(c, box, { bulge: 8, detail: 0.3, gloss: 0.22, shadow: 1.6 }, (l) => {
    fill(l, 'M14 18 C13 9 34 8 34 17 C34.5 18.5 37.2 20.5 36.6 22 C36 23.2 34.5 22.8 34 23.4 C33.5 29 28 31 23 30 C17 29 14.5 24 14 18 Z', '#f4b78c');
    blob(l, 31, 22.6, 2.6, 1.7, 'rgba(222,110,80,0.4)');
  });
  solid(c, box, { bulge: 1.6, shadow: 0.8 }, (l) => blob(l, 18.6, 20.6, 1.9, 2.7, '#d39267'));
  // Beard and moustache, combed in strands.
  solid(c, box, { bulge: 4.5, detail: 1.1, shadow: 1.2 }, (l) => {
    const beard = 'M15 20 C15.5 23 19 24.5 22 24 C26 24.2 30 23.6 34 24 C35 25 34.5 26 33.5 26.5 C33.5 32 28 35.5 23.5 34.5 C17 33 14.5 27 15 20 Z';
    fill(l, beard, '#7a6350');
    l.save();
    l.clip(new Path2D(beard));
    const r = scatter(3);
    for (let i = 0; i < 46; i++) {
      const x = 14 + r() * 21;
      line(l, `M${x} ${20 + r() * 9} q${(r() - 0.5) * 2} 3 ${(24 - x) * 0.12} 6`, r() < 0.5 ? '#54402f' : '#b19c84', 0.6);
    }
    l.restore();
  });
  line(c, 'M29 26.8 q2.5 0.8 4.4 -0.3', '#4a2c20', 0.9);
  blob(c, 30.2, 18.2, 1.8, 1.4, '#fdf6ec');
  blob(c, 30.8, 18.3, 1.05, 1.15, '#20160f');
  blob(c, 31.1, 17.9, 0.35, 0.35, '#ffffff');
  line(c, 'M27.6 16.3 q2.6 -1.5 5 -0.3', '#5e4a38', 1.3);
  // Straw hat: the brim is a disc seen a little from above, the crown rises through it.
  solid(c, box, { bulge: 2.6, detail: 0.9, shadow: 1.5 }, (l) => {
    blob(l, 24, 12.4, 21, 5.2, '#c8a05a', 0.05);
    for (let i = 1; i < 5; i++) {
      l.strokeStyle = i % 2 ? 'rgba(110,76,26,0.5)' : 'rgba(255,236,180,0.5)';
      l.lineWidth = 0.8;
      l.beginPath();
      l.ellipse(24, 12.4, 21 - i * 2.2, 5.2 - i * 0.6, 0.05, 0, Math.PI * 2);
      l.stroke();
    }
  });
  solid(c, box, { bulge: 6, detail: 0.8, shadow: 1.5 }, (l) => {
    const crown = 'M13 12 C12.5 -1 35.5 -1 35 12.5 C30 15.5 18 15.5 13 12 Z';
    fill(l, crown, '#d3ac66');
    l.save();
    l.clip(new Path2D(crown));
    for (let i = 0; i < 7; i++) line(l, `M10 ${1 + i * 2} q14 3 28 0`, 'rgba(110,76,26,0.4)', 0.7);
    fill(l, 'M10 8 C18 11.5 30 11.5 38 8 L38 12 C30 15.5 18 15.5 10 12 Z', '#2f5c42');
    l.restore();
  });
  // A feather in the band.
  solid(c, [10, 0, 14, 16], { bulge: 1.2, detail: 0.5, shadow: 0.8 }, (l) => fill(l, 'M17.5 12 C13 8 12.5 3.5 14.5 0.8 C18 3 19 8 18.5 12 Z', '#e4562e'));
}

/** `grip` is where a hook holds a thing: here the lip of the shell. */
export const PEARL = { width: 52, height: 44, grip: { x: 26, y: 7 } };

/** Half of a scallop: a fan of rounded ribs from the hinge to a wavy lip. */
function valve(c: Ctx, hinge: number, lip: number, colours: [string, string], shadow: number) {
  const up = lip < hinge ? -1 : 1;
  const ribs = 9;
  const at = (t: number, k = 1) => {
    const x = 26 + (t - 0.5) * 47 * k;
    return [x, hinge + (lip - hinge) * (0.42 + 0.58 * Math.sin(Math.PI * t)) * k] as const;
  };
  let d = `M26 ${hinge + up * -2}`;
  for (let i = 0; i <= ribs; i++) {
    const [x, y] = at(i / ribs);
    const [mx, my] = at((i - 0.5) / ribs, 1.09);
    d += i ? ` Q${mx} ${my} ${x} ${y}` : ` L${x} ${y}`;
  }
  solid(c, [0, 0, PEARL.width, PEARL.height], { bulge: 4, detail: 1.6, gloss: 0.5, shadow }, (l) => {
    fill(l, `${d} Z`, gradient(l, Math.min(hinge, lip), Math.max(hinge, lip), ...colours));
    for (let i = 0; i <= ribs; i++) line(l, `M26 ${hinge} L${at(i / ribs).join(' ')}`, 'rgba(120,70,60,0.45)', 1.1);
    for (let i = 0; i < ribs; i++) line(l, `M26 ${hinge} L${at((i + 0.5) / ribs, 0.98).join(' ')}`, 'rgba(255,255,255,0.55)', 1.3);
    // Growth rings.
    for (const k of [0.55, 0.78]) line(l, Array.from({ length: 13 }, (_, i) => `${i ? 'L' : 'M'}${at(i / 12, k).join(' ')}`).join(' '), 'rgba(190,110,110,0.4)', 1);
  });
}

/** An open scallop with a pearl on its cushion. */
export function paintPearl(c: Ctx) {
  valve(c, 32, 4, ['#ffe9e2', '#e8a9a8'], 0);
  valve(c, 33, 42, ['#e6b48e', '#b4745a'], 2);
  solid(c, [6, 26, 40, 14], { bulge: 3, gloss: 0.7, shadow: 1 }, (l) => fill(l, 'M8 33 C12 28.5 20 30.5 26 29.5 C33 30.5 40 28.5 44 33 C40 38 12 38 8 33 Z', '#ffd3cf'));
  const g = c.createRadialGradient(22, 21, 1, 26, 25, 11);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.45, '#fbeef4');
  g.addColorStop(0.75, '#d9c6e2');
  g.addColorStop(0.92, '#9c93bd');
  g.addColorStop(1, '#e8d6e6');
  blob(c, 26.6, 33.4, 9, 2.4, 'rgba(110,40,60,0.5)');
  blob(c, 26, 25, 9, 9, g);
  blob(c, 22.8, 21, 2.6, 1.8, '#ffffff', -0.6);
  blob(c, 29.6, 30.4, 3, 1.2, 'rgba(255,214,206,0.8)', -0.5);
}

export const BOOT = { width: 50, height: 46, grip: { x: 27, y: 6 } };

/** A worn leather boot, its mouth open towards the eye. */
export function paintBoot(c: Ctx) {
  const box = [0, 0, BOOT.width, BOOT.height] as const;
  const r = scatter(8);
  solid(c, box, { bulge: 2.4, detail: 0.5, gloss: 0.15 }, (l) => {
    fill(l, 'M8 38 L46 37 C47.5 41 46 44 42 44 L27 44 L25.5 42 L21 44 L10 44 C7.5 43 7.5 41 8 38 Z', '#2e2620');
    for (let x = 11; x < 45; x += 3.6) line(l, `M${x} 41 v3`, '#14100c', 1.3);
  });
  solid(c, box, { bulge: 8, detail: 1.1, gloss: 0.55, shine: 16, shadow: 1.4 }, (l) => {
    const leather = 'M10 7 C16 9.5 24 9.5 30 6 C31 14 29 19 32 23 C37 27 47 27 47.5 35 C47.5 38 45 39 42 39 L9 39.5 C6 32 9 26 8.5 20 Z';
    fill(l, leather, gradient(l, 6, 40, '#6e5342', '#54392a', '#3f2a1e'));
    l.save();
    l.clip(new Path2D(leather));
    for (let i = 0; i < 60; i++) blob(l, 8 + r() * 40, 8 + r() * 31, 0.4 + r() * 1.8, 0.3 + r() * 0.8, r() < 0.5 ? 'rgba(24,12,6,0.4)' : 'rgba(196,152,112,0.4)', r() * 3);
    // Creases at the ankle, a stitched toe cap and heel.
    for (const y of [22, 25, 28]) line(l, `M10 ${y} q8 3 17 -0.5`, 'rgba(20,10,4,0.55)', 1.1);
    line(l, 'M37 26 C34 30 34 35 36 39 M16 39 C16 33 14 30 9 29', 'rgba(20,10,4,0.65)', 1.2);
    // Lake weed has settled on the toe.
    for (let i = 0; i < 22; i++) blob(l, 34 + r() * 12, 27 + r() * 4, 0.8 + r() * 1.6, 0.6 + r(), 'rgba(92,132,60,0.75)');
    l.restore();
  });
  c.setLineDash([1.4, 1.2]);
  line(c, 'M38.2 26.6 C35.4 30.5 35.4 35 37.2 38.6 M10 36.8 L46 36', '#c9a878', 0.7);
  c.setLineDash([]);
  // The mouth, with the tongue standing up in it.
  blob(c, 20, 6.8, 9.6, 2.9, '#120b07', -0.06);
  solid(c, box, { bulge: 1.4, gloss: 0.3, shadow: 1 }, (l) => {
    l.strokeStyle = '#8a6a50';
    l.lineWidth = 1.6;
    l.beginPath();
    l.ellipse(20, 6.8, 10, 3.1, -0.06, 0, Math.PI * 2);
    l.stroke();
    fill(l, 'M22 9 C22 4 23.5 1.5 27 1.5 C30 2 30 6 29 10 Z', '#7a5a44');
  });
  solid(c, box, { bulge: 0.9, gloss: 0.4, shadow: 1 }, (l) => {
    for (const y of [12.5, 17, 21.5]) line(l, `M20.5 ${y} L30.5 ${y + 2.6} M30 ${y - 1} L21 ${y + 3}`, '#e2d2b0', 1.2);
    line(l, 'M26 11 C32 6 37 9 33.5 14 M26 11 C34 12 37 17 34.5 22', '#e2d2b0', 1.2);
  });
  for (const y of [12.5, 17, 21.5]) {
    blob(c, 20.5, y, 1.2, 1.2, '#d8b060');
    blob(c, 20.5, y, 0.5, 0.5, '#2a1a0c');
  }
  speckle(c, 4, 14, 12, 44, 36, 40, 0.8, 'rgba(200,180,140,0.5)');
}

/** `bend` is the point of contact, `eye` where the line is tied. */
export const HOOK = { width: 18, height: 32, bendY: 23, bend: { x: 7.2, y: 23 }, eye: { x: 11, y: 2.4 } };

/** A forged steel hook with a bound eye. The point of contact is in the bend. */
export function paintHook(c: Ctx) {
  const box = [0, 0, HOOK.width, HOOK.height] as const;
  // A dark skin keeps it clear against bright water.
  const shank = 'M11 8 L11 20.5 C11 30 3 30 3 21.5 L3 17.5';
  const barb = 'M3 13.5 L1.6 19 L4.6 18.6 L7 22 Z';
  line(c, shank, 'rgba(14,24,34,0.75)', 4.4);
  fill(c, barb, 'rgba(14,24,34,0.75)', 'rgba(14,24,34,0.75)', 1.6);
  c.strokeStyle = 'rgba(14,24,34,0.75)';
  c.lineWidth = 3.6;
  c.beginPath();
  c.arc(11, 4.6, 2.8, 0, Math.PI * 2);
  c.stroke();
  solid(c, box, { bulge: 1.5, depth: 1.2, gloss: 1.1, shine: 14 }, (l) => {
    line(l, shank, '#aebbc5', 3);
    fill(l, barb, '#c3ced6');
    l.strokeStyle = '#aebbc5';
    l.lineWidth = 2.2;
    l.beginPath();
    l.arc(11, 4.6, 2.8, 0, Math.PI * 2);
    l.stroke();
  });
  solid(c, box, { bulge: 1.4, detail: 1, shadow: 0.6 }, (l) => {
    for (let y = 8.6; y < 14; y += 1.2) line(l, `M9.3 ${y + 0.5} L12.7 ${y}`, y % 2.4 < 1.2 ? '#d93a28' : '#f06a42', 1.3);
  });
}
