import * as THREE from 'three';
import { BACK, Kit, mat, pixelTexture, SIDE, tex, worldX, worldZ, type Scenery } from './kit';
import * as paint from './scenery-paint';
import { BOULDERS, PLACES, STELE } from './tuning';

/** Il bosco che dimentica: lecci fitti che nascondono il cielo, nebbia, e il santuario del primo canto. */
export function buildBosco(): Scenery {
  const k = new Kit(91), { r } = k, front = -BACK, edge = BACK - 6, place = PLACES[3], glow = '#7af0d0';
  k.nearFrom = 20;
  k.ground(paint.woodGround());

  // ---- i lecci: file sempre più fitte verso il fondo, quinte ai lati ----
  const holm = (x: number, z: number, s: number) => k.plant(r.pick(tex.holm()), 150, 230, x, -1, z, s, r.next() > 0.5);
  for (let row = 0; row < 6; row++) for (let x = -300 + row * 17; x < 300; x += r.between(36, 54)) if (row > 0 || Math.abs(x) > 52) holm(x + r.between(-6, 6), edge - 14 - row * 26 + r.between(-7, 7), r.between(0.95, 1.35));
  for (const s of [-1, 1]) for (let z = BACK + 6; z < front - 20; z += r.between(26, 38)) for (const off of [20, 58, 100]) holm(s * (SIDE + off + r.between(-8, 8)), z, r.between(0.9, 1.2));
  k.box(mat.dark(), 900, 300, 2, 0, -2, edge - 190); // oltre gli alberi c'è solo buio

  // ---- il santuario: gradini tondi, la stele con la spirale, due domus ----
  const x = worldX(STELE.x), z = worldZ(STELE.y);
  for (const [rad, y] of [[27, 0], [20, 2.6]]) for (let i = 0; i < Math.round(rad * 0.75); i++) { const a = i / Math.round(rad * 0.75) * Math.PI * 2; k.block(x + Math.cos(a) * rad, y + 1.2, z + Math.sin(a) * rad * 0.62, 8, 2.8, 7, Math.PI / 2 - a); }
  k.block(x, 5, z, 30, 5, 17, 0, 0, '#8d927f');
  k.block(x, 25, z - 1, 23, 37, 8, 0, 0, '#9aa08c');
  k.block(x, 45.6, z - 1, 16, 6, 7.4, 0, 0, '#a7ad98');
  const carve = (lit: boolean) => k.add(new THREE.Mesh(new THREE.PlaneGeometry(20, 26), lit ? new THREE.MeshBasicMaterial({ map: pixelTexture(paint.spiral()), color: new THREE.Color(glow).multiplyScalar(2.2), alphaTest: 0.5 }) : new THREE.MeshLambertMaterial({ map: pixelTexture(paint.spiral()), color: '#4c5a50', alphaTest: 0.5 })), x, 26, z + 3.3);
  k.props.spenta = carve(false);
  k.props.canto = carve(true);
  k.props.canto.visible = false;
  for (const s of [-1, 1]) { k.block(x + s * 34, 11, z + 2, 8, 22, 7, 0, s * 0.05, '#8d927f'); k.block(x + s * 47, 7, z + 8, 7, 14, 6, 0.3, s * -0.08, '#868b78'); }

  // ---- le tre pietre che suonano ----
  place.puzzle!.stones.forEach((s, i) => {
    const a = worldX(s.x), b = worldZ(s.y), tone = ['#ff5a3a', '#5ac8ff', '#ffc94a'][i];
    k.block(a, 13, b, 13, 26, 7, 0, (i - 1) * 0.04, '#8d927f'); k.block(a, 27, b, 9, 4, 6, 0, 0, '#9aa08c'); k.block(a, 1.4, b + 1, 18, 3, 11, 0, 0, '#7f8573');
    k.carve(a, 15, b + 3.9, 11, 16, tone, 0.85);
    k.props[`nota${i}`] = k.carve(a, 15, b + 4.3, 11.6, 16.8, tone, 3);
    k.props[`nota${i}`].visible = false;
  });

  // ---- massi, tronchi caduti, felci ----
  for (const b of BOULDERS) k.rock(worldX(b.x), worldZ(b.y), 9.5);
  for (const [a, b, s] of [[-SIDE - 14, 30, 8], [SIDE + 12, -34, 9], [SIDE + 20, 44, 7], [-SIDE - 20, -40, 9]]) k.rock(a, b, s);
  const log = k.lathe(mat.wood(), [[0, 0], [4.4, 0], [4, 24], [3.6, 46], [0, 46]], worldX(262), 4, worldZ(66), 9);
  log.rotation.set(Math.PI / 2, 0, 0.5);
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) k.bush(s * (SIDE + r.between(0, 36)), 0, BACK + 20 + i * 24, r.between(0.6, 1), 0);
  for (let a = -230; a < 240; a += r.between(24, 38)) if (Math.abs(a) > 26) k.bush(a, 0, front + r.between(36, 52), r.between(0.85, 1.2), 0);
  const free = (a: number, b: number) => Math.hypot(a, (b + 14) * 1.3) > 78 && Math.abs(a) > 16;
  k.scatter(paint.tuft(1), 120, free);
  k.scatter(paint.tuft(2), 120, free);
  k.scatter(paint.flowers(8, '#bff5e4', '#ffffff'), 46, free);

  k.lamp(x, 24, z + 16, glow); k.lamp(-96, 16, -52, glow); k.lamp(104, 16, -36, glow);
  k.haze('mist', [[-150, 22, edge - 6, 240, 60], [150, 24, edge - 12, 240, 60], [0, 40, edge - 66, 420, 90], [-SIDE - 60, 18, 10, 160, 50], [SIDE + 60, 18, 20, 160, 50]], 0.42, '#7fb8b4');
  k.haze('beam', [[-70, 84, -80, 34, 220], [36, 84, -70, 26, 220], [120, 84, -60, 40, 220]], 0.12, '#9fe8d0');
  k.chest(worldX(place.chest.x), worldZ(place.chest.y));
  k.slabs(PLACES[3].finds);
  return k.finish({ pitch: 0.42, aim: 23 });
}
