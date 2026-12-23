import * as THREE from 'three';
import { BACK, billboard, Kit, mat, pixelTexture, SIDE, tex, worldX, worldZ, type Scenery } from './kit';
import * as paint from './scenery-paint';
import { FIRES, LOOM, PLACES, STONES, TWIN } from './tuning';

/** Il nuraghe di notte: la torre, le perdas fittas e la domus de janas di Atzara scavata nella roccia. */
export function buildNuraghe(): Scenery {
  const k = new Kit(57), { r } = k, front = -BACK, edge = BACK - 6, place = PLACES[2];
  k.nearFrom = 20;
  k.ground(paint.nuragheGround());

  // ---- dietro: l'altopiano, i monti, la luna e le stelle ----
  const W = 640, D = 240, height = (x: number, z: number) => THREE.MathUtils.smoothstep(edge - z, 40, 200) * 26 + Math.sin(x / 37 + z / 29) * 2.2 * Math.min(1, (edge - z) / 50) - 0.1;
  k.hill(paint.hillGround(W, D, () => -99, () => false), W, edge, D, height);
  for (const [z, y, seed, tones] of [[edge - 236, 14, 11, ['#39405a', '#414964', '#343b53', '#4a536e']], [edge - 262, 26, 4, ['#565f7c', '#606a88', '#4f5873', '#6b7594']]] as const) {
    const m = billboard(pixelTexture(paint.mountains(seed, 460, 64, [...tones])), 460, 64, 1.5);
    m.material.fog = false; m.castShadow = false;
    m.position.set(0, y, z);
    k.group.add(m);
  }
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), new THREE.MeshBasicMaterial({ map: pixelTexture(paint.moon()), alphaTest: 0.5, fog: false, color: new THREE.Color(1.5, 1.5, 1.5) }));
  moon.position.set(92, 134, edge - 268);
  const sky = new Float32Array(260 * 3);
  for (let i = 0; i < 260; i++) sky.set([r.between(-330, 330), r.between(70, 240), edge - 272], i * 3);
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sky, 3)), new THREE.PointsMaterial({ color: '#dfe6ff', size: 1.9, fog: false, transparent: true }));
  k.group.add(moon, stars);
  k.props.stelle = stars;

  // ---- la torre, con la torre minore e il cortile ----
  const cx = worldX(144);
  k.nuraghe(cx, 0, edge - 42, 44, 82);
  k.nuraghe(cx + 74, 0, edge - 56, 25, 42);
  k.wall(cx + 34, edge - 14, cx + 66, edge - 32, 20, 8);
  k.wall(cx + 96, edge - 40, 250, edge - 22, 12, 8);
  for (const s of [-1, 1]) k.block(cx + s * 9.4, 9, edge + 5, 5.4, 18, 6, 0, 0, '#cabfa6');
  k.block(cx, 20.6, edge + 5, 27, 5.6, 8, 0, 0, '#d3c8ae'); // l'architrave
  k.box(mat.dark(), 14, 18, 2, cx, 0, edge + 2.4);

  // ---- la roccia con le domus de janas ----
  const rx = worldX(LOOM.x) + 2, rz = edge - 6;
  for (const [x, z, s] of [[-40, -10, 30], [-6, -20, 34], [26, -14, 24], [-64, 2, 26], [-20, -34, 36], [46, -22, 16]]) k.rock(rx + x, rz + z, s, -s * 0.12);
  const door = (x: number, y: number, z: number, w: number, h: number, light: boolean) => {
    k.box(mat.pale(), w + 5, h + 4, 3, x, y - 1, z); k.box(mat.pale(), w + 2, h + 1.6, 3, x, y - 0.6, z + 1.2);
    k.box(light ? mat.glow() : mat.dark(), w, h, 1, x, y, z + 2.6);
  };
  door(rx - 2, 0, rz + 21, 12, 17, true);
  door(rx - 34, 9, rz + 22, 7, 8, false);
  door(rx + 22, 11, rz + 11, 6, 7, false);

  // ---- il telaio ----
  const lx = worldX(LOOM.x) + 1, lz = worldZ(LOOM.y);
  for (const s of [-1, 1]) { k.box(mat.wood(), 2, 25, 2.4, lx + s * 9.4, 0, lz); k.box(mat.wood(), 2, 2, 13, lx + s * 9.4, 0, lz + 2); }
  for (const y of [5, 23]) k.box(mat.wood(), 22, 2.2, 2.4, lx, y, lz);
  const cloth = (gold: boolean) => {
    const map = pixelTexture(paint.goldCloth(gold)), m = new THREE.Mesh(new THREE.PlaneGeometry(16, 17), gold ? new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.35, 1.3, 1.2) }) : new THREE.MeshLambertMaterial({ map }));
    return k.add(m, lx, 15.4, lz + 1.6);
  };
  k.props.oro = cloth(true); k.props.nero = cloth(false); k.props.oro.visible = false;
  k.basket(lx + 14, lz + 7, 0.8);

  // ---- perdas fittas e fuochi ----
  STONES.forEach((s, i) => {
    const x = worldX(s.x), z = worldZ(s.y), h = [25, 28, 20, 22, 17, 18][i];
    k.block(x, h * 0.36, z, 9.4, h * 0.72, 7, r.between(-0.2, 0.2), r.between(-0.03, 0.03), '#b0a894');
    k.block(x + 0.3, h * 0.82, z, 7, h * 0.36, 5.8, r.between(-0.2, 0.2), r.between(-0.06, 0.06), '#bdb5a0');
  });
  for (const f of FIRES) {
    const x = worldX(f.x), z = worldZ(f.y);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; k.block(x + Math.cos(a) * 6.4, 1.6, z + Math.sin(a) * 6.4, 4.4, 3.4, 3.4, Math.PI / 2 - a); }
    for (const yaw of [0.4, 1.6, 2.7]) k.box(mat.wood(), 11, 2.2, 2.2, x, 1.4, z).rotation.y = yaw;
    k.lamp(x, 13, z + 3);
    k.fires.push([x, 3, z, 1]);
  }
  k.lamp(rx - 2, 12, rz + 33);

  // ---- le due cassapanche uguali: la prima è quella delle mosche ----
  k.props.coperchio = k.chest(worldX(TWIN.x), worldZ(TWIN.y));
  k.chest(worldX(place.chest.x), worldZ(place.chest.y));

  // ---- verde ----
  for (const [x, z, s] of [[-SIDE - 58, -8, 1.2], [SIDE + 60, 14, 1.2], [182, edge - 90, 0.9], [-196, edge - 80, 1]]) k.tree(r.next() > 0.5 ? tex.oak() : tex.olive()[0], x, 0, z, s);
  for (const [x, z, s] of [[SIDE + 18, -44, 9], [SIDE + 34, -30, 6], [-SIDE - 24, 40, 8], [SIDE + 26, 52, 7]]) k.rock(x, z, s);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) k.bush(s * (SIDE + r.between(10, 50)), 0, BACK + 30 + i * 27, r.between(0.55, 0.95), 0.3);
  for (let x = -230; x < 240; x += r.between(26, 44)) if (Math.abs(x) > 24) k.bush(x, 0, front + r.between(38, 54), r.between(0.8, 1.1), 0.2);
  const free = (x: number, z: number) => Math.hypot(x, (z + 22) * 1.25) > 94 && Math.abs(x) > 18 && Math.hypot(x - lx, z - lz) > 42;
  k.scatter(paint.tuft(1), 130, free);
  k.scatter(paint.tuft(2), 130, free);
  k.scatter(paint.flowers(6, '#cfd8ff', '#ffe9a0'), 30, free);
  k.haze('mist', [[-150, 30, edge - 120, 280, 40], [170, 30, edge - 110, 260, 40], [0, 34, edge - 170, 420, 50]], 0.5, '#6f86c8');
  return k.finish({ pitch: 0.4, aim: 25 });
}
