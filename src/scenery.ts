import * as THREE from 'three';
import { random } from './painter';
import * as paint from './scenery-paint';
import { BUSHES, HOOKS, ROOM } from './tuning';

/** Unità di mondo per pixel di disegno: tutti gli sprite hanno pixel della stessa misura. */
export const PIXEL = 0.5;
/** Dal terreno di gioco al mondo 3D: il centro della stanza è l'origine. */
export const worldX = (x: number) => x - ROOM.width / 2;
export const worldZ = (y: number) => y - ROOM.depth / 2;

export function pixelTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 8;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Illumina le figure piatte come il terreno su cui poggiano. */
function upright(g: THREE.PlaneGeometry): THREE.PlaneGeometry {
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return g;
}

/** Figura piatta in piedi rivolta alla telecamera, con i piedi nell'origine; sink sono i pixel sotto i piedi. */
export function billboard(texture: THREE.Texture, width: number, height: number, pixel = PIXEL, sink = 0): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshLambertMaterial> {
  const geometry = new THREE.PlaneGeometry(width * pixel, height * pixel * 1.1); // un po' più alta: la telecamera guarda dall'alto e schiaccia
  geometry.translate(0, (height / 2 - sink) * pixel * 1.1, 0);
  const mesh = new THREE.Mesh(upright(geometry), new THREE.MeshLambertMaterial({ map: texture, alphaTest: 0.5, shadowSide: THREE.DoubleSide }));
  mesh.castShadow = true;
  return mesh;
}

const LOWER = 24; // dislivello tra la stanza e il paese

export interface Scenery { group: THREE.Group; motes: THREE.Points }

