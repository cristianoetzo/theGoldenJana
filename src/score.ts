/**
 * Le partiture. Le tre note della ninna nanna (sol, do, mi) sono il seme di tutto: tornano intere nei
 * temi di casa e della rinascita, in minore dove c'è l'Ombra, rovesciate quando canta il Re.
 *
 * Una melodia si scrive "nota:durata", in passi: "g4 c5 e5:4 -:2". La sbarra divide le battute.
 * Un accompagnamento è una riga di passi: una cifra suona quella nota dell'accordo, x l'accordo intero,
 * - tiene, . tace. Nelle percussioni ogni lettera è un colpo (vedi `strike` in music.ts).
 */
export type Voice = 'launeddas' | 'tumbu' | 'organetto' | 'flauto' | 'voce' | 'tenore' | 'viola' | 'archi' | 'corda' | 'arpa' | 'campana' | 'basso' | 'tamburo';
type Line = [voice: Voice, notes: string, loud?: number];
interface Part { chords: string; lead?: Line[]; back: Line[] }
interface Track { /** Passi al minuto. */ pace: number; /** Passi in una battuta. */ bar: number; up?: number; /** Volume, misurato perché i brani siano pari. */ gain: number; /** Quanta eco. */ wet: number; parts: Record<string, Part>; form: string }
export interface Sound { voice: Voice; /** Passo d'inizio nella battuta. */ at: number; /** Durata in passi. */ long: number; /** Note MIDI, o il colpo di tamburo. */ notes: number[]; hit?: string; loud: number }

const STEPS: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const pitch = (name: string, sign: string) => STEPS[name.toLowerCase()] + (sign === '#' ? 1 : sign === 'b' ? -1 : 0);

