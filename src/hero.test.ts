import { describe, expect, it } from 'vitest';
import { Hero } from './hero';
import { GEAR, GIFTS, HERO, type GearId } from './tuning';

describe('livelli', () => {
  it('l\'esperienza in eccesso passa al livello dopo e ogni livello porta un dono', () => {
    const h = new Hero();
    expect(h.gain(2 * HERO.xpStep + 3 * HERO.xpStep + 4)).toBe(2);
    expect([h.level, h.xp, h.pending]).toEqual([3, 4, 2]);
    h.choose('vita'); h.choose('vita'); h.choose('vita');
    expect(h.gifts.vita).toBe(2);
    expect(h.stats.hp).toBe(HERO.hp + 2 * HERO.growth.hp + 2 * GIFTS.vita.amount);
  });
});

describe('bottino', () => {
  it('si indossa da sé solo dove il posto è vuoto', () => {
    const h = new Hero();
    h.take({ items: ['mirto'], gear: ['coccu', 'fede'] });
    expect(h.bag.mirto).toBe(1);
    expect(h.worn.gioiello).toBe('coccu');
    h.wear('fede');
    expect([h.stats.bp, h.stats.hp]).toEqual([0, HERO.hp + 14]);
    h.wear('fede');
    expect(h.worn.gioiello).toBeUndefined();
  });
  it('i pezzi unici non si ripetono e quelli dei forzieri non cadono dai nemici', () => {
    const h = new Hero(), found: GearId[] = [];
    for (let i = 0; i < 12; i++) { const l = h.spoils(['boss'], () => 0); h.take(l); found.push(...l.gear); }
    expect(new Set(found).size).toBe(found.length);
    expect([...found].sort()).toEqual((Object.keys(GEAR) as GearId[]).filter((g) => !GEAR[g].chest).sort());
  });
});
