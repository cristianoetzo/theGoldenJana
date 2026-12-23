import { describe, expect, it } from 'vitest';
import { Battle, type Event } from './battle';
import { Hero } from './hero';
import { DAMAGE, FOES, SKILLS, type FoeKind } from './tuning';

const start = (...kinds: FoeKind[]) => { const { stats, bag } = new Hero(), b = new Battle(kinds, { hp: stats.hp, thread: stats.thread, stats, bag }, () => 0.5); return { b, first: b.begin() }; };
const find = <T extends Event['type']>(events: Event[], type: T) => events.filter((e): e is Extract<Event, { type: T }> => e.type === type);

describe('turni', () => {
  it('chi è più veloce agisce prima di Atzara', () => {
    expect(find(start('ombra', 'sirbone').first, 'turn').map((e) => e.who)).toEqual([0, 'hero']);
  });
  it('chi si difende dimezza i danni e poi agisce per prima', () => {
    const { b } = start('sirbone', 'ombra'), before = b.hp;
    const events = b.act('difesa', 0, 0), order = find(events, 'turn').map((e) => e.who);
    expect(before - b.hp).toBe(FOES.sirbone.attack * DAMAGE.guard);
    expect(order).toEqual([0, 'hero']);
  });
});

describe('punti deboli e Break', () => {
  it('solo i punti deboli consumano lo scudo e restano scoperti', () => {
    const { b } = start('sirbone');
    b.act('zirogna', 0, 0);
    expect(b.foes[0].shield).toBe(3);
    expect([...b.foes[0].known]).toEqual([]);
    b.act('filo', 0, 0);
    expect(b.foes[0].shield).toBe(1);
    expect([...b.foes[0].known]).toEqual(['filo']);
  });
  it('a scudo rotto il nemico salta il resto del giro e tutto il prossimo, subisce il doppio, poi si riprende', () => {
    const { b } = start('mangiadora');
    b.foes[0].shield = 1;
    const events = b.act('zirogna', 0, 0);
    expect(find(events, 'break')).toHaveLength(1);
    expect(find(events, 'strike')).toHaveLength(0);
    const hit = find(b.act('zirogna', 0, 0), 'hit').find((e) => e.who === 0)!;
    expect(hit.amount).toBe(Math.round(SKILLS.zirogna.power * DAMAGE.weak * DAMAGE.broken * b.stats.power));
    expect(b.foes[0].broken).toBe(0);
    expect(b.foes[0].shield).toBe(FOES.mangiadora.shield);
  });
  it('il Break annulla il colpo caricato', () => {
    const { b } = start('mangiadora');
    Object.assign(b.foes[0], { charged: true, shield: 1 });
    b.act('zirogna', 0, 0);
    expect(b.foes[0].charged).toBe(false);
  });
});

describe('Boost', () => {
  it('ogni punto aggiunge un colpo di zirogna e il giro dopo non ricarica', () => {
    const { b } = start('mangiadora');
    b.bp = 3;
    const events = b.act('zirogna', 2, 0);
    expect(find(events, 'hit').filter((e) => e.who === 0)).toHaveLength(3);
    expect(b.bp).toBe(1);
    b.act('zirogna', 0, 0);
    expect(b.bp).toBe(2);
  });
  it('non si spende più di quanto si ha', () => {
    const { b } = start('mangiadora');
    expect(find(b.act('zirogna', 3, 0), 'skill')[0].boost).toBe(1);
  });
});

describe('bisaccia', () => {
  it('una provvista costa il turno, si consuma e poi finisce', () => {
    const { b } = start('ombra');
    b.hp = 20;
    expect(find(b.act('pane', 0, 0), 'heal')[0].amount).toBe(SKILLS.pane.power);
    expect(b.bag.pane).toBe(0);
    expect(b.act('pane', 0, 0)).toEqual([]);
  });
});

describe('risorse e fine', () => {
  it('senza filo l\'abilità non parte', () => {
    const { b } = start('ombra');
    b.thread = 3;
    expect(b.act('filo', 0, 0)).toEqual([]);
  });
  it('le erbe non superano la vita massima', () => {
    const { b } = start('ombra');
    b.hp = b.stats.hp - 5;
    expect(find(b.act('erbe', 0, 0), 'heal')[0].amount).toBe(5);
  });
  it('si vince abbattendo tutti e si perde a vita finita', () => {
    const a = start('ombra', 'ombra').b;
    a.foes.forEach((f) => { f.hp = 1; });
    expect(a.act('vento', 0, 0).at(-1)).toEqual({ type: 'end', won: true });
    const c = start('sirbone').b;
    c.hp = 1;
    expect(c.act('difesa', 0, 0).at(-1)).toEqual({ type: 'end', won: false });
  });
});

describe('Cuore di Pietra', () => {
  it('c\'è solo con il Canto del Coraggio, attutisce i colpi e dura tre giri', () => {
    const { stats, bag } = new Hero(), fight = (songs: 'coraggio'[]) => { const b = new Battle(['sirbone'], { hp: stats.hp, thread: 30, stats, bag, songs }, () => 0.5); b.begin(); return b; };
    expect(fight([]).act('pietra', 0, 0)).toEqual([]);
    const b = fight(['coraggio']), taken = (id: 'pietra' | 'erbe') => { const before = b.hp, heal = find(b.act(id, 0, 0), 'heal')[0]?.amount ?? 0; return before + heal - b.hp; };
    const soft = Math.round(FOES.sirbone.attack * DAMAGE.stone);
    expect([taken('pietra'), taken('erbe'), taken('erbe'), taken('erbe')]).toEqual([soft, soft, soft, FOES.sirbone.attack]);
  });
});

describe('Mirto', () => {
  it('annebbia la vista per due turni di Atzara, anche se bevuto prima dello scontro', () => {
    const { stats, bag } = new Hero(), haze = (events: Event[]) => find(events, 'haze').map((e) => e.left);
    bag.mirto = 1;
    const b = new Battle(['sirbone'], { hp: stats.hp, thread: 0, stats, bag }, () => 0.5);
    expect(haze(b.begin())).toEqual([]);
    expect([haze(b.act('mirto', 0, 0)), haze(b.act('difesa', 0, 0)), haze(b.act('difesa', 0, 0)), haze(b.act('difesa', 0, 0))]).toEqual([[2], [1], [0], []]);
    expect(haze(new Battle(['sirbone'], { hp: stats.hp, thread: 0, stats, bag, haze: 2 }, () => 0.5).begin())).toEqual([2]);
  });
});
