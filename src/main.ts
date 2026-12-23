import './style.css';
import { drawHud } from './hud';
import { Input } from './input';
import { play, toggleMute, unlockAudio } from './sfx';
import { Sim, type Result } from './sim';
import { paintSprites } from './sprites';
import { Stage } from './stage';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const panel = $('panel'), title = $('panel-title'), text = $('panel-text'), hint = $('panel-hint');
const button = $<HTMLButtonElement>('panel-button'), wave = $('wave');
const BEST = 'golden-jana-prova-record';

let mode: 'start' | 'play' | 'pause' = 'start';
const input = new Input();
const sprites = paintSprites();
const stage = openStage();
const sim = new Sim({ move: groundMove, take: (action) => input.take(action) }, {
  sound: play,
  burst: (at, spark, count) => stage?.burst(at, spark, count),
  shake: (size) => stage?.shake(size),
  wave: (n, total) => { wave.textContent = `Ondata ${n} di ${total}`; },
  end: showResult,
});

function openStage(): Stage | null {
  try { return new Stage($('game'), sprites); } catch { return null; }
}

/** I comandi seguono lo schermo: si ruotano insieme all'inquadratura. */
function groundMove(): { x: number; y: number } {
  const v = input.move(), yaw = stage?.yaw ?? 0, c = Math.cos(yaw), s = Math.sin(yaw);
  return { x: v.x * c + v.y * s, y: v.y * c - v.x * s };
}

function show(next: typeof mode, heading: string, body: string, label: string, note: string): void {
  mode = next;
  title.textContent = heading; text.textContent = body; button.textContent = label; hint.textContent = note;
  panel.hidden = false;
  button.focus();
}

function saveBest(seconds: number): number | null {
  try {
    const old = Number(localStorage.getItem(BEST)) || null;
    if (!old || seconds < old) localStorage.setItem(BEST, String(seconds));
    return old;
  } catch { return null; }
}

const format = (s: number) => s.toLocaleString('it-IT', { maximumFractionDigits: 1 });

function showResult(r: Result): void {
  const hits = r.hurts === 0 ? 'nessun colpo subito' : r.hurts === 1 ? '1 colpo subito' : `${r.hurts} colpi subiti`;
  if (!r.won) return show('start', 'Atzara è caduta', `Sei arrivato all'ondata ${r.wave}, in ${format(r.seconds)} secondi.`, 'Riprova', 'I diavoletti parano la frustata: legali prima con K.');
  const best = saveBest(r.seconds);
  const record = best === null ? '' : r.seconds < best ? ' Nuovo record!' : ` Il tuo record è ${format(best)} secondi.`;
  show('start', 'Radura libera', `${format(r.seconds)} secondi, ${hits}.${record}`, 'Ancora', 'Prova a finire senza farti colpire.');
}

function go(): void {
  unlockAudio();
  panel.hidden = true;
  button.blur();
  if (mode === 'pause') { input.clear(); sim.running = true; } else { input.clear(); sim.begin(); }
  mode = 'play';
}

function pause(): void {
  if (mode !== 'play') return;
  sim.running = false;
  show('pause', 'Pausa', 'Il tramonto aspetta.', 'Riprendi', 'Oppure premi Esc.');
}

button.addEventListener('click', go);
addEventListener('blur', pause);

let last = performance.now();
function frame(now: number): void {
  const dt = now - last;
  last = now;
  input.poll();
  if (input.take('mute')) toggleMute();
  if (input.take('view')) stage?.setView(stage.view === 'front' ? 'iso' : 'front');
  if (input.take('pause')) { if (mode === 'play') pause(); else go(); }
  sim.update(dt);
  stage?.render(sim, dt);
  drawHud($<HTMLCanvasElement>('hud'), sprites, sim);
  requestAnimationFrame(frame);
}

$<HTMLCanvasElement>('portrait').getContext('2d')?.drawImage(sprites['atzara-down0'], 0, 0);
if (stage) requestAnimationFrame(frame);
else {
  text.textContent = 'Questo browser non riesce ad aprire la grafica 3D (WebGL).';
  button.hidden = true;
}

if (import.meta.env.DEV) Object.assign(window, { sim, stage });
