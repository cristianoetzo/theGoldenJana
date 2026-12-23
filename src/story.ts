import type { SoundName } from './sfx';
import { CART, LOOM, PLACES, TWIN, type Element, type FoeKind, type Mood, type Place, type Point } from './tuning';

/** Chi compare nelle scene oltre ad Atzara: persone della storia e i due nemici più forti. */
export type Extra = 'grazia' | 'bore' | 'filonzana' | Extract<FoeKind, 'boss' | 'erchitu'>;
export type Actor = Extra | 'atzara';

/** Inquadratura: il punto guardato, quanto in alto, da che distanza e con che inclinazione. */
export interface Shot { at: Point; high: number; far: number; pitch: number }

/** Un passo di una scena. I testi aspettano il giocatore, il resto scorre da solo. */
export type Step =
  | { narr: string }
  | { say: Actor; text: string }
  | { title: string; sub: string }
  /** Muove la telecamera senza fermare la scena. */
  | { shot: Shot; ms?: number }
  | { wait: number }
  | { set: Place['id']; mood?: Mood }
  | { mood: Mood; ms: number }
  | { fade: 'nero' | 'scena'; ms?: number }
  | { enter: Actor; at: Point; look?: Point; dark?: boolean }
  /** Con along la scena non aspetta l'arrivo. */
  | { walk: Actor; to: Point; ms: number; along?: boolean }
  | { look: Actor; at: Point }
  | { leave: Actor }
  | { fx: Element | 'boost' | 'break' | 'erbe' | 'fuoco'; at: Point }
  | { swarm: Point; to: Point; ms: number }
  | { prop: string; on: boolean }
  | { lid: number }
  | { sound: SoundName }
  | { shake: number }
  | { music: 'notte' | 'casa' | null };

export type Scene = Step[];
type Moment = 'arrive' | 'rise' | 'clear';

export const VOICES: Record<Actor, string> = { atzara: 'Atzara', grazia: 'Tzia Grazia', bore: 'Bore', filonzana: 'Sa Filonzana', boss: 'Capo dei diavoletti', erchitu: 'Su Erchitu' };

const shot = (x: number, y: number, high: number, far: number, pitch: number, ms?: number): Step => ({ shot: { at: { x, y }, high, far, pitch }, ms });
const [corte, vigna, nuraghe] = PLACES;
const home = { x: LOOM.x + 23, y: LOOM.y + 9 }, twin = { x: TWIN.x - 21, y: TWIN.y + 8 }, ring = nuraghe.encounters.at(-1)!;
const lair = vigna.encounters.at(-1)!;

