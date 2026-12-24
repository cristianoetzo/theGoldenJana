import * as THREE from 'three';
import { BACK, billboard, Kit, mat, pixelTexture, SIDE, tex, worldX, worldZ, type Scenery } from './kit';
import * as paint from './scenery-paint';
import { FALLEN, MENHIRS, PILLARS_RED, PLACES, type Place } from './tuning';

/** I luoghi del capitolo VI: l'altopiano delle pietre, le case delle Janas e il santuario dimenticato. */
const front = -BACK, edge = BACK - 4;
const place = (id: Place['id']) => PLACES.find((p) => p.id === id)!;
const GRANITE = ['#b8ab98', '#a89b8a', '#c8bca8', '#988c7c'], TRACHYTE = ['#b8705a', '#a8604c', '#c8826a', '#985442', '#b47862'], OCHRE = ['#8a3a28', '#9a4630', '#7a3022', '#a8543a'];

/** Una pecora: lana, muso scuro e quattro zampe. */
function sheep(k: Kit, x: number, z: number, yaw: number, grazing: boolean, parent?: THREE.Object3D): THREE.Group {
  const s = k.add(new THREE.Group(), x, 0, z, parent), wool = new THREE.MeshLambertMaterial({ color: '#f2ead8', flatShading: true }), shade = new THREE.MeshLambertMaterial({ color: '#d8ccb4', flatShading: true }), dark = new THREE.MeshLambertMaterial({ color: '#4a3a30' });
  const lump = (m: THREE.Material, r: number, a: number, b: number, c: number) => { const o = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), m); o.position.set(a, b, c); s.add(o); return o; };
  for (const [r, a, b, c] of [[4.4, 0, 7.6, 0], [4.2, -3.6, 7.4, 0.4], [4, 3.4, 7.8, 0], [3, -1, 10, 1], [3, 2.4, 10.2, -1], [3, -4.6, 9, -1]]) lump(r > 3.5 ? wool : shade, r, a, b, c);
  for (const [a, c] of [[-4, -2], [-4, 2], [3.6, -2], [3.6, 2]]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(1.2, 5, 1.2), dark); leg.position.set(a, 2.5, c); s.add(leg); }
  const y = grazing ? 3.6 : 10.6, head = lump(dark, 2.3, 8, y, 0); head.scale.set(1.35, 1, 0.9); head.rotation.z = grazing ? -0.9 : -0.35;
  lump(wool, 2, 6.4, y + 1.6, 0);
  for (const c of [-1, 1]) { const ear = lump(dark, 0.9, 6.8, y + 0.8, c * 2.4); ear.scale.set(0.7, 0.6, 1.7); }
  s.traverse((m) => { m.castShadow = m.receiveShadow = true; });
  s.rotation.y = yaw;
  return s;
}

/** Suolo dell'altopiano: erba secca, terra chiara e lastre di granito affioranti. */
const steppe = (seed: number, path: (x: number, y: number) => number) => paint.rockGround(seed, ['#a89a56', '#b8a862', '#8a7c44', '#c4b26c'], ['#c8b084', '#d4be94', '#b89f74'], ['#e8dcb0', '#7a8a48', '#d0c4b0'], path);

