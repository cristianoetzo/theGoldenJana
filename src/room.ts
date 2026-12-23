import type * as Phaser from 'phaser';
import { VIEW } from './tuning';

export const WALL = 12;
export const HOOKS = [{ x: 74, y: 52 }, { x: 246, y: 52 }, { x: 74, y: 134 }, { x: 246, y: 134 }];
/** Rosmarino fitto: ferma chi cammina, non chi vola né chi è tirato dal filo. */
export const BUSHES = [{ x: 152, y: WALL, w: 16, h: 52 }, { x: 152, y: 116, w: 16, h: VIEW.height - WALL - 116 }];

function random(seed: number): () => number {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

/** Radura notturna chiusa da muri a secco. */
export function makeRoom(scene: Phaser.Scene): void {
  const texture = scene.textures.createCanvas('room', VIEW.width, VIEW.height);
  if (!texture) return;
  const g = texture.getContext();
  const rnd = random(7);
  const pick = (list: string[]) => list[Math.floor(rnd() * list.length)];
  const dot = (color: string, x: number, y: number, w = 1, h = 1) => { g.fillStyle = color; g.fillRect(Math.round(x), Math.round(y), w, h); };

  dot('#38452f', 0, 0, VIEW.width, VIEW.height);
  for (let i = 0; i < 40; i++) { // chiazze di muschio e di terra
    const x = rnd() * VIEW.width, y = rnd() * VIEW.height, r = 8 + rnd() * 18, tones = pick(['moss', 'moss', 'earth']) === 'moss' ? ['#3e4d33', '#334029'] : ['#4a4535', '#443f31'];
    for (let j = 0; j < 90; j++) {
      const a = rnd() * 6.28, d = rnd() * r;
      dot(pick(tones), x + Math.cos(a) * d * 1.5, y + Math.sin(a) * d, 3, 2);
    }
  }
  // lastricato: una fascia da est a ovest, con le pietre rotte verso i bordi
  for (let y = 70, row = 0; y < 112; y += 10, row++) {
    for (let x = 6 - (row % 2) * 9; x < VIEW.width;) {
      const w = 14 + Math.floor(rnd() * 10), edge = row === 0 || row === 4;
      if (!edge || rnd() > 0.45) {
        const top = y + Math.floor(rnd() * 3), h = 7 + Math.floor(rnd() * 3), tone = pick(['#77705f', '#6d6757', '#807865']);
        dot('#2b2f24', x, top + 1, w, h); // ombra e fughe
        dot(tone, x + 2, top, w - 5, h); // angoli smussati: pietre posate, non mattoni
        dot(tone, x + 1, top + 1 + Math.floor(rnd() * 2), w - 3, h - 3);
        dot('#8d8570', x + 3, top, w - 8 - Math.floor(rnd() * 4), 1);
        if (rnd() > 0.4) dot('#5c5749', x + 4 + rnd() * (w - 10), top + 3 + rnd() * 2, 3, 1);
        if (rnd() > 0.7) dot('#4d6139', x + 1, top + h - 2, 4, 2); // muschio
      }
      x += w;
    }
  }
  for (let i = 0; i < 250; i++) { // ciuffi d'erba, pochi sulle pietre
    const x = rnd() * VIEW.width, y = rnd() * VIEW.height, c = pick(['#55703f', '#648048', '#465d36']);
    if (y > 66 && y < 112 && rnd() > 0.15) continue;
    dot(c, x, y, 1, 4); dot(c, x + 2, y + 1, 1, 3); dot(c, x - 2, y + 1, 1, 3);
  }
  for (let i = 0; i < 34; i++) { // fiorellini bianchi e gialli
    const x = rnd() * VIEW.width, y = rnd() * VIEW.height;
    if (y > 66 && y < 112) continue;
    dot('#55703f', x, y + 1, 1, 3); dot(pick(['#e6e6ee', '#e6e6ee', '#d9a94a']), x - 1, y, 2, 2);
  }

  const stone = (x: number, y: number, w: number, h: number) => {
    dot('#1c1f18', x, y, w, h);
    dot(pick(['#5a5546', '#514c3f', '#645e4d']), x, y, w - 1, h - 1);
    dot('#857c66', x, y, w - 2, 1);
  };
  for (const y of [0, 6, VIEW.height - 12, VIEW.height - 6]) {
    for (let x = -Math.floor(rnd() * 8); x < VIEW.width;) { const w = 9 + Math.floor(rnd() * 9); stone(x, y, w, 6); x += w; }
  }
  for (const x of [0, 6, VIEW.width - 12, VIEW.width - 6]) {
    for (let y = 12; y < VIEW.height - 12;) { const h = Math.min(6 + Math.floor(rnd() * 6), VIEW.height - 12 - y); stone(x, y, 6, h); y += h; }
  }
  g.fillStyle = 'rgba(12,16,11,.45)'; // ombra dei muri
  g.fillRect(WALL, WALL, VIEW.width - WALL * 2, 4);
  g.fillRect(WALL, WALL, 3, VIEW.height - WALL * 2);

  for (const b of BUSHES) {
    dot('#1e2a1a', b.x, b.y, b.w, b.h);
    for (let i = 0; i < b.h * 3; i++) { // rametti che salgono, come il rosmarino
      const x = b.x + rnd() * (b.w - 3), y = b.y + rnd() * (b.h - 4), c = pick(['#4c6a3a', '#5e7d47', '#38512c', '#2b3f23']);
      dot(c, x + 1, y, 1, 4); dot(c, x, y + 1, 3, 1); dot(c, x, y + 3, 3, 1);
    }
    for (let i = 0; i < b.h / 3; i++) dot(pick(['#eceaf4', '#cfc9ea']), b.x + 1 + rnd() * (b.w - 4), b.y + 1 + rnd() * (b.h - 4), 2, 1);
  }
  texture.refresh();
}
