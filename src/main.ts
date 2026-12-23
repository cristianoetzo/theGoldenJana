import './style.css';
import { Battle } from './battle';
import { BattleView } from './battle-view';
import { Input } from './input';
import { play, toggleMute, unlockAudio } from './sfx';
import { Stage } from './stage';
import { HERO, PLACES, type Element, type FoeKind } from './tuning';
import { World, type Band } from './world';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const panel = $('panel'), title = $('panel-title'), text = $('panel-text'), hint = $('panel-hint');
const button = $<HTMLButtonElement>('panel-button'), goal = $('goal'), life = $('life'), field = $('field');

let mode: 'start' | 'explore' | 'battle' | 'pause' = 'start';
const input = new Input($('game'));
const stage = openStage();
/** I punti deboli scoperti restano noti per tutta la partita. */
let known = new Map<FoeKind, Set<Element>>();
let playing = 0;

const world = new World({
  arrive: (place) => { stage?.arrive(place); curtain(place.name); },
  open: () => play('win'),
  meet: (band) => { void encounter(band); },
  finish: () => show('start', 'La vigna è salva', `Atzara ha liberato la corte e la vigna in ${clock(playing)}.`, 'Gioca ancora', 'Il filo d\'oro la chiama verso il nuraghe.'),
});
const view = stage && new BattleView($('battle'), $('deck'), stage, input);

function openStage(): Stage | null {
  try {
    return new Stage($('game'), () => requestAnimationFrame(() => {
      if (stage) $<HTMLCanvasElement>('portrait').getContext('2d')?.drawImage(stage.portrait(), 0, 0);
    }));
  } catch (error) { console.error(error); return null; }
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

function refreshField(): void {
  const left = world.bands.length;
  goal.textContent = world.open ? 'Il cancello è aperto: passa dall\'arco' : `${world.place.name} · ${left === 1 ? 'resta 1 gruppo' : `restano ${left} gruppi`} di nemici`;
  life.textContent = `Vita ${world.hp}/${HERO.hp} · Filo ${world.thread}/${HERO.thread}`;
}

async function encounter(band: Band): Promise<void> {
  if (!stage || !view) return;
  mode = 'battle';
  play('meet');
  field.hidden = true;
  curtain('', 700);
  const battle = new Battle(band.foes, { hp: world.hp, thread: world.thread }, Math.random, known);
  const won = await view.fight(battle);
  view.close();
  stage.leaveFight(won ? world.player : world.place.start);
  field.hidden = false;
  curtain('', 700);
  input.clear();
  mode = 'explore';
  if (won) world.won(band, battle.hp, battle.thread);
  else {
    world.lost();
    show('pause', 'Atzara è caduta', 'Si rialza all\'ingresso con le forze intere. I nemici già battuti non tornano.', 'Riprova', 'Un nemico a scudo rotto perde il turno e subisce il doppio.');
  }
}

function go(): void {
  unlockAudio();
  panel.hidden = true;
  button.blur();
  input.clear();
  if (mode === 'start') { known = new Map(); playing = 0; mode = 'explore'; world.begin(); } else mode = 'explore';
  field.hidden = false;
}

function pause(): void {
  if (mode === 'explore') show('pause', 'Pausa', 'Il tramonto aspetta.', 'Riprendi', 'Oppure premi Esc.');
}

button.addEventListener('click', go);
addEventListener('blur', pause);

let last = performance.now();
function frame(now: number): void {
  const dt = now - last;
  last = now;
  input.poll();
  if (input.take('mute')) toggleMute();
  if (input.take('pause')) { if (mode === 'explore') pause(); else if (mode === 'pause') go(); }
  if (mode === 'explore') { world.update(dt, input.move(stage!.project('hero', 'foot'))); refreshField(); } else world.moving = false;
  if (mode === 'explore' || mode === 'battle') playing += Math.min(dt, 100) / 1000;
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

if (import.meta.env.DEV) Object.assign(window, { world, stage, view, PLACES });
