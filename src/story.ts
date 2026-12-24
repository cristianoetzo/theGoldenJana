import type { Tune } from './score';
import type { SoundName } from './sfx';
import { type Find, DOMUS, FOUNTAIN, PLACES, STELE, type Element, type FoeKind, type FriendId, type MemoryId, type Mood, type Place, type Point, type SongId } from './tuning';

/** Chi compare nelle scene oltre ad Atzara: persone della storia e i nemici che parlano. */
export type Extra = 'elene' | 'padre' | 'gavinu' | 'jana' | 'madre' | 'efis' | 'luxia' | 'gorru' | 'bastianu' | 'mascherato' | 'mascherata' | 'liberato' | 'grazia' | 'rosa' | 'antoni' | 'mariedda' | 'barore' | 'lumina' | 'larentu' | 'bisente' | 'filumena' | 'pizzinnu' | 'cantadore' | Extract<FoeKind, 'erchitu' | 'mangiadora' | 'mere' | 'suta' | 'mamuthone' | 'issohadore' | 'guvernadore' | 'caratza' | 'maimone' | 'abba' | 'pana' | 'pupia' | 'filonzana' | 'telargiu' | 'macedda' | 'numene' | 're' | 'ismentigadu'>;
export type Actor = Extra | 'atzara';
/** Una voce senza volto. */
export const FACELESS = 'voce';
export type Voice = Actor | typeof FACELESS;

/** Inquadratura: il punto guardato, quanto in alto, da che distanza e con che inclinazione. */
export interface Shot { at: Point; high: number; far: number; pitch: number }
export interface Option { label: string; note: string; then: Scene }

/** Un passo di una scena. I testi aspettano il giocatore, il resto scorre da solo. */
export type Step =
  | { narr: string }
  /** as è il nome mostrato, quando chi parla non è ancora conosciuto. */
  | { say: Voice; text: string; as?: string }
  | { choose: string; options: Option[] }
  /** Atzara sceglie un ricordo e lo dona per sempre; each è ciò che succede dopo, none se le resta un solo ricordo. */
  | { give: string; each: Record<MemoryId, Scene>; none: Scene }
  | { title: string; sub: string }
  /** Muove la telecamera senza fermare la scena. */
  | { shot: Shot; ms?: number }
  | { wait: number }
  | { set: Place['id']; mood?: Mood }
  | { mood: Mood; ms: number }
  | { fade: 'nero' | 'scena'; ms?: number }
  | { enter: Actor; at: Point; look?: Point; as?: { dark?: boolean; lying?: boolean; ghost?: boolean } }
  /** Con along la scena non aspetta l'arrivo. */
  | { walk: Actor; to: Point; ms: number; along?: boolean }
  | { look: Actor; at: Point }
  | { leave: Actor }
  | { fx: Element | 'boost' | 'break' | 'erbe' | 'ombra'; at: Point }
  | { swarm: Point; to: Point; ms: number; gold?: boolean }
  /** Una luce in scena: il fuoco, oppure un chiarore d'oro. */
  | { glow: Point | null; fire?: boolean }
  | { prop: string; on: boolean }
  /** Mostra o nasconde i gruppi di nemici. */
  | { foes: boolean }
  /** Cambia secondo un ricordo che Atzara conserva o no. */
  | { when: MemoryId; then: Scene; otherwise?: Scene }
  | { remember: MemoryId }
  | { forget: MemoryId }
  | { learn: SongId }
  /** Qualcuno si unisce al viaggio. */
  | { join: FriendId }
  | { sound: SoundName }
  | { shake: number }
  | { music: Tune | null };

export type Scene = Step[];
export type Moment = 'arrive' | 'echo' | 'rise' | 'rise2' | 'clear' | 'end';

export const VOICES: Record<Voice, string> = {
  atzara: 'Atzara', elene: 'Nonna Elene', padre: 'Il padre', gavinu: 'Tziu Gavinu', jana: 'La Jana dei ricordi', madre: 'Una voce di donna', erchitu: 'Su Erchitu', mangiadora: 'Sa Mangiadora de Memorias', voce: 'Una voce di bambina',
  efis: 'Efis', luxia: 'Luxia', gorru: 'Gorru', mere: 'Su Mere', suta: 'Sa Cosa de Suta',
  rosa: 'Tzia Rosa', antoni: 'Antoni', maimone: 'Su Maimone', abba: 'S\'Abba Muda', pana: 'Una lavandaia',
  mariedda: 'Mariedda', barore: 'Tziu Barore', pupia: 'Una pupia', filonzana: 'Sa Filonzana', telargiu: 'Su Telargiu',
  lumina: 'Lùmina', larentu: 'Tziu Larentu', bisente: 'Tziu Bisente', filumena: 'Tzia Filumena', macedda: 'Sa Musca Macedda', numene: 'Sa Chena Nùmene',
  pizzinnu: 'Il bambino', cantadore: 'Bastianu', re: 'Su Re de s\'Ombra', ismentigadu: 'Su Re Ismentigadu',
  bastianu: 'Bastianu', grazia: 'Grazia', mascherato: 'Un uomo mascherato', mascherata: 'Una donna mascherata', liberato: 'Un uomo senza maschera', mamuthone: 'Un Mamuthone', issohadore: 'Un Issohadore', guvernadore: 'Su Guvernadore', caratza: 'Sa Caratza',
};

const shot = (x: number, y: number, high: number, far: number, pitch: number, ms?: number): Step => ({ shot: { at: { x, y }, high, far, pitch }, ms });
const [villaggio, vigna, nuraghe, bosco, campo, galleria, sala, piazza, vicoli, santuario, filari, laghetto, pozzo, porto, spiaggia, grotta, altopiano, necropoli, ipogeo] = PLACES;
const hearth = { x: 206, y: 118 }, ring = nuraghe.encounters.at(-1)!, den = bosco.encounters.at(-1)!;
const STRANGER = 'Un viandante';

// ---- Prologo: la notte in cui tacquero le stelle ----

const PROLOGUE: Scene = [
  { fade: 'nero', ms: 0 },
  { foes: false }, { set: 'villaggio', mood: 'notte' }, { music: 'casa' }, { prop: 'nera', on: false }, { prop: 'getti', on: true },
  { enter: 'atzara', at: { x: 176, y: 112 }, look: { x: 260, y: 112 } }, { enter: 'elene', at: { x: 236, y: 108 }, look: hearth }, { enter: 'padre', at: { x: 214, y: 88 }, look: { x: 206, y: 150 } }, { glow: hearth, fire: true },
  { narr: 'Nel cuore della Sardegna, dove il vento attraversa le pietre come una voce antica, Arcu de Luna dormiva ai piedi delle montagne. Quella sarebbe stata l\'ultima notte di pace.' },
  shot(150, 60, 50, 420, 0.3, 0), shot(206, 100, 18, 220, 0.32, 9000),
  { fade: 'scena', ms: 1600 }, { wait: 1200 },
  { narr: 'Ogni sera, mentre il fuoco disegnava ombre sui muri, nonna Elene dava voce a storie più antiche del villaggio.' },
  { say: 'elene', text: 'Un tempo le montagne avevano una voce. Le Janas la conoscevano. Vivevano nella pietra e custodivano tesori che gli uomini non sapevano nemmeno di aver perduto.' },
  { say: 'atzara', text: 'Nonna, ho diciassette anni. Le Janas non possono aiutarmi a radunare le pecore domattina.' },
  { say: 'padre', text: 'Lasciala parlare. Una buona storia rende più leggero anche il lavoro di domani.' },
  { say: 'elene', text: 'E quando la notte si fa più scura, sulle strade appare Su Erchitu. Un uomo condannato a portare il corpo di un bue bianco e due fiamme sulle corna. Solo chi spegne quelle fiamme può liberarlo.' },
  { say: 'atzara', text: 'Un bue con due candele? Questa è davvero difficile da credere.' },
  { say: 'elene', text: 'Forse perché chi l\'ha incontrato non è tornato a raccontarlo.' },
  { fade: 'nero', ms: 700 },
  { set: 'nuraghe', mood: 'notte' }, { glow: null }, { leave: 'atzara' }, { leave: 'elene' }, { leave: 'padre' },
  { music: null }, shot(170, -10, 88, 470, 0.1, 0), shot(182, -20, 98, 420, 0.06, 9000),
  { fade: 'scena', ms: 900 }, { wait: 900 },
  { mood: 'rossa', ms: 3200 }, { sound: 'bellow' }, { wait: 3000 },
  { narr: 'Quella notte, sopra Arcu de Luna, la luna si tinse di rosso. E il vento tacque.' },
  { music: 'canto' },
  { narr: 'Gli animali fuggirono dal bosco. Le sorgenti smisero di scorrere. Poi, dal nuraghe che dominava la valle, si levò un canto che nessuno ricordava di aver mai udito.' },
  { title: 'Atzara', sub: 'Il Canto delle Janas' },
  { fade: 'nero', ms: 900 }, { music: null },
  { set: 'villaggio', mood: 'alba' }, { prop: 'nera', on: true }, { prop: 'getti', on: false },
  { enter: 'padre', at: { x: 178, y: 118 }, as: { lying: true } }, { enter: 'atzara', at: { x: 206, y: 176 }, look: { x: 190, y: 120 } },
  { enter: 'elene', at: { x: 216, y: 84 }, look: { x: 150, y: 90 } },
  { narr: 'All\'alba l\'acqua delle fontane era nera come inchiostro. Chi ne beveva cadeva in un sonno profondo. Nessuna voce riusciva a richiamarlo.' },
  shot(150, 84, 14, 180, 0.42, 0), shot(180, 100, 14, 215, 0.36, 6000),
  { fade: 'scena', ms: 900 },
  { walk: 'atzara', to: { x: 206, y: 124 }, ms: 1000 }, { look: 'atzara', at: { x: 170, y: 118 } },
  { say: 'atzara', text: 'Papà! Apri gli occhi. Ti prego, guardami!' },
  { say: 'elene', text: 'Atzara... ha bevuto alla fontana. Come tutti gli altri. Non riesce a sentirti.' },
  { walk: 'elene', to: { x: 180, y: 86 }, ms: 1400 }, { look: 'elene', at: FOUNTAIN },
  shot(166, 88, 15, 190, 0.34, 2600),
  { say: 'elene', text: 'Su Scurigore est torrende.' },
  { say: 'atzara', text: 'Che cosa hai detto? Non ti ho mai sentita parlare così.' },
  { say: 'elene', text: 'Vuol dire che ciò che avevamo sepolto sta tornando a cercarci.' },
  { look: 'elene', at: { x: 206, y: 124 } }, shot(190, 98, 16, 205, 0.32, 2600), { music: 'casa' },
  { say: 'elene', text: 'Un tempo Su Filu de sa Vida, il Filo della Vita, legava ogni cosa: gli uomini alle foreste, le bestie alle montagne, i vivi a chi li aveva preceduti. Le Janas vegliavano su quel legame.' },
  { say: 'elene', text: 'Poi venne Su Re de s\'Ombra. Cercò di strappare il Filo e cancellare i ricordi degli uomini. Le Janas lo rinchiusero sotto le montagne. Per farlo consumarono quasi tutta la loro luce.' },
  { say: 'elene', text: 'Ma la prigione si sta spezzando. Solo i Sette Canti della Terra, custoditi in altrettanti santuari, possono fermare ciò che sta uscendo.' },
  { say: 'atzara', text: 'Io so badare alle pecore, nonna. Non so combattere un\'ombra uscita da una leggenda.' },
  { walk: 'elene', to: { x: 192, y: 104 }, ms: 900 }, { look: 'elene', at: { x: 206, y: 124 } },
  { say: 'elene', text: 'Allora comincia da ciò che conosci: la strada, il vento, il tuo coraggio. E prendi questo. Una spirale, sette stelle. Apparteneva a tua madre.' },
  { fx: 'boost', at: { x: 206, y: 124 } }, { sound: 'light' }, { glow: { x: 206, y: 122 } }, { wait: 900 },
  { say: 'elene', text: 'Diceva che un giorno avrebbe mostrato la strada di casa. Non ho mai capito quale casa intendesse.' },
  { glow: null }, { music: null }, { sound: 'swarm' }, { shake: 4 }, { swarm: FOUNTAIN, to: { x: 60, y: 50 }, ms: 2600 }, { fx: 'ombra', at: FOUNTAIN }, { wait: 900 },
  { say: 'elene', text: 'Attenta! Dall\'acqua escono delle ombre! Il vento può scacciarle, Atzara: chiama il maestrale!' },
  { fade: 'nero', ms: 400 }, { foes: true }, { leave: 'padre' }, { leave: 'elene' }, { enter: 'atzara', at: villaggio.start }, shot(144, 100, 24, 380, 0.46, 0), { fade: 'scena', ms: 500 },
];

const VILLAGE_CLEAR: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 166, y: 58 }, look: { x: 230, y: 58 } }, { enter: 'elene', at: { x: 210, y: 54 }, look: { x: 166, y: 58 } },
  shot(188, 50, 17, 210, 0.32, 0), { music: 'casa' },
  { fade: 'scena', ms: 500 },
  { say: 'atzara', text: 'Le ombre hanno paura del pendente. Perché?' },
  { say: 'elene', text: 'Perché dentro c\'è ancora la forza di tua madre. Adesso vai, prima che torni la notte.' },
  { say: 'atzara', text: 'E papà? Non posso lasciarlo così.' },
  { say: 'elene', text: 'Io resto. Gli parlerò ogni sera, anche se non risponde. Una voce amata trova sempre una strada, persino nel sonno.' },
  { say: 'elene', text: 'Attraversa le vigne, poi passa dal nuraghe. Il primo santuario è nel bosco dei lecci.' },
  { say: 'atzara', text: 'Il bosco dove non va mai nessuno?' },
  { say: 'elene', text: 'Ci sono entrati in molti. Quelli che sono tornati non sapevano più perché erano partiti.' },
  shot(178, 10, 20, 250, 0.32, 1800), { sound: 'win' }, { wait: 1900 },
  { leave: 'elene' },
];

const VINE_ARRIVE: Scene = [
  { enter: 'atzara', at: { x: 144, y: 186 } },
  shot(170, 0, 60, 420, 0.2, 0), shot(144, 90, 22, 300, 0.36, 7000), { music: 'casa' },
  { wait: 2600 },
  { narr: 'Atzara camminò tutto il giorno. Al tramonto arrivò all\'ultima vigna. Non si sentiva neanche un grillo.' },
  { walk: 'atzara', to: vigna.start, ms: 900 },
  shot(vigna.start.x, vigna.start.y - 10, 18, 235, 0.34, 1800),
  { say: 'atzara', text: 'Dei cinghiali tra le vigne? Di solito non vengono finché c\'è luce.' },
  { say: 'atzara', text: 'No, quelli non sono cinghiali. Sono ombre!' },
];

const VINE_CLEAR: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 144, y: 46 }, look: { x: 144, y: 150 } },
  shot(144, 50, 17, 215, 0.3, 0), { music: 'casa' },
  { fade: 'scena', ms: 500 },
  { say: 'atzara', text: 'Da quassù sembra che ad Arcu de Luna stiano solo dormendo tutti.' },
  { say: 'atzara', text: 'Torno presto, padre. Tu continua ad ascoltare la voce della nonna.' },
  { look: 'atzara', at: { x: 144, y: 0 } },
  shot(160, -10, 44, 330, 0.24, 2600), { sound: 'win' }, { wait: 2300 },
];

const TOWER_ARRIVE: Scene = [
  { enter: 'atzara', at: { x: 144, y: 186 } },
  shot(176, -10, 88, 450, 0.1, 0), shot(144, 20, 34, 340, 0.26, 7000), { music: 'canto' },
  { wait: 3000 },
  { narr: 'La luna era ancora rossa. Il canto misterioso usciva dalla torre del nuraghe.' },
  { walk: 'atzara', to: nuraghe.start, ms: 900 },
  shot(nuraghe.start.x, nuraghe.start.y - 10, 18, 235, 0.34, 1800),
  { say: 'atzara', text: 'È una torre di pietra, Atzara. Solo pietra. Allora perché sembra che stia aspettando proprio me?' },
];

const TOWER_RISE: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 104, y: 112 }, look: { x: 144, y: 72 } }, { music: null },
  shot(144, 0, 26, 300, 0.24, 0), shot(144, 12, 20, 230, 0.26, 9000),
  { fade: 'scena', ms: 500 },
  { sound: 'bellow' }, { shake: 3 }, { wait: 1500 }, { sound: 'bellow' }, { shake: 4 }, { wait: 1500 },
  { enter: 'erchitu', at: { x: 144, y: 2 }, look: { x: 144, y: 100 } },
  { sound: 'bellow' }, { shake: 6 }, { wait: 1300 },
  { narr: 'Si sentirono tre muggiti. Poi, nel buio della torre, si accesero due fiammelle.' },
  shot(136, 58, 20, 235, 0.3, 3000),
  { walk: 'erchitu', to: ring, ms: 2800 }, { look: 'erchitu', at: { x: 118, y: 100 } },
  shot(130, 76, 19, 210, 0.3, 1800),
  { say: 'atzara', text: 'Il bue bianco... le fiamme sulle corna. Su Erchitu. Nonna, avrei dovuto ascoltarti.' },
  { say: 'atzara', text: 'Devo spegnere le candele con un soffio. Maestrale, aiutami!' },
];

const TOWER_CLEAR: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 118, y: 84 }, look: { x: 170, y: 84 } }, { enter: 'erchitu', at: { x: 164, y: 76 }, look: { x: 118, y: 84 }, as: { dark: true } },
  shot(142, 78, 18, 205, 0.3, 0), { music: null },
  { fade: 'scena', ms: 700 }, { wait: 500 },
  { say: 'atzara', text: 'Non so quale colpa ti abbia portato qui. Ma stanotte finisce. Va\' in pace.' },
  { sound: 'wind' }, { fx: 'luce', at: { x: 164, y: 76 } }, { wait: 450 }, { leave: 'erchitu' }, { fx: 'vento', at: { x: 164, y: 76 } }, { wait: 900 },
  { narr: 'Il bue abbassò la testa e svanì nel vento. Per un attimo, al suo posto, si vide il volto di un uomo.' },
  shot(118, 78, 17, 195, 0.3, 2200),
  { say: 'atzara', text: 'Se questa storia era vera... quante altre cose mi hai nascosto, nonna?' },
  { glow: { x: 118, y: 80 } }, { sound: 'light' }, { fx: 'boost', at: { x: 118, y: 84 } }, { wait: 900 },
  { narr: 'Il pendente cominciò a brillare.' },
  { say: 'voce', text: 'Finalmente. Ti aspettavo, Atzara.' },
  { look: 'atzara', at: DOMUS },
  { say: 'atzara', text: 'Chi ha parlato? Mostrati!' },
  shot(DOMUS.x + 10, DOMUS.y + 14, 20, 240, 0.28, 2400), { swarm: { x: 118, y: 80 }, to: DOMUS, ms: 2400, gold: true }, { wait: 2700 },
];

// ---- Capitolo I: il bosco che dimentica ----

const WOOD_ARRIVE: Scene = [
  { enter: 'atzara', at: { x: 144, y: 186 } }, { enter: 'gavinu', at: { x: 172, y: 126 }, look: { x: 60, y: 126 } },
  shot(144, 10, 60, 400, 0.16, 0), shot(150, 70, 26, 320, 0.3, 8000), { music: 'canto' },
  { wait: 1300 },
  { title: 'Il bosco che dimentica', sub: 'Capitolo I · Il Canto della Memoria' },
  { walk: 'atzara', to: { x: 128, y: 134 }, ms: 1700 }, { look: 'atzara', at: { x: 172, y: 134 } },
  shot(150, 124, 17, 205, 0.32, 1600),
  { say: 'gavinu', as: STRANGER, text: 'Buongiorno... credo. Dimmi, ragazza: per caso sai come mi chiamo?' },
  { say: 'atzara', text: 'No, signore. Non sapete come vi chiamate?' },
  { say: 'gavinu', as: STRANGER, text: 'Un nome ce l\'avevo. Ne sono sicuro. Ma il bosco se l\'è preso, insieme alla strada di casa.' },
  { say: 'gavinu', as: STRANGER, text: 'Qui vive Sa Mangiadora de Memorias, la Mangiatrice di Ricordi. Comincia dalle cose minuscole. Il profumo del pane. Una voce. Tre note di una canzone. Poi prende tutto il resto.' },
  { say: 'atzara', text: 'Una canzone... mia madre me ne cantava una. Conoscevo ogni nota. Perché adesso non riesco a sentirla?' },
  { say: 'gavinu', as: STRANGER, text: 'Allora sta rubando anche i tuoi ricordi. Però il bosco quella canzone la sa ancora. Ascolta le tre pietre: suonano una dopo l\'altra.' },
  { say: 'atzara', text: 'Tre note, poi il buio. È la ninna nanna di mia madre!' },
  { say: 'gavinu', as: STRANGER, text: 'Tocca le pietre nello stesso ordine e la Mangiatrice verrà a prendersela. Sbrigati, ragazza, prima di dimenticare perché sei qui.' },
  { walk: 'atzara', to: bosco.start, ms: 900 }, { look: 'atzara', at: { x: 144, y: 0 } }, { leave: 'gavinu' },
];

const WOOD_RISE: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 104, y: 108 }, look: { x: 144, y: 68 } }, { music: 'canto' },
  shot(144, 6, 28, 280, 0.24, 0), shot(140, 40, 24, 245, 0.28, 6000),
  { fade: 'scena', ms: 500 }, { wait: 700 },
  { sound: 'swarm' }, { swarm: { x: 40, y: 10 }, to: { x: 144, y: 34 }, ms: 1500 }, { wait: 1300 },
  { fx: 'ombra', at: { x: 144, y: 34 } }, { enter: 'mangiadora', at: { x: 144, y: 34 }, look: { x: 144, y: 100 } }, { shake: 4 }, { sound: 'warn' }, { wait: 600 },
  { walk: 'mangiadora', to: den, ms: 1800 }, { look: 'mangiadora', at: { x: 118, y: 96 } },
  shot(128, 74, 23, 225, 0.3, 1800),
  { say: 'mangiadora', text: 'Quanta luce porti dentro, piccola pastora. Il fuoco di tua nonna. Le mani di tuo padre. E una voce che hai già cominciato a perdere...' },
  { say: 'atzara', text: 'Quella voce non ti appartiene. Restituiscimela!' },
  { say: 'mangiadora', text: 'Voi dimenticate con tanta facilità. I nomi. I morti. Le promesse sussurrate al buio. Io ho custodito ogni cosa. Eppure nessuno ha custodito il ricordo di me.' },
  { say: 'mangiadora', text: 'Se smetto di raccoglierli, svanisco. Dimmi, bambina: è giusto sparire soltanto perché nessuno pronuncia più il tuo nome?' },
];

const spareHer: Scene = [
  { say: 'atzara', text: 'Hai tenuto in vita i ricordi di tutti. E nessuno ha pensato a tenere in vita il tuo. Lo farò io. Te lo prometto.' },
  { glow: { x: 166, y: 74 } }, { swarm: { x: 118, y: 80 }, to: { x: 166, y: 76 }, ms: 1900, gold: true }, { sound: 'song' }, { wait: 1700 },
  { fx: 'luce', at: { x: 166, y: 76 } }, { shake: 3 }, { wait: 400 }, { leave: 'mangiadora' }, { enter: 'jana', at: { x: 164, y: 78 }, look: { x: 118, y: 84 } }, { fx: 'break', at: { x: 166, y: 76 } }, { wait: 900 },
  { music: 'casa' }, shot(142, 78, 17, 180, 0.3, 2200),
  { say: 'jana', text: 'Adesso ricordo! Ero la Jana che custodiva i ricordi degli uomini. E lo sono ancora.' },
  { say: 'jana', text: 'Ti restituisco la tua canzone, Atzara. È la più bella che abbia mai rubato.' },
  { remember: 'jana' }, { fx: 'erbe', at: { x: 118, y: 84 } }, { sound: 'heal' }, { wait: 700 },
  { enter: 'gavinu', at: { x: 80, y: 150 } }, shot(126, 86, 18, 220, 0.32, 1800), { walk: 'gavinu', to: { x: 84, y: 92 }, ms: 1500 }, { look: 'gavinu', at: { x: 118, y: 90 } }, { look: 'atzara', at: { x: 80, y: 88 } },
  { say: 'gavinu', text: 'Gavinu! Mi chiamo Gavinu! Ho una casa, e una moglie che mi aspetta per cena!' },
  { say: 'atzara', text: 'Allora correte a casa, tziu Gavinu, prima che la cena si raffreddi!' },
  { leave: 'gavinu' }, { look: 'atzara', at: { x: 170, y: 84 } },
  { say: 'jana', text: 'Il primo Canto è tuo. Usalo per ricordare anche chi è stato dimenticato.' },
  { fx: 'luce', at: { x: 164, y: 78 } }, { leave: 'jana' }, { glow: null },
];

const slayHer: Scene = [
  { say: 'atzara', text: 'Il tuo dolore non ti dava il diritto di rubare la vita degli altri. Non ti lascerò farlo ancora.' },
  { sound: 'whip' }, { fx: 'break', at: { x: 166, y: 76 } }, { shake: 6 }, { wait: 300 }, { sound: 'break' }, { leave: 'mangiadora' }, { swarm: { x: 166, y: 76 }, to: { x: 230, y: -20 }, ms: 2600, gold: true }, { wait: 2000 },
  { music: null },
  { narr: 'La creatura svanì in silenzio. I ricordi rubati si persero tra gli alberi, e nessuno poté più riaverli.' },
  { enter: 'gavinu', at: { x: 80, y: 150 } }, shot(126, 86, 18, 220, 0.32, 1800), { walk: 'gavinu', to: { x: 84, y: 92 }, ms: 1800 }, { look: 'gavinu', at: { x: 118, y: 90 } }, { look: 'atzara', at: { x: 80, y: 88 } },
  { say: 'gavinu', as: STRANGER, text: 'È finita? Ma allora perché non ricordo ancora il mio nome?' },
  { forget: 'ninna' },
  { say: 'atzara', text: 'La canzone di mia madre... So che me ne cantava una, ma non la ricordo più. L\'ho persa per sempre.' },
  { leave: 'gavinu' },
];

const WOOD_CLEAR: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 118, y: 84 }, look: { x: 170, y: 84 } }, { enter: 'mangiadora', at: { x: 166, y: 76 }, look: { x: 118, y: 84 }, as: { dark: true } },
  shot(142, 78, 22, 220, 0.3, 0), { music: null },
  { fade: 'scena', ms: 700 },
  { narr: 'La maschera si ruppe. Sotto non c\'era un mostro, ma il volto di una donna.' },
  { say: 'mangiadora', text: 'Un tempo venivano da me volontariamente. Mi affidavano le loro gioie, le loro perdite. Poi le visite si fecero rare. Poi cessarono. E il silenzio cominciò a divorarmi.' },
  { say: 'atzara', text: 'Eri una Jana.' },
  { say: 'mangiadora', text: 'Forse. Ho dimenticato chi ero.' },
  { choose: 'Che cosa fa Atzara?', options: [
    { label: 'Aiutarla a ricordare chi era', note: 'Atzara porterà con sé anche il suo ricordo.', then: spareHer },
    { label: 'Distruggerla', note: 'Non ruberà più niente, ma i ricordi che ha rubato andranno persi.', then: slayHer },
  ] },
  { fade: 'nero', ms: 500 }, { enter: 'atzara', at: { x: 186, y: 58 }, look: STELE },
  shot(160, 34, 26, 230, 0.28, 0), shot(158, 28, 27, 205, 0.24, 7000), { fade: 'scena', ms: 600 }, { wait: 500 },
  { prop: 'spenta', on: false }, { prop: 'canto', on: true }, { glow: { x: 144, y: 34 } }, { sound: 'song' }, { fx: 'luce', at: { x: 144, y: 40 } }, { swarm: STELE, to: { x: 186, y: 58 }, ms: 2600, gold: true }, { wait: 1200 },
  { learn: 'memoria' }, { title: 'Il Canto della Memoria', sub: 'Nuova abilità · Eco del Passato' },
  { look: 'atzara', at: { x: 80, y: 56 } },
  { say: 'atzara', text: 'Il bosco mostra i suoi ricordi. Laggiù, tra gli alberi, vedo qualcuno.' }, { glow: null },
];