export function buildAltopiano(): Scenery {
  const k = new Kit(139), { r } = k, { chest, exit } = place('altopiano'), ex = worldX(exit.x);
  k.nearFrom = 26;
  k.ground(steppe(139, (x, y) => Math.min(Math.abs(x - 144 - Math.sin(y / 24) * 8) - 13, Math.hypot((x - 144) / 1.4, y - 92) - 40)), '#a89a56');

  // ---- dietro: il pianoro sale, i monti piatti, la luna per la notte ----
  const W = 660, D = 240, height = (x: number, z: number) => THREE.MathUtils.smoothstep(edge - z, 30, 170) * 20 + Math.sin(x / 31 + z / 23) * 2 * Math.min(1, (edge - z) / 50) - 0.1;
  k.hill(paint.scree(W, D, 14, ['#9a8c4e', '#a89a58', '#b8a864', '#8c7e46'], ['#6a7a3c', '#7c8a46', '#c8bca0', '#5c6a34']), W, edge, D, height);
  for (const [i, [z, y, tones]] of ([[-226, 14, ['#a8927a', '#b49e84', '#9c866e', '#c0aa8e']], [-250, 30, ['#c0ac92', '#cab69a', '#b6a288', '#d2c0a4']]] as [number, number, string[]][]).entries()) {
    const m = billboard(pixelTexture(paint.mountains(41 + i, 460, 60, tones)), 460, 60, 1.6);
    m.material.fog = false; m.castShadow = false; m.position.set(i ? 60 : -40, y, edge + z);
    k.group.add(m);
  }
  const moon = k.props.luna = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), new THREE.MeshBasicMaterial({ map: pixelTexture(paint.moon()), alphaTest: 0.5, fog: false }));
  moon.position.set(-96, 128, edge - 262); moon.visible = false;
  const sky = new Float32Array(240 * 3);
  for (let i = 0; i < 240; i++) sky.set([r.between(-330, 330), r.between(74, 240), edge - 266], i * 3);
  const stars = k.props.stelle = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sky, 3)), new THREE.PointsMaterial({ color: '#dfe6ff', size: 1.9, fog: false, transparent: true, opacity: 0 }));
  k.group.add(moon, stars);

  // ---- le perdas fittas: alte come porte ai lati del sentiero, più basse attorno ----
  const stand = (x: number, z: number, h: number, w: number, carved: boolean) => {
    const g = new THREE.CylinderGeometry(w * 0.3, w * 0.56, h, 9, 7), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), wave = 1 + Math.sin(y * 0.34 + p.getX(i) * 0.5 + x) * 0.07; p.setX(i, p.getX(i) * wave + Math.sin(y * 0.08 + x) * 1.1); p.setZ(i, p.getZ(i) * 0.66 * wave); }
    g.computeVertexNormals();
    const m = k.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: mat.stone().map, color: r.pick(['#d2c8b4', '#c4b8a4', '#dcd2be']), flatShading: true })), x, h / 2 - 1, z);
    m.rotation.set(r.between(-0.03, 0.03), r.between(-0.4, 0.4), r.between(-0.05, 0.05));
    if (carved) { const s = k.add(new THREE.Mesh(new THREE.PlaneGeometry(9, 12), new THREE.MeshLambertMaterial({ map: pixelTexture(paint.spiral()), color: '#7a4a34', alphaTest: 0.5 })), x, h * 0.55, z + w * 0.36 + 1.6); s.castShadow = false; }
  };
  for (const s of [-1, 1]) { stand(ex + s * 21, edge - 3, 58, 17, true); stand(ex + s * 44, edge - 12, 36, 13, false); }
  MENHIRS.forEach((m, i) => stand(worldX(m.x), worldZ(m.y), [40, 38, 34, 36, 21, 22][i], 13, i < 2));
  for (let i = 0; i < 13; i++) { const a = -2.2 + i * 0.36; if (Math.abs(a) > 0.5) stand(Math.sin(a * 0.72) * 210, edge - 34 - Math.cos(a * 0.72) * 46, r.between(18, 34), 11, false); }

  // ---- l'ovile di Tziu Larentu: la pinnetta di pietra e frasche, il recinto e le pecore ----
  const px = -SIDE - 42, pz = -34;
  for (let y = 0; y < 3; y++) for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + y * 0.12; if (Math.abs(a % (Math.PI * 2) - 0.9) < 0.26) continue; k.block(px + Math.cos(a) * 27, 2.6 + y * 4.8, pz + Math.sin(a) * 24, 6.6, 4.6, 6, Math.PI / 2 - a); }
  k.lathe(new THREE.MeshLambertMaterial({ map: mat.basket().map, color: '#c0a468' }), [[31, 0], [30, 4], [16, 26], [3, 44], [0, 45]], px, 13, pz, 22);
  k.box(mat.dark(), 11, 15, 5, px + 16, 0, pz + 18).rotation.y = 0.68;
  for (let i = 0; i < 16; i++) { const b = k.box(mat.wood(), 0.9, 44, 0.9, px + Math.cos(i / 16 * 6.28) * 14.6, 12, pz + Math.sin(i / 16 * 6.28) * 14.6); b.rotation.set(-Math.sin(i / 16 * 6.28) * 0.6, 0, Math.cos(i / 16 * 6.28) * 0.6); }
  k.wall(-SIDE - 92, 34, -SIDE - 22, 40, 9, 6); k.wall(-SIDE - 92, 34, -SIDE - 104, -30, 9, 6);
  for (const [x, z, yaw, eats] of [[-SIDE - 60, 18, 0.4, true], [-SIDE - 34, 24, -0.6, false], [-SIDE - 80, 8, 2.6, true], [-SIDE - 14, 2, 0.2, true], [SIDE + 26, -40, 2.8, true], [SIDE + 44, -22, 0.5, false], [SIDE + 20, 28, 3.4, true], [118, edge - 18, 0.3, true], [-92, edge - 24, 2.8, true]] as [number, number, number, boolean][]) sheep(k, x, z, yaw, eats);

  // ---- massi, sugheri, asfodeli ----
  for (const [x, z, s] of [[SIDE + 40, -64, 17], [SIDE + 62, -48, 12], [SIDE + 30, 58, 11], [-SIDE - 30, 72, 10], [96, edge - 26, 12], [-128, edge - 16, 10]]) k.rock(x, z, s, 0, GRANITE);
  for (const [x, z, s] of [[SIDE + 78, 12, 1.25], [176, edge - 60, 1], [-176, edge - 56, 1.05]]) k.tree(tex.oak(), x, 0, z, s);
  for (let x = -230; x < 240; x += r.between(38, 60)) k.bush(x, 0, front + r.between(42, 56), r.between(0.8, 1), 0.7);
  const free = (x: number, z: number) => Math.abs(x) > 20 && Math.hypot(x / 1.4, z) > 42;
  k.scatter(paint.tuft(1), 150, free);
  k.scatter(paint.flowers(4, '#fff4f0', '#e8a0a0'), 90, free);
  k.scatter(paint.flowers(7, '#e8c8ff', '#ffd06a'), 26, free);
  k.haze('mist', [[-150, 34, edge - 110, 300, 40], [150, 38, edge - 120, 300, 44]], 0.4, '#fff0d0');
  k.haze('beam', [[-100, 90, -70, 60, 210]], 0.1);
  k.lamp(px + 30, 16, pz + 40, '#ffb45a'); k.lamp(ex, 26, edge + 22, '#ffe0a0'); k.lamp(110, 24, 20, '#ffd8a0');
  k.chest(worldX(chest.x), worldZ(chest.y));
  k.slabs(place('altopiano').finds);
  return k.finish({ pitch: 0.41, aim: 24 });
}

