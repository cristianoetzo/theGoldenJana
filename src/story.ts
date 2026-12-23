import type { SoundName } from './sfx';
import { DOMUS, FOUNTAIN, PLACES, STELE, type Element, type FoeKind, type MemoryId, type Mood, type Place, type Point, type SongId } from './tuning';

/** Chi compare nelle scene oltre ad Atzara: persone della storia e i nemici che parlano. */
export type Extra = 'elene' | 'padre' | 'gavinu' | 'jana' | 'madre' | 'efis' | 'luxia' | 'gorru' | Extract<FoeKind, 'erchitu' | 'mangiadora' | 'mere' | 'suta'>;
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
  | { sound: SoundName }
  | { shake: number }
  | { music: 'notte' | 'casa' | 'canto' | 'miniera' | 'gorru' | null };

export type Scene = Step[];
export type Moment = 'arrive' | 'echo' | 'rise' | 'rise2' | 'clear' | 'end';

export const VOICES: Record<Voice, string> = {
  atzara: 'Atzara', elene: 'Nonna Elene', padre: 'Il padre', gavinu: 'Tziu Gavinu', jana: 'La Jana dei ricordi', madre: 'Una voce di donna', erchitu: 'Su Erchitu', mangiadora: 'Sa Mangiadora de Memorias', voce: 'Una voce di bambina',
  efis: 'Efis', luxia: 'Luxia', gorru: 'Gorru', mere: 'Su Mere', suta: 'Sa Cosa de Suta',
};

const shot = (x: number, y: number, high: number, far: number, pitch: number, ms?: number): Step => ({ shot: { at: { x, y }, high, far, pitch }, ms });
const [villaggio, vigna, nuraghe, bosco, campo, galleria, sala] = PLACES;
const hearth = { x: 206, y: 118 }, ring = nuraghe.encounters.at(-1)!, den = bosco.encounters.at(-1)!;
const STRANGER = 'Un viandante';

// ---- Prologo: la notte in cui tacquero le stelle ----

const PROLOGUE: Scene = [
  { fade: 'nero', ms: 0 },
  { foes: false }, { set: 'villaggio', mood: 'notte' }, { music: 'casa' }, { prop: 'nera', on: false }, { prop: 'getti', on: true },
  { enter: 'atzara', at: { x: 176, y: 112 }, look: { x: 260, y: 112 } }, { enter: 'elene', at: { x: 236, y: 108 }, look: hearth }, { enter: 'padre', at: { x: 214, y: 88 }, look: { x: 206, y: 150 } }, { glow: hearth, fire: true },
  { narr: 'Nel cuore della Sardegna, dove il vento sembra sussurrare parole dimenticate, sorge il villaggio di Arcu de Luna.' },
  shot(150, 60, 50, 420, 0.3, 0), shot(206, 100, 18, 220, 0.32, 9000),
  { fade: 'scena', ms: 1600 }, { wait: 1200 },
  { narr: 'Ogni sera, davanti al fuoco, nonna Elene raccontava.' },
  { say: 'elene', text: 'Le Janas sono minuscole, e abitano le rocce. Custodiscono tesori che nessuno vede.' },
  { say: 'atzara', text: 'Nonna, ho diciassette anni. Le Janas lasciale ai bambini.' },
  { say: 'padre', text: 'Lasciala dire, Atzara. Un fuoco senza storie scalda la metà.' },
  { say: 'elene', text: 'E nelle notti cattive cammina Su Erchitu: un bue bianco, con due candele accese sulle corna. Chi le spegne con un soffio libera un uomo.' },
  { say: 'atzara', text: 'Nessuno ha mai visto un bue con le candele.' },
  { say: 'elene', text: 'Nessuno che sia poi tornato a raccontarlo.' },
  { fade: 'nero', ms: 700 },
  { set: 'nuraghe', mood: 'notte' }, { glow: null }, { leave: 'atzara' }, { leave: 'elene' }, { leave: 'padre' },
  { music: null }, shot(170, -10, 88, 470, 0.1, 0), shot(182, -20, 98, 420, 0.06, 9000),
  { fade: 'scena', ms: 900 }, { wait: 900 },
  { mood: 'rossa', ms: 3200 }, { sound: 'bellow' }, { wait: 3000 },
  { narr: 'Quella notte la luna diventò rossa.' },
  { music: 'canto' },
  { narr: 'Gli animali fuggirono dai boschi. Le sorgenti smisero di scorrere. E dal nuraghe che domina la valle si levò un canto.' },
  { title: 'Atzara', sub: 'Il Canto delle Janas' },
  { fade: 'nero', ms: 900 }, { music: null },
  { set: 'villaggio', mood: 'alba' }, { prop: 'nera', on: true }, { prop: 'getti', on: false },
  { enter: 'padre', at: { x: 178, y: 118 }, as: { lying: true } }, { enter: 'atzara', at: { x: 206, y: 176 }, look: { x: 190, y: 120 } },
  { enter: 'elene', at: { x: 216, y: 84 }, look: { x: 150, y: 90 } },
  { narr: 'Al mattino l\'acqua del villaggio era nera. Chiunque la bevesse cadeva in un sonno da cui nessuno sapeva svegliarlo.' },
  shot(150, 84, 14, 180, 0.42, 0), shot(180, 100, 14, 215, 0.36, 6000),
  { fade: 'scena', ms: 900 },
  { walk: 'atzara', to: { x: 206, y: 124 }, ms: 1000 }, { look: 'atzara', at: { x: 170, y: 118 } },
  { say: 'atzara', text: 'Padre! Padre, svegliati!' },
  { say: 'elene', text: 'Non può sentirti. Ha bevuto alla fontana, come gli altri.' },
  { walk: 'elene', to: { x: 180, y: 86 }, ms: 1400 }, { look: 'elene', at: FOUNTAIN },
  shot(166, 88, 15, 190, 0.34, 2600),
  { say: 'elene', text: 'Su Scurigore est torrende.' },
  { say: 'atzara', text: 'Non te l\'ho mai sentito dire.' },
  { say: 'elene', text: 'L\'Oscurità sta tornando.' },
  { look: 'elene', at: { x: 206, y: 124 } }, shot(190, 98, 16, 205, 0.32, 2600), { music: 'casa' },
  { say: 'elene', text: 'Un tempo Su Filu de sa Vida, il Filo della Vita, univa uomini, animali, foreste e montagne. Lo custodivano le Janas.' },
  { say: 'elene', text: 'Su Re de s\'Ombra volle prenderselo, per togliere agli uomini i loro ricordi. Le Janas lo chiusero sotto le montagne, e ci lasciarono quasi tutta la loro magia.' },
  { say: 'elene', text: 'Ora il sigillo si spezza. In sette santuari dormono i Sette Canti della Terra. Qualcuno deve risvegliarli.' },
  { say: 'atzara', text: 'Io so badare alle pecore, nonna. Non alle leggende.' },
  { walk: 'elene', to: { x: 192, y: 104 }, ms: 900 }, { look: 'elene', at: { x: 206, y: 124 } },
  { say: 'elene', text: 'Allora prendi questo. Una spirale e sette stelle: tua madre lo portava sempre.' },
  { fx: 'boost', at: { x: 206, y: 124 } }, { sound: 'light' }, { glow: { x: 206, y: 122 } }, { wait: 900 },
  { say: 'elene', text: 'Diceva che un giorno avrebbe trovato la strada per tornare a casa.' },
  { glow: null }, { music: null }, { sound: 'swarm' }, { shake: 4 }, { swarm: FOUNTAIN, to: { x: 60, y: 50 }, ms: 2600 }, { fx: 'ombra', at: FOUNTAIN }, { wait: 900 },
  { say: 'elene', text: 'Ombre! Escono dall\'acqua. Il vento le disperde, Atzara: chiama il maestrale!' },
  { fade: 'nero', ms: 400 }, { foes: true }, { leave: 'padre' }, { leave: 'elene' }, { enter: 'atzara', at: villaggio.start }, shot(144, 100, 24, 380, 0.46, 0), { fade: 'scena', ms: 500 },
];