const echo = bosco.exit;
const WOOD_END: Scene = [
  { fade: 'nero', ms: 400 }, { prop: 'spenta', on: false }, { prop: 'canto', on: true },
  { enter: 'atzara', at: { x: echo.x + 42, y: echo.y + 26 }, look: { x: echo.x, y: echo.y + 14 } },
  shot(echo.x + 22, echo.y + 14, 18, 215, 0.3, 0), { music: 'casa' }, { fade: 'scena', ms: 800 },
  { sound: 'song' }, { swarm: { x: echo.x + 40, y: echo.y + 24 }, to: { x: echo.x, y: echo.y + 10 }, ms: 1700, gold: true }, { wait: 1400 },
  { glow: { x: echo.x, y: echo.y + 12 } }, { enter: 'madre', at: { x: echo.x, y: echo.y + 10 }, look: { x: echo.x + 40, y: echo.y + 22 }, as: { ghost: true } }, { wait: 900 },
  { narr: 'Una donna cantava a bassa voce. Portava al collo lo stesso pendente di Atzara: una spirale e sette stelle.' },
  { say: 'madre', text: 'Se un giorno passerai di qui, piccola mia, vorrà dire che hai trovato la strada da sola.' },
  { say: 'atzara', text: 'Mamma?' },
  { wait: 700 }, { sound: 'wind' }, { swarm: { x: echo.x, y: echo.y + 10 }, to: { x: echo.x - 20, y: -40 }, ms: 2200, gold: true }, { leave: 'madre' }, { glow: null }, { wait: 1500 },
  { narr: 'Non era davvero lei. Era un ricordo, che il bosco aveva conservato per tutti quegli anni.' },
  { say: 'atzara', text: 'Mancano ancora sei Canti. Poi potrò tornare a casa.' },
  shot(144, 10, 70, 430, 0.16, 6500), { sound: 'win' },
  { title: 'Fine del capitolo I', sub: 'La strada continua verso le miniere dei giganti' },
  { fade: 'nero', ms: 1200 }, { music: null },
];

// ---- Capitolo II: le miniere dei giganti ----

const CAMP_ARRIVE: Scene = [
  { fade: 'nero', ms: 0 }, { foes: false },
  { enter: 'atzara', at: { x: 144, y: 188 } }, { enter: 'luxia', at: { x: 180, y: 112 }, look: { x: 120, y: 112 } }, { enter: 'efis', at: { x: 84, y: 108 }, look: { x: 144, y: 60 } },
  shot(150, -20, 84, 450, 0.12, 0), shot(146, 40, 36, 350, 0.28, 8000), { music: 'miniera' },
  { fade: 'scena', ms: 1200 }, { wait: 1300 },
  { title: 'Le miniere dei giganti', sub: 'Capitolo II · Il Canto del Coraggio' },
  { narr: 'Oltre il bosco c\'era una montagna piena di miniere. Di notte, da sottoterra, si sentiva battere qualcosa.' },
  { walk: 'atzara', to: { x: 146, y: 122 }, ms: 1700 }, { look: 'atzara', at: { x: 190, y: 116 } },
  shot(162, 108, 17, 205, 0.32, 1700),
  { say: 'luxia', as: 'Una donna', text: 'Torna indietro, ragazza, o finirai a lavorare qui anche tu.' },
  { say: 'atzara', text: 'Che cosa scavate?' },
  { say: 'luxia', as: 'Una donna', text: 'Cristalli, per Su Mere, il padrone. Quando è arrivato ci ha prestato dei soldi. Ora lavoriamo per lui, per ripagare i debiti.' },
  { walk: 'efis', to: { x: 112, y: 104 }, ms: 1100 }, { look: 'efis', at: { x: 160, y: 108 } }, shot(146, 106, 18, 225, 0.32, 1500),
  { say: 'efis', text: 'Dille tutto, Luxia. Laggiù c\'è un gigante, Gorru. Un mostro. È incatenato da prima che costruissero i nuraghi.' },
  { say: 'efis', text: 'Su Mere vuole che rompiamo le sue catene. Ma chi va laggiù rischia di non tornare.' },
  { sound: 'heart' }, { shake: 2 }, { wait: 900 }, { sound: 'heart' }, { shake: 2 }, { wait: 700 },
  { say: 'atzara', text: 'Che cos\'è questo rumore?' },
  { say: 'luxia', text: 'È il cuore del gigante. Lo sentiamo ogni notte. Quando non riesco a dormire, conto i battiti.' },
  { say: 'atzara', text: 'Sono venuta per un Canto nascosto sotto questa montagna. Se devo affrontare ciò che avete paura di guardare, lo farò.' },
  { say: 'efis', text: 'Non hai paura?' },
  { say: 'atzara', text: 'Ne ho abbastanza da tremare. Ma la paura non sveglierà mio padre. Dov\'è l\'ingresso?' },
  { sound: 'swarm' }, { fx: 'ombra', at: { x: 146, y: 40 } }, { shake: 3 }, { wait: 500 },
  { say: 'luxia', text: 'Le ombre escono di nuovo dalla galleria! Tutti nelle baracche!' },
  { walk: 'luxia', to: { x: 262, y: 128 }, ms: 1100, along: true }, { walk: 'efis', to: { x: 40, y: 40 }, ms: 1100 },
  { leave: 'luxia' }, { leave: 'efis' }, { foes: true }, { walk: 'atzara', to: campo.start, ms: 900 }, { look: 'atzara', at: { x: 144, y: 0 } },
];

const CAMP_CLEAR: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 122, y: 60 }, look: { x: 180, y: 60 } }, { enter: 'luxia', at: { x: 164, y: 56 }, look: { x: 122, y: 60 } }, { enter: 'efis', at: { x: 194, y: 50 }, look: { x: 122, y: 60 } },
  shot(156, 52, 17, 215, 0.32, 0), { music: 'miniera' }, { fade: 'scena', ms: 500 },
  { say: 'efis', text: 'Le hai mandate via da sola! Noi siamo in trenta, e siamo rimasti a guardare dalle finestre.' },
  { say: 'atzara', text: 'Dovevate proteggere i vostri figli. È giusto così.' },
  { say: 'luxia', text: 'Scendi nelle gallerie vecchie. In fondo ce n\'è una chiusa da un muro. L\'ha chiusa mia nonna, e non ha mai voluto dirci perché.' },
  { say: 'atzara', text: 'Anche mia nonna ha i suoi segreti.' },
  { say: 'luxia', text: 'Se vedi il gigante, non guardarlo negli occhi. Dicono che, se lo guardi, non riesci più a odiarlo.' },
  shot(146, -4, 22, 250, 0.3, 1800), { sound: 'win' }, { wait: 1900 }, { leave: 'luxia' }, { leave: 'efis' },
];

const DIG_ARRIVE: Scene = [
  { enter: 'atzara', at: { x: 144, y: 190 } },
  shot(144, 0, 44, 380, 0.18, 0), shot(144, 90, 24, 300, 0.36, 6500), { music: 'canto' }, { wait: 2300 },
  { narr: 'Le gallerie vecchie erano state abbandonate in fretta. Non c\'era nessuno, eppure i lumi erano ancora accesi.' },
  { walk: 'atzara', to: galleria.start, ms: 900 }, shot(galleria.start.x, galleria.start.y - 12, 18, 235, 0.34, 1800),
  { sound: 'heart' }, { shake: 2 }, { wait: 900 },
  { say: 'atzara', text: 'Coraggio, Atzara. Conta i battiti del gigante e continua a camminare. Uno. Due.' },
  { say: 'atzara', text: 'C\'è una luce laggiù, a destra. Somiglia a quella che ho visto nel bosco.' },
];

const past = galleria.echo!;
const DIG_ECHO: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false },
  { enter: 'atzara', at: { x: past.x - 38, y: past.y + 10 }, look: { x: past.x, y: past.y } },
  shot(past.x - 18, past.y - 4, 18, 205, 0.32, 0), { music: 'gorru' }, { fade: 'scena', ms: 500 },
  { sound: 'song' }, { swarm: { x: past.x - 38, y: past.y + 6 }, to: past, ms: 1500, gold: true }, { wait: 1200 },
  { glow: past }, { enter: 'jana', at: { x: past.x, y: past.y }, look: { x: past.x + 40, y: past.y - 40 }, as: { ghost: true } }, { wait: 700 },
  { narr: 'Eco del Passato. Atzara vide una Jana di tanto tempo fa. Parlava con un gigante, dall\'altra parte della roccia.' },
  { say: 'jana', as: 'Una Jana di allora', text: 'Se chiudo anche questa catena, non potrai più andartene da qui.' },
  { say: 'voce', as: 'Una voce di pietra', text: 'Lo so. Stringila di più. Devo restare fermo qui, altrimenti la creatura che sta sotto riuscirà a salire.' },
  { say: 'jana', as: 'Una Jana di allora', text: 'La gente non lo saprà. Penseranno che sei un mostro.' },
  { say: 'voce', as: 'Una voce di pietra', text: 'Che mi chiamino pure mostro. Finché restano vivi, posso sopportarlo.' },
  { sound: 'break' }, { wait: 500 }, { swarm: past, to: { x: past.x, y: 10 }, ms: 1900, gold: true }, { leave: 'jana' }, { glow: null }, { wait: 1300 },
  { say: 'atzara', text: 'Allora il gigante non è prigioniero. È stato lui a chiedere le catene!' },
];

const DIG_CLEAR: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 128, y: 48 }, look: { x: 144, y: 0 } }, { music: null },
  shot(140, 30, 20, 235, 0.3, 0), { fade: 'scena', ms: 500 },
  { sound: 'heart' }, { shake: 3 }, { wait: 1000 }, { sound: 'heart' }, { shake: 3 }, { wait: 900 },
  { say: 'atzara', text: 'I battiti sono più forti. Il gigante è proprio qui sotto.' },
  { look: 'atzara', at: { x: 180, y: 48 } },
  { say: 'voce', as: 'Una voce lontana', text: 'Avanti, più in fretta! Voglio quelle catene rotte prima di notte!' },
  { say: 'atzara', text: 'È la voce di Su Mere. Sta scendendo anche lui dal gigante.' },
];

const HALL_ARRIVE: Scene = [
  { fade: 'nero', ms: 0 }, { foes: false }, { music: null },
  { enter: 'atzara', at: { x: 144, y: 188 } }, { enter: 'gorru', at: sala.giant!, as: { dark: true } },
  shot(144, 60, 26, 330, 0.3, 0), { fade: 'scena', ms: 1200 },
  { walk: 'atzara', to: { x: 144, y: 118 }, ms: 2200 }, { sound: 'heart' }, { shake: 2 },
  { say: 'atzara', text: 'È solo una statua. Una statua enorme.' },
  shot(144, -8, 72, 385, 0.14, 4200), { sound: 'heart' }, { shake: 3 }, { wait: 1300 }, { sound: 'heart' }, { shake: 4 }, { wait: 1300 },
  { enter: 'gorru', at: sala.giant! }, { sound: 'light' }, { shake: 6 }, { music: 'gorru' }, { wait: 1300 },
  { title: 'Gorru', sub: 'Il gigante incatenato' },
  { say: 'gorru', text: 'Piccola, non dovresti essere qui. È pericoloso.' },
  shot(144, 60, 34, 330, 0.24, 2600),
  { say: 'atzara', text: 'Sei tu il mostro delle miniere?' },
  { say: 'gorru', text: 'Sì, mi chiamano mostro. Non mi dispiace: finché hanno paura di me, stanno lontani da qui e sono al sicuro.' },
  { say: 'atzara', text: 'Chi ti ha messo in catene?' },
  { say: 'gorru', text: 'Finalmente qualcuno fa la domanda giusta. Vorrei poterti rispondere, piccola. Ma ascolta: stanno arrivando. E queste catene mi impediranno di proteggerti.' },
  { sound: 'swarm' }, { fx: 'ombra', at: { x: 58, y: 96 } }, { fx: 'ombra', at: { x: 228, y: 112 } }, { foes: true }, { shake: 3 }, { wait: 700 },
  { walk: 'atzara', to: sala.start, ms: 1200 }, { look: 'atzara', at: { x: 144, y: 0 } },
];

const trustHim: Scene = [
  { say: 'atzara', text: 'Credo a Gorru. Se rompiamo le catene, quella creatura uscirà.' },
  { look: 'atzara', at: { x: 196, y: 92 } },
  { say: 'atzara', text: 'Se vuoi toccare quelle catene, dovrai battermi.' },
  { shot: { at: { x: 144, y: -8 }, high: 72, far: 375, pitch: 0.16 }, ms: 1800 }, { sound: 'heart' }, { wait: 900 },
  { say: 'gorru', text: 'Nessuno mi aveva mai difeso, prima di te.' },
  { remember: 'gorru' }, { fx: 'boost', at: { x: 122, y: 96 } }, { sound: 'light' }, { wait: 700 }, shot(146, 78, 22, 245, 0.28, 1500),
  { say: 'mere', text: 'Allora vi seppellirò tutti e due qui sotto, e poi mi prenderò il cristallo.' },
];
const doubtHim: Scene = [
  { say: 'atzara', text: 'Se quel cristallo può svegliare mio padre, lo voglio. Che cosa devo fare?' },
  { say: 'mere', text: 'Il cristallo vuole qualcosa in cambio. Dagli un ricordo felice. Ne basta uno.' },
  { glow: { x: 122, y: 92 } }, { swarm: { x: 122, y: 90 }, to: { x: 178, y: 90 }, ms: 1900, gold: true }, { sound: 'song' }, { wait: 1800 }, { glow: null }, { forget: 'fuoco' },
  { say: 'atzara', text: 'La sera qualcuno mi raccontava delle storie. Eravamo seduti davanti a... Non me lo ricordo più.' },
  { sound: 'crash' }, { shake: 9 }, { prop: 'catena', on: false }, { prop: 'rotta', on: true }, { fx: 'break', at: { x: 90, y: 6 } }, { wait: 900 },
  { shot: { at: { x: 144, y: -8 }, high: 72, far: 375, pitch: 0.16 }, ms: 900 }, { sound: 'bellow' }, { shake: 7 }, { wait: 1300 },
  { say: 'gorru', text: 'No! Piccola, hai rotto una catena! La creatura si sta svegliando!' }, shot(146, 78, 22, 245, 0.28, 1500),
  { say: 'atzara', text: 'Mi hai mentito! Il cristallo non può guarire mio padre.' },
  { say: 'mere', text: 'Ti ho dato una speranza, e tu l\'hai pagata con un ricordo. Gli affari sono affari.' },
];

const HALL_RISE: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false },
  { enter: 'atzara', at: { x: 122, y: 96 }, look: { x: 180, y: 94 } }, { enter: 'mere', at: { x: 250, y: 74 }, look: { x: 120, y: 96 } }, { enter: 'luxia', at: { x: 262, y: 96 }, look: { x: 120, y: 96 } }, { enter: 'efis', at: { x: 284, y: 82 }, look: { x: 120, y: 96 } },
  shot(150, 74, 24, 300, 0.26, 0), { music: 'miniera' }, { fade: 'scena', ms: 500 },
  { walk: 'mere', to: { x: 188, y: 88 }, ms: 1900, along: true }, { walk: 'luxia', to: { x: 226, y: 96 }, ms: 1900, along: true }, { walk: 'efis', to: { x: 252, y: 84 }, ms: 1900 },
  { look: 'mere', at: { x: 122, y: 100 } }, { look: 'luxia', at: { x: 122, y: 100 } }, { look: 'efis', at: { x: 122, y: 100 } }, shot(156, 82, 20, 230, 0.28, 1700),
  { say: 'mere', as: 'Un uomo elegante', text: 'Vedo che hai eliminato le ombre al posto mio. Grazie. Quanto ti devo?' },
  { say: 'atzara', text: 'Tu sei Su Mere.' },
  { say: 'mere', text: 'Sono io, il padrone. Sotto quel bestione c\'è il cristallo più puro dell\'isola. Rompi le catene, e il cristallo sarà mio.' },
  { say: 'gorru', text: 'Non ascoltarlo. Queste catene non servono a fermare me. Tengono chiusa sotto terra una creatura terribile.' },
  { say: 'mere', text: 'Che storia commovente. Tutti i prigionieri si proclamano eroi. Tu, invece, hai un padre che non apre gli occhi. Immagina se quel cristallo potesse restituirtelo.' },
  { say: 'atzara', text: 'Non ho mai pronunciato il nome di mio padre davanti a te. Come fai a saperlo?' },
  { choose: 'Di chi si fida Atzara?', options: [
    { label: 'Di Gorru', note: 'Atzara difenderà il gigante e le sue catene.', then: trustHim },
    { label: 'Di Su Mere', note: 'Il cristallo potrebbe svegliare suo padre, ma in cambio vuole un ricordo.', then: doubtHim },
  ] },
  { walk: 'efis', to: { x: 278, y: 128 }, ms: 900, along: true }, { walk: 'luxia', to: { x: 262, y: 138 }, ms: 900 }, { leave: 'efis' }, { leave: 'luxia' }, { sound: 'warn' },
];

const HALL_RISE2: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false },
  { enter: 'atzara', at: { x: 116, y: 92 }, look: { x: 180, y: 90 } }, { enter: 'mere', at: { x: 170, y: 84 }, look: { x: 116, y: 92 } }, { enter: 'luxia', at: { x: 214, y: 96 }, look: { x: 170, y: 84 } }, { enter: 'efis', at: { x: 238, y: 86 }, look: { x: 170, y: 84 } },
  shot(162, 78, 20, 245, 0.28, 0), { music: null }, { fade: 'scena', ms: 500 },
  { say: 'mere', text: 'Il Re dell\'Ombra, il mio signore, vi porterà via tutto. Anche il nome. Nessuno può fermarlo...' },
  { fx: 'break', at: { x: 170, y: 84 } }, { sound: 'break' }, { leave: 'mere' }, { swarm: { x: 170, y: 84 }, to: { x: 260, y: -30 }, ms: 1700 }, { wait: 1200 },
  { narr: 'Il cristallo si ruppe in mille pezzi. Il mantello di Su Mere cadde a terra. Dentro era vuoto.' },
  { sound: 'heart' }, { shake: 6 }, { wait: 500 }, { sound: 'crash' }, { shake: 9 }, { wait: 800 },
  { say: 'efis', text: 'Il pavimento! Si sta aprendo!' },
  shot(144, 10, 48, 350, 0.2, 1500), { sound: 'bellow' }, { swarm: { x: 144, y: 20 }, to: { x: 144, y: 60 }, ms: 1700 }, { wait: 1400 },
  { fx: 'ombra', at: { x: 160, y: 50 } }, { enter: 'suta', at: { x: 164, y: 44 }, look: { x: 116, y: 100 } }, { shake: 8 }, { wait: 1000 },
  { say: 'gorru', text: 'È la creatura che le Janas hanno chiuso qui sotto. Sente la paura, e attacca chi trema.' },
  shot(158, 78, 26, 285, 0.28, 1600), { music: 'gorru' },
  { say: 'atzara', text: 'Io sto tremando, Gorru. Ho paura.' },
  { say: 'gorru', text: 'Anch\'io ho paura. Da mille anni.' },
  { say: 'gorru', text: 'Il coraggio non è il silenzio della paura. È sentire il cuore tremare e scegliere comunque di restare.' },
  { look: 'atzara', at: { x: 240, y: 112 } }, { wait: 700 },
  { say: 'atzara', text: 'Luxia, Efis, portate fuori gli altri. Adesso!' },
  { walk: 'luxia', to: { x: 282, y: 60 }, ms: 1300, along: true }, { walk: 'efis', to: { x: 286, y: 52 }, ms: 1300, along: true }, { walk: 'atzara', to: { x: 128, y: 88 }, ms: 900 }, { leave: 'luxia' }, { leave: 'efis' },
  { look: 'atzara', at: { x: 180, y: 86 } }, { glow: { x: 128, y: 84 } }, { sound: 'song' }, { fx: 'luce', at: { x: 128, y: 88 } }, { swarm: { x: 144, y: 0 }, to: { x: 128, y: 86 }, ms: 2400, gold: true }, { wait: 1500 },
  { learn: 'coraggio' }, { title: 'Il Canto del Coraggio', sub: 'Nuova abilità · Cuore di Pietra' },
  { say: 'gorru', text: 'Ti presto la forza del mio cuore di pietra, piccola. Avrai ancora paura, ma nessuno riuscirà a buttarti giù.' }, { glow: null }, { sound: 'warn' },
];

const HALL_CLEAR: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false },
  { enter: 'atzara', at: { x: 122, y: 88 }, look: { x: 144, y: 20 } }, { music: null }, shot(144, 40, 34, 320, 0.24, 0), { fade: 'scena', ms: 500 },
  { sound: 'bellow' }, { swarm: { x: 160, y: 60 }, to: { x: 144, y: -6 }, ms: 1700 }, { wait: 1500 }, { sound: 'crash' }, { shake: 9 }, { wait: 900 },
  { music: 'gorru' },
  { when: 'gorru', then: [
    { narr: 'La creatura cadde nell\'abisso. Gorru tirò le catene, e la montagna si richiuse sopra di lei.' },
    { say: 'atzara', text: 'La creatura è sconfitta. Se vuoi, posso toglierti le catene.' },
    { say: 'gorru', text: 'Queste catene non sono la mia prigione. Sono la promessa che ho fatto. E oggi, per la prima volta dopo mille anni, qualcuno ha scelto di proteggerla con me.' },
  ], otherwise: [
    { narr: 'La creatura cadde nell\'abisso. Ma una catena era rotta, e Gorru dovette tenere chiusa la montagna con le mani.' },
    { say: 'atzara', text: 'È colpa mia. Mi sono fidata di Su Mere.' },
    { say: 'gorru', text: 'L\'hai fatto per salvare tuo padre. Lo capisco. Adesso ci penso io a tenere chiuso qui. Tu vai.' },
    { enter: 'gorru', at: sala.giant!, as: { dark: true } }, { sound: 'heart' }, { wait: 1200 },
    { narr: 'Gorru chiuse gli occhi e si addormentò. Il suo cuore, però, batteva ancora.' },
  ] },
  { sound: 'crash' }, { shake: 8 }, { fx: 'break', at: { x: 262, y: 34 } }, shot(236, 40, 22, 260, 0.3, 1300), { wait: 900 },
  { say: 'voce', as: 'La voce di Luxia', text: 'Atzara! È crollata l\'uscita! Siamo bloccati qui dietro, e manca l\'aria!' },
  { look: 'atzara', at: { x: 220, y: 60 } },
  { say: 'atzara', text: 'Allontanatevi dai sassi! Adesso li rompo.' },
];

const CAMP_END: Scene = [
  { fade: 'nero', ms: 500 }, { set: 'campo', mood: 'alba' }, { foes: false },
  { enter: 'atzara', at: { x: 134, y: 84 }, look: { x: 190, y: 84 } }, { enter: 'luxia', at: { x: 178, y: 80 }, look: { x: 134, y: 84 } }, { enter: 'efis', at: { x: 206, y: 74 }, look: { x: 134, y: 84 } },
  shot(150, -10, 66, 420, 0.14, 0), shot(162, 78, 18, 215, 0.3, 5200), { music: 'casa' }, { fade: 'scena', ms: 1200 }, { wait: 3300 },
  { narr: 'Uscirono all\'alba, in fila, tenendosi l\'uno all\'altro. Erano tutti e trenta. Luxia li contò due volte.' },
  { say: 'efis', text: 'E adesso che cosa succederà al gigante?' },
  { when: 'gorru', then: [{ say: 'atzara', text: 'È rimasto solo per mille anni. Portategli il suono delle vostre voci. Raccontategli il colore del cielo. Nessuno dovrebbe custodire il mondo senza poterlo vedere.' }], otherwise: [{ say: 'atzara', text: 'Ha bisogno di una catena nuova. E dobbiamo chiedergli scusa, quando si sveglierà. Io per prima.' }] },
  { say: 'luxia', text: 'Andrò io da lui. Ascolto il suo cuore da tanti anni: è come se lo conoscessi già.' },
  { say: 'atzara', text: 'Sentite anche voi questa musica?' },
  { sound: 'song' }, { wait: 1500 },
  { say: 'efis', text: 'Viene dalla città oltre la montagna. Lì tutti portano una maschera, e chi canta senza permesso sparisce.' },
  { when: 'ninna', then: [{ say: 'atzara', text: 'Somiglia alla ninna nanna di mia madre.' }], otherwise: [{ say: 'atzara', text: 'Mi sembra di conoscerla, ma non ricordo chi me la cantava.' }] },
  { look: 'atzara', at: { x: 134, y: 0 } }, shot(150, -20, 80, 440, 0.12, 6000), { sound: 'win' },
  { title: 'Fine del capitolo II', sub: 'La strada continua verso la città delle maschere' },
  { fade: 'nero', ms: 1200 }, { music: null },
];

// ---- capitolo III: la città delle maschere ----

const FEAST_ARRIVE: Scene = [
  { fade: 'nero', ms: 0 }, { foes: false }, { music: null },
  { enter: 'atzara', at: { x: 144, y: 190 } }, { enter: 'mascherato', at: { x: 190, y: 116 }, look: { x: 144, y: 84 } }, { enter: 'mascherata', at: { x: 112, y: 116 }, look: { x: 144, y: 84 } }, { enter: 'mamuthone', at: { x: 196, y: 58 }, look: { x: 144, y: 84 } }, { enter: 'issohadore', at: { x: 94, y: 56 }, look: { x: 144, y: 84 } },
  shot(144, -30, 78, 430, 0.12, 0), { fade: 'scena', ms: 1500 }, { music: 'festa' }, shot(144, 60, 34, 330, 0.26, 7000), { wait: 1600 },
  { title: 'La città delle maschere', sub: 'Capitolo III · Il Canto della Verità' },
  { narr: 'Oltre la montagna c\'era una città in festa, con i tamburi e un grande fuoco. Ma nessuno rideva.' },
  { walk: 'atzara', to: { x: 152, y: 134 }, ms: 1900 }, { look: 'atzara', at: { x: 112, y: 128 } }, shot(146, 110, 20, 225, 0.32, 1800),
  { look: 'mascherata', at: { x: 146, y: 136 } }, { wait: 500 }, { look: 'mascherato', at: { x: 146, y: 136 } }, { wait: 500 },
  { say: 'mascherata', text: 'Copriti il viso, ti prego! Prima che ti vedano!' },
  { say: 'atzara', text: 'Perché? Che cos\'ha il mio viso?' },
  { look: 'atzara', at: { x: 196, y: 128 } }, { say: 'mascherato', text: 'In questa città nessuno mostra il volto. È la prima legge.' },
  { say: 'atzara', text: 'E qual è la seconda legge?' },
  { say: 'mascherato', text: 'Non chiedere mai il perché.' }, { wait: 500 },
  { look: 'atzara', at: { x: 112, y: 128 } }, { say: 'mascherata', text: 'Stanotte Su Guvernadore, il governatore, sceglie il nuovo custode della città. È un onore. Ma chi viene scelto non torna più.' },
  { say: 'atzara', text: 'È una cosa terribile! Come fai a dirlo con tanta calma?' },
  { say: 'mascherata', text: 'L\'anno scorso hanno chiamato il nome di mio marito. Non è tornato. Io ho apparecchiato per una persona sola. Non ho versato una lacrima.' },
  { sound: 'bells' }, { music: null }, { shake: 2 }, { look: 'mamuthone', at: { x: 146, y: 136 } }, { look: 'issohadore', at: { x: 146, y: 136 } }, shot(146, 84, 26, 270, 0.3, 1400), { wait: 900 },
  { say: 'issohadore', as: 'Una guardia', text: 'Tu! Hai il viso scoperto. È vietato!' },
  { walk: 'mamuthone', to: { x: 176, y: 84 }, ms: 1300, along: true }, { sound: 'bells' }, { walk: 'issohadore', to: { x: 116, y: 80 }, ms: 1300 },
  { say: 'atzara', text: 'Sotto quella maschera c\'è una persona. La sento respirare.' },
  { walk: 'mascherata', to: { x: 60, y: 150 }, ms: 1200, along: true }, { walk: 'mascherato', to: { x: 236, y: 150 }, ms: 1200 },
  { leave: 'mascherata' }, { leave: 'mascherato' }, { leave: 'mamuthone' }, { leave: 'issohadore' }, { foes: true }, { sound: 'warn' }, { music: 'festa' }, { walk: 'atzara', to: piazza.start, ms: 900 }, { look: 'atzara', at: { x: 144, y: 0 } },
];

