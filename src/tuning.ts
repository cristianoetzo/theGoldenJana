/** Tutti i numeri del gioco. Tempi in ms, distanze in unità di terreno. */
export interface Point { x: number; y: number }

/** Ogni luogo è un piano delle stesse misure: x va verso destra, y verso chi guarda. */
export const ROOM = { width: 288, depth: 176 };

export const WALK = { speed: 74, touch: 13, exit: 18, chest: 18 };
/** I nemici girano attorno a casa e inseguono chi si avvicina. */
export const ROAM = { speed: 20, chase: 44, sight: 52, leash: 74 };

// ---- combattimento a turni ----

export type Element = 'spada' | 'filo' | 'luce' | 'vento';
/** Le provviste nella bisaccia: in battaglia usarne una vale il turno. */
export type ItemId = 'pane' | 'mirto';
export type SkillId = Element | 'erbe' | 'difesa' | ItemId;
export interface Skill {
  name: string; text: string; cost: number;
  /** Danno di un colpo, o cura. */
  power: number;
  hits: number;
  all?: boolean;
  element?: Element;
  /** Cosa fa ogni punto Boost: un colpo in più oppure più forza. */
  boost: 'hits' | 'power' | 'none';
}
export const SKILLS: Record<SkillId, Skill> = {
  spada: { name: 'Colpo di spada', text: 'Un colpo a un nemico. Ogni Boost aggiunge un colpo.', cost: 0, power: 9, hits: 1, element: 'spada', boost: 'hits' },
  filo: { name: 'Filo della Vita', text: 'Due frustate a un nemico. Il Boost le rafforza.', cost: 4, power: 7, hits: 2, element: 'filo', boost: 'power' },
  luce: { name: 'Luce del pendente', text: 'Un raggio potente su un nemico. Il Boost lo rafforza.', cost: 7, power: 22, hits: 1, element: 'luce', boost: 'power' },
  vento: { name: 'Maestrale', text: 'Vento su tutti i nemici. Il Boost lo rafforza.', cost: 6, power: 9, hits: 1, all: true, element: 'vento', boost: 'power' },
  erbe: { name: 'Erbe di rosmarino', text: 'Atzara recupera vita. Il Boost aumenta la cura.', cost: 5, power: 28, hits: 0, boost: 'power' },
  difesa: { name: 'Difesa', text: 'Dimezza i danni e agisce per prima nel prossimo turno.', cost: 0, power: 0, hits: 0, boost: 'none' },
  pane: { name: 'Pane carasau', text: 'Ridà 35 di vita. Consuma una provvista.', cost: 0, power: 35, hits: 0, boost: 'none' },
  mirto: { name: 'Mirto', text: 'Ridà 16 di filo. Consuma una provvista.', cost: 0, power: 16, hits: 0, boost: 'none' },
};

export const HERO = { name: 'Atzara', hp: 80, thread: 30, speed: 10, restHp: 36, restThread: 16,
  /** Per salire dal livello n servono (n + 1) × xpStep punti. */
  xpStep: 10,
  /** Quanto cresce da sola a ogni livello, oltre al dono scelto. */
  growth: { hp: 5, thread: 2, power: 0.04 } };

/** A ogni livello se ne sceglie uno. */
export type GiftId = 'vita' | 'filo' | 'forza';
export const GIFTS: Record<GiftId, { name: string; text: string; amount: number }> = {
  vita: { name: 'Tempra di granito', text: '+14 vita', amount: 14 },
  filo: { name: 'Trama fitta', text: '+9 filo', amount: 9 },
  forza: { name: 'Mano sicura', text: '+5% danni', amount: 0.05 },
};

export const ITEMS: Record<ItemId, { heals: 'hp' | 'thread' }> = { pane: { heals: 'hp' }, mirto: { heals: 'thread' } };

// ---- equipaggiamento ----

export type Gives = Partial<{ hp: number; thread: number; power: number; sword: number; armor: number; bp: number }>;
export type Slot = 'lama' | 'gioiello' | 'veste';
export const SLOTS: Slot[] = ['lama', 'gioiello', 'veste'];
export type GearId = 'pattada' | 'ossidiana' | 'votiva' | 'filigrana' | 'coccu' | 'fede' | 'corallo' | 'scialle' | 'mastruca';
/** chest: si trova solo in un forziere. */
export const GEAR: Record<GearId, { name: string; slot: Slot; text: string; chest?: boolean; gives: Gives }> = {
  pattada: { name: 'Lama di Pattada', slot: 'lama', text: 'Colpo di spada +35%', gives: { sword: 0.35 } },
  ossidiana: { name: 'Scheggia di ossidiana', slot: 'lama', text: 'Tutti i danni +12%', gives: { power: 0.12 } },
  votiva: { name: 'Spada votiva nuragica', slot: 'lama', text: 'Colpo di spada +35%, tutti i danni +10%', chest: true, gives: { sword: 0.35, power: 0.1 } },
  filigrana: { name: 'Bottone in filigrana', slot: 'gioiello', text: '+10 filo', chest: true, gives: { thread: 10 } },
  coccu: { name: 'Su coccu', slot: 'gioiello', text: 'Un Boost in più a inizio scontro', gives: { bp: 1 } },
  fede: { name: 'Fede sarda', slot: 'gioiello', text: '+14 vita', gives: { hp: 14 } },
  corallo: { name: 'Corallo di Alghero', slot: 'gioiello', text: '+16 vita, +8 filo', chest: true, gives: { hp: 16, thread: 8 } },
  scialle: { name: 'Scialle di Oliena', slot: 'veste', text: '+8 vita, +4 filo', gives: { hp: 8, thread: 4 } },
  mastruca: { name: 'Mastruca', slot: 'veste', text: 'Danni subiti -18%', chest: true, gives: { armor: 0.18 } },
};