export function midi(note: string): number {
  const m = /^([a-g])([#b]?)(\d)$/.exec(note);
  if (!m) throw new Error(`Nota illeggibile: ${note}`);
  return pitch(m[1], m[2]) + 12 * (+m[3] + 1);
}
/** Le classi di altezza di un accordo, dalla fondamentale. */
export function chord(name: string): number[] {
  const m = /^([A-G])([#b]?)(m?)$/.exec(name);
  if (!m) throw new Error(`Accordo illeggibile: ${name}`);
  const root = pitch(m[1], m[2]);
  return [root, root + (m[3] ? 3 : 4), root + 7].map((n) => (n + 12) % 12);
}
const bars = (s: string) => s.split('|').map((b) => b.trim());

/** Da che nota in su ogni strumento dispone gli accordi: così le voci si muovono poco da un accordo all'altro. */
const FLOOR: Partial<Record<Voice, number>> = { archi: 55, tenore: 45, corda: 52, arpa: 60, organetto: 57, campana: 72, tumbu: 36, basso: 33 };

/** Il brano intero, battuta per battuta. */
export function compile(track: Track): Sound[][] {
  const { bar, up = 0, parts, form } = track;
  return [...form].flatMap((id) => {
    const part = parts[id], chords = bars(part.chords);
    return chords.map((name, n) => {
      const out: Sound[] = [], tones = chord(name);
      for (const [voice, line, loud = 1] of part.lead ?? []) {
        let at = 0;
        for (const word of bars(line)[n].split(/\s+/)) {
          const [note, long = '1'] = word.split(':');
          if (note !== '-') out.push({ voice, at, long: +long, notes: [midi(note) + up], loud });
          at += +long;
        }
        if (at !== bar) throw new Error(`Battuta ${n + 1} di ${voice}: ${at} passi invece di ${bar}`);
      }
      for (const [voice, line, loud = 1] of part.back) {
        const all = bars(line), beat = all[n % all.length];
        if (beat.length !== bar) throw new Error(`Disegno di ${voice} lungo ${beat.length} invece di ${bar}`);
        const low = FLOOR[voice] ?? 60, lift = (pc: number) => low + ((pc + up - low) % 12 + 12) % 12;
        const deep = voice === 'basso' || voice === 'tumbu', spread = deep ? tones.map((pc, i) => lift(tones[0]) + (i ? (pc - tones[0] + 12) % 12 : 0)) : tones.map(lift).sort((a, b) => a - b);
        for (let at = 0; at < bar; at++) {
          const c = beat[at];
          if (c === '.' || c === '-') continue;
          if (voice === 'tamburo') { out.push({ voice, at, long: 1, notes: [], hit: c, loud }); continue; }
          let long = 1;
          while (beat[at + long] === '-') long++;
          out.push({ voice, at, long, notes: c === 'x' ? spread : [spread[+c % 3] + 12 * Math.floor(+c / 3)], loud: loud * (at ? 0.86 : 1) });
        }
      }
      return out;
    });
  });
}

/** La ninna nanna della madre, tutta intera. */
const NINNA = 'g4 c5 e5:4 | e5 d5 c5:4 | a4 c5 f5:4 | f5 e5 d5:4 | g4 c5 e5:4 | a5:2 g5 e5:3 | f5:2 e5 d5 c5:2 | d5:2 b4:2 g4:2';
const NINNA_END = 'g4 c5 e5:4 | e5 d5 c5:4 | a4 c5 f5:4 | f5 e5 d5:4 | g4 c5 e5:4 | a5:2 g5 e5:3 | f5:2 d5 b4 d5:2 | c5:6';
const NINNA_CHORDS = 'C | Am | F | G | C | Am | F | G', NINNA_LAST = 'C | Am | F | G | C | Am | G | C';
const RISPOSTA = 'c5:2 b4 c5 e5:2 | b4:2 d5 b4 g4:2 | a4:2 c5 d5 f5:2 | e5:6 | f5:2 e5 d5 a4:2 | c5:2 e5 d5 c5:2 | a4 c5 f5:2 c5:2 | d5:6';
const RISPOSTA_CHORDS = 'Am | Em | F | C | Dm | Am | F | G';

export const TRACKS = {
  // ---- il villaggio e la famiglia ----
  casa: { pace: 196, bar: 6, up: 2, gain: 0.26, wet: 0.22, form: 'ABCB', parts: {
    A: { chords: NINNA_CHORDS, lead: [['flauto', NINNA]], back: [['corda', '0.1232'], ['basso', '0-----', 0.8]] },
    B: { chords: RISPOSTA_CHORDS, lead: [['organetto', RISPOSTA, 0.8]], back: [['corda', '0.2.1.'], ['basso', '0---2-'], ['archi', 'x-----', 0.5]] },
    C: { chords: NINNA_LAST, lead: [['organetto', NINNA_END, 0.7], ['flauto', NINNA_END, 0.7]], back: [['corda', '0.1232'], ['basso', '0---2-'], ['archi', 'x-----', 0.6], ['tamburo', 's...s.', 0.5]] },
  } },
  notte: { pace: 128, bar: 8, gain: 0.37, wet: 0.5, form: 'AB', parts: {
    A: { chords: 'Am | F | C | G | Am | F | Dm | E', lead: [['campana', 'e4 a4 c5:4 -:2 | -:8 | g4 c5 e5:4 -:2 | -:8 | e4 a4 c5:4 b4:2 | a4:6 -:2 | d5:3 c5 a4:4 | g#4:6 -:2']], back: [['archi', 'x-------', 0.8], ['basso', '0-------', 0.6]] },
    B: { chords: 'F | C | Dm | Am | F | G | E | Am', lead: [['flauto', 'a4:3 c5 f5:4 | e5:6 c5:2 | d5:3 c5 a4:4 | c5:4 a4:4 | a4:2 c5:2 f5:4 | d5:3 c5 b4:4 | g#4:4 b4:4 | a4:6 -:2', 0.8]], back: [['archi', 'x-------', 0.8], ['arpa', '0...2.1.', 0.6], ['basso', '0-------', 0.6]] },
  } },
  borgo: { pace: 176, bar: 8, gain: 0.29, wet: 0.25, form: 'ABACB', parts: {
    A: { chords: 'Am | G | F | E | Am | C | Dm | E', lead: [['flauto', 'e4 a4 c5:3 b4 a4:2 | b4:3 a4 g4:4 | a4 c5 f5:3 e5 c5:2 | b4:4 g#4:2 e4:2 | e4 a4 c5:2 e5:4 | g5:3 f5 e5:2 c5:2 | d5:2 f5 e5 d5:2 a4:2 | b4:4 e5:4', 0.9]], back: [['corda', '0.2.3.2.'], ['basso', '0---2-0-', 0.8]] },
    B: { chords: 'C | G | Am | Em | F | C | Dm | E', lead: [['organetto', 'g4 c5 e5:4 d5 c5 | d5:3 c5 b4:4 | c5:2 d5 e5 a4:4 | b4:6 g4:2 | a4 c5 f5:4 e5 d5 | e5:3 d5 c5:4 | d5:2 a4:2 f5:4 | e5:4 g#4:4', 0.8]], back: [['corda', '0.21.231'], ['basso', '0--02---', 0.9], ['archi', 'x-------', 0.45], ['tamburo', 'd...s.d.', 0.6]] },
    C: { chords: 'F | F | C | C | Dm | Dm | E | E', back: [['corda', '0.2.1.3.|3.1.2.0.'], ['basso', '0-------', 0.8], ['archi', 'x-------', 0.8]], lead: [['viola', 'a4:4 c5:4 | -:8 | g4:4 e4:4 | -:8 | f4:3 e4 d4:4 | -:8 | e4:3 f#4 g#4:4 | b4:8', 0.7]] },
  } },
  bosco: { pace: 132, bar: 6, gain: 0.32, wet: 0.55, form: 'ABAC', parts: {
    A: { chords: 'Am | Am | Em | Em | F | F | G | Em', lead: [['flauto', 'a4:2 b4 c5:3 | -:6 | b4:2 a4 g4:3 | -:6 | c5:4 a4:2 | f4:6 | d4:2 e4 g4:3 | e4:6', 0.9]], back: [['archi', 'x-----', 0.7], ['arpa', '0...2.|..1...', 0.5], ['basso', '0-----', 0.6]] },
    B: { chords: 'Dm | Am | Dm | Am | F | G | Em | Am', lead: [['viola', 'f4:4 d4:2 | e4:6 | a4:3 f4:3 | e4:4 c4:2 | f4:2 a4:4 | g4:3 b4:3 | g4:4 e4:2 | a4:6', 0.8]], back: [['tenore', 'x-----', 0.7], ['tamburo', 'h.....|......', 0.7], ['arpa', '..3.2.', 0.4]] },
    C: { chords: 'F | F | G | G | Am | Am | Em | Em', back: [['archi', 'x-----', 0.8], ['arpa', '3.2.1.|0.....', 0.5], ['tamburo', 'h.....', 0.6], ['basso', '0-----', 0.6]] },
  } },
  // ---- santuari e misteri ----
  canto: { pace: 140, bar: 6, gain: 0.38, wet: 0.6, form: 'AB', parts: {
    A: { chords: 'Am | Am | F | G | Am | Em | F | E', lead: [['voce', 'e4 a4 c5:4 | b4 a4 a4:4 | a4 c5 f5:4 | d5:2 b4:4 | e5:4 d5 c5 | b4:6 | a4:2 c5:2 a4:2 | g#4:6']], back: [['tenore', 'x-----', 0.7], ['basso', '0-----', 0.6], ['campana', '....2.', 0.3]] },
    B: { chords: 'Am | G | Am | G | F | G | Am | Am', lead: [['campana', 'e5:2 a5:4 | -:6 | e5:2 c5:4 | -:2 d5:4 | a4 c5 f5:4 | d5:6 | c5:3 e5:3 | a5:6', 1.1]], back: [['tenore', 'x-----', 0.9], ['archi', 'x-----', 0.5], ['tamburo', 'h.....|......', 0.7]] },
  } },
  miniera: { pace: 184, bar: 8, gain: 0.32, wet: 0.35, form: 'ABAC', parts: {
    A: { chords: 'Dm | Dm | Bb | C | Dm | Gm | A | Dm', lead: [['viola', 'd4:3 e4 f4:4 | a4:3 g4 f4 e4 d4:2 | f4:3 g4 bb4:4 | g4:2 e4:2 c4:4 | d4:3 e4 f4:2 a4:2 | bb4:4 a4 g4 d4:2 | c#4:2 e4:2 a4:4 | d4:8']], back: [['basso', '0..0..0.'], ['tamburo', 't..t..t.', 0.6], ['corda', '..2...1.', 0.6]] },
    B: { chords: 'F | C | Gm | Dm | Bb | F | Gm | A', lead: [['flauto', 'c5:4 a4:2 f4:2 | g4:3 a4 g4:4 | bb4:3 a4 g4:2 d5:2 | a4:8 | d5:3 c5 bb4:4 | c5:3 bb4 a4:4 | g4:2 a4:2 bb4:2 d5:2 | c#5:4 e5:4', 0.9]], back: [['basso', '0-..0-2-'], ['corda', '0.2.1.2.', 0.8], ['archi', 'x-------', 0.5], ['tamburo', 'D..t..t.', 0.6]] },
    C: { chords: 'Dm | C | Dm | C | Bb | C | A | A', back: [['tenore', 'x-..x-x-'], ['basso', '0...0.0.'], ['tamburo', 'D..tD.t.', 0.8]] },
  } },
  gorru: { pace: 116, bar: 8, gain: 0.28, wet: 0.5, form: 'AB', parts: {
    A: { chords: 'Dm | Bb | Gm | A | Dm | F | Gm | A', lead: [['viola', 'a3 d4 f4:6 | d4:2 f4:2 bb3:4 | g3 bb3 d4:6 | c#4:4 e4:4 | a3 d4 f4:4 a4:2 | c5:4 a4:2 f4:2 | bb4:3 a4 g4:4 | a4:4 c#4:4']], back: [['archi', 'x-------', 0.6], ['basso', '0-------'], ['tamburo', 'h.......', 1]] },
    B: { chords: 'F | C | Dm | Bb | F | C | Gm | A', lead: [['flauto', 'a4:4 c5:4 | g4:6 e4:2 | f4:4 a4:4 | d5:6 bb4:2 | c5:4 a4:4 | g4:4 c5:4 | bb4:4 a4:2 g4:2 | a4:8', 0.8]], back: [['tenore', 'x-------', 0.9], ['arpa', '0.1.2.1.', 0.5], ['basso', '0-------'], ['tamburo', 'h.......', 0.9]] },
  } },
  janas: { pace: 172, bar: 6, up: -1, gain: 0.36, wet: 0.55, form: 'ABC', parts: {
    A: { chords: NINNA_CHORDS, lead: [['campana', NINNA, 0.8]], back: [['arpa', '012345', 0.7], ['archi', 'x-----', 0.45]] },
    B: { chords: RISPOSTA_CHORDS, lead: [['voce', RISPOSTA]], back: [['arpa', '0.2.4.', 0.8], ['archi', 'x-----', 0.6], ['basso', '0-----', 0.6]] },
    C: { chords: NINNA_LAST, lead: [['voce', NINNA_END, 0.8], ['campana', NINNA_END, 0.5]], back: [['arpa', '012343', 0.7], ['archi', 'x-----', 0.6], ['basso', '0-----', 0.6]] },
  } },
  // ---- la città delle maschere e Bastianu ----
  festa: { pace: 372, bar: 6, gain: 0.22, wet: 0.2, form: 'AABA', parts: {
    A: { chords: 'D | D | G | A | D | D | A | D', lead: [['launeddas', 'd5 e5 f#5 a5:2 f#5 | f#5 e5 d5 a4:2 d5 | g5 f#5 g5 d5:2 b4 | a4 c#5 e5 a5:3 | d5 e5 f#5 a5:2 f#5 | f#5 g5 f#5 d5:2 a4 | e5 g5 e5 c#5 a4 c#5 | d5:3 d5:3']], back: [['tumbu', '0-----', 0.7], ['corda', '0.x2.x', 0.7], ['basso', '0--2--'], ['tamburo', 'D.sd.s', 0.8]] },
    B: { chords: 'Bm | Bm | G | A | Bm | G | A | D', lead: [['organetto', 'f#5:2 d5 b4:3 | b4 c#5 d5 f#5:3 | g5:2 f#5 d5:3 | e5:2 c#5 a4:3 | b4 c#5 d5 f#5:2 d5 | b5 a5 g5 d5:3 | e5 f#5 e5 c#5:3 | d5:6']], back: [['corda', '0.x2.x', 0.7], ['basso', '0--2--'], ['tamburo', 'Dcsdcs', 0.7]] },
  } },
  maschere: { pace: 244, bar: 6, gain: 0.30, wet: 0.4, form: 'ABAC', parts: {
    A: { chords: 'Em | Em | Am | B | Em | C | Am | B', lead: [['organetto', 'b4 e5 g5:2 f#5 e5 | b4:4 -:2 | c5 e5 a5:2 g5 e5 | f#5:3 d#5:3 | e5:2 g5 f#5 e5 b4 | c5:2 e5 g5:3 | a5 g5 e5 c5:3 | b4:6', 0.8]], back: [['corda', '..x.x.', 0.6], ['basso', '0---..'], ['tamburo', 'd...c.', 0.5]] },
    B: { chords: 'G | D | Em | Bm | C | G | Am | B', lead: [['campana', 'b4:2 d5 g5:3 | f#5:2 d5 a4:3 | g5:2 e5 b4:3 | d5:4 f#5:2 | e5:2 g5 c5:3 | d5:4 b4:2 | c5 e5 a5:4 | b5:3 f#5:3', 0.8]], back: [['corda', '0.x.x.', 0.6], ['basso', '0---..'], ['archi', 'x-----', 0.5]] },
    C: { chords: 'Em | F | Em | F | Am | Em | C | B', back: [['tenore', 'x---x-', 0.8], ['basso', '0---0-'], ['tamburo', 'D.c.dc', 0.7]] },
  } },
  canzone: { pace: 168, bar: 8, gain: 0.28, wet: 0.28, form: 'ABC', parts: {
    A: { chords: 'G | D | Em | C | G | D | C | G', lead: [['organetto', 'g4 b4 d5:3 e5 d5:2 | a4:3 b4 a4:2 f#4:2 | g4 b4 e5:3 d5 b4:2 | c5:4 e5:4 | d5 b4 g4:2 b4:2 d5:2 | f#5:3 e5 d5:4 | e5:2 d5 c5 g4:2 c5:2 | b4:2 a4:2 g4:4', 0.85]], back: [['corda', '0.2.1.2.'], ['basso', '0---2---', 0.9]] },
    B: { chords: 'Em | Bm | C | G | Am | Em | C | D', lead: [['voce', 'e5:3 f#5 g5:4 | f#5:3 d5 b4:4 | c5:2 e5:2 g5:4 | d5:6 b4:2 | c5:3 b4 a4:4 | b4:3 e5 g5:4 | e5:2 d5 c5 e5:4 | d5:8']], back: [['corda', '0.213.21'], ['basso', '0---2---', 0.9], ['archi', 'x-------', 0.5]] },
    C: { chords: 'G | D | Em | C | G | D | C | G', lead: [['organetto', 'g4 b4 d5:3 e5 d5:2 | a4:3 b4 a4:2 f#4:2 | g4 b4 e5:3 d5 b4:2 | c5:4 e5:4 | d5 b4 g4:2 b4:2 d5:2 | f#5:3 e5 d5:4 | e5:2 d5 c5 g4:2 c5:2 | b4:2 a4:2 g4:4', 0.7], ['voce', 'd5:8 | f#5:4 d5:4 | e5:6 g5:2 | e5:4 g5:4 | g5:4 d5:4 | a5:4 f#5:4 | g5:4 e5:4 | d5:8', 0.6]], back: [['corda', '0.213.21'], ['basso', '0---2-0-', 0.9], ['archi', 'x-------', 0.5], ['tamburo', 'd..sd.s.', 0.5]] },
  } },
  // ---- acqua e mare ----
  laghetto: { pace: 252, bar: 6, gain: 0.37, wet: 0.55, form: 'ABAC', parts: {
    A: { chords: 'F | G | F | G | Am | G | F | C', lead: [['flauto', 'c5:4 f5:2 | d5:4 b4:2 | a4:2 b4 c5:3 | d5:6 | e5:4 c5:2 | d5:2 b4:2 g4:2 | a4:3 c5:3 | g4:6', 0.9]], back: [['arpa', '012321', 0.7], ['archi', 'x-----', 0.5]] },
    B: { chords: 'Dm | Am | Dm | Em | F | Em | Dm | G', lead: [['voce', 'f5:4 d5:2 | e5:3 c5:3 | d5:2 e5 f5:3 | e5:4 b4:2 | c5:4 a4:2 | b4:3 g4:3 | a4:2 f4 a4:3 | d5:6', 0.9]], back: [['arpa', '0.2.4.|3.2.1.', 0.7], ['archi', 'x-----', 0.6], ['basso', '0-----', 0.7]] },
    C: { chords: 'Dm | Dm | Am | Am | F | F | G | G', back: [['arpa', '543210|012345', 0.6], ['archi', 'x-----', 0.7], ['basso', '0-----', 0.7]], lead: [['campana', '-:2 a5:4 | -:6 | -:2 e5:4 | -:6 | -:2 c5:4 | -:6 | -:2 d5:4 | -:6', 0.9]] },
  } },
  isola: { pace: 124, bar: 8, gain: 0.38, wet: 0.6, form: 'AB', parts: {
    A: { chords: 'Dm | C | Dm | G | Dm | F | C | Dm', lead: [['campana', 'a4:4 -:4 | -:4 g4:4 | f5:4 -:4 | -:2 d5:2 b4:4 | a4 d5 f5:6 | -:4 c5:4 | e5:4 g4:4 | -:8', 0.7]], back: [['archi', 'x-------', 0.8], ['tamburo', 't...t...', 0.25], ['basso', '0-------', 0.7]] },
    B: { chords: 'Bb | F | C | Dm | Bb | F | Gm | A', lead: [['viola', 'd4:4 f4:4 | a4:6 c5:2 | g4:4 e4:4 | f4:8 | bb4:4 d5:4 | c5:4 a4:4 | bb4:2 a4:2 g4:4 | a4:8', 0.8]], back: [['archi', 'x-------', 0.6], ['arpa', '0...1.2.', 0.6], ['tamburo', 't...t...', 0.25], ['basso', '0-------', 0.8]] },
  } },
  // ---- la montagna e il finale ----
  montagna: { pace: 176, bar: 8, gain: 0.25, wet: 0.45, form: 'ABAC', parts: {
    A: { chords: 'Cm | Cm | Ab | Bb | Cm | Fm | Ab | G', lead: [['viola', 'g4 c5 eb5:4 d5 c5 | g4:6 -:2 | ab4:2 c5:2 eb5:4 | d5:3 c5 bb4:4 | g4 c5 eb5:3 f5 g5:2 | ab5:3 g5 f5:4 | eb5:2 d5 c5 ab4:4 | b4:4 d5:4']], back: [['tenore', 'x---x-x-', 0.7], ['basso', '0---0-0-'], ['tamburo', 'D..dD.d.', 0.8]] },
    B: { chords: 'Eb | Bb | Cm | Gm | Ab | Eb | Fm | G', lead: [['flauto', 'g5:4 eb5:4 | f5:3 d5 bb4:4 | c5:2 d5 eb5 g5:4 | d5:6 bb4:2 | c5:3 eb5 ab5:4 | g5:4 eb5:4 | f5:2 eb5 c5 ab4:4 | b4:3 c5 d5:4', 0.9]], back: [['corda', '0.213.21', 0.8], ['archi', 'x-------', 0.7], ['basso', '0---2---'], ['tamburo', 'D...d...', 0.7]] },
    C: { chords: 'Cm | Cm | Bb | Bb | Ab | Ab | G | G', back: [['tenore', 'x-------', 0.9], ['archi', 'x-------', 0.5], ['basso', '0-------'], ['tamburo', 'h.......', 0.9]] },
  } },
  re: { pace: 296, bar: 8, gain: 0.31, wet: 0.3, form: 'ABAC', parts: {
    A: { chords: 'Cm | Cm | Db | Db | Cm | Ab | Fm | G', lead: [['viola', 'eb5:2 c5:2 g4:4 | c5 d5 eb5:2 g5:4 | f5:3 eb5 db5:4 | ab4:2 db5:2 f5:4 | g5:3 f5 eb5:2 c5:2 | eb5:3 c5 ab4:4 | f5:2 ab5:2 c5:4 | b4:2 d5:2 g5:4']], back: [['basso', '00.00.02'], ['archi', 'x.xx.xx.', 0.7], ['tamburo', 'D.tdD.dt'], ['tenore', 'x-------', 0.6]] },
    B: { chords: 'Cm | Bb | Ab | G | Cm | Eb | Db | G', lead: [['launeddas', 'g4 c5 eb5:6 | f5:2 d5:2 bb4:4 | ab4 c5 eb5:6 | d5:4 b4:4 | g4 c5 eb5:2 g5:4 | bb5:3 ab5 g5:4 | f5:2 ab5:2 db5:4 | d5:8', 0.9]], back: [['basso', '0.00.00.'], ['tenore', 'x---x---', 0.9], ['corda', 'x.xx.xx.', 0.6], ['tamburo', 'D.sdD.ds']] },
    C: { chords: 'Cm | Db | Cm | Db | Fm | Fm | G | G', back: [['tenore', 'x-x-x---'], ['basso', '0.0.0...'], ['tamburo', 'D.D.D.dd'], ['archi', 'x-------', 0.5]] },
  } },
  rinascita: { pace: 208, bar: 6, gain: 0.31, wet: 0.4, form: 'ABCDC', parts: {
    A: { chords: NINNA_CHORDS, lead: [['flauto', NINNA]], back: [['arpa', '012343', 0.8], ['archi', 'x-----', 0.5]] },
    B: { chords: NINNA_LAST, lead: [['voce', NINNA_END], ['flauto', NINNA_END, 0.5]], back: [['arpa', '012343', 0.7], ['archi', 'x-----', 0.7], ['basso', '0---2-']] },
    C: { chords: NINNA_LAST, lead: [['launeddas', NINNA_END, 0.8], ['voce', NINNA_END, 0.8], ['viola', NINNA_END, 0.6]], back: [['tumbu', '0-----', 0.7], ['corda', '0.x2.x', 0.7], ['archi', 'x-----', 0.8], ['tenore', 'x-----', 0.6], ['basso', '0---2-'], ['tamburo', 'D.sd.s', 0.8]] },
    D: { chords: RISPOSTA_CHORDS, lead: [['organetto', RISPOSTA, 0.8], ['voce', RISPOSTA, 0.6]], back: [['corda', '0.x2.x', 0.7], ['archi', 'x-----', 0.7], ['basso', '0---2-'], ['tamburo', 'd.sd.s', 0.6]] },
  } },
  // ---- gli scontri ----
  lotta: { pace: 408, bar: 6, gain: 0.29, wet: 0.2, form: 'ABACB', parts: {
    A: { chords: 'Dm | C | Dm | Am | Dm | F | C | Dm', lead: [['launeddas', 'd5 f5 a5 g5 f5 e5 | e5:2 c5 g4:3 | d5 e5 f5 a5:2 f5 | e5 d5 c5 a4:3 | a4 d5 f5 a5:3 | c6:2 a5 f5:3 | g5 f5 e5 c5 d5 e5 | d5:3 d5:3']], back: [['tumbu', '0-----', 0.7], ['corda', 'x.xx.x', 0.7], ['basso', '0-.2-.'], ['tamburo', 'D.sd.s']] },
    B: { chords: 'Bb | C | Dm | Dm | Bb | C | A | A', lead: [['organetto', 'd5:2 f5 bb5:3 | g5:2 e5 c5:3 | a5:2 g5 f5 e5 d5 | a4:3 d5:3 | f5:2 d5 bb4:3 | e5:2 g5 c6:3 | a5 g5 e5 c#5:3 | e5:3 a5:3', 0.9]], back: [['corda', 'x.xx.x', 0.7], ['basso', '0-.0-.'], ['archi', 'x-----', 0.6], ['tamburo', 'D.td.t']] },
    C: { chords: 'Dm | Dm | C | C | Dm | Dm | Am | Dm', back: [['tenore', 'x-xx-x', 0.9], ['basso', '0..0..'], ['tamburo', 'D.dDdd']] },
  } },
  guardiano: { pace: 272, bar: 8, gain: 0.32, wet: 0.3, form: 'ABAC', parts: {
    A: { chords: 'Em | Em | C | D | Em | G | Am | B', lead: [['viola', 'e4:3 f#4 g4:2 b4:2 | e5:4 d5 b4 g4:2 | c5:3 b4 g4:4 | f#4:2 a4:2 d5:4 | e5:3 f#5 g5:4 | d5:3 b4 g4:4 | a4:2 c5:2 e5:4 | d#5:4 b4:4']], back: [['basso', '0.00.00.'], ['corda', 'x..x..x.', 0.7], ['tamburo', 'D..dD.dc']] },
    B: { chords: 'C | D | Em | Em | C | D | B | B', lead: [['launeddas', 'g5:3 e5 c5:4 | f#5:3 e5 d5:4 | b4 e5 g5:6 | -:8 | e5:2 g5:2 c5:4 | a4:2 d5:2 f#5:4 | d#5:4 f#5:4 | b5:8', 0.9]], back: [['basso', '0.00.00.'], ['archi', 'x-------', 0.8], ['tenore', 'x---x-x-', 0.7], ['tamburo', 'D.sdD.ds']] },
    C: { chords: 'Em | F | Em | F | Em | F | B | B', back: [['tenore', 'x-x-x-..'], ['basso', '0.0.0...'], ['tamburo', 'D.D.D.cc'], ['archi', 'x-------', 0.6]] },
  } },
} satisfies Record<string, Track>;

export type Tune = keyof typeof TRACKS;

/** Che cosa si sente camminando in ogni luogo. */
export const PLACE_TUNES = {
  villaggio: 'borgo', vigna: 'borgo', nuraghe: 'bosco', bosco: 'bosco', campo: 'miniera', galleria: 'miniera', sala: 'gorru',
  piazza: 'festa', vicoli: 'maschere', santuario: 'maschere', filari: 'laghetto', laghetto: 'laghetto', pozzo: 'canto',
  porto: 'isola', spiaggia: 'isola', grotta: 'canto', altopiano: 'janas', necropoli: 'janas', ipogeo: 'canto',
  sentiero: 'montagna', caverne: 'montagna', cuore: 'notte',
} satisfies Record<string, Tune>;
