import * as THREE from 'three';
import { BACK, billboard, Kit, mat, pixelTexture, SIDE, tex, worldX, worldZ, type Scenery } from './kit';
import * as paint from './scenery-paint';
import { CRATES, DRY_BOATS, HULLS, LOOM, NETS, PLACES, SPOOLS, type Place } from './tuning';

/** I luoghi del capitolo V: il porto senza vento, la spiaggia delle vele e la grotta del telaio. */
const front = -BACK, edge = BACK - 4;
const place = (id: Place['id']) => PLACES.find((p) => p.id === id)!;
type V = [number, number, number];

/** Il mare, una lastra di vetro fino all'orizzonte. */
function sea(k: Kit, from: number, seed: number, tones: string[], glint: string[]): void {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1000, 420).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: pixelTexture(paint.stillSea(500, 210, seed, tones, glint)) }));
  m.position.set(0, 0.35, from - 210);
  m.receiveShadow = true;
  k.group.add(m);
}

const cloth = (() => { const made = new Map<string, THREE.MeshLambertMaterial>(); return (band: string) => { let m = made.get(band); if (!m) made.set(band, m = new THREE.MeshLambertMaterial({ map: pixelTexture(paint.sailCloth(band.length + parseInt(band.slice(1, 3), 16), band)), side: THREE.DoubleSide })); return m; }; })();
/** Vela latina, appesa a un'antenna obliqua: floscia oppure gonfia di vento. */
function sail(band: string, full: boolean): THREE.Mesh {
  const nu = 26, nv = 18, at: number[] = [], uv: number[] = [], index: number[] = [], A: V = [-17, 15, 0], B: V = [15, 56, 0], C: V = [19, 13, 0];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, x = A[0] + (B[0] - A[0]) * u, y = A[1] + (B[1] - A[1]) * u;
    if (full) at.push(x + (C[0] - x) * v, y + (C[1] - y) * v, Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 9 + v * 2);
    else at.push(x + Math.sin(u * 19 + 1) * 1.1 * v, y - v * (y - 11) * (0.5 + Math.sin(u * 5) * 0.14), Math.sin(u * 24) * 1.7 * v + 1); // cade in pieghe sotto l'antenna
    uv.push(u, 1 - v);
    if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + nu + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
  g.computeVertexNormals();
  return new THREE.Mesh(g, cloth(band));
}

interface Boat { paint: string; band?: string; size?: number; yaw?: number; roll?: number; parent?: THREE.Object3D; mast?: boolean }
/** Un gozzo di legno dipinto, con l'albero e la vela latina. Restituisce le due vele, floscia e gonfia. */
function boat(k: Kit, x: number, y: number, z: number, o: Boat): { limp: THREE.Object3D; full: THREE.Object3D; hull: THREE.Group } {
  const all = k.add(new THREE.Group(), x, y, z, o.parent), nu = 30, nv = 8, at: number[] = [], color: number[] = [], index: number[] = [], c = new THREE.Color();
  for (let side = 0; side < 2; side++) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu * 2 - 1, v = j / nv, wide = Math.max(0, 1 - Math.abs(u) ** 2.4) * 8, rim = 9.5 + Math.abs(u) ** 3 * 6;
    at.push(u * (18 + v * 5), v * rim, (side ? -1 : 1) * wide * Math.sin(v * Math.PI / 2) ** 0.7);
    c.set(v > 0.94 ? '#8a5a34' : v > 0.72 ? '#f0e8d6' : v > 0.6 ? tone(o.paint, 0.7) : (j + i * 7) % 5 ? o.paint : tone(o.paint, 1.18));
    color.push(c.r, c.g, c.b);
    if (i < nu && j < nv) { const a = (side * (nv + 1) + j) * (nu + 1) + i, b = a + nu + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); g.setIndex(index);
  g.computeVertexNormals();
  all.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  k.box(mat.wood(), 30, 0.8, 8, 0, 4.6, 0, all);
  for (const s of [-1, 0.4]) k.box(mat.wood(), 3, 1, 14 - Math.abs(s) * 2, s * 11, 8, 0, all);
  const limp = new THREE.Group(), full = new THREE.Group();
  if (o.mast !== false) {
    k.box(mat.wood(), 1.8, 48, 1.8, -2, 4, 0, all).rotation.z = -0.04;
    const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1, 58, 8), mat.wood());
    yard.position.set(0, 36.5, 0.6); yard.rotation.z = -Math.atan2(34, 43);
    all.add(yard, limp, full);
    limp.add(sail(o.band ?? '#c2583e', false)); full.add(sail(o.band ?? '#c2583e', true));
    full.visible = false;
  }
  all.traverse((m) => { m.castShadow = m.receiveShadow = true; });
  all.rotation.set(o.roll ?? 0, o.yaw ?? 0, 0);
  all.scale.setScalar(o.size ?? 1);
  return { limp, full, hull: all };
}
const tone = (color: string, k: number) => `#${new THREE.Color(color).multiplyScalar(k).getHexString()}`;

