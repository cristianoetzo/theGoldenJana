import * as THREE from 'three';
import { billboard, BACK, Kit, pixelTexture, SIDE, tex, worldX, worldZ, type Scenery } from './kit';
import * as paint from './scenery-paint';
import { PLACES, VINE_CART, VINES } from './tuning';

/** La vigna: filari in profondità, il sentiero che sale e il borgo sulla collina. */
export function buildVigna(): Scenery {
  const k = new Kit(33), { r } = k, front = -BACK, edge = BACK - 4, flat = () => 0;
  k.nearFrom = 20;
  k.ground(paint.vineGround());

  // ---- colline: il sentiero sale serpeggiando fino al borgo ----
  const W = 640, D = 250, { smoothstep } = THREE.MathUtils, town = { x: 62, z: edge - 158 };
  const bump = (x: number, z: number, cx: number, cz: number, size: number) => Math.exp(-(((x - cx) / size) ** 2) - ((z - cz) / size) ** 2);
  const height = (x: number, z: number) => {
    const back = edge - z;
    return smoothstep(back, 14, 210) * 34 + bump(x, z, town.x, town.z, 52) * 13 + bump(x, z, -110, edge - 96, 62) * 13 * smoothstep(back, 0, 50) + Math.sin(x / 33 + z / 47) * 1.6 * Math.min(1, back / 50) - 0.1;
  };
  const path = (z: number) => { const back = edge - z; return Math.sin(back / 33) * 34 * Math.min(1, back / 60) + smoothstep(back, 60, 150) * 44; };
  const plots = [{ x0: -196, x1: -52, z0: 30, z1: 128 }, { x0: 58, x1: 196, z0: 24, z1: 104 }];
  const planted = (x: number, back: number) => plots.some((p) => x > p.x0 && x < p.x1 && back > p.z0 && back < p.z1) && Math.abs(x - path(edge - back)) > 17;
  k.hill(paint.hillGround(W, D, (z) => path(edge - z) + W / 2, (x, z) => planted(x - W / 2, z)), W, edge, D, height);
  for (const p of plots) for (let x = p.x0 + 6; x < p.x1; x += 15) {
    for (let back = p.z0; back < p.z1; back += 9) if (planted(x, back)) k.plant(r.pick(tex.vine()), 60, 62, x + (back - p.z0) * 0.12, height(x, edge - back) - 0.5, edge - back, r.between(0.52, 0.62), r.next() > 0.5);
    if (planted(x, p.z0)) k.block(x, height(x, edge - p.z0) + 8, edge - p.z0 + 3, 1.5, 17, 1.5, 0, 0, '#7d5a38');
  }

  // ---- il borgo: case piccole strette attorno al campanile ----
  const homes: [number, number, number, number][] = [[-34, 8, 24, 13], [-12, 16, 22, 14], [12, 14, 24, 15], [34, 6, 22, 12], [-24, -8, 24, 15], [2, -8, 26, 17], [26, -12, 24, 15], [-8, -28, 22, 14], [48, -8, 20, 11]];
  homes.forEach(([x, z, w, h], i) => {
    const cx = town.x + x, cz = town.z + z;
    k.house({ x0: cx - w / 2, x1: cx + w / 2, z: cz + 8, depth: 16, height: h, rise: 6, seed: 50 + i, y: height(cx, cz) - 1.5, openings: [{ kind: 'window', x: 4, y: h - 7, w: 3, h: 4 }, { kind: 'window', x: w - 8, y: h - 7, w: 3, h: 4 }, { kind: 'door', x: w / 2 - 2, y: 0, w: 4, h: 6 }] });
  });
  const tower = { x: town.x + 12, z: town.z - 16 }, ty = height(tower.x, tower.z);
  k.house({ x0: tower.x - 6, x1: tower.x + 6, z: tower.z + 6, depth: 12, height: 36, rise: 7, seed: 70, y: ty, openings: [{ kind: 'cellar', x: 3.5, y: 25, w: 5, h: 6 }] });
  for (const [x, z] of [[-46, 4], [-40, -14], [58, -2], [40, 16], [-4, 30]]) k.plant(tex.cypress(), 20, 60, town.x + x, height(town.x + x, town.z + z), town.z + z, r.between(0.7, 0.95));
  for (const [x, back, s, t] of [[-24, 62, 0.8, 0], [-74, 150, 0.8, 1], [-160, 146, 0.9, 0], [150, 128, 0.9, 1], [32, 96, 0.6, 1], [205, 90, 1, 0], [-214, 84, 1.1, 1]]) k.tree(tex.olive()[t], x, height(x, edge - back), edge - back, s);
  for (let i = 0; i < 26; i++) { const x = r.between(-240, 240), back = r.between(118, 200); if (Math.abs(x - path(edge - back)) > 26 && Math.hypot(x - town.x, edge - back - town.z) > 62) k.bush(x, height(x, edge - back), edge - back, r.between(0.4, 0.7), 0.25); }

  // ---- monti e foschia ----
  for (const [z, y, seed, tones] of [[edge - 236, 24, 3, ['#7f9088', '#8a998b', '#76867f', '#96a290']], [edge - 262, 40, 8, ['#a3a49c', '#acaba0', '#9a9d98', '#b5b1a3']]] as const) {
    const m = billboard(pixelTexture(paint.mountains(seed, 460, 64, [...tones])), 460, 64, 1.5);
    m.material.fog = false; m.castShadow = false;
    m.position.set(0, y, z);
    k.group.add(m);
  }
  k.haze('mist', [[-150, 52, edge - 178, 260, 46], [170, 54, edge - 184, 240, 50], [30, 38, edge - 128, 190, 26], [-60, 60, edge - 214, 420, 50]], 0.55);

  // ---- filari in gioco e accanto ----
  for (const x of new Set(VINES.map((v) => v.x))) for (const part of [VINES.filter((v) => v.x === x && v.y < 88), VINES.filter((v) => v.x === x && v.y > 88)]) {
    const ys = part.map((v) => v.y);
    k.vines([worldX(x), worldZ(Math.min(...ys)) - 3], [worldX(x), worldZ(Math.max(...ys)) + 4], 7, flat, 0.86);
  }
  for (const s of [-1, 1]) for (const off of [6, 44]) { const x = s * (SIDE + off); k.vines([x, BACK + 4], [x, -34], 7.5, flat, 0.86); k.vines([x, 34], [x, front - 2], 7.5, flat, 0.86); }

  // muretto a secco in fondo, aperto sul sentiero
  k.wall(-260, edge, -24, edge, 9, 7);
  k.wall(24, edge, 260, edge, 9, 7);

  // ---- carro, botte, pietre ----
  const cx = worldX(VINE_CART.x), cz = worldZ(VINE_CART.y);
  k.cart(cx, cz, Math.PI + 0.45);
  k.barrel(cx + 20, cz - 12, 1.1);
  k.basket(cx + 18, cz + 6); k.basket(cx + 27, cz + 1, 0.85);
  for (const [x, z, s] of [[-SIDE - 24, -14, 8], [-SIDE - 14, -20, 5], [-SIDE - 32, -4, 4], [SIDE + 40, 8, 9], [SIDE + 26, 18, 5], [-SIDE - 26, 24, 5], [-60, front + 20, 7], [-50, front + 24, 4], [58, front + 22, 6]]) k.rock(x, z, s);

  for (const [x, z, s, t] of [[-SIDE - 64, 0, 1.2, 0], [SIDE + 74, -6, 1.2, 1]]) k.tree(tex.olive()[t], x, 0, z, s);
  for (let x = -230; x < 240; x += r.between(26, 44)) k.bush(x, 0, front + r.between(36, 54), r.between(0.8, 1.15), 0.35);
  const free = (x: number, z: number) => Math.abs(z + 2) > 17 && Math.abs(x) > 16;
  k.scatter(paint.tuft(1), 130, free);
  k.scatter(paint.tuft(2), 130, free);
  k.scatter(paint.flowers(3, '#fffaf0', '#f2c14e'), 30, free);
  k.scatter(paint.flowers(4, '#e8543a', '#ffe08a'), 26, free);

  for (const [x, z] of [[-30, 18], [14, 26], [40, 18]]) k.lamp(town.x + x, height(town.x + x, town.z + z) + 8, town.z + z);
  k.haze('beam', [[-150, 90, -150, 80, 220], [-90, 90, -110, 46, 220], [-20, 80, -70, 60, 200], [70, 80, -30, 34, 200]], 0.15);
  k.chest(worldX(PLACES[1].chest.x), worldZ(PLACES[1].chest.y));
  k.slabs(PLACES[1].finds);
  return k.finish({ pitch: 0.43, aim: 22 });
}