const VILLAGE_CLEAR: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 166, y: 58 }, look: { x: 230, y: 58 } }, { enter: 'elene', at: { x: 210, y: 54 }, look: { x: 166, y: 58 } },
  shot(188, 50, 17, 210, 0.32, 0), { music: 'casa' },
  { fade: 'scena', ms: 500 },
  { say: 'atzara', text: 'Le ombre hanno paura del pendente. Perché?' },
  { say: 'elene', text: 'Perché ricorda la mano che lo portava. Vai, prima che scenda un\'altra notte.' },
  { say: 'atzara', text: 'E mio padre?' },
  { say: 'elene', text: 'Resto io con lui. Gli racconterò le storie, così avrà una voce da seguire.' },
  { say: 'elene', text: 'Passa per le vigne, poi per il nuraghe. Il primo santuario è nel bosco dei lecci.' },
  { say: 'atzara', text: 'Il bosco dove nessuno va mai.' },
  { say: 'elene', text: 'Nessuno che si ricordi di esserci andato.' },
  shot(178, 10, 20, 250, 0.32, 1800), { sound: 'win' }, { wait: 1900 },
  { leave: 'elene' },
];

const VINE_ARRIVE: Scene = [
  { enter: 'atzara', at: { x: 144, y: 186 } },
  shot(170, 0, 60, 420, 0.2, 0), shot(144, 90, 22, 300, 0.36, 7000), { music: 'casa' },
  { wait: 2600 },
  { narr: 'Camminò tutto il giorno. Al tramonto arrivò all\'ultima vigna, dove i grilli avevano smesso di cantare.' },
  { walk: 'atzara', to: vigna.start, ms: 900 },
  shot(vigna.start.x, vigna.start.y - 10, 18, 235, 0.34, 1800),
  { say: 'atzara', text: 'I cinghiali non scendono tra i filari finché c\'è luce.' },
  { say: 'atzara', text: 'No. Quelli non sono cinghiali.' },
];

const VINE_CLEAR: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 144, y: 46 }, look: { x: 144, y: 150 } },
  shot(144, 50, 17, 215, 0.3, 0), { music: 'casa' },
  { fade: 'scena', ms: 500 },
  { say: 'atzara', text: 'Da quassù Arcu de Luna sembra soltanto addormentato.' },
  { say: 'atzara', text: 'Torno presto, padre. Tu non smettere di ascoltare la nonna.' },
  { look: 'atzara', at: { x: 144, y: 0 } },
  shot(160, -10, 44, 330, 0.24, 2600), { sound: 'win' }, { wait: 2300 },
];