/** Una porticina scolpita nella roccia, con le cornici una dentro l'altra. Restituisce la luce che può accendersi. */
function doorway(k: Kit, x: number, y: number, z: number, w: number, h: number, frame: THREE.Material, lit: THREE.Object3D, red: boolean): void {
  k.box(frame, w + 7, h + 5.4, 4, x, y - 1, z); k.box(red ? RED() : frame, w + 3.6, h + 2.8, 4, x, y - 0.6, z + 1.4); k.box(frame, w + 1.6, h + 1.2, 4, x, y - 0.4, z + 2.4);
  k.box(mat.dark(), w, h, 1, x, y, z + 4.2);
  const glow = k.box(mat.glow(), w - 0.8, h - 0.8, 0.6, x, y + 0.2, z + 4.9, lit); glow.castShadow = false;
}
const RED = (() => { let m: THREE.MeshLambertMaterial; return () => (m ??= new THREE.MeshLambertMaterial({ map: mat.stone().map, color: '#c04a34' })); })();

/** Le corna del toro, scolpite: segno di forza sulle tombe più antiche. */
function horns(k: Kit, x: number, y: number, z: number, size: number, material: THREE.Material): void {
  for (const s of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([[0, 0], [0.55, 0.02], [0.95, 0.3], [1, 0.72]].map(([a, b]) => new THREE.Vector3(s * a * size, b * size, 0)));
    k.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, size * 0.13, 6), material), x, y, z);
  }
  k.box(material, size * 0.5, size * 0.34, size * 0.3, x, y - size * 0.2, z);
}

