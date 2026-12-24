import * as THREE from 'three';
import { BACK, billboard, Kit, mat, pixelTexture, SIDE, worldX, worldZ, type Scenery } from './kit';
import * as paint from './scenery-paint';
import { GEODES, PLACES, RUINS, STELAE, type Place } from './tuning';

/** I luoghi del capitolo VII: il sentiero sul burrone, le caverne di cristallo e il cuore della montagna. */
const front = -BACK, edge = BACK - 4;
const place = (id: Place['id']) => PLACES.find((p) => p.id === id)!;
const PEAK = ['#7a5a62', '#6a4c58', '#8a6a6c', '#5a404e'], DEEP = ['#4a4470', '#3e3a62', '#585080', '#332f54'], HEART = ['#6a5470', '#5a4662', '#7a627c', '#4a3a56'];
const GOLD = ['#e89a2c', '#ffd15a', '#fff0b0'], VIOLA = ['#7a4ad0', '#b08af8', '#e4d4ff'], BLUE = ['#3a8ad8', '#7ad0ff', '#d0f4ff'];
const glow = (color: string, power: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) });

/** La luna sul fondo: la tinge l'aria del luogo. */
function skyMoon(k: Kit, x: number, y: number, z: number, size: number): void {
  const m = k.props.luna = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: pixelTexture(paint.moon()), alphaTest: 0.5, fog: false }));
  m.position.set(x, y, z);
  k.group.add(m);
}

function starry(k: Kit, z: number): void {
  const at = new Float32Array(260 * 3);
  for (let i = 0; i < 260; i++) at.set([k.r.between(-360, 360), k.r.between(50, 260), z], i * 3);
  k.group.add(k.props.stelle = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(at, 3)), new THREE.PointsMaterial({ color: '#ffd8d0', size: 1.8, fog: false, transparent: true, opacity: 0 })));
}

/** Una spirale scolpita, spenta o accesa. */
function carving(lit: string | null, size = 1): THREE.Mesh {
  const map = pixelTexture(paint.spiral());
  return new THREE.Mesh(new THREE.PlaneGeometry(13 * size, 17 * size), lit ? new THREE.MeshBasicMaterial({ map, color: new THREE.Color(lit).multiplyScalar(1.9), alphaTest: 0.5 }) : new THREE.MeshLambertMaterial({ map, color: '#3a2c44', alphaTest: 0.5 }));
}

/** La porta di un tempio nuragico: stipiti a gradoni e un'architrave in un blocco solo. */
function trilith(k: Kit, x: number, z: number, w: number, h: number, tone: string): void {
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.block(x + s * (w / 2 + 6 - i * 0.7), h * (i + 0.5) / 5, z, 14, h / 5 - 0.3, 13, 0, 0, i % 2 ? tone : undefined);
  k.block(x, h + 5, z + 1, w + 32, 10, 16, 0, 0, tone);
  k.block(x, h + 13, z, w + 8, 6, 12); k.block(x, h + 18, z, w - 10, 5, 10);
}

/** Un nuraghe crollato: l'anello di base intero, poi filari sempre più interrotti. */
function ruin(k: Kit, x: number, z: number, radius: number, rows: number, seed: number): void {
  for (let row = 0; row < rows; row++) {
    const R = radius - row * 0.7, n = Math.round(R * 6.28 / 8);
    for (let i = 0; i < n; i++) {
      const a = (i + row * 0.5) / n * Math.PI * 2, keep = rows * (0.55 + 0.45 * Math.sin(a + seed));
      if (row < Math.max(1, keep)) k.block(x + Math.cos(a) * R, 2.8 + row * 5.4, z + Math.sin(a) * R, 7.8, 5.2, 6.4, Math.PI / 2 - a, k.r.between(-0.03, 0.03), k.r.pick(['#a08a88', '#8e7a7c', '#b09a94', '#7c6a70']));
    }
  }
  for (let i = 0; i < 5; i++) { const a = seed + i * 1.1; k.rock(x + Math.cos(a) * (radius + 7), z + Math.sin(a) * (radius + 5), k.r.between(3, 5.5), 0, PEAK); }
}

