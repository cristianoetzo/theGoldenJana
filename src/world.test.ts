import { describe, expect, it } from 'vitest';
import { move } from './physics';
import { HERO, PLACES, ROOM } from './tuning';
import { World, type Band } from './world';

function setup() {
  const log: string[] = [], met: Band[] = [];
  const world = new World({ arrive: (p) => log.push(p.id), rise: () => log.push('capo'), open: () => log.push('varco'), meet: (b) => met.push(b), finish: () => log.push('fine'), chest: () => log.push('forziere') });
  world.begin();
  return { world, log, met };
}

describe('move', () => {
  it('si ferma contro un ostacolo e scivola sull\'altro asse', () => {
    const m = { x: 50, y: 50, vx: 100, vy: 20, half: 5 };
    expect(move(m, 200, [{ x: 70, y: 50, half: 10 }], ROOM)).toBe(true);
    expect([m.x, m.y]).toEqual([55, 54]);
  });
  it('non esce dalla stanza', () => {
    const m = { x: 10, y: 50, vx: -500, vy: 0, half: 5 };
    move(m, 100, [], ROOM);
    expect(m.x).toBe(5);
  });
});

describe('World', () => {
  it('guarda in otto direzioni e non trema sul confine', () => {
    const { world } = setup();
    for (const [x, y, facing] of [[1, 0, 'right'], [0.7, 0.7, 'down-right'], [0, 1, 'down'], [-0.7, 0.7, 'down-left'], [-1, 0, 'left'], [-0.7, -0.7, 'up-left'], [0, -1, 'up'], [0.7, -0.7, 'up-right'], [1, -0.45, 'up-right'], [1, -0.2, 'right'], [1, 0.45, 'right']] as const) { world.update(16, { x, y }); expect(world.facing).toBe(facing); }
  });
  it('toccare un gruppo apre lo scontro', () => {
    const { world, met } = setup();
    Object.assign(world.player, { x: world.bands[0].x + 6, y: world.bands[0].y });
    world.update(16, { x: 0, y: 0 });
    expect(met[0].foes).toEqual(PLACES[0].encounters[0].foes);
  });
  it('il forziere si apre una volta sola e il suo gioiello si indossa', () => {
    const { world, log } = setup(), { chest } = world.place;
    Object.assign(world.player, { x: chest.x + 14, y: chest.y });
    world.update(16, { x: 0, y: 0 });
    world.update(16, { x: 0, y: 0 });
    expect(log).toEqual(['corte', 'forziere']);
    expect(world.hero.worn.gioiello).toBe(chest.gear);
  });
  it('corte, vigna e nuraghe si aprono in ordine, e il gruppo più forte compare per ultimo', () => {
    const { world, log } = setup();
    while (world.bands.length) world.won(world.bands[0], 10, 0);
    expect(world.hp).toBe(Math.min(HERO.hp, 10 + HERO.restHp));
    Object.assign(world.player, PLACES[0].exit);
    world.update(16, { x: 0, y: 0 });
    const clear = () => { while (world.bands.length) { const [b] = world.seen; expect(b.last).toBe(world.bands.length === 1); world.won(b, 10, 0); } };
    clear();
    Object.assign(world.player, PLACES[1].exit);
    world.update(16, { x: 0, y: 0 });
    clear();
    expect(log).toEqual(['corte', 'varco', 'vigna', 'capo', 'varco', 'nuraghe', 'capo', 'fine']);
  });
});

describe('luoghi', () => {
  it.each(PLACES)('$id: partenza, gruppi e varco sono liberi', (place) => {
    for (const p of [place.start, { x: place.chest.x, y: place.chest.y + 16 }, ...place.encounters, ...(place.exit ? [place.exit] : [])])
      expect(place.solids.filter((s) => Math.abs(p.x - s.x) < s.half + 6 && Math.abs(p.y - s.y) < s.half + 6), `${p.x},${p.y}`).toEqual([]);
  });
});
