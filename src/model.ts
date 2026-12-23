import * as THREE from 'three';

/** Mattoni per modellare le figure: superfici fitte, colorate punto per punto come una statuina dipinta. */
export type V3 = [x: number, y: number, z: number];
type Paint = string | ((u: number, v: number, p: THREE.Vector3) => string);

const material = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 6, specular: '#1c1a18' });
const shiny = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 50, specular: '#a8a294' });
const cloth = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true, shininess: 2, specular: '#000000' });

export function surface(at: (u: number, v: number) => V3, paint: Paint, nu: number, nv: number, metal = false): THREE.Mesh {
  const position: number[] = [], color: number[] = [], index: number[] = [], c = new THREE.Color(), p = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv;
    p.set(...at(u, v));
    position.push(p.x, p.y, p.z);
    c.set(typeof paint === 'string' ? paint : paint(u, v, p));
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

/** Stoffa piegata: facce piane tra punti dati, come lino inamidato. */
export function folded(points: Record<string, V3>, faces: string[], color: string): THREE.Mesh {
  const position: number[] = [], colors: number[] = [], c = new THREE.Color(color);
  for (const face of faces) for (const name of face.split(' ')) { position.push(...points[name]); colors.push(c.r, c.g, c.b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, cloth);
}

/** Schiarisce o scurisce un colore. */
export function tone(color: string, k: number): string {
  return `#${new THREE.Color(color).multiplyScalar(k).getHexString()}`;
}
