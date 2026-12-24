import { describe, expect, it } from 'vitest';
import { move } from './physics';
import { HERO, PLACES, ROOM, WALK } from './tuning';
import { World, type Band } from './world';

function setup() {
  const log: string[] = [], met: Band[] = [];
  const world = new World({ arrive: (p) => log.push(p.id), rise: (n) => log.push(`capo${n}`), open: () => log.push('varco'), meet: (b) => met.push(b), finish: () => log.push('fine'), echo: () => log.push('eco'), crack: () => log.push('frana'), chest: () => log.push('forziere') });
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
    expect(log).toEqual(['villaggio', 'forziere']);
    expect(world.hero.worn.gioiello).toBe(chest.gear);
  });
  it('il mirto bevuto dalla bisaccia annebbia lo scontro successivo, una volta sola', () => {
    const { world } = setup();
    world.hero.bag.mirto = 1; world.thread = 0;
    expect(world.use('mirto')).toBe(true);
    expect([world.sober(), world.sober()]).toEqual([2, 0]);
  });
  it('i luoghi si aprono in ordine, i nemici più forti compaiono per ultimi e ciò che li chiude cede solo al suo canto', () => {
    const { world, log } = setup(), full = world.hero.stats.hp;
    world.won(world.bands[0], 10, 0);
    expect(world.hp).toBe(Math.min(full, 10 + HERO.restHp));
    for (const place of PLACES) {
      expect(world.place).toBe(place);
      while (world.bands.length) { const [b] = world.seen; expect(b.last && world.bands.some((o) => !o.last)).toBe(false); world.won(b, 10, 0); }
      if (place.id === 'bosco') world.hero.learn('memoria');
      const go = (p: { x: number; y: number }) => { Object.assign(world.player, { x: p.x, y: p.y }); world.update(16, { x: 0, y: 0 }); };
      if (place.echo) go(place.echo);
      if (place.rubble) { go(place.exit); world.hero.learn(place.rubble.needs); go({ x: place.rubble.x, y: place.rubble.y + place.rubble.half + 7 }); }
      go(place.exit);
      if (place.closes) expect(world.next()).toBe(place.closes < 7);
    }
    expect(log).toEqual(['villaggio', 'varco', 'vigna', 'varco', 'nuraghe', 'capo0', 'varco', 'bosco', 'capo0', 'varco', 'fine', 'campo', 'varco', 'galleria', 'varco', 'eco', 'sala', 'capo0', 'capo1', 'varco', 'frana', 'fine', 'piazza', 'varco', 'vicoli', 'varco', 'eco', 'santuario', 'capo0', 'capo1', 'varco', 'frana', 'fine', 'filari', 'varco', 'laghetto', 'varco', 'eco', 'pozzo', 'capo0', 'capo1', 'varco', 'frana', 'fine', 'porto', 'varco', 'spiaggia', 'varco', 'eco', 'grotta', 'capo0', 'capo1', 'varco', 'frana', 'fine', 'altopiano', 'varco', 'necropoli', 'varco', 'eco', 'ipogeo', 'capo0', 'capo1', 'varco', 'frana', 'fine', 'sentiero', 'varco', 'caverne', 'varco', 'eco', 'cuore', 'capo0', 'capo1', 'varco', 'fine']);
  });
});

describe('luoghi', () => {
  it.each(PLACES)('$id: partenza, gruppi e varco sono liberi', (place) => {
    for (const p of [place.start, { x: place.chest.x, y: place.chest.y + 16 }, ...place.encounters, place.exit, ...(place.echo ? [place.echo] : [])])
      expect(place.solids.filter((s) => Math.abs(p.x - s.x) < s.half + 6 && Math.abs(p.y - s.y) < s.half + 6), `${p.x},${p.y}`).toEqual([]);
  });

  it('in ogni luogo Atzara può raggiungere a piedi il forziere, l\'eco, ciò che chiude il varco e l\'uscita', () => {
    const half = setup().world.player.half, step = 4;
    for (const p of PLACES) {
      const walk = (solids: readonly { x: number; y: number; half: number }[]) => {
        const seen = new Map<string, { x: number; y: number }>(), todo = [{ ...p.start }];
        while (todo.length) {
          const a = todo.pop()!, key = `${a.x},${a.y}`;
          if (seen.has(key) || a.x < half || a.y < half || a.x > ROOM.width - half || a.y > ROOM.depth - half || solids.some((s) => Math.abs(a.x - s.x) < s.half + half && Math.abs(a.y - s.y) < s.half + half)) continue;
          seen.set(key, a);
          for (const [x, y] of [[step, 0], [-step, 0], [0, step], [0, -step]]) todo.push({ x: a.x + x, y: a.y + y });
        }
        return [...seen.values()];
      };
      const fixed = [...p.solids, { ...p.chest, half: 7 }], closed = walk([...fixed, ...(p.rubble ? [p.rubble] : [])]), open = walk(fixed);
      const near = (spots: { x: number; y: number }[], goal: { x: number; y: number }, reach: number) => spots.some((s) => Math.hypot(s.x - goal.x, s.y - goal.y) < reach);
      expect(near(closed, p.chest, WALK.chest), `${p.id}: forziere`).toBe(true);
      if (p.echo) expect(near(closed, p.echo, WALK.exit), `${p.id}: eco`).toBe(true);
      if (p.rubble) { const r = p.rubble; expect(closed.some((s) => Math.max(Math.abs(s.x - r.x), Math.abs(s.y - r.y)) < r.half + half + 3), `${p.id}: chiusura`).toBe(true); }
      expect(near(open, p.exit, WALK.exit), `${p.id}: uscita`).toBe(true);
    }
  });
});
