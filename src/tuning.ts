import type { TrialPlan } from './trials';

/** Tutti i numeri del gioco. Tempi in ms, distanze in unità di terreno. */
export interface Point { x: number; y: number }

/** Ogni luogo è un piano delle stesse misure: x va verso destra, y verso chi guarda. */
export const ROOM = { width: 288, depth: 176 };

export const WALK = { speed: 74, touch: 13, exit: 18, chest: 18, find: 17, stone: 15, rise: 34 };
/** I nemici girano attorno a casa e inseguono chi si avvicina. */
export const ROAM = { speed: 20, chase: 44, sight: 52, leash: 74 };
/** Nei luoghi liberi i nemici fanno la ronda: vedono solo davanti a sé, si accorgono di Atzara e poi corrono. */
export const WATCH = { speed: 24, chase: 62, sight: 78, near: 20, cone: 1.05, notice: 0.45, leash: 104, rest: 1.4, tired: 3.2, behind: 1.75, calm: 4 };

// ---- combattimento a turni ----

export type Element = 'zirogna' | 'filo' | 'luce' | 'vento';
/** Le provviste nella bisaccia: in battaglia usarne una vale il turno. */
export type ItemId = 'pane' | 'mirto';
/** Chi cammina con Atzara. */
export type FriendId = 'bastianu';
export type SkillId = Element | 'erbe' | 'difesa' | 'pietra' | 'occhi' | 'gentile' | 'destino' | 'dono' | 'rinascita' | ItemId | 'nota' | 'ballu' | 'canzone';
export interface Skill {
  name: string; text: string; cost: number;
  /** Si può usare una volta sola in ogni scontro. */
  once?: boolean;
  /** Parte della vita piena che costa. */
  life?: number;
  /** Danno di un colpo, o cura. */
  power: number;
  hits: number;
  all?: boolean;
  element?: Element;
  /** Cosa fa ogni punto Boost: un colpo in più oppure più forza. */
  boost: 'hits' | 'power' | 'none';
  /** Si impara con un canto. */
  song?: SongId;
  /** È di un compagno, non di Atzara. */
  by?: FriendId;
}
export const SKILLS: Record<SkillId, Skill> = {
  zirogna: { name: 'Colpo di zirogna', text: 'Una frustata a un nemico. Ogni Boost aggiunge un colpo.', cost: 0, power: 9, hits: 1, element: 'zirogna', boost: 'hits' },
  filo: { name: 'Filo della Vita', text: 'Due colpi di filo d\'oro a un nemico. Il Boost li rafforza.', cost: 4, power: 7, hits: 2, element: 'filo', boost: 'power' },
  luce: { name: 'Luce del pendente', text: 'Un raggio potente su un nemico. Il Boost lo rafforza.', cost: 7, power: 22, hits: 1, element: 'luce', boost: 'power' },
  vento: { name: 'Maestrale', text: 'Vento su tutti i nemici. Il Boost lo rafforza.', cost: 6, power: 9, hits: 1, all: true, element: 'vento', boost: 'power' },
  erbe: { name: 'Erbe di rosmarino', text: 'Atzara recupera vita. Il Boost aumenta la cura.', cost: 5, power: 28, hits: 0, boost: 'power' },
  difesa: { name: 'Difesa', text: 'Dimezza i danni e agisce per prima nel prossimo turno.', cost: 0, power: 0, hits: 0, boost: 'none' },
  pietra: { name: 'Cuore di Pietra', text: 'Per tre giri Atzara subisce il 60% di danni in meno.', cost: 8, power: 0, hits: 0, boost: 'none', song: 'coraggio' },
  occhi: { name: 'Occhi della Verità', text: 'Svela tutti i punti deboli e dissolve le illusioni.', cost: 5, power: 0, hits: 0, boost: 'none', song: 'verita' },
  gentile: { name: 'Luce Gentile', text: 'Cura Atzara, placa i nemici, toglie uno scudo a tutti e libera chi è allo stremo.', cost: 9, power: 32, hits: 0, boost: 'power', song: 'compassione' },
  destino: { name: 'Filo del Destino', text: 'Per tre giri mostra la prossima mossa dei nemici. Il primo colpo in arrivo va a vuoto.', cost: 10, power: 0, hits: 0, boost: 'none', song: 'liberta' },
  dono: { name: 'Dono di Vita', text: 'Atzara cede un quarto della vita: una luce colpisce tutti e toglie uno scudo in più.', cost: 0, life: 0.25, power: 17, hits: 1, all: true, element: 'luce', boost: 'power', song: 'sacrificio' },
  rinascita: { name: 'Rinascita', text: 'Una volta per scontro: vita e filo tornano pieni, l\'oblio svanisce e ogni nemico perde due scudi.', cost: 0, once: true, power: 0, hits: 0, boost: 'none', song: 'rinascita' },
  pane: { name: 'Pane carasau', text: 'Ridà 35 di vita. Consuma una provvista.', cost: 0, power: 35, hits: 0, boost: 'none' },
  nota: { name: 'Nota stonata', text: 'Colpisce un nemico e gli toglie uno scudo, anche senza punto debole.', cost: 0, power: 7, hits: 1, boost: 'none', by: 'bastianu' },
  ballu: { name: 'Ballu tundu', text: 'Il ballo in cerchio ridà vita ad Atzara.', cost: 0, power: 13, hits: 0, boost: 'none', by: 'bastianu' },
  canzone: { name: 'Canzone proibita', text: 'Dà subito un punto Boost ad Atzara.', cost: 0, power: 0, hits: 0, boost: 'none', by: 'bastianu' },
  mirto: { name: 'Mirto', text: 'Ridà 16 di filo, ma la vista si annebbia per due turni. Consuma una provvista.', cost: 0, power: 16, hits: 0, boost: 'none' },
};

/** Turni di Atzara con la vista annebbiata dopo il mirto. */
export const HAZE_TURNS = 2;

/** Bastianu suona dalle retrovie: ha un turno a ogni giro e i nemici non lo colpiscono. */
export const FRIENDS: Record<FriendId, { name: string; speed: number }> = { bastianu: { name: 'Bastianu', speed: 11 } };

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

