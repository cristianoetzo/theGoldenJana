import { TRACKS, compile, type Sound, type Tune, type Voice } from './score';

/**
 * Suona le partiture di score.ts con strumenti fatti sul momento: canne, corde pizzicate, mantici, voci
 * e pelli. Ogni suono si incide una volta su un nastro e poi si riproduce: così anche un telefono regge
 * l'orchestra intera. Ogni brano ha il suo canale e passa all'altro sfumando; l'eco è una sola per tutti.
 */
type Ctx = BaseAudioContext;
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
const jitter = (k: number) => (Math.random() * 2 - 1) * k;

/** Le corde già pizzicate: valgono per ogni nastro. */
const STRINGS = new Map<string, AudioBuffer>();

/** Una sala di pietra: il suono si scurisce morendo. */
export function hall(ctx: Ctx): ConvolverNode {
  const { sampleRate: rate } = ctx, room = ctx.createBuffer(2, Math.floor(rate * 2.4), rate);
  for (let c = 0; c < 2; c++) {
    const d = room.getChannelData(c);
    let soft = 0;
    for (let i = 0; i < d.length; i++) { const k = i / d.length; soft += (Math.random() * 2 - 1 - soft) * (0.7 - 0.6 * k); d[i] = soft * (1 - k) ** 2.6 * Math.min(1, i / (rate * 0.012)); }
  }
  return new ConvolverNode(ctx, { buffer: room });
}

/** Quello che serve a ogni strumento e si prepara una volta sola. */
class Rig {
  readonly noise: AudioBuffer;
  private waves = new Map<string, PeriodicWave>();

  constructor(readonly ctx: Ctx) {
    const { sampleRate: rate } = ctx;
    this.noise = ctx.createBuffer(1, rate, rate);
    const n = this.noise.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
  }

  wave(id: string, parts: number[]): PeriodicWave {
    let w = this.waves.get(id);
    if (!w) this.waves.set(id, w = this.ctx.createPeriodicWave(new Float32Array(parts.length + 1), Float32Array.from([0, ...parts])));
    return w;
  }

  /** Una corda pizzicata: un soffio di rumore che gira in un anello e si addolcisce (Karplus-Strong). */
  string(note: number, bright: number): { buffer: AudioBuffer; rate: number } {
    const base = Math.round(note / 3) * 3, id = `${base}/${bright}`, { sampleRate: rate } = this.ctx;
    let b = STRINGS.get(id);
    if (!b) {
      // l'anello è lungo un periodo: una parte intera, il ritardo del filtro che addolcisce e un passatutto che intona il resto
      const period = rate / hz(base), damp = Math.max(0.12, Math.min(0.5, 0.5 - (base - 48) * 0.009)), size = Math.floor(period - damp - 0.1), frac = period - damp - size, ap = (1 - frac) / (1 + frac);
      const ring = new Float32Array(size), long = Math.floor(rate * 2.6), keep = 10 ** (-3 * period / (rate * Math.max(1.4, 4.2 - (base - 45) * 0.06)));
      let low = 0, sum = 0;
      for (let i = 0; i < size; i++) { low += (Math.random() * 2 - 1 - low) * bright; ring[i] = low; sum += low; }
      for (let i = 0; i < size; i++) ring[i] -= sum / size;
      b = this.ctx.createBuffer(1, long, rate);
      const d = b.getChannelData(0);
      let last = 0, before = 0, out = 0, top = 0;
      for (let i = 0; i < long; i++) {
        const v = ring[i % size], x = (v * (1 - damp) + last * damp) * keep;
        last = v;
        out = ap * x + before - ap * out;
        before = x;
        ring[i % size] = out;
        d[i] = v * Math.min(1, (long - i) / (rate * 0.3)); top = Math.max(top, Math.abs(v));
      }
      for (let i = 0; i < long; i++) d[i] /= top;
      STRINGS.set(id, b);
    }
    return { buffer: b, rate: 2 ** ((note - base) / 12) };
  }
}

const REED = [1, 0.55, 0.8, 0.4, 0.5, 0.26, 0.3, 0.16, 0.18, 0.1, 0.1, 0.06], BELLOWS = [1, 0.7, 0.5, 0.42, 0.26, 0.2, 0.14, 0.1, 0.07, 0.05], FLUTE = [1, 0.22, 0.09, 0.03];
/** Dove risuona la bocca: vocali aperte per la voce sola, chiuse per il canto a tenore. */
const MOUTH: Record<'voce' | 'tenore', [number, number, number][]> = { voce: [[560, 1.6, 1], [1100, 3, 0.6], [2700, 6, 0.16]], tenore: [[380, 2, 1], [820, 4, 0.7], [2300, 6, 0.2]] };

