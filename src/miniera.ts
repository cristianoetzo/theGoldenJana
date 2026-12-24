import * as THREE from 'three';
import { BACK, billboard, Kit, mat, pixelTexture, SIDE, tex, worldX, worldZ, type Scenery } from './kit';
import * as paint from './scenery-paint';
import { CRYSTALS, HEAPS, MINECART, PILLARS, PLACES, TUB, WINCH, type Place } from './tuning';

/** I luoghi del capitolo II: il campo dei minatori, le gallerie e la sala di Gorru. */
const front = -BACK, edge = BACK - 6;
const place = (id: Place['id']) => PLACES.find((p) => p.id === id)!;
const ORE = ['#8f8698', '#a59a8c', '#7a8ea8', '#b09a7c'];

export function buildCampo(): Scenery {
  const k = new Kit(23), { r } = k, { chest } = place('campo');
  k.nearFrom = 20;
  k.ground(paint.rockGround(23, ['#a07c5a', '#8f6d4e', '#6f5440', '#ac8864'], ['#c4a07a', '#cdaa84', '#b8936e'], ['#7ad0f0', '#d8d0e0', '#e0b060'], (x, y) => Math.min(Math.hypot(x - 144, (y - 84) * 1.35) - 112 - Math.sin(x / 13) * 6, Math.abs(x - 144) - 15)), '#8a6a4c');

  // ---- la montagna scavata a gradoni e le cime ----
  const W = 640, D = 230, steps = (z: number) => { const t = Math.max(0, edge - 14 - z) / 34, f = Math.floor(t); return (f + THREE.MathUtils.smoothstep(t - f, 0.62, 1)) * 19; };
  k.hill(paint.scree(W, D, 31, ['#8a6448', '#9c7454', '#b08762', '#a67d5a', '#c09870'], ['#5f6a38', '#74803f', '#6b4a34']), W, edge, D, (x, z) => (Math.abs(x) < 19 && z > edge - 30 ? -0.2 : steps(z + Math.sin(x / 31) * 9) + Math.sin(x / 19 + z / 13) * 1.3));
  for (const [y, seed, tones] of [[60, 6, ['#a87a68', '#b58672', '#9b6f60', '#c0917a']], [86, 13, ['#c79a86', '#d0a48e', '#bb8f7e', '#d8ae98']]] as const) {
    const m = billboard(pixelTexture(paint.mountains(seed, 460, 80, [...tones])), 460, 80, 1.6);
    m.material.fog = false; m.castShadow = false;
    m.position.set(0, y, edge - 232 - y / 6);
    k.group.add(m);
  }

  // ---- la bocca della miniera ----
  k.box(mat.dark(), 36, 40, 2, 0, 0, edge - 20);
  for (const s of [-1, 1]) { k.cave(s * 24, edge - 4, s * 52, edge - 12, 40, 13, ORE); }
  k.cave(-30, edge - 8, 30, edge - 8, 14, 13, ORE, () => true);
  for (let i = -2; i <= 2; i++) k.rock(i * 14, edge - 12, 14, 44 + Math.abs(i) * -3, ORE);
  k.prop(0, edge + 1, 32, 34); k.prop(0, edge - 12, 30, 33);
  k.rails(0, edge - 20, 62);
  k.tub(worldX(TUB.x), worldZ(TUB.y), 1.1);
  k.lantern(-13, 25, edge + 2);

  // ---- baracche, argano, tettoia della cernita ----
  k.house({ x0: -150, x1: -84, z: edge + 2, depth: 40, height: 30, rise: 13, seed: 8, openings: [{ kind: 'door', x: 18, y: 0, w: 13, h: 18 }, { kind: 'window', x: 44, y: 10, w: 10, h: 10 }] });
  k.lantern(-122, 21, edge + 3);
  const wx = worldX(WINCH.x), wz = worldZ(WINCH.y);
  for (const s of [-1, 1]) for (const d of [-1, 1]) { const leg = k.box(mat.wood(), 3.6, 60, 3.6, wx + s * 9, 0, wz + d * 7); leg.rotation.z = s * 0.12; leg.rotation.x = -d * 0.1; }
  for (const y of [20, 40]) k.box(mat.wood(), 22 - y / 6, 2.4, 2.4, wx, y, wz + 7);
  const wheel = k.add(new THREE.Group(), wx, 60, wz);
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(11, 1.3, 6, 24), mat.wood()));
  for (let i = 0; i < 4; i++) { const spoke = new THREE.Mesh(new THREE.BoxGeometry(21, 1.4, 1.4), mat.wood()); spoke.rotation.z = i * Math.PI / 4; wheel.add(spoke); }
  wheel.traverse((m) => { m.castShadow = true; });
  k.box(mat.iron(), 0.7, 58, 0.7, wx + 11, 2, wz);
  k.barrel(wx + 11, wz + 3, 0.9);

  HEAPS.forEach((h, i) => { const x = worldX(h.x), z = worldZ(h.y); for (let n = 0; n < 9; n++) k.rock(x + r.between(-8, 8), z + r.between(-6, 6), r.between(3.5, 7) * (n < 3 ? 1.2 : 1), n < 3 ? 4 : 0, ORE); if (i % 2) k.crystals(x, 5, z + 2, 7, undefined, 4); });
  for (const [x, z] of [[-70, edge + 10], [-62, edge + 13], [66, edge + 8]]) k.basket(x, z, 1.1);
  for (const [x, z] of [[-78, edge + 9], [88, edge + 16]]) k.barrel(x, z);
  k.cart(-112, 30, 0.5);
  k.lamp(-124, 26, edge + 20);
  k.chest(worldX(chest.x), worldZ(chest.y));

  // ---- macchia rada ----
  for (const [x, z, s] of [[-SIDE - 50, 10, 1.1], [SIDE + 52, -20, 1.2]]) k.tree(tex.olive()[0], x, 0, z, s);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { k.rock(s * (SIDE + r.between(16, 50)), BACK + 14 + i * 28, r.between(7, 13), 0, ORE); k.bush(s * (SIDE + r.between(8, 40)), 0, BACK + 24 + i * 27, r.between(0.45, 0.8), 0.6); }
  for (let x = -230; x < 240; x += r.between(34, 54)) if (Math.abs(x) > 26) k.bush(x, 0, front + r.between(40, 54), r.between(0.7, 1), 0.6);
  k.scatter(paint.tuft(4), 70, (x, z) => Math.hypot(x, z * 1.35) > 112);
  k.haze('beam', [[-120, 74, -40, 36, 200], [40, 78, -60, 30, 200]], 0.13);
  k.haze('mist', [[-160, 40, edge - 120, 280, 60], [160, 44, edge - 130, 280, 60]], 0.45, '#ffcfa0');
  k.slabs(place('campo').finds);
  return k.finish({ pitch: 0.4, aim: 25 }, (time) => { wheel.rotation.z = time * 0.35; });
}