export type Gives = Partial<{ hp: number; thread: number; power: number; whip: number; armor: number; bp: number }>;
export type Slot = 'lama' | 'gioiello' | 'veste';
export const SLOTS: Slot[] = ['lama', 'gioiello', 'veste'];
export type GearId = 'pattada' | 'ossidiana' | 'votiva' | 'filigrana' | 'coccu' | 'fede' | 'corallo' | 'scialle' | 'mastruca' | 'orbace' | 'argento' | 'basalto' | 'campanaccio' | 'velluto' | 'settecode' | 'corniola' | 'lutto' | 'bronzo' | 'lucia' | 'bisso' | 'arpione' | 'lasu' | 'broccato' | 'filidoro' | 'stella' | 'lionzu' | 'nerbo';
/** chest: si trova solo in un forziere. */
export const GEAR: Record<GearId, { name: string; slot: Slot; text: string; chest?: boolean; gives: Gives }> = {
  pattada: { name: 'Manico di Pattada', slot: 'lama', text: 'Colpo di zirogna +35%', gives: { whip: 0.35 } },
  ossidiana: { name: 'Punta di ossidiana', slot: 'lama', text: 'Tutti i danni +12%', gives: { power: 0.12 } },
  votiva: { name: 'Zirogna votiva nuragica', slot: 'lama', text: 'Colpo di zirogna +35%, tutti i danni +10%', chest: true, gives: { whip: 0.35, power: 0.1 } },
  filigrana: { name: 'Bottone in filigrana', slot: 'gioiello', text: '+10 filo', chest: true, gives: { thread: 10 } },
  coccu: { name: 'Su coccu', slot: 'gioiello', text: 'Un Boost in più a inizio scontro', gives: { bp: 1 } },
  fede: { name: 'Fede sarda', slot: 'gioiello', text: '+14 vita', gives: { hp: 14 } },
  corallo: { name: 'Corallo di Alghero', slot: 'gioiello', text: '+16 vita, +8 filo', chest: true, gives: { hp: 16, thread: 8 } },
  scialle: { name: 'Scialle di Oliena', slot: 'veste', text: '+8 vita, +4 filo', gives: { hp: 8, thread: 4 } },
  mastruca: { name: 'Mastruca', slot: 'veste', text: 'Danni subiti -18%', chest: true, gives: { armor: 0.18 } },
  orbace: { name: 'Gabbano d\'orbace', slot: 'veste', text: '+22 vita, danni subiti -14%', chest: true, gives: { hp: 22, armor: 0.14 } },
  argento: { name: 'Pendente d\'argento grezzo', slot: 'gioiello', text: '+14 filo, un Boost in più a inizio scontro', chest: true, gives: { thread: 14, bp: 1 } },
  basalto: { name: 'Nodi di basalto', slot: 'lama', text: 'Colpo di zirogna +50%, tutti i danni +12%', chest: true, gives: { whip: 0.5, power: 0.12 } },
  campanaccio: { name: 'Campanaccio di bronzo', slot: 'gioiello', text: '+26 vita, tutti i danni +6%', chest: true, gives: { hp: 26, power: 0.06 } },
  velluto: { name: 'Giacca di velluto', slot: 'veste', text: 'Danni subiti -20%, +8 filo', chest: true, gives: { armor: 0.2, thread: 8 } },
  settecode: { name: 'Zirogna a sette code', slot: 'lama', text: 'Colpo di zirogna +70%, tutti i danni +15%', chest: true, gives: { whip: 0.7, power: 0.15 } },
  corniola: { name: 'Collana di corniola', slot: 'gioiello', text: '+24 vita, +16 filo', chest: true, gives: { hp: 24, thread: 16 } },
  lutto: { name: 'Scialle di Tzia Rosa', slot: 'veste', text: '+30 vita, danni subiti -20%', chest: true, gives: { hp: 30, armor: 0.2 } },
  lucia: { name: 'Occhio di Santa Lucia', slot: 'gioiello', text: '+30 vita, +18 filo', chest: true, gives: { hp: 30, thread: 18 } },
  bisso: { name: 'Scialle di bisso', slot: 'veste', text: '+36 vita, danni subiti -23%', chest: true, gives: { hp: 36, armor: 0.23 } },
  arpione: { name: 'Punta d\'arpione', slot: 'lama', text: 'Colpo di zirogna +95%, tutti i danni +20%', chest: true, gives: { whip: 0.95, power: 0.2 } },
  lasu: { name: 'Lasu d\'oro', slot: 'gioiello', text: '+36 vita, +22 filo', chest: true, gives: { hp: 36, thread: 22 } },
  broccato: { name: 'Corpetto di broccato', slot: 'veste', text: '+42 vita, danni subiti -26%', chest: true, gives: { hp: 42, armor: 0.26 } },
  filidoro: { name: 'Zirogna a fili d\'oro', slot: 'lama', text: 'Colpo di zirogna +110%, tutti i danni +23%', chest: true, gives: { whip: 1.1, power: 0.23 } },
  stella: { name: 'Stella delle Janas', slot: 'gioiello', text: '+44 vita, +28 filo', chest: true, gives: { hp: 44, thread: 28 } },
  lionzu: { name: 'Lionzu di seta gialla', slot: 'veste', text: '+50 vita, danni subiti -29%', chest: true, gives: { hp: 50, armor: 0.29 } },
  nerbo: { name: 'Nerbo di Su Erchitu', slot: 'lama', text: 'Colpo di zirogna +130%, tutti i danni +27%', chest: true, gives: { whip: 1.3, power: 0.27 } },
  bronzo: { name: 'Punta di bronzo nuragico', slot: 'lama', text: 'Colpo di zirogna +80%, tutti i danni +18%', chest: true, gives: { whip: 0.8, power: 0.18 } },
};

// ---- Memoria di Atzara ----

/** I ricordi danno forza finché restano: le scelte li fanno nascere o perdere. */
export type MemoryId = 'fuoco' | 'padre' | 'ninna' | 'jana' | 'gorru' | 'volti' | 'madre' | 'amico' | 'promessa';
export const MEMORIES: Record<MemoryId, { name: string; text: string; bonus: string; first?: boolean; gives: Gives }> = {
  fuoco: { name: 'Il fuoco di nonna Elene', text: 'Le storie che nessuno credeva vere.', bonus: '+6 vita', first: true, gives: { hp: 6 } },
  padre: { name: 'Le mani di mio padre', text: 'Odorano di legno di castagno.', bonus: 'danni +3%', first: true, gives: { power: 0.03 } },
  ninna: { name: 'La ninna nanna di mia madre', text: 'Tre note, poi il buio.', bonus: '+4 filo', first: true, gives: { thread: 4 } },
  jana: { name: 'La Jana dei ricordi', text: 'Qualcuno, adesso, ricorda anche lei.', bonus: '+8 vita, danni +3%', gives: { hp: 8, power: 0.03 } },
  gorru: { name: 'Il battito di Gorru', text: 'Lento, come una montagna che respira.', bonus: 'danni subiti -6%', gives: { armor: 0.06 } },
  volti: { name: 'I volti della piazza', text: 'Piangevano tutti, e nessuno si vergognava.', bonus: '+8 vita, +4 filo', gives: { hp: 8, thread: 4 } },
  madre: { name: 'La voce di mia madre', text: 'Mi ha chiamata per nome. Mi è bastato.', bonus: '+6 vita, danni +4%', gives: { hp: 6, power: 0.04 } },
  amico: { name: 'La scelta di Bastianu', text: 'Il suo futuro lo decide lui.', bonus: '+8 vita, +6 filo', gives: { hp: 8, thread: 6 } },
  promessa: { name: 'La promessa di Bastianu', text: 'Se dimentico, ricorderà lui per tutti e due.', bonus: '+10 vita, danni +4%', gives: { hp: 10, power: 0.04 } },
};
/** I sette canti: ogni santuario ne risveglia uno. */
export type SongId = 'memoria' | 'coraggio' | 'verita' | 'compassione' | 'liberta' | 'sacrificio' | 'rinascita';
export const SONGS: Record<SongId, { name: string; skill: string; text: string }> = {
  memoria: { name: 'Il Canto della Memoria', skill: 'Eco del Passato', text: 'mostra frammenti di ciò che è avvenuto in un luogo.' },
  coraggio: { name: 'Il Canto del Coraggio', skill: 'Cuore di Pietra', text: 'resiste ai colpi in battaglia e spezza le frane.' },
  verita: { name: 'Il Canto della Verità', skill: 'Occhi della Verità', text: 'svela i punti deboli, le illusioni e i passaggi nascosti.' },
  compassione: { name: 'Il Canto della Compassione', skill: 'Luce Gentile', text: 'cura Atzara, placa i nemici e lascia andare le anime trattenute.' },
  liberta: { name: 'Il Canto della Libertà', skill: 'Filo del Destino', text: 'prevede le mosse dei nemici, schiva un colpo e trova la strada tra i fili.' },
  sacrificio: { name: 'Il Canto del Sacrificio', skill: 'Dono di Vita', text: 'cede un po\' di vita per rompere gli scudi, e apre le porte scolpite nella pietra.' },
  rinascita: { name: 'Il Canto della Rinascita', skill: 'Rinascita', text: 'una volta per scontro ridà tutta la vita e tutto il filo.' },
};

export const BOOST = { max: 5, spend: 3, power: 0.75 };
/** Il danno cresce su un punto debole e raddoppia a scudo rotto. */
export const DAMAGE = { weak: 1.3, broken: 2, spread: 0.08, guard: 0.5, stone: 0.4 };
/** Quanti giri dura Cuore di Pietra, compreso quello in cui si usa. */
export const STONE_ROUNDS = 3;
/** Sotto questa parte della vita Luce Gentile libera un nemico comune. */
export const FREED = 0.35;
/** Quanti giri dura il Filo del Destino, compreso quello in cui si usa. */
export const FATE_ROUNDS = 3;
/** Per quanti turni Atzara non ricorda un'abilità rubata dall'oblio. */
export const LOST_TURNS = 2;