/** Fili bianchi tesi nell'aria: li muove solo chi sta dall'altra parte. */
function threads(k: Kit, list: [V, V, number?][], color = '#fff6d8', parent?: THREE.Object3D): THREE.LineSegments {
  const at: number[] = [];
  for (const [a, b, sag = 0] of list) for (let i = 0; i < 12; i++) for (const n of [i, i + 1]) { const t = n / 12; at.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t); }
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)), new THREE.LineBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.5), transparent: true, opacity: 0.8 }));
  lines.frustumCulled = false;
  (parent ?? k.group).add(lines);
  return lines;
}

/** Gli stessi fili, ma grossi come cordicelle: quelli che si devono vedere da lontano. */
function strings(k: Kit, list: [V, V, number][], radius: number, parent?: THREE.Object3D): THREE.MeshBasicMaterial {
  const look = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff').multiplyScalar(1.7), fog: false, transparent: true });
  for (const [a, b, sag] of list) {
    const curve = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t); }));
    (parent ?? k.group).add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, radius, 5), look));
  }
  return look;
}

/** Colline basse e azzurre: la costa dell'isola grande. */
function coast(k: Kit, far: [number, number][], tones: string[][]): void {
  for (const [i, [back, y]] of far.entries()) {
    const m = billboard(pixelTexture(paint.mountains(31 + i, 460, 44, tones[i])), 460, 44, 1.6);
    m.material.fog = false; m.castShadow = false;
    m.position.set(i ? 120 : -90, y, edge - back);
    k.group.add(m);
  }
}