const FEAST_CLEAR: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 122, y: 126 }, look: { x: 164, y: 124 } }, { enter: 'mamuthone', at: { x: 164, y: 122 }, look: { x: 122, y: 126 } },
  shot(143, 108, 18, 215, 0.32, 0), { music: null }, { fade: 'scena', ms: 500 },
  { sound: 'bells' }, { wait: 700 }, { sound: 'break' }, { fx: 'break', at: { x: 164, y: 122 } }, { enter: 'liberato', at: { x: 164, y: 122 }, look: { x: 122, y: 126 } }, { leave: 'mamuthone' }, { swarm: { x: 164, y: 118 }, to: { x: 200, y: -40 }, ms: 1700 }, { wait: 1300 },
  { say: 'liberato', text: 'Ho freddo... E mi tremano le mani. Che cosa mi hai fatto?' },
  { say: 'atzara', text: 'Ti ho solo tolto la maschera. Quella che senti è paura.' },
  { say: 'liberato', text: 'Da tre anni sorveglio questa piazza. Mia figlia ha imparato a camminare, a parlare, a chiamarmi papà. Io non ho sentito niente. Fino a ora.' }, { wait: 500 },
  { say: 'atzara', text: 'Chi vi ha tolto le emozioni?' },
  { say: 'liberato', text: 'Su Guvernadore, con il suo specchio. Chi ci guarda dentro non prova più niente. All\'inizio sembra un sollievo.' },
  { sound: 'song' }, { look: 'liberato', at: { x: 90, y: 0 } }, { look: 'atzara', at: { x: 90, y: 0 } }, shot(118, 74, 26, 270, 0.26, 1900), { music: 'canzone' }, { wait: 1700 },
  { say: 'atzara', text: 'Senti questa musica? È la stessa che sentivo dalle miniere.' },
  { say: 'liberato', text: 'È la canzone proibita. Il ragazzo che l\'ha scritta si nasconde nei vicoli. Trovalo prima delle guardie, o stanotte sceglieranno lui.' },
  { leave: 'liberato' },
];

const ALLEY_ARRIVE: Scene = [
  { fade: 'nero', ms: 0 }, { foes: false },
  { enter: 'atzara', at: { x: 144, y: 188 } }, { enter: 'bastianu', at: { x: 122, y: 78 }, look: { x: 200, y: 60 } },
  shot(122, 40, 40, 330, 0.24, 0), { music: 'canzone' }, { fade: 'scena', ms: 1200 }, shot(126, 70, 20, 230, 0.32, 3800), { wait: 1500 },
  { narr: 'La canzone aveva tante pause, come se chi la suonava aspettasse una risposta.' },
  { walk: 'atzara', to: { x: 162, y: 92 }, ms: 2200 }, { look: 'atzara', at: { x: 122, y: 84 } }, { sound: 'nota' }, { look: 'bastianu', at: { x: 158, y: 96 } }, { music: null }, shot(140, 80, 17, 195, 0.32, 1300), { wait: 500 },
  { say: 'bastianu', as: 'Un musicista', text: 'Ferma lì! Non avvicinarti! Sono armato... di uno strumento musicale!' },
  { say: 'atzara', text: 'Non sono una guardia. Ho sentito la tua musica fin dalle miniere.' },
  { say: 'bastianu', as: 'Un musicista', text: 'Davvero? E ti è piaciuta?' },
  { say: 'atzara', text: 'Era triste, ma mi ha dato la forza di camminare.' }, { wait: 500 },
  { say: 'bastianu', text: 'Mi chiamo Bastianu. Sono un musicista, e le guardie mi cercano. Che bello, finalmente vedo un viso senza maschera!' },
  { say: 'atzara', text: 'Io sono Atzara. Perché la tua canzone è proibita?' },
  { say: 'bastianu', text: 'Perché ogni verso è un nome che la città ha cancellato. Un nome per ogni festa, un nome per ogni persona scomparsa. Finché continuerò a cantare, non saranno del tutto perdute.' },
  { say: 'bastianu', text: 'L\'ultimo nome è Grazia. Mia sorella. Quando l\'hanno portata via, applaudivo. Avevo una maschera sul volto e non ho nemmeno provato a fermarli.' }, { sound: 'heart' }, { wait: 900 },
  { say: 'bastianu', text: 'Portavo anch\'io la maschera, e non provavo niente. Poi si è rotta, e ho capito che cosa avevo perso.' },
  { when: 'padre', then: [{ say: 'atzara', text: 'Mio padre dorme e non si sveglia più. So che cosa vuol dire aspettare qualcuno che forse non torna.' }], otherwise: [{ say: 'atzara', text: 'Anch\'io voglio salvare una persona. Ma ho perso dei ricordi, e non so più bene chi sia.' }] },
  { say: 'atzara', text: 'Vieni con me. Troveremo tua sorella.' },
  { say: 'bastianu', text: 'Non so usare una spada. A malapena so difendermi da un pubblico scontento.' },
  { say: 'atzara', text: 'Allora tieni viva la musica. Al resto penso io.' },
  { join: 'bastianu' }, { sound: 'ballu' }, { fx: 'boost', at: { x: 122, y: 78 } }, { wait: 700 },
  { title: 'Bastianu', sub: 'Si unisce al viaggio' },
  { sound: 'bells' }, { shake: 2 }, { look: 'bastianu', at: { x: 200, y: 50 } }, { look: 'atzara', at: { x: 200, y: 50 } }, { wait: 700 },
  { say: 'bastianu', text: 'Sento i campanacci delle guardie! Ci hanno scoperti. È colpa mia, ho suonato troppo forte.' },
  { foes: true }, { walk: 'atzara', to: vicoli.start, ms: 1100, along: true }, { walk: 'bastianu', to: { x: vicoli.start.x - 16, y: vicoli.start.y + 6 }, ms: 1200 }, { look: 'atzara', at: { x: 144, y: 0 } },
];

const well = vicoli.echo!;
const ALLEY_ECHO: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false },
  { enter: 'atzara', at: { x: 162, y: 74 }, look: { x: 230, y: 60 } }, { enter: 'bastianu', at: { x: 138, y: 80 }, look: { x: 230, y: 66 } },
  shot(196, 50, 20, 225, 0.3, 0), { music: null }, { fade: 'scena', ms: 500 },
  { sound: 'song' }, { swarm: { x: 162, y: 72 }, to: well, ms: 1500, gold: true }, { wait: 1200 },
  { glow: { x: 236, y: 42 } }, { enter: 'grazia', at: { x: 246, y: 44 }, look: { x: 190, y: 48 }, as: { ghost: true } }, { enter: 'guvernadore', at: { x: 192, y: 38 }, look: { x: 246, y: 42 }, as: { ghost: true } }, { wait: 800 },
  { narr: 'Eco del Passato. Atzara e Bastianu videro una notte di un anno prima, accanto al pozzo.' },
  { say: 'bastianu', text: 'Grazia!' },
  { say: 'atzara', text: 'Non può sentirti. È solo un ricordo del passato.' },
  { say: 'grazia', text: 'Il custode dovrebbe stare sul balcone, davanti a tutti. Perché mi porti sotto terra?' },
  { say: 'guvernadore', text: 'Perché il tuo vero compito è un altro. Resterai qui sotto, a custodire le emozioni che ho tolto alla città.' },
  { say: 'grazia', text: 'Mio fratello verrà a cercarmi. È un po\' lento a capire le cose, ma verrà.' },
  { say: 'guvernadore', text: 'Tuo fratello ti ha applaudito, come tutti gli altri.' }, { sound: 'heart' }, { wait: 800 },
  { swarm: { x: 240, y: 40 }, to: { x: 214, y: 58 }, ms: 1800, gold: true }, { leave: 'grazia' }, { leave: 'guvernadore' }, { glow: null }, { wait: 1500 },
  { say: 'bastianu', text: 'Mi ha chiamato lento. È proprio lei!' }, { wait: 500 },
  { say: 'bastianu', text: 'Grazia è viva! È là sotto, dobbiamo trovarla!' },
];

const ALLEY_CLEAR: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 178, y: 86 }, look: { x: 214, y: 60 } }, { enter: 'bastianu', at: { x: 156, y: 92 }, look: { x: 214, y: 60 } },
  shot(182, 66, 22, 240, 0.3, 0), { music: null }, { fade: 'scena', ms: 500 },
  { sound: 'crash' }, { shake: 2 }, { wait: 700 },
  { say: 'voce', as: 'Una voce dal balcone', text: 'Cittadini. Il nuovo custode è stato scelto.' }, { sound: 'bells' }, { wait: 500 },
  { say: 'voce', as: 'Una voce dal balcone', text: 'È Bastianu, il musicista. Applaudite.' }, { wait: 900 },
  { narr: 'Tutta la città applaudì. Battevano le mani tutti insieme, senza nessuna emozione.' },
  { say: 'bastianu', text: 'Be\', un pubblico così grande non l\'avevo mai avuto.' },
  { say: 'atzara', text: 'Hai paura?' },
  { say: 'bastianu', text: 'Da morire. Ed è la sensazione più bella che provo da anni.' },
  { look: 'atzara', at: { x: 214, y: 56 } }, shot(212, 52, 18, 200, 0.36, 1500), { sound: 'song' }, { wait: 900 },
  { say: 'atzara', text: 'La luce in questo pozzo è uguale a quella del bosco. Sotto la città c\'è un santuario delle Janas.' },
  { say: 'bastianu', text: 'Allora scendiamo noi da Su Guvernadore, prima che venga a prendermi.' },
];

const DOMUS_ARRIVE: Scene = [
  { fade: 'nero', ms: 0 }, { music: null },
  { enter: 'atzara', at: { x: 144, y: 190 } }, { enter: 'bastianu', at: { x: 124, y: 196 } },
  shot(144, -30, 74, 390, 0.12, 0), { fade: 'scena', ms: 1300 }, { music: 'canto' }, shot(144, 40, 40, 350, 0.24, 6500), { wait: 2300 },
  { narr: 'La città era stata costruita sopra un antico santuario delle Janas, per nasconderlo.' },
  { walk: 'atzara', to: { x: 150, y: 140 }, ms: 1600, along: true }, { walk: 'bastianu', to: { x: 124, y: 146 }, ms: 1700 }, shot(138, 118, 20, 235, 0.3, 1600),
  { say: 'bastianu', text: 'Quante maschere! Sono quelle vecchie. Credevo che le bruciassero.' },
  { say: 'atzara', text: 'Ascolta. Dentro ci sono ancora le emozioni delle persone.' },
  { sound: 'swarm' }, { wait: 900 }, { narr: 'Da ogni maschera usciva una voce debole. Qualcuna piangeva, qualcuna rideva.' },
  { say: 'bastianu', text: 'Allora qui c\'è anche la mia.' },
  { say: 'atzara', text: 'E quella di Grazia. Stai dietro di me, e continua a suonare.' },
  { walk: 'atzara', to: santuario.start, ms: 700, along: true }, { walk: 'bastianu', to: { x: santuario.start.x - 16, y: santuario.start.y + 6 }, ms: 700 }, { look: 'atzara', at: { x: 144, y: 0 } },
];

const keepSorrow: Scene = [
  { say: 'atzara', text: 'Ogni giorno vorrei smettere di sentire questo peso. Ma se smettessi di soffrire per lui, cosa mi spingerebbe ancora a cercarlo?' },
  { say: 'guvernadore', text: 'Nessuno. Ma nessuno starà male per lui.' },
  { say: 'atzara', text: 'Proprio per questo il mio dolore me lo tengo.' }, { wait: 400 },
  { remember: 'volti' }, { glow: { x: 122, y: 92 } }, { sound: 'light' }, { fx: 'boost', at: { x: 122, y: 94 } }, { wait: 900 }, { glow: null },
  { say: 'bastianu', text: 'Avete sentito, Eccellenza? Il vostro specchio si è crepato. Che bel suono!' },
];
const giveSorrow: Scene = [
  { say: 'atzara', text: 'Solo per un momento. Sono così stanca di stare male.' },
  { glow: { x: 122, y: 92 } }, { swarm: { x: 122, y: 90 }, to: { x: 178, y: 80 }, ms: 2000, gold: true }, { sound: 'song' }, { wait: 1900 }, { glow: null }, { forget: 'padre' },
  { say: 'atzara', text: 'Oh. Non fa più male. Ma... perché stavamo litigando?' }, { wait: 600 },
  { say: 'bastianu', text: 'No, Atzara! Tu hai un padre! Dorme, e tu hai attraversato mezza isola per salvarlo! Me l\'hai detto tu!' },
  { sound: 'nota' }, { shake: 3 }, { wait: 700 },
  { say: 'atzara', text: 'Un padre? Non ricordo il suo viso. Ma se te lo ricordi tu per me, allora ci credo.' },
  { say: 'guvernadore', text: 'Siete due ribelli. Tutti e due.' },
];

const DOMUS_RISE: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false },
  { enter: 'atzara', at: { x: 122, y: 96 }, look: { x: 180, y: 84 } }, { enter: 'bastianu', at: { x: 98, y: 104 }, look: { x: 180, y: 84 } }, { enter: 'guvernadore', at: { x: 150, y: 36 }, look: { x: 144, y: 0 } },
  shot(144, 48, 32, 310, 0.24, 0), { music: null }, { fade: 'scena', ms: 600 }, { wait: 600 },
  { say: 'guvernadore', as: 'Un uomo dalla maschera d\'oro', text: 'Ecco il nuovo custode. È venuto da solo: che fortuna.' },
  { look: 'guvernadore', at: { x: 122, y: 100 } }, { walk: 'guvernadore', to: { x: 184, y: 76 }, ms: 2400 }, { look: 'guvernadore', at: { x: 122, y: 98 } }, shot(148, 78, 22, 235, 0.28, 1500), { music: 'miniera' },
  { say: 'bastianu', text: 'Dov\'è mia sorella?' },
  { say: 'guvernadore', text: 'In un posto dove non soffre. Prima di me questa città era consumata dall\'odio e dalla gelosia. Io le ho regalato trent\'anni senza violenza. Voi lo chiamate orrore. Io lo chiamo pace.' },
  { say: 'atzara', text: 'Avete messo a tacere anche la gioia.' },
  { say: 'guvernadore', text: 'Ogni pace ha un prezzo. E tu lo conosci, pastora. Ti porti dietro il dolore per tuo padre come fosse l\'ultima cosa che ti resta di lui.' }, { sound: 'heart' }, { wait: 800 },
  { say: 'guvernadore', text: 'Guarda nello specchio. Tuo padre resterà nei tuoi ricordi. Ti toglierò solo il dolore.' }, { sound: 'swarm' }, shot(154, 78, 19, 200, 0.28, 1700), { wait: 700 },
  { choose: 'Che cosa fa Atzara del suo dolore?', options: [
    { label: 'Se lo tiene', note: 'Fa male, ma le dà la forza di salvare suo padre.', then: keepSorrow },
    { label: 'Se lo fa togliere', note: 'Smetterà di soffrire, ma rischia di perdere anche il ricordo di suo padre.', then: giveSorrow },
  ] },
  { sound: 'warn' }, { shake: 3 }, { say: 'guvernadore', text: 'Allora vi toglierò le emozioni con la forza. Silenzio!' },
];

const DOMUS_RISE2: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false },
  { enter: 'atzara', at: { x: 118, y: 94 }, look: { x: 176, y: 80 } }, { enter: 'bastianu', at: { x: 94, y: 104 }, look: { x: 176, y: 80 } }, { enter: 'guvernadore', at: { x: 176, y: 78 }, look: { x: 118, y: 94 } },
  shot(146, 78, 21, 235, 0.28, 0), { music: null }, { fade: 'scena', ms: 500 },
  { say: 'guvernadore', text: 'Non capite. Non sono io che comando. È la maschera che...' },
  { fx: 'break', at: { x: 176, y: 78 } }, { sound: 'break' }, { enter: 'liberato', at: { x: 176, y: 78 }, look: { x: 118, y: 94 } }, { leave: 'guvernadore' }, { swarm: { x: 176, y: 74 }, to: { x: 144, y: 20 }, ms: 1700 }, { wait: 1500 },
  { say: 'liberato', as: 'Il governatore', text: 'Trent\'anni fa è morta mia moglie. Soffrivo troppo. Volevo solo riuscire a dormire una notte.' },
  { say: 'atzara', text: 'E la maschera ti ha tolto il dolore. Ma in cambio ha preso il controllo di te.' },
  { sound: 'crash' }, { shake: 8 }, { look: 'atzara', at: { x: 144, y: 10 } }, { look: 'bastianu', at: { x: 144, y: 10 } }, { look: 'liberato', at: { x: 144, y: 10 } }, shot(144, 20, 48, 330, 0.18, 1600), { sound: 'swarm' }, { fx: 'ombra', at: { x: 144, y: 30 } }, { enter: 'caratza', at: { x: 144, y: 34 } }, { wait: 1300 },
  { title: 'Sa Caratza', sub: 'La maschera che porta gli uomini' }, { music: 'gorru' },
  { say: 'caratza', text: 'Siete voi che mi chiedete di non soffrire più. Io vi accontento.' },
  { fx: 'ombra', at: { x: 90, y: 50 } }, { fx: 'ombra', at: { x: 200, y: 50 } }, { sound: 'wind' }, { wait: 600 },
  { say: 'bastianu', text: 'Atzara, sono tre! No, cinque! Qual è quella vera?' }, shot(130, 74, 24, 260, 0.28, 1500),
  { say: 'atzara', text: 'Gli occhi ci ingannano. Suona la tua canzone, quella con i nomi!' },
  { music: 'canzone' }, { wait: 900 }, { narr: 'Bastianu suonò i nomi, uno per uno. Dietro la maschera, le pietre del santuario cominciarono a cantare con lui.' },
  { prop: 'spenta', on: false }, { prop: 'canto', on: true }, { sound: 'song' }, { glow: { x: 118, y: 90 } }, { swarm: { x: 144, y: 16 }, to: { x: 118, y: 90 }, ms: 2400, gold: true }, { fx: 'luce', at: { x: 118, y: 94 } }, { wait: 1700 },
  { learn: 'verita' }, { title: 'Il Canto della Verità', sub: 'Nuova abilità · Occhi della Verità' },
  { say: 'atzara', text: 'Adesso ti vedo! Ce n\'è una sola vera. E dentro sei vuota.' }, { glow: null },
  { say: 'liberato', as: 'Il governatore', text: 'Non ascoltatela! Vi ingannerà come ha ingannato me!' }, { leave: 'liberato' }, { sound: 'bellow' }, { shake: 6 }, { wait: 500 },
];

const DOMUS_CLEAR: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false },
  { enter: 'atzara', at: { x: 104, y: 84 }, look: { x: 144, y: 30 } }, { enter: 'bastianu', at: { x: 80, y: 92 }, look: { x: 144, y: 30 } }, { enter: 'caratza', at: { x: 144, y: 38 } },
  shot(144, 50, 32, 310, 0.24, 0), { music: null }, { fade: 'scena', ms: 500 },
  { say: 'caratza', text: 'Senza di me soffrirete. Soffrirete per sempre.' },
  { say: 'atzara', text: 'Forse soffriremo. Ma potremo amarci. E ridere. E scegliere. Tu ci avevi tolto tutto questo.' }, { wait: 600 },
  { sound: 'crash' }, { shake: 9 }, { fx: 'break', at: { x: 144, y: 38 } }, { leave: 'caratza' }, { swarm: { x: 144, y: 34 }, to: { x: 60, y: -30 }, ms: 2200, gold: true }, { swarm: { x: 144, y: 34 }, to: { x: 230, y: -30 }, ms: 2200, gold: true }, { wait: 1500 },
  shot(144, -16, 70, 360, 0.14, 3200), { music: 'canto' }, { narr: 'Le maschere si aprirono una dopo l\'altra. Le risate e i pianti rubati tornarono alla gente della città.' },
  { sound: 'heart' }, { wait: 700 }, shot(106, 76, 20, 220, 0.3, 1600),
  { say: 'bastianu', text: 'Grazia non è qui. E non vedo altre porte.' },
  { look: 'atzara', at: { x: 262, y: 20 } }, { sound: 'wind' }, shot(232, 30, 24, 240, 0.3, 1700), { wait: 600 },
  { say: 'atzara', text: 'Bastianu, guarda quel muro a destra. Non fa ombra.' },
  { say: 'bastianu', text: 'E allora? Perché, i muri fanno ombra?' },
  { say: 'atzara', text: 'Quelli veri, sì. Quello è un\'illusione: dietro c\'è un passaggio.' },
];

const FEAST_END: Scene = [
  { fade: 'nero', ms: 500 }, { set: 'piazza', mood: 'alba' }, { foes: false },
  { enter: 'atzara', at: { x: 104, y: 124 }, look: { x: 150, y: 116 } }, { enter: 'bastianu', at: { x: 140, y: 122 }, look: { x: 180, y: 116 } }, { enter: 'grazia', at: { x: 180, y: 116 }, look: { x: 230, y: 100 } }, { enter: 'liberato', at: { x: 212, y: 60 }, look: { x: 144, y: 84 } }, { enter: 'mascherata', at: { x: 84, y: 66 }, look: { x: 144, y: 84 } },
  shot(144, -10, 66, 420, 0.14, 0), shot(144, 102, 20, 240, 0.3, 5600), { music: 'casa' }, { fade: 'scena', ms: 1300 }, { wait: 3300 },
  { narr: 'All\'alba la piazza era piena di gente senza maschera. Qualcuno rideva, molti piangevano. Finalmente si guardavano in faccia.' },
  { shot: { at: { x: 160, y: 108 }, high: 18, far: 195, pitch: 0.3 }, ms: 1600 },
  { say: 'bastianu', text: 'Grazia! Sono io, tuo fratello!' },
  { say: 'grazia', text: 'Mi dispiace, non mi ricordo di te.' }, { wait: 900 },
  { say: 'atzara', text: 'Suonale la tua canzone, Bastianu. Forse la riconosce.' },
  { music: 'canzone' }, { sound: 'ballu' }, { wait: 2400 },
  { look: 'grazia', at: { x: 140, y: 122 } }, { wait: 900 },
  { say: 'grazia', text: 'Quella nota è sbagliata.' },
  { say: 'bastianu', text: 'L\'ho sempre sbagliata. Me lo dicevi ogni sera.' }, { wait: 700 },
  { say: 'grazia', text: 'Quanto ci hai messo a trovarmi! Sei sempre lento, Bastianu.' }, { sound: 'light' }, { glow: { x: 160, y: 116 } }, { walk: 'bastianu', to: { x: 166, y: 118 }, ms: 900 }, { wait: 1400 }, { glow: null },
  { when: 'volti', then: [
    { say: 'grazia', as: 'Grazia', text: 'E tu? Non ti sei fatta togliere il dolore?' },
    { say: 'atzara', text: 'Me l\'hanno chiesto, ma ho detto di no. Soffro per mio padre perché gli voglio bene.' },
  ], otherwise: [
    { say: 'grazia', as: 'Grazia', text: 'E tu? Sembra che ti manchi qualcosa.' },
    { say: 'atzara', text: 'Ho un padre, ma non me lo ricordo più. Lo so solo perché me l\'ha detto Bastianu.' },
    { say: 'bastianu', text: 'E te lo ripeterò ogni mattina, finché non lo svegliamo.' },
  ] },
  { say: 'grazia', text: 'Bastianu, vai con lei. Io resto qui: la gente deve imparare di nuovo a ridere e a piangere, e io posso aiutarla.' },
  { say: 'bastianu', text: 'E adesso dove andiamo?' },
  { sound: 'song' }, { look: 'atzara', at: { x: 104, y: 0 } }, { wait: 900 },
  { say: 'grazia', text: 'Le voci nelle maschere parlavano di un laghetto tra le vigne, oltre i monti. Nella sua acqua si vedono le stelle anche di giorno.' },
  { say: 'atzara', text: 'E di notte?' },
  { say: 'grazia', text: 'Di notte ci vedi le persone che hai perso.' },
  { look: 'bastianu', at: { x: 104, y: 124 } }, shot(144, -20, 80, 440, 0.12, 6000), { sound: 'win' },
  { title: 'Fine del capitolo III', sub: 'La strada continua verso il laghetto tra le vigne' },
  { fade: 'nero', ms: 1200 }, { music: null },
];

// ---- capitolo IV: il laghetto tra le vigne ----