const TOWER_ARRIVE: Scene = [
  { enter: 'atzara', at: { x: 144, y: 186 } },
  shot(176, -10, 88, 450, 0.1, 0), shot(144, 20, 34, 340, 0.26, 7000), { music: 'canto' },
  { wait: 3000 },
  { narr: 'La luna era ancora rossa. Il canto usciva dalla torre, basso, come da una gola di pietra.' },
  { walk: 'atzara', to: nuraghe.start, ms: 900 },
  shot(nuraghe.start.x, nuraghe.start.y - 10, 18, 235, 0.34, 1800),
  { say: 'atzara', text: 'Sono solo pietre. Sono solo pietre.' },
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
  { say: 'atzara', text: 'Un bue bianco. Due candele sulle corna. Nonna, avevi ragione tu.' },
  { say: 'atzara', text: 'Con un soffio, dicevi. Maestrale, adesso!' },
];

const TOWER_CLEAR: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 118, y: 84 }, look: { x: 170, y: 84 } }, { enter: 'erchitu', at: { x: 164, y: 76 }, look: { x: 118, y: 84 }, as: { dark: true } },
  shot(142, 78, 18, 205, 0.3, 0), { music: null },
  { fade: 'scena', ms: 700 }, { wait: 500 },
  { say: 'atzara', text: 'Va\' in pace, chiunque tu fossi.' },
  { sound: 'wind' }, { fx: 'luce', at: { x: 164, y: 76 } }, { wait: 450 }, { leave: 'erchitu' }, { fx: 'vento', at: { x: 164, y: 76 } }, { wait: 900 },
  { narr: 'Il bue chinò la testa e diventò vento. Per un istante, nel vento, ci fu il volto di un uomo.' },
  shot(118, 78, 17, 195, 0.3, 2200),
  { say: 'atzara', text: 'Allora è vero. È tutto vero.' },
  { glow: { x: 118, y: 80 } }, { sound: 'light' }, { fx: 'boost', at: { x: 118, y: 84 } }, { wait: 900 },
  { narr: 'Il pendente cominciò a brillare.' },
  { say: 'voce', text: 'Finalmente sei arrivata.' },
  { look: 'atzara', at: DOMUS },
  { say: 'atzara', text: 'Chi sei? Dove sei?' },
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
  { say: 'gavinu', as: STRANGER, text: 'Oh. Buongiorno, o buonasera. Tu sai chi sono io?' },
  { say: 'atzara', text: 'No, tziu. Non lo sapete voi?' },
  { say: 'gavinu', as: STRANGER, text: 'Avevo un nome. L\'ho appoggiato da qualche parte, tra gli alberi, e non lo trovo più.' },
  { say: 'gavinu', as: STRANGER, text: 'Qui passa Sa Mangiadora de Memorias. Comincia dalle cose piccole: un odore, una canzone.' },
  { say: 'atzara', text: 'Una canzone... Com\'era quella che mi cantava mia madre?' },
  { say: 'gavinu', as: STRANGER, text: 'Ecco. Ha cominciato anche con te. Sbrigati, ragazza, finché ricordi perché sei venuta.' },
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
  { say: 'mangiadora', text: 'Che bei ricordi porti addosso. Il fuoco di una nonna. Le mani di un padre.' },
  { say: 'atzara', text: 'Ridammi la canzone di mia madre.' },
  { say: 'mangiadora', text: 'Se non la tengo io, chi la tiene? Voi dimenticate tutto. I nomi, i morti, le promesse. Avete dimenticato anche me.' },
  { say: 'mangiadora', text: 'Ho fame, bambina. Senza ricordi scompaio.' },
];

const spareHer: Scene = [
  { say: 'atzara', text: 'Tu ricordavi per tutti, e nessuno ha ricordato te. Adesso lo faccio io.' },
  { glow: { x: 166, y: 74 } }, { swarm: { x: 118, y: 80 }, to: { x: 166, y: 76 }, ms: 1900, gold: true }, { sound: 'song' }, { wait: 1700 },
  { fx: 'luce', at: { x: 166, y: 76 } }, { shake: 3 }, { wait: 400 }, { leave: 'mangiadora' }, { enter: 'jana', at: { x: 164, y: 78 }, look: { x: 118, y: 84 } }, { fx: 'break', at: { x: 166, y: 76 } }, { wait: 900 },
  { music: 'casa' }, shot(142, 78, 17, 180, 0.3, 2200),
  { say: 'jana', text: 'Ero la Jana che custodiva i ricordi degli uomini. Ero. Sono.' },
  { say: 'jana', text: 'Riprenditi la tua canzone, Atzara. È la più bella che abbia mai rubato.' },
  { remember: 'jana' }, { fx: 'erbe', at: { x: 118, y: 84 } }, { sound: 'heal' }, { wait: 700 },
  { enter: 'gavinu', at: { x: 80, y: 150 } }, shot(126, 86, 18, 220, 0.32, 1800), { walk: 'gavinu', to: { x: 84, y: 92 }, ms: 1500 }, { look: 'gavinu', at: { x: 118, y: 90 } }, { look: 'atzara', at: { x: 80, y: 88 } },
  { say: 'gavinu', text: 'Gavinu! Mi chiamo Gavinu! Ho una casa, e una moglie che mi aspetta per cena!' },
  { say: 'atzara', text: 'Allora correte, tziu Gavinu. Prima che si freddi.' },
  { leave: 'gavinu' }, { look: 'atzara', at: { x: 170, y: 84 } },
  { say: 'jana', text: 'Il primo Canto è tuo. Ricorda anche per chi non può più farlo.' },
  { fx: 'luce', at: { x: 164, y: 78 } }, { leave: 'jana' }, { glow: null },
];

