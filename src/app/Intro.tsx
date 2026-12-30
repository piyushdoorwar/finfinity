import { useEffect, useRef } from 'react';
import { HOOK, paintHook } from '../game/view/scenery';
import { LOOKS, paintSpecies, scatter, type Species } from '../game/view/species';

const SEEN = 'finfinity.intro';
const END = 4400;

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

const sprite = (width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) => {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  draw(canvas.getContext('2d')!);
  return canvas;
};
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const out = (v: number) => 1 - (1 - clamp(v)) ** 3;

/** A school swims by, a hook drops, a clownfish takes it, and the name rises. */
export function Intro({ onDone }: { onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const c = canvas.getContext('2d')!;
    const art = (species: Species) => sprite(400, LOOKS[species].height * 2, (x) => (x.scale(2, 2), paintSpecies(x, species)));
    const fish = Object.fromEntries((Object.keys(LOOKS) as Species[]).map((s) => [s, art(s)])) as Record<Species, HTMLCanvasElement>;
    const hook = sprite(HOOK.width * 6, HOOK.height * 6, (x) => (x.scale(6, 6), paintHook(x)));
    const random = scatter(12);
    const bubbles = Array.from({ length: 50 }, () => [random(), random(), 2 + random() * 5, 30 + random() * 80]);
    // [species, depth 0..1, length as a share of the width, delay, direction]
    const school: [Species, number, number, number, 1 | -1][] = [
      ['tigerbarb', 0.16, 0.09, 0, 1], ['platy', 0.82, 0.1, 150, -1], ['bluetang', 0.72, 0.13, 300, 1],
      ['angelfish', 0.24, 0.12, 500, -1], ['anthias', 0.9, 0.09, 700, 1], ['carp', 0.88, 0.2, 200, -1],
    ];

    /** Draws a fish centred at (x, y), its body waving. */
    const swim = (image: HTMLCanvasElement, x: number, y: number, length: number, t: number, heading: number, angle = 0) => {
      const height = (length * image.height) / image.width;
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.scale(heading, 1);
      const slices = 24;
      for (let i = 0; i < slices; i++) {
        const along = 1 - (i + 0.5) / slices;
        const wave = height * 0.1 * along * along * Math.sin(t / 90 - along * 3.6);
        c.drawImage(image, (i * image.width) / slices, 0, image.width / slices, image.height, -length / 2 + (i * length) / slices, -height / 2 + wave, length / slices + 1, height);
      }
      c.restore();
    };

    let frame = 0;
    const start = performance.now();
    const draw = (now: number) => {
      const t = now - start;
      const ratio = Math.min(devicePixelRatio, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * ratio)) Object.assign(canvas, { width: Math.round(w * ratio), height: Math.round(h * ratio) });
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      const sea = c.createLinearGradient(0, 0, 0, h);
      sea.addColorStop(0, '#2fb0c4');
      sea.addColorStop(0.5, '#0d5f86');
      sea.addColorStop(1, '#04203a');
      c.fillStyle = sea;
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 5; i++) {
        const x = w * (0.1 + i * 0.22) + Math.sin(t / 900 + i) * 30;
        c.fillStyle = 'rgba(220,255,245,0.07)';
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x + w * 0.05, 0);
        c.lineTo(x - w * 0.09, h);
        c.lineTo(x - w * 0.18, h);
        c.fill();
      }
      for (const [bx, by, size, speed] of bubbles) {
        const y = (((by * h - (t / 1000) * speed) % h) + h) % h;
        c.strokeStyle = 'rgba(220,250,255,0.45)';
        c.lineWidth = 1;
        c.beginPath();
        c.arc(bx * w + Math.sin(t / 400 + size) * 4, y, size, 0, Math.PI * 2);
        c.stroke();
      }
      const unit = Math.max(w, 560);
      for (const [species, depth, size, delay, heading] of school) {
        const k = (t - delay) / 3600;
        const x = heading > 0 ? -unit * 0.15 + k * unit * 1.2 : w + unit * 0.15 - k * unit * 1.2;
        swim(fish[species], x, h * depth + Math.sin(t / 500 + delay) * 8, unit * size, t + delay, heading);
      }
      // The hook drops; the clownfish rushes in, bites and is pulled up a little.
      const length = unit * 0.2;
      const restY = h * 0.5;
      const pulled = out((t - 1900) / 700) * h * 0.14;
      const hookY = -40 + out(t / 900) * (restY + 40) - pulled;
      const hookX = w / 2;
      c.strokeStyle = 'rgba(245,251,255,0.9)';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(hookX, 0);
      c.lineTo(hookX, hookY - 20);
      c.stroke();
      const size = unit * 0.0016;
      c.drawImage(hook, hookX - 9 * size * 2, hookY - 22 * size * 2, HOOK.width * size * 2, HOOK.height * size * 2);
      const rush = out((t - 700) / 1100);
      const hooked = t > 1800;
      const x = hooked ? hookX : -length + rush * (hookX - length / 2 + length);
      const y = hooked ? hookY + length * 0.42 : restY + Math.sin(rush * 6) * 20 * (1 - rush);
      const tilt = hooked ? -1.15 * out((t - 1800) / 250) + Math.sin(t / 110) * 0.14 : 0;
      swim(fish.clownfish, x, y, length, hooked ? t * 2 : t, 1, tilt);
      // The name, letter by letter.
      const name = 'Finfinity';
      c.font = `800 ${Math.min(w * 0.13, 92)}px 'Anek Latin Variable', system-ui, sans-serif`;
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      let left = w / 2 - c.measureText(name).width / 2;
      [...name].forEach((letter, i) => {
        const k = clamp((t - 2100 - i * 90) / 420);
        const pop = 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
        c.globalAlpha = clamp(k * 3);
        c.lineWidth = 8;
        c.strokeStyle = '#06263d';
        const ty = h * 0.74 + (1 - pop) * 60;
        c.strokeText(letter, left, ty);
        c.fillStyle = '#ffdd55';
        c.fillText(letter, left, ty);
        left += c.measureText(letter).width;
      });
      c.globalAlpha = clamp((t - 3100) / 400) * 0.85;
      c.font = `500 ${Math.min(w * 0.045, 20)}px 'Anek Latin Variable', system-ui, sans-serif`;
      c.textAlign = 'center';
      c.fillStyle = '#eef7fb';
      c.fillText('Aim. Cast. Catch.', w / 2, h * 0.74 + Math.min(w * 0.1, 66));
      c.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    const end = setTimeout(onDone, END);
    return () => {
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