const MOTHER = 'La madre';
const ROWS_ARRIVE: Scene = [
  { fade: 'nero', ms: 0 }, { foes: false }, { music: null },
  { enter: 'atzara', at: { x: 144, y: 192 } }, { enter: 'bastianu', at: { x: 122, y: 198 } }, { enter: 'rosa', at: { x: 170, y: 88 }, look: { x: 144, y: 0 } },
  shot(144, -60, 60, 430, 0.12, 0), { fade: 'scena', ms: 1500 }, { music: 'laghetto' }, shot(144, 40, 34, 340, 0.24, 7000), { wait: 1600 },
  { title: 'Il laghetto tra le vigne', sub: 'Capitolo IV · Il Canto della Compassione' },
  { narr: 'Oltre i monti c\'era una valle dimenticata da tutti. Le viti erano piene d\'uva, ma nessuno l\'aveva raccolta.' },
  { walk: 'atzara', to: { x: 146, y: 122 }, ms: 2000, along: true }, { walk: 'bastianu', to: { x: 122, y: 128 }, ms: 2100 }, shot(146, 104, 20, 235, 0.3, 1700),
  { say: 'bastianu', text: 'L\'uva è matura, ma non si vede nessuno. Non mi piace.' },
  { say: 'atzara', text: 'Guarda, laggiù c\'è una donna.' },
  { look: 'atzara', at: { x: 170, y: 88 } }, { look: 'rosa', at: { x: 146, y: 122 } }, { wait: 500 },
  { say: 'rosa', as: 'Una donna in nero', text: 'Fatemi passare, per favore. La minestra si raffredda, e a lui piace calda.' },
  { say: 'atzara', text: 'A lui chi?' },
  { say: 'rosa', text: 'Ad Antoni, mio marito. È al laghetto. Io mi chiamo Rosa, e ogni sera gli porto la cena.' },
  { say: 'bastianu', text: 'Suo marito lavora fino a tardi.' },
  { say: 'rosa', text: 'Antoni è morto undici anni fa, figlio mio. Ma ogni sera mi aspetta nell\'acqua. E io non ho mai avuto il coraggio di lasciarlo senza cena.' }, { sound: 'wind' }, { wait: 1000 },
  { say: 'atzara', text: 'Tzia Rosa, ci sono altre persone al laghetto?' },
  { say: 'rosa', text: 'Tutto il paese. Un giorno un uomo ha visto nell\'acqua suo figlio morto, ed è rimasto lì. Poi l\'hanno fatto anche gli altri.' },
  { walk: 'rosa', to: { x: 146, y: 30 }, ms: 2600 }, { leave: 'rosa' }, { look: 'bastianu', at: { x: 50, y: 88 } }, { sound: 'swarm' }, shot(110, 96, 22, 250, 0.3, 1500),
  { say: 'bastianu', text: 'Atzara, tra le viti c\'è una donna che lava dei panni. Ma lì non c\'è acqua!' },
  { say: 'atzara', text: 'È una pana. La nonna diceva che sono madri morte di parto. Lavano i vestiti del loro bambino, e non bisogna disturbarle.' },
  { say: 'bastianu', text: 'E se le disturbiamo?' },
  { say: 'atzara', text: 'Si arrabbiano. Ma dobbiamo passare per forza di qui.' },
  { foes: true }, { walk: 'atzara', to: filari.start, ms: 900, along: true }, { walk: 'bastianu', to: { x: filari.start.x - 16, y: filari.start.y + 6 }, ms: 900 }, { look: 'atzara', at: { x: 144, y: 0 } },
];

const ROWS_CLEAR: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 132, y: 100 }, look: { x: 176, y: 94 } }, { enter: 'bastianu', at: { x: 110, y: 106 }, look: { x: 176, y: 94 } }, { enter: 'pana', at: { x: 176, y: 92 }, look: { x: 230, y: 110 } },
  shot(146, 84, 20, 225, 0.3, 0), { music: null }, { fade: 'scena', ms: 500 }, { wait: 500 },
  { say: 'pana', text: 'Stavo contando, e mi hai fatto sbagliare. Adesso devo ricominciare da capo.' },
  { say: 'atzara', text: 'Che cosa stavi contando?' },
  { say: 'pana', text: 'I giorni. Quando avrò finito potrò riposare. Ma nell\'acqua vedo il mio bambino, perdo il conto e ricomincio.' }, { sound: 'heart' }, { wait: 800 },
  { say: 'bastianu', text: 'Non è cattiva.' },
  { say: 'atzara', text: 'No. Vorrebbe andare via, ma qualcosa la trattiene qui.' },
  { swarm: { x: 176, y: 90 }, to: { x: 144, y: -50 }, ms: 2000, gold: true }, { leave: 'pana' }, { look: 'atzara', at: { x: 144, y: 0 } }, { look: 'bastianu', at: { x: 144, y: 0 } }, shot(144, -20, 56, 380, 0.16, 3200), { wait: 1600 },
  { say: 'atzara', text: 'Ecco il laghetto, là in fondo. È giorno, ma nell\'acqua si vedono le stelle.' },
];

const POOL_ARRIVE: Scene = [
  { fade: 'nero', ms: 0 }, { prop: 'notte', on: true }, { prop: 'specchio', on: false }, { foes: false }, { music: null },
  { enter: 'atzara', at: { x: 144, y: 192 } }, { enter: 'bastianu', at: { x: 122, y: 198 } }, { enter: 'rosa', at: { x: 218, y: 104 }, look: { x: 170, y: 80 } },
  shot(144, 62, 4, 200, 0.62, 0), { fade: 'scena', ms: 1600 }, { music: 'laghetto' }, { wait: 1500 },
  { narr: 'Era un piccolo laghetto, scavato dai contadini per bagnare le vigne. L\'acqua era immobile. In cielo c\'era il sole, ma nell\'acqua era notte.' },
  shot(150, 84, 20, 290, 0.32, 3000), { walk: 'atzara', to: { x: 118, y: 114 }, ms: 2300, along: true }, { walk: 'bastianu', to: { x: 92, y: 118 }, ms: 2400 }, { look: 'atzara', at: { x: 164, y: 70 } },
  { say: 'bastianu', text: 'Io nell\'acqua vedo solo me stesso. E sono tutto spettinato.' },
  { say: 'rosa', text: 'Sei fortunato. Vuol dire che le persone che ami sono ancora vive.' }, { wait: 500 },
  shot(146, 84, 14, 200, 0.34, 2000), { sound: 'song' }, { glow: { x: 164, y: 70 } }, { enter: 'madre', at: { x: 164, y: 66 }, look: { x: 118, y: 114 }, as: { ghost: true } }, { wait: 1500 },
  { say: 'madre', text: 'Atzara.' }, { sound: 'heart' }, { wait: 900 },
  { when: 'ninna', then: [{ say: 'atzara', text: 'Conosco questa voce! È mia madre. Da piccola mi cantava la ninna nanna.' }], otherwise: [{ say: 'atzara', text: 'Non ricordo più la tua canzone. Ma so che sei mia madre. Lo sento.' }] },
  { say: 'madre', as: MOTHER, text: 'Come sei cresciuta! Vieni qui da me. Ti spiegherò tutto: chi ero e perché sono andata via.' },
  { say: 'atzara', text: 'Puoi dirmelo anche da lì.' },
  { say: 'madre', as: MOTHER, text: 'Qui non posso dirti niente, amore mio. Scendi. Ancora un passo e saremo di nuovo insieme.' },
  { walk: 'atzara', to: { x: 130, y: 104 }, ms: 1700 }, { say: 'bastianu', text: 'Atzara, fermati! Stai camminando nell\'acqua, e l\'acqua non si muove. È una trappola!' },
  { sound: 'swarm' }, { shake: 3 }, { leave: 'madre' }, { glow: null }, shot(146, 96, 20, 250, 0.3, 1200), { wait: 600 },
  { say: 'rosa', text: 'Ecco, si sono svegliati quelli che sono entrati nell\'acqua! Non vogliono lasciarci andare via.' },
  { leave: 'rosa' }, { foes: true }, { sound: 'warn' }, { walk: 'atzara', to: laghetto.start, ms: 1000, along: true }, { walk: 'bastianu', to: { x: laghetto.start.x - 16, y: laghetto.start.y + 6 }, ms: 1000 }, { look: 'atzara', at: { x: 144, y: 0 } },
];

const POOL_ECHO: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false },
  { enter: 'atzara', at: { x: 210, y: 66 }, look: { x: 250, y: 40 } }, { enter: 'bastianu', at: { x: 188, y: 100 }, look: { x: 250, y: 40 } },
  shot(236, 40, 22, 235, 0.3, 0), { music: null }, { fade: 'scena', ms: 500 },
  { sound: 'song' }, { swarm: { x: 210, y: 64 }, to: laghetto.echo!, ms: 1500, gold: true }, { wait: 1200 },
  { glow: { x: 246, y: 32 } }, { enter: 'madre', at: { x: 234, y: 34 }, look: { x: 272, y: 26 }, as: { ghost: true } }, { enter: 'maimone', at: { x: 276, y: 16 }, look: { x: 236, y: 60 }, as: { ghost: true } }, { wait: 900 },
  { narr: 'Eco del Passato. Atzara vide sua madre sulla riva del laghetto, in una notte d\'inverno di quattordici anni prima.' },
  { say: 'madre', as: MOTHER, text: 'Un giorno mia figlia verrà qui, con questo pendente al collo. Mi cercherà nell\'acqua.' },
  { say: 'maimone', as: 'Una voce di bronzo', text: 'Tutti vengono qui a cercare qualcuno. Io lascio entrare tutti.' },
  { say: 'madre', as: MOTHER, text: 'Lei non farla entrare, ti prego. Mandala via.' },
  { say: 'maimone', as: 'Una voce di bronzo', text: 'E se volesse restare qui con te?' },
  { say: 'madre', as: MOTHER, text: 'Non resterà. Mia figlia è forte, e tu non la conosci.' }, { wait: 700 },
  { say: 'maimone', as: 'Una voce di bronzo', text: 'Tu non sei come gli altri: l\'acqua sa chi sei. A che cosa hai rinunciato, per avere quella bambina?' },
  { sound: 'wind' }, { swarm: { x: 234, y: 32 }, to: { x: 210, y: 64 }, ms: 1800, gold: true }, { leave: 'madre' }, { leave: 'maimone' }, { glow: null }, { wait: 1500 },
  { say: 'atzara', text: 'Mia madre non ha risposto. A che cosa ha rinunciato per me?' },
  { say: 'bastianu', text: 'Non lo so. Ma era sicura che un giorno saresti venuta qui.' },
];

const POOL_CLEAR: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 126, y: 120 }, look: { x: 144, y: 60 } }, { enter: 'bastianu', at: { x: 102, y: 126 }, look: { x: 144, y: 60 } }, { enter: 'rosa', at: { x: 190, y: 114 }, look: { x: 180, y: 60 } },
  shot(148, 88, 18, 240, 0.34, 0), { music: null }, { fade: 'scena', ms: 500 }, { wait: 500 },
  { sound: 'song' }, { enter: 'antoni', at: { x: 158, y: 74 }, look: { x: 190, y: 114 }, as: { ghost: true } }, { wait: 1300 },
  { say: 'rosa', text: 'Eccomi, Antoni! Stasera ti ho portato ceci e finocchietto.' },
  { say: 'antoni', text: 'Rosa, scendi nell\'acqua. Vieni qui con me.' },
  { say: 'rosa', text: 'Me lo chiede ogni sera. E io gli rispondo sempre: domani.' }, { wait: 600 },
  { say: 'atzara', text: 'Sembra che abbia freddo. In undici anni non gli hai mai chiesto se sta bene?' }, { wait: 700 },
  { look: 'rosa', at: { x: 126, y: 120 } }, { say: 'rosa', text: 'No. Ho paura che mi risponda che vuole andare via.' }, { sound: 'heart' }, { wait: 900 },
  { leave: 'antoni' }, { sound: 'crash' }, { shake: 3 }, shot(144, 94, 10, 190, 0.5, 1800), { look: 'atzara', at: { x: 144, y: 90 } }, { look: 'bastianu', at: { x: 144, y: 90 } }, { wait: 1200 },
  { narr: 'Sotto l\'acqua comparve una scala antica, fatta di pietre tagliate alla perfezione.' },
  { say: 'bastianu', text: 'C\'è una scala dentro il laghetto!' },
  { say: 'atzara', text: 'È un pozzo sacro, un antico santuario. Hanno piantato le vigne intorno e se ne sono dimenticati. Scendiamo.' },
  { say: 'rosa', text: 'Se là sotto vedi il mio Antoni, digli che la minestra...' }, { wait: 500 }, { say: 'rosa', text: 'No... non dirgli niente della minestra. Digli soltanto che sono qui. Che ci sono sempre stata.' },
];

const DEEP_ARRIVE: Scene = [
  { fade: 'nero', ms: 0 }, { music: null }, { foes: false },
  { enter: 'atzara', at: { x: 144, y: 192 } }, { enter: 'bastianu', at: { x: 122, y: 198 } },
  shot(144, -40, 70, 380, 0.1, 0), { fade: 'scena', ms: 1400 }, { music: 'laghetto' }, shot(144, 40, 36, 340, 0.24, 6500), { wait: 2400 },
  { narr: 'L\'acqua del laghetto era rimasta sopra di loro, come un soffitto. Sotto c\'era una sala rotonda, con le stelle riflesse sul pavimento.' },
  { walk: 'atzara', to: { x: 146, y: 136 }, ms: 1700, along: true }, { walk: 'bastianu', to: { x: 120, y: 142 }, ms: 1800 }, shot(134, 110, 20, 240, 0.3, 1600),
  { say: 'bastianu', text: 'Guarda, queste sono radici. Le viti bevono l\'acqua di questo pozzo.' },
  { say: 'atzara', text: 'L\'acqua delle anime... Ecco perché nessuno raccoglieva più quell\'uva.' },
  { look: 'atzara', at: { x: 30, y: 30 } }, { look: 'bastianu', at: { x: 30, y: 30 } }, shot(56, 44, 26, 260, 0.26, 2000), { sound: 'swarm' }, { wait: 800 },
  { say: 'voce', as: 'Molte voci', text: 'Non andare via. Resta qui con noi. Resta ancora un po\'.' },
  { say: 'atzara', text: 'Ora capisco. I morti vorrebbero andare in pace, ma non possono, perché i vivi continuano a chiamarli.' },
  { foes: true }, shot(140, 110, 22, 260, 0.3, 1400), { walk: 'atzara', to: pozzo.start, ms: 800, along: true }, { walk: 'bastianu', to: { x: pozzo.start.x - 16, y: pozzo.start.y + 6 }, ms: 800 }, { look: 'atzara', at: { x: 144, y: 0 } },
];

const DEEP_RISE: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false },
  { enter: 'atzara', at: { x: 118, y: 102 }, look: { x: 170, y: 60 } }, { enter: 'bastianu', at: { x: 94, y: 110 }, look: { x: 170, y: 60 } },
  shot(144, 50, 30, 320, 0.24, 0), { music: null }, { fade: 'scena', ms: 600 }, { wait: 500 },
  { sound: 'bells' }, { shake: 4 }, { wait: 700 }, { fx: 'luce', at: { x: 168, y: 60 } }, { sound: 'bellow' }, { enter: 'maimone', at: { x: 168, y: 60 }, look: { x: 118, y: 102 } }, { wait: 1200 },
  { title: 'Su Maimone', sub: 'Il guardiano dell\'acqua' }, { music: 'gorru' },
  { say: 'bastianu', text: 'Quattro occhi e quattro braccia! E io che avevo paura delle maschere!' },
  shot(150, 74, 30, 270, 0.26, 1600), { say: 'maimone', text: 'Hai il pendente. Tua madre mi disse che saresti venuta. Ti aspetto da quattordici anni.' },
  { say: 'atzara', text: 'Lascia libere quelle anime!' },
  { say: 'maimone', text: 'Non sono le mie mani a trattenerle. Sono le voci dei vivi. Ogni sera le chiamano indietro, e ogni sera i morti rispondono. Anche tu hai ascoltato quella voce.' }, { sound: 'heart' }, { wait: 700 },
  { say: 'maimone', text: 'Per liberarle bisogna essere forti e gentili. Combatti con me, e fammi vedere come sei.' },
  { sound: 'warn' }, { shake: 5 }, { wait: 400 },
];

const setFree: Scene = [
  { say: 'atzara', text: 'Libera le anime. Aspettano da tanto tempo. A me basta aver sentito la voce di mia madre.' }, { wait: 500 },
  { say: 'madre', as: MOTHER, text: 'Non vuoi sapere la verità su di me?' },
  { say: 'atzara', text: 'Più di ogni altra cosa. Ma voglio sentirla da mia madre, non da un riflesso che conosce soltanto il mio desiderio.' }, { wait: 500 },
  { remember: 'madre' }, { glow: { x: 122, y: 98 } }, { sound: 'light' }, { fx: 'boost', at: { x: 122, y: 100 } }, { wait: 1000 },
];
const goToHer: Scene = [
  { say: 'atzara', text: 'Bastianu, tieni la mia borsa. Vado da mia madre e torno subito.' },
  { say: 'bastianu', text: 'Chi dice così, di solito, non torna subito!' },
  { walk: 'atzara', to: { x: 140, y: 62 }, ms: 2200 }, { sound: 'swarm' }, shot(144, 58, 16, 185, 0.34, 1600), { say: 'madre', as: MOTHER, text: 'Brava, vieni. Adesso non devi più cercare niente.' },
  { when: 'ninna', then: [{ swarm: { x: 140, y: 60 }, to: { x: 144, y: 30 }, ms: 2000, gold: true }, { forget: 'ninna' }, { wait: 1200 }, { say: 'atzara', text: 'Mamma, cantami la ninna nanna. Non me la ricordo più.' }], otherwise: [{ wait: 600 }, { say: 'atzara', text: 'Mamma, cantami la nostra canzone. Io l\'ho dimenticata.' }] },
  { say: 'madre', as: MOTHER, text: 'Quale canzone, piccola mia?' }, { sound: 'heart' }, { wait: 900 },
  { say: 'bastianu', text: 'Atzara, non è lei! Ascolta la mia musica e torna indietro!' }, { sound: 'ballu' }, { wait: 900 },
  { say: 'atzara', text: 'Mia madre conoscerebbe quella canzone. Tu hai la sua faccia, ma non sei lei.' },
  { walk: 'atzara', to: { x: 118, y: 98 }, ms: 1500 }, { glow: { x: 122, y: 98 } },
  { say: 'atzara', text: 'Lascia andare tutte le anime. Anche quella di mia madre.' },
];

const DEEP_RISE2: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false },
  { enter: 'atzara', at: { x: 118, y: 98 }, look: { x: 180, y: 70 } }, { enter: 'bastianu', at: { x: 94, y: 108 }, look: { x: 180, y: 70 } }, { enter: 'maimone', at: { x: 192, y: 62 }, look: { x: 118, y: 98 } },
  shot(152, 72, 28, 265, 0.26, 0), { music: null }, { fade: 'scena', ms: 500 }, { wait: 500 },
  { say: 'maimone', text: 'Basta così. Sei forte, ma non hai voluto distruggermi. Ora puoi scegliere.' },
  { say: 'atzara', text: 'Che cosa devo scegliere?' },
  { music: 'laghetto' }, { sound: 'song' }, { glow: { x: 146, y: 46 } }, { enter: 'madre', at: { x: 146, y: 42 }, look: { x: 118, y: 98 }, as: { ghost: true } }, shot(140, 66, 20, 225, 0.28, 2200), { wait: 1300 },
  { say: 'maimone', text: 'La porta dell\'acqua si apre una volta sola. Puoi usarla tu, per raggiungere tua madre. Oppure puoi liberare le anime.' },
  { say: 'madre', as: MOTHER, text: 'Vieni da me, Atzara. Ti dirò chi ero. Ti dirò tutto.' }, { sound: 'heart' }, { wait: 900 },
  { choose: 'Per chi apre la porta Atzara?', options: [
    { label: 'Per le anime', note: 'Saranno libere, ma Atzara non saprà la verità su sua madre.', then: setFree },
    { label: 'Per raggiungere sua madre', note: 'Ma l\'acqua, in cambio, vuole sempre un ricordo.', then: goToHer },
  ] },
  { glow: null }, shot(144, 40, 40, 320, 0.2, 1800), { sound: 'crash' }, { shake: 8 }, { music: null }, { look: 'atzara', at: { x: 144, y: 20 } }, { look: 'bastianu', at: { x: 144, y: 20 } },
  { leave: 'madre' }, { fx: 'ombra', at: { x: 146, y: 42 } }, { sound: 'bellow' }, { enter: 'abba', at: { x: 146, y: 42 }, look: { x: 118, y: 98 } }, { wait: 1200 },
  { title: 'S\'Abba Muda', sub: 'L\'acqua che non restituisce nessuno' }, { music: 'gorru' },
  { say: 'maimone', text: 'Ecco chi trattiene le anime: l\'acqua stessa. Per mille anni ha ascoltato i vivi, e ha imparato a imitare le voci dei morti.' },
  { say: 'bastianu', text: 'Ha la faccia di tutte le persone perse, ma non ha la bocca!' },
  shot(130, 74, 22, 235, 0.28, 1500), { say: 'atzara', text: 'Non vuole farci del male. Ha ascoltato la nostra solitudine così a lungo da imparare ad averne paura lei stessa.' },
  { prop: 'spenta', on: false }, { prop: 'canto', on: true }, { sound: 'song' }, { glow: { x: 118, y: 94 } }, { swarm: { x: 92, y: 24 }, to: { x: 118, y: 94 }, ms: 2400, gold: true }, { fx: 'luce', at: { x: 118, y: 98 } }, { wait: 1800 },
  { learn: 'compassione' }, { title: 'Il Canto della Compassione', sub: 'Nuova abilità · Luce Gentile' },
  { say: 'atzara', text: 'Questa luce non fa del male. Calma i nemici e li lascia andare in pace.' }, { glow: null }, { leave: 'maimone' }, { sound: 'warn' }, { shake: 6 }, { wait: 400 },
];

const DEEP_CLEAR: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false },
  { enter: 'atzara', at: { x: 122, y: 92 }, look: { x: 146, y: 46 } }, { enter: 'bastianu', at: { x: 96, y: 104 }, look: { x: 146, y: 46 } }, { enter: 'abba', at: { x: 162, y: 46 }, look: { x: 122, y: 92 } },
  shot(140, 60, 28, 280, 0.24, 0), { music: null }, { fade: 'scena', ms: 600 }, { wait: 600 },
  { narr: 'L\'acqua lasciò andare le anime. Non sembrava sconfitta. Sembrava stanca, e finalmente poteva riposare.' },
  { sound: 'light' }, { fx: 'luce', at: { x: 162, y: 46 } }, { leave: 'abba' }, { swarm: { x: 146, y: 40 }, to: { x: 146, y: -60 }, ms: 2400, gold: true }, { wait: 1500 },
  { music: 'casa' }, { glow: { x: 146, y: 50 } }, { enter: 'madre', at: { x: 146, y: 48 }, look: { x: 122, y: 92 }, as: { ghost: true } }, shot(136, 68, 18, 200, 0.28, 2400), { wait: 1500 },
  { narr: 'Rimase una sola luce, con il viso della madre. Questa volta non chiese ad Atzara di avvicinarsi.' },
  { say: 'atzara', text: 'Mamma? Questa volta sei davvero tu?' }, { wait: 900 },
  { say: 'madre', as: MOTHER, text: 'Non cercarmi dove finisce la vita. Cercami dove comincia.' }, { sound: 'heart' }, { wait: 1100 },
  { swarm: { x: 146, y: 44 }, to: { x: 144, y: -50 }, ms: 2600, gold: true }, { leave: 'madre' }, { glow: null }, { wait: 2000 },
  { say: 'bastianu', text: '"Dove comincia la vita." Che posto sarà?' },
  { say: 'atzara', text: 'Non lo so ancora. Ma lo troveremo.' },
  { look: 'atzara', at: { x: 30, y: 30 } }, { look: 'bastianu', at: { x: 30, y: 30 } }, shot(56, 44, 26, 260, 0.26, 1900), { sound: 'swarm' }, { wait: 700 },
  { say: 'bastianu', text: 'Guarda, davanti all\'uscita ci sono ancora delle anime. Non hanno capito che sono libere.' },
  { say: 'atzara', text: 'Non dobbiamo combatterle. Usiamo la luce per salutarle.' },
];

const POOL_END: Scene = [
  { fade: 'nero', ms: 500 }, { set: 'laghetto', mood: 'tramonto' }, { foes: false }, { prop: 'notte', on: false }, { prop: 'specchio', on: true },
  { enter: 'atzara', at: { x: 122, y: 122 }, look: { x: 180, y: 110 } }, { enter: 'bastianu', at: { x: 98, y: 128 }, look: { x: 180, y: 110 } }, { enter: 'rosa', at: { x: 184, y: 112 }, look: { x: 178, y: 60 } },
  shot(144, -20, 60, 400, 0.14, 0), shot(150, 90, 18, 245, 0.32, 5600), { music: 'casa' }, { fade: 'scena', ms: 1300 }, { wait: 3300 },
  { narr: 'Quando uscirono dal pozzo era sera. Adesso nel laghetto si vedeva il tramonto, come in tutti gli altri.' },
  { say: 'rosa', text: 'Ho visto Antoni uscire dall\'acqua, come una piccola luce. Si è fermato qui, vicino alla sua sedia.' }, { sound: 'song' },
  { glow: { x: 210, y: 104 } }, { enter: 'antoni', at: { x: 212, y: 100 }, look: { x: 184, y: 112 }, as: { ghost: true } }, { look: 'rosa', at: { x: 212, y: 100 } }, shot(186, 94, 17, 190, 0.3, 1900), { wait: 1200 },
  { say: 'antoni', text: 'La tua minestra era buona, Rosa. È sempre stata buona.' },
  { say: 'rosa', text: 'Ti ho tenuto in quell\'acqua fredda per undici anni. Perdonami, Antoni.' },
  { say: 'antoni', text: 'Mi hai fatto compagnia in ogni inverno, Rosa. Adesso lasciami andare. E da domani siediti a tavola prima che la minestra si raffreddi.' }, { wait: 700 },
  { say: 'rosa', text: 'Adesso vai, Antoni. Vai in pace.' }, { sound: 'light' },
  { swarm: { x: 212, y: 98 }, to: { x: 230, y: -60 }, ms: 2600, gold: true }, { leave: 'antoni' }, { glow: null }, { wait: 2200 },
  shot(142, 100, 18, 225, 0.32, 1700), { look: 'rosa', at: { x: 122, y: 122 } },
  { say: 'rosa', text: 'Domani raccogliamo l\'uva, finalmente. Sarà dolcissima. E tu, ragazza, hai trovato tua madre?' },
  { when: 'madre', then: [{ say: 'atzara', text: 'Ho sentito la sua voce. Adesso non la dimenticherò più.' }], otherwise: [{ say: 'atzara', text: 'No. E per cercarla ho perso il ricordo della sua canzone.' }, { say: 'bastianu', text: 'Allora ne scriveremo una nuova insieme. Sono un musicista, è il mio lavoro!' }] },
  { say: 'bastianu', text: 'Che silenzio! Non c\'è un filo di vento.' },
  { look: 'rosa', at: { x: 40, y: 60 } }, { say: 'rosa', text: 'È così da ieri. Mio nipote vive sulla costa. Dice che in mare c\'è un\'isola senza vento: le barche che ci arrivano non possono più ripartire.' },
  { sound: 'song' }, { look: 'atzara', at: { x: 144, y: 0 } }, { look: 'bastianu', at: { x: 144, y: 0 } }, { wait: 900 },
  { say: 'atzara', text: '"Dove comincia la vita"... La nonna diceva che la vita è cominciata nel mare. Dobbiamo andare su quell\'isola!' },
  { say: 'bastianu', text: 'Io però in barca sto male. Te lo dico adesso, così dopo non ti arrabbi.' },
  shot(144, -30, 76, 430, 0.12, 6000), { sound: 'win' },
  { title: 'Fine del capitolo IV', sub: 'La strada continua verso l\'isola senza vento' },
  { fade: 'nero', ms: 1200 }, { music: null },
];

// ---- Capitolo V: l'isola senza vento ----

