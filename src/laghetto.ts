import * as THREE from 'three';
import { BACK, billboard, Kit, mat, pixelTexture, softDot, SIDE, tex, worldX, worldZ, type Scenery } from './kit';
import * as paint from './scenery-paint';
import { HUT, PLACES, POND, SPRING, STUMPS, type Place } from './tuning';

/** I luoghi del capitolo IV: i filari dimenticati, il laghetto e il pozzo sacro che ci dorme sotto. */
const front = -BACK, edge = BACK - 4, flat = () => 0;
const place = (id: Place['id']) => PLACES.find((p) => p.id === id)!;
const glowing = (map: HTMLCanvasElement, bright: number, opacity = 1) => new THREE.MeshBasicMaterial({ map: pixelTexture(map), color: new THREE.Color('#ffffff').multiplyScalar(bright), transparent: true, opacity, depthWrite: false });
/** L'acqua con le stelle: sfumata, perché i suoi puntini non tremino quando la telecamera si muove. */
const starry = (w: number, h: number, seed: number, bright: number, opacity = 1) => { const m = glowing(paint.starWater(w, h, seed), bright, opacity); m.map!.magFilter = THREE.LinearFilter; return m; };
/** Una figura distesa sul terreno. */
const lying = (w: number, d: number, m: THREE.Material) => new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m);

/** La valle: colline coperte di viti rosse e oro, un sentiero, monti lontani. */
function valley(k: Kit, seed: number, tones: string[][], turn: number): void {
  const { r } = k, W = 640, D = 250, { smoothstep } = THREE.MathUtils;
  const height = (x: number, z: number) => { const back = edge - z; return smoothstep(back, 12, 200) * 40 + Math.sin(x / 41 + seed) * Math.sin(z / 52 + seed) * 9 * smoothstep(back, 10, 80) - 0.1; };
  const path = (back: number) => Math.sin(back / 36) * 30 * turn * Math.min(1, back / 50);
  const planted = (x: number, back: number) => back > 22 && back < 176 && Math.abs(x - path(back)) > 16 && Math.sin(x / 74 + seed * 2) + Math.sin(back / 38 + seed) > -0.75;
  k.hill(paint.hillGround(W, D, (back) => path(back) + W / 2, (x, back) => planted(x - W / 2, back)), W, edge, D, height);
  for (let back = 26; back < 176; back += 15) for (let x = -270; x < 270; x += 8) if (planted(x, back)) k.plant(r.pick(tex.oldVine()), 60, 62, x + r.between(-1, 1), height(x, edge - back) - 0.5, edge - back, r.between(0.5, 0.62), r.next() > 0.5);
  for (let i = 0; i < 9; i++) { const x = r.between(-240, 240), back = r.between(60, 190); if (Math.abs(x - path(back)) > 30) k.tree(r.pick(tex.olive()), x, height(x, edge - back), edge - back, r.between(0.6, 0.9)); }
  for (const [i, [back, y]] of [[236, 26], [262, 42]].entries()) {
    const m = billboard(pixelTexture(paint.mountains(seed + i, 460, 64, tones[i])), 460, 64, 1.5);
    m.material.fog = false; m.castShadow = false;
    m.position.set(0, y, edge - back);
    k.group.add(m);
  }
}

/** Erba secca, fiori e cespugli ai bordi. */
function meadow(k: Kit, free: (x: number, z: number) => boolean): void {
  k.scatter(paint.tuft(1), 110, free); k.scatter(paint.tuft(2), 110, free);
  k.scatter(paint.flowers(5, '#d8a0d0', '#ffe08a'), 26, free);
  for (let x = -230; x < 240; x += k.r.between(26, 44)) k.bush(x, 0, front + k.r.between(38, 54), k.r.between(0.8, 1.1), 0.5);
}

