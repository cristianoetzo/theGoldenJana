import { describe, expect, it } from 'vitest';
import { move } from './physics';
import { HERO, PLACES, ROOM, WALK } from './tuning';
import { solveThread, Trial } from './trials';
import { World, type Band } from './world';

/** Risolve l'enigma del luogo saltando da un punto all'altro. */
function solve(world: World): void {
  const trial = world.trial!, { plan } = trial, still = { x: 0, y: 0 };
  world.bands = [];
  const go = (p: { x: number; y: number }) => { Object.assign(world.player, { x: p.x, y: p.y }); world.update(16, still); };
  const touch = (i: number) => { go(world.place.start); go(plan.spots[i]); };
  if (plan.kind === 'lumi') plan.order.forEach(touch);
  else if (plan.kind === 'vero') while (!trial.done) touch(trial.truth);
  else if (plan.kind === 'filo') solveThread(plan.spots).forEach(touch);
  else if (plan.kind === 'dono') plan.spots.forEach((_, i) => touch(i));
  else if (plan.kind === 'guida') { plan.spots.forEach((_, i) => touch(i)); go(plan.to); }
  else { trial.solids.slice(0, 1).forEach((b) => Object.assign(b, plan.marks[1])); Object.assign(trial.solids[1], { x: plan.marks[0].x + 16, y: plan.marks[0].y }); Object.assign(world.player, { x: plan.marks[0].x + 30, y: plan.marks[0].y }); for (let i = 0; i < 60; i++) world.update(16, { x: -1, y: 0 }); }
}

function setup() {
  const log: string[] = [], met: Band[] = [];
  const world = new World({ arrive: (p) => log.push(p.id), rise: (n) => log.push(`capo${n}`), open: () => log.push('varco'), meet: (b) => met.push(b), finish: () => log.push('fine'), echo: () => log.push('eco'), crack: () => log.push('frana'), chest: () => log.push('forziere'), find: (f) => log.push(f.tale), note: (n, how) => { if (how !== 'demo') log.push(`${how}${n}`); }, trial: (news) => { if (news === 'done') world.solved(); } });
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
    const go = (p: { x: number; y: number }) => { Object.assign(world.player, { x: p.x, y: p.y }); world.update(16, { x: 0, y: 0 }); };
    expect(world.hp).toBe(Math.min(full, 10 + HERO.restHp));
    for (const place of PLACES) {
      expect(world.place).toBe(place);
      if (place.free) { // si passa senza combattere, tranne chi chiude la strada
        if (place.puzzle) for (const i of place.puzzle.order) { go(place.start); go(place.puzzle.stones[i]); }
        const guard = world.bands.find((b) => b.guard);
        if (guard) world.won(guard, 10, 0);
        if (place.trial) solve(world); else if (!place.puzzle && place.encounters.some((e) => e.last)) go(place.encounters.find((e) => e.last)!);
        for (let boss; (boss = world.bands.find((b) => b.last));) world.won(boss, 10, 0);
        if (!world.open) go(place.exit);
        expect([world.open, world.bands]).toEqual([true, []]);
      }
      while (world.bands.length) { const [b] = world.seen; expect(b.last && world.bands.some((o) => !o.last)).toBe(false); world.won(b, 10, 0); }
      if (place.id === 'bosco') world.hero.learn('memoria');
      if (place.echo) go(place.echo);
      if (place.rubble) { go(place.exit); world.hero.learn(place.rubble.needs); go({ x: place.rubble.x, y: place.rubble.y + place.rubble.half + 7 }); }
      go(place.exit);
      if (place.closes) expect(world.next()).toBe(place.closes < 7);
    }
    expect(log).toEqual(['villaggio', 'varco', 'vigna', 'varco', 'nuraghe', 'capo0', 'varco', 'bosco', 'right1', 'right0', 'right2', 'capo0', 'varco', 'fine', 'campo', 'varco', 'galleria', 'varco', 'eco', 'sala', 'capo0', 'capo1', 'varco', 'frana', 'fine', 'piazza', 'varco', 'vicoli', 'varco', 'eco', 'santuario', 'capo0', 'capo1', 'varco', 'frana', 'fine', 'filari', 'varco', 'laghetto', 'varco', 'eco', 'pozzo', 'capo0', 'capo1', 'varco', 'frana', 'fine', 'porto', 'varco', 'spiaggia', 'varco', 'eco', 'grotta', 'capo0', 'capo1', 'varco', 'frana', 'fine', 'altopiano', 'varco', 'necropoli', 'varco', 'eco', 'ipogeo', 'capo0', 'capo1', 'varco', 'frana', 'fine', 'sentiero', 'varco', 'caverne', 'varco', 'eco', 'cuore', 'capo0', 'capo1', 'varco', 'fine']);
  });
});