const CHILD = 'Una bambina', FISHER = 'Un vecchio pescatore', FAR = 'Una voce lontana';
const PORT_ARRIVE: Scene = [
  { fade: 'nero', ms: 0 }, { prop: 'ferme', on: true }, { prop: 'gonfie', on: false }, { prop: 'aquilone', on: false }, { foes: false }, { music: null },
  { enter: 'atzara', at: { x: 144, y: 58 }, look: { x: 144, y: 0 } }, { enter: 'bastianu', at: { x: 122, y: 62 }, look: { x: 144, y: 0 } },
  { enter: 'mariedda', at: { x: 196, y: 92 }, look: { x: 150, y: 80 } }, { enter: 'barore', at: { x: 226, y: 98 }, look: { x: 160, y: 80 } },
  shot(144, -50, 46, 430, 0.12, 0), { fade: 'scena', ms: 1600 }, { music: 'isola' }, shot(146, 20, 30, 330, 0.2, 6500), { wait: 2200 },
  { title: 'L\'isola senza vento', sub: 'Capitolo V · Il Canto della Libertà' },
  { narr: 'Il nipote di Tzia Rosa li portò in barca fino all\'isola. Vicino al porto il vento sparì all\'improvviso, e dovettero remare per tre ore.' },
  shot(166, 72, 18, 225, 0.32, 2400), { walk: 'atzara', to: { x: 148, y: 88 }, ms: 1400, along: true }, { walk: 'bastianu', to: { x: 122, y: 94 }, ms: 1500 }, { look: 'atzara', at: { x: 196, y: 92 } }, { look: 'bastianu', at: { x: 196, y: 92 } },
  { say: 'bastianu', text: 'Non salirò mai più su una barca. Mai più in tutta la mia vita.' },
  { say: 'mariedda', as: CHILD, text: 'Allora resterai qui per sempre. Da quest\'isola le barche non partono più.' },
  { say: 'atzara', text: 'Perché non partono più?' },
  { say: 'barore', as: FISHER, text: 'Perché manca il vento, da un mese. Abbiamo provato a remare, ma la corrente ci riporta sempre qui. Io sono Barore, e questa è mia nipote Mariedda.' },
  { say: 'mariedda', text: 'Anche il mio aquilone non vola più. Io corro, corro, e lui cade.' }, { wait: 500 },
  { look: 'atzara', at: { x: 230, y: -20 } }, { look: 'bastianu', at: { x: 230, y: -20 } }, shot(196, 6, 52, 300, 0.12, 2600), { wait: 1600 },
  { say: 'atzara', text: 'Che cosa sono quei fili bianchi attaccati alle barche?' },
  { say: 'barore', text: 'Sono i fili di Sa Filonzana, una vecchia che vive in una grotta dall\'altra parte dell\'isola. Lei fila la vita delle persone: ogni filo è una vita. Quando lo taglia, quella persona muore.' }, { sound: 'heart' }, { wait: 700 },
  shot(170, 78, 18, 215, 0.32, 1800), { look: 'atzara', at: { x: 226, y: 98 } }, { look: 'bastianu', at: { x: 226, y: 98 } },
  { say: 'bastianu', text: 'È una storia per spaventare i bambini, vero?' },
  { say: 'barore', text: 'Lo pensavo anch\'io. Poi sono arrivate le pupias, le sue bambole di filo. Se qualcuno prova a partire, loro lo riportano indietro.' },
  { sound: 'swarm' }, { shake: 2 }, { look: 'mariedda', at: { x: 40, y: 100 } }, { say: 'mariedda', text: 'Eccole! Stanno arrivando!' },
  { leave: 'mariedda' }, { leave: 'barore' }, { foes: true }, { sound: 'warn' }, shot(144, 96, 22, 260, 0.3, 1400),
  { walk: 'atzara', to: porto.start, ms: 1000, along: true }, { walk: 'bastianu', to: { x: porto.start.x - 16, y: porto.start.y + 6 }, ms: 1000 }, { look: 'atzara', at: { x: 144, y: 0 } },
];

const PORT_CLEAR: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 134, y: 98 }, look: { x: 190, y: 92 } }, { enter: 'bastianu', at: { x: 110, y: 104 }, look: { x: 190, y: 92 } }, { enter: 'mariedda', at: { x: 180, y: 92 }, look: { x: 134, y: 98 } }, { enter: 'barore', at: { x: 208, y: 96 }, look: { x: 134, y: 98 } },
  shot(158, 82, 19, 225, 0.32, 0), { music: 'isola' }, { fade: 'scena', ms: 500 }, { wait: 500 },
  { say: 'bastianu', text: 'Dentro non c\'era nessuno. Erano fatte solo di filo.' },
  { say: 'atzara', text: 'Tziu Barore, perché Sa Filonzana ha fermato il vento?' },
  { say: 'barore', text: 'Non lo sa nessuno. Prima non faceva male a nessuno. Noi le portavamo la lana, e lei ci diceva che tempo avrebbe fatto in mare.' },
  { say: 'atzara', text: 'Allora vado a chiederglielo. Dov\'è la sua grotta?' },
  { say: 'barore', text: 'Oltre la torre c\'è la spiaggia delle vele. La grotta è lì, in mezzo agli scogli. Ma se ti dice quando morirai, tu non ascoltarla.' }, { wait: 500 },
  { look: 'mariedda', at: { x: 134, y: 98 } }, { say: 'mariedda', text: 'Se torna il vento, mi aiuti a far volare l\'aquilone?' },
  { say: 'atzara', text: 'Te lo prometto. Tu tienilo pronto.' },
  { look: 'atzara', at: { x: 270, y: 10 } }, { look: 'bastianu', at: { x: 270, y: 10 } }, shot(220, 30, 30, 300, 0.22, 2400), { wait: 1200 },
];

const SHORE_ARRIVE: Scene = [
  { fade: 'nero', ms: 0 }, { foes: false }, { music: null },
  { enter: 'atzara', at: { x: 144, y: 192 } }, { enter: 'bastianu', at: { x: 122, y: 198 } },
  shot(144, -10, 52, 400, 0.14, 0), { fade: 'scena', ms: 1500 }, { music: 'isola' }, shot(144, 50, 30, 330, 0.24, 6000), { wait: 1800 },
  { narr: 'Sulla spiaggia c\'erano decine di barche ferme. Dagli alberi partivano lunghi fili bianchi, che entravano tutti nella stessa grotta.' },
  { walk: 'atzara', to: { x: 146, y: 126 }, ms: 1900, along: true }, { walk: 'bastianu', to: { x: 120, y: 132 }, ms: 2000 }, shot(136, 104, 20, 235, 0.3, 1600),
  { say: 'bastianu', text: 'Non sono rotte. Sono solo ferme, come se dormissero.' },
  { look: 'atzara', at: { x: 120, y: 132 } }, { say: 'atzara', text: 'Bastianu, non muoverti. Hai un filo attaccato alla giacca.' },
  { look: 'bastianu', at: { x: 146, y: 126 } }, { say: 'bastianu', text: 'Toglilo! Toglilo subito!' }, { sound: 'pick' }, { fx: 'filo', at: { x: 120, y: 130 } }, { wait: 800 },
  { sound: 'swarm' }, { look: 'atzara', at: { x: 144, y: 0 } }, { look: 'bastianu', at: { x: 144, y: 0 } }, shot(144, 10, 26, 250, 0.22, 2400), { wait: 900 },
  { say: 'voce', as: FAR, text: 'Benvenuta, Atzara. Sapevo che saresti arrivata oggi. So anche che tornerai indietro.' },
  { say: 'atzara', text: 'Allora si sbaglia. Io non torno indietro.' },
  { foes: true }, { sound: 'warn' }, shot(142, 110, 22, 260, 0.3, 1400), { walk: 'atzara', to: spiaggia.start, ms: 900, along: true }, { walk: 'bastianu', to: { x: spiaggia.start.x - 16, y: spiaggia.start.y + 6 }, ms: 900 }, { look: 'atzara', at: { x: 144, y: 0 } },
];

const SHORE_ECHO: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false },
  { enter: 'atzara', at: { x: 192, y: 92 }, look: { x: 250, y: 72 } }, { enter: 'bastianu', at: { x: 170, y: 100 }, look: { x: 250, y: 72 } },
  shot(220, 74, 20, 225, 0.3, 0), { music: null }, { fade: 'scena', ms: 500 },
  { sound: 'song' }, { swarm: { x: 192, y: 90 }, to: spiaggia.echo!, ms: 1500, gold: true }, { wait: 1200 },
  { glow: { x: 246, y: 72 } }, { enter: 'madre', at: { x: 232, y: 78 }, look: { x: 268, y: 72 }, as: { ghost: true } }, { enter: 'filonzana', at: { x: 262, y: 70 }, look: { x: 232, y: 78 }, as: { ghost: true } }, { wait: 900 },
  { narr: 'Eco del Passato. Atzara vide sua madre sulla spiaggia, pochi mesi prima della sua nascita. Parlava con una vecchia che filava.' },
  { say: 'madre', as: MOTHER, text: 'Tu vedi il destino di tutti. Dimmi solo questo: mia figlia sarà felice?' },
  { say: 'filonzana', text: 'Non lo so. Vedo il filo di ogni persona, dall\'inizio alla fine. Ma il filo di tua figlia cambia sempre direzione, e non riesco a leggerlo.' }, { wait: 600 },
  { say: 'madre', as: MOTHER, text: 'Allora sarà lei a decidere la sua vita. È la notizia più bella che potevi darmi.' },
  { say: 'filonzana', text: 'A me invece fa paura.' }, { sound: 'wind' }, { wait: 700 },
  { swarm: { x: 232, y: 74 }, to: { x: 192, y: 90 }, ms: 1800, gold: true }, { leave: 'madre' }, { leave: 'filonzana' }, { glow: null }, { wait: 1500 },
  { say: 'bastianu', text: 'Hai sentito? Non riesce a vedere il tuo futuro. Allora prima mentiva: non sa se tornerai indietro.' },
  { say: 'atzara', text: 'Mia madre era contenta di questo. Voleva che fossi io a scegliere.' },
];

const SHORE_CLEAR: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 150, y: 74 }, look: { x: 144, y: 0 } }, { enter: 'bastianu', at: { x: 124, y: 82 }, look: { x: 144, y: 0 } },
  shot(142, 50, 22, 250, 0.26, 0), { music: 'isola' }, { fade: 'scena', ms: 500 }, { wait: 600 },
  { say: 'bastianu', text: 'Atzara, e se avesse ragione lei? Se fosse già tutto deciso?' },
  { look: 'atzara', at: { x: 124, y: 82 } }, { say: 'atzara', text: 'Allora era già deciso anche che io venissi qui a fermarla.' }, { wait: 500 },
  { look: 'bastianu', at: { x: 150, y: 74 } }, { say: 'bastianu', text: 'Bella risposta! Me la scrivo, così la metto in una canzone.' },
  { look: 'atzara', at: { x: 144, y: 0 } }, { say: 'atzara', text: 'Entriamo. E attento a non toccare i fili: ognuno può essere la vita di qualcuno.' },
];

const LOOM_ARRIVE: Scene = [
  { fade: 'nero', ms: 0 }, { prop: 'telaio', on: true }, { prop: 'rottame', on: false }, { prop: 'spenta', on: true }, { prop: 'canto', on: false }, { foes: false }, { music: null },
  { enter: 'atzara', at: { x: 144, y: 192 } }, { enter: 'bastianu', at: { x: 122, y: 198 } },
  shot(144, -30, 62, 330, 0.1, 0), { fade: 'scena', ms: 1500 }, { music: 'isola' }, shot(144, 30, 38, 330, 0.22, 6500), { wait: 2400 },
  { narr: 'Nella grotta c\'erano migliaia di fili tesi, dal pavimento al soffitto. In fondo c\'era un telaio enorme, che si muoveva da solo.' },
  { walk: 'atzara', to: { x: 146, y: 136 }, ms: 1700, along: true }, { walk: 'bastianu', to: { x: 120, y: 142 }, ms: 1800 }, shot(134, 110, 20, 240, 0.3, 1600),
  { say: 'bastianu', text: 'Quanti fili! Ognuno è una persona?' },
  { say: 'atzara', text: 'Sì. Guarda questi, vicini tra loro: sembrano una famiglia.' }, { wait: 500 },
  { look: 'atzara', at: { x: 144, y: 0 } }, { look: 'bastianu', at: { x: 144, y: 0 } }, { sound: 'swarm' }, { wait: 500 },
  { say: 'voce', as: FAR, text: 'Non toccate niente. Le mie pupias vi accompagneranno fuori.' },
  { say: 'atzara', text: 'Prima dobbiamo parlare del vento.' },
  { foes: true }, { sound: 'warn' }, shot(140, 110, 22, 260, 0.3, 1400), { walk: 'atzara', to: grotta.start, ms: 800, along: true }, { walk: 'bastianu', to: { x: grotta.start.x - 16, y: grotta.start.y + 6 }, ms: 800 }, { look: 'atzara', at: { x: 144, y: 0 } },
];

const LOOM_RISE: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false },
  { enter: 'atzara', at: { x: 118, y: 102 }, look: { x: 170, y: 62 } }, { enter: 'bastianu', at: { x: 94, y: 110 }, look: { x: 170, y: 62 } }, { enter: 'filonzana', at: { x: 172, y: 62 }, look: { x: 144, y: 0 } },
  shot(144, 44, 34, 320, 0.22, 0), { music: null }, { fade: 'scena', ms: 600 }, { wait: 900 }, { look: 'filonzana', at: { x: 118, y: 102 } }, { sound: 'bells' }, { wait: 700 },
  { title: 'Sa Filonzana', sub: 'La vecchia che fila il destino' }, { music: 'gorru' }, shot(144, 74, 24, 250, 0.26, 1600),
  { say: 'atzara', text: 'Sull\'isola le persone sono prigioniere. Perché ha fermato il vento?' },
  { say: 'filonzana', text: 'Perché ho visto dove conducono i loro fili. Tutti, senza eccezione, finivano nell\'Ombra. Ho fermato il vento, le barche, il tempo. Se il domani non arriva, nessuno può morire domani.' },
  { say: 'atzara', text: 'Hai salvato i loro giorni togliendo loro la possibilità di viverli.' },
  { say: 'filonzana', text: 'Tu non capisci, perché non hai visto. Adesso ti faccio vedere tre cose che succederanno.' }, { sound: 'song' }, { fx: 'filo', at: { x: 118, y: 100 } }, { wait: 900 },
  // prima visione: il villaggio
  { fade: 'nero', ms: 700 }, { leave: 'atzara' }, { leave: 'bastianu' }, { leave: 'filonzana' }, { music: null },
  { set: 'villaggio', mood: 'rossa' }, { foes: false }, { prop: 'nera', on: true }, { prop: 'getti', on: false }, { prop: 'rovina', on: true }, { glow: { x: 60, y: 40 }, fire: true },
  shot(144, 30, 44, 400, 0.22, 0), shot(144, 70, 26, 300, 0.28, 7000), { sound: 'wind' }, { fade: 'scena', ms: 900 }, { wait: 900 },
  { fx: 'ombra', at: { x: 110, y: 90 } }, { fx: 'ombra', at: { x: 196, y: 110 } }, { narr: 'La prima visione: Arcu de Luna distrutta dall\'Ombra. Le case erano vuote, e non era rimasto nessuno.' }, { glow: null },
  // seconda visione: Bastianu
  { fade: 'nero', ms: 700 }, { set: 'vigna', mood: 'rossa' }, { foes: false },
  { enter: 'bastianu', at: { x: 158, y: 104 }, as: { lying: true } }, { enter: 'atzara', at: { x: 106, y: 92 }, look: { x: 158, y: 104 } }, shot(138, 86, 14, 190, 0.38, 0), { fade: 'scena', ms: 900 }, { sound: 'heart' }, { wait: 900 },
  { narr: 'La seconda visione: Bastianu era a terra e non si muoveva. Si era messo davanti ad Atzara per proteggerla.' },
  { fade: 'nero', ms: 700 }, { leave: 'bastianu' }, { leave: 'atzara' },
  // terza visione: dimenticata
  { set: 'villaggio', mood: 'alba' }, { foes: false }, { prop: 'nera', on: false }, { prop: 'getti', on: true }, { prop: 'rovina', on: false },
  { enter: 'atzara', at: { x: 116, y: 112 }, look: { x: 190, y: 100 } }, { enter: 'padre', at: { x: 186, y: 98 }, look: { x: 116, y: 112 } }, { enter: 'elene', at: { x: 208, y: 96 }, look: { x: 116, y: 112 } }, shot(158, 88, 18, 220, 0.32, 0), { fade: 'scena', ms: 900 }, { wait: 700 },
  { narr: 'La terza visione: il villaggio era salvo. Atzara non invecchiava più, e viveva per sempre.' },
  { say: 'padre', text: 'Chi è quella ragazza? Mi guarda come se mi conoscesse.' },
  { say: 'elene', text: 'Non lo so. Non l\'ho mai vista.' }, { sound: 'heart' }, { wait: 1000 },
  { fade: 'nero', ms: 700 }, { leave: 'atzara' }, { leave: 'padre' }, { leave: 'elene' },
  { set: 'grotta' }, { foes: false }, { prop: 'telaio', on: true }, { prop: 'rottame', on: false }, { prop: 'spenta', on: true }, { prop: 'canto', on: false },
  { enter: 'atzara', at: { x: 118, y: 102 }, look: { x: 172, y: 62 } }, { enter: 'bastianu', at: { x: 94, y: 110 }, look: { x: 118, y: 102 } }, { enter: 'filonzana', at: { x: 172, y: 62 }, look: { x: 118, y: 102 } },
  shot(140, 78, 20, 225, 0.28, 0), { fade: 'scena', ms: 700 }, { wait: 500 },
  { say: 'bastianu', text: 'Atzara, sei pallida. Che cosa hai visto?' },
  { say: 'filonzana', text: 'Ha visto la verità. Il futuro è già scritto. Torna a casa, ragazza, e resta con tuo padre finché puoi.' }, { wait: 500 },
  { say: 'atzara', text: 'No. Io non ci credo. Il futuro lo decidiamo noi.' }, { music: 'gorru' },
  { say: 'filonzana', text: 'L\'hanno detto in tanti. Ho ancora qui i loro fili, tagliati.' }, { sound: 'warn' }, { shake: 5 }, { wait: 400 },
];

const keepFuture: Scene = [
  { say: 'atzara', text: 'No. Il suo futuro non mi appartiene. Non posso rubargli una scelta per risparmiarmi la paura di perderlo.' }, { wait: 500 },
  { look: 'bastianu', at: { x: 118, y: 98 } }, { say: 'bastianu', text: 'Grazie. Se un giorno mi metterò davanti a te, sarà perché l\'ho scelto io.' }, { wait: 400 },
  { remember: 'amico' }, { glow: { x: 110, y: 100 } }, { sound: 'light' }, { fx: 'boost', at: { x: 118, y: 98 } }, { wait: 1000 }, { glow: null },
];
const cutFuture: Scene = [
  { say: 'atzara', text: 'Lo tagli, per favore. Non voglio che muoia per colpa mia.' },
  { say: 'bastianu', text: 'Aspetta! Quello è il mio filo. Non mi hai nemmeno chiesto che cosa ne penso!' },
  { sound: 'pick' }, { fx: 'break', at: { x: 192, y: 64 } }, { wait: 800 },
  { when: 'fuoco', then: [{ swarm: { x: 118, y: 96 }, to: { x: 144, y: 14 }, ms: 2000, gold: true }, { forget: 'fuoco' }, { wait: 1300 }, { say: 'atzara', text: 'La nonna mi raccontava delle storie, la sera. Dove eravamo? Non me lo ricordo più.' }], otherwise: [{ wait: 600 }, { say: 'filonzana', text: 'Il ricordo che volevo l\'hai già perso, ragazza. Il telaio non prende niente.' }] },
  { say: 'filonzana', text: 'Il filo è tagliato. Ma guarda: ne sta già crescendo un altro.' }, { wait: 500 },
];

const LOOM_RISE2: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false },
  { enter: 'atzara', at: { x: 118, y: 98 }, look: { x: 192, y: 66 } }, { enter: 'bastianu', at: { x: 94, y: 108 }, look: { x: 192, y: 66 } }, { enter: 'filonzana', at: { x: 192, y: 64 }, look: { x: 118, y: 98 } },
  shot(150, 74, 24, 250, 0.26, 0), { music: null }, { fade: 'scena', ms: 500 }, { wait: 500 },
  { say: 'filonzana', text: 'Mi hai battuta. Questo sul telaio non c\'era.' },
  { say: 'atzara', text: 'Allora vede che può sbagliare anche lei?' }, { wait: 500 },
  { say: 'filonzana', text: 'Forse. Hai visto morire il tuo amico. Io posso tagliare quel pezzo di futuro. Il telaio, in cambio, vuole un tuo ricordo.' }, { sound: 'heart' }, { wait: 800 },
  { choose: 'Atzara fa tagliare il futuro di Bastianu?', options: [
    { label: 'No, non accetta', note: 'Bastianu deciderà da solo, ma quella visione può ancora avverarsi.', then: keepFuture },
    { label: 'Sì, accetta', note: 'Quella visione sparisce, ma Atzara può perdere il ricordo delle storie della nonna.', then: cutFuture },
  ] },
  { sound: 'crash' }, { shake: 7 }, { look: 'atzara', at: { x: 144, y: 10 } }, { look: 'bastianu', at: { x: 144, y: 10 } }, { look: 'filonzana', at: { x: 144, y: 10 } }, shot(144, 26, 40, 310, 0.2, 1700), { wait: 1000 },
  { say: 'filonzana', text: 'Il telaio si muove da solo! Fermati! Sono io che ti comando!' },
  { sound: 'bellow' }, { fx: 'ombra', at: { x: 146, y: 46 } }, { enter: 'telargiu', at: { x: 146, y: 44 }, look: { x: 136, y: 98 } }, { prop: 'telaio', on: false }, { wait: 1200 },
  { title: 'Su Telargiu', sub: 'Il telaio che scrive il futuro' }, { music: 'gorru' },
  { say: 'filonzana', text: 'È l\'Ombra. È entrata nel telaio, e mi ha mostrato solo il futuro che voleva lei. Io le ho creduto.' },
  { say: 'bastianu', text: 'Quindi le tre visioni potrebbero essere false!' },
  shot(130, 74, 22, 235, 0.28, 1500), { say: 'atzara', text: 'Vere o false, possiamo cambiarle. Rompiamo quel telaio!' },
  { prop: 'spenta', on: false }, { prop: 'canto', on: true }, { sound: 'song' }, { glow: { x: 118, y: 94 } }, { swarm: { x: 70, y: 16 }, to: { x: 118, y: 94 }, ms: 2400, gold: true }, { fx: 'filo', at: { x: 118, y: 98 } }, { wait: 1800 },
  { narr: 'Un filo d\'oro si staccò dagli altri e si legò da solo al polso di Atzara.' },
  { learn: 'liberta' }, { title: 'Il Canto della Libertà', sub: 'Nuova abilità · Filo del Destino' },
  { say: 'atzara', text: 'Vedo le mosse del telaio prima che le faccia. Per un attimo vedo il futuro!' }, { glow: null }, { leave: 'filonzana' }, { sound: 'warn' }, { shake: 6 }, { wait: 400 },
];

const LOOM_CLEAR: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false }, { prop: 'telaio', on: false }, { prop: 'rottame', on: false }, { enter: 'telargiu', at: { x: 144, y: 34 }, look: { x: 136, y: 98 } },
  { enter: 'atzara', at: { x: 122, y: 92 }, look: { x: 144, y: 10 } }, { enter: 'bastianu', at: { x: 96, y: 104 }, look: { x: 144, y: 10 } }, { enter: 'filonzana', at: { x: 184, y: 78 }, look: { x: 144, y: 10 } },
  shot(142, 40, 36, 300, 0.22, 0), { music: null }, { fade: 'scena', ms: 600 }, { wait: 800 },
  { sound: 'crash' }, { shake: 9 }, { fx: 'break', at: { x: 144, y: 34 } }, { leave: 'telargiu' }, { prop: 'rottame', on: true }, { swarm: { x: 144, y: 16 }, to: { x: 144, y: -60 }, ms: 2400, gold: true }, { wait: 1500 },
  { sound: 'wind' }, { fx: 'vento', at: { x: 144, y: 60 } }, { narr: 'Il telaio si spezzò. Dopo un mese, nella grotta entrò di nuovo il vento.' }, { music: 'casa' },
  shot(148, 74, 20, 230, 0.28, 2000), { look: 'atzara', at: { x: 184, y: 78 } }, { look: 'bastianu', at: { x: 184, y: 78 } }, { look: 'filonzana', at: { x: 122, y: 92 } },
  { say: 'filonzana', text: 'Per la prima volta da secoli, il domani mi è sconosciuto.' },
  { say: 'atzara', text: 'Ha paura?' },
  { say: 'filonzana', text: 'Moltissima. Ma il vento porta il sale del mare fin qui. Avevo dimenticato quanto fosse bello non sapere.' }, { wait: 600 },
  { say: 'atzara', text: 'Il filo che ho al polso non si toglie.' },
  { say: 'filonzana', text: 'Resterà con te. Ogni tanto ti mostrerà un momento del futuro. Ma ricorda: quello che vedi può ancora cambiare.' }, { sound: 'heart' }, { wait: 700 },
  { look: 'atzara', at: { x: 262, y: 28 } }, { look: 'bastianu', at: { x: 262, y: 28 } }, shot(232, 44, 26, 250, 0.26, 1900), { sound: 'swarm' }, { wait: 700 },
  { say: 'bastianu', text: 'I fili sono caduti davanti all\'uscita. Non riusciamo a passare.' },
  { say: 'filonzana', text: 'Sono le ultime pupias, e non mi ascoltano più. Usa il filo che hai al polso: vedrai che cosa vogliono fare.' },
];

const PORT_END: Scene = [
  { fade: 'nero', ms: 500 }, { set: 'porto', mood: 'vele' }, { foes: false }, { prop: 'ferme', on: false }, { prop: 'gonfie', on: true }, { prop: 'aquilone', on: true },
  { enter: 'atzara', at: { x: 128, y: 98 }, look: { x: 144, y: 0 } }, { enter: 'bastianu', at: { x: 104, y: 104 }, look: { x: 144, y: 0 } }, { enter: 'mariedda', at: { x: 154, y: 86 }, look: { x: 160, y: 0 } }, { enter: 'barore', at: { x: 188, y: 96 }, look: { x: 144, y: 0 } }, { enter: 'filonzana', at: { x: 222, y: 92 }, look: { x: 150, y: 80 } },
  shot(144, -50, 60, 430, 0.12, 0), shot(150, 60, 30, 290, 0.24, 6200), { music: 'casa' }, { sound: 'wind' }, { fade: 'scena', ms: 1300 }, { wait: 3300 },
  { narr: 'Il vento tornò sull\'isola. Le vele si gonfiarono, e le barche cominciarono a partire una dopo l\'altra.' },
  { say: 'mariedda', text: 'Vola! Atzara, guarda, il mio aquilone vola!' },
  shot(166, 82, 18, 220, 0.32, 1900), { look: 'barore', at: { x: 128, y: 98 } }, { look: 'atzara', at: { x: 188, y: 96 } }, { look: 'bastianu', at: { x: 188, y: 96 } },
  { say: 'barore', text: 'Domani esco a pescare. E non chiederò a nessuno come andrà!' },
  { say: 'filonzana', text: 'Fai bene, perché io non lo so più. Da oggi filo solo la lana. Mariedda, vuoi imparare?' },
  { look: 'mariedda', at: { x: 222, y: 92 } }, { say: 'mariedda', text: 'Sì! Ma prima devo finire di giocare con l\'aquilone.' }, { wait: 600 },
  shot(124, 86, 17, 195, 0.32, 1900), { look: 'atzara', at: { x: 104, y: 104 } }, { look: 'bastianu', at: { x: 128, y: 98 } },
  { when: 'amico', then: [{ say: 'bastianu', text: 'Grazie per non aver scelto al posto mio. Avevo paura, sai? Ma sono contento così.' }, { say: 'atzara', text: 'Anch\'io avevo paura. Cerca solo di restare vivo, va bene?' }],
    otherwise: [{ say: 'bastianu', text: 'La prossima volta chiedimi che cosa ne penso, prima di tagliare il mio futuro.' }, { say: 'atzara', text: 'Hai ragione. Scusami. Avevo paura di perderti.' }, { say: 'bastianu', text: 'Stasera accendiamo un fuoco, e una storia te la racconto io.' }] },
  { say: 'bastianu', text: 'E adesso dove andiamo? Dimmi solo che non ci serve una barca.' }, { wait: 400 },
  { music: null }, { sound: 'heart' }, { glow: { x: 128, y: 94 } }, { fx: 'filo', at: { x: 128, y: 98 } }, { look: 'atzara', at: { x: 144, y: 0 } }, { wait: 1300 },
  { narr: 'Il filo al polso di Atzara si illuminò. Per un attimo vide delle piccole porte scavate nella roccia. Davanti a una porta c\'era qualcuno che la aspettava.' }, { glow: null }, { music: 'isola' },
  { say: 'atzara', text: 'Ho visto delle case piccolissime, scavate nella roccia. Sono le case delle Janas.' },
  { say: 'bastianu', text: 'E si trovano su quest\'isola?' },
  { say: 'atzara', text: 'No. Dobbiamo tornare in barca.' },
  { say: 'bastianu', text: 'Lo sapevo. Per questo non mi serviva vedere il futuro.' },
  shot(144, -50, 76, 430, 0.12, 6000), { sound: 'win' },
  { title: 'Fine del capitolo V', sub: 'La strada continua verso il santuario dimenticato' },
  { fade: 'nero', ms: 1200 }, { music: null },
];