const slayHer: Scene = [
  { say: 'atzara', text: 'Hai preso troppo, a troppe persone.' },
  { sound: 'whip' }, { fx: 'break', at: { x: 166, y: 76 } }, { shake: 6 }, { wait: 300 }, { sound: 'break' }, { leave: 'mangiadora' }, { swarm: { x: 166, y: 76 }, to: { x: 230, y: -20 }, ms: 2600, gold: true }, { wait: 2000 },
  { music: null },
  { narr: 'Svanì senza un grido. I ricordi che aveva rubato si sparsero tra gli alberi, e nessuno seppe più di chi fossero.' },
  { enter: 'gavinu', at: { x: 80, y: 150 } }, shot(126, 86, 18, 220, 0.32, 1800), { walk: 'gavinu', to: { x: 84, y: 92 }, ms: 1800 }, { look: 'gavinu', at: { x: 118, y: 90 } }, { look: 'atzara', at: { x: 80, y: 88 } },
  { say: 'gavinu', as: STRANGER, text: 'È finita? Allora perché non so ancora come mi chiamo?' },
  { forget: 'ninna' },
  { say: 'atzara', text: 'La canzone di mia madre... Non c\'è più. So che c\'era, e non c\'è più.' },
  { leave: 'gavinu' },
];

const WOOD_CLEAR: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 118, y: 84 }, look: { x: 170, y: 84 } }, { enter: 'mangiadora', at: { x: 166, y: 76 }, look: { x: 118, y: 84 }, as: { dark: true } },
  shot(142, 78, 22, 220, 0.3, 0), { music: null },
  { fade: 'scena', ms: 700 },
  { narr: 'La maschera si incrinò. Dietro non c\'era un mostro.' },
  { say: 'mangiadora', text: 'Un tempo erano gli uomini a portarmi i ricordi. Venivano in tanti. Poi in pochi. Poi più nessuno.' },
  { say: 'atzara', text: 'Eri una Jana.' },
  { say: 'mangiadora', text: 'Forse. Non ricordo chi ero.' },
  { choose: 'Che cosa fa Atzara?', options: [
    { label: 'Restituirle il ricordo di chi era', note: 'Atzara porterà con sé anche la sua memoria.', then: spareHer },
    { label: 'Distruggerla', note: 'Non ruberà più nulla, ma ciò che ha preso andrà perduto.', then: slayHer },
  ] },
  { fade: 'nero', ms: 500 }, { enter: 'atzara', at: { x: 186, y: 58 }, look: STELE },
  shot(160, 34, 26, 230, 0.28, 0), shot(158, 28, 27, 205, 0.24, 7000), { fade: 'scena', ms: 600 }, { wait: 500 },
  { prop: 'spenta', on: false }, { prop: 'canto', on: true }, { glow: { x: 144, y: 34 } }, { sound: 'song' }, { fx: 'luce', at: { x: 144, y: 40 } }, { swarm: STELE, to: { x: 186, y: 58 }, ms: 2600, gold: true }, { wait: 1200 },
  { learn: 'memoria' }, { title: 'Il Canto della Memoria', sub: 'Nuova abilità · Eco del Passato' },
  { look: 'atzara', at: { x: 80, y: 56 } },
  { say: 'atzara', text: 'Il bosco sta ricordando. Laggiù, tra gli alberi, c\'è qualcuno.' }, { glow: null },
];

const echo = bosco.exit;
const WOOD_END: Scene = [
  { fade: 'nero', ms: 400 }, { prop: 'spenta', on: false }, { prop: 'canto', on: true },
  { enter: 'atzara', at: { x: echo.x + 42, y: echo.y + 26 }, look: { x: echo.x, y: echo.y + 14 } },
  shot(echo.x + 22, echo.y + 14, 18, 215, 0.3, 0), { music: 'casa' }, { fade: 'scena', ms: 800 },
  { sound: 'song' }, { swarm: { x: echo.x + 40, y: echo.y + 24 }, to: { x: echo.x, y: echo.y + 10 }, ms: 1700, gold: true }, { wait: 1400 },
  { glow: { x: echo.x, y: echo.y + 12 } }, { enter: 'madre', at: { x: echo.x, y: echo.y + 10 }, look: { x: echo.x + 40, y: echo.y + 22 }, as: { ghost: true } }, { wait: 900 },
  { narr: 'Una donna cantava a bassa voce. Al collo portava una spirale e sette stelle.' },
  { say: 'madre', text: 'Se un giorno passerai di qui, piccola mia, vorrà dire che la strada l\'hai trovata tu.' },
  { say: 'atzara', text: 'Mamma?' },
  { wait: 700 }, { sound: 'wind' }, { swarm: { x: echo.x, y: echo.y + 10 }, to: { x: echo.x - 20, y: -40 }, ms: 2200, gold: true }, { leave: 'madre' }, { glow: null }, { wait: 1500 },
  { narr: 'Era soltanto un\'eco. Il bosco l\'aveva custodita per tutti quegli anni.' },
  { say: 'atzara', text: 'Ancora sei canti. Poi torno a casa.' },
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
  { narr: 'Oltre il bosco la montagna cambiava colore. La scavavano da ogni lato, e di notte si sentiva battere qualcosa, sotto.' },
  { walk: 'atzara', to: { x: 146, y: 122 }, ms: 1700 }, { look: 'atzara', at: { x: 190, y: 116 } },
  shot(162, 108, 17, 205, 0.32, 1700),
  { say: 'luxia', as: 'Una donna', text: 'Torna indietro, finché le tue mani sono ancora tue.' },
  { say: 'atzara', text: 'Che cosa scavate?' },
  { say: 'luxia', as: 'Una donna', text: 'Quello che vuole Su Mere, il padrone. È salito qui con un cristallo in tasca, e un mese dopo gli dovevamo tutti qualcosa.' },
  { walk: 'efis', to: { x: 112, y: 104 }, ms: 1100 }, { look: 'efis', at: { x: 160, y: 108 } }, shot(146, 106, 18, 225, 0.32, 1500),
  { say: 'efis', text: 'Diglielo, Luxia. Laggiù c\'è il gigante. Gorru, il mostro. Lo tengono in catene da prima dei nuraghi.' },
  { say: 'efis', text: 'Su Mere vuole che spezziamo le catene. Chi scende per primo non risale.' },
  { sound: 'heart' }, { shake: 2 }, { wait: 900 }, { sound: 'heart' }, { shake: 2 }, { wait: 700 },
  { say: 'atzara', text: 'Cos\'era?' },
  { say: 'luxia', text: 'Il suo cuore. Lo sentiamo ogni notte. Io conto i battiti, quando non riesco a dormire.' },
  { say: 'atzara', text: 'Cerco un canto che dorme qui sotto. Se c\'è un mostro, vuol dire che ci passerò davanti.' },
  { say: 'efis', text: 'Non hai paura?' },
  { say: 'atzara', text: 'Ne ho tanta. Dov\'è l\'ingresso?' },
  { sound: 'swarm' }, { fx: 'ombra', at: { x: 146, y: 40 } }, { shake: 3 }, { wait: 500 },
  { say: 'luxia', text: 'Escono di nuovo dalla galleria! Tutti nelle baracche!' },
  { walk: 'luxia', to: { x: 262, y: 128 }, ms: 1100, along: true }, { walk: 'efis', to: { x: 40, y: 40 }, ms: 1100 },
  { leave: 'luxia' }, { leave: 'efis' }, { foes: true }, { walk: 'atzara', to: campo.start, ms: 900 }, { look: 'atzara', at: { x: 144, y: 0 } },
];

