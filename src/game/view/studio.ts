/** Z10: hands paintings to a few workers, so the page keeps moving while they are made. */
import { paint, type Order } from './paintings';

export type Picture = ImageBitmap | HTMLCanvasElement;
interface Task {
  order: Order;
  signal?: AbortSignal;
  done: (picture: Picture) => void;
  failed: (reason: unknown) => void;
}

const queue: Task[] = [];
let workers = 0;
let broken = typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined';
let timer = 0;

const most = () => Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 2) - 1));
const next = () => {
  while (queue[0]?.signal?.aborted) queue.shift();
  return queue.shift();
};

/** Without workers, the page paints for itself, with a pause for breath after each. */
function byHand() {
  timer ||= window.setTimeout(() => {
    timer = 0;
    const task = next();
    if (!task) return;
    try {
      task.done(paint(task.order));
    } catch (reason) {
      task.failed(reason);
    }
    byHand();
  }, 8);
}

function start(worker: Worker) {
  const task = next();
  if (!task) {
    // Nothing left to do: let the worker and its memory go.
    worker.terminate();
    workers--;
    return;
  }
  worker.onmessage = ({ data }: MessageEvent<ImageBitmap>) => {
    if (task.signal?.aborted) data.close();
    else task.done(data);
    start(worker);
  };
  worker.onerror = () => {
    broken = true;
    worker.terminate();
    workers--;
    queue.unshift(task);
    byHand();
  };
  worker.postMessage(task.order);
}

function pump() {
  if (broken) return byHand();
  while (workers < most() && queue.length) {
    workers++;
    start(new Worker(new URL('./painter.ts', import.meta.url), { type: 'module' }));
  }
}

/** Resolves with the painting. Once `signal` is aborted it may never settle. */
export const order = (what: Order, signal?: AbortSignal) =>
  new Promise<Picture>((done, failed) => {
    queue.push({ order: what, signal, done, failed });
    // Orders placed together are shared out together.
    queueMicrotask(pump);
  });
