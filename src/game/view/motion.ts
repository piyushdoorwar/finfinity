export interface Point { x: number; y: number }

/** Sideways offset of a body point; `along` runs from 0 at the nose to 1 at the tail tip. */
export const bodyWave = (along: number, phase: number, amplitude: number) =>
  amplitude * (0.08 + 0.92 * along * along) * Math.sin(phase - along * 3.6);

/** Tail beats in radians per second. */
export const tailRate = (speed: number, hooked: boolean) => (hooked ? 22 : 3 + speed * 0.09);

const TURN_SECONDS = 0.3;
export function turnTowards(facing: number, target: 1 | -1, seconds: number): number {
  const stride = (2 / TURN_SECONDS) * seconds;
  return target > facing ? Math.min(target, facing + stride) : Math.max(target, facing - stride);
}

/** Points from `from` to `to`, hanging `sag` units below the straight line at its middle. */
export const lineCurve = (from: Point, to: Point, sag: number, parts: number): Point[] =>
  Array.from({ length: parts + 1 }, (_, i) => {
    const t = i / parts;
    return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t + sag * 4 * t * (1 - t) };
  });

/**
 * C1: places a drawing so that its grip sits on the hook and its middle hangs along `pull`.
 * `grip` is measured from the drawing's middle, before it is flipped to its facing.
 */
export function hang(hook: Point, grip: Point, facing: 1 | -1, pull: Point, sway: number) {
  const gx = grip.x * facing;
  const rotation = Math.atan2(pull.y, pull.x) - Math.atan2(-grip.y, -gx) + sway;
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  return { x: hook.x - gx * cos + grip.y * sin, y: hook.y - gx * sin - grip.y * cos, rotation };
}

/** A damped spring: what gives motion its lag, overshoot and settle. */
export function spring(stiffness: number, damping: number, start = 0) {
  let speed = 0;
  return {
    value: start,
    kick(impulse: number) {
      speed += impulse;
    },
    step(target: number, seconds: number) {
      // Sub-steps keep a stiff spring stable on slow frames.
      for (let left = seconds; left > 0; left -= 1 / 120) {
        const dt = Math.min(left, 1 / 120);
        speed += (stiffness * (target - this.value) - damping * speed) * dt;
        this.value += speed * dt;
      }
      return this.value;
    },
  };
}
