import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Unisce i pezzi fermi di un luogo che hanno lo stesso materiale. Ogni pezzo separato è un ordine in più da
 * dare alla scheda grafica, due con l'ombra, e sui telefoni sono gli ordini a costare: una piazza ne aveva più di mille.
 */
export function fuse(root: THREE.Object3D, keep: THREE.Object3D[], animate: (time: number, open: number) => void): void {
  const aside = new Set(keep), still: THREE.Mesh[] = [];
  root.updateMatrixWorld(true);
  const visit = (o: THREE.Object3D) => {
    if (aside.has(o) || !o.visible) return;
    if (o instanceof THREE.Mesh) still.push(o);
    o.children.forEach(visit);
  };
  root.children.forEach(visit);

  // ciò che l'animazione del luogo sposta, nasconde o rimodella resta per conto suo
  const state = (m: THREE.Mesh) => { let seen = true; for (let o: THREE.Object3D | null = m; o; o = o.parent) seen &&= o.visible; return [seen, m.renderOrder, ...m.matrixWorld.elements, ...Object.values(m.geometry.attributes).map((a) => (a as THREE.BufferAttribute).version), m instanceof THREE.InstancedMesh ? m.instanceMatrix.version : 0].join(); };
  const before = still.map(state), stuff = still.map((m) => m.material), moved = new Set<THREE.Mesh>();
  const looks = new Map(stuff.flat().map((m) => [m, look(m)])), lively = new Set<THREE.Material>();
  for (const [time, open] of [[0.7, 0], [2.9, 0.5], [5.3, 1], [0, 0]]) {
    animate(time, open);
    root.updateMatrixWorld(true);
    for (const [m, was] of looks) if (look(m) !== was) lively.add(m);
    still.forEach((m, i) => { if (state(m) !== before[i] && time) moved.add(m); if (m.material !== stuff[i]) moved.add(m); });
  }

  // due materiali identici valgono come uno, a meno che l'animazione non ne cambi qualcuno
  const names = new Map<THREE.Material, string>();
  const name = (m: THREE.Material) => { let n = names.get(m); if (!n) names.set(m, n = lively.has(m) ? m.uuid : look(m)); return n; };

  const solids = new Map<string, { material: THREE.Material; like: THREE.Mesh; parts: THREE.BufferGeometry[] }>();
  const crowds = new Map<string, THREE.InstancedMesh[]>();
  const home = root.matrixWorld.clone().invert(), at = new THREE.Matrix4(), gone: THREE.Mesh[] = [];
  for (const m of still) {
    const all = Array.isArray(m.material) ? m.material : [m.material];
    // le cose trasparenti si disegnano in ordine di distanza: non si toccano
    if (moved.has(m) || m.children.some((c) => moved.has(c as THREE.Mesh)) || all.some((x) => x.transparent)) continue;
    const kind = `${m.castShadow}${m.receiveShadow}${m.renderOrder}`;
    at.multiplyMatrices(home, m.matrixWorld);
    if (m instanceof THREE.InstancedMesh) {
      const key = `${m.geometry.uuid}${name(all[0])}${kind}${!!m.instanceColor}`;
      crowds.set(key, [...crowds.get(key) ?? [], m]);
      continue;
    }
    if (at.determinant() < 0) continue;
    const groups = Array.isArray(m.material) ? m.geometry.groups : [{ start: 0, count: Infinity, materialIndex: 0 }];
    for (const g of groups) {
      const part = piece(m.geometry, g.start, g.count).applyMatrix4(at), material = all[g.materialIndex ?? 0];
      const key = `${name(material)}${kind}${Object.keys(part.attributes).sort().join()}`;
      let s = solids.get(key);
      if (!s) solids.set(key, s = { material, like: m, parts: [] });
      s.parts.push(part);
    }
    gone.push(m);
  }
  for (const { material, like, parts } of solids.values()) {
    const mesh = new THREE.Mesh(mergeGeometries(parts), material);
    Object.assign(mesh, { castShadow: like.castShadow, receiveShadow: like.receiveShadow, renderOrder: like.renderOrder });
    root.add(mesh);
  }
  for (const list of crowds.values()) {
    if (list.length < 2) continue;
    const [first] = list, one = new THREE.InstancedMesh(first.geometry, first.material, list.reduce((n, m) => n + m.count, 0)), own = new THREE.Matrix4(), tint = new THREE.Color();
    Object.assign(one, { castShadow: first.castShadow, receiveShadow: first.receiveShadow, renderOrder: first.renderOrder });
    let n = 0;
    for (const m of list) for (let i = 0; i < m.count; i++, n++) {
      m.getMatrixAt(i, own);
      one.setMatrixAt(n, own.premultiply(at.multiplyMatrices(home, m.matrixWorld)));
      if (m.instanceColor) { m.getColorAt(i, tint); one.setColorAt(n, tint); }
    }
    root.add(one);
    gone.push(...list);
  }
  // un pezzo unito può avere figli che si muovono: restano al loro posto, sotto un gruppo vuoto
  for (const m of gone) {
    const rest = m.children.filter((c) => !gone.includes(c as THREE.Mesh));
    if (rest.length) { const g = new THREE.Group(); g.position.copy(m.position); g.quaternion.copy(m.quaternion); g.scale.copy(m.scale); g.add(...rest); m.parent!.add(g); }
  }
  for (const m of gone) m.removeFromParent();
}

/** Tutto ciò che si vede di un materiale, in una riga. */
function look(m: THREE.Material): string {
  const show = (v: unknown) => (v instanceof THREE.Color ? v.toArray().join() : v instanceof THREE.Texture ? v.uuid : v !== null && typeof v === 'object' ? JSON.stringify(v) : String(v));
  return Object.entries(m).filter(([k]) => !['uuid', 'version', 'name', 'id', '_listeners'].includes(k)).map(([k, v]) => `${k}=${show(v)}`).join(';');
}

/** Una copia dei triangoli da start in poi, con soli attributi in virgola mobile e un indice, così i pezzi si possono unire. */
function piece(from: THREE.BufferGeometry, start: number, count: number): THREE.BufferGeometry {
  const { index } = from, total = index ? index.count : from.attributes.position.count, end = Math.min(total, start + count);
  const map = new Map<number, number>(), order: number[] = [], list: number[] = [];
  for (let i = start; i < end; i++) {
    const v = index ? index.getX(i) : i;
    let n = map.get(v);
    if (n === undefined) { map.set(v, n = order.length); order.push(v); }
    list.push(n);
  }
  const out = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(from.attributes)) {
    const size = a.itemSize, data = new Float32Array(order.length * size);
    order.forEach((v, i) => { for (let c = 0; c < size; c++) data[i * size + c] = a.getComponent(v, c); });
    out.setAttribute(name, new THREE.BufferAttribute(data, size));
  }
  return out.setIndex(list);
}