// ---- Memoria di Atzara ----

/** I ricordi danno forza finché restano: le scelte li fanno nascere o perdere. */
export type MemoryId = 'fuoco' | 'padre' | 'ninna' | 'jana';
export const MEMORIES: Record<MemoryId, { name: string; text: string; bonus: string; first?: boolean; gives: Gives }> = {
  fuoco: { name: 'Il fuoco di nonna Elene', text: 'Le storie che nessuno credeva vere.', bonus: '+6 vita', first: true, gives: { hp: 6 } },
  padre: { name: 'Le mani di mio padre', text: 'Odorano di legno di castagno.', bonus: 'danni +3%', first: true, gives: { power: 0.03 } },
  ninna: { name: 'La ninna nanna di mia madre', text: 'Tre note, poi il buio.', bonus: '+4 filo', first: true, gives: { thread: 4 } },
  jana: { name: 'La Jana dei ricordi', text: 'Qualcuno, adesso, ricorda anche lei.', bonus: '+8 vita, danni +3%', gives: { hp: 8, power: 0.03 } },
};
/** I sette canti: ogni santuario ne risveglia uno. */
export type SongId = 'memoria';
export const SONGS: Record<SongId, { name: string; skill: string; text: string }> = {
  memoria: { name: 'Il Canto della Memoria', skill: 'Eco del Passato', text: 'mostra frammenti di ciò che è avvenuto in un luogo.' },
};

export const BOOST = { max: 5, spend: 3, power: 0.75 };
/** Il danno cresce su un punto debole e raddoppia a scudo rotto. */
export const DAMAGE = { weak: 1.3, broken: 2, spread: 0.08, guard: 0.5 };

export type FoeKind = 'ombra' | 'sirbone' | 'mangiadora' | 'erchitu';
export interface FoeStats { name: string; hp: number; shield: number; weak: Element[]; attack: number; speed: number; /** Il colpo caricato: danno, avviso, nome e filo che porta via. */ heavy?: { power: number; warn: string; name: string; steals?: number }; xp: number; /** Probabilità di lasciare ogni cosa. */ drops: Record<ItemId | 'gear', number> }
/** Ogni livello oltre il primo rende i nemici più duri. */
export const FOE_GROWTH = { hp: 0.12, attack: 0.09 };
export const FOES: Record<FoeKind, FoeStats> = {
  ombra: { name: 'Ombra', hp: 24, shield: 2, weak: ['vento', 'spada'], attack: 4, speed: 13, xp: 10, drops: { pane: 0.3, mirto: 0.2, gear: 0.05 } },
  sirbone: { name: 'Sirbone d\'ombra', hp: 48, shield: 3, weak: ['filo', 'luce'], attack: 8, speed: 8, xp: 23, drops: { pane: 0.3, mirto: 0.3, gear: 0.4 } },
  mangiadora: { name: 'Sa Mangiadora de Memorias', hp: 265, shield: 5, weak: ['spada', 'luce'], attack: 10, speed: 9, heavy: { power: 24, warn: 'Apre la bocca e il bosco tace: rompi lo scudo!', name: 'Morso dell\'oblio', steals: 10 }, xp: 80, drops: { pane: 1, mirto: 1, gear: 1 } },
  erchitu: { name: 'Su Erchitu', hp: 142, shield: 4, weak: ['vento', 'filo'], attack: 9, speed: 9, heavy: { power: 21, warn: 'Le candele divampano: rompi lo scudo!', name: 'Carica a testa bassa' }, xp: 160, drops: { pane: 1, mirto: 1, gear: 1 } },
};

// ---- luoghi ----