export function buildFilari(): Scenery {
  const k = new Kit(91), { chest } = place('filari'), hx = worldX(HUT.x), hz = worldZ(HUT.y);
  k.nearFrom = 20;
  k.ground(paint.fieldGround(91, (_, y) => Math.min(Math.abs(y - 48), Math.abs(y - 138), Math.abs(y + 6)) - 8, (x, y) => Math.min(Math.abs(x - 144 - Math.sin(y / 23) * 6) - 13, Math.abs(y - 94 - Math.sin(x / 31) * 5) - 9)));
  valley(k, 4, [['#8a8478', '#9a9284', '#7c786e', '#a89e8c'], ['#b0a08c', '#bcae98', '#a69682', '#c8b8a0']], 1);

  // ---- due terrazze di viti che nessuno pota più ----
  for (const y of [48, 138]) for (const [x0, x1] of [[28, 106], [182, 260]]) k.vines([worldX(x0) - 4, worldZ(y)], [worldX(x1) + 4, worldZ(y)], 7, flat, 0.86, tex.oldVine());
  for (const s of [-1, 1]) for (const z of [worldZ(48), worldZ(94), worldZ(138)]) k.vines([s * (SIDE + 6), z], [s * (SIDE + 110), z], 7.5, flat, 0.86, tex.oldVine());
  for (const s of [-1, 1]) { k.wall(s * 20, edge, s * 260, edge, 9, 7); k.wall(s * 24, worldZ(48) - 12, s * (SIDE - 20), worldZ(48) - 12, 5, 5); }

  // ---- "su pinnettu": la capanna del pastore, vuota ----
  for (let y = 0; y < 3; y++) for (let i = 0; i < 18; i++) { const a = (i + y * 0.5) / 18 * Math.PI * 2; if (Math.sin(a) > 0.93) continue; k.block(hx + Math.cos(a) * 15, y * 4.6 + 2.3, hz + Math.sin(a) * 13, 5.4, 4.4, 5, Math.PI / 2 - a); }
  const straw = new THREE.MeshLambertMaterial({ map: mat.basket().map, color: '#c8a868' });
  k.lathe(straw, [[19, 0], [18.4, 2], [12, 14], [6, 25], [1.6, 34], [0, 34]], hx, 12, hz, 18);
  k.box(mat.dark(), 8, 13, 1, hx, 0, hz + 13.4);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, stick = k.box(mat.wood(), 1.2, 37, 1.2, hx + Math.cos(a) * 9.4, 12, hz + Math.sin(a) * 9.4); stick.rotation.set(-Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5); }

  // ---- la vendemmia lasciata a metà ----
  k.cart(-104, 8, 0.4); k.barrel(-122, 0, 1.1); k.basket(-88, 14); k.basket(-80, 10, 0.85); k.basket(98, 20, 0.9);
  k.jar(hx - 24, hz + 8, 1); k.basket(hx + 24, hz + 10, 0.9);
  for (const [x, z, s] of [[-SIDE - 20, 12, 7], [SIDE + 22, 10, 8], [-52, front + 24, 5], [60, front + 22, 6]]) k.rock(x, z, s);
  for (const [x, z, s, t] of [[-SIDE - 58, -32, 1.1, 0], [SIDE + 64, 26, 1.2, 1]]) k.tree(tex.olive()[t], x, 0, z, s);
  meadow(k, (x, z) => Math.abs(x) > 18 && Math.abs(z - worldZ(94)) > 13);
  k.haze('mist', [[-150, 44, edge - 120, 260, 50], [160, 48, edge - 130, 260, 50]], 0.4, '#ffd0a0');
  k.haze('beam', [[-120, 90, -110, 60, 220], [-40, 84, -80, 50, 200], [60, 84, -50, 40, 200]], 0.13);
  k.lamp(hx, 12, hz + 22, '#ffb45a'); k.lamp(-104, 20, 20, '#ffcf8a'); k.lamp(0, 22, edge + 10, '#8fe0ff');
  k.chest(worldX(chest.x), worldZ(chest.y));
  k.slabs(place('filari').finds);
  return k.finish({ pitch: 0.42, aim: 23 });
}

