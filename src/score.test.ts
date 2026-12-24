import { describe, expect, it } from 'vitest';
import { PLACE_TUNES, TRACKS, chord, compile, midi, type Tune } from './score';
import { PLACES } from './tuning';

const names = Object.keys(TRACKS) as Tune[];
describe('partiture', () => {
  it('ogni luogo ha la sua musica', () => { for (const p of PLACES) expect(TRACKS[PLACE_TUNES[p.id]]).toBeDefined(); });
  it('legge note e accordi', () => { expect([midi('a4'), midi('bb4'), midi('c#5')]).toEqual([69, 70, 73]); expect(chord('Dm')).toEqual([2, 5, 9]); });
  it.each(names)('%s: battute piene, durata giusta, note suonabili', (name) => {
    const t = TRACKS[name], song = compile(t), seconds = song.length * t.bar * 60 / t.pace;
    expect(seconds).toBeGreaterThan(20);
    for (const bar of song) for (const s of bar) { expect(s.at + s.long).toBeLessThanOrEqual(t.bar); for (const n of s.notes) { expect(n).toBeGreaterThan(32); expect(n).toBeLessThan(97); } }
  });
  it.each(names)('%s: le note lunghe della melodia stanno nell\'accordo', (name) => {
    const sour: string[] = [];
    for (const [id, part] of Object.entries(TRACKS[name].parts) as [string, { chords: string; lead?: [string, string, number?][] }][]) {
      const chords = part.chords.split('|').map((c) => c.trim());
      for (const [voice, line] of part.lead ?? []) {
        const all = line.split('|'); if (all.length !== chords.length) sour.push(`${id} ${voice}: ${all.length} battute su ${chords.length}`);
        all.forEach((b, i) => { for (const w of b.trim().split(/\s+/)) { const [n, long = '1'] = w.split(':'); if (n !== '-' && +long >= 3 && !chord(chords[i]).includes(midi(n) % 12)) sour.push(`${id}${i + 1} ${voice} ${n} su ${chords[i]}`); } });
      }
    }
    expect(sour).toEqual([]);
  });
});
