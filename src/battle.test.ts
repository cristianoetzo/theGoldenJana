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

describe('Bastianu e Occhi della Verità', () => {
  const hero = (songs: ('memoria' | 'verita')[] = []) => ({ hp: 100, thread: 30, stats: new Hero().stats, bag: { pane: 0, mirto: 0 }, songs, friends: ['bastianu' as const] });
  const fight = (foes: FoeKind[], songs?: ('memoria' | 'verita')[]) => { const b = new Battle(foes, hero(songs), () => 0.5, new Map(), undefined, 1); b.begin(); return b; };
  const until = (b: Battle, who: string) => { for (let i = 0; i < 6 && b.actor !== who; i++) b.act(b.actor === 'hero' ? 'difesa' : 'canzone', 0, 0); expect(b.actor).toBe(who); };

  it('ha un turno a ogni giro, con mosse sue, e i nemici non lo colpiscono', () => {
    const b = fight(['mamuthone']);
    until(b, 'bastianu');
    expect([b.knows('nota'), b.knows('zirogna')]).toEqual([true, false]);
    until(b, 'hero');
    expect([b.knows('nota'), b.knows('zirogna')]).toEqual([false, true]);
  });
  it('la nota stonata toglie uno scudo senza punto debole, la canzone dà un punto Boost', () => {
    const b = fight(['mamuthone']), shield = b.foes[0].shield;
    until(b, 'bastianu');
    b.act('nota', 0, 0);
    expect(b.foes[0].shield).toBe(shield - 1);
    expect(b.foes[0].known.size).toBe(0);
    until(b, 'bastianu');
    const { bp } = b;
    expect(b.act('canzone', 0, 0)).toContainEqual({ type: 'gift', bp: bp + 1 });
  });
  it('un\'illusione si lascia attraversare; gli Occhi la dissolvono e svelano i punti deboli', () => {
    const b = fight(['riflesso', 'caratza', 'riflesso'], ['verita']);
    until(b, 'hero');
    const { hp } = b.foes[0];
    expect(b.act('zirogna', 0, 0)).toContainEqual({ type: 'miss', who: 0, hit: 0 });
    expect(b.foes[0].hp).toBe(hp);
    until(b, 'hero');
    b.act('occhi', 0, 0);
    expect(b.foes.map((f) => f.hp > 0)).toEqual([false, true, false]);
    expect([...b.foes[1].known].sort()).toEqual(['luce', 'zirogna']);
  });
});

describe('Luce Gentile e S\'Abba Muda', () => {
  const fight = (foes: FoeKind[]) => { const b = new Battle(foes, { hp: 60, thread: 60, stats: { ...new Hero().stats, hp: 400 }, bag: { pane: 0, mirto: 0 }, songs: ['compassione'] }, () => 0.5, new Map(), undefined, 1); b.begin(); return b; };

  it('cura Atzara, toglie uno scudo a tutti, placa il colpo caricato e libera chi è allo stremo', () => {
    const b = fight(['pana', 'annegau', 'abba']), [weary, shielded, boss] = b.foes, { hp } = b, shields = [shielded.shield, boss.shield];
    weary.hp = 5; boss.charged = true; boss.hp = 5;
    const events = b.act('gentile', 0, 0);
    expect(events.find((e) => e.type === 'heal')).toMatchObject({ hp: hp + SKILLS.gentile.power });
    expect(events.filter((e) => e.type === 'purify')).toEqual([
      { type: 'purify', who: 0, shield: weary.shield, calmed: false, freed: true },
      { type: 'purify', who: 1, shield: shields[0] - 1, calmed: false, freed: false },
      { type: 'purify', who: 2, shield: shields[1] - 1, calmed: true, freed: false }, // i guardiani non si liberano così
    ]);
    expect(b.alive).toEqual([1, 2]);
  });
  it('se libera l\'ultimo nemico lo scontro è vinto', () => {
    const b = fight(['pana']);
    b.foes[0].hp = 1;
    expect(b.act('gentile', 0, 0).at(-1)).toEqual({ type: 'end', won: true });
  });
  it('l\'abbraccio di S\'Abba Muda le ridà vita, meno se Atzara si difende', () => {
    const fed = (move: 'difesa' | 'zirogna') => { const b = fight(['abba']); b.hp = 400; b.foes[0].hp = 100; b.foes[0].charged = true; const e = [...b.act(move, 0, 0), ...(b.over ? [] : b.act(move, 0, 0))].find((x) => x.type === 'feed'); return e?.type === 'feed' ? e.amount : 0; };
    expect(fed('zirogna')).toBeGreaterThan(fed('difesa'));
    expect(fed('difesa')).toBeGreaterThan(0);
  });
});