/** Un'emissione: sale, tiene, scende. */
function envelope(ctx: Ctx, t: number, long: number, peak: number, rise: number, fall: number): GainNode {
  const g = ctx.createGain(), top = Math.min(rise, long * 0.6);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + top);
  g.gain.setValueAtTime(peak, Math.max(t + top, t + long - 0.02));
  g.gain.setTargetAtTime(0, Math.max(t + top, t + long - 0.02), fall / 4);
  return g;
}

function hum(ctx: Ctx, wave: OscillatorType | PeriodicWave, f: number, t: number, end: number, cents: number, to: AudioNode, sway?: { depth: number; from: number }): OscillatorNode {
  const o = ctx.createOscillator();
  if (wave instanceof PeriodicWave) o.setPeriodicWave(wave); else o.type = wave;
  o.frequency.automationRate = o.detune.automationRate = 'k-rate'; // un valore ogni 3 ms basta, e sul telefono costa molto meno
  o.frequency.setValueAtTime(f, t);
  o.detune.setValueAtTime(cents, t);
  if (sway) { // il vibrato arriva dopo, come fa chi tiene una nota lunga
    const lfo = ctx.createOscillator(), depth = ctx.createGain();
    lfo.frequency.value = 5 + jitter(0.4);
    depth.gain.setValueAtTime(0, t); depth.gain.setValueAtTime(0, t + sway.from); depth.gain.linearRampToValueAtTime(sway.depth, t + sway.from + 0.3);
    lfo.connect(depth).connect(o.detune);
    lfo.start(t); lfo.stop(end);
  }
  o.connect(to);
  o.start(t); o.stop(end);
  return o;
}
const filter = (ctx: Ctx, type: BiquadFilterType, frequency: number, Q = 0.7) => new BiquadFilterNode(ctx, { type, frequency, Q });

type Player = (rig: Rig, note: number, t: number, long: number, loud: number, out: AudioNode) => void;

function sing(kind: 'voce' | 'tenore'): Player {
  return ({ ctx }, note, t, long, loud, out) => {
    const low = kind === 'tenore', env = envelope(ctx, t, long, loud * (low ? 0.22 : 0.2), low ? 0.05 : 0.12, 0.25), end = t + long + 0.5;
    for (const [f, q, g] of MOUTH[kind]) { const m = filter(ctx, 'bandpass', f, q), v = ctx.createGain(); v.gain.value = g; env.connect(m).connect(v).connect(out); }
    for (const c of low ? [-7, 6] : [-4, 5]) hum(ctx, 'sawtooth', hz(note), t, end, c + jitter(2), env, { depth: low ? 6 : 16, from: low ? 0.3 : 0.25 });
  };
}

function pluck(bright: number, level: number): Player {
  return (rig, note, t, long, loud, out) => {
    const { buffer, rate } = rig.string(note, bright), { ctx } = rig, src = new AudioBufferSourceNode(ctx, { buffer, playbackRate: rate }), g = ctx.createGain(), end = t + Math.max(long, 0.5) + 0.9;
    g.gain.setValueAtTime(loud * level, t);
    g.gain.setTargetAtTime(0, end - 0.6, 0.15);
    src.connect(g).connect(out);
    src.start(t); src.stop(end);
  };
}