const PROLOGUE: Scene = [
  { fade: 'nero', ms: 0 },
  { set: 'nuraghe' }, { music: 'notte' },
  { prop: 'nero', on: false }, { prop: 'oro', on: true },
  { enter: 'atzara', at: home, look: LOOM },
  { narr: 'Dicono che le janas tessano oro e argento, e soltanto di notte: il sole potrebbe ucciderle.' },
  shot(LOOM.x + 14, LOOM.y, 26, 300, 0.3, 0), shot(LOOM.x + 6, LOOM.y + 6, 15, 165, 0.24, 9000),
  { fade: 'scena', ms: 1400 }, { wait: 900 },
  { narr: 'Atzara tesseva nella sua domus de janas, scavata nella roccia accanto al nuraghe.' },
  { enter: 'bore', at: { x: 128, y: 66 }, look: twin },
  shot(162, 40, 18, 250, 0.32, 0), shot(170, 22, 17, 185, 0.28, 9000),
  { walk: 'bore', to: twin, ms: 2200 }, { look: 'bore', at: TWIN },
  { narr: 'Quella notte un uomo entrò fra le pietre. Cercava un tesoro e trovò due cassapanche uguali.' },
  { say: 'bore', text: 'Mia madre lo dice sempre: in una c\'è l\'oro, nell\'altra le mosche macedde.' },
  { say: 'bore', text: 'E chi ha debiti non può aspettare che faccia giorno. Una vale l\'altra.' },
  { sound: 'warn' }, { lid: 1 }, { wait: 700 },
  { sound: 'swarm' }, { shake: 5 }, { swarm: TWIN, to: { x: 60, y: 60 }, ms: 3200 }, { fx: 'fuoco', at: TWIN },
  { walk: 'bore', to: { x: 134, y: 34 }, ms: 500 }, { look: 'bore', at: TWIN },
  { say: 'bore', text: 'No. No! Tornate dentro!' },
  { narr: 'Uscirono le mosche. E dietro le mosche, i diavoletti.' },
  shot(LOOM.x + 10, LOOM.y + 4, 17, 190, 0.26, 0),
  { look: 'atzara', at: { x: 150, y: 50 } },
  { sound: 'swarm' }, { swarm: { x: 130, y: 40 }, to: LOOM, ms: 1500 }, { wait: 1300 },
  { fx: 'break', at: LOOM }, { prop: 'oro', on: false }, { prop: 'nero', on: true }, { shake: 6 }, { sound: 'break' },
  { swarm: LOOM, to: { x: 150, y: 170 }, ms: 2000 },
  { say: 'atzara', text: 'Il mio filo!' },
  { narr: 'Strapparono l\'oro dal telaio e lo dispersero nel buio, in tre matasse.' },
  { fade: 'nero', ms: 900 }, { leave: 'bore' },
  { narr: 'Atzara aspettò un giorno intero, chiusa nella pietra. Quando il sole toccò i monti, uscì.' },
  { set: 'corte' }, { music: 'casa' },
  { enter: 'atzara', at: { x: 144, y: 186 } },
  shot(144, 20, 74, 430, 0.2, 0), shot(144, 88, 26, 372, 0.44, 7000),
  { fade: 'scena', ms: 1200 },
  { title: 'The Golden Jana', sub: 'Capitolo primo · Le tre matasse' },
  { walk: 'atzara', to: corte.start, ms: 900 },
  shot(corte.start.x, corte.start.y, 16, 230, 0.34, 2500),
  { say: 'atzara', text: 'Il sole è basso, non morde più. Ho tempo fino all\'alba.' },
  { say: 'atzara', text: 'La prima matassa è qui. Sento l\'oro che tira.' },
];

const COURT_CLEAR: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 178, y: 78 }, look: { x: 178, y: 120 } }, { enter: 'grazia', at: { x: 258, y: 8 }, look: { x: 200, y: 70 } },
  shot(178, 74, 17, 215, 0.32, 0), { music: 'casa' },
  { fade: 'scena', ms: 500 },
  { fx: 'luce', at: { x: 178, y: 78 } }, { sound: 'light' }, { wait: 700 },
  { say: 'atzara', text: 'La prima. È ancora calda di telaio.' },
  shot(196, 66, 18, 225, 0.32, 3500),
  { walk: 'grazia', to: { x: 212, y: 74 }, ms: 3000 }, { look: 'grazia', at: { x: 178, y: 78 } }, { look: 'atzara', at: { x: 212, y: 78 } },
  { say: 'grazia', text: 'Vestita di rosso, e con l\'oro fra le dita. Tu sei una jana.' },
  { say: 'atzara', text: 'Di solito voi non ci vedete.' },
  { say: 'grazia', text: 'I vecchi stanno sulla soglia, figlia mia. Proprio come voi.' },
  { say: 'grazia', text: 'Mio figlio Bore è uscito ieri notte verso il nuraghe. Al suo posto è venuto un bue bianco.' },
  { say: 'grazia', text: 'Aveva due candele accese sulle corna. Ha muggito tre volte davanti alla mia porta.' },
  { say: 'atzara', text: 'Su Erchitu. L\'uomo che porta una colpa troppo grande.' },
  { say: 'grazia', text: 'Chi sente i tre muggiti muore entro l\'anno, dicono. Di me non mi importa. Riportami lui.' },
  { sound: 'pick' }, { fx: 'boost', at: { x: 178, y: 78 } },
  { say: 'grazia', text: 'Tieni, è vino della nostra vigna. Stanotte gira Sa Filonzana, e a lei non si va a mani vuote.' },
  shot(178, 10, 20, 250, 0.32, 1800), { sound: 'win' }, { wait: 1900 },
  { leave: 'grazia' },
];