const CAVE = ['#6a5a58', '#5c4e50', '#776660', '#4e4448'];

export function buildGalleria(): Scenery {
  const k = new Kit(47), { r } = k, { chest } = place('galleria');
  k.nearFrom = 30;
  k.ground(paint.rockGround(47, ['#54484a', '#4a3f42', '#352c30', '#5f5250'], ['#7a6656', '#84705e', '#6e5b4e'], ['#7ad0f0', '#4fb0e4', '#c08a4a'], (x, y) => Math.min(Math.abs(y - 84 - Math.sin(x / 30) * 10) - 46, Math.abs(x - 144 - Math.sin(y / 30) * 4) - 24)), '#2c2427');
  k.box(mat.dark(), 900, 320, 2, 0, -2, edge - 90);

  // ---- pareti, con la discesa in fondo e una galleria laterale murata ----
  k.cave(-230, edge - 12, 230, edge - 12, 130, 21, CAVE, (x, y) => Math.abs(x) < 26 && y < 40);
  k.box(mat.dark(), 60, 52, 2, 0, 0, edge - 22);
  for (const s of [-1, 1]) k.cave(s * (SIDE + 26), edge, s * (SIDE + 58), front + 6, 74, 21, CAVE);
  for (let i = 0; i < 3; i++) k.prop(0, edge + 2 - i * 11, 36 - i * 2, 38 - i * 2);
  k.rails(0, edge - 22, front + 40);
  for (const x of [-SIDE + 26, SIDE - 26]) k.prop(x, edge + 6, 34, 36);
  for (let i = 0; i < 7; i++) k.box(mat.wood(), 32, 4, 2, SIDE - 26, 2 + i * 5, edge + 4).rotation.z = r.between(-0.1, 0.1);

  // ---- puntelli con le lanterne, vagoncino rovesciato, massi ----
  PILLARS.forEach((p, i) => {
    const x = worldX(p.x), z = worldZ(p.y);
    if (z > 40) { k.box(mat.wood(), 6, 22, 6, x, 0, z).rotation.z = 0.12; return; } // davanti restano solo i monconi
    k.box(mat.wood(), 6, 58, 6, x, 0, z); k.box(mat.wood(), 30, 5, 6, x, 56, z); k.box(mat.wood(), 3, 17, 3, x - 7, 42, z).rotation.z = 0.8; k.box(mat.wood(), 3, 17, 3, x + 7, 42, z).rotation.z = -0.8;
    k.lantern(x, 27, z + 1, i === 0 || i === 4);
  });
  k.tub(worldX(MINECART.x), worldZ(MINECART.y), 0.3, 1.35);
  for (const [x, z] of [[-96, -30], [104, 10], [-110, 44], [70, 60], [-36, -60]]) k.rock(x + r.between(-3, 3), z, r.between(3, 5), 0, CAVE);
  for (const [x, y, z, s] of [[-128, 0, -62, 15], [-60, 44, edge + 6, 13], [66, 60, edge + 4, 15], [126, 0, -20, 14], [-SIDE - 14, 10, 24, 17], [SIDE + 14, 8, 46, 16], [92, 0, edge + 6, 10]]) k.crystals(x, y, z, s);
  k.lamp(108, 20, -14, '#6fd0ff');
  k.barrel(-88, edge + 14); k.barrel(-80, edge + 19, 0.8); k.basket(36, edge + 14);
  for (let x = -220; x < 230; x += 34) if (Math.abs(x) > 30) k.rock(x, front + 46, r.between(8, 13), -3, CAVE);
  k.haze('mist', [[-120, 22, edge + 2, 220, 50], [130, 24, edge + 4, 220, 50], [0, 20, edge - 8, 90, 60]], 0.3, '#8a7aa0');
  k.chest(worldX(chest.x), worldZ(chest.y));
  k.slabs(place('galleria').finds); k.trial(place('galleria').trial!);
  return k.finish({ pitch: 0.42, aim: 24 });
}

