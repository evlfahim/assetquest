// AssetQuest synthesized Web Audio cues — no assets, no dependencies.
// The AudioEngine is DOM-free and testable via a minimal AudioContext interface.

export type CueName = 'move' | 'inspect' | 'hit' | 'pickup' | 'exit' | 'upgrade' | 'conflict' | 'death' | 'start';

export interface ToneSpec {
  freq: number;
  duration: number;
  type: OscillatorType;
  gain: number;
  delay?: number;
}

const CUES: Record<CueName, ToneSpec[]> = {
  move: [{ freq: 220, duration: 0.05, type: 'square', gain: 0.04 }],
  inspect: [{ freq: 520, duration: 0.08, type: 'sine', gain: 0.08 }, { freq: 780, duration: 0.1, type: 'sine', gain: 0.06, delay: 0.06 }],
  hit: [{ freq: 110, duration: 0.15, type: 'sawtooth', gain: 0.1 }],
  pickup: [{ freq: 660, duration: 0.07, type: 'triangle', gain: 0.08 }, { freq: 990, duration: 0.09, type: 'triangle', gain: 0.06, delay: 0.05 }],
  exit: [{ freq: 440, duration: 0.1, type: 'square', gain: 0.07 }, { freq: 660, duration: 0.12, type: 'square', gain: 0.07, delay: 0.08 }],
  upgrade: [{ freq: 523, duration: 0.09, type: 'triangle', gain: 0.08 }, { freq: 784, duration: 0.12, type: 'triangle', gain: 0.08, delay: 0.07 }],
  conflict: [{ freq: 180, duration: 0.12, type: 'sawtooth', gain: 0.09 }, { freq: 140, duration: 0.14, type: 'sawtooth', gain: 0.09, delay: 0.09 }],
  death: [{ freq: 160, duration: 0.3, type: 'sawtooth', gain: 0.1 }, { freq: 80, duration: 0.4, type: 'sawtooth', gain: 0.1, delay: 0.2 }],
  start: [{ freq: 330, duration: 0.08, type: 'square', gain: 0.07 }, { freq: 495, duration: 0.1, type: 'square', gain: 0.07, delay: 0.07 }],
};

export function cueSpec(name: CueName): ToneSpec[] {
  return (CUES[name] ?? []).map((t) => ({ ...t }));
}

export interface AudioContextLike {
  currentTime: number;
  createOscillator(): {
    type: OscillatorType;
    frequency: { value: number };
    connect(node: unknown): void;
    start(when?: number): void;
    stop(when?: number): void;
  };
  createGain(): {
    gain: { value: number; setValueAtTime(v: number, t: number): void; exponentialRampToValueAtTime(v: number, t: number): void };
    connect(node: unknown): void;
  };
  destination: unknown;
}

export class AudioEngine {
  private ctx: AudioContextLike | null = null;
  private muted = false;

  constructor(ctx?: AudioContextLike | null) {
    this.ctx = ctx ?? null;
  }

  setContext(ctx: AudioContextLike | null): void {
    this.ctx = ctx;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  play(name: CueName): void {
    if (this.muted || !this.ctx) return;
    const ctx = this.ctx;
    for (const tone of cueSpec(name)) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t0 = ctx.currentTime + (tone.delay ?? 0);
      osc.type = tone.type;
      osc.frequency.value = tone.freq;
      gain.gain.setValueAtTime(tone.gain, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + tone.duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + tone.duration + 0.02);
    }
  }
}

export function cueForEvent(event: 'move' | 'inspect' | 'hit' | 'pickup' | 'exit' | 'upgrade' | 'conflict' | 'death' | 'start'): CueName {
  return event;
}
