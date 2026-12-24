type Note = [freq: number, to: number, ms: number, type: OscillatorType, gain: number, delay?: number];

const SOUNDS = {
  whip: [[300, 1500, 100, 'sine', 0.07], [3200, 260, 45, 'square', 0.09, 95], [1700, 120, 80, 'sawtooth', 0.07, 100]],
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
  swarm: [[170, 230, 700, 'sawtooth', 0.05], [205, 150, 900, 'sawtooth', 0.04, 120], [310, 260, 700, 'square', 0.02, 60]],
  bellow: [[92, 128, 420, 'sawtooth', 0.12], [128, 70, 900, 'sawtooth', 0.12, 380], [64, 46, 1200, 'triangle', 0.16, 100]],
  song: [[392, 392, 900, 'sine', 0.09], [587, 587, 900, 'sine', 0.08, 420], [784, 784, 1500, 'sine', 0.08, 840], [988, 988, 1900, 'triangle', 0.05, 1260]],
  nota: [[660, 655, 200, 'square', 0.03], [990, 980, 260, 'square', 0.025, 130], [330, 330, 460, 'sawtooth', 0.03]],
  ballu: [[440, 440, 120, 'square', 0.03], [494, 494, 120, 'square', 0.03, 130], [587, 587, 120, 'square', 0.03, 260], [494, 494, 220, 'square', 0.03, 390], [220, 220, 620, 'sawtooth', 0.03]],
  bells: [[1250, 1180, 130, 'square', 0.03], [840, 800, 220, 'square', 0.04, 50], [1520, 1450, 120, 'square', 0.025, 170], [760, 720, 260, 'square', 0.035, 230]],
  heart: [[58, 40, 260, 'sine', 0.32], [50, 36, 340, 'sine', 0.26, 300]],
  /** Il respiro spezzato di un bambino. */
  breath: [[210, 330, 260, 'triangle', 0.05], [320, 190, 420, 'triangle', 0.045, 300], [230, 350, 200, 'triangle', 0.045, 900], [340, 180, 560, 'triangle', 0.04, 1130]],
  crash: [[140, 38, 700, 'sawtooth', 0.12], [90, 30, 900, 'square', 0.1, 80], [420, 90, 300, 'square', 0.05, 40]],
  pietra0: [[523, 523, 620, 'triangle', 0.1], [1046, 1046, 420, 'sine', 0.04]],
  pietra1: [[392, 392, 620, 'triangle', 0.11], [784, 784, 420, 'sine', 0.04]],
  pietra2: [[659, 659, 900, 'triangle', 0.1], [1318, 1318, 600, 'sine', 0.035]],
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

export function play(name: SoundName): void { sound(SOUNDS[name] as Note[]); }

function sound(notes: Note[]): void {
  if (!ctx || muted) return;
  for (const [freq, to, ms, type, gain, delay = 0] of notes) {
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

/** Musica delle scene: un bordone e frasi brevi, alla maniera delle launeddas (una canna tiene la nota, due cantano). */
const TUNES = {
  notte: { drone: 98, beat: 520, notes: [0, 294, 0, 262, 233, 0, 0, 196, 0, 233, 262, 0, 233, 196, 0, 0] },
  canto: { drone: 82, beat: 640, notes: [311, 0, 330, 0, 0, 294, 0, 0, 247, 0, 0, 262, 0, 0, 0, 0] },
  miniera: { drone: 73, beat: 430, notes: [220, 0, 0, 220, 247, 0, 262, 0, 220, 0, 0, 196, 175, 0, 0, 0] },
  gorru: { drone: 55, beat: 760, notes: [165, 0, 196, 0, 220, 0, 0, 0, 247, 0, 220, 0, 196, 0, 0, 0] },
  festa: { drone: 73, beat: 300, notes: [294, 0, 349, 330, 294, 0, 262, 0, 294, 349, 392, 349, 330, 0, 262, 0] },
  canzone: { drone: 98, beat: 420, notes: [392, 0, 494, 523, 587, 0, 523, 0, 494, 0, 440, 494, 392, 0, 0, 0] },
  laghetto: { drone: 87, beat: 560, notes: [349, 0, 0, 440, 0, 392, 0, 0, 330, 0, 349, 0, 262, 0, 0, 0] },
  isola: { drone: 73, beat: 600, notes: [294, 0, 0, 0, 349, 0, 330, 0, 0, 0, 247, 0, 262, 0, 0, 0] },
  janas: { drone: 98, beat: 500, notes: [587, 0, 494, 0, 523, 440, 0, 0, 392, 0, 440, 494, 392, 0, 0, 0] },
  montagna: { drone: 65, beat: 480, notes: [262, 0, 0, 311, 0, 294, 0, 0, 233, 0, 262, 0, 196, 0, 0, 0] },
  re: { drone: 49, beat: 340, notes: [196, 0, 233, 196, 0, 0, 185, 0, 196, 0, 294, 277, 0, 233, 0, 0] },
  rinascita: { drone: 98, beat: 360, notes: [392, 0, 494, 587, 659, 0, 587, 494, 523, 0, 587, 659, 784, 0, 0, 0] },
  casa: { drone: 98, beat: 270, notes: [392, 440, 494, 440, 392, 0, 494, 523, 587, 523, 494, 440, 494, 392, 0, 0] },
};
let tune: { name: keyof typeof TUNES; timer: number } | null = null;

export function music(name: keyof typeof TUNES | null): void {
  if (tune?.name === name) return;
  if (tune) clearInterval(tune.timer);
  tune = null;
  if (!name) return;
  const { drone, beat, notes } = TUNES[name];
  let i = 0;
  const step = () => {
    if (document.hidden) return;
    const f = notes[i % notes.length];
    if (i % 4 === 0) sound([[drone, drone, beat * 5, 'triangle', 0.045], [drone * 1.5, drone * 1.5, beat * 5, 'sine', 0.025]]);
    if (f) sound([[f, f, beat * 1.7, 'square', 0.014], [f / 2, f / 2, beat * 1.4, 'triangle', 0.03]]);
    i++;
  };
  step();
  tune = { name, timer: window.setInterval(step, beat) };
}
