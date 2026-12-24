import { expect, it } from 'vitest';
import { parse } from './save';
import { World } from './world';

const world = () => new World({ arrive() {}, rise() {}, open() {}, meet() {}, finish() {}, chest() {}, echo() {}, crack() {}, find() {}, trial() {}, note() {} });
const text = (w: World, change: object = {}) => JSON.stringify({ version: 2, ...w.snapshot(), known: [['ombra', ['vento']]], seconds: 90, ...change });

it('una partita ripresa è uguale a quella salvata', () => {
  const a = world(), b = world();
  a.begin();
  a.hero.gain(60); a.hero.choose('filo'); a.hero.take({ items: ['mirto'], gear: ['fede', 'coccu'] }); a.hero.wear('coccu'); a.hero.remember('jana'); a.hero.learn('memoria');
  a.won(a.bands[0], 50, 12);
  a.opened = true;
  b.resume(parse(text(a))!);
  expect(b.snapshot()).toEqual(a.snapshot());
  expect(b.hero.stats).toEqual(a.hero.stats);
  while (a.bands.length) a.won(a.bands[0], 50, 12);
  b.resume(parse(text(a))!);
  expect(b.open).toBe(true);
});

it('chi aveva salvato prima della nuova esplorazione ritrova tutti i gruppi del luogo, capo compreso', () => {
  const w = world();
  w.begin(2);
  const old = JSON.parse(text(w, { bands: [3] })); delete old.risen; delete old.found; delete old.gentle; delete old.hero.tales;
  w.resume(parse(JSON.stringify(old))!);
  expect([w.open, w.bands.length, w.bands.some((b) => b.last)]).toEqual([false, 3, true]);
});

it('un salvataggio rovinato o di un\'altra versione si ignora', () => {
  const w = world();
  w.begin();
  expect(parse(text(w))).not.toBeNull();
  const hero = JSON.parse(text(w)).hero;
  for (const bad of [null, '', '{', '[]', text(w, { version: 1 }), text(w, { place: 99 }), text(w, { hp: 0 }), text(w, { bands: [7] }), text(w, { hero: { ...hero, owned: ['toString'] } }), text(w, { hero: { ...hero, worn: { lama: 'fede' } } }), text(w, { hero: { ...hero, memories: ['drago'] } }), text(w, { known: [['drago', []]] })]) expect(parse(bad)).toBeNull();
});

it('una partita di quando c\'era la spada conosce la zirogna', () => {
  const w = world();
  w.begin();
  expect(parse(text(w, { known: [['ombra', ['spada', 'vento']]] }))!.known).toEqual([['ombra', ['zirogna', 'vento']]]);
});

it('chi ha finito il capitolo II prima di Bastianu prosegue nel capitolo III', () => {
  let ended = 0;
  const w = new World({ arrive() {}, rise() {}, open() {}, meet() {}, finish() { ended++; }, chest() {}, echo() {}, crack() {}, find() {}, trial() {}, note() {} });
  w.begin(6);
  const { friends: _, ...hero } = JSON.parse(text(w)).hero;
  w.resume(parse(text(w, { bands: [], broken: true, open: undefined, hero }))!);
  expect(w.hero.friends).toEqual([]);
  Object.assign(w.player, w.place.exit);
  w.update(16, { x: 0, y: 0 });
  expect([ended, w.next(), w.place.id]).toEqual([1, true, 'piazza']);
});

it('chi era a metà di un luogo prima dei nuovi enigmi lo ritrova da capo, e un enigma non risolto resta chiuso', () => {
  const w = world();
  w.begin(5);
  expect(parse(text(w, { bands: [1], open: undefined }))).toMatchObject({ bands: [0, 1], risen: false });
  const again = world();
  again.resume(parse(text(w, { bands: [] }))!);
  expect([again.open, again.trial?.done]).toEqual([false, false]);
});