const CAMP_CLEAR: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 122, y: 60 }, look: { x: 180, y: 60 } }, { enter: 'luxia', at: { x: 164, y: 56 }, look: { x: 122, y: 60 } }, { enter: 'efis', at: { x: 194, y: 50 }, look: { x: 122, y: 60 } },
  shot(156, 52, 17, 215, 0.32, 0), { music: 'miniera' }, { fade: 'scena', ms: 500 },
  { say: 'efis', text: 'Le hai ricacciate da sola. Noi siamo trenta, e abbiamo guardato dalle finestre.' },
  { say: 'atzara', text: 'Voi avete figli dietro quelle finestre.' },
  { say: 'luxia', text: 'Prendi la discesa grande. In fondo alle gallerie vecchie ce n\'è una murata: l\'ha chiusa mia nonna, e non ha mai voluto dire perché.' },
  { say: 'atzara', text: 'Le nonne non dicono mai perché.' },
  { say: 'luxia', text: 'Se vedi il gigante, non guardarlo negli occhi. Dicono che poi non riesci più a odiarlo.' },
  shot(146, -4, 22, 250, 0.3, 1800), { sound: 'win' }, { wait: 1900 }, { leave: 'luxia' }, { leave: 'efis' },
];

const DIG_ARRIVE: Scene = [
  { enter: 'atzara', at: { x: 144, y: 190 } },
  shot(144, 0, 44, 380, 0.18, 0), shot(144, 90, 24, 300, 0.36, 6500), { music: 'canto' }, { wait: 2300 },
  { narr: 'Le gallerie vecchie erano state abbandonate in fretta. C\'erano ancora i lumi accesi, e nessuno che li accendesse.' },
  { walk: 'atzara', to: galleria.start, ms: 900 }, shot(galleria.start.x, galleria.start.y - 12, 18, 235, 0.34, 1800),
  { sound: 'heart' }, { shake: 2 }, { wait: 900 },
  { say: 'atzara', text: 'Conta i battiti, Atzara. Uno. Due. Finché li conti, le gambe si muovono.' },
  { say: 'atzara', text: 'E quella luce laggiù, a destra... Sembra quella del bosco.' },
];

const past = galleria.echo!;
const DIG_ECHO: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false },
  { enter: 'atzara', at: { x: past.x - 38, y: past.y + 10 }, look: { x: past.x, y: past.y } },
  shot(past.x - 18, past.y - 4, 18, 205, 0.32, 0), { music: 'gorru' }, { fade: 'scena', ms: 500 },
  { sound: 'song' }, { swarm: { x: past.x - 38, y: past.y + 6 }, to: past, ms: 1500, gold: true }, { wait: 1200 },
  { glow: past }, { enter: 'jana', at: { x: past.x, y: past.y }, look: { x: past.x + 40, y: past.y - 40 }, as: { ghost: true } }, { wait: 700 },
  { narr: 'Eco del Passato. Una Jana parlava a qualcuno molto più grande di lei, oltre la roccia.' },
  { say: 'jana', as: 'Una Jana di allora', text: 'Se chiudo anche questo, non potrai più andartene.' },
  { say: 'voce', as: 'Una voce di pietra', text: 'Lo so. Stringi di più. Se mi addormento e mi sposto, lei sale.' },
  { say: 'jana', as: 'Una Jana di allora', text: 'Ti chiameranno mostro.' },
  { say: 'voce', as: 'Una voce di pietra', text: 'Purché siano vivi per farlo.' },
  { sound: 'break' }, { wait: 500 }, { swarm: past, to: { x: past.x, y: 10 }, ms: 1900, gold: true }, { leave: 'jana' }, { glow: null }, { wait: 1300 },
  { say: 'atzara', text: 'Le catene le ha chieste lui.' },
];