export function buildPorto(): Scenery {
  const k = new Kit(113), { r } = k, { chest, exit } = place('porto'), ex = worldX(exit.x);
  k.nearFrom = 26;
  k.ground(paint.cobbles(113, 20, [['#c2b698', '#d8ccae', '#8e846a'], ['#b8ab8e', '#cfc2a2', '#857a62'], ['#ccbfa2', '#e0d4b8', '#968a70']], [['#d8c8a4', '#eadcba', '#a09070'], ['#cfbf9a', '#e2d2b0', '#978768']], ['#786c54', '#6a604a', '#867a60'], (x, y) => Math.min(Math.abs(x - 144) - 14, Math.abs(y - 96) - 9)), '#b4a688');
  sea(k, edge - 5, 5, ['#d8ddcc', '#c8d4c8', '#b0c8c0', '#98bcb8', '#84aeb0', '#76a2a8'], ['#f6f4e2', '#e4eadc', '#a8c8c4', '#ffffff']);
  coast(k, [[330, 6], [362, 14]], [['#b4bcae', '#bec6b6', '#a8b2a6', '#c8cebc'], ['#c6ccbc', '#ced4c4', '#bec6b6', '#d6dac8']]);

  // ---- la banchina, le bitte e il molo di legno ----
  k.wall(-SIDE - 80, edge - 2, SIDE + 80, edge - 2, 5, 8, -2);
  for (const x of [-96, -34, 34, 84]) { k.lathe(mat.iron(), [[0, 0], [2.6, 0], [2, 5], [3.4, 6], [3.4, 8], [0, 8.6]], x, 2, edge + 3, 10); }
  for (let z = edge - 8; z > edge - 78; z -= 5.4) k.box(mat.wood(), 22, 1.2, 4.8, 2 + r.between(-0.5, 0.5), 3.4, z).rotation.y = r.between(-0.03, 0.03);
  for (const s of [-1, 1]) for (let z = edge - 14; z > edge - 80; z -= 20) k.box(mat.wood(), 2.6, 12, 2.6, 2 + s * 11.6, -3, z);

  // ---- le barche ferme: la vela floscia finché non torna il vento ----
  const still = k.props.ferme = k.add(new THREE.Group(), 0, 0, 0), blown = k.props.gonfie = k.add(new THREE.Group(), 0, 0, 0);
  blown.visible = false;
  const fleet: [number, number, string, string, number, number][] = [[-64, -34, '#2f6f94', '#c2583e', 1.05, 0.1], [58, -30, '#b8483a', '#3f7a94', 1.05, -0.14], [-120, -72, '#3f8a72', '#d9a23e', 1, 0.2], [-28, -98, '#d0a03a', '#c2583e', 0.95, -0.1], [92, -92, '#2f6f94', '#d9a23e', 1, 0.12], [168, -52, '#8a4a7a', '#c2583e', 1, -0.2], [30, -148, '#b8483a', '#3f7a94', 0.9, 0.1]];
  for (const [x, back, hull, band, size, yaw] of fleet) for (const full of [false, true]) { const b = boat(k, x, -1.4, edge + back, { paint: hull, band, size, yaw, parent: full ? blown : still }); b.limp.visible = !full; b.full.visible = full; }
  strings(k, fleet.map(([x, back, , , size]) => [[x + 14 * size, 55 * size, edge + back], [ex + 58, 56, edge - 16], x > 100 ? 4 : 14]), 0.5, still);

  // ---- le case dei pescatori, a sinistra, e la torre spagnola ----
  k.house({ x0: -222, x1: -152, z: edge + 26, depth: 44, height: 40, rise: 15, seed: 51, openings: [{ kind: 'door', x: 44, y: 0, w: 12, h: 22 }, { kind: 'window', x: 14, y: 15, w: 10, h: 12 }] });
  k.house({ x0: -268, x1: -204, z: front - 58, depth: 46, height: 34, rise: 14, seed: 52, openings: [{ kind: 'door', x: 40, y: 0, w: 12, h: 21 }, { kind: 'window', x: 15, y: 13, w: 10, h: 11 }] });
  k.lathe(mat.pale(), [[0, 0], [27, 0], [23, 44], [24.6, 45], [24.6, 48], [22, 48], [22, 53], [0, 53]], ex + 58, -2, edge - 14, 22);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; k.block(ex + 58 + Math.cos(a) * 22, 55, edge - 14 + Math.sin(a) * 22, 7, 6, 4, Math.PI / 2 - a); }
  k.box(mat.dark(), 7, 11, 3, ex + 50, 22, edge + 9.4);
  for (let i = 0; i < 6; i++) k.block(ex + 4 - i * 0.6, 1.2, edge + 12 - i * 5, 28, 2, 4.8, 0, 0, '#d8ccb0'); // lo scalo verso la spiaggia
  for (const [x, z, s] of [[ex + 24, edge - 4, 9], [ex + 40, edge + 14, 7], [ex + 86, edge + 18, 11], [SIDE + 30, 10, 8], [SIDE + 40, 34, 10]] as V[]) k.rock(x, z, s);

  // ---- reti ad asciugare, barche in secca, casse ----
  const net = new THREE.LineBasicMaterial({ color: '#5a7a6a' });
  for (const n of NETS) {
    const x = worldX(n.x), z = worldZ(n.y), at: number[] = [], p = (u: number, v: number): V => [x - 15 + u * 30, 21 - v * 18 - Math.sin(u * Math.PI) * 3.4 * (1 - v * 0.4), z + Math.sin(u * 9 + v * 3) * 1.4 + v * 4];
    for (const s of [-1, 1]) k.box(mat.wood(), 1.8, 24, 1.8, x + s * 15.6, 0, z);
    for (let i = 0; i < 20; i++) for (let j = 0; j < 10; j++) at.push(...p(i / 20, j / 10), ...p((i + 1) / 20, (j + 1) / 10), ...p((i + 1) / 20, j / 10), ...p(i / 20, (j + 1) / 10));
    k.group.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)), net));
    for (let i = 0; i < 7; i++) { const [a, b, c] = p(i / 6, 0); k.add(new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), new THREE.MeshLambertMaterial({ color: i % 2 ? '#d8703a' : '#e8c878' })), a, b, c); }
  }
  DRY_BOATS.forEach((b, i) => { boat(k, worldX(b.x), 0, worldZ(b.y), { paint: i ? '#3f8a72' : '#b8483a', yaw: i ? -0.5 : 0.5, roll: i ? -0.3 : 0.3, size: 0.92, mast: false }); });
  CRATES.forEach((c, i) => { const x = worldX(c.x), z = worldZ(c.y); k.box(mat.wood(), 13, 9, 10, x, 0, z).rotation.y = 0.2 - i * 0.5; k.box(mat.wood(), 9, 7, 8, x + 1, 9, z).rotation.y = i * 0.6 - 0.1; k.basket(x + (i ? 13 : -13), z + 3, 1); });
  k.barrel(-106, -40, 1.1); k.barrel(-116, -34, 1); k.jar(-128, -8, 1.1); k.jar(126, 6, 1); k.pot(-150, edge + 32, 1); k.pot(-206, front - 50, 1.1);
  k.plant(tex.cactus()[0], 60, 70, -SIDE - 28, 0, 22, 0.9); k.plant(tex.cactus()[1], 60, 70, SIDE + 60, 0, 6, 1);
  for (let x = -230; x < 240; x += r.between(34, 52)) k.bush(x, 0, front + r.between(40, 54), r.between(0.8, 1), 0.5);

  // ---- l'aquilone di Mariedda: vola solo quando torna il vento ----
  const kite = k.props.aquilone = k.add(new THREE.Group(), 20, 74, -40);
  const kiteShape = new THREE.Shape([[0, 11], [8, 1], [0, -13], [-8, 1]].map(([a, b]) => new THREE.Vector2(a, b)));
  kite.add(new THREE.Mesh(new THREE.ShapeGeometry(kiteShape), new THREE.MeshBasicMaterial({ color: '#e0503e', side: THREE.DoubleSide })));
  for (const [a, b, c, d] of [[0, 11, 8, 1], [0, -13, -8, 1]]) kite.add(new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(a, b), new THREE.Vector2(c, d), new THREE.Vector2(0, 1)])).translate(0, 0, 0.3), new THREE.MeshBasicMaterial({ color: '#ffd06a', side: THREE.DoubleSide })));
  for (let i = 0; i < 6; i++) kite.add(new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2).rotateZ(i % 2 ? 0.5 : -0.5).translate(Math.sin(i * 1.1) * 2.4, -16 - i * 4.4, 0), new THREE.MeshBasicMaterial({ color: i % 2 ? '#3f7a94' : '#fff6e0', side: THREE.DoubleSide })));
  threads(k, [[[0, 0, 0], [-14, -56, 58], 6]], '#fff6d8', kite);
  kite.visible = false;

  k.haze('mist', [[-120, 26, edge - 90, 340, 44], [140, 28, edge - 110, 340, 46], [0, 20, edge - 170, 520, 44]], 0.5, '#fff8e4');
  k.lamp(-150, 26, edge + 44, '#ffcf8a'); k.lamp(0, 26, edge + 4, '#fff0c8'); k.lamp(ex + 30, 26, edge + 22, '#ffe0a8');
  k.chest(worldX(chest.x), worldZ(chest.y));
  k.slabs(place('porto').finds);
  return k.finish({ pitch: 0.4, aim: 24 }, (time) => {
    kite.position.set(20 + Math.sin(time * 1.1) * 7, 76 + Math.sin(time * 1.7) * 4, -40); kite.rotation.z = Math.sin(time * 1.4) * 0.2 - 0.2;
    if (blown.visible) blown.children.forEach((b, i) => { b.rotation.x = Math.sin(time * 1.3 + i) * 0.06; b.position.y = -1.2 + Math.sin(time * 1.6 + i * 2) * 0.7; });
  });
}

