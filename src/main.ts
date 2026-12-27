import './style.css';
import { Battle } from './battle';
import { BattleView } from './battle-view';
import type { Loot, Stats } from './hero';
import { HeroView } from './hero-view';
import { Input } from './input';
import { load, store, type Save } from './save';
import { PLACE_TUNES, type Tune } from './score';
import { hushMusic, music, musicOn, play, toggleMusic, toggleMute, unlockAudio } from './sfx';
import { Director } from './scene';
import { canFill, fill, isFull, toggleFull } from './screen';
import { loadSheets } from './sprites';
import { Stage } from './stage';
import { BEHIND, STORY, TALKS, type Moment } from './story';
import { CATCH_UP, DUE, FOES, LEARN, PLACES, TALE_XP, type Element, type Find, type FoeKind } from './tuning';
import { World, type Band } from './world';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const panel = $('panel'), title = $('panel-title'), text = $('panel-text'), hint = $('panel-hint');
const button = $<HTMLButtonElement>('panel-button'), fresh = $<HTMLButtonElement>('panel-fresh'), chapters = [$<HTMLButtonElement>('panel-chapter'), $<HTMLButtonElement>('panel-chapter-3'), $<HTMLButtonElement>('panel-chapter-4'), $<HTMLButtonElement>('panel-chapter-5'), $<HTMLButtonElement>('panel-chapter-6'), $<HTMLButtonElement>('panel-chapter-7')], opinion = $<HTMLButtonElement>('panel-opinion'), sounds = $<HTMLButtonElement>('panel-music'), wide = $<HTMLButtonElement>('panel-screen'), goal = $('goal'), life = $('life'), field = $('field');

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
/** Il questionario di chi prova il gioco: finché è vuoto il pulsante "Dimmi che ne pensi" non compare. */
const OPINION = '';
/** Le note che Atzara deve ripetere, dette a parole dopo due errori. */
const STONES = ['rossa', 'azzurra', 'oro'];
let mode: 'level' | 'start' | 'explore' | 'battle' | 'pause' | 'sheet' | 'scene' | 'chapter' = 'start';
const input = new Input($('game'), $('stick'));
await loadSheets();
const stage = openStage();
/** I punti deboli scoperti restano noti per tutta la partita. */
let known = new Map<FoeKind, Set<Element>>();
let playing = 0;
/** La partita da riprendere, finché non se ne comincia un'altra. */
let saved = load();