export function buildSentiero(): Scenery {
  const k = new Kit(163), { r } = k, { chest, exit } = place('sentiero'), ex = worldX(exit.x);
  k.nearFrom = 26;
  k.ground(paint.rockGround(163, ['#6e5458', '#7a5e60', '#54404a', '#846868'], ['#a48474', '#b09080', '#967868'], ['#c8a890', '#5a4a4c', '#8a7a58'], (x, y) => Math.min(Math.abs(x - 144 - Math.sin(y / 26) * 9) - 15, Math.hypot((x - 144) / 1.5, y - 96) - 42)), '#6e5458');

  // ---- il burrone, e il ponte di corde che lo attraversa ----
  const far = edge - 128;
  const gulf = k.box(new THREE.MeshBasicMaterial({ color: '#160a16' }), 900, 0.4, 132, 0, 0.2, edge - 62); gulf.castShadow = gulf.receiveShadow = false;
  for (let x = -250; x < 260; x += 13) if (Math.abs(x - ex) > 20) { k.rock(x, edge + r.between(-3, 3), r.between(6, 10), -3, PEAK); k.rock(x, far + r.between(-3, 3), r.between(7, 12), -3, PEAK); }
  const planks = 33, sag = (t: number) => 2.4 - Math.sin(t * Math.PI) * 5 + t * 8, rope = new THREE.MeshLambertMaterial({ color: '#c0a070' });
  for (let i = 0; i <= planks; i++) {
    const t = i / planks, z = edge + 6 - t * 134;
    if (i !== 14 && i !== 23) { const p = k.box(mat.wood(), r.between(23, 26), 1.4, 3, ex + r.between(-0.6, 0.6), sag(t) + 4, z); p.rotation.y = r.between(-0.04, 0.04); }
    if (i % 3 === 0) for (const s of [-1, 1]) k.box(rope, 0.7, 11, 0.7, ex + s * 13, sag(t) + 4, z);
  }
  for (const s of [-1, 1]) {
    for (const lift of [5, 15]) { const line = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => new THREE.Vector3(ex + s * 13, sag(i / 8) + lift, edge + 6 - i / 8 * 134))); k.add(new THREE.Mesh(new THREE.TubeGeometry(line, 30, 0.6, 4), rope), 0, 0, 0); }
    for (const [z, h] of [[edge + 8, 27], [far - 4, 36]]) { k.box(mat.wood(), 3.6, h, 3.6, ex + s * 14.5, 0, z); k.rock(ex + s * 19, z, 5, 0, PEAK); }
  }

  // ---- la montagna del primo canto: una crepa d'oro sale fino alla cima ----
  k.cave(-260, far - 20, 260, far - 20, 66, 26, PEAK, (x, y) => Math.abs(x - ex) < 22 && y < 46);
  k.box(mat.dark(), 60, 62, 3, ex, 0, far - 24);
  trilith(k, ex, far - 6, 30, 34, '#b09a90');
  const cone = new THREE.ConeGeometry(150, 205, 15, 12), at = cone.attributes.position, side = (y: number) => 150 * (102.5 - y) / 205;
  for (let i = 0; i < at.count; i++) { const y = at.getY(i), a = Math.atan2(at.getZ(i), at.getX(i)), bump = 1 + Math.sin(a * 5 + y / 19) * 0.12 + Math.sin(a * 11 + y / 9) * 0.06; if (y < 100) { at.setX(i, at.getX(i) * bump); at.setZ(i, at.getZ(i) * bump); } }
  const peak = k.add(new THREE.Mesh(cone.toNonIndexed(), new THREE.MeshLambertMaterial({ map: mat.stone().map, color: '#a87884', flatShading: true, fog: false })), ex + 6, 112, far - 190);
  peak.geometry.computeVertexNormals(); peak.castShadow = false;
  const range = billboard(pixelTexture(paint.mountains(31, 460, 70, ['#6a3a4c', '#743f50', '#5e3448', '#80485a'])), 460, 70, 1.7);
  range.position.set(-30, 14, far - 96); range.material.fog = false; range.castShadow = false; k.group.add(range);
  let cx = 4, cy = -44; // la crepa
  for (let i = 0; i < 15; i++) { const nx = cx * 0.8 + r.between(-8, 8), ny = cy + r.between(8, 10.5), len = Math.hypot(nx - cx, ny - cy), b = k.box(glow('#ffb43a', 1.9), 3.4 - i * 0.15, len + 1, 1, (cx + nx) / 2, (cy + ny) / 2 - len / 2, side((cy + ny) / 2) * 1.16 + 1, peak); b.rotation.z = -Math.atan2(nx - cx, ny - cy); b.castShadow = false; (b.material as THREE.Material & { fog: boolean }).fog = false; cx = nx; cy = ny; }
  skyMoon(k, -128, 178, far - 262, 88); starry(k, far - 266);

  // ---- nuraghi crollati e pini piegati dal vento ----
  RUINS.forEach((p, i) => ruin(k, worldX(p.x), worldZ(p.y), 12.5, [5, 6, 2, 2][i], i * 1.7 + 1));
  ruin(k, -SIDE - 48, -48, 30, 9, 0.4); ruin(k, SIDE + 50, -58, 34, 11, 2.6); ruin(k, SIDE + 46, 36, 20, 4, 1.2);
  for (const [x, z, s] of [[-SIDE - 34, 20, 15], [-SIDE - 60, 44, 19], [SIDE + 24, 4, 11], [-122, edge + 10, 9], [118, edge + 12, 10]]) k.rock(x, z, s, 0, PEAK);
  for (const [x, z] of [[-SIDE - 18, -10], [SIDE + 20, 66], [-118, 36], [114, -8]]) k.bush(x, 0, z, 0.8, 0.8);
  for (let x = -230; x < 240; x += r.between(36, 54)) k.rock(x, front + 46, r.between(8, 13), -3, PEAK);
  k.scatter(paint.tuft(12), 60, (x, z) => Math.abs(x - ex) > 26 && z > edge + 12);
  k.fires.push([ex - 14.5, 28, edge + 8, 0.6], [ex + 14.5, 28, edge + 8, 0.6]);
  k.haze('mist', [[-130, 4, edge - 60, 320, 46], [130, 6, edge - 80, 320, 50], [0, 40, far - 40, 460, 60]], 0.34, '#c86a6a');
  k.lamp(ex, 26, edge + 20, '#ffb45a'); k.lamp(ex, 40, far + 16, '#ffb23a'); k.lamp(-104, 34, -20, '#ff7a5a');
  k.chest(worldX(chest.x), worldZ(chest.y));
  k.slabs(place('sentiero').finds);
  return k.finish({ pitch: 0.36, aim: 32 });
}