const DIG_CLEAR: Scene = [
  { fade: 'nero', ms: 350 },
  { enter: 'atzara', at: { x: 128, y: 48 }, look: { x: 144, y: 0 } }, { music: null },
  shot(140, 30, 20, 235, 0.3, 0), { fade: 'scena', ms: 500 },
  { sound: 'heart' }, { shake: 3 }, { wait: 1000 }, { sound: 'heart' }, { shake: 3 }, { wait: 900 },
  { say: 'atzara', text: 'Più forte. È proprio qui sotto.' },
  { look: 'atzara', at: { x: 180, y: 48 } },
  { say: 'voce', as: 'Una voce lontana', text: 'Avanti, più in fretta! Prima di notte voglio quelle catene a terra!' },
  { say: 'atzara', text: 'Su Mere. Sta scendendo anche lui.' },
];

const HALL_ARRIVE: Scene = [
  { fade: 'nero', ms: 0 }, { foes: false }, { music: null },
  { enter: 'atzara', at: { x: 144, y: 188 } }, { enter: 'gorru', at: sala.giant!, as: { dark: true } },
  shot(144, 60, 26, 330, 0.3, 0), { fade: 'scena', ms: 1200 },
  { walk: 'atzara', to: { x: 144, y: 118 }, ms: 2200 }, { sound: 'heart' }, { shake: 2 },
  { say: 'atzara', text: 'Una statua. È soltanto una statua.' },
  shot(144, -8, 72, 385, 0.14, 4200), { sound: 'heart' }, { shake: 3 }, { wait: 1300 }, { sound: 'heart' }, { shake: 4 }, { wait: 1300 },
  { enter: 'gorru', at: sala.giant! }, { sound: 'light' }, { shake: 6 }, { music: 'gorru' }, { wait: 1300 },
  { title: 'Gorru', sub: 'Il gigante incatenato' },
  { say: 'gorru', text: 'Piccola. Non dovresti essere qui.' },
  shot(144, 60, 34, 330, 0.24, 2600),
  { say: 'atzara', text: 'Sei tu il mostro delle miniere?' },
  { say: 'gorru', text: 'Mi chiamano così quelli che dormono tranquilli. Non mi dispiace. Vuol dire che dormono.' },
  { say: 'atzara', text: 'Chi ti ha messo in catene?' },
  { say: 'gorru', text: 'Hai poco tempo e fai la domanda giusta. Ma adesso stai ferma. Le mie dita non arrivano fin lì.' },
  { sound: 'swarm' }, { fx: 'ombra', at: { x: 58, y: 96 } }, { fx: 'ombra', at: { x: 228, y: 112 } }, { foes: true }, { shake: 3 }, { wait: 700 },
  { walk: 'atzara', to: sala.start, ms: 1200 }, { look: 'atzara', at: { x: 144, y: 0 } },
];

const trustHim: Scene = [
  { say: 'atzara', text: 'Le catene non servono a tenere lui. Servono a tenere chiuso.' },
  { look: 'atzara', at: { x: 196, y: 92 } },
  { say: 'atzara', text: 'Se vuoi passare, devi passare da me.' },
  { shot: { at: { x: 144, y: -8 }, high: 72, far: 375, pitch: 0.16 }, ms: 1800 }, { sound: 'heart' }, { wait: 900 },
  { say: 'gorru', text: 'Nessuno si era mai messo da questo lato della catena.' },
  { remember: 'gorru' }, { fx: 'boost', at: { x: 122, y: 96 } }, { sound: 'light' }, { wait: 700 }, shot(146, 78, 22, 245, 0.28, 1500),
  { say: 'mere', text: 'Allora vi seppellirò insieme, e il cristallo lo prenderò dalle macerie.' },
];
const doubtHim: Scene = [
  { say: 'atzara', text: 'Se quel cristallo può svegliare mio padre... Dimmi cosa devo fare.' },
  { say: 'mere', text: 'Il cristallo vuole un pegno. Lasciagli un ricordo caldo. Uno solo.' },
  { glow: { x: 122, y: 92 } }, { swarm: { x: 122, y: 90 }, to: { x: 178, y: 90 }, ms: 1900, gold: true }, { sound: 'song' }, { wait: 1800 }, { glow: null }, { forget: 'fuoco' },
  { say: 'atzara', text: 'Qualcuno mi raccontava delle storie, la sera. Davanti a... Davanti a che cosa?' },
  { sound: 'crash' }, { shake: 9 }, { prop: 'catena', on: false }, { prop: 'rotta', on: true }, { fx: 'break', at: { x: 90, y: 6 } }, { wait: 900 },
  { shot: { at: { x: 144, y: -8 }, high: 72, far: 375, pitch: 0.16 }, ms: 900 }, { sound: 'bellow' }, { shake: 7 }, { wait: 1300 },
  { say: 'gorru', text: 'No! Piccola, la catena! Lei si sta svegliando!' }, shot(146, 78, 22, 245, 0.28, 1500),
  { say: 'atzara', text: 'Mi hai mentito.' },
  { say: 'mere', text: 'Ti ho venduto una speranza. L\'hai pagata tu.' },
];

