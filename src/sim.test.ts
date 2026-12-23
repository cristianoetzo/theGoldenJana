import { describe, expect, it } from 'vitest';
import { move } from './physics';
import { Sim, type Controls, type Result } from './sim';
import { HOOKS, ROOM, THROW } from './tuning';

function setup() {
  const pressed = new Set<string>(), dir = { x: 0, y: 0 }, results: Result[] = [];
  const controls: Controls = { move: () => dir, take: (a) => pressed.delete(a) };
  const sim = new Sim(controls, { sound() {}, burst() {}, shake() {}, wave() {}, end: (r) => results.push(r) });
  const run = (ms: number) => { for (let t = 0; t < ms; t += 16) sim.update(16); };
  sim.begin();
  return { sim, pressed, dir, results, run };
}

describe('move', () => {
  it('si ferma contro un ostacolo e scivola sull\'altro asse', () => {
    const m = { x: 50, y: 50, vx: 100, vy: 20, half: 5 };
    expect(move(m, 200, [{ x: 70, y: 50, half: 10 }], ROOM)).toBe(true);
    expect(m.x).toBe(55);
    expect(m.y).toBe(54);
  });
  it('non esce dalla stanza', () => {
    const m = { x: 10, y: 50, vx: -500, vy: 0, half: 5 };
    expect(move(m, 100, [], ROOM)).toBe(true);
    expect(m.x).toBe(5);
  });
});

describe('Sim', () => {
  it('chi non si difende perde', () => {
    const { run, results } = setup();
    run(60000);
    expect(results[0]).toMatchObject({ won: false, hurts: 3, wave: 1 });
  });

  it('il lancio aggancia la pietra e scavalca la siepe', () => {
    const { sim, pressed, dir, run } = setup();
    Object.assign(sim.player, { x: 164, y: HOOKS[0].y });
    dir.x = -1; run(16); dir.x = 0;
    pressed.add('throw');
    run(900);
    expect(sim.thread).toBeNull();
    expect(sim.player.x).toBeCloseTo(HOOKS[0].x + THROW.pullStop, 0);
  });

  it('il diavoletto para la frustata finché non è legato', () => {
    const { sim, pressed, run } = setup();
    run(800);
    const devil = { ...sim.enemies[0], kind: 'devil' as const, hp: 3, radius: 8, half: 5.5, state: 'roam' as const, timer: 9999, x: sim.player.x, y: sim.player.y + 30 };
    sim.enemies = [devil];
    pressed.add('whip'); run(60);
    expect(devil.hp).toBe(3);
    run(300);
    Object.assign(devil, { bound: 2000, x: sim.player.x, y: sim.player.y + 25 });
    pressed.add('whip'); run(60);
    expect(devil.hp).toBe(2);
  });

  it('senza filo il lancio non parte', () => {
    const { sim, pressed, run } = setup();
    sim.reel.amount = 10;
    pressed.add('throw'); run(16);
    expect(sim.thread).toBeNull();
  });
});
