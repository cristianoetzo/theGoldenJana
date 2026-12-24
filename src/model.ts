import * as THREE from 'three';

/** Mattoni per modellare le figure: superfici fitte, colorate punto per punto come una statuina dipinta. */
export type V3 = [x: number, y: number, z: number];
export type Paint = string | ((u: number, v: number, p: THREE.Vector3) => string);

const material = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 6, specular: '#1c1a18' });
const shiny = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 50, specular: '#a8a294' });

/** I colori già letti: ogni punto della statuina ne chiede uno. */
const tints = new Map<string, THREE.Color>();
const tint = (name: string): THREE.Color => {
  let c = tints.get(name);
  if (!c) tints.set(name, c = new THREE.Color(name));
  return c;
};

export function surface(at: (u: number, v: number) => V3, paint: Paint, nu: number, nv: number, metal = false): THREE.Mesh {
  const position: number[] = [], color: number[] = [], index: number[] = [], p = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv;
    p.set(...at(u, v));
    position.push(p.x, p.y, p.z);
    const c = tint(typeof paint === 'string' ? paint : paint(u, v, p));
    color.push(c.r, c.g, c.b);
    if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + nu + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return new THREE.Mesh(g, metal ? shiny : material);
}

export function ball([x, y, z]: V3, [rx, ry, rz]: V3, paint: Paint, detail = 28, metal = false): THREE.Mesh {
  return surface((u, v) => {
    const a = u * Math.PI * 2, b = v * Math.PI;
    return [x + Math.sin(a) * Math.sin(b) * rx, y + Math.cos(b) * ry, z + Math.cos(a) * Math.sin(b) * rz];
  }, paint, detail, detail, metal);
}

/** Tubo rastremato tra due punti; v va da a verso b. */
export function limb(a: V3, b: V3, ra: number, rb: number, paint: Paint, metal = false, bulge = 0): THREE.Mesh {
  const from = new THREE.Vector3(...a), axis = new THREE.Vector3(...b).sub(from), dir = axis.clone().normalize();
  const side = new THREE.Vector3(0, 0, 1).cross(dir);
  if (side.lengthSq() < 0.01) side.set(1, 0, 0);
  side.normalize();
  const up = dir.clone().cross(side);
  return surface((u, v) => {
    const t = u * Math.PI * 2, cap = Math.min(1, Math.sqrt(Math.max(0, 1 - (v * 2 - 1) ** 12))), r = (ra + (rb - ra) * v + Math.sin(v * Math.PI) * bulge) * cap;
    const p = from.clone().addScaledVector(axis, v).addScaledVector(side, Math.cos(t) * r).addScaledVector(up, Math.sin(t) * r);
    return [p.x, p.y, p.z];
  }, paint, 24, 40, metal);
}

/** Schiarisce o scurisce un colore, a gradini. */
export function tone(color: string, k: number): string {
  const level = Math.round(k * 20), key = `${color}*${level}`;
  let name = tones.get(key);
  if (!name) tones.set(key, name = `#${new THREE.Color(color).multiplyScalar(level / 20).getHexString()}`);
  return name;
}
const tones = new Map<string, string>();

/** Valore k-esimo di una spezzata ammorbidita (Catmull-Rom): t da 0 a 1 lungo tutti i punti. */
function smoothAt(list: readonly (readonly (number | undefined)[])[], t: number, k: number): number {
  const n = list.length - 1, i = Math.min(n - 1, Math.max(0, Math.floor(t * n))), f = t * n - i;
  const a = list[Math.max(0, i - 1)][k] ?? 0, b = list[i][k] ?? 0, c = list[i + 1][k] ?? 0, d = list[Math.min(n, i + 2)][k] ?? 0;
  return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
}

/** Tubo continuo che segue una curva: maniche, dita, trecce. u gira attorno, v va dal primo punto all'ultimo. */
export function tube(points: V3[], radii: number[], paint: Paint, { flat = 1, folds = 0, metal = false, nu = 22, nv = points.length * 12 } = {}): THREE.Mesh {
  const rings = radii.map((r) => [r]), at = (t: number) => new THREE.Vector3(smoothAt(points, t, 0), smoothAt(points, t, 1), smoothAt(points, t, 2));
  const frames: { o: THREE.Vector3; side: THREE.Vector3; up: THREE.Vector3 }[] = [], side = new THREE.Vector3(1, 0, 0);
  for (let j = 0; j <= nv; j++) { // la cornice si trascina lungo la curva, così il tubo non si torce
    const t = j / nv, dir = at(Math.min(1, t + 0.01)).sub(at(Math.max(0, t - 0.01))).normalize();
    side.addScaledVector(dir, -side.dot(dir));
    if (side.lengthSq() < 0.01) side.set(0, 0, 1).addScaledVector(dir, -dir.z);
    side.normalize();
    frames.push({ o: at(t), side: side.clone(), up: dir.clone().cross(side) });
  }
  return surface((u, v) => {
    const { o, side: s, up } = frames[Math.round(v * nv)], a = u * Math.PI * 2, cap = Math.sqrt(Math.max(0, 1 - (v * 2 - 1) ** 14));
    const r = smoothAt(rings, v, 0) * cap * (1 + folds * Math.sin(v * nv * 0.9 + Math.sin(a * 2) * 1.6)), x = Math.cos(a) * r, y = Math.sin(a) * r * flat;
    return [o.x + s.x * x + up.x * y, o.y + s.y * x + up.y * y, o.z + s.z * x + up.z * y];
  }, paint, nu, nv, metal);
}

/** Corpo tornito: anelli [altezza, mezza larghezza, mezza profondità, spostamento in avanti]; u = 0 è davanti. */
export function loft(rings: [y: number, rx: number, rz: number, z?: number][], paint: Paint, { folds = 0, depth = 0, metal = false, nu = 72, nv = 40, square = 0 } = {}): THREE.Mesh {
  return surface((u, v) => {
    const a = u * Math.PI * 2, k = 1 + (folds ? Math.sin(a * folds) * depth * v : 0) + square * (1 - Math.cos(a * 4)) * 0.5;
    return [Math.sin(a) * smoothAt(rings, v, 1) * k, smoothAt(rings, v, 0), Math.cos(a) * smoothAt(rings, v, 2) * k + smoothAt(rings, v, 3)];
  }, paint, nu, nv, metal);
}

/** Dove sta il gomito (o il ginocchio) tra due estremi, piegato verso "pole". */
export function bend(a: V3, b: V3, first: number, second: number, pole: V3): V3 {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b).sub(from), d = Math.min(to.length(), (first + second) * 0.999), dir = to.normalize();
  const along = (first * first - second * second + d * d) / (2 * d), off = Math.sqrt(Math.max(0, first * first - along * along));
  const out = new THREE.Vector3(...pole); out.addScaledVector(dir, -out.dot(dir)).normalize();
  const p = from.addScaledVector(dir, along).addScaledVector(out, off);
  return [p.x, p.y, p.z];
}