const HALL_RISE: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false },
  { enter: 'atzara', at: { x: 122, y: 96 }, look: { x: 180, y: 94 } }, { enter: 'mere', at: { x: 250, y: 74 }, look: { x: 120, y: 96 } }, { enter: 'luxia', at: { x: 262, y: 96 }, look: { x: 120, y: 96 } }, { enter: 'efis', at: { x: 284, y: 82 }, look: { x: 120, y: 96 } },
  shot(150, 74, 24, 300, 0.26, 0), { music: 'miniera' }, { fade: 'scena', ms: 500 },
  { walk: 'mere', to: { x: 188, y: 88 }, ms: 1900, along: true }, { walk: 'luxia', to: { x: 226, y: 96 }, ms: 1900, along: true }, { walk: 'efis', to: { x: 252, y: 84 }, ms: 1900 },
  { look: 'mere', at: { x: 122, y: 100 } }, { look: 'luxia', at: { x: 122, y: 100 } }, { look: 'efis', at: { x: 122, y: 100 } }, shot(156, 82, 20, 230, 0.28, 1700),
  { say: 'mere', as: 'Un uomo elegante', text: 'Vedo che mi hai liberato la strada. Quanto ti devo?' },
  { say: 'atzara', text: 'Tu sei Su Mere.' },
  { say: 'mere', text: 'Sono quello che paga. Quel bestione siede sul cristallo più puro dell\'isola. Spezzate le catene, e sarà di chi lo merita.' },
  { say: 'gorru', text: 'Non ascoltarlo. Le catene non tengono me. Tengono giù quello che c\'è sotto.' },
  { say: 'mere', text: 'Tutti i prigionieri raccontano una storia così. Tu invece hai un padre che dorme, vero? Quel cristallo potrebbe svegliarlo.' },
  { say: 'atzara', text: 'Come sai di mio padre?' },
  { choose: 'Di chi si fida Atzara?', options: [
    { label: 'Di Gorru', note: 'Difenderà le catene del gigante che tutti chiamano mostro.', then: trustHim },
    { label: 'Di Su Mere', note: 'Il cristallo potrebbe svegliare suo padre, ma chiede in pegno un ricordo.', then: doubtHim },
  ] },
  { walk: 'efis', to: { x: 278, y: 128 }, ms: 900, along: true }, { walk: 'luxia', to: { x: 262, y: 138 }, ms: 900 }, { leave: 'efis' }, { leave: 'luxia' }, { sound: 'warn' },
];

const HALL_RISE2: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false },
  { enter: 'atzara', at: { x: 116, y: 92 }, look: { x: 180, y: 90 } }, { enter: 'mere', at: { x: 170, y: 84 }, look: { x: 116, y: 92 } }, { enter: 'luxia', at: { x: 214, y: 96 }, look: { x: 170, y: 84 } }, { enter: 'efis', at: { x: 238, y: 86 }, look: { x: 170, y: 84 } },
  shot(162, 78, 20, 245, 0.28, 0), { music: null }, { fade: 'scena', ms: 500 },
  { say: 'mere', text: 'Il mio signore vi toglierà anche il nome. Lui non dimentica... Lui è ciò che resta quando...' },
  { fx: 'break', at: { x: 170, y: 84 } }, { sound: 'break' }, { leave: 'mere' }, { swarm: { x: 170, y: 84 }, to: { x: 260, y: -30 }, ms: 1700 }, { wait: 1200 },
  { narr: 'Il cristallo andò in polvere. Il gabbano cadde a terra, e dentro non c\'era nessuno.' },
  { sound: 'heart' }, { shake: 6 }, { wait: 500 }, { sound: 'crash' }, { shake: 9 }, { wait: 800 },
  { say: 'efis', text: 'Il pavimento! Si sta aprendo!' },
  shot(144, 10, 48, 350, 0.2, 1500), { sound: 'bellow' }, { swarm: { x: 144, y: 20 }, to: { x: 144, y: 60 }, ms: 1700 }, { wait: 1400 },
  { fx: 'ombra', at: { x: 160, y: 50 } }, { enter: 'suta', at: { x: 164, y: 44 }, look: { x: 116, y: 100 } }, { shake: 8 }, { wait: 1000 },
  { say: 'gorru', text: 'È lei. Quella che le Janas chiusero qui sotto. Mangia tutto ciò che trema.' },
  shot(158, 78, 26, 285, 0.28, 1600), { music: 'gorru' },
  { say: 'atzara', text: 'Io sto tremando, Gorru.' },
  { say: 'gorru', text: 'Anch\'io. Da mille anni.' },
  { say: 'gorru', text: 'Il coraggio non è non avere paura. È mettersi davanti a qualcuno mentre ne hai.' },
  { look: 'atzara', at: { x: 240, y: 112 } }, { wait: 700 },
  { say: 'atzara', text: 'Luxia, Efis, portate fuori gli altri. Adesso!' },
  { walk: 'luxia', to: { x: 282, y: 60 }, ms: 1300, along: true }, { walk: 'efis', to: { x: 286, y: 52 }, ms: 1300, along: true }, { walk: 'atzara', to: { x: 128, y: 88 }, ms: 900 }, { leave: 'luxia' }, { leave: 'efis' },
  { look: 'atzara', at: { x: 180, y: 86 } }, { glow: { x: 128, y: 84 } }, { sound: 'song' }, { fx: 'luce', at: { x: 128, y: 88 } }, { swarm: { x: 144, y: 0 }, to: { x: 128, y: 86 }, ms: 2400, gold: true }, { wait: 1500 },
  { learn: 'coraggio' }, { title: 'Il Canto del Coraggio', sub: 'Nuova abilità · Cuore di Pietra' },
  { say: 'gorru', text: 'Prendi il mio cuore in prestito, piccola. La pietra non smette di tremare. Però non si sposta.' }, { glow: null }, { sound: 'warn' },
];