// ---- Capitolo VI: il santuario dimenticato ----

const HERDER = 'Un pastore', LITTLE = 'Una voce di bambina';
const HIGH_ARRIVE: Scene = [
  { fade: 'nero', ms: 0 }, { foes: false }, { music: null },
  { enter: 'atzara', at: { x: 144, y: 192 } }, { enter: 'bastianu', at: { x: 122, y: 198 } }, { enter: 'larentu', at: { x: 206, y: 84 }, look: { x: 250, y: 60 } },
  shot(144, -50, 46, 430, 0.12, 0), { fade: 'scena', ms: 1600 }, { music: 'janas' }, shot(146, 20, 30, 330, 0.2, 6500), { wait: 2200 },
  { title: 'Il santuario dimenticato', sub: 'Capitolo VI · Il Canto del Sacrificio' },
  { narr: 'Tornarono in barca sull\'isola grande, poi camminarono per tre giorni. Arrivarono su un altopiano pieno di pietre alte come case.' },
  { walk: 'atzara', to: { x: 146, y: 112 }, ms: 2000, along: true }, { walk: 'bastianu', to: { x: 120, y: 118 }, ms: 2100 }, shot(134, 94, 19, 225, 0.32, 1800),
  { say: 'bastianu', text: 'Prima tre ore a remare, poi tre giorni a piedi. La prossima leggenda la cerchiamo vicino a casa mia.' },
  { say: 'atzara', text: 'Nella visione c\'erano delle piccole porte nella roccia rossa. Devono essere qui vicino.' },
  shot(170, 84, 19, 225, 0.32, 1600), { look: 'larentu', at: { x: 146, y: 112 } }, { look: 'atzara', at: { x: 206, y: 84 } }, { look: 'bastianu', at: { x: 206, y: 84 } },
  { say: 'larentu', as: HERDER, text: 'Ehi, voi due! Parlate piano, che mi spaventate le pecore.' },
  { say: 'atzara', text: 'Ci scusi. Cerchiamo le case delle Janas. Lei sa dove sono?' },
  { say: 'larentu', as: HERDER, text: 'Le case di chi?' },
  { say: 'atzara', text: 'Delle Janas, le piccole fate che vivono nella roccia.' },
  { say: 'larentu', text: 'Mai sentite, parola di Larentu. Là dietro c\'è una parete piena di buchi, ma dentro non ci vive nessuno. Quando piove ci metto le pecore.' }, { wait: 500 },
  { look: 'bastianu', at: { x: 146, y: 112 } }, { say: 'bastianu', text: 'Mette le pecore nelle case delle fate?' },
  { say: 'atzara', text: 'I suoi nonni non le hanno mai raccontato una storia su quella parete?' },
  { say: 'larentu', text: 'Forse sì. Ma da un po\' di tempo dimentico tutto. Stamattina non ricordavo più il nome del mio cane.' }, { sound: 'heart' }, { wait: 800 },
  { say: 'atzara', text: 'Bastianu, è come nel bosco di Tziu Gavinu. L\'Ombra è arrivata anche qui.' },
  { sound: 'swarm' }, { shake: 3 }, { look: 'larentu', at: { x: 144, y: 30 } }, { say: 'larentu', text: 'Le pietre! Si muovono! Io porto via le pecore, voi scappate!' },
  { leave: 'larentu' }, { foes: true }, { sound: 'warn' }, shot(144, 96, 22, 260, 0.3, 1400),
  { walk: 'atzara', to: altopiano.start, ms: 1100, along: true }, { walk: 'bastianu', to: { x: altopiano.start.x - 16, y: altopiano.start.y + 6 }, ms: 1100 }, { look: 'atzara', at: { x: 144, y: 0 } },
];

const HIGH_CLEAR: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 134, y: 92 }, look: { x: 184, y: 86 } }, { enter: 'bastianu', at: { x: 110, y: 100 }, look: { x: 184, y: 86 } }, { enter: 'larentu', at: { x: 184, y: 86 }, look: { x: 134, y: 92 } },
  shot(150, 78, 19, 220, 0.32, 0), { music: 'janas' }, { fade: 'scena', ms: 500 }, { wait: 500 },
  { say: 'larentu', text: 'Murru! Si chiama Murru! Il mio cane si chiama Murru!' },
  { say: 'bastianu', text: 'Le è tornata la memoria!' },
  { say: 'larentu', text: 'E ricordo anche un\'altra cosa. Mia nonna lasciava sempre un pezzo di pane davanti a quei buchi. Diceva: "È per le piccole".' },
  { say: 'atzara', text: 'Le piccole sono le Janas. Sua nonna le conosceva!' }, { wait: 500 },
  { say: 'larentu', text: 'E io ci ho messo le pecore per trent\'anni. Che vergogna! Se le trovate, chiedete scusa da parte mia.' },
  { look: 'atzara', at: { x: 144, y: 0 } }, { look: 'bastianu', at: { x: 144, y: 0 } }, { look: 'larentu', at: { x: 144, y: 0 } }, shot(146, 14, 32, 290, 0.2, 2400), { wait: 900 },
  { say: 'larentu', text: 'Passate in mezzo alle due pietre più alte. La parete è subito dopo.' },
];

const NECRO_ARRIVE: Scene = [
  { fade: 'nero', ms: 0 }, { prop: 'luci', on: false }, { foes: false }, { music: null },
  { enter: 'atzara', at: { x: 144, y: 192 } }, { enter: 'bastianu', at: { x: 122, y: 198 } },
  shot(144, -60, 70, 420, 0.08, 0), { fade: 'scena', ms: 1600 }, { music: 'janas' }, shot(144, 20, 42, 340, 0.18, 6500), { wait: 2400 },
  { narr: 'Al tramonto arrivarono davanti a una parete di roccia rossa. C\'erano decine di porte piccolissime, tutte buie.' },
  { walk: 'atzara', to: { x: 146, y: 126 }, ms: 1900, along: true }, { walk: 'bastianu', to: { x: 120, y: 132 }, ms: 2000 }, shot(136, 104, 20, 235, 0.3, 1600),
  { say: 'atzara', text: 'Sono loro. Le porte della visione.' },
  { say: 'bastianu', text: 'Sembra un paese intero, ma per persone alte come una bottiglia. Dove saranno andate tutte?' }, { wait: 500 },
  { sound: 'song' }, { glow: { x: 146, y: 122 } }, { look: 'atzara', at: { x: 144, y: 0 } }, { look: 'bastianu', at: { x: 144, y: 0 } }, shot(144, 20, 32, 270, 0.2, 2400), { wait: 900 },
  { say: 'voce', as: LITTLE, text: 'Atzara. Sei arrivata fin qui.' },
  { say: 'atzara', text: 'Conosco questa voce! È quella che ho sentito al nuraghe, la prima notte!' },
  { say: 'voce', as: LITTLE, text: 'Vieni a cercarmi nella casa più grande. Ma fai attenzione: l\'Ombra sta davanti alle porte e le tiene spente.' }, { glow: null },
  { foes: true }, { sound: 'warn' }, { shake: 3 }, shot(142, 110, 22, 260, 0.3, 1400), { walk: 'atzara', to: necropoli.start, ms: 900, along: true }, { walk: 'bastianu', to: { x: necropoli.start.x - 16, y: necropoli.start.y + 6 }, ms: 900 }, { look: 'atzara', at: { x: 144, y: 0 } },
];

const NECRO_ECHO: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false },
  { enter: 'atzara', at: { x: 94, y: 78 }, look: { x: 44, y: 40 } }, { enter: 'bastianu', at: { x: 118, y: 90 }, look: { x: 44, y: 40 } },
  shot(66, 52, 20, 235, 0.28, 0), { music: null }, { fade: 'scena', ms: 500 },
  { sound: 'song' }, { swarm: { x: 94, y: 76 }, to: necropoli.echo!, ms: 1500, gold: true }, { wait: 1200 },
  { glow: { x: 44, y: 34 } }, { enter: 'madre', at: { x: 50, y: 40 }, look: { x: 24, y: 24 }, as: { ghost: true } }, { wait: 900 },
  { narr: 'Eco del Passato. Atzara vide sua madre, giovanissima, uscire da una di quelle porte. Qualcuno le parlava da dentro.' },
  { say: 'voce', as: LITTLE, text: 'Se vai via, non potrai più tornare. La porta non ti riconoscerà.' },
  { say: 'madre', as: MOTHER, text: 'Lo so. Ma nel paese in fondo alla valle c\'è un ragazzo che lavora il legno. Canta tutto il giorno, e sbaglia sempre le parole.' },
  { say: 'voce', as: LITTLE, text: 'Vuoi lasciare tutto per uno che non sa cantare?' },
  { look: 'madre', at: { x: 120, y: 80 } }, { say: 'madre', as: MOTHER, text: 'Voglio vivere con lui. Sarà una vita sola, e corta. Ma sarà la mia.' }, { sound: 'heart' }, { wait: 800 },
  { say: 'voce', as: LITTLE, text: 'Allora porta con te questo pendente. Se un giorno avrai una figlia, le mostrerà la strada per venire da me.' }, { sound: 'light' },
  { swarm: { x: 50, y: 36 }, to: { x: 94, y: 76 }, ms: 1800, gold: true }, { leave: 'madre' }, { glow: null }, { wait: 1500 },
  { say: 'bastianu', text: 'Il ragazzo che lavora il legno... È tuo padre!' },
  { when: 'padre', then: [{ say: 'atzara', text: 'Sì. E canta ancora malissimo.' }], otherwise: [{ say: 'atzara', text: 'Sì, è lui. Non ricordavo più che cantasse.' }] },
  { say: 'atzara', text: 'Ma perché mia madre viveva in una casa delle Janas?' },
];

const NECRO_CLEAR: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 150, y: 78 }, look: { x: 144, y: 0 } }, { enter: 'bastianu', at: { x: 124, y: 86 }, look: { x: 144, y: 0 } },
  shot(144, 20, 44, 330, 0.18, 0), { music: null }, { fade: 'scena', ms: 500 }, { wait: 700 },
  { sound: 'song' }, { prop: 'luci', on: true }, { fx: 'luce', at: { x: 144, y: 16 } }, { shake: 1 }, { wait: 900 }, { music: 'janas' },
  { narr: 'Le porte si accesero una dopo l\'altra, fino in cima alla parete.' },
  shot(142, 56, 24, 245, 0.26, 2000),
  { say: 'bastianu', text: 'È la cosa più bella che ho visto in vita mia. E io ho visto molti posti, soprattutto scappando.' },
  { say: 'voce', as: LITTLE, text: 'Entrate, tutti e due. Il musicista deve solo abbassare la testa.' },
  { say: 'bastianu', text: 'Perché dovrei abbassare la...' }, { sound: 'hit' }, { shake: 4 }, { wait: 500 },
  { say: 'bastianu', text: 'Ahi! Ho capito perché.' },
];

const ROCK_ARRIVE: Scene = [
  { fade: 'nero', ms: 0 }, { prop: 'cassa', on: false }, { prop: 'spenta', on: true }, { prop: 'canto', on: false }, { foes: false }, { music: null },
  { enter: 'atzara', at: { x: 144, y: 192 } }, { enter: 'bastianu', at: { x: 122, y: 198 } },
  shot(144, -20, 64, 320, 0.08, 0), { fade: 'scena', ms: 1500 }, { music: 'janas' }, shot(144, 30, 38, 330, 0.2, 6500), { wait: 2400 },
  { narr: 'Dentro la roccia c\'era una sala grandissima, dipinta di rosso. Il soffitto era scolpito come il tetto di una casa.' },
  { walk: 'atzara', to: { x: 146, y: 136 }, ms: 1700, along: true }, { walk: 'bastianu', to: { x: 120, y: 142 }, ms: 1800 }, shot(134, 110, 20, 240, 0.3, 1600),
  { say: 'bastianu', text: 'Guarda il soffitto: sembra di legno, ma è tutto di pietra. Chissà quanto tempo ci hanno messo.' },
  { look: 'atzara', at: { x: 144, y: 0 } }, { look: 'bastianu', at: { x: 144, y: 0 } }, shot(144, 14, 30, 260, 0.2, 2200), { wait: 700 },
  { say: 'atzara', text: 'Anche quella porta in fondo è di pietra. È solo scolpita, dietro non c\'è niente.' },
  { say: 'voce', as: LITTLE, text: 'Dietro c\'è una strada. Ma si apre solo a chi dona qualcosa di suo.' },
  { say: 'atzara', text: 'Dove sei? Non riusciamo a vederti!' },
  { say: 'voce', as: LITTLE, text: 'Mi hanno chiusa in una cassa. Prima mandate via le ombre, vi prego!' },
  { foes: true }, { sound: 'warn' }, shot(140, 110, 22, 260, 0.3, 1400), { walk: 'atzara', to: ipogeo.start, ms: 800, along: true }, { walk: 'bastianu', to: { x: ipogeo.start.x - 16, y: ipogeo.start.y + 6 }, ms: 800 }, { look: 'atzara', at: { x: 144, y: 0 } },
];

const ROCK_RISE: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false }, { prop: 'cassa', on: true },
  { enter: 'atzara', at: { x: 92, y: 104 }, look: { x: 150, y: 56 } }, { enter: 'bastianu', at: { x: 116, y: 96 }, look: { x: 150, y: 56 } },
  shot(140, 66, 24, 245, 0.28, 0), { music: null }, { fade: 'scena', ms: 600 }, { wait: 700 },
  { say: 'bastianu', text: 'Ecco la cassa! Apriamola!' }, { walk: 'bastianu', to: { x: 126, y: 74 }, ms: 900 }, { look: 'bastianu', at: { x: 150, y: 56 } }, { sound: 'swarm' }, { wait: 500 },
  { when: 'fuoco', then: [{ say: 'atzara', text: 'Fermo! La nonna mi raccontava questa storia. Le Janas lasciano due casse uguali: in una c\'è un tesoro, nell\'altra c\'è Sa Musca Macedda.' }, { say: 'bastianu', text: 'E chi è Sa Musca Macedda?' }],
    otherwise: [{ say: 'atzara', text: 'Fermo! Senti questo ronzio? C\'era una storia su una cassa che ronza, ma non me la ricordo più.' }, { say: 'bastianu', text: 'La conosco io! Dentro c\'è Sa Musca Macedda. Oh, no.' }] },
  { say: 'voce', as: LITTLE, text: 'È una mosca enorme, che può distruggere un paese intero. Io sono nell\'altra cassa! State lontani da quella!' },
  { sound: 'warn' }, { shake: 6 }, { wait: 400 }, { say: 'bastianu', text: 'Io però non l\'ho toccata. Si sta aprendo da sola!' },
  { sound: 'crash' }, { shake: 9 }, { fx: 'break', at: { x: 150, y: 58 } }, { prop: 'cassa', on: false }, { enter: 'macedda', at: { x: 154, y: 60 }, look: { x: 118, y: 100 } }, { fx: 'ombra', at: { x: 150, y: 58 } }, { walk: 'bastianu', to: { x: 114, y: 98 }, ms: 450 }, { look: 'bastianu', at: { x: 150, y: 56 } }, shot(142, 68, 32, 290, 0.24, 900), { sound: 'bellow' }, { wait: 700 },
  { title: 'Sa Musca Macedda', sub: 'La mosca che custodisce il tesoro' }, { music: 'gorru' },
  { say: 'atzara', text: 'Se esce da qui, distruggerà il paese di Larentu. Dobbiamo fermarla adesso!' }, { sound: 'warn' }, { shake: 5 }, { wait: 400 },
];

const tellTruth: Scene = [
  { say: 'atzara', text: 'Per fermare il Re dell\'Ombra, qualcuno deve diventare una Jana. Se lo faccio io, dimenticherò tutto. Mio padre, la nonna. Anche te.' }, { wait: 900 },
  { say: 'bastianu', text: 'Allora sarò io la tua memoria. Per tutti e due.' },
  { say: 'bastianu', text: 'Metterò ogni passo del tuo viaggio in una canzone. E tornerò a cantartela, anno dopo anno. Anche quando mi guarderai come uno sconosciuto.' }, { sound: 'heart' }, { wait: 700 },
  { say: 'atzara', text: 'È una promessa?' }, { say: 'bastianu', text: 'È una promessa.' },
  { remember: 'promessa' }, { glow: { x: 112, y: 96 } }, { sound: 'light' }, { fx: 'boost', at: { x: 118, y: 96 } }, { wait: 1000 }, { glow: null },
];
const hideTruth: Scene = [
  { say: 'atzara', text: 'Niente. Sono solo stanca.' },
  { say: 'bastianu', text: 'Sei sicura? Quando dici una bugia guardi sempre per terra.' }, { wait: 500 },
  { say: 'atzara', text: 'Sono sicura.' }, { sound: 'swarm' }, { fx: 'ombra', at: { x: 118, y: 96 } }, { wait: 700 },
  { when: 'padre', then: [{ swarm: { x: 118, y: 94 }, to: { x: 144, y: 14 }, ms: 2000 }, { forget: 'padre' }, { wait: 1300 }, { say: 'atzara', text: 'Mio padre... Che profumo avevano le sue mani? Lo sapevo, un attimo fa.' }], otherwise: [{ wait: 600 }, { say: 'atzara', text: 'Ho sentito freddo. Qualcosa cercava il ricordo di mio padre, ma quello l\'ho già perso.' }] },
  { say: 'lumina', text: 'È l\'Ombra! Ti ha sentita. Le cose che nascondiamo sono il suo cibo preferito.' }, { wait: 400 },
];

const ROCK_RISE2: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false }, { prop: 'cassa', on: false },
  { enter: 'atzara', at: { x: 118, y: 96 }, look: { x: 168, y: 78 } }, { enter: 'bastianu', at: { x: 94, y: 106 }, look: { x: 168, y: 78 } },
  shot(142, 74, 22, 235, 0.28, 0), { music: null }, { fade: 'scena', ms: 500 }, { wait: 500 },
  { sound: 'light' }, { swarm: { x: 144, y: 20 }, to: { x: 168, y: 78 }, ms: 1500, gold: true }, { wait: 1300 }, { glow: { x: 168, y: 76 } }, { enter: 'lumina', at: { x: 168, y: 78 }, look: { x: 118, y: 96 } }, { sound: 'song' }, { wait: 900 },
  { title: 'Lùmina', sub: 'L\'ultima Jana del santuario' }, { music: 'janas' }, { glow: null },
  { say: 'lumina', text: 'Grazie! In quella cassa si stava malissimo. Finalmente ti vedo, Atzara.' },
  { say: 'bastianu', text: 'È davvero una Jana. Mi arriva appena alla cintura!' },
  { say: 'atzara', text: 'Sei tu che mi hai parlato al nuraghe. Come fai a sapere il mio nome?' },
  { say: 'lumina', text: 'Ho riconosciuto il pendente. L\'ho fatto io, per tua madre.' }, { sound: 'heart' }, { wait: 700 },
  { look: 'lumina', at: { x: 94, y: 106 } }, { say: 'lumina', text: 'Bastianu, devo dire una cosa ad Atzara. È giusto che la senta prima lei.' },
  { say: 'bastianu', text: 'Va bene. Aspetto vicino all\'ingresso. E non tocco nessuna cassa.' }, { walk: 'bastianu', to: { x: 60, y: 176 }, ms: 1700 }, { leave: 'bastianu' },
  { look: 'lumina', at: { x: 118, y: 96 } }, shot(144, 82, 17, 200, 0.28, 2200), { wait: 700 },
  { say: 'lumina', text: 'Atzara, tua madre non era una donna come le altre. Era una Jana, come me.' }, { sound: 'heart' }, { wait: 1200 },
  { say: 'atzara', text: 'Non è possibile. Era alta, cucinava, si ammalava. Era una persona normale!' },
  { say: 'lumina', text: 'Lo era diventata per scelta. Tua madre era una Jana. Aveva davanti a sé l\'eternità. L\'ha lasciata per un uomo che cantava male e per una figlia che non aveva ancora incontrato.' }, { wait: 600 },
  { say: 'atzara', text: '"Cercami dove comincia la vita." Voleva dire qui. La sua vita è cominciata qui.' },
  { say: 'lumina', text: 'Sì. Tu sei figlia di due mondi, e per questo senti i Canti. Però sei umana. Per diventare una Jana dovresti rinunciare alla tua vita di adesso.' },
  { say: 'atzara', text: 'E perché dovrei diventarlo?' },
  { say: 'lumina', text: 'Perché il Re dell\'Ombra non si batte con la forza. Lui mangia quello che le persone dimenticano: le storie, i nomi, chi hanno amato. Più il mondo dimentica, più lui cresce.' },
  { say: 'lumina', text: 'Per fermarlo serve una nuova custode del Filo della Vita. Le sette stelle del pendente sono i sette Canti. Tua madre sapeva che un giorno qualcuno avrebbe dovuto scegliere.' }, { wait: 500 },
  { say: 'atzara', text: 'Che cosa succede a chi diventa custode?' },
  { say: 'lumina', text: 'La vita umana si allontana da lei. Lentamente. Prima svaniscono i nomi. Poi il suono delle voci. Infine i volti che aveva giurato di non dimenticare.' }, { music: null }, { sound: 'heart' }, { wait: 1200 },
  { when: 'padre', then: [{ say: 'atzara', text: 'Anche il volto di mio padre?' }], otherwise: [{ say: 'atzara', text: 'Di mio padre ho già perso un ricordo. Dimenticherò anche il suo volto?' }] },
  { say: 'lumina', text: 'Sì. Anche il suo.' }, { wait: 1200 },
  { say: 'lumina', text: 'Non devi rispondere oggi. C\'è ancora un santuario, sulla montagna più alta. Fino a quel momento puoi tornare indietro, e nessuno ti dirà niente.' },
  { enter: 'bastianu', at: { x: 60, y: 176 } }, { walk: 'bastianu', to: { x: 96, y: 104 }, ms: 1700 }, { look: 'bastianu', at: { x: 118, y: 96 } }, { look: 'atzara', at: { x: 96, y: 104 } }, shot(128, 88, 18, 210, 0.3, 1500),
  { say: 'bastianu', text: 'Avete finito? Atzara, sei bianca come il latte. Che cosa ti ha detto?' }, { wait: 400 },
  { choose: 'Atzara dice la verità a Bastianu?', options: [
    { label: 'Sì, gli racconta tutto', note: 'Bastianu soffrirà, ma Atzara non dovrà portare questo peso da sola.', then: tellTruth },
    { label: 'No, gli nasconde tutto', note: 'Bastianu resterà tranquillo, ma l\'Ombra può approfittarne e rubare un ricordo del padre.', then: hideTruth },
  ] },
  { sound: 'crash' }, { shake: 7 }, { look: 'atzara', at: { x: 144, y: 10 } }, { look: 'bastianu', at: { x: 144, y: 10 } }, { look: 'lumina', at: { x: 144, y: 10 } }, shot(144, 34, 40, 310, 0.18, 1700), { wait: 1000 },
  { say: 'lumina', text: 'La porta scolpita! Qualcuno la sta attraversando dall\'altra parte!' },
  { sound: 'bellow' }, { swarm: { x: 144, y: 6 }, to: { x: 144, y: 46 }, ms: 1300 }, { wait: 1000 }, { fx: 'ombra', at: { x: 144, y: 48 } }, { enter: 'numene', at: { x: 144, y: 46 }, look: { x: 136, y: 98 } }, { wait: 1200 },
  { title: 'Sa Chena Nùmene', sub: 'Quella senza nome' }, { music: 'gorru' },
  { say: 'numene', text: 'Come mi chiamavo? Qualcuno di voi ricorda come mi chiamavo?' }, { wait: 500 },
  { say: 'atzara', text: 'Non ha più la faccia. Chi è?' },
  { say: 'lumina', text: 'È nata dai nomi che nessuno pronuncia più. L\'Ombra li ha raccolti e intrecciati fino a farne una sola creatura. Ora cercano disperatamente qualcuno che sappia chi erano.' },
  { say: 'numene', text: 'Allora datemi i vostri nomi. Datemi tutto quello che ricordate!' }, { sound: 'warn' }, { shake: 5 },
  shot(138, 70, 29, 265, 0.24, 1500), { say: 'lumina', text: 'Atzara, il sesto Canto! Si risveglia solo se doni qualcosa di tuo!' },
  { say: 'atzara', text: 'Allora dono un po\' della mia vita. Per loro, che non hanno più nessuno.' },
  { prop: 'spenta', on: false }, { prop: 'canto', on: true }, { sound: 'song' }, { glow: { x: 118, y: 92 } }, { swarm: { x: 82, y: 16 }, to: { x: 118, y: 92 }, ms: 2400, gold: true }, { fx: 'luce', at: { x: 118, y: 96 } }, { wait: 1800 },
  { learn: 'sacrificio' }, { title: 'Il Canto del Sacrificio', sub: 'Nuova abilità · Dono di Vita' },
  { say: 'lumina', text: 'La tua luce romperà gli scudi, ma ogni volta perderai un po\' di vita. E attenta: lei può farti dimenticare le tue abilità.' }, { glow: null }, { leave: 'lumina' }, { sound: 'warn' }, { shake: 6 }, { wait: 400 },
];