export type Mood = 'tramonto' | 'notte' | 'alba' | 'rossa' | 'bosco';
/** last: compare solo quando gli altri gruppi del luogo sono battuti. */
export interface Encounter extends Point { foes: FoeKind[]; last?: boolean }
export interface Place {
  id: 'villaggio' | 'vigna' | 'nuraghe' | 'bosco';
  name: string;
  mood: Mood;
  start: Point;
  /** Ostacoli quadrati. */
  solids: (Point & { half: number })[];
  encounters: Encounter[];
  /** Dove ci si schiera per la battaglia: il centro tra Atzara e i nemici. */
  field: Point;
  /** Livello dei nemici che ci vivono. */
  level: number;
  chest: Point & { gear: GearId; items: ItemId[] };
  /** Il varco che si apre quando il luogo è libero; nell'ultimo chiude il capitolo. */
  exit: Point & { hint: string };
}

export const FOUNTAIN = { x: 144, y: 88, half: 21 };
export const WELL = { x: 270, y: 104, half: 10 };
export const CART = { x: 20, y: 112, half: 12 };
export const TABLES = [{ x: 112, y: 12, half: 8 }, { x: 226, y: 12, half: 8 }];
/** Quattro filari che corrono in profondità, con il sentiero in mezzo. */
export const VINES = [100, 188].flatMap((x) => [8, 21, 34, 47, 128, 141, 154, 167].map((y) => ({ x, y, half: 6.5 })));
export const VINE_CART = { x: 268, y: 82, half: 12 };

/** Le perdas fittas, le pietre in piedi attorno al nuraghe. */
export const STONES = [[94, 34], [250, 58], [18, 122], [262, 100], [84, 152], [206, 152]].map(([x, y]) => ({ x, y, half: 6 }));
export const FIRES = [{ x: 76, y: 30, half: 5 }, { x: 228, y: 30, half: 5 }];
/** La porta della domus de janas nella roccia. */
export const DOMUS = { x: 26, y: 16 };
/** Nel bosco: massi e la stele del santuario. */
export const BOULDERS = [[78, 34], [212, 42], [30, 106], [262, 124], [112, 150], [186, 146]].map(([x, y]) => ({ x, y, half: 8 }));
export const STELE = { x: 144, y: 14, half: 11 };

export const PLACES: Place[] = [
  {
    id: 'villaggio', name: 'Arcu de Luna', mood: 'alba', start: { x: 144, y: 152 }, field: { x: 144, y: 146 },
    solids: [FOUNTAIN, WELL, CART, ...TABLES],
    encounters: [{ x: 60, y: 62, foes: ['ombra', 'ombra'] }, { x: 222, y: 58, foes: ['sirbone', 'ombra'] }],
    level: 1,
    chest: { x: 50, y: 14, gear: 'filigrana', items: ['pane'] },
    exit: { x: 178, y: 6, hint: 'Il cancello è aperto: passa dall\'arco' },
  },
  {
    id: 'vigna', name: 'Le vigne', mood: 'tramonto', start: { x: 144, y: 156 }, field: { x: 144, y: 90 },
    solids: [...VINES, VINE_CART],
    encounters: [{ x: 56, y: 88, foes: ['sirbone', 'ombra', 'ombra'] }, { x: 228, y: 120, foes: ['sirbone', 'sirbone'] }, { x: 144, y: 24, foes: ['sirbone', 'ombra', 'ombra'] }],
    level: 3,
    chest: { x: 262, y: 26, gear: 'mastruca', items: ['pane', 'mirto'] },
    exit: { x: 144, y: 8, hint: 'La via è libera: sali per il sentiero' },
  },
  {
    id: 'nuraghe', name: 'Il nuraghe', mood: 'rossa', start: { x: 144, y: 160 }, field: { x: 144, y: 92 },
    solids: [...STONES, ...FIRES],
    encounters: [{ x: 60, y: 70, foes: ['ombra', 'ombra', 'ombra'] }, { x: 226, y: 116, foes: ['sirbone', 'ombra', 'sirbone'] }, { x: 60, y: 126, foes: ['sirbone', 'sirbone'] }, { x: 144, y: 62, foes: ['erchitu'], last: true }],
    level: 4,
    chest: { x: 204, y: 10, gear: 'votiva', items: ['pane', 'pane', 'mirto'] },
    exit: { x: DOMUS.x, y: DOMUS.y + 12, hint: 'Una luce chiama dalla porta nella roccia' },
  },
  {
    id: 'bosco', name: 'Il bosco che dimentica', mood: 'bosco', start: { x: 144, y: 160 }, field: { x: 144, y: 96 },
    solids: [...BOULDERS, STELE],
    encounters: [{ x: 58, y: 72, foes: ['ombra', 'sirbone', 'ombra'] }, { x: 232, y: 96, foes: ['ombra', 'ombra', 'ombra'] }, { x: 80, y: 128, foes: ['sirbone', 'sirbone'] }, { x: 144, y: 58, foes: ['mangiadora'], last: true }],
    level: 5,
    chest: { x: 246, y: 22, gear: 'corallo', items: ['pane', 'pane', 'mirto'] },
    exit: { x: 52, y: 34, hint: 'Eco del Passato: segui la luce tra gli alberi' },
  },
];
