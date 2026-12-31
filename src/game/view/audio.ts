import type { GameEvent } from './events';

const KEY = 'finfinity.muted';
const read = () => {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
};

/** Sounds are synthesized, so there are no audio files to load or license. */
export function createAudio() {
  let context: AudioContext | null = null;
  let muted = read();

  const tone = (from: number, to: number, seconds: number, volume: number, type: OscillatorType = 'sine', delay = 0) => {
    const c = context!;
    const start = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain).connect(c.destination);
    osc.start(start);
    osc.stop(start + seconds);
  };
  const noise = (seconds: number, volume: number, frequency: number) => {
    const c = context!;
    const buffer = c.createBuffer(1, Math.ceil(c.sampleRate * seconds), c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
    const source = c.createBufferSource();
    const filter = c.createBiquadFilter();
    const gain = c.createGain();
    source.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(c.destination);
    source.start();
  };
  const notes = (list: number[], gap: number) => list.forEach((n, i) => tone(n, n, 0.22, 0.12, 'triangle', i * gap));

  return {
    get muted() {
      return muted;
    },
    setMuted(next: boolean) {
      muted = next;
      try {
        localStorage.setItem(KEY, next ? '1' : '0');
      } catch {
        // Storage can be blocked; the choice then lasts for this visit only.
      }
    },
    /** Browsers only allow sound after a click or key press. */
    unlock() {
      context ??= typeof AudioContext === 'undefined' ? null : new AudioContext();
      void context?.resume();
    },
    play(event: GameEvent, cleared: boolean) {
      if (muted || !context) return;
      if (event.type === 'cast') tone(900, 280, 0.18, 0.08, 'triangle');
      else if (event.type === 'splash') noise(0.3, 0.25, 1800);
      else if (event.type === 'hit') tone(220, 110, 0.14, 0.2, 'square');
      // Higher and louder as the time runs out.
      else if (event.type === 'tick') tone(event.left > 5 ? 880 : event.left > 3 ? 1175 : 1568, event.left > 5 ? 880 : event.left > 3 ? 1175 : 1568, 0.07, event.left > 5 ? 0.09 : 0.14, 'square');
      else if (event.type === 'sting') tone(1400, 90, 0.35, 0.18, 'sawtooth');
      else if (event.type === 'ink') noise(0.6, 0.3, 500);
      else if (event.type === 'miss') tone(330, 130, 0.22, 0.13, 'triangle');
      else if (event.type === 'landed') {
        if (event.fish[0]?.kind === 'boot') tone(180, 80, 0.3, 0.15, 'sawtooth');
        else {
          // Each catch in a row rings a step higher.
          const up = 2 ** (Math.min(event.streak - 1, 6) / 12);
          notes((event.value > 80 ? [523, 659, 784, 1047] : [659, 988]).map((n) => n * up), 0.08);
        }
      }
      else if (event.type === 'quota') notes([784, 988, 1175, 1568], 0.11);
      else notes(cleared ? [523, 659, 784, 1047] : [392, 330, 262], 0.18);
    },
  };
}

export type Audio = ReturnType<typeof createAudio>;