export function buildSpiaggia(): Scenery {
  const k = new Kit(127), { chest, exit } = place('spiaggia'), gx = worldX(exit.x);
  k.nearFrom = 26;
  // il mare gira attorno alla spiaggia, a sinistra e a destra della scogliera
  const wet = (x: number, y: number) => Math.min(x + 40 + Math.sin(y / 17) * 7, 328 - x + Math.sin(y / 21 + 1) * 8);
  k.ground(paint.sand(127, wet, (x, y) => Math.abs(x - 144 - Math.sin(y / 25) * 9) - 9), '#dcc69e');
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(420, 700).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: pixelTexture(paint.stillSea(210, 350, 8 + s, ['#d0c4c4', '#c0bcc0', '#a8b4ba', '#94a8b0', '#88a0a8'], ['#fff0dc', '#e0d4d0', '#ffffff'])) })); m.position.set(s * 412, 0.35, -60); m.receiveShadow = true; k.group.add(m); }

  // ---- la scogliera rosa e la bocca della grotta ----
  const GRANITE = ['#c89a86', '#b88a78', '#d4aa94', '#a87c6c', '#c2a090'];
  { const hole = k.add(new THREE.Mesh(new THREE.PlaneGeometry(64, 58), new THREE.MeshBasicMaterial({ color: '#1c1018' })), gx, 27, edge - 34); hole.castShadow = false; }
  k.cave(-150, edge - 14, 150, edge - 14, 118, 20, GRANITE, (x, y) => Math.abs(x - gx) < 27 - y * 0.24 && y < 46);
  k.cave(-176, edge - 6, -130, edge - 22, 62, 17, GRANITE); k.cave(130, edge - 22, 180, edge - 4, 62, 17, GRANITE);
  for (const s of [-1, 1]) for (const [y, size] of [[0, 12], [14, 11], [28, 11]]) k.rock(gx + s * (30 - y * 0.2), edge - 2, size, y, GRANITE);
  k.rock(gx - 11, edge - 5, 13, 46, GRANITE); k.rock(gx + 12, edge - 5, 13, 45, GRANITE);

  // ---- le barche arenate, con le vele che nessun vento muove ----
  const looks: [string, string, number, number][] = [['#2f6f94', '#c2583e', 0.3, 0.12], ['#b8483a', '#3f7a94', -0.35, -0.12], ['#3f8a72', '#d9a23e', 0.5, 0.2], ['#8a4a7a', '#c2583e', -0.5, -0.2]];
  HULLS.forEach((h, i) => { const [hull, band, yaw, roll] = looks[i], low = i > 1; boat(k, worldX(h.x), -0.8, worldZ(h.y), { paint: hull, band, yaw, roll, size: low ? 0.86 : 1.12, mast: !low }); });
  boat(k, -SIDE - 74, -1.4, -30, { paint: '#d0a03a', band: '#c2583e', yaw: 0.2 }); boat(k, SIDE + 74, -1.4, -24, { paint: '#2f6f94', band: '#d9a23e', yaw: -0.2 }); boat(k, -SIDE - 122, -1.4, 26, { paint: '#b8483a', band: '#3f7a94', yaw: -0.1 }); boat(k, SIDE + 128, -1.4, 30, { paint: '#3f8a72', band: '#c2583e', yaw: 0.14 });
  const tops: V[] = [...HULLS.slice(0, 2).map((h, i): V => [worldX(h.x) + 15, 60, worldZ(h.y) + (i ? -4 : 4)]), [-SIDE - 60, 54, -30], [SIDE + 88, 54, -24], [-SIDE - 108, 54, 26], [SIDE + 142, 54, 30]];
  const strung = strings(k, tops.flatMap((t, i): [V, V, number][] => [0, 1, 2].map((n) => [[t[0] - n * 6, t[1] - n * 7, t[2]], [gx - 14 + ((i * 3 + n) * 7) % 28, 14 + ((i + n) * 11) % 26, edge - 26], 9 + n * 5])), 0.3);

  for (const [x, z, s] of [[-60, -8, 4], [96, 0, 5], [-SIDE - 6, 34, 8], [SIDE + 8, -56, 9], [-SIDE - 4, -52, 8], [20, front + 30, 6], [-80, front + 32, 7]] as V[]) k.rock(x, z, s, 0, GRANITE);
  k.basket(-46, 10, 0.9); k.barrel(104, -20, 1); k.jar(-100, -18, 1);
  k.scatter(paint.tuft(1), 46, (x, z) => Math.abs(x) > 96 && Math.abs(x) < SIDE - 4 && z < 60);
  k.scatter(paint.flowers(9, '#f4e8ff', '#ffd06a'), 14, (x, z) => Math.abs(x) > 100 && Math.abs(x) < SIDE - 4 && z < 50);
  for (const [x, z] of [[-134, -70], [128, -64], [-122, 74], [134, 78]]) k.bush(x, 0, z, 0.62, 0.2);
  k.haze('mist', [[-190, 20, -40, 260, 40], [190, 20, -40, 260, 40]], 0.4, '#fff0ea');
  k.haze('beam', [[-90, 90, -80, 50, 210], [70, 90, -70, 44, 200]], 0.1);
  k.lamp(gx, 30, edge + 44, '#ffe6b0'); k.lamp(-120, 24, -20, '#ffd0a0'); k.lamp(120, 24, -20, '#ffd0a0');
  k.chest(worldX(chest.x), worldZ(chest.y));
  k.slabs(place('spiaggia').finds); k.trial(place('spiaggia').trial!);
  return k.finish({ pitch: 0.42, aim: 23 }, (time) => { strung.opacity = 0.7 + Math.sin(time * 1.4) * 0.22; });
}