const ROCK_CLEAR: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false }, { prop: 'cassa', on: false },
  { enter: 'numene', at: { x: 160, y: 58 }, look: { x: 124, y: 88 } }, { enter: 'atzara', at: { x: 122, y: 90 }, look: { x: 160, y: 58 } }, { enter: 'bastianu', at: { x: 94, y: 104 }, look: { x: 160, y: 58 } }, { enter: 'lumina', at: { x: 196, y: 84 }, look: { x: 160, y: 58 } },
  shot(142, 62, 32, 285, 0.24, 0), { music: null }, { fade: 'scena', ms: 600 }, { wait: 900 },
  { say: 'numene', text: 'Sono stanca. E non so ancora come mi chiamo.' },
  { walk: 'atzara', to: { x: 134, y: 76 }, ms: 1200 }, { look: 'atzara', at: { x: 160, y: 58 } },
  { say: 'atzara', text: 'Non conosco il nome che ti hanno strappato. Non posso restituirtelo. Ma posso fare in modo che da oggi qualcuno ti chiami.' }, { wait: 500 },
  { say: 'atzara', text: 'Ti chiamerò Ammentu. Nella nostra lingua vuol dire ricordo.' }, { sound: 'heart' }, { wait: 1100 }, { music: 'casa' },
  { say: 'numene', as: 'Ammentu', text: 'Ammentu. È un bel nome. Adesso qualcuno mi ricorda.' },
  { sound: 'light' }, { glow: { x: 160, y: 54 } }, { fx: 'luce', at: { x: 160, y: 58 } }, { swarm: { x: 160, y: 52 }, to: { x: 144, y: -60 }, ms: 2800, gold: true }, { wait: 500 }, { leave: 'numene' }, { wait: 1900 }, { glow: null },
  { narr: 'Il velo grigio si sciolse in centinaia di piccole luci. Ognuna, volando via, disse piano il proprio nome.' },
  shot(154, 78, 19, 220, 0.3, 1900), { look: 'atzara', at: { x: 196, y: 84 } }, { look: 'bastianu', at: { x: 196, y: 84 } }, { look: 'lumina', at: { x: 134, y: 76 } },
  { say: 'lumina', text: 'Per secoli abbiamo costruito porte e catene contro l\'Ombra. Non ci siamo mai fermate a domandare quale nome avesse prima di diventare ciò che temevamo.' },
  { say: 'atzara', text: 'Vieni con noi, Lùmina. Non devi più restare qui da sola.' },
  { say: 'lumina', text: 'Se vado via io, le porte si spengono. Ma ci rivedremo ancora una volta, te lo prometto.' }, { wait: 500 },
  { look: 'atzara', at: { x: 144, y: 0 } }, { look: 'bastianu', at: { x: 144, y: 0 } }, { look: 'lumina', at: { x: 144, y: 0 } }, shot(144, 26, 30, 265, 0.22, 1900), { wait: 500 },
  { say: 'bastianu', text: 'Quindi usciamo da lì? Ma quella porta è di pietra piena!' },
  { say: 'lumina', text: 'Atzara, toccala e dona un po\' della tua luce. Adesso la porta ti riconosce. Sei di famiglia.' },
];

const HIGH_END: Scene = [
  { fade: 'nero', ms: 500 }, { set: 'altopiano', mood: 'notte' }, { foes: false }, { prop: 'luna', on: true },
  { enter: 'atzara', at: { x: 122, y: 98 }, look: { x: 152, y: 100 } }, { enter: 'bastianu', at: { x: 98, y: 108 }, look: { x: 152, y: 100 } }, { enter: 'larentu', at: { x: 186, y: 96 }, look: { x: 122, y: 98 } }, { glow: { x: 154, y: 104 }, fire: true },
  shot(120, -60, 76, 430, 0.08, 0), shot(144, 78, 22, 260, 0.28, 6200), { music: 'casa' }, { fade: 'scena', ms: 1300 }, { wait: 3300 },
  { narr: 'La porta li riportò sull\'altopiano. Era notte, e Larentu aveva acceso un fuoco.' },
  { say: 'larentu', text: 'Eccovi! Allora, le avete trovate, le Janas?' },
  { say: 'atzara', text: 'Ne abbiamo trovata una. Dice che le pecore possono restare, quando piove.' },
  { say: 'larentu', text: 'Domani le porto il pane, come faceva mia nonna. E stasera racconto tutto ai miei nipoti, prima di dimenticarlo un\'altra volta.' },
  { say: 'atzara', text: 'Lo racconti spesso, per favore. È più importante di quanto crede.' }, { wait: 600 },
  shot(114, 88, 17, 195, 0.32, 1900), { look: 'atzara', at: { x: 98, y: 108 } }, { look: 'bastianu', at: { x: 122, y: 98 } },
  { when: 'promessa', then: [{ say: 'bastianu', text: 'Ho già l\'inizio della canzone. Parla di una pastora che non credeva alle leggende.' }, { say: 'atzara', text: 'E come finisce?' }, { say: 'bastianu', text: 'Non lo so ancora. Per questo vengo con te fino in cima.' }],
    otherwise: [{ say: 'bastianu', text: 'Atzara, nella roccia le voci rimbombano. Ho sentito quello che ti ha detto Lùmina.' }, { say: 'atzara', text: 'Dovevo dirtelo io. Avevo paura che mi chiedessi di non farlo.' }, { say: 'bastianu', text: 'Decidi tu. Ma se un giorno dimenticherai tutto, ti racconterò io chi eri.' }] },
  { wait: 500 }, { music: null }, { mood: 'rossa', ms: 2600 }, { sound: 'bellow' }, { shake: 3 }, { look: 'atzara', at: { x: 120, y: 0 } }, { look: 'bastianu', at: { x: 120, y: 0 } }, { look: 'larentu', at: { x: 120, y: 0 } }, shot(110, -50, 80, 400, 0.08, 3000), { wait: 2600 },
  { say: 'bastianu', text: 'La luna! È diventata rossa di nuovo!' },
  { say: 'atzara', text: 'Arcu de Luna è laggiù, dietro quei monti. Si dovrebbero vedere le luci delle case. Non ce n\'è nemmeno una.' }, { sound: 'heart' }, { wait: 900 },
  { say: 'larentu', text: 'La montagna più alta è a due giorni da qui. I vecchi dicevano che lassù è nato il primo canto del mondo.' },
  { say: 'atzara', text: 'Allora partiamo adesso.' },
  { sound: 'win' }, { title: 'Fine del capitolo VI', sub: 'La strada continua verso la montagna del primo canto' },
  { fade: 'nero', ms: 1200 }, { music: null }, { glow: null },
];

// ---- Capitolo VII: la montagna del primo canto ----

const KID = 'Un bambino', COMFORT = 'Cunfortu';
/** Gorru regge la volta alle spalle della porta d'oro. */
export const BEHIND: Point = { x: 144, y: -26 };

const TRAIL_ARRIVE: Scene = [
  { fade: 'nero', ms: 0 }, { foes: false }, { music: null },
  { enter: 'atzara', at: { x: 144, y: 192 } }, { enter: 'bastianu', at: { x: 120, y: 198 } },
  shot(150, -120, 84, 440, 0.06, 0), { fade: 'scena', ms: 1600 }, { music: 'montagna' }, shot(146, 0, 40, 350, 0.18, 7500), { wait: 2600 },
  { title: 'La montagna del primo canto', sub: 'Capitolo VII · Il Canto della Rinascita' },
  { narr: 'Camminarono per due giorni sotto la luna rossa. In cima alla montagna più alta, una crepa d\'oro brillava nella roccia.' },
  { walk: 'atzara', to: { x: 146, y: 112 }, ms: 2000, along: true }, { walk: 'bastianu', to: { x: 118, y: 118 }, ms: 2100 }, shot(134, 94, 19, 230, 0.3, 1800),
  { say: 'bastianu', text: 'Rovine, un burrone e un ponte a cui mancano le assi. Questa montagna non vuole visite.' },
  { say: 'atzara', text: 'Il settimo santuario è là dentro. Lo sento cantare, molto piano.' },
  { say: 'voce', as: 'Una voce lontana', text: 'Atzara! Aspettami! Atzara!' },
  { enter: 'gavinu', at: { x: 214, y: 194 } }, { look: 'atzara', at: { x: 190, y: 130 } }, { look: 'bastianu', at: { x: 190, y: 130 } }, shot(156, 110, 19, 230, 0.32, 1500), { walk: 'gavinu', to: { x: 182, y: 120 }, ms: 2000 }, { look: 'gavinu', at: { x: 146, y: 112 } },
  { say: 'atzara', text: 'Tziu Gavinu! Come ha fatto ad arrivare fin quassù?' },
  { say: 'gavinu', text: 'Ho camminato per tre giorni senza fermarmi. Atzara, porto brutte notizie da Arcu de Luna.' }, { music: null }, { sound: 'heart' }, { wait: 700 },
  { say: 'gavinu', text: 'Il paese è quasi tutto al buio. Non è notte: è l\'Ombra. Entra nelle case, e le persone si dimenticano perfino di accendere il fuoco.' },
  { say: 'atzara', text: 'E papà? Non posso lasciarlo così.' },
  { say: 'gavinu', text: 'Dorme ancora. Nessuno è riuscito a svegliarlo.' }, { wait: 500 },
  { say: 'atzara', text: 'La nonna è con lui, vero?' }, { wait: 900 },
  { say: 'gavinu', text: 'Tua nonna è scomparsa. Una sera ha preso una lanterna ed è uscita. Nessuno l\'ha più vista.' }, { sound: 'heart' }, { shake: 2 }, { wait: 1200 },
  { when: 'fuoco', then: [{ say: 'atzara', text: 'La nonna non lascerebbe mai spegnere il fuoco. Se è uscita, aveva un motivo.' }], otherwise: [{ say: 'atzara', text: 'La nonna... Devo trovarla. Devo svegliare tutti.' }] },
  { say: 'bastianu', text: 'Se torniamo indietro adesso, arriviamo in un paese che non sappiamo come salvare.' },
  { say: 'atzara', text: 'Lo so. L\'unica strada per casa passa da quella montagna.' }, { music: 'montagna' },
  { say: 'gavinu', text: 'Ho visto anche lui, il Re dell\'Ombra, mentre saliva quassù. Da lontano mi è sembrato piccolo. Piccolo come un bambino.' }, { wait: 500 },
  { say: 'atzara', text: 'Torni in paese, Tziu Gavinu. Quando mio padre si sveglia, gli dica che sto arrivando.' },
  { walk: 'gavinu', to: { x: 214, y: 194 }, ms: 2200, along: true }, { sound: 'bellow' }, { shake: 4 }, { look: 'atzara', at: { x: 144, y: 20 } }, { look: 'bastianu', at: { x: 144, y: 20 } }, shot(144, 60, 28, 285, 0.24, 1500), { wait: 1300 }, { leave: 'gavinu' },
  { foes: true }, { swarm: { x: 144, y: 0 }, to: { x: 144, y: 60 }, ms: 1600 }, { wait: 1000 },
  { say: 'bastianu', text: 'Quelle tuniche bianche, quelle candele... È Sa Reula, la processione dei morti! Mia madre diceva di non guardarla mai.' },
  { say: 'atzara', text: 'Un tempo chiedevano solo una preghiera. Adesso nessuno se ne ricorda più, e l\'Ombra li comanda. Liberiamoli!' },
  { fade: 'nero', ms: 400 }, { leave: 'bastianu' }, { enter: 'atzara', at: { x: 144, y: 160 } }, { fade: 'scena', ms: 500 },
];

const TRAIL_CLEAR: Scene = [
  { enter: 'atzara', at: { x: 148, y: 66 }, look: { x: 144, y: 10 } }, { enter: 'bastianu', at: { x: 122, y: 72 }, look: { x: 144, y: 10 } }, shot(140, 40, 26, 265, 0.24, 1600),
  { fx: 'luce', at: { x: 144, y: 26 } }, { swarm: { x: 144, y: 30 }, to: { x: 144, y: -90 }, ms: 2600, gold: true }, { wait: 1800 },
  { narr: 'Le anime rimisero le candele al petto e chinarono la testa. Poi attraversarono il burrone, una dietro l\'altra, e sparirono.' },
  { look: 'bastianu', at: { x: 148, y: 66 } }, { say: 'bastianu', text: 'Ci hanno mostrato dove mettere i piedi. Le hai viste? Saltavano due assi.' },
  { say: 'atzara', text: 'La quindicesima e la ventiquattresima. Tu conta ad alta voce, io non guardo giù.' },
  { say: 'bastianu', text: 'Conto io? Ho lasciato la scuola a sei anni!' },
];

const CRYSTAL_ARRIVE: Scene = [
  { fade: 'nero', ms: 0 }, { foes: false }, { music: null },
  { enter: 'atzara', at: { x: 144, y: 192 } }, { enter: 'bastianu', at: { x: 120, y: 198 } },
  shot(150, -20, 74, 420, 0.14, 0), { fade: 'scena', ms: 1500 }, { music: 'janas' }, shot(146, 40, 32, 330, 0.24, 6500), { wait: 2400 },
  { narr: 'Dentro la montagna non era buio. Cristalli grandi come alberi facevano luce su un lago fermo e sulle colonne di un tempio antico.' },
  { walk: 'atzara', to: { x: 146, y: 114 }, ms: 1900, along: true }, { walk: 'bastianu', to: { x: 118, y: 120 }, ms: 2000 }, shot(134, 96, 19, 230, 0.32, 1700),
  { say: 'bastianu', text: 'Se un giorno racconto questo posto in piazza, mi daranno del bugiardo.' }, { look: 'bastianu', at: { x: 146, y: 114 } },
  { say: 'atzara', text: 'Tu raccontalo lo stesso. Se nessuno lo racconta, è come se non ci fosse mai stato.' }, { wait: 400 },
  { sound: 'light' }, { glow: { x: 40, y: 38 } }, { look: 'atzara', at: { x: 40, y: 38 } }, { look: 'bastianu', at: { x: 40, y: 38 } }, shot(92, 70, 22, 260, 0.28, 1700), { wait: 900 },
  { say: 'atzara', text: 'Quella pietra laggiù ha la stessa spirale del mio pendente. Lì è successo qualcosa di importante.' }, { glow: null },
  { fade: 'nero', ms: 400 }, { leave: 'bastianu' }, { enter: 'atzara', at: { x: 144, y: 160 } }, { fade: 'scena', ms: 500 },
];

const CRYSTAL_ECHO: Scene = [
  { enter: 'atzara', at: { x: 56, y: 58 }, look: { x: 36, y: 40 } }, { enter: 'bastianu', at: { x: 78, y: 70 }, look: { x: 36, y: 40 } }, { sound: 'song' }, { glow: { x: 32, y: 34 } }, shot(50, 46, 19, 205, 0.3, 1600), { wait: 900 },
  { enter: 'pizzinnu', at: { x: 22, y: 38 }, look: { x: 46, y: 34 }, as: { ghost: true } }, { enter: 'lumina', at: { x: 46, y: 34 }, look: { x: 22, y: 38 }, as: { ghost: true } }, { music: 'canto' },
  { narr: 'Eco del Passato. Atzara vide un bambino fatto di luce. Davanti a lui c\'era Lùmina, tantissimi anni prima.' },
  { say: 'lumina', text: 'Esistono dolori che un cuore umano non riesce a sostenere. Noi li raccoglieremo e tu li custodirai. Sarai il conforto di chi non ha più forza. Puoi farlo?' },
  { say: 'pizzinnu', as: KID, text: 'Se li prendo io... loro potranno tornare a sorridere?' },
  { say: 'lumina', text: 'Sì, piccolo. E torneranno a raccontarti le loro storie. Ti chiameremo Cunfortu. Perché nessuno dimentichi il bene che avrai fatto.' }, { wait: 700 },
  { leave: 'lumina' }, { sound: 'heart' }, { look: 'pizzinnu', at: { x: 60, y: 60 } }, { wait: 900 },
  { narr: 'Passarono cento anni, poi mille. Il bambino aspettava seduto davanti alla porta. All\'inizio venivano in tanti. Poi in pochi. Poi nessuno.' },
  { say: 'pizzinnu', as: COMFORT, text: 'Lùmina? ...C\'è qualcuno? Le voci non tornano più. Ma il dolore è ancora qui. È così pesante.' }, { sound: 'warn' }, { fx: 'ombra', at: { x: 22, y: 38 } }, { wait: 400 }, { leave: 'pizzinnu' }, { music: null }, { wait: 900 }, { glow: null },
  { look: 'bastianu', at: { x: 56, y: 58 } }, { say: 'bastianu', text: 'Quel bambino. Non mi dire che è...' },
  { say: 'atzara', text: 'Tziu Gavinu ha detto che il Re dell\'Ombra è piccolo come un bambino.' },
  { say: 'bastianu', text: 'Allora non è nato cattivo. L\'hanno lasciato solo.' },
  { say: 'atzara', text: 'Cunfortu. Devo ricordarmi questo nome.' }, { music: 'janas' },
];

const CRYSTAL_CLEAR: Scene = [
  { enter: 'atzara', at: { x: 148, y: 64 }, look: { x: 144, y: 0 } }, { enter: 'bastianu', at: { x: 122, y: 70 }, look: { x: 144, y: 0 } }, shot(140, 34, 32, 285, 0.22, 1700), { wait: 1300 },
  { say: 'bastianu', text: 'La porta del tempio. Dopo questa non ci sono altre porte, vero?' },
  { say: 'atzara', text: 'Bastianu, tu puoi ancora tornare indietro. Hai una sorella che ti aspetta.' }, { look: 'bastianu', at: { x: 148, y: 64 } }, { look: 'atzara', at: { x: 122, y: 70 } }, shot(136, 60, 18, 210, 0.3, 1500),
  { when: 'promessa', then: [{ say: 'bastianu', text: 'Ti ho promesso una canzone. Come faccio a scriverla, se mi perdo il finale?' }], otherwise: [{ say: 'bastianu', text: 'Grazia mi ha detto: "Se la lasci sola, non tornare a casa". Quindi capisci che non ho scelta.' }] },
  { say: 'atzara', text: 'Grazie. Ho molta paura.' },
  { say: 'bastianu', text: 'Anch\'io. Entriamo insieme, così la dividiamo a metà.' },
];

const HEART_ARRIVE: Scene = [
  { fade: 'nero', ms: 0 }, { foes: false }, { music: null },
  { enter: 'atzara', at: { x: 144, y: 192 } }, { enter: 'bastianu', at: { x: 120, y: 198 } },
  shot(144, -60, 96, 430, 0.08, 0), { fade: 'scena', ms: 1600 }, { music: 'montagna' }, shot(144, 50, 34, 330, 0.24, 7000), { wait: 2600 },
  { narr: 'Il cuore della montagna era una sala rotonda, aperta sul cielo. Attorno c\'erano sette pietre. Sei brillavano, una era spenta.' },
  { walk: 'atzara', to: { x: 146, y: 116 }, ms: 1900, along: true }, { walk: 'bastianu', to: { x: 120, y: 122 }, ms: 2000 }, shot(136, 98, 19, 235, 0.32, 1700),
  { say: 'atzara', text: 'Le pietre accese sono i Canti che abbiamo trovato: Memoria, Coraggio, Verità, Compassione, Libertà e Sacrificio.' },
  { say: 'bastianu', text: 'Manca la settima, quella sopra la porta murata. Che Canto è?' },
  { say: 'atzara', text: 'La Rinascita. Ma non so come si risveglia.' }, { sound: 'warn' }, { shake: 3 }, { look: 'atzara', at: { x: 144, y: 60 } }, { look: 'bastianu', at: { x: 144, y: 60 } },
  { say: 'voce', as: KID, text: 'Andate via. Qui c\'è posto solo per me.' }, { foes: true }, { sound: 'swarm' }, { wait: 600 },
  { say: 'bastianu', text: 'È lui. E ha chiamato i suoi amici.' },
  { say: 'atzara', text: 'Non sono amici. Sono tutto quello che gli è rimasto.' },
  { fade: 'nero', ms: 400 }, { leave: 'bastianu' }, { enter: 'atzara', at: { x: 144, y: 160 } }, { fade: 'scena', ms: 500 },
];

const HEART_RISE: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false }, { music: null },
  { enter: 'atzara', at: { x: 122, y: 100 }, look: { x: 156, y: 72 } }, { enter: 'bastianu', at: { x: 98, y: 110 }, look: { x: 156, y: 72 } }, { enter: 'pizzinnu', at: { x: 158, y: 72 }, look: { x: 158, y: 20 } },
  shot(144, 60, 34, 330, 0.22, 0), { fade: 'scena', ms: 700 }, { sound: 'heart' }, { wait: 1400 }, { sound: 'heart' }, shot(144, 80, 20, 225, 0.28, 2600), { wait: 2600 },
  { say: 'bastianu', text: 'Atzara. C\'è un bambino.' },
  { look: 'pizzinnu', at: { x: 122, y: 100 } }, { say: 'pizzinnu', as: KID, text: 'Mi chiamano Re dell\'Ombra. Che strano nome per qualcuno che non ha mai avuto un regno. Né un amico.' }, { music: 'canto' },
  { say: 'atzara', text: 'Che cosa ti è successo?' },
  { say: 'pizzinnu', as: KID, text: 'Le Janas mi hanno dato i dolori che le persone non riuscivano a sopportare. Io li tenevo stretti. Era il mio lavoro.' },
  { say: 'pizzinnu', as: KID, text: 'Ogni dolore era il dolore di qualcuno. C\'era un nome, un viso, una storia. Le persone venivano qui e me li raccontavano.' }, { wait: 500 },
  { say: 'pizzinnu', as: KID, text: 'Poi hanno smesso. Hanno dimenticato i loro morti, le loro promesse, le loro storie. E anche me.' },
  { say: 'pizzinnu', as: KID, text: 'Sono rimasto ad aspettare. I loro dolori avevano ancora un posto dentro di me, ma i loro nomi erano spariti. Poi è arrivato il buio. Non sapevo come fermarlo.' }, { sound: 'heart' }, { wait: 1100 },
  { say: 'atzara', text: 'Mi dispiace. Nessuno dovrebbe portare un peso così da solo.' },
  { walk: 'pizzinnu', to: { x: 146, y: 82 }, ms: 1500 }, { look: 'pizzinnu', at: { x: 122, y: 100 } }, shot(134, 88, 17, 190, 0.28, 1700),
  { say: 'pizzinnu', as: KID, text: 'Allora aiutami. Facciamo un patto.' },
  { say: 'pizzinnu', as: KID, text: 'Lasciami finire ciò che avevo cominciato. Nessun dolore. Nessuna perdita. Nessuna notte passata a chiamare qualcuno che non risponde.' }, { wait: 700 },
  { say: 'pizzinnu', as: KID, text: 'Tuo padre si sveglierà. Tu tornerai a casa. E la tua mamma non ti mancherà più, perché non ricorderai di averla avuta.' }, { sound: 'heart' }, { wait: 1300 },
  { say: 'bastianu', text: 'Atzara, io non posso decidere per te. Ma ti sto accanto.' }, { wait: 700 },
  { say: 'atzara', text: 'Mia madre mi manca ogni giorno. Vorrei sentirla ancora una volta. Ma quel vuoto esiste perché l\'ho amata. Se me lo togli, porterai via anche lei.' },
  { say: 'atzara', text: 'In un mondo senza dolore nessuno ricorderebbe, nessuno amerebbe e nessuno imparerebbe niente. No. Non accetto.' }, { music: null }, { wait: 1000 },
  { say: 'pizzinnu', as: KID, text: 'Allora sei come tutti gli altri. Anche tu te ne andrai.' }, { say: 'atzara', text: 'No, aspetta! Non volevo dire questo!' },
  { sound: 'bellow' }, { shake: 8 }, { swarm: { x: 144, y: 0 }, to: { x: 150, y: 70 }, ms: 1500 }, { swarm: { x: 40, y: 40 }, to: { x: 150, y: 70 }, ms: 1500 }, shot(142, 74, 30, 270, 0.22, 1300), { wait: 1200 },
  { fx: 'ombra', at: { x: 146, y: 80 } }, { leave: 'pizzinnu' }, { enter: 're', at: { x: 152, y: 66 }, look: { x: 122, y: 100 } }, { wait: 1000 },
  { title: 'Su Re de s\'Ombra', sub: 'Il custode che nessuno ricorda' }, { music: 're' },
  { say: 're', text: 'Allora prenderò i vostri ricordi, uno per uno. Vi farò un regalo, anche se non lo volete!' },
  { say: 'atzara', text: 'Sei Canti, Bastianu. Usiamoli tutti!' },
];

/** Dove si alza, e poi si arrende, il Re dimenticato. */
const WEARY: Point = { x: 166, y: 60 };
/** Che cosa manca ad Atzara, subito dopo aver donato un ricordo. */
const MISSING: Record<MemoryId, string> = {
  fuoco: 'C\'era un fuoco acceso, la sera. Chi era seduto vicino a me?',
  padre: 'Sentivo un profumo di legno. Di chi erano quelle mani?',
  ninna: 'Tre note... Poi non so più come continua.',
  jana: 'Avevo promesso a qualcuno di ricordarlo. Non so più a chi.',
  gorru: 'Sentivo sempre un battito, lento e forte. Adesso c\'è silenzio.',
  volti: 'Vedo una piazza piena di gente. Perché piangevano?',
  madre: 'Una volta qualcuno mi ha chiamata per nome. Non ricordo la sua voce.',
  amico: 'Qualcuno, su un\'isola, ha avuto molto coraggio. Non ricordo chi.',
  promessa: 'Qualcuno mi aveva promesso una canzone. Non ricordo più chi.',
};
const each = (after: (missing: string) => Scene) => Object.fromEntries(Object.entries(MISSING).map(([m, line]) => [m, after(line)])) as Record<MemoryId, Scene>;
const given = (at: Point): Scene => [{ sound: 'song' }, { fx: 'luce', at: { x: 122, y: 92 } }, { swarm: { x: 122, y: 92 }, to: at, ms: 2000, gold: true }, { wait: 1700 }];