const PLAYERS: Record<Exclude<Voice, 'tamburo'>, Player> = {
  launeddas: (rig, note, t, long, loud, out) => {
    const { ctx } = rig, env = envelope(ctx, t, long * 0.94, loud * 0.165, 0.012, 0.05), end = t + long + 0.2, body = filter(ctx, 'lowpass', 3400);
    env.connect(filter(ctx, 'highpass', 300)).connect(body).connect(out);
    for (const c of [-3, 5]) {
      const o = hum(ctx, rig.wave('reed', REED), hz(note), t, end, c, env);
      o.frequency.setValueAtTime(hz(note + 2), t); o.frequency.setValueAtTime(hz(note), t + 0.028); // la nota di volta che stacca due suoni uguali
    }
  },
  tumbu: (rig, note, t, long, loud, out) => {
    const { ctx } = rig, env = envelope(ctx, t, long + 0.1, loud * 0.12, 0.2, 0.3);
    env.connect(filter(ctx, 'lowpass', 800)).connect(out);
    for (const c of [-2, 3]) hum(ctx, rig.wave('reed', REED), hz(note), t, t + long + 0.6, c, env);
  },
  organetto: (rig, note, t, long, loud, out) => {
    const { ctx } = rig, env = envelope(ctx, t, long * 0.97, loud * 0.13, 0.035, 0.09);
    env.connect(filter(ctx, 'lowpass', 2600)).connect(out);
    for (const c of [-9, 0, 10]) hum(ctx, rig.wave('bellows', BELLOWS), hz(note), t, t + long + 0.3, c, env);
  },
  flauto: (rig, note, t, long, loud, out) => {
    const { ctx } = rig, env = envelope(ctx, t, long * 0.97, loud * 0.17, 0.05, 0.12), end = t + long + 0.4;
    env.connect(out);
    hum(ctx, rig.wave('flute', FLUTE), hz(note), t, end, jitter(3), env, { depth: 13, from: 0.22 });
    const air = new AudioBufferSourceNode(ctx, { buffer: rig.noise, loop: true }), breath = ctx.createGain();
    breath.gain.setValueAtTime(0.26, t); breath.gain.setTargetAtTime(0.07, t + 0.03, 0.05);
    air.connect(filter(ctx, 'bandpass', hz(note) * 2, 3)).connect(breath).connect(env);
    air.start(t, Math.random() * 0.5); air.stop(end);
  },
  voce: sing('voce'),
  tenore: sing('tenore'),
  viola: ({ ctx }, note, t, long, loud, out) => {
    const env = envelope(ctx, t, long, loud * 0.13, 0.07, 0.16), end = t + long + 0.4;
    env.connect(filter(ctx, 'peaking', 480, 1)).connect(filter(ctx, 'lowpass', 1500 + note * 8)).connect(out);
    for (const c of [-5, 4]) hum(ctx, 'sawtooth', hz(note), t, end, c, env, { depth: 14, from: 0.2 });
  },
  archi: ({ ctx }, note, t, long, loud, out) => {
    const env = envelope(ctx, t, long, loud * 0.075, long > 1 ? 0.35 : 0.03, long > 1 ? 0.7 : 0.12), end = t + long + 1;
    env.connect(filter(ctx, 'lowpass', 1500)).connect(out);
    for (const c of [-8, 7]) hum(ctx, 'sawtooth', hz(note), t, end, c + jitter(2), env);
  },
  corda: pluck(0.55, 0.42),
  arpa: pluck(0.28, 0.42),
  campana: ({ ctx }, note, t, _long, loud, out) => {
    for (const [k, g, fall] of [[1, 0.2, 1.7], [2, 0.07, 1.1], [3.01, 0.05, 0.6], [5.2, 0.025, 0.25]]) {
      const v = ctx.createGain();
      v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud * g, t + 0.004); v.gain.setTargetAtTime(0, t + 0.004, fall / 3);
      v.connect(out);
      hum(ctx, 'sine', hz(note) * k, t, t + fall * 2, 0, v);
    }
  },
  basso: ({ ctx }, note, t, long, loud, out) => {
    const env = ctx.createGain(), end = t + Math.max(0.3, long);
    env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(loud * 0.2, t + 0.012); env.gain.setTargetAtTime(loud * 0.09, t + 0.02, 0.25); env.gain.setTargetAtTime(0, end - 0.03, 0.05);
    env.connect(filter(ctx, 'lowpass', 700)).connect(out);
    hum(ctx, 'triangle', hz(note), t, end + 0.3, 0, env);
    hum(ctx, 'sine', hz(note), t, end + 0.3, 0, env);
  },
};