const VINE_ARRIVE: Scene = [
  { enter: 'atzara', at: { x: 144, y: 186 } }, { enter: 'filonzana', at: { x: 160, y: 40 }, look: { x: 150, y: 160 } },
  shot(170, 0, 60, 420, 0.2, 0), shot(144, 40, 20, 260, 0.34, 6500), { music: 'notte' },
  { wait: 2600 },
  { narr: 'Sul sentiero della vigna qualcuno filava lana, e non era una donna del borgo.' },
  { walk: 'atzara', to: { x: 120, y: 74 }, ms: 1900 }, { look: 'atzara', at: { x: 160, y: 56 } }, { look: 'filonzana', at: { x: 120, y: 62 } },
  shot(140, 54, 17, 205, 0.32, 2500),
  { say: 'filonzana', text: 'Gira il fuso, gira la notte. Buonasera, piccola tessitrice.' },
  { say: 'atzara', text: 'Sa Filonzana. Sei tu che fili la sorte della gente.' },
  { say: 'filonzana', text: 'Io filo quello che mi danno. Stanotte mi hanno dato paura, e paura filo.' },
  { say: 'filonzana', text: 'La tua seconda matassa ce l\'ha chi ha sempre freddo. Ti aspetto al nuraghe. Il tuo telaio è comodo.' },
  { sound: 'wind' }, { fx: 'vento', at: { x: 160, y: 40 } }, { wait: 350 }, { leave: 'filonzana' }, { wait: 700 },
  { walk: 'atzara', to: vigna.start, ms: 1100 }, { look: 'atzara', at: { x: 144, y: 0 } },
];

const VINE_RISE: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 114, y: 78 }, look: { x: 150, y: 40 } },
  shot(132, 42, 18, 220, 0.32, 0), { music: 'notte' },
  { fade: 'scena', ms: 500 },
  { sound: 'warn' }, { fx: 'fuoco', at: { x: 144, y: 6 } }, { shake: 4 }, { enter: 'boss', at: { x: 144, y: 6 }, look: { x: 144, y: 90 } },
  { walk: 'boss', to: lair, ms: 1100 }, { look: 'boss', at: { x: 124, y: 62 } },
  { say: 'boss', text: 'Una jana! E io che temevo un altro porcellino.' },
  { say: 'atzara', text: 'Un porcellino?' },
  { say: 'boss', text: 'Venne Sant\'Antonio a bussare all\'inferno, con il porcello e un bastone di ferula. Il porcello fece un gran baccano.' },
  { say: 'boss', text: 'Noi a rincorrerlo, e il bastone intanto prendeva fuoco. Da allora voi ballate attorno ai falò, e noi battiamo i denti.' },
  { say: 'boss', text: 'Quest\'oro scalda, tessitrice. Se lo rivuoi, vieni a prenderlo.' },
];

const VINE_CLEAR: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 122, y: 62 }, look: { x: 170, y: 62 } }, { enter: 'boss', at: { x: 164, y: 56 }, look: { x: 122, y: 62 } },
  shot(144, 56, 16, 200, 0.32, 0), { music: 'casa' },
  { fade: 'scena', ms: 500 },
  { say: 'boss', text: 'Basta, basta. Riprenditi l\'oro. Torno giù, al freddo.' },
  { sound: 'light' }, { fx: 'luce', at: { x: 122, y: 62 } }, { wait: 600 },
  { say: 'atzara', text: 'Il fuoco non si ruba e non si tiene. Si divide. Portati via la brace del falò.' },
  { say: 'boss', text: 'Ce la dai? Non l\'aveva mai fatto nessuno, neanche il santo.' },
  { say: 'boss', text: 'Allora ti dico una cosa. L\'uomo della cassapanca adesso va su quattro zampe, e piange come un cristiano.' },
  { sound: 'dash' }, { fx: 'fuoco', at: { x: 164, y: 56 } }, { leave: 'boss' }, { wait: 500 },
  { say: 'atzara', text: 'Bore.' },
  shot(150, 4, 30, 300, 0.28, 2200), { sound: 'win' }, { wait: 2000 },
];