export function buildCaverne(): Scenery {
  const k = new Kit(167), { r } = k, { chest, exit, echo } = place('caverne'), ex = worldX(exit.x);
  k.nearFrom = 30;
  k.ground(paint.rockGround(167, ['#3a3560', '#443e6c', '#282446', '#4e4878'], ['#6a6494', '#746ea0', '#5e5886'], ['#b08af8', '#ffd15a', '#8fe4ff'], (x, y) => Math.min(Math.hypot((x - 144) / 1.25, y - 96) - 62 - Math.sin(x / 15) * 6, Math.abs(x - 144) - 17)), '#221e3e');
  k.box(mat.dark(), 900, 400, 2, 0, -2, edge - 150);
  k.cave(-250, edge - 66, 250, edge - 66, 190, 27, DEEP);
  for (const s of [-1, 1]) { k.cave(s * 74, edge - 12, s * 210, edge - 22, 60, 23, DEEP); k.cave(s * (SIDE + 44), edge + 8, s * (SIDE + 72), front + 6, 86, 22, DEEP); }

  // ---- il tempio sotterraneo: gradini, colonne e la porta ----
  for (let i = 0; i < 4; i++) k.block(ex, 1 + i * 2.2, edge - 4 - i * 7, 62 - i * 5, 2.2, 7.4, 0, 0, i % 2 ? '#c8bcd4' : '#b4a8c4');
  trilith(k, ex, edge - 34, 30, 48, '#c0b4d0');
  k.box(mat.dark(), 32, 48, 2, ex, 6, edge - 40);
  const ring = k.add(carving('#ffd070', 1.1), ex, 60, edge - 24); ring.castShadow = false;
  for (const s of [-1, 1]) for (const [dx, h] of [[46, 74], [74, 58]]) {
    k.lathe(new THREE.MeshLambertMaterial({ map: mat.stone().map, color: '#c4b8d4' }), [[8, 0], [8, 4], [5.6, 6], [5, h - 8], [7.4, h - 4], [8, h], [0, h]], ex + s * dx, 0, edge - 14, 12);
    k.crystals(ex + s * dx, h, edge - 14, 9, GOLD, 4);
  }

  // ---- cristalli grandi come alberi ----
  GEODES.forEach((g, i) => { const x = worldX(g.x), z = worldZ(g.y); k.rock(x, z, 8, 0, DEEP); k.crystals(x, 3, z, i > 1 ? 9 : 19, [VIOLA, GOLD, BLUE, VIOLA][i], i > 1 ? 5 : 8); });
  for (const [x, y, z, s, t] of [[-SIDE - 26, 0, -52, 32, 0], [SIDE + 26, 0, -48, 30, 2], [-SIDE - 34, 0, 6, 25, 2], [-118, 40, edge - 16, 24, 1], [126, 44, edge - 18, 26, 0], [-60, 0, edge - 40, 30, 0], [58, 0, edge - 44, 26, 2], [-172, 70, edge - 50, 34, 2], [170, 80, edge - 52, 34, 1], [SIDE + 40, 0, 64, 20, 1], [-SIDE - 34, 0, 62, 18, 0]]) k.crystals(x, y, z, s, [VIOLA, GOLD, BLUE][t], 7);
  for (const [x, z, s, t] of [[-96, edge - 46, 24, 0], [-30, edge - 54, 30, 2], [40, edge - 50, 26, 1], [104, edge - 46, 30, 0]]) { const n = k.r.between(0, 1); const c = new THREE.Mesh(new THREE.ConeGeometry(s * 0.2, s * 1.7, 5), new THREE.MeshLambertMaterial({ color: [VIOLA, GOLD, BLUE][t][1], emissive: [VIOLA, GOLD, BLUE][t][0], emissiveIntensity: 0.7, flatShading: true })); c.rotation.set(Math.PI, n, 0); k.add(c, x, 128 - s * 0.5, z); }

  // ---- il lago sotto la montagna ----
  const lake = k.add(new THREE.Mesh(new THREE.PlaneGeometry(116, 92).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: pixelTexture(paint.starWater(116, 92, 8)), alphaTest: 0.5, color: '#c8c8ff' })), SIDE + 34, 0.4, 14);
  lake.castShadow = false;
  for (let i = 0; i < 13; i++) { const a = 1.7 + i * 0.26; k.rock(SIDE + 34 + Math.cos(a) * 60, 14 + Math.sin(a) * 47, r.between(3, 6), -1, DEEP); }
  // ---- dove le Janas parlavano al bambino ----
  const sx = worldX(echo!.x), sz = worldZ(echo!.y) - 16;
  k.block(sx, 13, sz, 20, 26, 7, 0.12, 0, '#b8acd0'); k.block(sx, 27, sz, 15, 5, 6, 0.12, 0, '#c8bcdc');
  const sign = k.add(carving('#cfc0ff'), sx, 15, sz + 4.4); sign.rotation.y = 0.12; sign.castShadow = false;
  for (let i = 0; i < 5; i++) k.rock(sx - 12 + i * 6, sz + 7, 2.2, 0, ['#d8ccec', '#a89cc4']);

  for (let x = -230; x < 240; x += 34) if (Math.abs(x) > 30) k.rock(x, front + 46, r.between(8, 13), -3, DEEP);
  k.haze('mist', [[-110, 12, edge - 26, 240, 50], [120, 12, edge - 26, 240, 50], [0, 110, edge - 54, 420, 120]], 0.26, '#8a78d8');
  k.haze('beam', [[-70, 90, -66, 34, 220], [66, 96, -60, 30, 230]], 0.12, '#d8c8ff');
  k.lamp(-78, 26, -34, '#b48aff'); k.lamp(80, 26, -30, '#ffc85a'); k.lamp(ex, 34, edge - 6, '#ffd8a0');
  k.chest(worldX(chest.x), worldZ(chest.y));
  k.slabs(place('caverne').finds); k.trial(place('caverne').trial!);
  return k.finish({ pitch: 0.38, aim: 30 });
}