export type FoeKind = 'ombra' | 'sirbone' | 'mangiadora' | 'erchitu' | 'pipistrello' | 'argia' | 'mere' | 'suta' | 'mamuthone' | 'issohadore' | 'guvernadore' | 'caratza' | 'riflesso' | 'pana' | 'annegau' | 'maimone' | 'abba' | 'pupia' | 'cavuru' | 'filonzana' | 'telargiu' | 'ammutadori' | 'idolo' | 'macedda' | 'numene' | 'reula' | 'stria' | 're' | 'ismentigadu';
export interface FoeStats { name: string; hp: number; shield: number; weak: Element[]; attack: number; speed: number; /** Il colpo caricato: danno, avviso, nome e filo che porta via. */ heavy?: { power: number; warn: string; name: string; steals?: number; /** Vita che riprende colpendo. */ drains?: number }; /** Con quale probabilità, invece di colpire, annoda Atzara e le toglie punti Boost. */ tangles?: number; /** Con quale probabilità, invece di colpire, le fa dimenticare un'abilità. */ forgets?: number; xp: number; /** Probabilità di lasciare ogni cosa. */ drops: Record<ItemId | 'gear', number>; /** Un'illusione di questo nemico: gli somiglia in tutto, ma i colpi la attraversano. */ fakes?: FoeKind }
/** Ogni livello oltre il primo rende i nemici più duri. */
/** Chi coglie i nemici alle spalle comincia per primo, con un punto Boost in più e i loro scudi più bassi. */
export const EDGE = { bp: 1, shield: 1 };
/** Difficoltà "Storia". */
export const GENTLE = { hp: 0.7, attack: 0.6 };
export const FOE_GROWTH = { hp: 0.12, attack: 0.09 };
export const FOES: Record<FoeKind, FoeStats> = {
  ombra: { name: 'Ombra', hp: 24, shield: 2, weak: ['vento', 'zirogna'], attack: 4, speed: 13, xp: 10, drops: { pane: 0.3, mirto: 0.2, gear: 0.05 } },
  sirbone: { name: 'Sirbone d\'ombra', hp: 48, shield: 3, weak: ['filo', 'luce'], attack: 8, speed: 8, xp: 23, drops: { pane: 0.3, mirto: 0.3, gear: 0.4 } },
  mangiadora: { name: 'Sa Mangiadora de Memorias', hp: 265, shield: 5, weak: ['zirogna', 'luce'], attack: 10, speed: 9, heavy: { power: 24, warn: 'Apre la bocca e il bosco tace: rompi lo scudo!', name: 'Morso dell\'oblio', steals: 10 }, xp: 80, drops: { pane: 1, mirto: 1, gear: 1 } },
  erchitu: { name: 'Su Erchitu', hp: 142, shield: 4, weak: ['vento', 'filo'], attack: 9, speed: 9, heavy: { power: 21, warn: 'Le candele divampano: rompi lo scudo!', name: 'Carica a testa bassa' }, xp: 160, drops: { pane: 1, mirto: 1, gear: 1 } },
  pipistrello: { name: 'Pipistrello di cava', hp: 26, shield: 2, weak: ['vento', 'filo'], attack: 5, speed: 14, xp: 22, drops: { pane: 0.3, mirto: 0.25, gear: 0.05 } },
  argia: { name: 'Argia di cristallo', hp: 54, shield: 3, weak: ['zirogna', 'luce'], attack: 8, speed: 8, xp: 42, drops: { pane: 0.35, mirto: 0.35, gear: 0.3 } },
  mere: { name: 'Su Mere', hp: 250, shield: 5, weak: ['filo', 'luce'], attack: 13, speed: 9, heavy: { power: 28, warn: 'Il cristallo sul braccio si accende: rompi lo scudo!', name: 'Pugno di cristallo' }, xp: 150, drops: { pane: 1, mirto: 1, gear: 1 } },
  suta: { name: 'Sa Cosa de Suta', hp: 280, shield: 6, weak: ['luce', 'vento'], attack: 15, speed: 9, heavy: { power: 34, warn: 'L\'abisso trattiene il fiato: usa Cuore di Pietra!', name: 'Fame dell\'abisso', steals: 8 }, xp: 220, drops: { pane: 1, mirto: 1, gear: 1 } },
  mamuthone: { name: 'Mamuthone', hp: 58, shield: 3, weak: ['luce', 'filo'], attack: 9, speed: 7, xp: 54, drops: { pane: 0.35, mirto: 0.3, gear: 0.25 } },
  issohadore: { name: 'Issohadore', hp: 42, shield: 2, weak: ['zirogna', 'vento'], attack: 7, speed: 13, xp: 40, drops: { pane: 0.3, mirto: 0.35, gear: 0.15 } },
  guvernadore: { name: 'Su Guvernadore', hp: 300, shield: 7, weak: ['vento', 'filo'], attack: 16, speed: 9, heavy: { power: 34, warn: 'Alza lo specchio e chiede silenzio: rompi lo scudo!', name: 'Editto del silenzio', steals: 8 }, xp: 220, drops: { pane: 1, mirto: 1, gear: 1 } },
  caratza: { name: 'Sa Caratza', hp: 280, shield: 7, weak: ['luce', 'zirogna'], attack: 16, speed: 9, heavy: { power: 36, warn: 'Tutte le bocche si aprono, e le illusioni tornano!', name: 'Urlo senza volto', steals: 8 }, xp: 300, drops: { pane: 1, mirto: 1, gear: 1 } },
  riflesso: { name: 'Sa Caratza', hp: 280, shield: 7, weak: ['luce', 'zirogna'], attack: 6, speed: 8, xp: 0, drops: { pane: 0, mirto: 0, gear: 0 }, fakes: 'caratza' },
  pana: { name: 'Pana', hp: 44, shield: 3, weak: ['luce', 'filo'], attack: 9, speed: 12, xp: 72, drops: { pane: 0.3, mirto: 0.35, gear: 0.1 } },
  annegau: { name: 'S\'Annegau', hp: 60, shield: 4, weak: ['zirogna', 'vento'], attack: 11, speed: 7, xp: 96, drops: { pane: 0.35, mirto: 0.3, gear: 0.2 } },
  maimone: { name: 'Su Maimone', hp: 450, shield: 7, weak: ['zirogna', 'filo'], attack: 16, speed: 9, heavy: { power: 36, warn: 'L\'acqua sale fino alle corna: rompi lo scudo!', name: 'Piena del pozzo', steals: 6 }, xp: 380, drops: { pane: 1, mirto: 1, gear: 1 } },
  abba: { name: 'S\'Abba Muda', hp: 440, shield: 8, weak: ['vento', 'luce'], attack: 17, speed: 9, heavy: { power: 38, warn: 'L\'acqua smette di muoversi: placala con Luce Gentile!', name: 'Abbraccio che non lascia', steals: 8, drains: 45 }, xp: 480, drops: { pane: 1, mirto: 1, gear: 1 } },
  pupia: { name: 'Pupia de filu', hp: 52, shield: 3, weak: ['vento', 'luce'], attack: 10, speed: 13, tangles: 0.25, xp: 100, drops: { pane: 0.3, mirto: 0.35, gear: 0.1 } },
  cavuru: { name: 'Càvuru de relitu', hp: 74, shield: 5, weak: ['zirogna', 'filo'], attack: 13, speed: 6, xp: 130, drops: { pane: 0.35, mirto: 0.3, gear: 0.2 } },
  filonzana: { name: 'Sa Filonzana', hp: 480, shield: 8, weak: ['luce', 'zirogna'], attack: 17, speed: 11, heavy: { power: 39, warn: 'Apre le forbici: rompi lo scudo!', name: 'Taglio del filo', steals: 10 }, tangles: 0.3, xp: 520, drops: { pane: 1, mirto: 1, gear: 1 } },
  telargiu: { name: 'Su Telargiu', hp: 520, shield: 8, weak: ['vento', 'filo'], attack: 18, speed: 9, heavy: { power: 44, warn: 'Tutti i fili si tendono: schiva con il Filo del Destino!', name: 'Trama finita', steals: 10 }, tangles: 0.35, xp: 640, drops: { pane: 1, mirto: 1, gear: 1 } },
  ammutadori: { name: 'Ammutadori', hp: 60, shield: 4, weak: ['filo', 'vento'], attack: 12, speed: 12, forgets: 0.25, xp: 140, drops: { pane: 0.3, mirto: 0.35, gear: 0.1 } },
  idolo: { name: 'Idolo incrinato', hp: 90, shield: 5, weak: ['zirogna', 'luce'], attack: 15, speed: 7, xp: 180, drops: { pane: 0.35, mirto: 0.3, gear: 0.2 } },
  macedda: { name: 'Sa Musca Macedda', hp: 540, shield: 8, weak: ['vento', 'zirogna'], attack: 19, speed: 13, heavy: { power: 45, warn: 'Il ronzio fa tremare la roccia: rompi lo scudo!', name: 'Pungiglione', drains: 40 }, xp: 720, drops: { pane: 1, mirto: 1, gear: 1 } },
  numene: { name: 'Sa Chena Nùmene', hp: 590, shield: 9, weak: ['luce', 'filo'], attack: 19, speed: 9, heavy: { power: 48, warn: 'Cerca il tuo nome: spezza i suoi scudi con il Dono di Vita!', name: 'Nome cancellato', steals: 12 }, forgets: 0.35, xp: 860, drops: { pane: 1, mirto: 1, gear: 1 } },
  reula: { name: 'Anima de sa Reula', hp: 98, shield: 5, weak: ['luce', 'filo'], attack: 16, speed: 7, tangles: 0.2, xp: 230, drops: { pane: 0.35, mirto: 0.35, gear: 0.15 } },
  stria: { name: 'Stria', hp: 74, shield: 4, weak: ['vento', 'zirogna'], attack: 15, speed: 14, xp: 190, drops: { pane: 0.35, mirto: 0.3, gear: 0.12 } },
  re: { name: 'Su Re de s\'Ombra', hp: 640, shield: 9, weak: ['luce', 'vento'], attack: 25, speed: 11, heavy: { power: 50, warn: 'L\'ombra copre tutta la sala: rompi lo scudo!', name: 'Notte senza stelle', steals: 12 }, tangles: 0.3, xp: 1000, drops: { pane: 1, mirto: 1, gear: 1 } },
  ismentigadu: { name: 'Su Re Ismentigadu', hp: 980, shield: 11, weak: ['filo', 'luce'], attack: 29, speed: 9, heavy: { power: 54, warn: 'Tutto il dolore del mondo si alza: usa Cuore di Pietra!', name: 'Il dolore di tutti', steals: 10, drains: 50 }, forgets: 0.3, xp: 1300, drops: { pane: 1, mirto: 1, gear: 1 } },
};

