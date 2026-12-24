import { Jukebox } from './music';
import type { Tune } from './score';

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
/** Tutto passa da qui: se effetti e musica si sommano, il volume si piega invece di gracchiare. */
let desk: DynamicsCompressorNode | null = null;
let jukebox: Jukebox | null = null;

/** Va chiamata da un clic o da un tasto, altrimenti il browser blocca l'audio. */
export function unlockAudio(): void {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      desk = new DynamicsCompressorNode(ctx, { threshold: -14, knee: 12, ratio: 5, attack: 0.004, release: 0.2 });
      desk.connect(ctx.destination);
      jukebox = new Jukebox(ctx, desk);
      tune();
      jukebox.play(wanted);
      document.addEventListener('visibilitychange', () => { void (document.hidden ? ctx?.suspend() : ctx?.resume()); });
    }
    void ctx.resume();
  } catch { ctx = null; }
}

export function toggleMute(): boolean { muted = !muted; tune(); return muted; }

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
    osc.connect(vol).connect(desk!);
    osc.start(start);
    osc.stop(end);
  }
}

let wanted: Tune | null = null;
/** Cambia brano sfumando; null è il silenzio. Si può chiamare a ogni fotogramma. */
export function music(name: Tune | null): void {
  if (wanted === name) return;
  wanted = name;
  jukebox?.play(name);
  if (name && name !== 'lotta') jukebox?.song('lotta'); // gli scontri arrivano all'improvviso: la loro musica è già pronta
}

/** In pausa e tra i menu la musica resta, più piano. */
export function hushMusic(low: boolean): void { if (low !== hushed) { hushed = low; tune(); } }
let hushed = false;

let tuneless = false;
try { tuneless = localStorage.getItem('golden-jana-musica') === 'no'; } catch { /* senza memoria la musica parte accesa */ }
export const musicOn = () => !tuneless;
export function toggleMusic(): void {
  tuneless = !tuneless;
  try { localStorage.setItem('golden-jana-musica', tuneless ? 'no' : 'si'); } catch { /* vale per questa volta */ }
  tune();
}
function tune(): void { if (jukebox) jukebox.level = muted || tuneless ? 0 : hushed ? 0.4 : 1; }