const HALL_CLEAR: Scene = [
  { fade: 'nero', ms: 350 }, { foes: false },
  { enter: 'atzara', at: { x: 122, y: 88 }, look: { x: 144, y: 20 } }, { music: null }, shot(144, 40, 34, 320, 0.24, 0), { fade: 'scena', ms: 500 },
  { sound: 'bellow' }, { swarm: { x: 160, y: 60 }, to: { x: 144, y: -6 }, ms: 1700 }, { wait: 1500 }, { sound: 'crash' }, { shake: 9 }, { wait: 900 },
  { music: 'gorru' },
  { when: 'gorru', then: [
    { narr: 'La creatura ricadde nell\'abisso. Gorru tese le catene, e la montagna si richiuse sopra di lei.' },
    { say: 'atzara', text: 'Adesso potrei liberarti.' },
    { say: 'gorru', text: 'Sono libero. Ho scelto io dove stare. Da oggi so anche per chi.' },
  ], otherwise: [
    { narr: 'La creatura ricadde nell\'abisso. Con una catena sola, Gorru dovette chiudere la crepa con le mani.' },
    { say: 'atzara', text: 'È colpa mia. Ho creduto a lui.' },
    { say: 'gorru', text: 'Hai creduto a chi parlava di tuo padre. Un giorno lo farei anch\'io, se ne avessi uno. Ora reggo da solo. Vai.' },
    { enter: 'gorru', at: sala.giant!, as: { dark: true } }, { sound: 'heart' }, { wait: 1200 },
    { narr: 'I suoi occhi si spensero. Il cuore, però, batteva ancora.' },
  ] },
  { sound: 'crash' }, { shake: 8 }, { fx: 'break', at: { x: 262, y: 34 } }, shot(236, 40, 22, 260, 0.3, 1300), { wait: 900 },
  { say: 'voce', as: 'La voce di Luxia', text: 'Atzara! È crollata l\'uscita! Siamo tutti qui dietro, manca l\'aria!' },
  { look: 'atzara', at: { x: 220, y: 60 } },
  { say: 'atzara', text: 'Allontanatevi dai sassi. Arrivo.' },
];

const CAMP_END: Scene = [
  { fade: 'nero', ms: 500 }, { set: 'campo', mood: 'alba' }, { foes: false },
  { enter: 'atzara', at: { x: 134, y: 84 }, look: { x: 190, y: 84 } }, { enter: 'luxia', at: { x: 178, y: 80 }, look: { x: 134, y: 84 } }, { enter: 'efis', at: { x: 206, y: 74 }, look: { x: 134, y: 84 } },
  shot(150, -10, 66, 420, 0.14, 0), shot(162, 78, 18, 215, 0.3, 5200), { music: 'casa' }, { fade: 'scena', ms: 1200 }, { wait: 3300 },
  { narr: 'Uscirono all\'alba, in fila, tenendosi per la manica. Trenta. Luxia li contò due volte.' },
  { say: 'efis', text: 'Che ne sarà del gigante?' },
  { when: 'gorru', then: [{ say: 'atzara', text: 'Ha bisogno di qualcuno che gli racconti com\'è il cielo. Una volta al giorno, senza fretta.' }], otherwise: [{ say: 'atzara', text: 'Gli serve una catena nuova. E qualcuno che gli chieda scusa, quando si sveglierà. Io per prima.' }] },
  { say: 'luxia', text: 'Scenderò io. Tanto i suoi battiti li conosco già.' },
  { say: 'atzara', text: 'Sentite anche voi questa musica?' },
  { sound: 'song' }, { wait: 1500 },
  { say: 'efis', text: 'Viene dalla città, oltre il passo. Là portano tutti una maschera. E chi canta senza permesso, sparisce.' },
  { when: 'ninna', then: [{ say: 'atzara', text: 'Somiglia alla ninna nanna di mia madre.' }], otherwise: [{ say: 'atzara', text: 'Mi pare di averla già sentita. Non ricordo da chi.' }] },
  { look: 'atzara', at: { x: 134, y: 0 } }, shot(150, -20, 80, 440, 0.12, 6000), { sound: 'win' },
  { title: 'Fine del capitolo II', sub: 'La strada continua verso la città delle maschere' },
  { fade: 'nero', ms: 1200 }, { music: null },
];

export const STORY: Record<Place['id'], Partial<Record<Moment, Scene>>> = {
  villaggio: { arrive: PROLOGUE, clear: VILLAGE_CLEAR },
  vigna: { arrive: VINE_ARRIVE, clear: VINE_CLEAR },
  nuraghe: { arrive: TOWER_ARRIVE, rise: TOWER_RISE, clear: TOWER_CLEAR },
  bosco: { arrive: WOOD_ARRIVE, rise: WOOD_RISE, clear: WOOD_CLEAR, end: WOOD_END },
  campo: { arrive: CAMP_ARRIVE, clear: CAMP_CLEAR },
  galleria: { arrive: DIG_ARRIVE, echo: DIG_ECHO, clear: DIG_CLEAR },
  sala: { arrive: HALL_ARRIVE, rise: HALL_RISE, rise2: HALL_RISE2, clear: HALL_CLEAR, end: CAMP_END },
};