const DEEP = ['#4c5470', '#424a64', '#58607c', '#3a4058'];

export function buildSala(): Scenery {
  const k = new Kit(83), { r } = k, { chest, exit, rubble, giant } = place('sala');
  k.nearFrom = 30;
  k.ground(paint.rockGround(83, ['#3c4258', '#343a50', '#23283a', '#464d66'], ['#5b627c', '#646c88', '#525972'], ['#8fe4ff', '#c8f4ff', '#a07af0'], (x, y) => Math.hypot(x - 144, (y - 92) * 1.25) - 118 - Math.sin(x / 17) * 7), '#1c2030');
  k.box(mat.dark(), 900, 400, 2, 0, -2, edge - 160);

  // ---- la volta, aperta dietro Gorru ----
  k.cave(-240, edge - 60, 240, edge - 60, 190, 27, DEEP);
  for (const s of [-1, 1]) { k.cave(s * 118, edge - 8, s * 190, edge - 20, 100, 24, DEEP, (x, y) => Math.abs(x - worldX(exit.x)) < 20 && y < 34); k.cave(s * (SIDE + 34), edge + 14, s * (SIDE + 66), front + 6, 80, 22, DEEP); }
  // ---- l'orlo dell'abisso da cui esce il gigante ----
  const gx = worldX(giant!.x), gz = worldZ(giant!.y);
  const pit = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#05060c' }));
  pit.scale.set(74, 1, 21); pit.position.set(gx, 0.25, gz - 3);
  k.group.add(pit);
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; if (Math.sin(a) < 0.55 || Math.abs(Math.cos(a)) > 0.2) k.rock(gx + Math.cos(a) * 80, gz - 3 + Math.sin(a) * 23, r.between(5, 9), 0, DEEP); }
  // ---- le catene: la sinistra può spezzarsi ----
  const hold = (s: number): [number, number, number] => [gx + s * 46, 22, gz + 5];
  for (const s of [-1, 1]) { k.block(s * 112, 20, edge + 6, 18, 40, 14, 0, s * 0.05, '#8a90a4'); k.block(s * 112, 42, edge + 6, 22, 6, 17, 0, s * 0.05, '#9aa0b4'); }
  k.props.catena = k.chain(hold(-1), [-106, 30, edge + 14], 12, 6);
  k.chain(hold(1), [106, 30, edge + 14], 12, 6);
  k.chain([-20, 132, edge - 40], [-52, 78, gz - 6], 5, 6); k.chain([20, 132, edge - 40], [52, 78, gz - 6], 5, 6);
  k.props.rotta = k.chain([-106, 30, edge + 14], [-88, 1, edge + 34], 3, 6);
  k.props.rotta.visible = false;

  // ---- cristalli, uscita franata ----
  CRYSTALS.forEach((c, i) => { const x = worldX(c.x), z = worldZ(c.y); k.rock(x, z, 7, 0, DEEP); k.crystals(x, 3, z, i > 3 ? 7 : 12, i % 2 ? ['#7a5ae0', '#a98af8', '#d8c8ff'] : undefined); });
  for (const [x, y, z, s] of [[-150, 40, edge - 20, 20], [150, 62, edge - 22, 18], [-84, 70, edge - 40, 22], [92, 96, edge - 48, 24], [-SIDE - 24, 6, 30, 18], [SIDE + 26, 6, 40, 18]]) k.crystals(x, y, z, s);
  const ex = worldX(exit.x);
  k.prop(ex, edge + 12, 34, 34); k.box(mat.dark(), 36, 36, 2, ex, 0, edge + 6);
  const heap = k.props.frana = new THREE.Group();
  k.group.add(heap);
  for (let i = 0; i < 15; i++) k.rock(ex + r.between(-13, 13), worldZ(rubble!.y) + r.between(-8, 9), r.between(6, 10), [0, 0, 10, 19][i % 4], DEEP, heap);

  k.lamp(worldX(84), 22, worldZ(60), '#6fd0ff'); k.lamp(worldX(210), 22, worldZ(64), '#9a7aff'); k.lamp(gx, 60, gz + 34, '#ffb45a');
  for (let x = -220; x < 230; x += 36) if (Math.abs(x) > 30) k.rock(x, front + 46, r.between(8, 13), -3, DEEP);
  k.haze('mist', [[-110, 24, gz - 14, 220, 60], [110, 24, gz - 14, 220, 60], [0, 120, edge - 50, 420, 120]], 0.3, '#5a7ac8');
  k.haze('beam', [[-60, 96, -70, 40, 240], [70, 100, -60, 34, 240]], 0.1, '#9fd0ff');
  k.chest(worldX(chest.x), worldZ(chest.y));
  k.slabs(place('sala').finds);
  return k.finish({ pitch: 0.38, aim: 32 });
}
