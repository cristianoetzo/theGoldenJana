import { describe, expect, it } from 'vitest';
import { FACELESS, STORY, type Scene } from './story';
import { PLACES } from './tuning';

/** Percorre la scena, comprese tutte le strade di una scelta, e restituisce chi resta e se è buio. */
function walk(scene: Scene, here: Set<string>, dark: boolean): boolean {
  for (const s of scene) {
    if ('choose' in s) {
      const ends = s.options.map((o) => { const then = new Set(here); return [walk(o.then, then, dark), [...then].sort()] as const; });
      for (const e of ends) expect(e, s.choose).toEqual(ends[0]);
      here.clear(); ends[0][1].forEach((w) => here.add(w));
      dark = ends[0][0];
    }
    const roads = 'when' in s ? [s.then, s.otherwise ?? []] : 'give' in s ? [...Object.values(s.each), s.none] : [];
    for (const branch of roads) { const then = new Set(here); expect(walk(branch, then, dark)).toBe(dark); expect(then).toEqual(here); }
    if ('enter' in s) here.add(s.enter);
    if ('leave' in s) here.delete(s.leave);
    const who = 'say' in s ? s.say : 'walk' in s ? s.walk : 'look' in s && !('enter' in s) ? s.look : FACELESS;
    if (who !== FACELESS) expect(here.has(who), JSON.stringify(s)).toBe(true);
    if ('fade' in s) dark = s.fade === 'nero';
  }
  return dark;
}

describe.each(PLACES)('scene: $id', (place) => {
  it.each(Object.entries(STORY[place.id]))('%s: parla e si muove solo chi è in scena, e il buio si scioglie', (moment, scene) => {
    expect(walk(scene, new Set(place.giant ? ['gorru'] : []), false)).toBe(moment === 'end'); // solo il finale si chiude al buio
  });
  it('l\'arrivo lascia Atzara alla partenza', () => {
    let at = {};
    for (const s of STORY[place.id].arrive!) { if ('enter' in s && s.enter === 'atzara') at = s.at; if ('walk' in s && s.walk === 'atzara') at = s.to; }
    expect(at).toEqual(place.start);
  });
});
