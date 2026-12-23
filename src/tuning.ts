/** Tutti i numeri del gioco. Tempi in ms, distanze in unità di terreno. */
export interface Point { x: number; y: number }

/** Ogni luogo è un piano delle stesse misure: x va verso destra, y verso chi guarda. */
export const ROOM = { width: 288, depth: 176 };

export const WALK = { speed: 74, touch: 13, exit: 18 };
/** I nemici girano attorno a casa e inseguono chi si avvicina. */
export const ROAM = { speed: 20, chase: 44, sight: 52, leash: 74 };

// ---- combattimento a turni ----

export type Element = 'spada' | 'filo' | 'luce' | 'vento';
export type SkillId = Element | 'erbe' | 'difesa';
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
  filo: { name: 'Filo d\'oro', text: 'Due frustate a un nemico. Il Boost le rafforza.', cost: 4, power: 7, hits: 2, element: 'filo', boost: 'power' },
  luce: { name: 'Luce delle domus', text: 'Un raggio potente su un nemico. Il Boost lo rafforza.', cost: 7, power: 22, hits: 1, element: 'luce', boost: 'power' },
  vento: { name: 'Maestrale', text: 'Vento su tutti i nemici. Il Boost lo rafforza.', cost: 6, power: 9, hits: 1, all: true, element: 'vento', boost: 'power' },
  erbe: { name: 'Erbe di rosmarino', text: 'Atzara recupera vita. Il Boost aumenta la cura.', cost: 5, power: 28, hits: 0, boost: 'power' },
  difesa: { name: 'Difesa', text: 'Dimezza i danni e agisce per prima nel prossimo turno.', cost: 0, power: 0, hits: 0, boost: 'none' },
};

export const HERO = { name: 'Atzara', hp: 80, thread: 30, speed: 10, restHp: 36, restThread: 16 };
export const BOOST = { max: 5, spend: 3, power: 0.75 };
/** Il danno cresce su un punto debole e raddoppia a scudo rotto. */
export const DAMAGE = { weak: 1.3, broken: 2, spread: 0.08, guard: 0.5 };

export type FoeKind = 'fly' | 'devil' | 'boss';
export interface FoeStats { name: string; hp: number; shield: number; weak: Element[]; attack: number; speed: number; heavy?: number }
export const FOES: Record<FoeKind, FoeStats> = {
  fly: { name: 'Musca macedda', hp: 24, shield: 2, weak: ['vento', 'spada'], attack: 4, speed: 13 },
  devil: { name: 'Diavoletto', hp: 48, shield: 3, weak: ['filo', 'luce'], attack: 8, speed: 8 },
  boss: { name: 'Capo dei diavoletti', hp: 140, shield: 4, weak: ['spada', 'luce'], attack: 10, speed: 9, heavy: 24 },
};

// ---- luoghi ----

export interface Encounter extends Point { foes: FoeKind[] }
export interface Place {
  id: 'corte' | 'vigna';
  name: string;
  start: Point;
  /** Ostacoli quadrati. */
  solids: (Point & { half: number })[];
  encounters: Encounter[];
  /** Dove ci si schiera per la battaglia: il centro tra Atzara e i nemici. */
  field: Point;
  /** Il varco che si apre quando il luogo è libero; chi non ce l'ha è l'ultimo. */
  exit?: Point;
}

export const FOUNTAIN = { x: 144, y: 88, half: 21 };
export const WELL = { x: 270, y: 104, half: 10 };
export const CART = { x: 20, y: 112, half: 12 };
export const TABLES = [{ x: 112, y: 12, half: 8 }, { x: 226, y: 12, half: 8 }];
/** Quattro filari che corrono in profondità, con il sentiero in mezzo. */
export const VINES = [100, 188].flatMap((x) => [8, 21, 34, 47, 128, 141, 154, 167].map((y) => ({ x, y, half: 6.5 })));
export const VINE_CART = { x: 268, y: 82, half: 12 };

export const PLACES: Place[] = [
  {
    id: 'corte', name: 'La corte', start: { x: 144, y: 152 }, field: { x: 144, y: 146 },
    solids: [FOUNTAIN, WELL, CART, ...TABLES],
    encounters: [{ x: 60, y: 62, foes: ['fly', 'fly'] }, { x: 222, y: 58, foes: ['devil', 'fly'] }],
    exit: { x: 178, y: 6 },
  },
  {
    id: 'vigna', name: 'La vigna', start: { x: 144, y: 156 }, field: { x: 144, y: 90 },
    solids: [...VINES, VINE_CART],
    encounters: [{ x: 56, y: 88, foes: ['devil', 'fly', 'fly'] }, { x: 228, y: 120, foes: ['devil', 'devil'] }, { x: 144, y: 24, foes: ['boss', 'fly'] }],
  },
];