/** D tamburo grande, d tamburino, t legno, s sonagli, c campanaccio dei Mamuthones, h cuore. */
function strike(rig: Rig, hit: string, t: number, loud: number, out: AudioNode): void {
  const { ctx } = rig;
  const skin = (from: number, to: number, fall: number, level: number) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + fall * 0.4);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud * level, t + 0.004); g.gain.setTargetAtTime(0, t + 0.004, fall / 3.5);
    o.connect(g).connect(out); o.start(t); o.stop(t + fall * 1.6);
  };
  const hiss = (type: BiquadFilterType, f: number, q: number, fall: number, level: number, late = 0) => {
    const s = new AudioBufferSourceNode(ctx, { buffer: rig.noise }), g = ctx.createGain();
    g.gain.setValueAtTime(loud * level, t + late); g.gain.setTargetAtTime(0, t + late, fall / 3.5);
    s.connect(filter(ctx, type, f, q)).connect(g).connect(out); s.start(t + late, Math.random() * 0.4); s.stop(t + late + fall * 1.6);
  };
  if (hit === 'D') { skin(150, 62, 0.42, 0.42); hiss('bandpass', 900, 0.8, 0.05, 0.22); }
  else if (hit === 'd') { skin(260, 160, 0.2, 0.32); hiss('bandpass', 1800, 0.9, 0.07, 0.16); }
  else if (hit === 't') { hiss('bandpass', 2300, 9, 0.05, 0.9); skin(820, 760, 0.05, 0.14); }
  else if (hit === 's') { hiss('highpass', 6500, 0.7, 0.07, 0.22); hiss('highpass', 7500, 0.7, 0.09, 0.15, 0.035); }
  else if (hit === 'c') for (const [f, g] of [[412, 0.13], [655, 0.08], [1093, 0.05]]) skin(f * (1 + jitter(0.02)), f, 0.34, g);
  else { skin(74, 44, 0.32, 0.55); }
}

/** Quanto risuona ogni strumento dopo la fine della nota. */
const TAIL: Partial<Record<Voice, number>> = { archi: 0.9, corda: 1.2, arpa: 1.4, campana: 2.4, voce: 0.4, tenore: 0.4, tumbu: 0.5 };
/** Dove siede ognuno, da sinistra a destra. */
const SEAT: Partial<Record<Voice, number>> = { corda: -0.35, organetto: 0.3, arpa: 0.35, viola: -0.25, launeddas: 0.12, flauto: 0.18, campana: 0.4, tamburo: -0.08 };
interface Take { tape: AudioBuffer; from: number; long: number }
const label = (s: Sound) => `${s.voice}${s.hit ?? ''}/${s.notes.join()}/${s.long}`;

/** I suoni di un brano, incisi su nastro man mano che servono. */
export class Tapes {
  private takes = new Map<string, Take>();
  constructor(private rate: number, private step: number) {}

  async cut(bars: Sound[][]): Promise<void> {
    const fresh = new Map<string, Sound>();
    for (const s of bars.flat()) if (!this.takes.has(label(s))) fresh.set(label(s), s);
    const all = [...fresh.values()];
    for (let i = 0; i < all.length; i += 12) { // pochi alla volta, per non far aspettare il gioco
      let at = 0;
      const slots = all.slice(i, i + 12).map((s) => { const from = at, long = Math.max(0.5, s.long * this.step) + (TAIL[s.voice] ?? 0.35); at += long + 0.02; return { s, from, long }; });
      const ctx = new OfflineAudioContext(1, Math.ceil(at * this.rate), this.rate), rig = new Rig(ctx);
      for (const { s, from, long } of slots) {
        const gate = ctx.createGain(); // nessuna coda invade il suono accanto
        gate.gain.setValueAtTime(1, from + long - 0.06); gate.gain.linearRampToValueAtTime(0, from + long);
        gate.connect(ctx.destination);
        if (s.voice === 'tamburo') strike(rig, s.hit!, from, 1, gate);
        else s.notes.forEach((n, k) => PLAYERS[s.voice as Exclude<Voice, 'tamburo'>](rig, n, from + (s.voice === 'corda' ? k * 0.012 : 0), s.long * this.step, s.notes.length > 1 ? 0.62 : 1, gate)); // le corde si toccano una dopo l'altra
      }
      const tape = await ctx.startRendering();
      for (const { s, from, long } of slots) this.takes.set(label(s), { tape, from, long });
    }
  }

  /** Mette in programma una battuta già incisa. */
  play(ctx: Ctx, bar: Sound[], t: number, out: AudioNode): void {
    for (const s of bar) {
      const take = this.takes.get(label(s));
      if (!take) continue;
      const src = new AudioBufferSourceNode(ctx, { buffer: take.tape }), vol = new GainNode(ctx, { gain: s.loud * (1 + jitter(0.08)) });
      src.connect(vol).connect(new StereoPannerNode(ctx, { pan: SEAT[s.voice] ?? 0 })).connect(out);
      src.start(Math.max(ctx.currentTime, t + s.at * this.step + jitter(0.006)), take.from, take.long);
    }
  }
}