describe('Filo del Destino', () => {
  const fight = (foes: FoeKind[], random = () => 0.5) => { const b = new Battle(foes, { hp: 300, thread: 90, stats: { ...new Hero().stats, hp: 400, thread: 90 }, bag: { pane: 0, mirto: 0 }, songs: ['liberta'] }, random, new Map(), undefined, 1); b.begin(); return b; };

  it('mostra la mossa di ogni nemico, e quella mossa arriva davvero', () => {
    for (const roll of [0.1, 0.5]) { // sotto tangles la pupia annoda, sopra colpisce
      const b = fight(['pupia'], () => roll), before = b.act('destino', 0, 0), [plans] = find(before, 'fate').map((e) => e.plans);
      const events = [...before, ...b.act('difesa', 0, 0)];
      expect(plans).toEqual([roll < 0.25 ? 'nodo' : 'colpo']);
      expect(find(events, 'tangle').length > 0).toBe(roll < 0.25);
    }
  });
  it('il primo colpo va a vuoto, i successivi no', () => {
    const b = fight(['cavuru']), { hp } = b, events = [...b.act('destino', 0, 0)];
    while (!find(events, 'dodge').length) events.push(...b.act('difesa', 0, 0));
    expect(b.hp).toBe(hp);
    for (let i = 0; i < 3; i++) events.push(...b.act('difesa', 0, 0));
    expect(find(events, 'dodge')).toHaveLength(1);
    expect(b.hp).toBeLessThan(hp);
  });
  it('dopo tre giri i nemici tornano imprevedibili', () => {
    const b = fight(['cavuru']), events = [...b.act('destino', 0, 0)];
    for (let i = 0; i < 4; i++) events.push(...b.act('difesa', 0, 0));
    expect(find(events, 'fate').at(-1)).toEqual({ type: 'fate', left: 0, plans: [null] });
  });
  it('senza il Canto della Libertà non si può usare', () => {
    expect(start('ombra').b.knows('destino')).toBe(false);
  });
});