const world = new World({
  arrive: (place, fresh) => {
    stage?.arrive(place);
    const sung = world.hero.songs.includes(place.rubble?.needs ?? 'memoria');
    stage?.prop('canto', sung); stage?.prop('spenta', !sung);
    if (!fresh || PLACES.indexOf(place)) curtain(place.name);
    queueMicrotask(() => { heart(); save(); if (fresh) void scene('arrive'); });
  },
  // le scene cambiano ricordi e canti: si salva quando sono finite
  rise: (n) => { queueMicrotask(async () => { await scene(n ? 'rise2' : 'rise'); heart(); save(); }); },
  echo: () => { play('light'); queueMicrotask(async () => { await scene('echo'); save(); }); },
  crack: () => { const { rubble } = world.place, soft = rubble!.needs !== 'coraggio'; play(soft ? 'song' : 'crash'); stage?.crumble(rubble!, soft); save(); },
  // si salva a scena finita: chi chiude a metà ritrova la scelta
  open: () => { play('win'); queueMicrotask(async () => { await scene('clear'); heart(); save(); }); },
  meet: (band, behind) => { void encounter(band, behind); },
  find: (find) => { void discover(find); },
  note: (stone, how) => { play((['pietra0', 'pietra1', 'pietra2'] as const)[stone]); if (how === 'wrong') play('empty'); },
  trial: (news) => {
    if (news === 'done') { void solved(); return; }
    play(news === 'right' ? 'light' : news === 'wrong' ? 'empty' : world.trial?.plan.kind === 'massi' ? 'parry' : 'pick');
  },
  chest: (loot) => { stage?.showAt('forziere', world.place.chest); void sheet(() => sheets.spoils('Nel forziere', world.hero, loot)); },
  finish: () => {
    queueMicrotask(async () => {
      await scene('end');
      field.hidden = true;
      const { closes } = world.place, more = PLACES.indexOf(world.place) < PLACES.length - 1, { hero } = world;
      if (!more) Object.assign(world.player, world.place.start); // si può restare, e la partita aspetta il capitolo dopo
      save();
      heart();
      const time = `${clock(playing)} di gioco, livello ${hero.level}.`;
      if (!more) { show('pause', 'Fine', `Grazie per aver giocato ad Atzara: Il Canto delle Janas. ${time}`, 'Resta nella montagna', 'Una storia di Cristiano. La partita è salvata: dalla porta d\'oro puoi rivedere il finale.'); opinion.hidden = !OPINION; return; }
      const songs = ['Un canto risvegliato', 'Due canti risvegliati', 'Tre canti risvegliati', 'Quattro canti risvegliati', 'Cinque canti risvegliati', 'Sei canti risvegliati'][closes! - 1];
      show('chapter', `Fine del capitolo ${NUMERALS[closes! - 1]}`, `${songs} su sette. ${time} Atzara conserva ${hero.memories.length === 1 ? 'un ricordo' : `${hero.memories.length} ricordi`}.`, 'Continua', ['', 'Capitolo II: Le miniere dei giganti', 'Capitolo III: La città delle maschere', 'Capitolo IV: Il laghetto tra le vigne', 'Capitolo V: L\'isola senza vento', 'Capitolo VI: Il santuario dimenticato', 'Capitolo VII: La montagna del primo canto'][closes!]);
      opinion.hidden = !OPINION;
    });
  },
});
const sheets = new HeroView($('sheet'), input);
const director = stage && new Director($('scene'), stage, world, input);
const view = stage && new BattleView($('battle'), $('deck'), stage, input);

function openStage(): Stage | null {
  try {
    return new Stage($('game'), () => requestAnimationFrame(() => {
      if (stage) $<HTMLCanvasElement>('portrait').getContext('2d')?.drawImage(stage.portrait(), 0, 0);
    }));
  } catch (error) { console.error(error); return null; }
}

/** Il cuore della montagna cambia con la storia: la porta d'oro, il settimo canto, Gorru che regge la volta, i fiori. */
function heart(): void {
  if (world.place.id !== 'cuore' || !stage) return;
  const sung = world.hero.songs.includes('rinascita');
  for (const name of ['settimo', 'crolli']) stage.prop(name, sung);
  for (const name of ['porta', 'fiori']) stage.prop(name, world.open);
  if (sung) stage.enter('gorru', BEHIND);
}

const clock = (s: number) => `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`;

function show(next: typeof mode, heading: string, body: string, label: string, note: string): void {
  mode = next;
  title.textContent = heading; text.textContent = body; button.textContent = label; hint.textContent = note;
  panel.hidden = false;
  button.focus();
}