const HEART_RISE2: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false }, { prop: 'porta', on: false }, { prop: 'settimo', on: false }, { prop: 'crolli', on: false },
  { enter: 'atzara', at: { x: 122, y: 96 }, look: { x: 158, y: 64 } }, { enter: 'bastianu', at: { x: 94, y: 108 }, look: { x: 158, y: 64 } }, { enter: 're', at: { x: 160, y: 62 }, look: { x: 122, y: 96 } },
  shot(140, 78, 26, 250, 0.26, 0), { music: 're' }, { fade: 'scena', ms: 500 }, { wait: 500 },
  { say: 'bastianu', text: 'Abbiamo usato tutti i Canti, e lui si rialza ancora!' },
  { say: 're', text: 'Ogni volta che qualcuno dimentica, io divento più forte. E tutti dimenticano. Anche voi.' }, { sound: 'warn' }, { shake: 5 }, { swarm: { x: 160, y: 50 }, to: { x: 122, y: 96 }, ms: 900 }, { wait: 350 },
  { say: 'bastianu', text: 'Atzara, attenta!' }, { walk: 'bastianu', to: { x: 134, y: 90 }, ms: 260 }, { fx: 'break', at: { x: 134, y: 90 } }, { fx: 'ombra', at: { x: 134, y: 90 } }, { sound: 'crash' }, { shake: 9 }, { music: null }, { wait: 300 },
  { enter: 'bastianu', at: { x: 100, y: 112 }, as: { lying: true } }, { wait: 900 }, { look: 'atzara', at: { x: 100, y: 112 } }, shot(112, 98, 16, 195, 0.32, 1300),
  { say: 'atzara', text: 'Bastianu! No, no, no. Perché ti sei messo in mezzo?' },
  { say: 'bastianu', text: 'Perché ho i riflessi veloci. Peccato che stavolta abbia usato quelli sbagliati.' }, { wait: 500 },
  { sound: 'break' }, { fx: 'boost', at: { x: 122, y: 96 } }, { wait: 700 }, { narr: 'Il pendente di sua madre si spezzò. Le sette stelle caddero a terra, una dopo l\'altra.' },
  { say: 'atzara', text: 'Il pendente... Era tutto quello che mi restava di lei.' }, { sound: 'heart' }, { wait: 700 },
  { sound: 'crash' }, { shake: 12 }, shot(144, 40, 46, 350, 0.18, 900), { prop: 'crolli', on: true }, { fx: 'break', at: { x: 34, y: 100 } }, { fx: 'break', at: { x: 250, y: 96 } }, { wait: 900 }, { fx: 'ombra', at: { x: 160, y: 62 } }, { leave: 're' }, { sound: 'crash' }, { shake: 10 }, { wait: 700 },
  { narr: 'Il Re si sciolse nel buio, e la montagna cominciò a crollare.' }, { sound: 'bellow' }, { shake: 8 }, { enter: 'gorru', at: BEHIND }, { fx: 'break', at: { x: 144, y: 4 } }, { look: 'atzara', at: { x: 144, y: 4 } }, shot(144, 20, 60, 370, 0.14, 1500), { wait: 1500 }, { music: 'gorru' },
  { say: 'gorru', text: 'La montagna la tengo io.' },
  { say: 'atzara', text: 'Gorru! Come sei arrivato fin qui?' },
  { when: 'gorru', then: [{ say: 'gorru', text: 'Camminando sotto terra. Tu mi hai liberato. I giganti non dimenticano. Ma fai presto, piccola: è pesante.' }], otherwise: [{ say: 'gorru', text: 'Dormivo. Il rumore mi ha svegliato, e ho seguito la tua voce sotto terra. Fai presto, piccola: è pesante.' }] },
  { music: null }, { sound: 'light' }, { prop: 'porta', on: true }, { fx: 'luce', at: { x: 144, y: 8 } }, shot(144, 50, 26, 260, 0.26, 2200), { wait: 1800 }, { music: 'canto' },
  { narr: 'Ai piedi del gigante si aprì una porta di pietra. Dall\'altra parte splendeva una luce d\'oro.' },
  { enter: 'lumina', at: { x: 166, y: 62 }, look: { x: 122, y: 96 } }, { sound: 'song' }, { fx: 'luce', at: { x: 166, y: 62 } }, { look: 'atzara', at: { x: 166, y: 62 } }, { wait: 700 },
  { say: 'atzara', text: 'Lùmina! Aiutami, ti prego. Bastianu sta male, e l\'Ombra è ancora qui.' },
  { say: 'lumina', text: 'Ti avevo promesso che ci saremmo riviste. Questa è l\'ultima volta: la mia luce è quasi finita.' },
  { say: 'lumina', text: 'Oltre questa porta, non sarai più ciò che sei stata.' }, { sound: 'heart' }, { wait: 1100 },
  { narr: 'Atzara pensò a suo padre, alla nonna, agli amici. Pensò a tutte le strade fatte e a tutte le storie ascoltate.' },
  { say: 'atzara', text: 'Se salvo la mia terra, devo salvare anche i suoi ricordi. Qualcuno deve custodirli. Che cosa devo fare?' },
  { say: 'lumina', text: 'I tuoi ricordi sono luce. Puoi donarli a chi ne ha bisogno. Ma quello che doni non torna indietro.' }, shot(118, 90, 18, 215, 0.32, 1600), { look: 'atzara', at: { x: 100, y: 112 } },
  { give: 'Quale ricordo doni per guarire Bastianu?', each: each((line) => [...given({ x: 100, y: 112 }), { say: 'atzara', text: line }]), none: [{ say: 'atzara', text: 'Mi resta un solo grande ricordo. Ma ne ho tanti piccoli: il pane caldo, la pioggia sul tetto. Prendi questi.' }, ...given({ x: 100, y: 112 })] },
  { fx: 'erbe', at: { x: 100, y: 112 } }, { sound: 'heal' }, { enter: 'bastianu', at: { x: 100, y: 112 }, look: { x: 122, y: 96 } }, { wait: 700 },
  { say: 'bastianu', text: 'Non fa più male. Atzara, che cosa mi hai dato? Sento qualcosa che non è mio.' },
  { say: 'atzara', text: 'Tienilo tu. Con te è al sicuro.' }, { wait: 400 }, { sound: 'crash' }, { shake: 8 }, { look: 'atzara', at: { x: 144, y: 0 } }, shot(144, 24, 54, 350, 0.16, 1200), { say: 'gorru', text: 'Piccola. Le mie braccia tremano.' }, shot(130, 74, 22, 245, 0.28, 1500),
  { give: 'Quale ricordo doni per dare forza a Gorru?', each: each((line) => [...given({ x: 144, y: 4 }), { say: 'atzara', text: line }]), none: [{ say: 'atzara', text: 'Gorru, ti do la prima volta che ho visto il mare. È grande abbastanza anche per te.' }, ...given({ x: 144, y: 4 })] },
  { fx: 'boost', at: { x: 144, y: 8 } }, { sound: 'heal' }, { say: 'gorru', text: 'È caldo. Adesso potrei reggere due montagne.' }, { look: 'lumina', at: { x: 122, y: 96 } }, { look: 'atzara', at: { x: 166, y: 62 } }, shot(140, 82, 19, 225, 0.3, 1500),
  { say: 'lumina', text: 'Manca Arcu de Luna. Laggiù è rimasta accesa una sola lanterna, e si sta spegnendo.' }, { say: 'atzara', text: 'La mia casa.' },
  { give: 'Quale ricordo doni per riaccendere Arcu de Luna?', each: each((line) => [...given({ x: 144, y: -90 }), { say: 'atzara', text: line }]), none: [{ say: 'atzara', text: 'Allora mando laggiù la strada di casa. Io non la troverò più, ma loro sì.' }, ...given({ x: 144, y: -90 })] },
  { wait: 500 }, { look: 'bastianu', at: { x: 122, y: 96 } }, { look: 'atzara', at: { x: 100, y: 112 } }, shot(112, 98, 16, 190, 0.32, 1500),
  { when: 'promessa', then: [{ say: 'bastianu', text: 'Io mantengo la mia promessa. Ogni anno, una canzone.' }, { say: 'atzara', text: 'E io ti ascolterò. Anche se non saprò chi sei.' }], otherwise: [{ say: 'bastianu', text: 'Vai. Se dimentichi tutto, ricorderò io per tutti e due. E ogni anno verrò a cantartelo.' }, { say: 'atzara', text: 'Allora non ho più paura.' }] },
  { music: null }, { look: 'atzara', at: { x: 144, y: 10 } }, shot(144, 44, 26, 260, 0.24, 2600), { walk: 'atzara', to: { x: 144, y: 44 }, ms: 1900 }, { say: 'lumina', text: 'Tua madre è uscita da una porta come questa per diventare umana. Tu la attraversi al contrario. Sarebbe fiera di te.' }, { walk: 'atzara', to: { x: 144, y: 10 }, ms: 1900 },
  { sound: 'light' }, { fx: 'luce', at: { x: 144, y: 8 } }, { swarm: { x: 144, y: 8 }, to: { x: 144, y: -40 }, ms: 3000, gold: true }, { leave: 'atzara' }, { wait: 2200 },
  { narr: 'Il suo corpo si sciolse in migliaia di piccole luci.' },
  { fx: 'luce', at: { x: 166, y: 62 } }, { swarm: { x: 166, y: 62 }, to: { x: 144, y: 6 }, ms: 1800, gold: true }, { leave: 'lumina' }, { wait: 1500 },
  { prop: 'porta', on: false }, { learn: 'rinascita' }, { prop: 'settimo', on: true }, { sound: 'song' }, { music: 'rinascita' }, { fx: 'luce', at: { x: 144, y: 46 } }, { enter: 'atzara', at: { x: 144, y: 46 } }, { look: 'atzara', at: { x: 144, y: 160 } }, shot(144, 50, 15, 135, 0.2, 2600), { wait: 2600 },
  { narr: 'I capelli erano diventati fili d\'argento, gli occhi avevano il colore dell\'ambra. Era piccola, leggera e luminosa. Atzara era rinata Jana.' },
  { title: 'Il Canto della Rinascita', sub: 'Nuova abilità · Rinascita' }, { glow: null },
  { look: 'bastianu', at: { x: 144, y: 46 } }, shot(126, 78, 20, 230, 0.28, 1700), { say: 'bastianu', text: 'Sei... sei ancora tu?' },
  { say: 'atzara', text: 'Credo di sì. So ancora il tuo nome, Bastianu. E so che non abbiamo finito.' }, { walk: 'atzara', to: { x: 118, y: 92 }, ms: 1200, along: true },
  { sound: 'bellow' }, { shake: 9 }, { swarm: { x: 250, y: 60 }, to: WEARY, ms: 1200 }, { wait: 1200 }, { fx: 'ombra', at: WEARY }, { enter: 'ismentigadu', at: WEARY, look: { x: 118, y: 92 } }, { look: 'atzara', at: WEARY }, { look: 'bastianu', at: WEARY }, shot(140, 70, 34, 290, 0.22, 1200), { wait: 1000 },
  { title: 'Su Re Ismentigadu', sub: 'Il dolore che nessuno ricorda' }, { music: 're' },
  { say: 'ismentigadu', text: 'Fa male. Fa male tutto. Fatelo smettere!' },
  { say: 'atzara', text: 'Bastianu, suona. Dobbiamo aprire una strada in mezzo a quel buio. Il bambino è là dentro.' },
];

const HEART_CLEAR: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false }, { prop: 'porta', on: false }, { prop: 'settimo', on: true }, { prop: 'crolli', on: true },
  { enter: 'gorru', at: BEHIND }, { enter: 'ismentigadu', at: WEARY, look: { x: 124, y: 88 } }, { enter: 'atzara', at: { x: 116, y: 92 }, look: WEARY }, { enter: 'bastianu', at: { x: 90, y: 104 }, look: WEARY },
  shot(140, 68, 30, 280, 0.24, 0), { music: null }, { fade: 'scena', ms: 1400 }, { wait: 700 }, { sound: 'breath' }, { wait: 1900 }, { sound: 'breath' }, { wait: 1700 },
  { say: 'bastianu', text: 'È in ginocchio. Adesso puoi chiuderlo di nuovo sotto la montagna.' },
  { say: 'atzara', text: 'No. Rinchiuderlo significherebbe ripetere l\'errore che ci ha portati fin qui.' }, { walk: 'atzara', to: { x: 132, y: 74 }, ms: 1300 }, { look: 'atzara', at: WEARY }, shot(148, 70, 19, 215, 0.26, 1700),
  { say: 'atzara', text: 'Cunfortu.' }, { sound: 'heart' }, { wait: 1300 },
  { fx: 'luce', at: WEARY }, { sound: 'light' }, { leave: 'ismentigadu' }, { enter: 'pizzinnu', at: WEARY, look: { x: 132, y: 74 } }, { wait: 900 }, { music: 'casa' },
  { say: 'pizzinnu', as: COMFORT, text: 'Era il mio nome. Nessuno lo diceva più da tanto tempo.' },
  { say: 'atzara', text: 'Ti hanno affidato il dolore del mondo e poi ti hanno dimenticato. Ma nessuno dovrebbe portarlo da solo. Lascia che ne tenga un po\' anch\'io.' },
  { say: 'pizzinnu', as: COMFORT, text: 'Come si fa?' },
  { say: 'atzara', text: 'Io ti do il ricordo più prezioso che ho. È quello di mia madre.' }, { wait: 600 },
  { when: 'madre', then: [{ say: 'atzara', text: 'La sua voce che mi chiama. L\'ho sentita una volta sola, e mi è bastata.' }, { forget: 'madre' }], otherwise: [{ say: 'atzara', text: 'È piccolo: il caldo delle sue braccia, prima di dormire.' }] },
  { when: 'ninna', then: [{ say: 'atzara', text: 'E la sua ninna nanna. Sono solo tre note, ma fanno passare la paura.' }, { forget: 'ninna' }] },
  { sound: 'song' }, { glow: { x: 146, y: 66 } }, { swarm: { x: 136, y: 74 }, to: WEARY, ms: 2600, gold: true }, { wait: 2600 },
  { say: 'pizzinnu', as: COMFORT, text: 'È bello. E fa male. Tutte e due le cose insieme.' },
  { say: 'atzara', text: 'Sì. Quando manca a me, adesso manca un po\' anche a te. Così pesa la metà.' }, { wait: 500 },
  { say: 'pizzinnu', as: COMFORT, text: 'Nessuno... mi aveva mai detto che potevo chiedere aiuto.' }, { sound: 'heart' }, { wait: 900 },
  { mood: 'alba', ms: 4200 }, { music: 'rinascita' }, { fx: 'luce', at: WEARY }, { glow: WEARY }, { swarm: WEARY, to: { x: 144, y: -120 }, ms: 4000, gold: true }, { leave: 'pizzinnu' }, shot(144, 40, 40, 340, 0.2, 3600), { wait: 1700 }, { prop: 'fiori', on: true }, { prop: 'porta', on: true }, { sound: 'heal' }, { wait: 1900 }, { glow: null },
  { narr: 'Il buio si sciolse come neve al sole. Le sorgenti ricominciarono a scorrere, e nella pietra spuntarono i fiori.' },
  { say: 'gorru', text: 'La montagna sta ferma da sola. Resto ancora un po\'. Mi piace il sole.' },
  shot(118, 88, 18, 210, 0.3, 1700), { look: 'atzara', at: { x: 96, y: 104 } }, { look: 'bastianu', at: { x: 136, y: 74 } }, { say: 'bastianu', text: 'Hai battuto il Re dell\'Ombra chiamandolo per nome. Questa in piazza non me la crede nessuno.' },
  { say: 'atzara', text: 'Tu raccontala lo stesso. Adesso andiamo a casa, finché mi ricordo la strada.' },
];

const HOME_END: Scene = [
  { fade: 'nero', ms: 900 }, { set: 'villaggio', mood: 'alba' }, { foes: false }, { prop: 'nera', on: false }, { prop: 'getti', on: true }, { prop: 'rovina', on: false }, { prop: 'luna', on: false }, { prop: 'stelle', on: false }, { prop: 'fiore', on: false }, { music: 'casa' }, { leave: 'atzara' },
  { enter: 'padre', at: { x: 178, y: 118 }, as: { lying: true } }, { enter: 'gavinu', at: { x: 226, y: 120 }, look: { x: 178, y: 118 } }, shot(150, 66, 34, 360, 0.26, 0), shot(168, 102, 17, 225, 0.32, 6500), { fade: 'scena', ms: 1500 }, { wait: 3000 },
  { narr: 'Ad Arcu de Luna l\'acqua era tornata limpida. Uno dopo l\'altro, gli abitanti aprirono gli occhi.' },
  { sound: 'heal' }, { enter: 'padre', at: { x: 178, y: 118 }, look: { x: 226, y: 120 } }, { wait: 700 }, { say: 'padre', text: 'Che sonno lungo. Dov\'è mia figlia? Dov\'è Atzara?' },
  { say: 'gavinu', text: 'Sta arrivando. Me l\'ha promesso lei.' }, { enter: 'elene', at: { x: 252, y: 88 } }, { walk: 'elene', to: { x: 206, y: 98 }, ms: 2000 }, { look: 'elene', at: { x: 178, y: 118 } }, { look: 'padre', at: { x: 206, y: 98 } },
  { say: 'elene', text: 'Eccomi, eccomi! Ero al nuraghe con la mia lanterna. Qualcuno doveva tenere acceso almeno un fuoco.' },
  { sound: 'light' }, { swarm: { x: 90, y: 10 }, to: { x: 142, y: 116 }, ms: 2200, gold: true }, { wait: 1900 }, { enter: 'atzara', at: { x: 142, y: 116 }, look: { x: 178, y: 118 } }, { enter: 'bastianu', at: { x: 112, y: 126 }, look: { x: 178, y: 118 } }, { look: 'padre', at: { x: 142, y: 116 } }, { look: 'elene', at: { x: 142, y: 116 } }, { look: 'gavinu', at: { x: 142, y: 116 } }, shot(158, 108, 15, 190, 0.3, 1900), { wait: 1500 },
  { say: 'elene', text: 'Le Janas sono minuscole, e abitano le rocce. L\'ho sempre detto, io.' }, { wait: 500 },
  { say: 'padre', text: 'Atzara? Sei tu?' }, { music: null }, { wait: 800 },
  { when: 'padre', then: [{ say: 'atzara', text: 'Le tue mani odorano di castagno. Questo me lo ricordo ancora, papà.' }, { say: 'padre', text: 'Allora vieni qui. Tienile finché vuoi.' }],
    otherwise: [{ say: 'atzara', text: 'Lei ha gli occhi buoni. Ci conosciamo?' }, { wait: 900 }, { say: 'padre', text: 'Sì. Ti ho insegnato a camminare. Non importa, piccola mia. Ricordo io per entrambi.' }] }, { sound: 'heart' }, { wait: 1100 }, { music: 'rinascita' },
  { when: 'fuoco', then: [{ say: 'atzara', text: 'Nonna, stasera racconti ancora una storia? Così la porto con me.' }, { say: 'elene', text: 'Te le racconto tutte. Una per ogni sera che starai lontana.' }], otherwise: [{ say: 'elene', text: 'Sono la tua nonna. Siediti vicino al fuoco: ti racconto la storia di una pastora che non credeva alle leggende.' }] },
  { narr: 'Restò con loro fino a sera. Poi la montagna la chiamò, perché il Filo della Vita aveva di nuovo una custode.' },
  { fade: 'nero', ms: 1600 }, { music: null }, { leave: 'atzara' }, { leave: 'padre' }, { leave: 'elene' }, { leave: 'gavinu' }, { leave: 'bastianu' }, { wait: 700 },
  // ---- epilogo ----
  { mood: 'notte', ms: 0 }, { prop: 'luna', on: true }, { prop: 'stelle', on: true }, { enter: 'cantadore', at: { x: 214, y: 176 } },
  { title: 'La custode delle storie', sub: 'Epilogo · Molti anni dopo' },
  shot(150, -40, 92, 440, 0.06, 0), { fade: 'scena', ms: 2000 }, shot(158, 80, 26, 270, 0.26, 9000), { wait: 1500 },
  { narr: 'Passarono molti anni. Ad Arcu de Luna si racconta ancora di una ragazza che attraversò la Sardegna per salvare il suo paese.' },
  { narr: 'Alcuni dicono che sia morta. Altri dicono che viva dentro la montagna.' },
  { walk: 'cantadore', to: { x: 178, y: 112 }, ms: 4200 }, { look: 'cantadore', at: FOUNTAIN },
  { narr: 'Bastianu è diventato vecchio, e gira ancora l\'isola con la sua musica. Ma ogni anno, nella notte di luna piena, torna alla sorgente del villaggio.' }, shot(164, 98, 16, 195, 0.3, 2600), { sound: 'pick' }, { glow: { x: 163, y: 110 } }, { prop: 'fiore', on: true }, { wait: 600 }, { glow: null },
  { narr: 'Lascia un piccolo fiore vicino all\'acqua. Poi comincia a suonare.' }, { music: 'canzone' }, { wait: 2600 },
  { say: 'cantadore', text: 'Anche quest\'anno sono venuto. Le ginocchia si lamentano, ma una promessa è una promessa.' }, { wait: 2200 },
  { sound: 'light' }, { swarm: { x: 70, y: -20 }, to: { x: 138, y: 112 }, ms: 3000, gold: true }, { wait: 2700 }, { fx: 'luce', at: { x: 138, y: 112 } }, { enter: 'atzara', at: { x: 138, y: 112 }, look: { x: 178, y: 112 } }, { look: 'cantadore', at: { x: 138, y: 112 } }, shot(158, 108, 13, 165, 0.26, 2600), { wait: 2000 },
  { narr: 'Una minuscola figura luminosa era uscita dalle rocce. Era Atzara.' },
  { narr: 'Non ricordava più il nome del musicista, né il proprio villaggio, né il volto di suo padre.' },
  { narr: 'Ma quella melodia svegliò qualcosa dentro di lei. Una lacrima di luce le scivolò lungo il viso.' }, { sound: 'heart' }, { wait: 1000 },
  { say: 'cantadore', text: 'Ti ricordi di me?' }, { wait: 2200 },
  { say: 'atzara', text: 'Non conosco il tuo nome. Ma quando suoni... è come se una porta si aprisse dentro di me. E dall\'altra parte ci fosse casa.' }, { wait: 1500 },
  { when: 'promessa', then: [{ say: 'atzara', text: 'Mi sembra di averla aspettata tutto l\'anno. È strano, vero?' }],
    otherwise: [{ when: 'padre', then: [{ say: 'atzara', text: 'Quando la sento, mi torna in mente un profumo di castagno. Mi piace, e non so perché.' }],
      otherwise: [{ when: 'fuoco', then: [{ say: 'atzara', text: 'Quando la sento, mi sembra di stare seduta davanti a un fuoco. E non ho freddo.' }],
        otherwise: [{ when: 'gorru', then: [{ say: 'atzara', text: 'Ha un battito lento e forte. Come una montagna che respira.' }], otherwise: [{ say: 'atzara', text: 'Me la canti ancora una volta?' }] }] }] }] },
  { say: 'cantadore', text: 'Tornerò l\'anno prossimo. E quello dopo ancora. Finché queste mani sapranno suonare.' }, { wait: 900 },
  { sound: 'light' }, { fx: 'luce', at: { x: 138, y: 112 } }, { swarm: { x: 138, y: 112 }, to: { x: 120, y: -140 }, ms: 4200, gold: true }, { leave: 'atzara' }, { look: 'cantadore', at: { x: 138, y: 0 } }, shot(144, -50, 94, 440, 0.06, 7000), { wait: 3600 },
  { narr: 'La piccola Jana scomparve tra le stelle.' },
  { narr: 'E da quella notte, si racconta che chiunque si perda tra le montagne della Sardegna possa incontrare una luce gentile pronta a indicargli la strada.' },
  { narr: 'Una luce che non chiede nulla. Che non pretende di essere ricordata.' },
  { narr: 'Perché finché qualcuno le racconta, nemmeno le storie dimenticate muoiono davvero.' }, { wait: 900 },
  { title: 'Fine', sub: 'Atzara: Il Canto delle Janas · Una storia di Cristiano' },
  { fade: 'nero', ms: 2600 }, { music: null }, { glow: null },
];

export const STORY: Record<Place['id'], Partial<Record<Moment, Scene>>> = {
  villaggio: { arrive: PROLOGUE, clear: VILLAGE_CLEAR },
  vigna: { arrive: VINE_ARRIVE, clear: VINE_CLEAR },
  nuraghe: { arrive: TOWER_ARRIVE, rise: TOWER_RISE, clear: TOWER_CLEAR },
  bosco: { arrive: WOOD_ARRIVE, rise: WOOD_RISE, clear: WOOD_CLEAR, end: WOOD_END },
  campo: { arrive: CAMP_ARRIVE, clear: CAMP_CLEAR },
  galleria: { arrive: DIG_ARRIVE, echo: DIG_ECHO, clear: DIG_CLEAR },
  sala: { arrive: HALL_ARRIVE, rise: HALL_RISE, rise2: HALL_RISE2, clear: HALL_CLEAR, end: CAMP_END },
  piazza: { arrive: FEAST_ARRIVE, clear: FEAST_CLEAR },
  vicoli: { arrive: ALLEY_ARRIVE, echo: ALLEY_ECHO, clear: ALLEY_CLEAR },
  santuario: { arrive: DOMUS_ARRIVE, rise: DOMUS_RISE, rise2: DOMUS_RISE2, clear: DOMUS_CLEAR, end: FEAST_END },
  filari: { arrive: ROWS_ARRIVE, clear: ROWS_CLEAR },
  laghetto: { arrive: POOL_ARRIVE, echo: POOL_ECHO, clear: POOL_CLEAR },
  pozzo: { arrive: DEEP_ARRIVE, rise: DEEP_RISE, rise2: DEEP_RISE2, clear: DEEP_CLEAR, end: POOL_END },
  porto: { arrive: PORT_ARRIVE, clear: PORT_CLEAR },
  spiaggia: { arrive: SHORE_ARRIVE, echo: SHORE_ECHO, clear: SHORE_CLEAR },
  grotta: { arrive: LOOM_ARRIVE, rise: LOOM_RISE, rise2: LOOM_RISE2, clear: LOOM_CLEAR, end: PORT_END },
  altopiano: { arrive: HIGH_ARRIVE, clear: HIGH_CLEAR },
  necropoli: { arrive: NECRO_ARRIVE, echo: NECRO_ECHO, clear: NECRO_CLEAR },
  ipogeo: { arrive: ROCK_ARRIVE, rise: ROCK_RISE, rise2: ROCK_RISE2, clear: ROCK_CLEAR, end: HIGH_END },
  sentiero: { arrive: TRAIL_ARRIVE, clear: TRAIL_CLEAR },
  caverne: { arrive: CRYSTAL_ARRIVE, echo: CRYSTAL_ECHO, clear: CRYSTAL_CLEAR },
  cuore: { arrive: HEART_ARRIVE, rise: HEART_RISE, rise2: HEART_RISE2, clear: HEART_CLEAR, end: HOME_END },
};

/** Che cosa dice chi si incontra per strada, prima di raccontare la sua storia. */
export const TALKS: Record<NonNullable<Find['who']>, Scene> = {
  bisente: [
    { say: 'bisente', text: 'Fermati un momento, ragazza. Le ombre non mi vedono, se sto zitto accanto alle mie viti.' },
    { say: 'atzara', text: 'Tziu Bisente, perché non scappate anche voi?' },
    { say: 'bisente', text: 'E chi resta con la vigna? Qui si fa il vino da prima dei nuraghi. Tieni, bevi con prudenza. E passa alle spalle di quelle bestie, non davanti.' },
  ],
  filumena: [
    { say: 'filumena', text: 'Piano, figlia mia. Cerco le erbe che crescono solo quando la luna è rossa.' },
    { say: 'atzara', text: 'Non avete paura, da sola, vicino a quella porta nella roccia?' },
    { say: 'filumena', text: 'Paura di chi? Quella è una casa delle Janas. Se ti chiamano, rispondi con educazione. E prendi qualcosa per la strada.' },
  ],
  efis: [
    { say: 'efis', text: 'Non dire a Luxia che sono sceso. Mi sono vergognato di averti lasciata andare da sola.' },
    { say: 'atzara', text: 'Efis! E le ombre?' },
    { say: 'efis', text: 'Me ne sto fermo e buono. Senti, qui i vecchi accendevano le lanterne sempre nello stesso ordine. Se la montagna ricorda qualcosa, ricorda quello.' },
  ],
  mascherata: [
    { say: 'mascherata', text: 'Sei tu, la ragazza senza maschera. Io qui vengo ad ascoltare. Una volta, a quest\'ora, in questo vicolo si cantava.' },
    { say: 'atzara', text: 'Ti manca?' },
    { say: 'mascherata', text: 'Non lo so. Però i piedi mi portano sempre qui. Tieni, questo lo tenevo per chi avesse avuto fame.' },
  ],
  mariedda: [
    { say: 'mariedda', text: 'Sst! Il nonno crede che io sia al porto. Volevo vedere se qui c\'è un po\' di vento per l\'aquilone.' },
    { say: 'atzara', text: 'È pericoloso, Mariedda. Le pupias girano dappertutto.' },
    { say: 'mariedda', text: 'Ma ci sono le voci perdute! Se le prendi per mano ti seguono. Però se qualcuno ti corre dietro si spaventano, come me.' },
  ],
  larentu: [
    { say: 'larentu', text: 'Non fateci caso. Ho portato un pezzo di pane alle piccole, come faceva mia nonna.' },
    { say: 'atzara', text: 'Ne saranno felici, Tziu Larentu. E Murru?' },
    { say: 'larentu', text: 'Con le pecore. Ora che ricordo il suo nome, mi ascolta. Tenete, ne ho portato anche per voi. E attenti a quel filo: mia nonna diceva che non deve mai incrociarsi.' },
  ],
};
