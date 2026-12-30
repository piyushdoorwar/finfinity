/** The worker: paints what it is asked for, one order at a time. */
import { paint, type Order } from './paintings';

const post = postMessage as unknown as (message: unknown, transfer: Transferable[]) => void;

onmessage = ({ data }: MessageEvent<Order>) => {
  const image = (paint(data) as unknown as OffscreenCanvas).transferToImageBitmap();
  post(image, [image]);
};