const TOWER_ARRIVE: Scene = [
  { prop: 'oro', on: false }, { prop: 'nero', on: true }, { lid: 1 },
  { enter: 'atzara', at: { x: 144, y: 186 } }, { enter: 'filonzana', at: home, look: LOOM },
  shot(176, -10, 84, 440, 0.12, 0), shot(144, 20, 34, 340, 0.26, 7000), { music: 'notte' },
  { wait: 3200 },
  { narr: 'La luna piena era alta. Nella domus de janas ardeva una luce, ma al telaio stava un\'altra.' },
  { walk: 'atzara', to: nuraghe.start, ms: 900 },
  shot(LOOM.x + 12, LOOM.y + 10, 17, 200, 0.28, 0), shot(LOOM.x + 6, LOOM.y + 8, 15, 170, 0.26, 7000),
  { say: 'filonzana', text: 'Sei arrivata. Io qui filo nero, e il filo è quasi finito.' },
  { look: 'filonzana', at: { x: 144, y: 150 } },
  { say: 'filonzana', text: 'Quando lo taglio viene giorno, e il giorno alle janas non perdona.' },
  shot(nuraghe.start.x, nuraghe.start.y - 6, 16, 230, 0.34, 0),
  { say: 'atzara', text: 'Manca l\'ultima matassa. E manca Bore.' },
];

const TOWER_RISE: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 104, y: 112 }, look: { x: 144, y: 72 } }, { music: null },
  shot(144, 0, 26, 300, 0.24, 0), shot(144, 12, 20, 230, 0.26, 9000),
  { fade: 'scena', ms: 500 },
  { sound: 'bellow' }, { shake: 3 }, { wait: 1500 }, { sound: 'bellow' }, { shake: 4 }, { wait: 1500 },
  { enter: 'erchitu', at: { x: 144, y: 2 }, look: { x: 144, y: 100 } },
  { sound: 'bellow' }, { shake: 6 }, { wait: 1300 },
  { narr: 'Tre muggiti. Poi due fiammelle uscirono dal buio della torre.' },
  shot(136, 58, 20, 235, 0.3, 3000),
  { walk: 'erchitu', to: ring, ms: 2800 }, { look: 'erchitu', at: { x: 118, y: 100 } },
  shot(130, 76, 19, 210, 0.3, 1800),
  { say: 'atzara', text: 'Due candele sulle corna. E occhi da uomo.' },
  { say: 'atzara', text: 'Chi le spegne con un soffio solo spezza la condanna. Maestrale, stanotte ho bisogno di te.' },
];