export function buildCuore(): Scenery {
  const k = new Kit(173), { r } = k, { chest, exit } = place('cuore'), ex = worldX(exit.x), dz = edge + 3;
  k.nearFrom = 32;
  // il pavimento: una sola spirale, grande come la sala
  k.ground(paint.rockGround(173, ['#5a4860', '#66526c', '#443650', '#725e78'], ['#c89a5a', '#d8ac68', '#b88848'], ['#9a86a0', '#3a2e44', '#ffd890'], (x, y) => {
    const a = x - 144, b = (y - 96) * 1.25, d = Math.hypot(a, b), turn = (Math.atan2(b, a) / 6.283 + 1) % 1;
    return d > 104 ? 99 : Math.abs(((d / 21 - turn) % 1 + 1) % 1 - 0.5) * 21 - 2.6;
  }), '#352a40');
  // ---- la volta è aperta sul cielo, e sul cielo c'è la luna rossa ----
  k.cave(-250, edge - 74, 250, edge - 74, 58, 25, HEART);
  for (const s of [-1, 1]) {
    k.cave(s * 88, edge - 54, s * 230, edge - 30, 150, 26, HEART);
    k.cave(s * (SIDE + 40), edge + 4, s * (SIDE + 70), front + 6, 92, 22, HEART);
    k.box(mat.dark(), 260, 400, 2, s * 250, -2, edge - 90);
  }
  skyMoon(k, 0, 118, edge - 210, 92); starry(k, edge - 216);

  // ---- le stele: sei canti accesi, il settimo aspetta ----
  const lit: { m: THREE.MeshBasicMaterial; tone: THREE.Color }[] = []; // pulsano insieme, come un cuore
  STELAE.forEach((s, i) => {
    const x = worldX(s.x), z = worldZ(s.y), h = i > 3 ? 15 : 40;
    k.block(x, 2, z, 21, 4, 14, 0, 0, '#8a7690');
    k.block(x, 4 + h / 2, z, 16, h, 8, 0, 0, '#9c88a2'); k.block(x, 5 + h, z, 12, 5, 7, 0, 0, '#ac98b0');
    const mark = k.add(carving(['#ffd070', '#ff9a5a', '#8fe4ff', '#8af0c0', '#d8b0ff', '#ffb0b0'][i], i > 3 ? 0.7 : 1.05), x, i > 3 ? 12 : 26, z + 4.8); mark.castShadow = false;
    const m = mark.material as THREE.MeshBasicMaterial; lit.push({ m, tone: m.color.clone() });
  });
  const mark = (lit: boolean) => { const g = k.add(new THREE.Group(), 0, 0, 0), m = carving(lit ? '#ffe08a' : null, 2.2); m.position.set(ex, 74, edge - 5); m.castShadow = false; g.add(m); return g; };
  k.block(ex, 74, edge - 12, 38, 46, 12, 0, 0, '#a08ca6'); // la stele del settimo canto, sopra la porta
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) k.block(ex + s * (27 - i * 0.8), 4.4 + i * 8.6, edge - 10, 16, 8.4, 14, 0, 0, i % 2 ? '#a490aa' : '#927e98');
  k.block(ex, 53, edge - 9, 74, 9, 17, 0, 0, '#b4a0ba');
  k.box(new THREE.MeshLambertMaterial({ map: mat.stone().map, color: '#6a5672' }), 40, 50, 3, ex, 0, edge - 9);
  mark(false); k.props.settimo = mark(true); k.props.settimo.visible = false;

  // ---- la porta d'oro ----
  const door = k.props.porta = k.add(new THREE.Group(), ex, 0, dz - 8);
  const light = new THREE.Mesh(new THREE.PlaneGeometry(37, 48), glow('#f0b45a', 0.95)); light.position.set(0, 24, 0); door.add(light);
  const heart = new THREE.Mesh(new THREE.PlaneGeometry(17, 42), glow('#ffe6b0', 1.08)); heart.position.set(0, 22, 0.3); door.add(heart);
  for (let i = 0; i < 9; i++) { const ray = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 60).translate(0, 30, 0), new THREE.MeshBasicMaterial({ color: '#ffd878', transparent: true, opacity: 0.08, depthWrite: false, blending: THREE.AdditiveBlending })); ray.position.set(0, 20, 1 + i * 0.05); ray.rotation.z = (i - 4) * 0.36; door.add(ray); }
  door.visible = false;

  // ---- quando la montagna cede ----
  const fall = k.props.crolli = k.add(new THREE.Group(), 0, 0, 0);
  for (const [x, z, s] of [[-128, 10, 14], [-118, 24, 8], [130, 6, 13], [120, 20, 7], [-62, edge + 8, 9], [104, edge + 14, 10], [-134, 58, 10], [136, 62, 11]]) k.rock(x, z, s, 0, HEART, fall);
  for (const [x, z, a] of [[-122, -14, 0.7], [126, -22, -0.8]]) k.box(new THREE.MeshLambertMaterial({ map: mat.stone().map, color: '#9c88a2' }), 11, 54, 9, x, 0, z, fall).rotation.z = a;
  fall.visible = false;

  // ---- e quando torna a respirare ----
  const bloom = k.props.fiori = k.add(new THREE.Group(), 0, 0, 0), kinds = [['#ffe28a', '#e88a2c'], ['#ffffff', '#f4c64a'], ['#e8a0d8', '#ffe28a']].map(([a, b], i) => pixelTexture(paint.flowers(30 + i, a, b)));
  for (let i = 0; i < 90; i++) {
    const a = i * 2.4, d = 28 + Math.sqrt(i / 90) * 104, x = Math.cos(a) * d, z = 6 + Math.sin(a) * d * 0.72;
    if (Math.abs(x) < 17 && z < 0 || z < edge + 12) continue;
    const { width, height } = kinds[i % 3].image as HTMLCanvasElement, f = billboard(kinds[i % 3], width, height, 0.42); f.position.set(x, 0, z); f.castShadow = false; bloom.add(f);
  }
  for (const s of [-1, 1]) { const spring = new THREE.Mesh(new THREE.PlaneGeometry(46, 26).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: pixelTexture(paint.starWater(46, 26, 4)), alphaTest: 0.5, color: '#bfe8ff' })); spring.position.set(s * 104, 0.5, -8); bloom.add(spring); }
  bloom.visible = false;

  for (const [x, z, t] of [[-SIDE - 20, -40, 0], [SIDE + 20, -44, 1], [-SIDE - 16, 40, 1], [SIDE + 18, 36, 0], [-104, edge - 28, 1], [108, edge - 26, 0]]) k.crystals(x, 0, z, 17, t ? VIOLA : GOLD, 6);
  for (let x = -230; x < 240; x += 34) if (Math.abs(x) > 30) k.rock(x, front + 46, r.between(8, 13), -3, HEART);
  k.haze('mist', [[-120, 10, edge - 30, 260, 44], [120, 10, edge - 30, 260, 44]], 0.26, '#a06aa0');
  k.haze('beam', [[-46, 90, -50, 40, 240], [54, 96, -44, 36, 240]], 0.1, '#ffb0a0');
  k.lamp(ex, 30, edge + 26, '#ffcf8a'); k.lamp(-96, 26, -10, '#d89aff'); k.lamp(96, 26, -6, '#ffb070');
  k.chest(worldX(chest.x), worldZ(chest.y));
  k.slabs(place('cuore').finds);
  return k.finish({ pitch: 0.38, aim: 34 }, (time) => { const beat = 0.85 + Math.sin(time * 2.2) ** 4 * 0.55; for (const { m, tone } of lit) m.color.copy(tone).multiplyScalar(beat); });
}
