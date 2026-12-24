import { describe, expect, it } from 'vitest';
import { Trial, solveThread, type TrialPlan } from './trials';
import { PLACES, WALK, type Point } from './tuning';
import { World } from './world';

const still = { x: 0, y: 0 }, away = { x: 0, y: 500 };
const plan = <K extends TrialPlan['kind']>(kind: K) => { const place = PLACES.find((p) => p.trial?.kind === kind)!; return { place, plan: place.trial as Extract<TrialPlan, { kind: K }> }; };
const start = (kind: TrialPlan['kind'], random = () => 0) => { const { place, plan: p } = plan(kind); return new Trial(p, place.solids, place.start, random); };
const touch = (t: Trial, i: number, chased = false) => { t.update(0.01, away, still, chased); return t.update(0.01, t.plan.spots[i], still, chased); };

describe('enigmi', () => {
  it('ce n\'è uno per capitolo, tutti diversi', () => {
    expect(PLACES.flatMap((p) => (p.trial ? [p.trial.kind] : p.puzzle ? ['ninna nanna'] : []))).toEqual(['ninna nanna', 'lumi', 'massi', 'vero', 'guida', 'filo', 'dono']);
  });
  it('i punti sono lontani dai muri, dai segreti, dai nemici e dall\'uscita', () => {
    for (const p of PLACES) for (const [i, s] of (p.trial?.spots ?? []).entries()) {
      const say = `${p.id} ${i}`, d = (o: Point) => Math.hypot(o.x - s.x, o.y - s.y);
      expect(p.solids.filter((o) => Math.abs(o.x - s.x) < o.half + 8 && Math.abs(o.y - s.y) < o.half + 8), say).toEqual([]);
      for (const o of [p.exit, p.chest, ...p.finds ?? [], ...(p.echo ? [p.echo] : [])]) expect(d(o), `${say} da ${o.x},${o.y}`).toBeGreaterThan(24);
      for (const o of p.trial!.spots) if (o !== s) expect(d(o), say).toBeGreaterThan(30);
      for (const e of p.encounters) expect(d(e), say).toBeGreaterThan(14);
    }
  });
  it('lanterne: l\'eco le mostra in ordine; un errore le spegne; dopo tre arriva un aiuto', () => {
    const t = start('lumi'), { order, spots } = plan('lumi').plan, seen: number[] = [];
    for (let i = 0; i < 1500 && seen.length < 4; i++) { t.update(0.02, away, still, false); const at = t.ghost ? spots.findIndex((s) => Math.hypot(s.x - t.ghost!.x, s.y - t.ghost!.y) < 2) : -1; if (at >= 0 && seen.at(-1) !== at) seen.push(at); }
    expect(seen).toEqual(order);
    expect([touch(t, order[0]), touch(t, order[2]), t.progress[0]]).toEqual(['right', 'wrong', 0]);
    touch(t, order[1]); touch(t, order[1]);
    expect(t.helped).toBe(order[0]);
    expect(order.map((i) => touch(t, i))).toEqual(['right', 'right', 'right', 'done']);
  });
  it('fiamme: solo quella vera resta ferma, e cambia posto ogni volta', () => {
    const t = start('vero', Math.random), was: number[] = [];
    expect(touch(t, (t.truth + 1) % 5)).toBe('wrong');
    for (let i = 0; i < 3; i++) { was.push(t.truth); expect(touch(t, t.truth)).toBe(i < 2 ? 'right' : 'done'); }
    expect(was[1]).not.toBe(was[0]); expect(was[2]).not.toBe(was[1]);
  });
  it('voci: seguono chi le tocca e scappano se un nemico insegue', () => {
    const t = start('guida'), { to } = plan('guida').plan;
    touch(t, 0);
    expect(t.souls[0].mode).toBe('near');
    expect(t.update(0.01, away, still, true)).toBe('wrong');
    for (let i = 0; i < 400; i++) t.update(0.02, away, still, false);
    for (let i = 0; i < 3; i++) touch(t, i);
    expect(t.update(0.01, to, still, false)).toBe('done');
  });
  it('filo: esiste una strada, quella più ovvia si ingarbuglia, e il palo d\'argento viene per ultimo', () => {
    const t = start('filo'), n = t.plan.spots.length, way = solveThread(t.plan.spots);
    expect(way).toHaveLength(n);
    touch(t, 0);
    expect(touch(t, n - 1)).toBe('wrong');
    expect(way.map((i) => touch(t, i)).at(-1)).toBe('done');
  });
  it('cristalli: il giro si fa in tempo camminando, ma senza fermarsi troppo', () => {
    const t = start('dono'), { spots, time } = plan('dono').plan, tour = (o: number[]) => o.slice(1).reduce((n, i, k) => n + Math.hypot(spots[i].x - spots[o[k]].x, spots[i].y - spots[o[k]].y) - 2 * WALK.stone + 12, 0) / WALK.speed;
    const all = (left: number[]): number[][] => (left.length ? left.flatMap((i) => all(left.filter((o) => o !== i)).map((r) => [i, ...r])) : [[]]);
    const times = all(spots.map((_, i) => i)).map(tour).sort((a, b) => a - b);
    expect(times[0]).toBeLessThan(time * 0.8);
    expect(times.at(-1)).toBeGreaterThan(time);
    touch(t, 0);
    for (let i = 0; i < 40; i++) t.update(time / 30, away, still, false);
    expect([t.progress[0], t.slips]).toEqual([0, 1]);
    expect(spots.map((_, i) => touch(t, i)).at(-1)).toBe('done');
  });
  it('massi: si spingono camminando, si rimettono a posto e aprono la strada', () => {
    let done = 0;
    const w = new World({ arrive() {}, rise() {}, open() {}, meet() {}, finish() {}, echo() {}, crack() {}, chest() {}, find() {}, note() {}, trial: (n) => { if (n === 'done') done++; } });
    w.begin(PLACES.indexOf(plan('massi').place)); w.bands = []; w.found = [0];
    const { spots, marks, reset } = plan('massi').plan, t = w.trial!;
    const push = (block: number, x: number, y: number, until: Point) => { const b = t.solids[block]; Object.assign(w.player, { x: b.x - x * 20, y: b.y - y * 20 }); for (let i = 0; i < 400 && Math.hypot(b.x - until.x, b.y - until.y) > 0.01; i++) w.update(16, { x, y }); expect([b.x, b.y]).toEqual([until.x, until.y]); w.update(16, still); };
    push(0, -1, 0, { x: 112, y: 96 });
    Object.assign(w.player, reset); w.update(16, still);
    expect(t.solids[0]).toMatchObject(spots[0]);
    push(0, -1, 0, { x: 112, y: 96 }); push(0, 0, -1, marks[0]);
    push(1, 1, 0, { x: 176, y: 112 }); push(1, 0, -1, marks[1]);
    expect(done).toBe(1);
  });
});