export function buildNecropoli(): Scenery {
  const k = new Kit(149), { r } = k, { chest, exit, echo } = place('necropoli'), ex = worldX(exit.x);
  k.nearFrom = 26;
  k.ground(paint.rockGround(149, ['#a8705a', '#b47c64', '#7c4c3c', '#c08a70'], ['#cc9c80', '#d8aa8c', '#bc8c72'], ['#e8c8a8', '#8a8a4c', '#94583f'], (x, y) => Math.min(Math.abs(x - 144) - 16 + (y < 60 ? 0 : 0), Math.hypot((x - 144) / 1.7, y - 92) - 46)), '#9a6650');

  // ---- la parete: tre gradoni di roccia rossa ----
  const face = new THREE.MeshLambertMaterial({ map: mat.stone().map, color: '#d08a70', flatShading: true });
  const tiers: [number, number, number][] = [[0, 40, edge - 10], [40, 36, edge - 34], [76, 40, edge - 58]];
  for (const [i, [y, h, z]] of tiers.entries()) {
    const w = 500 - i * 60;
    for (let x = -w / 2; x < w / 2; x += 20) { const m = k.box(face, 21, h, 40, x + 10, y, z - 18 + r.between(-1.6, 1.6)); m.rotation.y = r.between(-0.03, 0.03); }
    for (let x = -w / 2; x < w / 2; x += r.between(16, 28)) if (Math.abs(x) > 26 || i) k.rock(x, z + 1 - r.between(4, 9), r.between(5, 9), y + h - 3, TRACHYTE);
    for (let x = -w / 2 + 10; x < w / 2; x += r.between(30, 52)) k.bush(x, y + h, z - 12, r.between(0.34, 0.6), 0.5);
  }
  for (const s of [-1, 1]) k.cave(s * 210, edge - 10, s * (SIDE + 62), 20, 60, 20, TRACHYTE);
  // la parete è scolpita: le porte piccole, spente finché le ombre le tengono chiuse
  const lit = k.props.luci = k.add(new THREE.Group(), 0, 0, 0);
  const doors: [number, number, number, number, number][] = [];
  for (const [i, list] of [[-128, -96, -66, 62, 94, 150], [-150, -112, -76, -40, -4, 34, 70, 108, 146], [-120, -82, -46, -8, 28, 66, 104]].entries())
    for (const x of list) doors.push([x + r.between(-4, 4), tiers[i][0] + (i ? r.between(5, 9) : r.between(3, 8)), tiers[i][2] + 2, r.between(6.5, 9.5), r.between(10, 14)]);
  doors.forEach(([x, y, z, w, h], i) => { doorway(k, x, y, z, w, h, face, lit, i % 3 === 0); if (i % 5 === 1) horns(k, x, y + h + 7, z + 3, 6, RED()); });
  // la porta grande, con le corna e i sette gradini
  doorway(k, ex, 5, edge - 6, 22, 31, face, lit, true);
  horns(k, ex, 47, edge - 2, 17, RED());
  for (let i = 0; i < 4; i++) k.block(ex, 0.7 + i * 1.3, edge + 9 - i * 4, 46 - i * 4, 1.6 + i * 0.2, 5, 0, 0, '#d89a80');
  for (const s of [-1, 1]) { const spiral = k.add(new THREE.Mesh(new THREE.PlaneGeometry(13, 17), new THREE.MeshLambertMaterial({ map: pixelTexture(paint.spiral()), color: '#8a2a1c', alphaTest: 0.5 })), ex + s * 31, 22, edge - 6.6 + 4); spiral.castShadow = false; }
  // scalette scavate fra un gradone e l'altro
  for (const [x, y, z, n, s] of [[-166, 0, edge + 2, 10, 1], [174, 40, edge - 22, 9, -1]]) for (let i = 0; i < n; i++) k.block(x + s * i * 4.6, y + i * 4 + 2, z + 3, 5.4, 4, 9, 0, 0, '#d89a80');
  // la porta da cui uscì la madre
  { const x = worldX(echo!.x) + 6; doorway(k, x, 1, edge - 3, 11, 17, face, lit, true); }

  // ---- blocchi caduti e vasca delle offerte ----
  FALLEN.forEach((f, i) => {
    const x = worldX(f.x), z = worldZ(f.y), b = k.box(face, 21, i > 1 ? 11 : 20, 17, x, -1, z); b.rotation.set(0.07, i * 0.9 + 0.3, i % 2 ? 0.1 : -0.12);
    if (i < 2) { k.box(mat.dark(), 7, 9, 0.8, x + (i ? -1 : 1), 4, z + 10).rotation.y = i ? -0.2 : 0.2; }
    k.rock(x + 13, z + 7, 4, 0, TRACHYTE); k.rock(x - 12, z + 9, 3, 0, TRACHYTE);
  });
  for (const [x, z] of [[-58, 22], [62, 18], [-30, -46]]) k.lathe(face, [[0, 0], [6, 0], [7.4, 2.6], [6, 2.6], [5, 1.2], [0, 1]], x, 0, z, 14); // coppelle
  k.jar(-118, -34, 1); k.jar(-110, -40, 0.8); k.pot(112, -36, 0.9); k.basket(96, 30, 0.9);
  for (const [x, z, s] of [[-SIDE - 40, 30, 1.2], [SIDE + 46, 34, 1.15]]) k.tree(tex.olive()[s > 1.16 ? 0 : 1], x, 0, z, s);
  k.plant(tex.cactus()[0], 60, 70, SIDE + 18, 0, -20, 0.9);
  for (let x = -230; x < 240; x += r.between(36, 54)) k.bush(x, 0, front + r.between(42, 56), r.between(0.8, 1), 0.3);
  k.scatter(paint.tuft(2), 70, (x, z) => Math.hypot(x / 1.7, z) > 50 && Math.abs(x) > 20);
  k.scatter(paint.flowers(5, '#ffd8c8', '#ffd06a'), 24, (x, z) => Math.hypot(x / 1.7, z) > 50 && Math.abs(x) > 20);
  k.haze('mist', [[-130, 14, -40, 260, 34], [140, 14, -30, 260, 34]], 0.24, '#d8b0e0');
  k.lamp(ex, 24, edge + 26, '#ffb060'); k.lamp(-104, 28, edge + 26, '#ff9a5a'); k.lamp(108, 28, edge + 26, '#ff9a5a');
  k.chest(worldX(chest.x), worldZ(chest.y));
  lit.visible = false;
  k.slabs(place('necropoli').finds); k.trial(place('necropoli').trial!);
  return k.finish({ pitch: 0.4, aim: 27 });
}

