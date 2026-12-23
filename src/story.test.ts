import { describe, expect, it } from 'vitest';
import { STORY, type Actor } from './story';
import { PLACES } from './tuning';

describe.each(PLACES)('scene: $id', (place) => {
  const scenes = Object.entries(STORY[place.id]);
  it.each(scenes)('%s: parla e si muove solo chi è in scena, e il buio si scioglie', (moment, scene) => {
    const here = new Set<Actor>();
    let dark = false;
    for (const s of scene) {
      if ('enter' in s) here.add(s.enter);
      if ('leave' in s) here.delete(s.leave);
      const who = 'say' in s ? s.say : 'walk' in s ? s.walk : 'look' in s && !('enter' in s) ? s.look : null;
      if (who) expect(here.has(who), JSON.stringify(s)).toBe(true);
      if ('fade' in s) dark = s.fade === 'nero';
    }
    expect(dark).toBe(moment === 'clear' && !place.exit); // solo il finale si chiude al buio
  });
  it('l\'arrivo lascia Atzara alla partenza', () => {
    let at = {};
    for (const s of STORY[place.id].arrive!) { if ('enter' in s && s.enter === 'atzara') at = s.at; if ('walk' in s && s.walk === 'atzara') at = s.to; }
    expect(at).toEqual(place.start);
  });
});
