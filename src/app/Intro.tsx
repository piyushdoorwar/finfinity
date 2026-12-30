import { useEffect, useRef } from 'react';
import { WATER_Y } from '../game/rules/config';
import { LOOKS, scatter, type Species } from '../game/view/species';
import { order, type Picture } from '../game/view/studio';
import { BOAT, FISHER, HOOK } from '../game/view/tackle';
import { BLEED } from '../game/view/viewport';

const SEEN = 'finfinity.intro';
const END = 6000;

/** W1: once per visit, and never where someone has asked for less motion. */
export function introDue(): boolean {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    if (sessionStorage.getItem(SEEN)) return false;
    sessionStorage.setItem(SEEN, 'yes');
    return true;
  } catch {
    return false;
  }
}

type Ctx = CanvasRenderingContext2D;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** How far through the span from `from` to `to`, eased at both ends. */
const span = (t: number, from: number, to: number) => {
  const k = clamp((t - from) / (to - from));
  return k * k * (3 - 2 * k);
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

const CENTRE = 400;
/** Where the clownfish takes the hook. */
const BITE = { x: CENTRE, y: 390, at: 2350 };
const LEAP = 3650;
/** The loop the fish flies: the sign for infinity, in the sky. */
const loop = (a: number) => ({ x: CENTRE + (150 * Math.cos(a)) / (1 + Math.sin(a) ** 2), y: -40 + (190 * Math.sin(a) * Math.cos(a)) / (1 + Math.sin(a) ** 2) });

/**
 * The opening: from the boat down into the lake, a bite, a race back up, and the fish
 * leaps out to draw an infinity sign over the name.
 */
export function Intro({ onDone }: { onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const c = canvas.getContext('2d')!;
    // An upright screen sees further down, so its bed lies deeper.
    const lake = { width: 800, height: innerHeight > innerWidth ? 800 : 600 };
    const closed = new AbortController();
    const get = (art: string, res: number) => order({ art, res, lake }, closed.signal);
    const all = Promise.all([
      Promise.all([get('sky', 1), get('deep', 1), get('boatback', 3), get('boat', 3), get('fisher', 3), get('hook', 5)]),
      Promise.all((Object.keys(LOOKS) as Species[]).map(async (s) => [s, await get(s, s === 'clownfish' || s === 'grasscarp' ? 2 : 1.2)] as const)),
    ]);
    let [sky, deep, boatBack, boat, fisher, hook]: Picture[] = [];
    let fish = {} as Record<Species, Picture>;
    const random = scatter(12);
    const bubbles = Array.from({ length: 70 }, () => [random(), random(), 1.5 + random() * 4, 30 + random() * 70]);
    const sparks = Array.from({ length: 36 }, () => [random() * Math.PI * 2, 60 + random() * 190, 1.5 + random() * 3.5]);
    // [species, x at the start, depth, length, speed a second, how near (1 is the hook's own plane)]
    const school: [Species, number, number, number, number, number][] = [
      ['tigerbarb', 60, 250, 46, 70, 0.6], ['platy', 700, 300, 48, -55, 0.6], ['tigerbarb', 20, 276, 40, 74, 0.5],
      ['carp', 640, 470, 120, -45, 0.8], ['bluetang', 90, 430, 70, 60, 1], ['angelfish', 760, 340, 76, -80, 1],
      ['anthias', -80, 360, 66, 90, 1], ['grasscarp', -300, 520, 190, 120, 1.5],
    ];

    /** Draws a fish centred at (x, y), its body waving. */
    const swim = (image: Picture, x: number, y: number, length: number, t: number, heading: number, angle = 0, beat = 1) => {
      const height = (length * image.height) / image.width;
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.scale(heading, 1);
      const slices = 26;
      for (let i = 0; i < slices; i++) {
        const along = 1 - (i + 0.5) / slices;
        const wave = height * 0.11 * along * along * Math.sin((t * beat) / 95 - along * 3.6);
        c.drawImage(image, (i * image.width) / slices, 0, image.width / slices, image.height, -length / 2 + (i * length) / slices, -height / 2 + wave, length / slices + 0.8, height);
      }
      c.restore();
    };
    const splash = (x: number, y: number, age: number) => {
      if (age < 0 || age > 900) return;
      const k = age / 900;
      c.fillStyle = `rgba(234,252,255,${1 - k})`;
      for (const [angle, speed, size] of sparks) {
        c.beginPath();
        c.arc(x + Math.cos(angle) * speed * k, y - Math.abs(Math.sin(angle)) * speed * k * 1.3 + 260 * k * k, size * (1 - k * 0.5), 0, Math.PI * 2);
        c.fill();
      }
      c.strokeStyle = `rgba(255,255,255,${1 - k})`;
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(x, y, 20 + 110 * k, 5 + 22 * k, 0, 0, Math.PI * 2);
      c.stroke();
    };

    let frame = 0;
    let start = 0;
    const draw = (now: number) => {
      const t = now - start;
      const ratio = Math.min(devicePixelRatio, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * ratio)) Object.assign(canvas, { width: Math.round(w * ratio), height: Math.round(h * ratio) });
      // The camera: down with the hook, a jolt at the bite, up with the fish.
      const zoom = Math.min(w / 430, h / 560) * mix(1.12, 1, span(t, 0, 1600));
      const depth = mix(mix(95, BITE.y - 40, span(t, 650, 1900)), 20, span(t, 2800, 3700));
      const jolt = t > BITE.at && t < BITE.at + 300 ? Math.sin(t / 14) * 7 * (1 - (t - BITE.at) / 300) : 0;
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      c.fillStyle = '#062c4c';
      c.fillRect(0, 0, w, h);
      c.translate(w / 2 + jolt, h / 2);
      c.scale(zoom, zoom);
      c.translate(-CENTRE, -depth);
      c.drawImage(sky, -BLEED.x, -BLEED.top);
      c.drawImage(deep, -BLEED.x, WATER_Y);

      // Light slanting down from the surface.
      for (let i = -3; i < 8; i++) {
        const x = i * 140 + Math.sin(t / 900 + i) * 26;
        const ray = c.createLinearGradient(0, WATER_Y, 0, 620);
        ray.addColorStop(0, 'rgba(220,255,245,0.16)');
        ray.addColorStop(1, 'rgba(220,255,245,0)');
        c.fillStyle = ray;
        c.beginPath();
        c.moveTo(x, WATER_Y);
        c.lineTo(x + 40, WATER_Y);
        c.lineTo(x - 90, 620);
        c.lineTo(x - 170, 620);
        c.fill();
      }
      for (const [species, x0, y, length, speed, near] of school) {
        // Far fish are small, faint and slow; near ones large and quick.
        const x = x0 + (speed * t) / 1000 * (near > 1 ? 2 : 1);
        c.globalAlpha = near < 1 ? near : 1;
        swim(fish[species], x, y + Math.sin(t / 520 + x0) * 7, length * Math.min(1, near + 0.2), t + x0, Math.sign(speed));
        c.globalAlpha = 1;
      }
      for (const [bx, by, size, speed] of bubbles) {
        const y = WATER_Y + ((((by * 600 - (t / 1000) * speed) % 600) + 600) % 600);
        c.strokeStyle = 'rgba(220,250,255,0.5)';
        c.lineWidth = 1;
        c.beginPath();
        c.arc(bx * 900 - 50 + Math.sin(t / 400 + size) * 4, y, size, 0, Math.PI * 2);
        c.stroke();
      }

      // The surface, then the boat riding on it.
      c.fillStyle = 'rgba(70,214,198,0.95)';
      c.strokeStyle = '#f2ffff';
      c.lineWidth = 3;
      c.beginPath();
      for (let x = -BLEED.x; x <= 800 + BLEED.x; x += 10) c.lineTo(x, WATER_Y + Math.sin(x * 0.045 + t / 420) * 2.6);
      c.stroke();
      const bob = Math.sin(t / 420) * 2.5;
      const dip = t > BITE.at ? Math.sin((t - BITE.at) / 110) * 7 * Math.exp(-(t - BITE.at) / 500) : 0;
      c.drawImage(boatBack, CENTRE - 6 - BOAT.width / 2, WATER_Y - BOAT.waterline + bob + dip, BOAT.width, BOAT.height);
      c.drawImage(fisher, CENTRE - 52, WATER_Y - 6 - FISHER.height + bob + dip, FISHER.width, FISHER.height);
      c.drawImage(boat, CENTRE - 6 - BOAT.width / 2, WATER_Y - BOAT.waterline + bob + dip, BOAT.width, BOAT.height);
      const rod = { x: CENTRE + (t > BITE.at && t < LEAP ? 8 : 0), y: WATER_Y - 46 + bob + (t > BITE.at && t < LEAP ? 14 : 0) };
      const limb = (d: string, width: number, [dark, body, lit]: string[]) => {
        c.lineCap = 'round';
        for (const [colour, k] of [[dark, 1], [body, 0.7], [lit, 0.24]] as const) {
          c.strokeStyle = colour;
          c.lineWidth = width * k;
          c.stroke(new Path2D(d));
        }
        c.lineCap = 'butt';
      };
      const hand = { x: CENTRE - 7, y: WATER_Y - 24 + bob + dip };
      limb(`M${hand.x - 5} ${hand.y + 9} Q${hand.x + 1} ${rod.y + 4} ${rod.x} ${rod.y}`, 3, ['#2a140a', '#8a4a22', '#f0b878']);
      limb(`M${CENTRE - 21} ${hand.y - 6} L${CENTRE - 17} ${hand.y + 7} L${hand.x - 3} ${hand.y + 1}`, 7.5, ['#1a3a56', '#3d6f96', '#9cc8e6']);
      limb(`M${hand.x - 1} ${hand.y} l0.5 -0.5`, 5.4, ['#8e5636', '#e8ae84', '#ffe0c4']);

      // The hook sinks, waits, and races back up with its catch.
      const hauled = span(t, BITE.at + 350, LEAP);
      const hookY = t < BITE.at ? mix(rod.y + 24, BITE.y, span(t, 450, 1750)) + Math.sin(t / 200) * 3 : mix(BITE.y + 18 * span(t, BITE.at, BITE.at + 250), WATER_Y + 6, hauled);
      if (t < LEAP) {
        c.strokeStyle = 'rgba(245,251,255,0.95)';
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(rod.x, rod.y);
        c.quadraticCurveTo(CENTRE + (t < BITE.at ? 26 * (1 - span(t, 900, 2000)) : 0), (rod.y + hookY) / 2, CENTRE, hookY - 18);
        c.stroke();
        c.drawImage(hook, CENTRE - 9, hookY - 22, HOOK.width, HOOK.height);
      }

      // The clownfish: curious, then quick.
      const length = 108;
      if (t < BITE.at) {
        const look = span(t, 1100, 1900);
        const lunge = span(t, 2100, BITE.at);
        const x = mix(mix(CENTRE - 420, CENTRE - 130, look), CENTRE - length * 0.42, lunge);
        swim(fish.clownfish, x, BITE.y + Math.sin(t / 260) * 9 * (1 - lunge), length, t, 1, 0, 1 + lunge * 2);
      } else if (t < LEAP) {
        const turn = span(t, BITE.at, BITE.at + 220);
        swim(fish.clownfish, CENTRE + Math.sin(t / 70) * 5, hookY + length * 0.42, length, t, 1, -1.35 * turn + Math.sin(t / 80) * 0.22, 2.6);
        // Bubbles torn loose by the struggle.
        c.strokeStyle = 'rgba(235,252,255,0.8)';
        for (let i = 0; i < 14; i++) {
          const age = ((t - BITE.at + i * 90) % 700) / 700;
          c.globalAlpha = 1 - age;
          c.beginPath();
          c.arc(CENTRE + Math.sin(i * 7) * 30 * age, hookY + 60 + age * 90, 2 + (i % 4), 0, Math.PI * 2);
          c.stroke();
        }
        c.globalAlpha = 1;
        const flash = 1 - (t - BITE.at) / 300;
        if (flash > 0) {
          c.strokeStyle = `rgba(255,240,170,${flash})`;
          c.lineWidth = 5 * flash;
          c.beginPath();
          c.arc(CENTRE, BITE.y, 20 + 90 * (1 - flash), 0, Math.PI * 2);
          c.stroke();
        }
      } else {
        // Out of the water and once around the infinity sign, leaving it written in light.
        const k = span(t, LEAP, LEAP + 1500);
        const join = span(t, LEAP, LEAP + 350);
        const angle = Math.PI / 2 + k * Math.PI * 2;
        const trail = (upTo: number, width: number, style: string) => {
          c.strokeStyle = style;
          c.lineWidth = width;
          c.lineCap = 'round';
          c.lineJoin = 'round';
          c.beginPath();
          for (let a = Math.PI / 2; a <= upTo + 0.001; a += 0.05) c.lineTo(loop(a).x, loop(a).y);
          c.stroke();
        };
        trail(angle, 22, 'rgba(255,200,60,0.22)');
        trail(angle, 11, '#ffb21c');
        trail(angle, 3.5, '#fff3b8');
        const here = loop(angle);
        const next = loop(angle + 0.06);
        const heading = next.x >= here.x ? 1 : -1;
        const tilt = Math.atan2(next.y - here.y, Math.abs(next.x - here.x)) * heading;
        swim(fish.clownfish, mix(CENTRE, here.x, join), mix(WATER_Y - 30, here.y, join), mix(length, 84, k), t, heading, tilt, 2);
      }
      splash(CENTRE, WATER_Y, t - (LEAP - 60));

      // The name rises letter by letter, in screen space.
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      const name = 'Finfinity';
      const size = Math.min(w * 0.17, h * 0.15, 108);
      c.font = `800 ${size}px 'Anek Latin Variable', system-ui, sans-serif`;
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      c.lineJoin = 'round';
      const baseline = h * 0.74;
      let left = w / 2 - c.measureText(name).width / 2;
      const first = left;
      [...name].forEach((letter, i) => {
        const k = clamp((t - 4300 - i * 70) / 420);
        const pop = 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
        c.globalAlpha = clamp(k * 3);
        const y = baseline + (1 - pop) * 70;
        c.lineWidth = size * 0.11;
        c.strokeStyle = '#06202f';
        c.strokeText(letter, left, y);
        c.fillStyle = '#f6c945';
        c.fillText(letter, left, y);
        left += c.measureText(letter).width;
      });
      // A glint passes across the finished name.
      const glint = (t - 5000) / 500;
      if (glint > 0 && glint < 1) {
        const x = mix(first, left, glint);
        c.save();
        c.beginPath();
        c.rect(x - 24, baseline - size, 48, size * 2);
        c.clip();
        c.fillStyle = '#fffbe6';
        c.fillText(name, first, baseline);
        c.restore();
      }
      c.globalAlpha = clamp((t - 4900) / 400);
      c.font = `600 ${size * 0.26}px 'Anek Latin Variable', system-ui, sans-serif`;
      c.textAlign = 'center';
      c.fillStyle = '#f4f8f6';
      c.fillText('Aim  ·  Cast  ·  Catch', w / 2, baseline + size * 0.82);
      c.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    };
    let end = 0;
    all.then(([things, swimmers]) => {
      if (closed.signal.aborted) return;
      [sky, deep, boatBack, boat, fisher, hook] = things;
      fish = Object.fromEntries(swimmers) as typeof fish;
      start = performance.now();
      frame = requestAnimationFrame(draw);
      end = window.setTimeout(onDone, END);
    }, onDone);
    return () => {
      closed.abort();
      cancelAnimationFrame(frame);
      clearTimeout(end);
    };
  }, []);
  return (
    <button className="intro" autoFocus onClick={onDone} aria-label="Finfinity. Skip the opening">
      <canvas ref={ref} />
    </button>
  );
}