// ---- luoghi ----

export type Mood = 'vetta' | 'cristalli' | 'cuore' | 'altopiano' | 'sera' | 'roccia' | 'calma' | 'vele' | 'telaio' | 'filari' | 'laghetto' | 'pozzo' | 'festa' | 'vicoli' | 'santuario' | 'tramonto' | 'notte' | 'alba' | 'rossa' | 'bosco' | 'cava' | 'galleria' | 'abisso';
/** last: compare solo quando gli altri gruppi del luogo sono battuti; se sono più d'uno, uno alla volta. */
export interface Encounter extends Point { foes: FoeKind[]; last?: boolean;
  /** Nei luoghi liberi: gli altri punti della ronda. */
  route?: Point[];
  /** Nei luoghi liberi: sta davanti al varco e non si può evitare. */
  guard?: boolean }
/** Un segreto: una pietra incisa o una persona, con una storia da raccogliere. */
export interface Find extends Point { tale: TaleId; items: ItemId[]; who?: 'bisente' | 'filumena' | 'efis' | 'mascherata' | 'mariedda' | 'larentu' }
export interface Place {
  id: 'villaggio' | 'vigna' | 'nuraghe' | 'bosco' | 'campo' | 'galleria' | 'sala' | 'piazza' | 'vicoli' | 'santuario' | 'filari' | 'laghetto' | 'pozzo' | 'porto' | 'spiaggia' | 'grotta' | 'altopiano' | 'necropoli' | 'ipogeo' | 'sentiero' | 'caverne' | 'cuore';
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
  /** Luogo libero: gli scontri si possono evitare, valgono più esperienza e cedono quando cade chi chiude la strada. */
  free?: { goal: string; xp: number; tip?: string };
  finds?: Find[];
  /** Pietre che suonano: ripetere le note nell'ordine giusto chiama chi si nasconde. */
  puzzle?: { stones: Point[]; order: number[] };
  /** L'enigma che apre la strada, con il Canto imparato nel capitolo prima. */
  trial?: TrialPlan;
  chest: Point & { gear: GearId; items: ItemId[] };
  /** Il varco che si apre quando il luogo è libero. */
  exit: Point & { hint: string };
  /** Numero del capitolo che finisce uscendo da qui. */
  closes?: number;
  /** Un'eco del passato: chi conosce il Canto della Memoria può rivederla. */
  echo?: Point;
  /** Qualcosa chiude il varco e cede solo a un canto: una frana, o un muro che non c'è. */
  rubble?: Point & { half: number; needs: SongId; hint: string };
  /** Dove sta Gorru, incatenato. */
  giant?: Point;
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

/** Nel campo dei minatori: cumuli di minerale e l'argano. */
export const HEAPS = [[28, 60], [96, 76], [204, 78], [262, 88], [40, 150], [250, 158]].map(([x, y]) => ({ x, y, half: 9 }));
export const WINCH = { x: 210, y: 18, half: 12 };
export const TUB = { x: 186, y: 140, half: 9 };
/** Nelle gallerie: i puntelli di legno e un vagoncino rovesciato. */
export const PILLARS = [70, 218].flatMap((x) => [28, 96, 150].map((y) => ({ x, y, half: 5 })));
export const MINECART = { x: 186, y: 54, half: 9 };
/** Nella sala di Gorru: i cristalli spuntati dal basso. */
export const CRYSTALS = [[84, 44], [206, 48], [24, 128], [268, 140], [100, 150], [196, 154]].map(([x, y]) => ({ x, y, half: 7 }));

/** Nella piazza delle maschere: il grande fuoco e i banchi della festa. */
export const PYRE = { x: 144, y: 84, half: 13 };
export const STALLS = [[44, 40], [244, 44], [34, 134], [256, 132]].map(([x, y]) => ({ x, y, half: 11 }));
/** Nei vicoli: il pozzo, le botti e gli spigoli delle case. */
export const DEEP_WELL = { x: 214, y: 62, half: 11 };
export const CORNERS = [[80, 60], [80, 82], [206, 118], [206, 140], [40, 150], [104, 26]].map(([x, y]) => ({ x, y, half: 11 }));
/** Nel santuario sotto la città: i pilastri e la stele con lo specchio. */
export const COLUMNS = [[74, 48], [214, 48], [74, 124], [214, 124]].map(([x, y]) => ({ x, y, half: 9 }));
export const MIRROR = { x: 144, y: 16, half: 12 };

/** Tra i filari dimenticati: viti in riga su due terrazze e la capanna del pastore. */
export const ROWS = [48, 138].flatMap((y) => [28, 41, 54, 67, 80, 93, 106, 182, 195, 208, 221, 234, 247, 260].map((x) => ({ x, y, half: 6.5 })));
export const HUT = { x: 252, y: 16, half: 15 };
/** Il laghetto: tre quadrati che ne seguono la forma. */
export const POND = [{ x: 108, y: 68, half: 20 }, { x: 144, y: 66, half: 28 }, { x: 180, y: 68, half: 20 }];
/** Nel pozzo sacro: i ceppi delle viti sommerse e la bocca del pozzo. */
export const STUMPS = [[76, 46], [212, 46], [28, 138], [260, 138]].map(([x, y]) => ({ x, y, half: 8 }));
export const SPRING = { x: 144, y: 16, half: 15 };

/** Il porto: le reti stese ad asciugare, le barche in secca e le casse. */
export const NETS = [[50, 56], [238, 62]].map(([x, y]) => ({ x, y, half: 11 }));
export const DRY_BOATS = [[36, 130], [252, 132]].map(([x, y]) => ({ x, y, half: 13 }));
export const CRATES = [[104, 26], [186, 24]].map(([x, y]) => ({ x, y, half: 8 }));
/** La spiaggia: le barche arenate e gli scogli. */
export const HULLS = [[72, 48], [218, 46], [32, 132], [256, 134]].map(([x, y]) => ({ x, y, half: 13 }));
/** Nella grotta: i rocchetti giganti e il telaio in fondo. */
export const SPOOLS = [[74, 46], [214, 46], [28, 138], [260, 138]].map(([x, y]) => ({ x, y, half: 9 }));
export const LOOM = [[120, 12], [144, 12], [168, 12]].map(([x, y]) => ({ x, y, half: 12 }));

/** Sull'altopiano: le pietre in piedi, l'ovile di Tziu Larentu e i lastroni di granito. */
export const MENHIRS = [[96, 40], [192, 40], [60, 62], [228, 64], [38, 128], [250, 130]].map(([x, y]) => ({ x, y, half: 7 }));
/** Davanti alle case delle Janas: i blocchi caduti e la vasca delle offerte. */
export const FALLEN = [[70, 44], [220, 46], [30, 134], [258, 136]].map(([x, y]) => ({ x, y, half: 11 }));
/** Nel santuario: i pilastri con le corna e il focolare scolpito. */
export const PILLARS_RED = [[78, 48], [210, 48], [40, 134], [248, 134]].map(([x, y]) => ({ x, y, half: 9 }));

/** Sul sentiero della montagna: le torri crollate e i massi lungo la salita. */
export const RUINS = [[62, 54], [226, 52], [34, 132], [256, 134]].map(([x, y]) => ({ x, y, half: 12 }));
/** Nelle caverne: i cristalli più grandi e le colonne del tempio sotterraneo. */
export const GEODES = [[72, 50], [216, 50], [30, 136], [258, 136]].map(([x, y]) => ({ x, y, half: 10 }));
/** Nel cuore della montagna: le stele dei canti ai lati della sala. */
export const STELAE = [[46, 40], [242, 40], [24, 84], [264, 84], [34, 136], [254, 136]].map(([x, y]) => ({ x, y, half: 8 }));

/** Le storie vere della tradizione sarda che Atzara raccoglie nel quaderno, ognuna con la sua fonte. */
export type TaleId = 'coccu' | 'pane' | 'vino' | 'masedu' | 'janas' | 'erchitu' | 'carru' | 'ortobene' | 'barbara' | 'prama' | 'tumbas' | 'foghiles' | 'tenore' | 'boes' | 'panas' | 'cristina' | 'maimone' | 'fassonis' | 'bisso' | 'filonzana' | 'goni' | 'domus' | 'macedda' | 'reula' | 'stria' | 'fogu';
/** Quanta esperienza vale una storia trovata. */
export const TALE_XP = 15;
/** Un enigma risolto vale mezzo livello; una storia, un decimo. */
export const LEARN = { trial: 0.5, tale: 0.1 };
/** Il livello con cui si arriva di solito in ogni capitolo: chi è rimasto indietro impara più in fretta, un quinto per ogni livello che manca. */
export const DUE = [1, 11, 18, 24, 30, 36, 45];
export const CATCH_UP = 0.2;
export const TALES: Record<TaleId, { name: string; text: string; source: string }> = {
  coccu: { name: 'Su coccu', text: 'È una pietra nera chiusa nell\'argento, e protegge dal malocchio. Si regala ai neonati, legata con un nastro verde. Se un giorno si spezza, vuol dire che ha preso il colpo al posto di chi la portava.', source: 'L\'Unione Sarda, 16 giugno 2025' },
  pane: { name: 'Su pani pintau', text: 'A Meana Sardo il pane degli sposi si decora con le forbici, un coltellino e l\'unghia: cuori, foglie, uva e spighe. Si chiama pintau, dipinto, perché sembra un quadro. Agli invitati si regalava al posto della bomboniera.', source: 'L\'Unione Sarda, 2 settembre 2024' },
  vino: { name: 'Il vino dei nuraghi', text: 'Nel pozzo nuragico di Sa Osa, vicino a Cabras, sono stati trovati semi d\'uva di più di tremila anni fa. Chi costruiva i nuraghi coltivava già la vite e faceva il vino.', source: 'SardegnaTurismo, La terra del vino da oltre tre millenni' },
  masedu: { name: 'Tziu Masedu', text: 'È un vecchietto che si arrabbia se qualcuno lo sveglia di notte, e punisce i bambini rumorosi. Per stare tranquilli bastava lasciare vicino al letto un vestito portato durante il giorno.', source: 'L\'Unione Sarda, 8 aprile 2024' },
  janas: { name: 'Le Janas', text: 'Vestono di rosso e tessono fili d\'oro e d\'argento. Escono solo di notte, perché la loro pelle è così sottile che il sole le ucciderebbe. Chiamano per tre volte chi hanno scelto: premiano gli onesti e puniscono gli avidi.', source: 'L\'Unione Sarda, 13 luglio 2025' },
  erchitu: { name: 'I tre muggiti', text: 'Chi ha commesso una colpa molto grave, di notte diventa un bue bianco: su Erchitu. Se muggisce tre volte davanti a una casa, entro un anno la morte busserà a quella porta.', source: 'L\'Unione Sarda, 26 marzo 2025' },
  carru: { name: 'Su carru gocciu', text: 'Nelle notti più buie passa un carro invisibile: si sentono solo le ruote che cigolano. Il nome vuol dire carro che gocciola, perché lascia gocce sulla strada fino alla casa di chi sta per morire. Meglio non cercare di vederlo.', source: 'L\'Unione Sarda, 17 marzo 2025' },
  ortobene: { name: 'Il tesoro dell\'Ortobene', text: 'Un contadino cercava il suo carro rubato sul monte Ortobene. Trovò una gallina con i pulcini d\'oro e un mare di monete. Ne riempì la bisaccia, ma due cani gliela strapparono. Il tesoro era maledetto, e forse è ancora lassù.', source: 'L\'Unione Sarda, 11 novembre 2024' },
  barbara: { name: 'La santa dei minatori', text: 'Prima di scendere nei pozzi i minatori si affidavano a Santa Barbara. Nei villaggi le cappelle restavano sempre aperte. Oggi un cammino di 500 chilometri unisce le vecchie miniere, e parte da Iglesias.', source: 'SardegnaTurismo, Il cammino di Santa Barbara' },
  prama: { name: 'I giganti di Mont\'e Prama', text: 'Nel 1974, arando un campo vicino a Cabras, qualcuno trovò dei pezzi di pietra. Erano statue di pugili, arcieri e guerrieri, più alte di un uomo e vecchie di quasi tremila anni.', source: 'SardegnaTurismo, Mont\'e Prama, patria di Giganti' },
  tumbas: { name: 'Le tombe dei giganti', text: 'La leggenda dice che vi riposano uomini altissimi e fortissimi. In realtà sono tombe comuni, fatte dal popolo dei nuraghi. La facciata a semicerchio ricorda le corna di un toro. Nell\'isola sono circa ottocento.', source: 'SardegnaTurismo, Tombe di Giganti, custodi dell\'eternità' },
  foghiles: { name: 'I fuochi di Mamoiada', text: 'A metà gennaio, per Sant\'Antonio, ogni rione di Mamoiada accende il suo grande fuoco. Si fanno tre giri attorno alle fiamme in un verso e tre nell\'altro. Il giorno dopo escono per la prima volta i Mamuthones.', source: 'L\'Unione Sarda, 13 gennaio 2025' },
  tenore: { name: 'Il canto a tenore', text: 'Quattro uomini cantano in piedi, stretti in cerchio. Le voci si chiamano boche, mesu boche, contra e bassu, e le ultime due sono profonde come la terra. Dal 2008 è patrimonio dell\'umanità.', source: 'UNESCO, Canto a tenore' },
  boes: { name: 'Boes e Merdules', text: 'A Ottana, a Carnevale, i Boes portano maschere di legno con le corna e campanacci alla cintura. I Merdules camminano curvi con il bastone, come contadini stanchi, e gridano a tutti di stare lontani dai buoi.', source: 'Sardegna Cultura, Carnevale di Ottana' },
  panas: { name: 'Le panas', text: 'Sono le anime delle donne morte di parto. Di notte lavano i panni cantando ninne nanne tristi. I familiari potevano aiutarle lavando un camicino per sette anni. Chi si interrompeva doveva ricominciare.', source: 'L\'Unione Sarda, 28 maggio 2025' },
  cristina: { name: 'La scala rovesciata', text: 'Il pozzo sacro di Santa Cristina, a Paulilatino, ha tremila anni e venticinque gradini perfetti. Guardando in alto, il soffitto sembra una scala capovolta. Con la luna piena la luce arriva fino all\'acqua.', source: 'SardegnaTurismo, Santuario di Santa Cristina' },
  maimone: { name: 'Maimone, abba!', text: 'Quando non pioveva, i ragazzi di Ghilarza portavano in giro una barella di ferula coperta d\'erba fresca. Cantavano a Maimone che il grano aveva bisogno d\'acqua. Lo raccontò uno studioso nel 1892.', source: 'G. Contu, Maimòne e mascara a gattu, 2004' },
  fassonis: { name: 'Is fassonis', text: 'I pescatori dello stagno di Cabras andavano sull\'acqua con barche fatte di erba palustre intrecciata. Con la stessa erba si fanno i cestini. A Santa Giusta, ogni estate, c\'è ancora una gara.', source: 'SardegnaTurismo, Stagno di Cabras' },
  bisso: { name: 'La seta del mare', text: 'A Sant\'Antioco si tesse il bisso, un filo che sembra d\'oro e nasce da una grande conchiglia, la Pinna nobilis. Oggi la conchiglia è protetta e le maestre che conoscono quest\'arte sono pochissime.', source: 'Italia.it, Museo etnografico di Sant\'Antioco' },
  filonzana: { name: 'Sa Filonzana', text: 'A Ottana, tra le maschere del Carnevale, c\'è una vecchia curva vestita di nero, che fila la lana. Predice il futuro a chi le offre da bere: se il vino è buono, sarà un bel futuro.', source: 'Sardegna Cultura, Carnevale di Ottana' },
  goni: { name: 'Le pietre di Goni', text: 'A Pranu Muttedu, vicino a Goni, ci sono circa sessanta pietre in piedi tra le querce da sughero. È il gruppo più numeroso dell\'isola. Qualcuno le alzò cinquemila anni fa.', source: 'L\'Unione Sarda, 13 maggio 2024' },
  domus: { name: 'Le case delle fate', text: 'In Sardegna ci sono circa 3500 domus de janas. Sono tombe scavate nella roccia e fatte come le case dei vivi. La gente, vedendo porte tanto piccole, pensò che ci abitassero le fate. Dal 2025 sono patrimonio UNESCO.', source: 'Italia.it, Domus de Janas' },
  macedda: { name: 'Sa Musca Macedda', text: 'È una mosca grande come una pecora, che porta la morte. Fa la guardia ai tesori in due botti uguali: una è piena d\'oro, l\'altra di mosche. Per questo nessuno ha mai osato aprirle.', source: 'A Book of Creatures, Musca Macedda' },
  reula: { name: 'Sa Reula', text: 'Nella notte tra il 31 ottobre e il primo novembre, da mezzanotte all\'alba, passano le anime vestite di bianco, con le candele in mano. Chi le incontra può svegliarsi con dei lividi: i pizzichi dei morti.', source: 'L\'Unione Sarda, 28 ottobre 2024' },
  stria: { name: 'Sa Stria', text: 'Il barbagianni faceva paura: si credeva che fosse una strega capace di diventare uccello. Vederlo voleva dire malattia o sfortuna. Era un modo per spiegare dolori che nessuno sapeva spiegare.', source: 'L\'Unione Sarda, 25 aprile 2025' },
  fogu: { name: 'Il fuoco rubato', text: 'Una volta gli uomini avevano freddo, e il fuoco era solo all\'inferno. Sant\'Antonio ci andò con il suo maialino, che si infilò tra le gambe di un diavolo. Intanto il santo nascose una scintilla nel bastone di ferula, e la portò a tutti.', source: 'L\'Unione Sarda, 13 gennaio 2025' },
};

export const PLACES: Place[] = [
  {
    id: 'villaggio', name: 'Arcu de Luna', mood: 'alba', start: { x: 144, y: 152 }, field: { x: 144, y: 146 },
    solids: [FOUNTAIN, WELL, CART, ...TABLES],
    encounters: [{ x: 60, y: 62, foes: ['ombra', 'ombra'], route: [{ x: 60, y: 128 }, { x: 104, y: 128 }] }, { x: 178, y: 30, foes: ['sirbone', 'ombra'], route: [{ x: 204, y: 44 }], guard: true }],
    free: { goal: 'raggiungi il cancello', xp: 1.35, tip: 'I nemici vedono solo davanti a sé. Puoi girare al largo, oppure prenderli alle spalle e cominciare in vantaggio.' },
    finds: [{ x: 250, y: 138, tale: 'coccu', items: ['mirto'] }, { x: 126, y: 34, tale: 'pane', items: ['pane', 'pane'] }],
    level: 1,
    chest: { x: 50, y: 14, gear: 'filigrana', items: ['pane'] },
    exit: { x: 178, y: 6, hint: 'Il cancello è aperto: passa dall\'arco' },
  },
  {
    id: 'vigna', name: 'Le vigne', mood: 'tramonto', start: { x: 144, y: 156 }, field: { x: 144, y: 90 },
    solids: [...VINES, VINE_CART],
    encounters: [{ x: 56, y: 88, foes: ['sirbone', 'ombra', 'ombra'], route: [{ x: 144, y: 88 }, { x: 144, y: 120 }, { x: 144, y: 88 }] }, { x: 228, y: 104, foes: ['sirbone', 'sirbone'], route: [{ x: 160, y: 88 }, { x: 144, y: 40 }, { x: 160, y: 88 }] }],
    free: { goal: 'sali per il sentiero in fondo', xp: 1.35, tip: 'Persone e pietre incise conoscono vecchie storie. Avvicinati per ascoltarle.' },
    finds: [{ x: 236, y: 50, tale: 'vino', items: ['mirto'], who: 'bisente' }, { x: 40, y: 150, tale: 'masedu', items: ['pane'] }],
    level: 3,
    chest: { x: 262, y: 26, gear: 'mastruca', items: ['pane', 'mirto'] },
    exit: { x: 144, y: 8, hint: 'La via è libera: sali per il sentiero' },
  },
  {
    id: 'nuraghe', name: 'Il nuraghe', mood: 'rossa', start: { x: 144, y: 160 }, field: { x: 144, y: 92 },
    solids: [...STONES, ...FIRES],
    encounters: [{ x: 60, y: 70, foes: ['pipistrello', 'ombra', 'pipistrello'], route: [{ x: 60, y: 120 }, { x: 112, y: 112 }] }, { x: 226, y: 116, foes: ['sirbone', 'ombra', 'sirbone'], route: [{ x: 226, y: 84 }, { x: 176, y: 104 }] }, { x: 144, y: 62, foes: ['erchitu'], last: true }],
    free: { goal: 'avvicinati alla torre', xp: 1.35 },
    finds: [{ x: 48, y: 146, tale: 'janas', items: ['pane', 'mirto'], who: 'filumena' }, { x: 264, y: 30, tale: 'erchitu', items: ['mirto'] }],
    level: 4,
    chest: { x: 204, y: 10, gear: 'votiva', items: ['pane', 'pane', 'mirto'] },
    exit: { x: DOMUS.x, y: DOMUS.y + 12, hint: 'Una luce chiama dalla porta nella roccia' },
  },
  {
    id: 'bosco', name: 'Il bosco che dimentica', mood: 'bosco', start: { x: 144, y: 160 }, field: { x: 144, y: 96 },
    solids: [...BOULDERS, STELE],
    encounters: [{ x: 58, y: 84, foes: ['ombra', 'sirbone', 'ombra'], route: [{ x: 58, y: 124 }, { x: 128, y: 112 }] }, { x: 232, y: 92, foes: ['pipistrello', 'sirbone', 'pipistrello'], route: [{ x: 160, y: 104 }, { x: 226, y: 128 }] }, { x: 144, y: 58, foes: ['mangiadora'], last: true }],
    free: { goal: 'ascolta le tre pietre e ripeti la ninna nanna', xp: 1.35 },
    finds: [{ x: 266, y: 72, tale: 'carru', items: ['pane'] }, { x: 24, y: 140, tale: 'ortobene', items: ['mirto', 'mirto'] }],
    puzzle: { stones: [{ x: 80, y: 74 }, { x: 112, y: 30 }, { x: 204, y: 74 }], order: [1, 0, 2] },
    level: 5,
    chest: { x: 246, y: 22, gear: 'corallo', items: ['pane', 'pane', 'mirto'] },
    exit: { x: 52, y: 34, hint: 'Eco del Passato: segui la luce tra gli alberi' },
    closes: 1,
  },
  {
    id: 'campo', name: 'Il campo dei minatori', mood: 'cava', start: { x: 144, y: 158 }, field: { x: 150, y: 96 },
    solids: [...HEAPS, WINCH, TUB],
    encounters: [{ x: 60, y: 110, foes: ['pipistrello', 'argia'], route: [{ x: 120, y: 110 }] }, { x: 144, y: 40, foes: ['argia', 'argia'], route: [{ x: 174, y: 44 }], guard: true }],
    free: { goal: 'raggiungi l\'ingresso della miniera', xp: 1 },
    finds: [{ x: 250, y: 128, tale: 'barbara', items: ['pane'] }],
    level: 5,
    chest: { x: 250, y: 24, gear: 'orbace', items: ['pane', 'mirto'] },
    exit: { x: 144, y: 8, hint: 'La miniera è aperta: scendi nelle gallerie' },
  },
  {
    id: 'galleria', name: 'Le gallerie abbandonate', mood: 'galleria', start: { x: 144, y: 160 }, field: { x: 144, y: 98 },
    solids: [...PILLARS, MINECART],
    encounters: [{ x: 56, y: 56, foes: ['pipistrello', 'argia', 'pipistrello'], route: [{ x: 56, y: 92 }, { x: 120, y: 92 }] }, { x: 234, y: 80, foes: ['argia', 'pipistrello', 'argia'], route: [{ x: 234, y: 112 }, { x: 160, y: 104 }] }],
    free: { goal: 'accendi le quattro lanterne', xp: 1, tip: 'Eco del Passato: guarda in che ordine l\'eco accende le lanterne, poi fai lo stesso.' },
    finds: [{ x: 34, y: 128, tale: 'prama', items: ['mirto'], who: 'efis' }],
    trial: { kind: 'lumi', spots: [{ x: 110, y: 52 }, { x: 188, y: 82 }, { x: 96, y: 118 }, { x: 176, y: 124 }], order: [2, 1, 0, 3] },
    level: 6,
    chest: { x: 30, y: 22, gear: 'argento', items: ['pane', 'pane', 'mirto'] },
    exit: { x: 144, y: 8, hint: 'Un battito lento viene dal basso: seguilo' },
    echo: { x: 252, y: 134 },
  },
  {
    id: 'sala', name: 'La sala di Gorru', mood: 'abisso', start: { x: 144, y: 160 }, field: { x: 144, y: 100 },
    solids: CRYSTALS,
    encounters: [{ x: 60, y: 92, foes: ['argia', 'pipistrello', 'argia'], route: [{ x: 200, y: 108 }], guard: true }, { x: 150, y: 62, foes: ['mere'], last: true }, { x: 144, y: 58, foes: ['suta'], last: true }],
    free: { goal: 'manda via le ombre e raggiungi Gorru', xp: 1 },
    finds: [{ x: 256, y: 92, tale: 'tumbas', items: ['pane', 'mirto'] }],
    level: 7,
    chest: { x: 22, y: 40, gear: 'basalto', items: ['pane', 'pane', 'mirto', 'mirto'] },
    exit: { x: 262, y: 22, hint: 'Raggiungi i minatori oltre la galleria' },
    rubble: { x: 262, y: 30, half: 15, needs: 'coraggio', hint: 'Cuore di Pietra: spezza la frana a destra' },
    giant: { x: 144, y: -8 },
    closes: 2,
  },
  {
    id: 'piazza', name: 'La piazza delle maschere', mood: 'festa', start: { x: 144, y: 160 }, field: { x: 144, y: 118 },
    solids: [PYRE, ...STALLS],
    encounters: [{ x: 60, y: 92, foes: ['issohadore', 'issohadore'], route: [{ x: 110, y: 122 }] }, { x: 104, y: 40, foes: ['mamuthone', 'mamuthone'], route: [{ x: 164, y: 40 }], guard: true }],
    free: { goal: 'raggiungi il vicolo in fondo', xp: 1 },
    finds: [{ x: 200, y: 112, tale: 'foghiles', items: ['pane'] }],
    level: 8,
    chest: { x: 262, y: 20, gear: 'campanaccio', items: ['pane', 'mirto'] },
    exit: { x: 100, y: 8, hint: 'Un vicolo si apre a sinistra: segui la musica' },
  },
  {
    id: 'vicoli', name: 'I vicoli', mood: 'vicoli', start: { x: 144, y: 160 }, field: { x: 144, y: 104 },
    solids: [DEEP_WELL, ...CORNERS],
    encounters: [{ x: 48, y: 56, foes: ['issohadore', 'mamuthone', 'issohadore'], route: [{ x: 48, y: 100 }, { x: 116, y: 112 }] }, { x: 250, y: 100, foes: ['mamuthone', 'issohadore', 'mamuthone'], route: [{ x: 250, y: 152 }] }],
    free: { goal: 'spingi i due massi sulle lastre incise', xp: 1, tip: 'Cuore di Pietra: cammina contro un masso per spingerlo. La pietra azzurra li rimette a posto.' },
    finds: [{ x: 30, y: 122, tale: 'tenore', items: ['mirto'], who: 'mascherata' }],
    trial: { kind: 'massi', spots: [{ x: 128, y: 96 }, { x: 160, y: 112 }], marks: [{ x: 112, y: 64 }, { x: 176, y: 48 }], reset: { x: 144, y: 136 } },
    level: 9,
    chest: { x: 30, y: 30, gear: 'velluto', items: ['pane', 'pane', 'mirto'] },
    exit: { x: DEEP_WELL.x, y: DEEP_WELL.y + 20, hint: 'Una scala scende nel pozzo: raggiungilo' },
    echo: { x: 258, y: 34 },
  },
  {
    id: 'santuario', name: 'Il santuario delle maschere', mood: 'santuario', start: { x: 144, y: 160 }, field: { x: 144, y: 98 },
    solids: [...COLUMNS, MIRROR],
    encounters: [{ x: 48, y: 88, foes: ['mamuthone', 'issohadore', 'mamuthone'], route: [{ x: 120, y: 98 }] }, { x: 150, y: 60, foes: ['guvernadore'], last: true }, { x: 144, y: 56, foes: ['riflesso', 'caratza', 'riflesso'], last: true }],
    free: { goal: 'avvicinati allo specchio', xp: 1 },
    finds: [{ x: 256, y: 92, tale: 'boes', items: ['pane', 'mirto'] }],
    level: 10,
    chest: { x: 28, y: 28, gear: 'settecode', items: ['pane', 'pane', 'mirto', 'mirto'] },
    exit: { x: 262, y: 20, hint: 'Risali verso la piazza' },
    rubble: { x: 262, y: 28, half: 15, needs: 'verita', hint: 'Occhi della Verità: il muro a destra non esiste' },
    closes: 3,
  },
  {
    id: 'filari', name: 'I filari dimenticati', mood: 'filari', start: { x: 144, y: 160 }, field: { x: 144, y: 94 },
    solids: [...ROWS, HUT],
    encounters: [{ x: 56, y: 92, foes: ['pana', 'annegau'], route: [{ x: 200, y: 94 }] }, { x: 144, y: 36, foes: ['annegau', 'pana'], route: [{ x: 120, y: 30 }, { x: 168, y: 30 }], guard: true }],
    free: { goal: 'sali per il sentiero tra le viti', xp: 1 },
    finds: [{ x: 250, y: 102, tale: 'panas', items: ['mirto'] }],
    level: 9,
    chest: { x: 30, y: 18, gear: 'corniola', items: ['pane', 'mirto'] },
    exit: { x: 144, y: 8, hint: 'Il sentiero sale tra i filari, verso la luce' },
  },
  {
    id: 'laghetto', name: 'Il laghetto tra le vigne', mood: 'laghetto', start: { x: 144, y: 162 }, field: { x: 144, y: 134 },
    solids: [...POND],
    encounters: [{ x: 40, y: 92, foes: ['pana', 'annegau', 'pana'], route: [{ x: 40, y: 132 }, { x: 100, y: 144 }] }, { x: 254, y: 92, foes: ['annegau', 'pana', 'annegau'], route: [{ x: 238, y: 24 }, { x: 150, y: 18 }] }],
    free: { goal: 'trova la fiamma vera, tre volte', xp: 1, tip: 'Occhi della Verità: le fiamme false tremano tutte insieme. Quella vera non trema mai: toccala.' },
    finds: [{ x: 100, y: 18, tale: 'cristina', items: ['pane'] }],
    trial: { kind: 'vero', spots: [{ x: 62, y: 52 }, { x: 76, y: 116 }, { x: 144, y: 130 }, { x: 212, y: 116 }, { x: 226, y: 56 }], rounds: 3 },
    level: 10,
    chest: { x: 28, y: 22, gear: 'lutto', items: ['pane', 'pane', 'mirto'] },
    exit: { x: 144, y: 103, hint: 'I gradini scendono nel laghetto: raggiungili' },
    echo: { x: 252, y: 34 },
  },
  {
    id: 'pozzo', name: 'Il pozzo sacro', mood: 'pozzo', start: { x: 144, y: 160 }, field: { x: 144, y: 98 },
    solids: [...STUMPS, SPRING],
    encounters: [{ x: 240, y: 92, foes: ['pana', 'annegau', 'pana'], route: [{ x: 170, y: 112 }] }, { x: 150, y: 62, foes: ['maimone'], last: true }, { x: 146, y: 58, foes: ['abba'], last: true }],
    free: { goal: 'avvicinati al pozzo', xp: 1 },
    finds: [{ x: 40, y: 92, tale: 'maimone', items: ['pane', 'mirto'] }],
    level: 11,
    chest: { x: 262, y: 28, gear: 'bronzo', items: ['pane', 'pane', 'mirto', 'mirto'] },
    exit: { x: 26, y: 20, hint: 'Risali verso le vigne' },
    rubble: { x: 26, y: 28, half: 15, needs: 'compassione', hint: 'Luce Gentile: lascia andare le anime a sinistra' },
    closes: 4,
  },
  {
    id: 'porto', name: 'Il porto senza vento', mood: 'calma', start: { x: 144, y: 160 }, field: { x: 144, y: 106 },
    solids: [...NETS, ...DRY_BOATS, ...CRATES],
    encounters: [{ x: 70, y: 96, foes: ['pupia', 'pupia'], route: [{ x: 200, y: 110 }] }, { x: 224, y: 36, foes: ['cavuru', 'pupia'], route: [{ x: 258, y: 38 }], guard: true }],
    free: { goal: 'raggiungi la torre', xp: 1 },
    finds: [{ x: 96, y: 142, tale: 'fassonis', items: ['pane'] }],
    level: 11,
    chest: { x: 28, y: 20, gear: 'lucia', items: ['pane', 'mirto'] },
    exit: { x: 262, y: 14, hint: 'I fili passano oltre la torre: seguili' },
  },
  {
    id: 'spiaggia', name: 'La spiaggia delle vele', mood: 'vele', start: { x: 144, y: 160 }, field: { x: 144, y: 100 },
    solids: [...HULLS],
    encounters: [{ x: 76, y: 96, foes: ['pupia', 'cavuru', 'pupia'], route: [{ x: 120, y: 64 }] }, { x: 226, y: 90, foes: ['cavuru', 'pupia', 'cavuru'], route: [{ x: 176, y: 66 }] }],
    free: { goal: 'porta le tre voci perdute al fuoco', xp: 1, tip: 'Luce Gentile: le voci seguono chi le tocca. Se un nemico ti insegue, si spaventano e scappano.' },
    finds: [{ x: 206, y: 140, tale: 'bisso', items: ['mirto'], who: 'mariedda' }],
    trial: { kind: 'guida', spots: [{ x: 32, y: 88 }, { x: 262, y: 86 }, { x: 100, y: 20 }], to: { x: 144, y: 116 } },
    level: 12,
    chest: { x: 26, y: 24, gear: 'bisso', items: ['pane', 'pane', 'mirto'] },
    exit: { x: 144, y: 8, hint: 'Tutti i fili entrano nella grotta: seguili' },
    echo: { x: 262, y: 28 },
  },
  {
    id: 'grotta', name: 'La grotta del telaio', mood: 'telaio', start: { x: 144, y: 160 }, field: { x: 144, y: 98 },
    solids: [...SPOOLS, ...LOOM],
    encounters: [{ x: 48, y: 92, foes: ['pupia', 'cavuru', 'pupia'], route: [{ x: 120, y: 104 }] }, { x: 150, y: 62, foes: ['filonzana'], last: true }, { x: 146, y: 58, foes: ['telargiu'], last: true }],
    free: { goal: 'avvicinati al telaio', xp: 1 },
    finds: [{ x: 250, y: 92, tale: 'filonzana', items: ['pane', 'mirto'] }],
    level: 13,
    chest: { x: 26, y: 28, gear: 'arpione', items: ['pane', 'pane', 'mirto', 'mirto'] },
    exit: { x: 262, y: 20, hint: 'Torna al porto: il vento soffia di nuovo' },
    rubble: { x: 262, y: 28, half: 15, needs: 'liberta', hint: 'Filo del Destino: trova il passaggio tra i fili a destra' },
    closes: 5,
  },
  {
    id: 'altopiano', name: 'L\'altopiano delle pietre', mood: 'altopiano', start: { x: 144, y: 160 }, field: { x: 144, y: 100 },
    solids: MENHIRS,
    encounters: [{ x: 76, y: 100, foes: ['ammutadori', 'ammutadori'], route: [{ x: 208, y: 100 }] }, { x: 144, y: 44, foes: ['idolo', 'idolo'], route: [{ x: 116, y: 62 }, { x: 172, y: 62 }], guard: true }],
    free: { goal: 'passa tra le due pietre più alte', xp: 1 },
    finds: [{ x: 212, y: 134, tale: 'goni', items: ['pane'] }],
    level: 13,
    chest: { x: 28, y: 22, gear: 'lasu', items: ['pane', 'mirto'] },
    exit: { x: 144, y: 8, hint: 'Il sentiero passa tra le due pietre più alte' },
  },
  {
    id: 'necropoli', name: 'Le case delle Janas', mood: 'sera', start: { x: 144, y: 160 }, field: { x: 144, y: 100 },
    solids: FALLEN,
    encounters: [{ x: 44, y: 96, foes: ['ammutadori', 'idolo', 'ammutadori'], route: [{ x: 100, y: 84 }] }, { x: 200, y: 68, foes: ['idolo', 'ammutadori', 'idolo'], route: [{ x: 254, y: 72 }] }],
    free: { goal: 'unisci tutti i pali con un filo solo', xp: 1, tip: 'Filo del Destino: parti dal palo d\'oro, toccali tutti e finisci su quello d\'argento. Il filo non deve incrociarsi.' },
    finds: [{ x: 248, y: 106, tale: 'domus', items: ['mirto'], who: 'larentu' }],
    trial: { kind: 'filo', spots: [{ x: 144, y: 132 }, { x: 160, y: 56 }, { x: 128, y: 96 }, { x: 64, y: 84 }, { x: 100, y: 56 }, { x: 220, y: 80 }, { x: 180, y: 112 }] },
    level: 14,
    chest: { x: 262, y: 24, gear: 'broccato', items: ['pane', 'pane', 'mirto'] },
    exit: { x: 144, y: 8, hint: 'La porta più grande è accesa: entra' },
    echo: { x: 30, y: 30 },
  },
  {
    id: 'ipogeo', name: 'Il santuario dimenticato', mood: 'roccia', start: { x: 144, y: 160 }, field: { x: 144, y: 98 },
    solids: PILLARS_RED,
    encounters: [{ x: 56, y: 92, foes: ['ammutadori', 'idolo', 'ammutadori'], route: [{ x: 216, y: 100 }], guard: true }, { x: 150, y: 64, foes: ['macedda'], last: true }, { x: 144, y: 60, foes: ['numene'], last: true }],
    free: { goal: 'manda via le ombre e cerca la voce', xp: 1 },
    finds: [{ x: 256, y: 92, tale: 'macedda', items: ['pane', 'mirto'] }],
    level: 15,
    chest: { x: 26, y: 28, gear: 'filidoro', items: ['pane', 'pane', 'mirto', 'mirto'] },
    exit: { x: 144, y: 10, hint: 'La porta scolpita è aperta: attraversala' },
    rubble: { x: 144, y: 16, half: 15, needs: 'sacrificio', hint: 'Canto del Sacrificio: tocca la porta scolpita in fondo' },
    closes: 6,
  },
  {
    id: 'sentiero', name: 'Il sentiero della montagna', mood: 'vetta', start: { x: 144, y: 160 }, field: { x: 144, y: 100 },
    solids: RUINS,
    encounters: [{ x: 60, y: 96, foes: ['stria', 'stria'], route: [{ x: 200, y: 112 }] }, { x: 144, y: 40, foes: ['reula', 'reula'], route: [{ x: 180, y: 46 }], guard: true }],
    free: { goal: 'raggiungi il ponte', xp: 1 },
    finds: [{ x: 246, y: 98, tale: 'reula', items: ['pane'] }],
    level: 15,
    chest: { x: 28, y: 22, gear: 'stella', items: ['pane', 'mirto'] },
    exit: { x: 144, y: 8, hint: 'Il ponte è libero: attraversalo' },
  },
  {
    id: 'caverne', name: 'Le caverne di cristallo', mood: 'cristalli', start: { x: 144, y: 160 }, field: { x: 144, y: 100 },
    solids: GEODES,
    encounters: [{ x: 110, y: 112, foes: ['stria', 'reula', 'stria'], route: [{ x: 180, y: 112 }] }, { x: 244, y: 72, foes: ['reula', 'stria', 'reula'], route: [{ x: 244, y: 108 }, { x: 170, y: 96 }] }],
    free: { goal: 'accendi insieme i cinque cristalli', xp: 1, tip: 'Dono di Vita: ogni cristallo si accende con un po\' della tua vita, e si spegne presto. Fai in fretta.' },
    finds: [{ x: 28, y: 106, tale: 'stria', items: ['mirto'] }],
    trial: { kind: 'dono', spots: [{ x: 60, y: 84 }, { x: 144, y: 56 }, { x: 228, y: 96 }, { x: 204, y: 144 }, { x: 84, y: 144 }], time: 6 },
    level: 16,
    chest: { x: 262, y: 24, gear: 'lionzu', items: ['pane', 'pane', 'mirto'] },
    exit: { x: 144, y: 8, hint: 'La porta del tempio scende nel cuore della montagna' },
    echo: { x: 30, y: 30 },
  },
  {
    id: 'cuore', name: 'Il cuore della montagna', mood: 'cuore', start: { x: 144, y: 160 }, field: { x: 144, y: 98 },
    solids: STELAE,
    encounters: [{ x: 60, y: 104, foes: ['stria', 'reula', 'stria'], route: [{ x: 120, y: 112 }] }, { x: 150, y: 62, foes: ['re'], last: true }, { x: 144, y: 58, foes: ['ismentigadu'], last: true }],
    free: { goal: 'avvicinati alla porta murata', xp: 1 },
    finds: [{ x: 228, y: 112, tale: 'fogu', items: ['pane', 'mirto'] }],
    level: 17,
    chest: { x: 72, y: 26, gear: 'nerbo', items: ['pane', 'pane', 'mirto', 'mirto'] },
    exit: { x: 144, y: 14, hint: 'La porta d\'oro è aperta: torna a casa' },
    closes: 7,
  },
];