/** Sipario nero, con il nome del luogo se serve, che si scioglie subito. */
function curtain(name: string, duration = 1100): void {
  const c = $('curtain');
  c.textContent = name;
  c.getAnimations().forEach((a) => a.cancel());
  c.animate([{ opacity: 1 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], { duration, easing: 'ease-in' });
}

function save(): boolean {
  return world.started && store({ ...world.snapshot(), known: [...known].map(([k, v]) => [k, [...v]]), seconds: playing });
}

/** La schermata iniziale offre di riprendere, se c'è una partita. */
function welcome(s: Save): void {
  text.textContent = `Partita salvata: ${PLACES[s.place].name}, livello ${s.hero.level}, ${clock(s.seconds)} di gioco.`;
  button.textContent = 'Continua';
  fresh.hidden = false;
}
/** Da quale luogo comincia una partita nuova. */
let from = 0;

/** Riscrive solo se cambia: si passa di qui a ogni fotogramma, e ogni scritta nuova fa rifare l'impaginazione. */
const write = (e: HTMLElement, words: string) => { if (e.textContent !== words) e.textContent = words; };
function refreshField(): void {
  const left = world.seen.length, { free, finds = [], puzzle } = world.place, tip = $('tip');
  let aim = world.open ? world.place.exit.hint : free && !world.risen ? `${world.place.name} · ${puzzle && world.tune.slips > 1 ? `la ninna nanna: ${puzzle.order.map((i) => STONES[i]).join(', ')}` : free.goal}` : world.seen[0]?.last ? `${world.place.name} · affronta ${FOES[world.seen[0].foes[0]].name}` : `${world.place.name} · ${left === 1 ? 'resta 1 gruppo' : `restano ${left} gruppi`} di nemici`;
  const { hero } = world, { hp, thread } = hero.stats;
  if (world.trial && !world.open) { const [n, all] = world.trial.progress; aim += ` (${n} di ${all})`; }
  if (finds.length) aim += ` · storie ${world.found.length} di ${finds.length}`;
  write(goal, aim);
  write(tip, free?.tip && !world.open ? free.tip : '');
  write(life, `Liv. ${hero.level} · Vita ${world.hp}/${hp} · Filo ${world.thread}/${thread}`);
}

/** Ferma l'esplorazione finché il foglio resta aperto. */
async function sheet(open: () => Promise<void>): Promise<void> {
  mode = 'sheet';
  field.hidden = true;
  input.clear();
  await open();
  input.clear();
  $('stage').focus();
  field.hidden = false;
  mode = 'explore';
  save();
}
/** Recita la scena di questo momento, se la storia ne ha una. */
async function scene(moment: Moment): Promise<void> {
  const steps = STORY[world.place.id][moment];
  if (!director || !steps) return;
  mode = 'scene';
  field.hidden = true;
  await director.run(steps);
  $('stage').focus();
  field.hidden = false;
  mode = 'explore';
}
const openBag = () => { if (mode === 'explore') { play('pick'); void sheet(() => sheets.bag(world)); } };

/** Un segreto trovato: prima si ascolta chi lo racconta, poi la storia finisce nel quaderno. */
async function discover(find: Find): Promise<void> {
  const { hero } = world, before = { level: hero.level, xp: hero.xp, goal: hero.goal, gained: Math.max(TALE_XP, Math.round(hero.goal * LEARN.tale)) }, full = hero.stats;
  if (find.who && director) {
    mode = 'scene'; field.hidden = true;
    await director.run([{ look: 'atzara', at: find }, ...TALKS[find.who]]);
  }
  play('song');
  hero.gain(before.gained);
  await sheet(() => sheets.tale(hero, find, before));
  grow(full);
  save();
}

/** L'enigma è sciolto: Atzara impara qualcosa, poi la strada si apre. */
async function solved(): Promise<void> {
  const { hero } = world, gained = Math.round(hero.goal * LEARN.trial * eager()), before = { level: hero.level, xp: hero.xp, goal: hero.goal, gained }, full = hero.stats, loot: Loot = { items: ['pane', 'mirto'], gear: [] };
  play('song');
  hero.gain(gained); hero.take(loot);
  await sheet(() => sheets.spoils('Enigma risolto', hero, loot, before));
  grow(full);
  world.solved();
}
/** Salire di livello porta anche la vita e il filo nuovi. */
function grow(full: Stats): void {
  const now = world.hero.stats;
  world.hp += Math.max(0, now.hp - full.hp); world.thread += Math.max(0, now.thread - full.thread);
}
/** Chi ha evitato molti scontri impara più in fretta, e non resta indietro. */
function eager(): number {
  const chapter = PLACES.slice(0, PLACES.indexOf(world.place)).filter((p) => p.closes).length;
  return 1 + Math.max(0, DUE[chapter] - world.hero.level) * CATCH_UP;
}

async function encounter(band: Band, behind = false): Promise<void> {
  if (!stage || !view) return;
  mode = 'battle';
  heard = band.foes.includes('re') || band.foes.includes('ismentigadu') ? 're' : band.last ? 'guardiano' : 'lotta';
  play('meet');
  field.hidden = true;
  curtain(behind ? 'Presi alle spalle!' : '', behind ? 1200 : 700);
  const { hero } = world, foes = band.foes.includes('riflesso') ? [...band.foes].sort(() => Math.random() - 0.5) : band.foes, battle = new Battle(foes, { hp: world.hp, thread: world.thread, stats: hero.stats, bag: hero.bag, songs: hero.songs, friends: hero.friends, haze: world.sober(), edge: behind, gentle: world.gentle }, Math.random, known, undefined, world.place.level);
  const won = await view.fight(battle, hero.level);
  view.close();
  if (!won) world.lost();
  stage.leaveFight(world.player);
  field.hidden = false;
  curtain('', 700);
  input.clear();
  mode = 'explore';
  if (won) {
    const loot = hero.spoils(band.foes);
    loot.xp = Math.round(loot.xp * (world.place.free?.xp ?? 1) * eager());
    const before = { level: hero.level, xp: hero.xp, goal: hero.goal, gained: loot.xp };
    hero.gain(loot.xp);
    hero.take(loot);
    await sheet(() => sheets.spoils('Vittoria', hero, loot, before));
    const now = hero.stats; // la vita guadagnata salendo di livello è già piena
    world.won(band, battle.hp + Math.max(0, now.hp - battle.stats.hp), battle.thread + Math.max(0, now.thread - battle.stats.thread));
    if (mode === 'explore' && world.bands.length && !world.seen[0]?.last) save();
  } else {
    save();
    show('pause', 'Atzara è caduta', world.gentle ? 'Si rialza poco lontano, con le forze intere. Non ha perso niente.' : 'Si rialza all\'ingresso con le forze intere. Esperienza e bottino restano, i nemici battuti non tornano.', 'Riprova', 'Un nemico a scudo rotto perde il turno e subisce il doppio.');
  }
}

function go(): void {
  unlockAudio();
  panel.hidden = true;
  button.blur();
  input.clear();
  for (const b of [fresh, opinion, sounds, wide, ...chapters]) b.hidden = true;
  if (mode === 'start' && !saved) { askLevel(); return; }
  if (mode === 'chapter') { mode = 'explore'; field.hidden = false; world.next(); return; }
  if (mode === 'start' || mode === 'level') {
    mode = 'explore';
    known = new Map(saved?.known.map(([k, v]) => [k, new Set(v)]));
    playing = saved?.seconds ?? 0;
    if (saved) world.resume(saved); else { world.gentle = gentle; world.begin(from); }
    saved = null; from = 0;
    save();
  } else mode = 'explore';
  field.hidden = false;
}

/** La difficoltà si sceglie all'inizio e si cambia quando si vuole dalla pausa. */
let gentle = false;
function askLevel(): void {
  show('level', 'Come vuoi giocare?', 'Avventura: gli scontri vanno ragionati, e chi cade riparte dall\'ingresso del luogo. Storia: nemici più deboli, e chi cade si rialza lì vicino.', 'Avventura', 'Puoi cambiare idea in ogni momento dalla pausa.');
  fresh.textContent = 'Storia';
  fresh.hidden = false;
}
const levelName = () => (world.gentle ? 'Difficoltà: Storia. Passa ad Avventura' : 'Difficoltà: Avventura. Passa a Storia');

const musicName = () => (musicOn() ? 'Musica accesa. Spegnila' : 'Musica spenta. Accendila');

const screenName = () => (isFull() ? 'Esci dallo schermo intero' : 'Schermo intero');

function pause(): void {
  if (mode !== 'explore') return;
  show('pause', 'Pausa', save() ? 'Partita salvata: puoi chiudere e riprendere quando vuoi.' : 'Questo browser non permette di salvare: se chiudi, la partita si perde.', 'Riprendi', 'Oppure premi Esc.');
  fresh.textContent = levelName();
  sounds.textContent = musicName();
  fresh.hidden = sounds.hidden = false;
  wide.textContent = screenName(); wide.hidden = !canFill();
  opinion.hidden = !OPINION;
}

button.addEventListener('click', () => { gentle = false; go(); });
// il primo tocco, e poi ogni "Gioca", "Riprendi" o "Continua": chi esce per sbaglio con il gesto "indietro" ci ritorna
addEventListener('click', fill, { once: true, capture: true });
for (const b of [button, ...chapters]) b.addEventListener('click', fill);
wide.addEventListener('click', toggleFull);
document.addEventListener('fullscreenchange', () => { wide.textContent = screenName(); });
sounds.addEventListener('click', () => { toggleMusic(); sounds.textContent = musicName(); });
opinion.addEventListener('click', () => { open(OPINION, '_blank', 'noopener'); });
for (const [i, b] of chapters.entries()) b.addEventListener('click', () => { // salta a un capitolo, con lo stesso avviso se c'è una partita
  if (saved && !b.dataset.sure) { b.dataset.sure = 'yes'; b.textContent = `Cancella la partita e vai al capitolo ${NUMERALS[i + 1]}`; return; }
  saved = null;
  from = PLACES.findIndex((p) => p.id === (['campo', 'piazza', 'filari', 'porto', 'altopiano', 'sentiero'] as const)[i]);
  go();
});
fresh.addEventListener('click', () => {
  if (mode === 'level') { gentle = true; go(); return; }
  if (mode === 'pause') { world.gentle = !world.gentle; fresh.textContent = levelName(); save(); return; }
  // il secondo clic conferma: la partita salvata si perde
  if (!fresh.dataset.sure) { fresh.dataset.sure = 'yes'; fresh.textContent = 'Cancella la partita e ricomincia'; return; }
  saved = null;
  from = 0;
  go();
});
if (saved) welcome(saved);
document.addEventListener('visibilitychange', () => { if (document.hidden && (mode === 'explore' || mode === 'pause')) save(); });
$('bag-open').addEventListener('click', openBag);
$('pause-open').addEventListener('click', pause);
addEventListener('blur', pause);

/** Fuori dalle scene la musica segue il gioco: lo scontro, oppure il luogo. */
let heard: Tune | null = null;
function score(): void {
  hushMusic(mode === 'pause' || mode === 'chapter');
  if (mode === 'explore' || mode === 'sheet') heard = world.place.id === 'cuore' && world.open ? 'rinascita' : PLACE_TUNES[world.place.id];
  if (mode === 'explore' || mode === 'sheet' || mode === 'battle') music(heard);
}

let last = performance.now();
function frame(now: number): void {
  const dt = Math.max(0, now - last); // il primo fotogramma può arrivare con un tempo negativo
  last = now;
  input.poll();
  if (input.take('mute')) toggleMute();
  if (mode !== 'scene' && input.take('pause')) { if (mode === 'explore') pause(); else if (mode === 'pause') go(); else if (mode === 'sheet' && !world.hero.pending) sheets.close(); }
  if (input.take('bag')) { if (mode === 'explore') openBag(); else if (mode === 'sheet' && !world.hero.pending) sheets.close(); }
  if (mode === 'scene') director!.update(dt);
  if (mode === 'sheet') sheets.update();
  if (mode !== 'explore' && mode !== 'battle' && mode !== 'scene' && input.take('confirm') && document.activeElement instanceof HTMLButtonElement) document.activeElement.click();
  if (mode === 'explore') { world.update(dt, input.move(stage!.project('hero', 'foot'))); refreshField(); } else if (mode !== 'scene') world.moving = false;
  if (mode === 'explore' || mode === 'battle' || mode === 'scene') playing += Math.min(dt, 100) / 1000;
  score();
  stage!.render(world, dt);
  if (mode === 'battle') view!.update();
  requestAnimationFrame(frame);
}

field.hidden = true;
if (stage) requestAnimationFrame(frame);
else {
  text.textContent = 'Questo browser non riesce ad aprire la grafica 3D (WebGL).';
  button.hidden = true;
}

if (import.meta.env.DEV) Object.assign(window, { world, stage, view, director, PLACES });