export function buildGrotta(): Scenery {
  const k = new Kit(131), { r } = k, { chest, exit } = place('grotta'), ex = worldX(exit.x), lx = worldX(LOOM[1].x), lz = worldZ(LOOM[1].y);
  const LIME = ['#8a7a9a', '#9a8aa6', '#786a8a', '#a899b2', '#6c5e80'];
  k.nearFrom = 30;
  k.ground(paint.rockGround(131, ['#6a5c7a', '#76688a', '#483e58', '#7e7090'], ['#a898ac', '#b6a6b6', '#9a8aa0'], ['#fff2c0', '#ffd06a', '#e8dcff'], (x, y) => Math.min(Math.hypot((x - 144) / 1.5, y - 92) - 54, Math.abs(x - 144) - 20 + (y > 90 ? 99 : 0))), '#483e58');
  k.box(mat.dark(), 900, 320, 2, 0, -2, edge - 90);
  k.cave(-210, edge - 16, 210, edge - 16, 118, 19, LIME, (x, y) => (Math.abs(x - ex) < 22 && y < 40) || (Math.abs(x - lx) < 30 && y > 58 && y < 104));
  for (const s of [-1, 1]) k.cave(s * (SIDE + 28), edge + 4, s * (SIDE + 58), front + 6, 84, 21, LIME);
  // l'apertura sul mare, in alto, dietro il telaio
  const sky = k.add(new THREE.Mesh(new THREE.PlaneGeometry(74, 62), new THREE.MeshBasicMaterial({ color: new THREE.Color('#e8b488').multiplyScalar(0.72) })), lx, 82, edge - 52);
  sky.castShadow = false;
  for (let i = 0; i < 26; i++) { // stalattiti, e qualche stalagmite ai lati
    const x = r.between(-176, 176), h = r.between(16, 46), far = edge + r.between(2, 18);
    if (Math.abs(x - lx) < 54) continue;
    k.lathe(mat.stone(), [[0, 0], [0.6, 0], [2.6, h * 0.5], [5, h], [0, h]], x, 112 - h, far, 7);
    if (i % 3 === 0 && Math.abs(x) > 70 && Math.abs(x - ex) > 26 && Math.abs(x - worldX(chest.x)) > 22) k.lathe(mat.stone(), [[4.6, 0], [2.4, h * 0.3], [0.4, h * 0.6], [0, h * 0.6]], x, 0, far - 4, 7);
  }

  // ---- il grande telaio: intero, poi spezzato ----
  const whole = k.props.telaio = k.add(new THREE.Group(), lx, 0, lz), ruin = k.props.rottame = k.add(new THREE.Group(), lx, 0, lz), dark = new THREE.MeshLambertMaterial({ map: mat.wood().map, color: '#c08a6a' });
  for (const s of [-1, 1]) { k.box(dark, 6, 74, 7, s * 34, 0, 0, whole); k.box(dark, 9, 5, 26, s * 34, 0, 0, whole); }
  k.box(dark, 82, 6, 8, 0, 68, 0, whole); k.box(dark, 76, 5, 8, 0, 14, 2, whole); k.box(dark, 70, 3, 3, 0, 52, 3, whole);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(58, 32), new THREE.MeshLambertMaterial({ map: pixelTexture(tapestry()), side: THREE.DoubleSide }));
  rug.position.set(0, 35, 2.4); whole.add(rug);
  threads(k, Array.from({ length: 30 }, (_, i): [V, V] => [[-29 + i * 2, 68, 2.4], [-29 + i * 2, 51, 2.4]]), '#fff2c0', whole);
  const fate = threads(k, Array.from({ length: 34 }, (_, i): [V, V, number] => { const a = i / 33 * Math.PI, wide = 150 + (i * 37) % 50; return [[-30 + (i * 23) % 60, 71, 0], [Math.cos(a) * wide - lx, 74 + Math.sin(a) * 44, 6 + (i % 5) * 9], 14 + (i * 7) % 20]; }), '#fff2c0', whole);
  threads(k, Array.from({ length: 9 }, (_, i): [V, V, number] => [[-28 + i * 7, 70, 2], [-150 + i * 38, 60 + (i * 13) % 30, 30 + (i * 17) % 40], 22]), '#ff9a9a', whole);
  for (const [w, h, d, x, y, z, a] of [[6, 40, 7, -34, 0, 0, 0.22], [6, 26, 7, 33, 0, 0, -0.5], [78, 6, 8, 4, 3, 10, 0.16], [50, 4, 6, -14, 1, 18, -0.08]]) k.box(dark, w, h, d, x, y, z, ruin).rotation.z = a;
  const torn = new THREE.Mesh(new THREE.PlaneGeometry(46, 26).rotateX(-1.3), rug.material); torn.position.set(4, 5, 22); ruin.add(torn);
  threads(k, Array.from({ length: 18 }, (_, i): [V, V, number] => [[-34 + i * 4, 6, 12], [-46 + i * 5.6, 0.8, 26 + (i * 7) % 12], -3]), '#fff2c0', ruin);
  ruin.visible = false;

  // ---- la stele della spirale ----
  const pale = new THREE.MeshLambertMaterial({ map: mat.stone().map, color: '#c0b0d0', flatShading: true }), sx = lx - 74;
  k.box(pale, 22, 30, 5, sx, 0, edge + 8); k.box(pale, 16, 5, 5, sx, 30, edge + 8);
  const carve = (lit: boolean) => k.add(new THREE.Mesh(new THREE.PlaneGeometry(18, 24), lit ? new THREE.MeshBasicMaterial({ map: pixelTexture(paint.spiral()), color: new THREE.Color('#ffe9a0').multiplyScalar(1.8), alphaTest: 0.5 }) : new THREE.MeshLambertMaterial({ map: pixelTexture(paint.spiral()), color: '#3a3048', alphaTest: 0.5 })), sx, 17, edge + 10.8);
  k.props.spenta = carve(false);
  k.props.canto = carve(true);
  k.props.canto.visible = false;

  // ---- i rocchetti grandi come tavoli e le matasse ----
  const YARN = ['#c2404a', '#e8dcc0', '#3f7a94', '#d9a23e'];
  SPOOLS.forEach((s, i) => {
    const x = worldX(s.x), z = worldZ(s.y), tall = z > 20 ? 15 : 24;
    for (const y of [0, tall - 2.4]) k.lathe(mat.wood(), [[0, 0], [10, 0], [10, 2.4], [0, 2.4]], x, y, z, 18);
    k.lathe(new THREE.MeshLambertMaterial({ map: mat.basket().map, color: YARN[i] }), [[6.6, 0], [8.4, 2], [8.8, (tall - 5) / 2], [8.4, tall - 7], [6.6, tall - 5]], x, 2.4, z, 18);
  });
  for (const [x, z, s, c] of [[-104, 24, 5, 0], [-94, 30, 3.6, 3], [104, 30, 4.6, 2], [96, 24, 3.4, 1], [-58, -66, 4, 2], [62, -68, 4.4, 0]]) k.add(new THREE.Mesh(new THREE.SphereGeometry(s, 14, 10), new THREE.MeshLambertMaterial({ map: mat.basket().map, color: YARN[c] })), x, s * 0.9, z);
  for (let i = 0; i < 8; i++) k.crystals(r.between(110, 160) * (i % 2 ? 1 : -1), 0, r.between(-60, 60), r.between(4, 7), ['#c8a0e8', '#e8d0ff', '#fff0ff'], 4);

  // ---- i fili che chiudono l'uscita ----
  k.box(mat.dark(), 48, 50, 2, ex, 0, edge - 46);
  for (let i = 0; i < 7; i++) k.block(ex, 1.4 + i * 2.6, edge - 8 - i * 5, 36, 2.8, 5.2, 0, 0, '#9a8aa6');
  const veil = k.props.velo = k.add(new THREE.Group(), ex, 0, worldZ(28));
  for (const [n, color] of ['#fff2c0', '#ffffff', '#ff9a9a'].entries()) threads(k, Array.from({ length: 15 }, (_, i): [V, V] => { const a = (i * 17 + n * 5) % 40, b = (i * 29 + n * 11) % 40; return i % 2 ? [[-22, 2 + a, -6 + n * 7], [22, 2 + b, 2 + n * 4]] : [[-20 + a, 42, -4 + n * 6], [-20 + b, 0, 4 + n * 4]]; }), color, veil);

  for (let x = -220; x < 230; x += 34) if (Math.abs(x) > 30) k.rock(x, front + 46, r.between(8, 13), -3, LIME);
  k.haze('beam', [[lx + 26, 80, edge + 30, 74, 190], [ex, 60, edge + 26, 30, 150]], 0.16, '#ffe9c0');
  k.haze('mist', [[-120, 8, 0, 220, 26], [120, 8, 20, 220, 26]], 0.2, '#c8b0e8');
  k.lamp(lx, 46, edge + 34, '#ffe0a0'); k.lamp(ex, 24, worldZ(42), '#ffd8b0'); k.lamp(-104, 24, 6, '#b88aff');
  k.chest(worldX(chest.x), worldZ(chest.y));
  k.slabs(place('grotta').finds);
  return k.finish({ pitch: 0.42, aim: 25 }, (time) => { (fate.material as THREE.LineBasicMaterial).opacity = 0.5 + Math.sin(time * 1.7) * 0.25; });
}

/** Il panno sul telaio: losanghe e, in mezzo, la spirale. */
function tapestry(): HTMLCanvasElement {
  const c = document.createElement('canvas'), W = 116, H = 64, g = c.getContext('2d')!;
  c.width = W; c.height = H;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.abs((x % 16) - 8) + Math.abs((y % 16) - 8), dx = x - W / 2, dy = (y - H / 2) * 1.1, far = Math.hypot(dx, dy), swirl = far < 24 && Math.sin(far * 0.9 - Math.atan2(dy, dx)) > 0.35;
    g.fillStyle = far < 26 ? (swirl ? '#ffe9a0' : '#3a1628') : y < 6 || y > H - 7 ? ((x >> 2) % 2 ? '#ffd06a' : '#1c1420') : d < 3 ? '#ffd06a' : d < 6 ? '#1f3a4a' : (x + y) % 3 ? '#a8283a' : '#8a1f30';
    g.fillRect(x, y, 1, 1);
  }
  return c;
}