export function buildScenery(): Scenery {
  const group = new THREE.Group(), r = random(21);
  const lambert = (map: THREE.Texture, color = '#ffffff') => new THREE.MeshLambertMaterial({ map, color });
  const stone = pixelTexture(paint.stoneTile());

  // ---- terreno ----
  const tile = pixelTexture(paint.grassTile());
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping;
  const field = (w: number, d: number, x: number, y: number, z: number) => {
    const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 64, uv.getY(i) * d / 64);
    const m = new THREE.Mesh(g, lambert(tile));
    m.position.set(x, y, z);
    m.receiveShadow = true;
    group.add(m);
  };
  const back = -ROOM.depth / 2, side = ROOM.width / 2;
  field(900, 500, 0, -0.15, 250 + back);
  field(900, 460, 0, LOWER, back - 230 - 8);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.width + paint.MARGIN.x * 2, ROOM.depth + paint.MARGIN.y * 2).rotateX(-Math.PI / 2), lambert(pixelTexture(paint.roomGround())));
  ground.receiveShadow = true;
  group.add(ground);

  // ---- pietre: ogni muro è fatto di blocchi veri, che prendono luce e ombra ----
  const blocks: { at: THREE.Vector3; size: THREE.Vector3; yaw: number; tone: string }[] = [];
  const tones = ['#a7a59a', '#93918a', '#b9b5a6', '#7f7e78', '#9b9d98', '#a39a86'], moss = ['#7f8f4e', '#8d9a5a'];
  const wall = (x0: number, z0: number, x1: number, z1: number, height: number, thick: number) => {
    const length = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(-(z1 - z0), x1 - x0), rows = Math.round(height / 5);
    for (let row = 0; row < rows; row++) for (let a = -r.between(0, 6); a < length;) {
      const w = r.between(7, 14), k = (a + w / 2) / length, top = row === rows - 1;
      a += w;
      if (k < 0 || k > 1) continue;
      blocks.push({
        at: new THREE.Vector3(x0 + (x1 - x0) * k + r.between(-0.5, 0.5), row * 5 + 2.5 + (top ? r.between(-0.4, 0.8) : 0), z0 + (z1 - z0) * k + r.between(-0.5, 0.5)),
        size: new THREE.Vector3(w - 0.5, 4.8, thick + r.between(-1, 1.4)), yaw: yaw + r.between(-0.05, 0.05), tone: r.pick(top && r.next() > 0.4 ? moss : tones),
      });
    }
  };
  wall(-430, back - 5, 430, back - 5, LOWER + 4, 9);
  wall(-side - 6, back, -side - 6, -34, 12, 8); wall(-side - 6, 40, -side - 6, -back + 6, 12, 8); // varchi dove passa il lastricato
  wall(side + 6, back, side + 6, -34, 12, 8); wall(side + 6, 40, side + 6, -back + 6, 12, 8);

  // nuraghe: anelli che si stringono salendo, con la porta verso di noi
  const nuraghe = { x: 96, z: back - 92, radius: 46, height: 82 };
  for (let y = 0; y < nuraghe.height; y += 6) {
    const radius = nuraghe.radius - y * 0.19, n = Math.round(radius * 0.62), shift = r.next();
    for (let i = 0; i < n; i++) {
      const a = (i + shift) / n * Math.PI * 2;
      if (y < 24 && Math.abs(Math.sin(a) - 1) < 0.025 + (24 - y) * 0.0012) continue;
      blocks.push({
        at: new THREE.Vector3(nuraghe.x + Math.cos(a) * radius, LOWER + y + 3, nuraghe.z + Math.sin(a) * radius),
        size: new THREE.Vector3(radius * 2 * Math.PI / n - 0.4, 5.8 + r.between(-0.5, 0.4), 9 + r.between(-1.5, 1.5)), yaw: Math.PI / 2 - a, tone: r.pick(y > nuraghe.height - 12 && r.next() > 0.5 ? moss : tones),
      });
    }
  }
  const core = new THREE.Mesh(new THREE.CylinderGeometry(nuraghe.radius - 19, nuraghe.radius - 5, nuraghe.height - 3, 24), new THREE.MeshLambertMaterial({ color: '#17120d' }));
  core.position.set(nuraghe.x, LOWER + nuraghe.height / 2 - 2, nuraghe.z);
  core.castShadow = true;
  group.add(core);

  const wallMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lambert(stone), blocks.length);
  const dummy = new THREE.Object3D();
  blocks.forEach((b, i) => {
    dummy.position.copy(b.at); dummy.scale.copy(b.size); dummy.rotation.set(0, b.yaw, 0); dummy.updateMatrix();
    wallMesh.setMatrixAt(i, dummy.matrix);
    wallMesh.setColorAt(i, new THREE.Color(b.tone));
  });
  wallMesh.castShadow = wallMesh.receiveShadow = true;
  group.add(wallMesh);

  // ---- case ----
  const roof = pixelTexture(paint.roofTile());
  roof.wrapS = roof.wrapT = THREE.RepeatWrapping;
  const house = (x: number, z: number, seed: number, door: string, shutter: string) => {
    const w = 78, h = 44, d = 46, rise = 24, home = new THREE.Group();
    const front = pixelTexture(paint.houseFront(seed, door, shutter)), plain = lambert(stone, '#e0c795');
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [plain, plain, plain, plain, lambert(front), plain]);
    body.position.y = h / 2;
    const gable = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rise)]);
    const attic = new THREE.Mesh(new THREE.ExtrudeGeometry(gable, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(Math.PI / 2), plain);
    attic.position.y = h;
    home.add(body, attic);
    const slope = Math.hypot(d / 2 + 6, rise + 5);
    for (const dir of [1, -1]) {
      const g = new THREE.BoxGeometry(w + 10, 2, slope), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (w + 10) / 32, uv.getY(i) * slope / 32);
      const s = new THREE.Mesh(g, lambert(roof));
      s.rotation.x = dir * Math.atan2(rise + 5, d / 2 + 6);
      s.position.set(0, h + rise / 2 - 0.5, dir * (d / 4 + 2.5));
      home.add(s);
    }
    home.traverse((o) => { o.castShadow = o.receiveShadow = true; });
    home.position.set(x, LOWER, z);
    group.add(home);
    const lamp = new THREE.PointLight('#ffb45a', 900, 70, 1.8);
    lamp.position.set(x + 14, LOWER + 30, z + d / 2 + 9);
    group.add(lamp);
  };
  house(-112, back - 62, 4, '#37556b', '#3f8f93');
  house(-14, back - 88, 8, '#7d3d5c', '#4d9a5a');
  house(-214, back - 100, 15, '#4d6b3a', '#3f7f9a');
  house(232, back - 104, 19, '#6b4a2c', '#3f8f93');

  // ---- piante e oggetti ----
  const stand = (canvas: THREE.Texture, w: number, h: number, x: number, y: number, z: number, scale = 1, flip = false) => {
    const m = billboard(canvas, w, h);
    m.position.set(x, y, z);
    m.scale.set(flip ? -scale : scale, scale, scale);
    group.add(m);
  };
  const rosemary = [3, 11, 23].map((s) => pixelTexture(paint.bush('rosemary', s)));
  const myrtle = [5, 17].map((s) => pixelTexture(paint.bush('myrtle', s)));
  const broom = [7, 31].map((s) => pixelTexture(paint.bush('broom', s)));
  const oaks = [2, 13].map((s) => pixelTexture(paint.corkOak(s)));
  BUSHES.forEach((b, i) => stand(rosemary[i % 3], 72, 56, worldX(b.x), 0, worldZ(b.y) + 4, 0.8, i % 2 === 0));
  // pietre fitte con l'anello d'oro
  const ring = new THREE.MeshPhongMaterial({ color: '#f0b030', emissive: '#7a4a00', specular: '#fff0b0', shininess: 60 }), lichen = [new THREE.Color('#c3cad2'), new THREE.Color('#98a0aa'), new THREE.Color('#8f9f62')];
  HOOKS.forEach((h, n) => {
    const g = new THREE.CylinderGeometry(4.8, 8.6, 24, 10, 7), p = g.attributes.position, tint: number[] = [];
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 + Math.sin(a * 3 + n) * 0.07 + Math.sin(y * 0.9 + a * 2 + n * 2) * 0.06;
      p.setXYZ(i, p.getX(i) * k, y > 11 ? y + Math.cos(a + n) * 1.2 : y, p.getZ(i) * k * 0.72);
      const c = lichen[y < -8 || (y > 10 && r.next() > 0.65) ? 2 : i % 5 === 0 ? 1 : 0];
      tint.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
    g.computeVertexNormals();
    const menhir = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: stone, vertexColors: true, flatShading: true }));
    menhir.position.set(worldX(h.x), 11, worldZ(h.y));
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.95, 10, 24), ring);
    hoop.position.set(worldX(h.x), 12.5, worldZ(h.y) + 5.8);
    hoop.rotation.x = -0.12;
    for (const m of [menhir, hoop]) m.castShadow = m.receiveShadow = true;
    group.add(menhir, hoop);
  });
  for (const [x, z, s] of [[-66, -26, 1.15], [32, -34, 1.25], [168, -40, 1.2], [-168, -34, 1.1], [-262, -30, 1.3], [48, -190, 1.5], [-70, -200, 1.6], [170, -200, 1.6], [-180, -210, 1.5]]) stand(r.pick(oaks), 140, 150, x, LOWER, back + z, s, r.next() > 0.5);
  for (let x = -250; x < 260; x += r.between(22, 46)) stand(r.pick([...myrtle, ...broom]), 72, 56, x, LOWER, back - r.between(13, 20), r.between(0.5, 0.8), r.next() > 0.5);
  for (const s of [-1, 1]) for (let z = back + 14; z < -back + 30; z += r.between(20, 34)) if (z < -44 || z > 50) stand(r.pick([...myrtle, ...broom]), 72, 56, s * (side + r.between(26, 44)), 0, z, r.between(0.7, 1), r.next() > 0.5);
  // primo piano, sfocato: ginestre e mirto davanti alla stanza
  for (let x = -230; x < 240; x += r.between(24, 40)) stand(r.pick([broom[0], broom[1], myrtle[0], myrtle[1]]), 72, 56, x, 0, -back + r.between(26, 48), r.between(0.95, 1.35), r.next() > 0.5);
  const jar = pixelTexture(paint.jar());
  for (const [x, z] of [[-70, -36], [-62, -32], [26, -60], [-150, -40]]) stand(jar, 24, 30, x, LOWER, back + z, 0.8);

  // ---- ciuffi d'erba e fiori ----
  const scatter = (texture: THREE.Texture, count: number) => {
    const g = upright(new THREE.PlaneGeometry(11, 9).translate(0, 4.5, 0) as THREE.PlaneGeometry);
    const mesh = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ map: texture, alphaTest: 0.5 }), count);
    const spots = Array.from({ length: count }, () => {
      for (;;) {
        const x = r.between(-side - 34, side + 34), z = r.between(back + 5, -back + 34);
        if (Math.abs(z) < 34 && r.next() > 0.05) continue;
        return { x, z, s: r.between(0.5, 1) * (z > -back ? 1.5 : 1) };
      }
    });
    spots.forEach((s, i) => {
      dummy.position.set(s.x, 0, s.z); dummy.scale.setScalar(s.s); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  scatter(pixelTexture(paint.tuft(1)), 150);
  scatter(pixelTexture(paint.tuft(2)), 150);
  scatter(pixelTexture(paint.flowers(3, '#fffaf0', '#f2c14e')), 34);
  scatter(pixelTexture(paint.flowers(4, '#f39ab5', '#ffe08a')), 22);
  scatter(pixelTexture(paint.flowers(6, '#ffd44a', '#c9761c')), 22);

  // ---- raggi di sole e pulviscolo ----
  const beam = document.createElement('canvas');
  beam.width = 64; beam.height = 64;
  const g = beam.getContext('2d')!, image = g.createImageData(64, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) image.data.set([255, 214, 150, 255 * Math.sin(x / 63 * Math.PI) ** 2 * (1 - y / 63) ** 1.2], (y * 64 + x) * 4);
  g.putImageData(image, 0, 0);
  const light = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(beam), transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (const [x, z, w] of [[-120, -60, 60], [-62, -30, 34], [10, -70, 50], [86, -20, 30]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 190), light);
    m.position.set(x, 70, z); m.rotation.z = -0.62;
    group.add(m);
  }
  const dust = new Float32Array(90 * 3);
  for (let i = 0; i < 90; i++) dust.set([r.between(-side, side), r.between(4, 60), r.between(back, -back)], i * 3);
  const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dust, 3)),
    new THREE.PointsMaterial({ color: '#ffe2a0', size: 1.1, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }));
  group.add(motes);

  return { group, motes };
}
