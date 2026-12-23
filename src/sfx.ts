type Note = [freq: number, to: number, ms: number, type: OscillatorType, gain: number, delay?: number];

const SOUNDS = {
  whip: [[900, 220, 90, 'sawtooth', 0.05]],
  hit: [[260, 90, 110, 'square', 0.09]],
  parry: [[1500, 1300, 60, 'square', 0.04], [2100, 1900, 90, 'square', 0.03, 30]],
  throw: [[420, 1100, 120, 'triangle', 0.1]],
  pick: [[620, 620, 35, 'square', 0.03]],
  boost: [[330, 660, 110, 'triangle', 0.12], [660, 1320, 170, 'triangle', 0.1, 90]],
  break: [[1800, 200, 260, 'sawtooth', 0.08], [110, 45, 420, 'square', 0.12, 40]],
  light: [[880, 1760, 340, 'triangle', 0.1], [1320, 2640, 300, 'sine', 0.06, 60]],
  wind: [[240, 900, 260, 'sine', 0.12], [900, 200, 360, 'sine', 0.1, 220]],
  heal: [[523, 523, 110, 'sine', 0.12], [784, 784, 110, 'sine', 0.12, 100], [1046, 1046, 240, 'sine', 0.1, 200]],
  dash: [[500, 160, 120, 'sine', 0.1]],
  hurt: [[200, 60, 240, 'sawtooth', 0.12]],
  empty: [[140, 120, 80, 'square', 0.05]],
  warn: [[720, 720, 60, 'square', 0.035]],
  meet: [[392, 392, 120, 'triangle', 0.1], [523, 523, 160, 'triangle', 0.1, 120]],
  win: [[523, 523, 130, 'triangle', 0.12], [659, 659, 130, 'triangle', 0.12, 130], [784, 784, 320, 'triangle', 0.12, 260]],
} satisfies Record<string, Note[]>;

let ctx: AudioContext | null = null;
let muted = false;

/** Va chiamata da un clic o da un tasto, altrimenti il browser blocca l'audio. */
export function unlockAudio(): void {
  try { ctx ??= new AudioContext(); void ctx.resume(); } catch { ctx = null; }
}

export function toggleMute(): boolean { muted = !muted; return muted; }

export type SoundName = keyof typeof SOUNDS;

export function play(name: SoundName): void {
  if (!ctx || muted) return;
  for (const [freq, to, ms, type, gain, delay = 0] of SOUNDS[name] as Note[]) {
    const start = ctx.currentTime + delay / 1000, end = start + ms / 1000;
    const osc = ctx.createOscillator(), vol = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(to, end);
    vol.gain.setValueAtTime(gain, start);
    vol.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(vol).connect(ctx.destination);
    osc.start(start);
    osc.stop(end);
  }
}