const FADE = 1.1;
/** Le partiture si incidono a frasi di otto battute: la musica parte appena è pronta la prima. */
const PHRASE = 8;
/** Quanti brani restano incisi. */
const SHELF = 4;
interface Song { bars: Sound[][]; tapes: Tapes; ready: Set<number>; job: Promise<void> | null }
interface Playing { name: Tune; song: Song; at: number; next: number; out: GainNode; gone: number }

/** Il giradischi: un brano alla volta, e chi torna riprende da dove era rimasto. */
export class Jukebox {
  private echo: ConvolverNode;
  private bus: GainNode;
  private live: Playing | null = null;
  private old: Playing | null = null;
  private left = new Map<Tune, number>();
  private songs = new Map<Tune, Song>();

  constructor(private ctx: AudioContext, out: AudioNode) {
    this.bus = ctx.createGain();
    this.bus.connect(out);
    this.echo = hall(ctx);
    this.echo.connect(this.bus);
    window.setInterval(() => this.tick(), 90);
  }

  set level(v: number) { this.bus.gain.setTargetAtTime(v, this.ctx.currentTime, 0.12); }

  play(name: Tune | null): void {
    if ((this.live?.name ?? null) === name) return;
    const now = this.ctx.currentTime, { live, old } = this;
    this.live = null;
    if (name && old?.name === name && now < old.gone) { // stava ancora sfumando: continua
      this.old = null; this.live = old; this.ramp(old, 1, 0.4);
      if (live) this.end(live);
      return;
    }
    if (live) { this.end(live); this.old = live; }
    if (!name) return;
    const out = this.ctx.createGain(), send = new GainNode(this.ctx, { gain: TRACKS[name].wet });
    out.gain.value = 0;
    out.connect(this.bus); out.connect(send).connect(this.echo);
    const at = this.left.get(name) ?? 0;
    this.live = { name, song: this.song(name, at), at, next: now + (live ? 0.45 : 0.12), out, gone: 0 };
    this.ramp(this.live, 1, 0.5);
    this.tick();
  }

  /** Prende un brano dallo scaffale, o comincia a inciderlo dalla frase che serve. */
  song(name: Tune, from = 0): Song {
    const kept = this.songs.get(name), { pace } = TRACKS[name];
    const s = kept ?? { bars: compile(TRACKS[name]), tapes: new Tapes(this.ctx.sampleRate, 60 / pace), ready: new Set<number>(), job: null };
    this.songs.delete(name); this.songs.set(name, s); // l'ultimo usato sta in fondo
    for (const old of this.songs.keys()) { if (this.songs.size <= SHELF) break; if (old !== this.live?.name) this.songs.delete(old); }
    const phrases = s.bars.length / PHRASE;
    if (s.ready.size < phrases) s.job ??= (async () => {
      for (let i = 0; i < phrases; i++) { const n = (from / PHRASE + i) % phrases; await s.tapes.cut(s.bars.slice(n * PHRASE, (n + 1) * PHRASE)); s.ready.add(n); }
      s.job = null;
    })();
    return s;
  }

  private ramp(p: Playing, to: number, time: number): void {
    const { gain } = p.out, now = this.ctx.currentTime, from = gain.value;
    gain.cancelScheduledValues(now); gain.setValueAtTime(from, now); gain.linearRampToValueAtTime(to * TRACKS[p.name].gain, now + time);
  }

  private end(p: Playing): void {
    this.ramp(p, 0, FADE);
    p.gone = this.ctx.currentTime + FADE;
    const last = Math.max(0, p.at - 1);
    this.left.set(p.name, last - last % PHRASE); // riprende dall'inizio della frase
    window.setTimeout(() => { if (this.live !== p) { p.out.disconnect(); if (this.old === p) this.old = null; } }, FADE * 1000 + 150);
  }

  private tick(): void {
    const p = this.live, now = this.ctx.currentTime;
    if (!p || this.ctx.state !== 'running') return;
    const { pace, bar } = TRACKS[p.name], { song } = p;
    while (p.next < now + 0.4) {
      if (!song.ready.has(Math.floor(p.at / PHRASE))) return; // il nastro non è pronto: si aspetta
      if (p.next < now) p.next = now + 0.05;
      song.tapes.play(this.ctx, song.bars[p.at], p.next, p.out);
      p.at = (p.at + 1) % song.bars.length;
      p.next += bar * 60 / pace;
    }
  }
}
