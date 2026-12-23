import type { Sim } from './sim';
import type { Icons } from './sprites';
import { PLAYER, REEL, THROW } from './tuning';

/** Cuori e rocchetto, disegnati a pixel sopra la scena. */
export function drawHud(canvas: HTMLCanvasElement, icons: Icons, sim: Sim): void {
  const g = canvas.getContext('2d')!, w = 104;
  g.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < PLAYER.hearts; i++) g.drawImage(i < sim.hearts ? icons.heart : icons.heartEmpty, 3 + i * 18, 0);
  const x = 3 + (sim.reelShake > 0 ? Math.round(Math.sin(sim.reelShake / 12) * 3) : 0), y = 18;
  const rect = (color: string, rx: number, ry: number, rw: number, rh: number) => { g.fillStyle = color; g.fillRect(rx, ry, rw, rh); };
  const ready = sim.reel.amount >= THROW.cost, full = Math.round(w * sim.reel.amount / REEL.max);
  rect('#140f16', x, y, w + 4, 11);
  rect(sim.reelShake > 0 ? '#dc2c1e' : '#4b463c', x + 2, y + 2, w, 7);
  rect(ready ? '#c08a2a' : '#6f5a30', x + 2, y + 2, full, 7);
  rect(ready ? '#ffc94a' : '#9a7a35', x + 2, y + 2, full, 5);
  for (let c = THROW.cost; c < REEL.max; c += THROW.cost) rect('#140f16', x + 2 + Math.round(w * c / REEL.max), y + 2, 1, 7); // una tacca per ogni lancio
}
