import * as Phaser from 'phaser';
import './style.css';
import { Arena, type Result } from './arena';
import { Input } from './input';
import { toggleMute, unlockAudio } from './sfx';
import { VIEW } from './tuning';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const panel = $('panel'), title = $('panel-title'), text = $('panel-text'), hint = $('panel-hint');
const button = $<HTMLButtonElement>('panel-button'), wave = $('wave');
const BEST = 'golden-jana-prova-record';

let mode: 'start' | 'play' | 'pause' = 'start';
const input = new Input();
const arena = new Arena(input, {
  onWave: (n, total) => { wave.textContent = `Ondata ${n} di ${total}`; },
  onEnd: showResult,
});

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: VIEW.width,
  height: VIEW.height,
  pixelArt: true,
  roundPixels: true,
  backgroundColor: '#0c100b',
  audio: { noAudio: true },
  input: { keyboard: false, mouse: false, touch: false, gamepad: false },
  scale: { mode: Phaser.Scale.NONE },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 } } },
  scene: arena,
});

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
  if (mode === 'pause') { input.clear(); arena.resume(); } else arena.begin();
  mode = 'play';
}

function pause(): void {
  if (mode !== 'play') return;
  arena.pause();
  show('pause', 'Pausa', 'La luna aspetta.', 'Riprendi', 'Oppure premi Esc.');
}

button.addEventListener('click', go);
addEventListener('blur', pause);

/** Pausa e audio valgono anche a gioco fermo, quindi si leggono qui e non nella scena. */
function menuLoop(): void {
  if (input.take('mute')) toggleMute();
  if (input.take('pause')) { if (mode === 'play') pause(); else go(); }
  requestAnimationFrame(menuLoop);
}
arena.onReady = () => {
  const sprite = arena.textures.get('atzara-down0').getSourceImage() as HTMLCanvasElement;
  $<HTMLCanvasElement>('portrait').getContext('2d')?.drawImage(sprite, 0, 0);
  menuLoop();
};

if (import.meta.env.DEV) Object.assign(window, { arena });