describe('nemici di ronda', () => {
  const still = { x: 0, y: 0 };
  const facing = (x: number, y: number) => { const s = setup(), b = s.world.bands[0]; Object.assign(b, { aim: 0, pause: 99 }); Object.assign(s.world.player, { x: b.x + x, y: b.y + y }); return { ...s, b }; };
  it('davanti si accorge di Atzara e la insegue, dietro no', () => {
    const front = facing(50, 0), back = facing(-50, 0);
    for (let i = 0; i < 30; i++) { front.world.update(20, still); back.world.update(20, still); }
    expect([front.b.chasing, back.b.chasing, back.b.aware]).toEqual([true, false, 0]);
  });
  it('chi li prende alle spalle parte in vantaggio, chi è inseguito no', () => {
    const seen: boolean[] = [];
    for (const [x, chasing] of [[-10, false], [10, false], [-10, true]] as const) {
      const w = new World({ arrive() {}, rise() {}, open() {}, meet: (_, behind) => seen.push(behind), finish() {}, echo() {}, crack() {}, chest() {}, find() {}, note() {}, trial() {} });
      w.begin();
      Object.assign(w.bands[0], { aim: 0, pause: chasing ? 0 : 99, chasing });
      Object.assign(w.player, { x: w.bands[0].x + x, y: w.bands[0].y });
      w.update(1, still);
    }
    expect(seen).toEqual([true, false, false]);
  });
  it('chi scappa viene lasciato in pace', () => {
    const { world, met } = setup();
    Object.assign(world.bands[0], { chasing: true, pause: 0 });
    Object.assign(world.player, { x: 100, y: 62 });
    for (let i = 0; i < 100 && world.bands[0].chasing; i++) world.update(20, { x: 0.7, y: 0.7 });
    expect([met.length, world.bands[0].chasing]).toEqual([0, false]);
  });
  it('in "Storia" chi cade si rialza lì vicino, in "Avventura" all\'ingresso', () => {
    const { world } = setup(), spot = { x: 260, y: 160 };
    Object.assign(world.player, spot);
    world.update(16, still);
    world.lost();
    expect(world.player).toMatchObject(PLACES[0].start);
    Object.assign(world.player, spot);
    world.update(16, still);
    world.gentle = true;
    world.lost();
    expect(world.player).toMatchObject(spot);
  });
});

describe('segreti ed enigma', () => {
  it('una storia si trova una volta sola e resta nel quaderno', () => {
    const { world, log } = setup(), [f] = PLACES[0].finds!;
    for (let i = 0; i < 2; i++) { Object.assign(world.player, { x: f.x, y: f.y + 12 }); world.update(16, { x: 0, y: 0 }); }
    expect(log).toEqual(['villaggio', f.tale]);
    expect([world.hero.tales, world.hero.bag.mirto]).toEqual([[f.tale], 1]);
  });
  it('le pietre cantano da sole; una nota sbagliata fa ricominciare', () => {
    const { world, log } = setup(), sung: number[] = [];
    world.begin(3);
    const { start, puzzle } = world.place, { stones, order } = puzzle!;
    const go = (p: { x: number; y: number }) => { Object.assign(world.player, { x: p.x, y: p.y }); world.update(16, { x: 0, y: 0 }); };
    world.bands = world.bands.filter((b) => b.last);
    for (let i = 0; i < 110; i++) { world.update(50, { x: 0, y: 0 }); if (world.tune.lit >= 0 && sung.at(-1) !== world.tune.lit) sung.push(world.tune.lit); }
    expect(sung).toEqual(order);
    for (const i of [order[0], order[2], order[0], order[1], order[2]]) { go(start); go(stones[i]); }
    expect(log.slice(-6)).toEqual(['right1', 'wrong2', 'right1', 'right0', 'right2', 'capo0']);
    expect(world.seen.map((b) => b.last)).toEqual([true]);
  });
});