export function buildIpogeo(): Scenery {
  const k = new Kit(151), { r } = k, { chest, exit } = place('ipogeo'), dx = worldX(exit.x), wall = edge - 8;
  k.nearFrom = 30;
  // il pavimento: al centro il focolare scolpito, a cerchi
  const ring = (x: number, y: number) => Math.hypot(x - 144, (y - 100) * 1.25);
  k.ground(paint.rockGround(151, ['#9a5a44', '#a8664e', '#6a3428', '#b47258'], ['#c88a68', '#d49a78', '#b87a5c'], ['#e8c090', '#7a3022', '#f0d0a0'], (x, y) => { const d = ring(x, y); return Math.min(Math.abs(d - 20) - 3, Math.abs(d - 36) - 3, Math.abs(d - 52) - 3, Math.abs(d - 68) - 3, y < 60 ? Math.abs(x - 144) - 15 : 99); }), '#5a2a20');
  k.box(mat.dark(), 900, 320, 2, 0, -2, edge - 90);

  // ---- la parete di fondo dipinta d'ocra, con la porta scolpita e le corna ----
  const red = new THREE.MeshLambertMaterial({ map: mat.stone().map, color: '#b04a34', flatShading: true }), deep = new THREE.MeshLambertMaterial({ map: mat.stone().map, color: '#7a2c20', flatShading: true }), pale = new THREE.MeshLambertMaterial({ map: mat.stone().map, color: '#e0b894', flatShading: true }), black = new THREE.MeshLambertMaterial({ map: mat.wood().map, color: '#5a3a34' });
  for (let x = -230; x < 230; x += 23) for (let y = 0; y < 104; y += 26) if (Math.abs(x + 11.5 - dx) > 24 || y > 50) k.box(red, 23.4, 26.4, 12, x + 11.5, y, wall - 8 + r.between(-0.7, 0.7));
  k.box(deep, 470, 9, 3, 0, 0, wall - 2.4); k.box(pale, 470, 2.4, 3.4, 0, 9, wall - 2.4); // lo zoccolo
  k.box(deep, 470, 5, 3, 0, 62, wall - 2.4); k.box(pale, 470, 2, 3.4, 0, 67, wall - 2.4);
  for (let x = -210; x < 215; x += 14) if (Math.abs(x) > 36) for (const s of [-1, 1]) k.box(pale, 1.4, 11, 1, x, 70, wall - 1.6).rotation.z = s * 0.62; // la fascia a zig zag
  for (const x of [-150, -112, 112, 150]) { doorway(k, x, 10, wall - 4, 13, 24, pale, k.add(new THREE.Group(), 0, -400, 0), true); horns(k, x, 45, wall, 10, pale); }

  // ---- il soffitto scolpito come un tetto di legno ----
  k.box(black, 11, 7, 190, 0, 108, edge + 58);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const b = k.box(black, 190, 4.6, 5.4, s * 92, 90, edge - 4 + i * 7); b.rotation.z = -s * 0.2; }
  for (const s of [-1, 1]) { const m = k.box(deep, 196, 2, 60, s * 94, 98, edge + 12); m.rotation.z = -s * 0.2; }

  // ---- la porta scolpita: finta, finché qualcuno non dona ----
  for (const [w, h, d, m] of [[52, 58, 5, pale], [45, 54.6, 5, RED()], [38, 51, 5, pale]] as [number, number, number, THREE.Material][]) k.box(m, w, h, d, dx, 0, wall - 6 + (52 - w) * 0.18);
  k.box(mat.dark(), 31, 46, 1, dx, 0, wall - 1);
  const beyond = k.add(new THREE.Mesh(new THREE.PlaneGeometry(30, 45), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd890').multiplyScalar(1.5) })), dx, 22.6, wall - 0.3); beyond.castShadow = false;
  const slab = k.props.velo = k.add(new THREE.Group(), dx, 0, wall + 1.6);
  k.box(pale, 31, 46, 3.4, 0, 0, 0, slab); k.box(RED(), 25, 41, 1.2, 0, 1, 1.8, slab); k.box(pale, 19, 36, 1.2, 0, 2, 2.4, slab);
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(16, 21), new THREE.MeshLambertMaterial({ map: pixelTexture(paint.spiral()), color: '#7a2418', alphaTest: 0.5 })); mark.position.set(0, 22, 3.2); slab.add(mark);
  for (const [y, size] of [[62, 22], [72, 28], [84, 34]]) horns(k, dx, y, wall + 1, size, y === 72 ? pale : RED());

  // ---- le due steli con la spirale ----
  for (const s of [-1, 1]) {
    k.box(pale, 20, 30, 5, dx + s * 62, 0, edge + 8); k.box(pale, 14, 5, 5, dx + s * 62, 30, edge + 8);
  }
  const carve = (on: boolean) => { const g = k.add(new THREE.Group(), 0, 0, 0); for (const s of [-1, 1]) g.add(new THREE.Mesh(new THREE.PlaneGeometry(17, 23).translate(dx + s * 62, 17, edge + 10.8), on ? new THREE.MeshBasicMaterial({ map: pixelTexture(paint.spiral()), color: new THREE.Color('#ffd890').multiplyScalar(1.9), alphaTest: 0.5 }) : new THREE.MeshLambertMaterial({ map: pixelTexture(paint.spiral()), color: '#8a3a28', alphaTest: 0.5 }))); return g; };
  k.props.spenta = carve(false);
  k.props.canto = carve(true);
  k.props.canto.visible = false;

  // ---- i pilastri con le corna, i lumi e le offerte ----
  PILLARS_RED.forEach((p) => {
    const x = worldX(p.x), z = worldZ(p.y), low = z > 20, h = low ? 13 : 92;
    k.box(pale, 19, 4, 17, x, 0, z); k.box(red, 14, h, 12, x, 0, z);
    if (low) { k.box(pale, 17, 3, 15, x, h, z); k.rock(x + 14, z + 8, 4, 0, OCHRE); return; }
    k.box(pale, 14.6, 2, 12.6, x, 16, z); k.box(pale, 14.6, 2, 12.6, x, 46, z); k.box(pale, 20, 5, 18, x, 78, z);
    horns(k, x, 32, z + 7, 8.6, pale); horns(k, x, 56, z + 7, 8.6, pale);
  });
  // la cassa del tesoro, e la sua gemella
  const treasure = k.props.cassa = k.add(new THREE.Group(), worldX(150), 0, worldZ(56)), wood = new THREE.MeshLambertMaterial({ map: mat.wood().map, color: '#b87a4a' }), gold = new THREE.MeshLambertMaterial({ color: '#e0a83c' });
  k.box(wood, 32, 16, 18, 0, 2, 0, treasure); k.box(wood, 34, 4, 20, 0, 18, 0, treasure);
  for (const s of [-1, 1]) { k.box(mat.iron(), 2.4, 20, 20.6, s * 11, 2, 0, treasure); for (const d of [-1, 1]) k.box(mat.wood(), 4, 3, 4, s * 13, 0, d * 6.6, treasure); }
  for (const [w, h] of [[10, 2], [2, 10], [6.6, 6.6]]) k.box(gold, w, h, 0.8, 0, 10 - h / 2, 9.2, treasure);
  treasure.visible = false;
  for (const [x, z] of [[-122, -20], [122, -26], [118, 44], [-116, 46]]) k.jar(x, z, r.between(0.9, 1.15));
  k.pot(-104, -50, 0.8); k.basket(104, -52, 1);
  for (const [x, y, z] of [[-41, 0, edge + 16], [41, 0, edge + 16]]) { k.lathe(pale, [[0, 0], [5, 0], [2.4, 2], [2.2, 13], [5.4, 16], [5.4, 17.6], [0, 17]], x, y, z, 12); k.fires.push([x, 18, z, 0.6]); }
  for (const s of [-1, 1]) k.cave(s * (SIDE + 28), edge + 4, s * (SIDE + 58), front + 6, 84, 21, OCHRE);
  for (let x = -220; x < 230; x += 34) if (Math.abs(x) > 30) k.rock(x, front + 46, r.between(8, 13), -3, OCHRE);
  k.haze('beam', [[dx + 20, 66, edge + 34, 50, 170]], 0.12, '#ffd8a0');
  k.haze('mist', [[-120, 8, 0, 220, 26], [120, 8, 20, 220, 26]], 0.18, '#e8a080');
  k.lamp(dx, 26, edge + 24, '#ffcf8a'); k.lamp(-100, 26, edge + 34, '#ff9a5a'); k.lamp(100, 26, edge + 34, '#ff9a5a');
  k.chest(worldX(chest.x), worldZ(chest.y));
  k.slabs(place('ipogeo').finds);
  return k.finish({ pitch: 0.4, aim: 27 });
}