export function buildLaghetto(): Scenery {
  const k = new Kit(97), { r } = k, { chest, exit } = place('laghetto'), px = worldX(POND[1].x), pz = worldZ(POND[1].y) + 1, rx = 57, rz = 28, ex = worldX(exit.x);
  k.nearFrom = 26;
  const shore = (x: number, y: number) => (Math.hypot((worldX(x) - px) / rx, (worldZ(y) - pz) / rz) - 1) * 32;
  const rows = [16, 52, 236, 272];
  k.ground(paint.fieldGround(97, (x) => Math.min(...[-20, 308, -58, 346, ...rows].map((v) => Math.abs(x - v))) - 7, (x, y) => Math.min(Math.abs(x - 144) - 11 + (y < 100 ? 99 : 0), Math.abs(shore(x, y) - 19) - 6), shore));
  valley(k, 11, [['#7f9890', '#8ca39a', '#74897f', '#9ab0a4'], ['#a0b4b4', '#acbebc', '#94a8a8', '#bccac6']], -1);

  // ---- l'acqua: di giorno ci si vedono le stelle ----
  const night = k.props.notte = k.add(new THREE.Group(), 0, 0, 0);
  const sheet = k.add(lying(rx * 2, rz * 2, starry(228, 112, 5, 1.05)), px, 0.5, pz, night);
  sheet.castShadow = false; sheet.renderOrder = 1;
  const spots = new Float32Array(46 * 3);
  for (let i = 0; i < 46; i++) { const a = r.between(0, 6.28), d = Math.sqrt(r.next()) * 0.85; spots.set([px + Math.cos(a) * d * rx, 1.4, pz + Math.sin(a) * d * rz], i * 3); }
  const twinkle = [0, 1].map((n) => { const p = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(spots.filter((_, i) => Math.floor(i / 3) % 2 === n), 3)), new THREE.PointsMaterial({ color: new THREE.Color('#dff0ff').multiplyScalar(1.7), map: softDot(), size: 4.6, transparent: true, depthWrite: false })); p.renderOrder = 2; night.add(p); return p; });
  // liberate le anime, torna uno stagno qualunque e riflette il cielo che c'è
  const day = k.props.specchio = k.add(new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(rx * 0.97, 1, rz * 0.97), new THREE.MeshLambertMaterial({ map: pixelTexture(paint.waterTile()), color: '#f0c0a0' })), px, 0.5, pz);
  day.castShadow = day.visible = false;
  for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2, x = px + Math.cos(a) * (rx + 2), z = pz + Math.sin(a) * (rz + 2); if (z > pz && Math.abs(x - ex) < 15) continue; k.block(x, 1.4, z, r.between(6, 9), r.between(2.4, 4.4), r.between(4.5, 6.5), Math.PI / 2 - a, 0, r.pick(['#a8a698', '#98988c', '#b8b4a4', '#8c9656'])); }
  for (const [x, z, n] of [[-46, -34, 7], [44, -36, 8], [-52, -6, 5], [50, -4, 5], [8, -49, 6]]) for (let i = 0; i < n; i++) { // canne
    const cx = x + r.between(-9, 9), cz = z + r.between(-3, 3), h = r.between(13, 23), stem = k.box(new THREE.MeshLambertMaterial({ color: r.pick(['#8a9a4a', '#a8a050', '#74863e']) }), 0.9, h, 0.9, cx, 0, cz);
    stem.rotation.z = r.between(-0.12, 0.12);
    if (i % 2) k.box(new THREE.MeshLambertMaterial({ color: '#6a4024' }), 1.9, 4.6, 1.9, cx - Math.sin(stem.rotation.z) * h * 0.5, h - 3, cz);
  }

  // ---- la scala del pozzo sotto il pelo dell'acqua: appare quando la riva è libera ----
  const stair = k.add(lying(26, 25, glowing(paint.wellStair(), 1.25, 0)), ex, 0.9, pz + rz - 9);
  stair.castShadow = false; stair.renderOrder = 3;
  for (const s of [-1, 1]) { k.block(ex + s * 16, 5, pz + rz - 1, 6, 10, 8, 0, 0, '#c8c0ac'); k.block(ex + s * 16, 11, pz + rz - 1, 8, 2.6, 10, 0, 0, '#dcd4be'); }

  // ---- le viti tutt'intorno, fino alla riva ----
  for (const x of [-20, 308, -58, 346]) { k.vines([worldX(x), BACK + 4], [worldX(x), front - 4], 7.5, flat, 0.86, tex.oldVine()); }
  for (const s of [-1, 1]) k.wall(s * 26, edge, s * 260, edge, 9, 7);
  k.vines([-74, edge + 10], [-26, edge + 10], 7, flat, 0.8, tex.oldVine()); k.vines([46, edge + 10], [84, edge + 10], 7, flat, 0.8, tex.oldVine());
  // il posto di Tzia Rosa: lo sgabello, il piatto coperto, il lume
  k.table(96, 28); k.lantern(112, 18, 22); k.box(mat.wood(), 2, 24, 2, 112, 0, 22);
  k.basket(-92, 34, 0.9);
  for (const [x, z, s, t] of [[-SIDE - 38, -8, 1.2, 0], [SIDE + 44, -14, 1.25, 1], [-86, edge - 14, 0.9, 1]]) k.tree(tex.olive()[t], x, 0, z, s);
  for (const [x, z, s] of [[-72, -2, 4], [70, -58, 5], [-60, -52, 4]]) k.rock(x, z, s);
  meadow(k, (x, z) => Math.hypot((x - px) / (rx + 12), (z - pz) / (rz + 12)) > 1 && Math.abs(x) > 14);
  k.haze('mist', [[-150, 34, edge - 60, 260, 46], [150, 38, edge - 70, 260, 46], [0, 6, pz - 8, 150, 18]], 0.42, '#dcecec');
  k.lamp(px - 26, 16, pz, '#6fa8ff'); k.lamp(px + 28, 16, pz + 4, '#7ad8e8');
  k.chest(worldX(chest.x), worldZ(chest.y));
  k.slabs(place('laghetto').finds); k.trial(place('laghetto').trial!);
  return k.finish({ pitch: 0.45, aim: 20 }, (time, open) => {
    twinkle.forEach((p, i) => { (p.material as THREE.PointsMaterial).opacity = 0.75 + Math.sin(time * 1.1 + i * 2.6) * 0.2; });
    (stair.material as THREE.MeshBasicMaterial).opacity = open * (0.85 + Math.sin(time * 1.6) * 0.1);
  });
}