const FINALE: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 122, y: 84 }, look: { x: 170, y: 84 } }, { enter: 'erchitu', at: { x: 166, y: 76 }, look: { x: 118, y: 84 }, dark: true },
  { enter: 'filonzana', at: home, look: LOOM },
  shot(144, 78, 18, 205, 0.3, 0), { music: null },
  { fade: 'scena', ms: 700 }, { wait: 500 },
  { narr: 'Le candele erano spente. Il bue restò fermo, come se aspettasse un nome.' },
  { say: 'atzara', text: 'Bore.' }, { sound: 'bellow' }, { wait: 900 },
  { say: 'atzara', text: 'Bore!' }, { fx: 'boost', at: { x: 166, y: 76 } }, { sound: 'boost' }, { wait: 700 },
  { say: 'atzara', text: 'Bore. Tua madre ti aspetta sulla porta.' },
  { fx: 'luce', at: { x: 166, y: 76 } }, { sound: 'light' }, { shake: 3 }, { wait: 450 },
  { leave: 'erchitu' }, { enter: 'bore', at: { x: 166, y: 76 }, look: { x: 118, y: 84 } }, { fx: 'break', at: { x: 166, y: 76 } }, { wait: 800 },
  { music: 'casa' },
  { say: 'bore', text: 'Ho aperto io la cassapanca. L\'ho aperta io, e non l\'ho detto a nessuno.' },
  { say: 'atzara', text: 'Adesso l\'hai detto. Era quella la candela più difficile da spegnere.' },
  { fx: 'luce', at: { x: 122, y: 84 } }, { sound: 'win' }, { wait: 500 },
  { narr: 'La terza matassa cadde dalle corna del bue nelle mani di Atzara.' },
  shot(128, 78, 18, 225, 0.3, 2600),
  { walk: 'filonzana', to: { x: 88, y: 82 }, ms: 2600 }, { look: 'filonzana', at: { x: 122, y: 84 } }, { look: 'atzara', at: { x: 80, y: 84 } },
  { say: 'filonzana', text: 'Bella mano. Ma il filo della notte è nel mio fuso, e le forbici le tengo io.' },
  { say: 'atzara', text: 'Non sono venuta a mani vuote. È il vino di Tzia Grazia.' },
  { sound: 'heal' }, { wait: 900 },
  { say: 'filonzana', text: 'Nero. Buono. Onesto.' },
  { say: 'filonzana', text: 'A chi porta un vino così non posso filare una sorte cattiva. Riprenditi il telaio, jana. Quest\'anno a Grazia non muore nessuno.' },
  { sound: 'wind' }, { fx: 'vento', at: { x: 88, y: 82 } }, { wait: 350 }, { leave: 'filonzana' },
  { mood: 'alba', ms: 9000 }, { wait: 600 },
  { look: 'atzara', at: { x: 170, y: 84 } },
  { say: 'bore', text: 'Viene giorno! Il sole, per te...' },
  { say: 'atzara', text: 'Corri a casa, Bore. Il sole è tuo.' },
  { walk: 'bore', to: { x: 176, y: 190 }, ms: 3000, along: true },
  shot(LOOM.x + 14, LOOM.y + 12, 18, 215, 0.27, 3200),
  { walk: 'atzara', to: home, ms: 2300 }, { look: 'atzara', at: LOOM },
  { fx: 'luce', at: LOOM }, { sound: 'light' }, { prop: 'oro', on: true }, { prop: 'nero', on: false }, { wait: 1100 },
  { walk: 'atzara', to: { x: LOOM.x + 1, y: 8 }, ms: 900 }, { leave: 'atzara' },
  { narr: 'Il primo raggio toccò le pietre. Sulla soglia della domus non c\'era più nessuno.' },
  { fade: 'nero', ms: 1000 }, { leave: 'bore' },
  { set: 'corte', mood: 'alba' },
  { enter: 'grazia', at: { x: 214, y: 60 }, look: { x: 150, y: 90 } }, { enter: 'bore', at: { x: 176, y: 4 }, look: { x: 200, y: 60 } },
  shot(196, 50, 18, 235, 0.32, 0), shot(192, 60, 17, 200, 0.3, 8000),
  { fade: 'scena', ms: 1200 },
  { walk: 'bore', to: { x: 190, y: 62 }, ms: 1900 }, { look: 'bore', at: { x: 214, y: 60 } }, { look: 'grazia', at: { x: 190, y: 62 } },
  { say: 'grazia', text: 'Sei bianco come un lenzuolo. Entra, c\'è il pane caldo.' },
  { narr: 'Quella mattina, sulla porta, Tzia Grazia trovò un filo d\'oro. Non lo vendette mai.' },
  shot(CART.x + 124, 10, 70, 430, 0.2, 6500),
  { title: 'Le tre matasse', sub: 'Fine del capitolo primo' },
  { fade: 'nero', ms: 1400 }, { leave: 'bore' }, { leave: 'grazia' }, { music: null },
];

export const STORY: Record<Place['id'], Partial<Record<Moment, Scene>>> = {
  corte: { arrive: PROLOGUE, clear: COURT_CLEAR },
  vigna: { arrive: VINE_ARRIVE, rise: VINE_RISE, clear: VINE_CLEAR },
  nuraghe: { arrive: TOWER_ARRIVE, rise: TOWER_RISE, clear: FINALE },
};
