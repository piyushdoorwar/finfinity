import { WATER_Y } from './rules/config';
import { aimAt, nudgeAim } from './rules/game';
import type { Session } from './session';
import { toWorld as viewportToWorld } from './view/viewport';

const KEY_AIM_SPEED = 1.6; // radians per second
const LEFT = ['ArrowLeft', 'KeyA'];
const RIGHT = ['ArrowRight', 'KeyD'];

/** Pointer and keyboard controls. Returns a per-frame update and a teardown. */
export function bindInput(stage: HTMLElement, canvas: HTMLCanvasElement, session: Session) {
  const held = new Set<string>();
  let aiming: number | null = null;
  const abort = new AbortController();
  const { signal } = abort;

  const toWorld = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    return viewportToWorld(box.width, box.height, event.clientX - box.left, event.clientY - box.top, session.game);
  };
  const inWater = (p: { x: number; y: number }) =>
    p.x >= 0 && p.x <= session.game.width && p.y > WATER_Y && p.y <= session.game.height;
  const release = () => {
    held.clear();
    aiming = null;
  };

  stage.addEventListener(
    'pointerdown',
    (event) => {
      if (!session.active || !event.isPrimary || event.button !== 0) return;
      const point = toWorld(event);
      if (!inWater(point)) return;
      aimAt(session.game, point.x, point.y);
      aiming = event.pointerId;
      stage.setPointerCapture(event.pointerId);
    },
    { signal },
  );
  stage.addEventListener(
    'pointermove',
    (event) => {
      const hovering = event.pointerType === 'mouse' && aiming === null;
      if (!session.active || !(hovering || aiming === event.pointerId)) return;
      const point = toWorld(event);
      if (inWater(point)) aimAt(session.game, point.x, point.y);
    },
    { signal },
  );
  stage.addEventListener(
    'pointerup',
    (event) => {
      if (aiming !== event.pointerId) return;
      aiming = null;
      const point = toWorld(event);
      if (session.active && inWater(point) && aimAt(session.game, point.x, point.y)) session.cast();
    },
    { signal },
  );
  stage.addEventListener('pointercancel', release, { signal });

  window.addEventListener(
    'keydown',
    (event) => {
      if (event.code === 'Escape') {
        if (!event.repeat) session.setPaused(!session.paused);
        release();
        return;
      }
      // Leave Space to a focused button so keyboard users can press it.
      if (event.target instanceof HTMLButtonElement) return;
      if (event.code === 'Space') {
        event.preventDefault();
        if (!event.repeat) session.cast();
      }
      if (LEFT.includes(event.code) || RIGHT.includes(event.code)) held.add(event.code);
    },
    { signal },
  );
  window.addEventListener('keyup', (event) => void held.delete(event.code), { signal });
  const background = () => {
    release();
    session.setPaused(true);
  };
  window.addEventListener('blur', background, { signal });
  document.addEventListener('visibilitychange', () => document.hidden && background(), { signal });

  return {
    update(seconds: number) {
      if (!session.active) return;
      const turn = Number(LEFT.some((k) => held.has(k))) - Number(RIGHT.some((k) => held.has(k)));
      if (turn) nudgeAim(session.game, turn * KEY_AIM_SPEED * seconds);
    },
    destroy: () => abort.abort(),
  };
}