const BASALT = ['#647684', '#718592', '#566674', '#7e929c'];

export function buildPozzo(): Scenery {
  const k = new Kit(101), { r } = k, { chest, exit } = place('pozzo'), gx = worldX(exit.x), sx = worldX(SPRING.x), sz = worldZ(SPRING.y);
  k.nearFrom = 30;
  k.ground(paint.cobbles(101, 24, [['#4e626e', '#6a808a', '#33424e'], ['#566c76', '#728a92', '#3a4a54'], ['#465a68', '#60788a', '#2c3a48']], [['#8a9a98', '#a8b8b2', '#5a6a6c'], ['#7e908e', '#9cb0aa', '#526264']], ['#22303c', '#1c2832', '#2a3a44'], (x, y) => Math.min(Math.abs(Math.hypot(x - 144, (y - 96) * 1.3) - 52) - 5, Math.abs(Math.hypot(x - 144, (y - 96) * 1.3) - 92) - 4, Math.abs(x - 144) - 10 + (y > 58 ? 99 : 0))));
  k.box(mat.dark(), 900, 320, 2, 0, -2, edge - 90);

  // ---- due dita d'acqua sul pavimento, e dentro le stelle ----
  const film = k.add(lying(SIDE * 2 + 60, front * 2 + 40, starry(348, 216, 9, 0.9, 0.3)), 0, 0.5, 4);
  film.castShadow = false; film.renderOrder = 1;

  // ---- la parete a conci perfetti, chiara e scura ----
  for (let row = 0; row < 17; row++) for (let i = -15; i <= 15; i++) {
    const x = i * 15.4 + (row % 2) * 7.7, y = row * 7 + 3.5;
    if (Math.abs(x - gx) < 22 && y < 40) continue;
    if (Math.abs(x - sx) < 27 - y * 0.34 && y < 60) continue; // l'apertura a trapezio
    k.block(x, y, edge - 10 + x * x * 0.0011 + row * 0.5, 15, 6.7, 12, -x * 0.0022, 0, r.pick(row % 5 === 2 ? ['#9aa8a4', '#a8b4ae'] : BASALT));
  }
  for (const s of [-1, 1]) k.cave(s * (SIDE + 26), edge + 6, s * (SIDE + 56), front + 6, 84, 21, BASALT);

  // ---- la scala a trapezio da cui scende la luce ----
  for (let i = 0; i < 9; i++) k.block(sx, 5 + i * 4.4, edge - 8 - i * 5, 50 - i * 3.4, 4.6, 6, 0, 0, i % 2 ? '#d8e8e0' : '#a8bcb8');
  const light = k.add(new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.MeshBasicMaterial({ color: new THREE.Color('#9af4e4').multiplyScalar(1.5) })), sx, 52, edge - 54);
  light.castShadow = false;
  // la bocca della sorgente, tonda, con la stele della spirale
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; for (let y = 0; y < 2; y++) k.block(sx + Math.cos(a + y * 0.17) * 15, y * 3.8 + 1.9, sz + Math.sin(a + y * 0.17) * 12, 5.4, 3.8, 4.6, Math.PI / 2 - a - y * 0.17, 0, r.pick(['#a8b4ae', '#94a29e', '#b8c2ba'])); }
  const eye = k.add(new THREE.Mesh(new THREE.CircleGeometry(12.6, 20).rotateX(-Math.PI / 2).scale(1, 1, 0.8), starry(64, 64, 3, 1.7)), sx, 7, sz);
  eye.castShadow = false;
  const pale = new THREE.MeshLambertMaterial({ map: mat.stone().map, color: '#a8c0ba', flatShading: true });
  k.box(pale, 22, 30, 5, sx - 52, 0, edge + 8); k.box(pale, 16, 5, 5, sx - 52, 30, edge + 8);
  const carve = (lit: boolean) => k.add(new THREE.Mesh(new THREE.PlaneGeometry(18, 24), lit ? new THREE.MeshBasicMaterial({ map: pixelTexture(paint.spiral()), color: new THREE.Color('#8ff4e0').multiplyScalar(1.9), alphaTest: 0.5 }) : new THREE.MeshLambertMaterial({ map: pixelTexture(paint.spiral()), color: '#2f4448', alphaTest: 0.5 })), sx - 52, 17, edge + 10.8);
  k.props.spenta = carve(false);
  k.props.canto = carve(true);
  k.props.canto.visible = false;

  // ---- le radici delle viti, che bucano la volta e scendono a bere ----
  const root = new THREE.MeshLambertMaterial({ map: mat.wood().map, color: '#c49a7c' });
  STUMPS.forEach((s, i) => {
    const x = worldX(s.x), z = worldZ(s.y), low = z > 20;
    for (let n = 0; n < 5; n++) { const a = n * 1.26 + i, b = k.box(root, 2.6, low ? 11 : 15, 2.6, x + Math.cos(a) * 5, 0, z + Math.sin(a) * 4.4); b.rotation.set(-Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5); }
    k.lathe(root, [[6, 0], [4, 6], [3, low ? 15 : 40], [4.4, low ? 16 : 90], [0, low ? 16 : 90]], x, 0, z, 9);
  });
  for (let i = 0; i < 22; i++) { const x = r.between(-150, 150), h = r.between(22, 52), b = k.box(root, r.between(0.9, 1.9), h, 1.2, x, 104 - h, edge + r.between(4, 16)); b.rotation.z = r.between(-0.14, 0.14); }

  // ---- le anime che tengono chiuso il passaggio ----
  k.box(mat.dark(), 48, 50, 2, gx, 0, edge - 46);
  for (let i = 0; i < 7; i++) k.block(gx, 1.4 + i * 2.6, edge - 8 - i * 5, 36, 2.8, 5.2, 0, 0, '#768888');
  const veil = k.props.velo = k.add(new THREE.Group(), gx, 0, 0), spirits: THREE.Mesh[] = [];
  const shapes = [1, 2, 3, 4].map((s) => glowing(paint.soul(s), 0.72, 0.6));
  for (let i = 0; i < 11; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(15, 34), shapes[i % 4]); m.position.set(-24 + (i % 6) * 9.6 + (i > 5 ? 5 : 0), 20 + (i % 3) * 2, worldZ(28) - 6 + Math.floor(i / 6) * 9); m.renderOrder = 4 + i * 0.01; veil.add(m); spirits.push(m); }

  for (const [x, z] of [[-122, 30], [122, 40], [120, -40]]) k.jar(x, z, 1);
  for (let x = -220; x < 230; x += 34) if (Math.abs(x) > 30) k.rock(x, front + 46, r.between(8, 13), -3, BASALT);
  k.haze('beam', [[sx + 14, 66, edge + 30, 60, 170], [gx, 60, edge + 26, 30, 150]], 0.16, '#8af0e4');
  k.haze('mist', [[-120, 8, 0, 220, 26], [120, 8, 20, 220, 26]], 0.24, '#8ad8e0');
  k.lamp(sx, 40, edge + 8, '#7af0d8'); k.lamp(gx, 24, worldZ(40), '#a8e8f0'); k.lamp(104, 24, 6, '#6fa8ff');
  k.chest(worldX(chest.x), worldZ(chest.y));
  k.slabs(place('pozzo').finds);
  return k.finish({ pitch: 0.42, aim: 24 }, (time) => {
    (film.material as THREE.MeshBasicMaterial).opacity = 0.28 + Math.sin(time * 0.9) * 0.05;
    spirits.forEach((m, i) => { m.position.y = 21 + Math.sin(time * 1.1 + i * 1.7) * 2.4; m.rotation.z = Math.sin(time * 0.8 + i) * 0.06; });
  });
}