describe('Dono di Vita e oblio', () => {
  const fight = (foes: FoeKind[], random = () => 0.5, songs: ('sacrificio' | 'liberta')[] = ['sacrificio']) => { const b = new Battle(foes, { hp: 400, thread: 90, stats: { ...new Hero().stats, hp: 400, thread: 90 }, bag: { pane: 0, mirto: 0 }, songs }, random, new Map(), undefined, 1); b.begin(); return b; };

  it('costa un quarto della vita piena e toglie uno scudo anche a chi non teme la luce', () => {
    const b = fight(['cavuru', 'idolo']), { hp } = b, events = b.act('dono', 0, 0);
    expect(find(events, 'offer')).toEqual([{ type: 'offer', amount: 100, hp: hp - 100 }]);
    expect(b.foes.map((f) => f.maxShield - f.shield)).toEqual([1, 2]); // l'idolo è debole alla luce: ne perde un altro
    expect(b.foes.every((f) => f.hp < f.maxHp)).toBe(true);
  });
  it('non si può usare se costerebbe tutta la vita', () => {
    const b = fight(['idolo']);
    b.hp = 100;
    expect(b.canUse('dono')).toBe(false);
    b.hp = 101;
    expect(b.canUse('dono')).toBe(true);
  });
  it('se lo scudo cade per il dono, la luce colpisce a scudo rotto', () => {
    const b = fight(['cavuru']);
    b.foes[0].shield = 1;
    const kinds = b.act('dono', 0, 0).map((e) => e.type);
    expect(kinds.indexOf('break')).toBeGreaterThan(-1);
    expect(kinds.indexOf('break')).toBeLessThan(kinds.indexOf('hit'));
  });
  it('un\'abilità dimenticata torna dopo due turni di Atzara, e intanto le altre restano', () => {
    const b = fight(['ammutadori'], () => 0.1), stolen = b.lost!.skill;
    expect([b.canUse(stolen), b.canUse('zirogna')]).toEqual([false, true]);
    b.act('difesa', 0, 0);
    expect(b.canUse(stolen)).toBe(false);
    const back = find(b.act('difesa', 0, 0), 'forget').filter((e) => e.who === -1);
    expect(back).toEqual([{ type: 'forget', who: -1, skill: stolen, left: 0 }]);
  });
  it('il Filo del Destino prevede anche l\'oblio', () => {
    const b = fight(['numene'], () => 0.1, ['liberta']), plans = find(b.act('destino', 0, 0), 'fate').map((e) => e.plans[0]);
    expect(plans).toContain('oblio');
  });
});

describe('Rinascita', () => {
  const fight = (foes: FoeKind[], random = () => 0.5) => { const b = new Battle(foes, { hp: 400, thread: 90, stats: { ...new Hero().stats, hp: 400, thread: 90 }, bag: { pane: 0, mirto: 0 }, songs: ['rinascita'] }, random, new Map(), undefined, 1); b.begin(); return b; };

  it('riporta vita e filo al massimo e toglie due scudi a tutti', () => {
    const b = fight(['stria', 'reula']);
    b.hp = 30; b.thread = 0;
    const events = b.act('rinascita', 0, 0);
    expect(find(events, 'rebirth')).toEqual([{ type: 'rebirth', hp: 400, thread: 90 }]);
    expect(b.foes.map((f) => f.maxShield - f.shield)).toEqual([2, 2]);
  });
  it('si può usare una volta sola in ogni scontro', () => {
    const b = fight(['reula']);
    expect(b.canUse('rinascita')).toBe(true);
    b.act('rinascita', 0, 0);
    expect(b.canUse('rinascita')).toBe(false);
    expect(fight(['reula']).canUse('rinascita')).toBe(true);
  });
});

describe('vantaggio e difficoltà', () => {
  const fighter = (extra: object) => { const h = new Hero(); return { hp: h.stats.hp, thread: h.stats.thread, stats: h.stats, bag: h.bag, ...extra }; };
  it('chi prende i nemici alle spalle muove per primo, con più Boost e scudi più bassi', () => {
    const plain = new Battle(['ombra', 'ombra'], fighter({})), edge = new Battle(['ombra', 'ombra'], fighter({ edge: true }));
    expect(edge.foes[0].shield).toBe(plain.foes[0].shield - 1);
    expect(edge.foes[0].maxShield).toBe(plain.foes[0].maxShield);
    expect(edge.bp).toBe(plain.bp + 1);
    expect(edge.begin().filter((e) => e.type === 'turn').map((e) => e.who)).toEqual(['hero']);
    expect(plain.begin().some((e) => e.type === 'strike')).toBe(true);
  });
  it('in "Storia" i nemici sono più deboli', () => {
    const plain = new Battle(['sirbone'], fighter({}), () => 0.5), soft = new Battle(['sirbone'], fighter({ gentle: true }), () => 0.5);
    expect(soft.foes[0].hp).toBeLessThan(plain.foes[0].hp);
    for (const b of [plain, soft]) { b.begin(); b.act('zirogna', 0, 0); }
    expect(soft.hp).toBeGreaterThan(plain.hp);
  });
});