describe('luoghi', () => {
  it('le pietre che suonano sono lontane: andando da una all\'altra non se ne tocca una terza', () => {
    for (const { puzzle } of PLACES) for (const a of puzzle?.stones ?? []) for (const b of puzzle!.stones) for (const c of puzzle!.stones) {
      if (a === b || c === a || c === b) continue;
      for (let k = 0; k <= 1; k += 0.05) expect(Math.hypot(a.x + (b.x - a.x) * k - c.x, a.y + (b.y - a.y) * k - c.y)).toBeGreaterThan(WALK.stone + 8);
    }
  });
  it.each(PLACES)('$id: partenza, gruppi e varco sono liberi', (place) => {
    for (const p of [place.start, { x: place.chest.x, y: place.chest.y + 16 }, ...place.encounters, ...place.encounters.flatMap((e) => e.route ?? []), place.exit, ...(place.echo ? [place.echo] : [])])
      expect([...place.solids, ...(place.trial ? new Trial(place.trial, [], place.start).solids : [])].filter((s) => Math.abs(p.x - s.x) < s.half + 6 && Math.abs(p.y - s.y) < s.half + 6), `${p.x},${p.y}`).toEqual([]);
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
      const fixed = [...p.solids, { ...p.chest, half: 7 }, ...[...p.finds ?? [], ...p.puzzle?.stones ?? []].map((f) => ({ ...f, half: 5 })), ...(p.trial ? new Trial(p.trial, [], p.start).solids : [])], closed = walk([...fixed, ...(p.rubble ? [p.rubble] : [])]), open = walk(fixed);
      const near = (spots: { x: number; y: number }[], goal: { x: number; y: number }, reach: number) => spots.some((s) => Math.hypot(s.x - goal.x, s.y - goal.y) < reach);
      expect(near(closed, p.chest, WALK.chest), `${p.id}: forziere`).toBe(true);
      for (const f of p.trial?.kind === 'massi' ? [] : p.trial?.spots ?? []) expect(near(closed, f, WALK.stone), `${p.id}: enigma ${f.x},${f.y}`).toBe(true);
      for (const f of [...p.finds ?? [], ...p.puzzle?.stones ?? []]) expect(near(closed, f, WALK.find), `${p.id}: ${f.x},${f.y}`).toBe(true);
      if (p.echo) expect(near(closed, p.echo, WALK.exit), `${p.id}: eco`).toBe(true);
      if (p.rubble) { const r = p.rubble; expect(closed.some((s) => Math.max(Math.abs(s.x - r.x), Math.abs(s.y - r.y)) < r.half + half + 3), `${p.id}: chiusura`).toBe(true); }
      expect(near(open, p.exit, WALK.exit), `${p.id}: uscita`).toBe(true);
    }
  });
});

it('con pochi fotogrammi Atzara cammina alla stessa velocità, e non attraversa i muri', () => {
  const walk = (delta: number) => {
    const world = new World({ arrive() {}, rise() {}, echo() {}, crack() {}, open() {}, meet() {}, find() {}, note() {}, trial() {}, chest() {}, finish() {} });
    world.begin();
    world.bands = [];
    const from = world.player.x;
    for (let t = 0; t < 600; t += delta) world.update(delta, { x: 1, y: 0 });
    return world.player.x - from;
  };
  expect(walk(200)).toBeCloseTo(walk(20), 3);
  expect(walk(100)).toBeCloseTo(walk(20), 3);
});
