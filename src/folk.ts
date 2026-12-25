import * as THREE from 'three';
import { ball, limb, loft, surface, tone, tube, type Paint, type V3 } from './model';
import { BLINK, WALK, man, stride, woman, wool, type Face, type Woman } from './people';

/** Chi si incontra per strada: ogni persona con il suo volto, il suo costume e le sue cose. */

const blink = (face: Face, step: number): Face => (step === BLINK ? { ...face, shut: true } : face);
const place = (o: THREE.Object3D, x: number, y: number, z: number, turn = 0) => { o.position.set(x, y, z); o.rotation.z = turn; return o; };

/** Balze d'orlo: s corre lungo la stoffa, t la attraversa. */
const garden = (ground: string, petal: string, leaf = '#5a9a4a', heart = '#ffd06a') => (s: number, t: number) => {
  const x = ((s % 5) + 5) % 5 - 2.5, y = (t - 0.5) * 4, d = Math.hypot(x, y);
  return t < 0.12 || t > 0.88 ? heart : d < 0.45 ? heart : d < 1.2 ? petal : Math.abs(Math.abs(x) - 1.8 - y * 0.35) < 0.35 && Math.abs(y) < 1 ? leaf : ground;
};
const stripes = (...colors: string[]) => (_s: number, t: number) => colors[Math.min(colors.length - 1, Math.floor(Math.max(0, t) * colors.length))];
const zigzag = (ground: string, line: string, rim: string) => (s: number, t: number) => (t < 0.14 || t > 0.86 ? rim : Math.abs(t - 0.5 - (Math.abs((((s / 3.4) % 1) + 1) % 1 - 0.5) - 0.25) * 1.5) < 0.13 ? line : ground);

/** Bastone da passeggio, con i nodi del legno. */
const staff = (x: number, z: number, high: number, tip = 0) => tube([[x + tip, 0.5, z + 2], [x + 0.3, high * 0.5, z + 0.8], [x, high, z]], [0.75, 0.95, 1.2], (u, v) => tone('#80562f', Math.sin(v * 38) > 0.86 ? 0.55 : Math.sin(u * 12 + v * 20) > 0.4 ? 1.2 : 0.95), { nu: 12, nv: 50 });
/** Cestino intrecciato con il manico. */
function basket(x: number, y: number, z: number, wide = 5.6): THREE.Group {
  const g = new THREE.Group(), weave: Paint = (u, v) => (Math.sin(u * 75) * Math.sin(v * 24) > 0 ? '#d2a45c' : '#8f6532');
  g.add(loft([[7, wide, wide * 0.8], [6.2, wide * 1.02, wide * 0.82], [3, wide * 0.9, wide * 0.74], [0.4, wide * 0.68, wide * 0.55], [0, 0.2, 0.2]], (u, v) => (v < 0.1 ? '#7a5228' : (weave as (u: number, v: number, p: THREE.Vector3) => string)(u, v, new THREE.Vector3())), { nu: 60, nv: 30 }));
  g.add(tube([[-wide, 6.6, 0], [-wide * 0.8, 11, 0], [0, 13.2, 0], [wide * 0.8, 11, 0], [wide, 6.6, 0]], [0.6, 0.6, 0.6, 0.6, 0.6], (_u, v) => (Math.sin(v * 70) > 0 ? '#c99a50' : '#80582c'), { nu: 10 }));
  return place(g, x, y, z) as THREE.Group;
}
/** Una maschera di legno sul viso. */
export function visor(color: string, mark: string, eyes = '#0d0a10', long = 0): THREE.Group {
  const g = new THREE.Group();
  g.add(surface((u, v) => {
    const a = (u - 0.5) * 2.9, y = 5.4 - v * (11.4 + long), k = Math.sqrt(Math.max(0, 1 - ((y + long * 0.5) / (5.9 + long * 0.5)) ** 4)), x = Math.sin(a) * 4.9 * k, s = Math.abs(x);
    const nose = y < 1.4 && y > -1.9 ? (1.4 - y) * 0.62 * Math.exp(-((x / 0.8) ** 2)) : 0;
    return [x, y, 3 + Math.cos(a) * 3.2 * k + nose + (y > 1.2 && y < 2.4 ? 0.5 : 0) + Math.exp(-(((s - 2.6) / 1.1) ** 2) - (((y + 1.2) / 1) ** 2)) * 0.6];
  }, (_u, v, p) => {
    const s = Math.abs(p.x);
    if (((s - 1.95) / 1.15) ** 2 + ((p.y - 0.5 - s * 0.05) / 0.62) ** 2 < 1) return eyes;
    if (s < 1.7 && Math.abs(p.y + 3.4 - s * s * 0.08) < 0.32) return '#2a1414';
    if (v < 0.04 || v > 0.965) return tone(color, 0.55);
    if (p.y > 3.2 && Math.abs(s - (p.y - 3.2) * 0.9) < 0.35) return mark;
    if (Math.abs(s - 2.4 - Math.sin(p.y * 1.6) * 0.25) < 0.26 && p.y < -0.8 && p.y > -4.4) return mark;
    return Math.sin(p.y * 2.3 + Math.sin(p.x * 0.8) * 1.4) > 0.88 ? tone(color, 0.82) : color;
  }, 90, 80));
  return g;
}

// ---- Arcu de Luna e i dintorni ----

/** Nonna Elene: nera la gonna con la balza rossa, grembiule viola, scialle fiorito e bastone. */
export function elder(step: number): THREE.Group {
  const w = woman(step, {
    face: blink({ skin: '#d49c78', old: true, hair: '#dcd8d4', iris: '#5a3a24', lips: '#a86458' }, step),
    skirt: { color: '#352c40', hem: '#c9a24a', band: garden('#8a2630', '#ffb84a', '#d8d0a0', '#e8c060'), wide: 15 }, bodice: '#6a2432', trim: '#d9b25c',
    apron: ['#5b4a78', garden('#43345e', '#e86a4a', '#8fb86a')], shawl: ['#5e2a36', '#e0b45a', '#d8583e'], jacket: null, pendant: '#d9b25c', hunch: 0.17,
    veil: { color: '#43354e', edge: '#c23a40', band: '#d9b25c', long: 9, wing: 0.6 }, hands: { right: [[11.4, 36, 9.6], [10.4, 33.6, 13]], left: [[-6.4, 34, 9.4], [-1.8, 32.4, 11]] }, curl: 0.9,
  });
  w.all.add(staff(12.6, 14.6, 38, w.swing));
  return w.all;
}

const black = { ragas: '#2b2631', hat: 'berritta' as const };
/** Il padre di Atzara: pastore, barba corta nera, corpetto rosso. */
export const shepherd = (step: number) => man(step, { ...black, face: blink({ skin: '#c98d66', man: true, hair: '#2c1e18', beard: 'corta', iris: '#4a2e1c' }, step), vest: '#8e2430', trim: '#ffd06a' }).all;

/** Pelle di pecora sulle spalle: ciocche che scendono a file. */
const fleece = (light: string, dark: string, { top = 49, long = 22, wide = 10.6, gap = 0.09 } = {}) => surface((u, v) => {
  const w = gap + u * (1 - gap * 2), a = w * Math.PI * 2, lock = Math.max(0, Math.sin(v * 30 + Math.sin(a * 11) * 2)) * 0.55, r = 3.6 + (wide - 3.6) * Math.min(1, v * 4.5) ** 0.6 + v * 1.8 + lock;
  return [Math.sin(a) * r, top - v * (long + Math.sin(a * 13) * 0.9), Math.cos(a) * r * 0.76 + 0.2];
}, (u, v) => { const k = Math.sin(v * 30 + Math.sin(u * 69) * 2) * 0.6 + Math.sin(u * 150 + v * 30) * 0.4; return k > 0.35 ? light : k < -0.45 ? tone(dark, 0.72) : dark; }, 170, 60);

/** Tziu Gavinu, il viandante: barba bianca, mastruca e bastone. */
export function wanderer(step: number): THREE.Group {
  const m = man(step, { ...black, face: blink({ skin: '#c48c68', man: true, old: true, hair: '#ece8e0', beard: 'lunga', iris: '#4a6a7a' }, step), vest: '#5a3a28', trim: '#c9a24a', legs: { trousers: '#d8ccb4' }, hands: { right: [[12.4, 36.4, 7.6], [11, 34.6, 11]] }, sleeves: { curl: 1 } });
  m.top.add(fleece('#efe5cf', '#c9b896'));
  m.all.add(staff(13.2, 10.8, 50, m.swing * 2));
  return m.all;
}
const jana0: Woman = {
  face: { skin: '#f2cda8', hair: '#e8ecf6', iris: '#d89a2a', brow: '#a8a4b4', lips: '#c8544a' }, skirt: { color: '#b02f2c', hem: '#ffd86a', band: zigzag('#ffe9a0', '#b02f2c', '#ffffff'), wide: 14 },
  bodice: '#8a2230', trim: '#ffd86a', hair: 'sciolti', pendant: '#fff0b0', apron: ['#fff2d0', zigzag('#ffe08a', '#d8583e', '#ffffff')], hands: { left: [[-10, 38, 8], [-13, 41, 11.6]], right: [[10, 38, 8], [13, 41, 11.6]] }, curl: 0.15,
};
export const jana = (step: number) => woman(step, { ...jana0, face: blink(jana0.face, step) }).all;
/** La madre, nel ricordo: azzurra, con i capelli castani e il velo chiaro. */
export const mother = (step: number) => woman(step, {
  face: blink({ skin: '#ecc09a', hair: '#5a3722', iris: '#3f6a4a' }, step), skirt: { color: '#4f72a8', hem: '#ffe9b0', band: garden('#2f4f86', '#ffe9b0', '#9ac0e8', '#ffffff') }, bodice: '#36558c', trim: '#ffe9b0',
  apron: ['#e9eef8', garden('#c8d6ee', '#4f72a8', '#8fb0d8')], hair: 'trecce', veil: { color: '#fbf8f2', edge: '#ffe9b0', band: '#a8c0e4', long: 13 }, pendant: '#e8f0ff',
}).all;

// ---- la miniera ----

/** Efis, minatore: elmetto di cuoio con il lume, camicia sporca, piccone in spalla. */
export function miner(step: number): THREE.Group {
  const m = man(step, {
    face: blink({ skin: '#ad7850', man: true, hair: '#6a4526', beard: 'corta', iris: '#4a5a3a' }, step), shirt: '#c4b290', vest: '#6e4e30', trim: '#a87c48', ragas: null, hat: 'elmetto', scarf: '#a83a2e', body: 1.05, buttons: '#8a6a40',
    legs: { trousers: '#6a5642', gaiter: '#3a2a20', shoe: '#2e211a', buttons: '#5a4430' }, hands: { right: [[8.6, 40.6, 8.8], [7, 43, 10]] }, sleeves: { curl: 1.1 },
  });
  const wood: Paint = (u, v) => tone('#8a5c34', Math.sin(u * 12 + v * 26) > 0.4 ? 1.2 : 0.9);
  m.top.add(tube([[8.2, 34, 13], [8, 48, 4.4], [8.4, 61, -5.4]], [0.95, 0.9, 1], wood, { nu: 12 }), tube([[0.6, 56.6, -7.6], [4.4, 60.4, -6.4], [8.4, 61.6, -5.6], [12.6, 60.2, -6.2], [17, 55.6, -8]], [0.15, 1.1, 1.8, 1.2, 0.15], '#aab4c0', { flat: 0.6, metal: true }));
  for (const [x, y, z] of [[-3, 42, 5.8], [4, 37, 5.4], [-5, 38, 4.6]] as V3[]) m.top.add(ball([x, y, z], [1.3, 0.9, 0.5], '#4f3a28', 10)); // macchie di terra
  return m.all;
}
/** Luxia separa il minerale: fazzoletto rosso annodato, maniche rimboccate, setaccio. */
export function sorter(step: number): THREE.Group {
  const w = woman(step, {
    face: blink({ skin: '#c68a62', hair: '#231712', iris: '#3a2416', lips: '#b04a3e' }, step), skirt: { color: '#6a5d4c', hem: '#4a3c2e', band: stripes('#8a7452', '#a8382e', '#8a7452'), folds: 20 }, bodice: '#4a4a54', trim: '#c9a24a', shirt: '#e4d8c0',
    apron: ['#a8937a', stripes('#8f7a60', '#8f7a60')], hair: 'trecce', veil: { color: '#b8382e', edge: '#ffd06a', tied: true }, hands: { left: [[-6.6, 34, 10], [-2, 33.4, 12]], right: [[6.6, 34, 10], [2, 33.4, 12]] }, curl: 0.7,
  });
  const ore: Paint = (u, v) => (Math.sin(u * 60) * Math.sin(v * 40) > 0.5 ? '#8fe4ff' : Math.sin(u * 37 + v * 51) > 0 ? '#5a5460' : '#3c3844');
  w.top.add(limb([0, 32.2, 14], [0, 34.8, 14], 6.6, 7, (_u, v) => (Math.sin(v * 9) > 0 ? '#c49a58' : '#8f6532')), ball([0, 34.4, 14], [6.2, 1.8, 6.2], ore, 30));
  return w.all;
}
/** Su Mere, il padrone della miniera: un cappotto vuoto, il cilindro, il cristallo che gli ha mangiato il braccio. */
export function master(step: number): THREE.Group {
  const m = man(step, {
    face: { skin: '#b9aab0', man: true, old: true, hair: '#9a94a4', beard: 'baffi', glow: '#8fe4ff' }, shirt: '#2a2633', vest: '#3a2f4a', trim: '#8fd8ff', belt: '#1a1620', ragas: null, body: 1.08, buttons: '#8fd8ff',
    legs: { trousers: '#231f2b', gaiter: '#17141d', shoe: '#0f0c14', buttons: '#5fa8d0', loose: 0 }, sleeves: { over: wool('#2c2737'), long: true, edge: '#8fd8ff', skin: '#d8d2de', thick: 1.1 }, hands: { right: [[11.4, 33, 8], [9.6, 29.6, 11]] },
  });
  const coat: Paint = (u, v, p) => (Math.min(u, 1 - u) < 0.03 || v > 0.965 ? '#8fd8ff' : Math.min(u, 1 - u) < 0.09 ? '#4a3f5c' : (wool(tone('#2c2737', Math.sin(u * 60) > 0.5 ? 1.35 : 1)) as (u: number, v: number, p: THREE.Vector3) => string)(u, v, p));
  m.top.add(surface((u, v) => { const w = 0.05 + v * 0.045 + u * (0.9 - v * 0.09), a = w * Math.PI * 2, r = 9.8 - Math.sin(Math.min(1, v * 2.6) * Math.PI) * 1.1 + v ** 1.4 * 6.4 + Math.sin(a * 7) * 0.7 * v; return [Math.sin(a) * r, 47 - v * 41, Math.cos(a) * r * 0.78 - v * 1.4]; }, coat, 130, 50));
  m.top.add(surface((u, v) => { const a = (0.13 + u * 0.74) * Math.PI * 2; return [Math.sin(a) * (5 + v * 3.4), 46.4 + v * 9.4, Math.cos(a) * (4.8 + v * 2.2)]; }, (_u, v) => (v > 0.88 ? '#8fd8ff' : '#383044'), 50, 12)); // il colletto alto
  const felt: Paint = (u, v) => tone('#221d2c', Math.sin(u * 13 + v * 5) > 0.6 ? 1.5 : 1);
  m.top.add(surface((u, v) => { const a = u * Math.PI * 2, r = 4.8 + v * 4.6; return [Math.sin(a) * r, 59.4 + Math.abs(Math.sin(a)) * v * 1.6 - v * 0.4, Math.cos(a) * r * 1.02]; }, felt, 60, 8), loft([[59, 5, 5.4], [64, 4.7, 5.1], [70, 5.2, 5.6], [70.6, 5, 5.4], [70.8, 0.1, 0.1]], (u, v, p) => (p.y < 61.6 ? '#8fd8ff' : (felt as (u: number, v: number) => string)(u, v)), { nv: 40 }));
  const shard = (a: V3, b: V3, r: number, c: string) => m.top.add(limb(a, b, r, 0.15, c, true));
  const ice: Paint = (u, v) => (Math.sin(u * 25) * Math.sin(v * 14) > 0.3 ? '#d8f8ff' : Math.sin(u * 25) > 0 ? '#7fd0f4' : '#4aa4dc');
  m.top.add(tube([[-8, 46, 0], [-13, 40, 2], [-14.6, 32, 7]], [4.6, 5.2, 5.6], ice, { metal: true }), ball([-15, 29.6, 8], [6.2, 6.2, 6.2], ice, 9, true));
  ([[[-9, 47, 0], [-15, 63, -3], 2.8], [[-12, 42, 2], [-24, 51, 1], 2.5], [[-14, 34, 5], [-27, 38, 6], 2.7], [[-16, 29, 8], [-25, 22, 14], 2.6], [[-14, 27, 9], [-13, 16, 15], 2.4], [[-6, 48, -3], [-7, 61, -7], 2], [[-11, 45, -3], [-20, 58, -7], 1.8]] as [V3, V3, number][]).forEach(([a, b, r], i) => shard(a, b, r, i % 2 ? '#d8f8ff' : '#4fb0e4'));
  return m.all;
}

// ---- la città delle maschere ----

/** Bastianu: ricci neri, gilè rosso, camicia aperta, launeddas. Da vecchio, il cantadore. */
function musician(step: number, old: boolean): THREE.Group {
  const hair = old ? '#ece8e0' : '#2a1a14', face: Face = blink({ skin: old ? '#c08a68' : '#cc9068', man: true, old, hair, iris: '#3f6a4a', beard: old ? 'piena' : undefined, stubble: !old }, step);
  const m = man(step, { face, vest: old ? '#7a3a2a' : '#b8362c', trim: '#ffd06a', ragas: null, scarf: old ? '#8a2f2a' : '#e0a040', belt: '#2f5a6a', legs: { trousers: old ? '#4a4038' : '#3f4a62', gaiter: '#5a3c28', shoe: '#3a261a', loose: 0.2, buttons: '#c9a24a' }, hands: { left: [[-2.8, 39, 10.4], [1.4, 38.4, 13]], right: [[3.4, 40.6, 10.4], [-0.8, 40, 13]] }, sleeves: { curl: 1 } });
  const curls = new THREE.Group();
  for (let i = 0; i < 74; i++) { // ricci: tante piccole ciocche tutt'attorno, libera la fronte
    const a = i * 2.39996, k = i / 74, b = Math.acos(1 - k * (1.35)), front = Math.cos(a) > 0.2;
    if (front && b > 1.02) continue;
    if (Math.abs(Math.sin(a)) > 0.9 && b > 1.75) continue;
    const r = 1 + Math.sin(i * 5.3) * 0.06; curls.add(ball([Math.sin(a) * Math.sin(b) * 4.7 * r, 0.7 + Math.cos(b) * 5.7 * r, Math.cos(a) * Math.sin(b) * 5.1 * r - 0.3], [1.35, 1.25, 1.35], (u, v) => tone(hair, Math.sin(u * 12 + v * 13 + i) > 0.35 ? (old ? 1 : 1.75) : Math.sin(u * 12 + v * 13 + i) < -0.5 ? 0.7 : (old ? 0.88 : 1.1)), 12));
  }
  m.top.add(place(curls, 0, 55.4, 0.7));
  for (const [x, l, c] of [[-1.7, 17, '#dcb670'], [0.2, 25, '#c89a52'], [2, 14, '#e8c884']] as const) m.top.add(limb([x * 0.35, 51.9, 6.6], [x * 1.7, 51.9 - l, 7 + l * 0.36], 0.62, 0.75, (_u, v) => (Math.sin(v * l * 1.5) > 0.88 ? '#5f3e20' : c)));
  if (!old) return m.all;
  const cloth: Paint = (u, v, p) => (v > 0.95 ? '#c9a24a' : Math.min(u, 1 - u) < 0.05 ? '#a8382a' : (wool(tone('#5a4a42', Math.sin(u * 60 + v * 4) > 0.5 ? 1.3 : 1)) as (u: number, v: number, p: THREE.Vector3) => string)(u, v, p));
  m.top.add(surface((u, v) => { const a = (0.13 + u * 0.74) * Math.PI * 2, r = 4.4 + Math.min(1, v * 5) ** 0.7 * 5.8 + v * 4 + Math.sin(a * 8) * 0.6 * v; return [Math.sin(a) * r, 49.4 - v * 36, Math.cos(a) * r * 0.78 - 0.6]; }, cloth, 120, 44));
  return m.all;
}
export const piper = (step: number) => musician(step, false);
export const bard = (step: number) => musician(step, true);

const gown: Woman = {
  face: { skin: '#dba47c', hair: '#3a241a', iris: '#4a3020' }, skirt: { color: '#5c4a78', hem: '#c9a24a', band: garden('#3c2f56', '#d8583e', '#c9a24a') }, bodice: '#43305e', trim: '#e0b45a', jacket: '#6a2f4a',
  apron: ['#2f2844', garden('#4a2f4a', '#e0b45a', '#6a9a5a')], veil: { color: '#efe6d6', edge: '#c9a24a', band: '#b8646a', long: 12 }, pendant: '#ffd06a',
};
/** La gente della città: metà nasconde ancora il viso. */
export function masked(step: number): THREE.Group {
  const m = man(step, { ...black, face: { skin: '#c08a66', man: true, hair: '#2c1e18' }, vest: '#2f4a5e', trim: '#c9a24a', band: '#7a2430' });
  m.top.add(place(visor('#ece2d2', '#5f7f9a'), 0, 55.4, 1.4));
  return m.all;
}
export function veiled(step: number): THREE.Group { const w = woman(step, gown); const face = place(visor('#f0e8da', '#c25a62'), 0, -0.7, 1.4); face.scale.set(0.86, 0.86, 0.9); w.face.add(face); return w.all; }
export const freed = (step: number) => man(step, { ...black, face: blink({ skin: '#c78c66', man: true, hair: '#4a3222', beard: 'baffi', stubble: true, iris: '#5a4a2a' }, step), vest: '#2f4a5e', trim: '#c9a24a', band: '#7a2430' }).all;
/** Grazia, la sorella di Bastianu: verde bosco, capelli neri intrecciati. */
export const sister = (step: number) => woman(step, {
  face: blink({ skin: '#cf946c', hair: '#241510', iris: '#3f6a4a', lips: '#c04a40' }, step), skirt: { color: '#2f665c', hem: '#ffd06a', band: garden('#8e2a30', '#ffd06a', '#7ac08a', '#fff0c0') }, bodice: '#a82f34', trim: '#ffd06a',
  apron: ['#f4ead6', garden('#2f665c', '#e8583e', '#9ad0a0')], hair: 'trecce', veil: { color: '#fbf3e2', edge: '#ffd06a', band: '#d8583e', long: 11 }, pendant: '#ffd06a',
}).all;

/** Mamuthone: vello nero a ciocche, maschera di pero, fazzoletto, i campanacci sulla schiena. */
export function bells(step: number): THREE.Group {
  const m = man(step, { face: { skin: '#5a4030', man: true }, vest: '#1f1a1c', trim: '#1f1a1c', ragas: null, legs: { trousers: '#3a2f2a', gaiter: '#1f1918', shoe: '#4a3020', buttons: '#6a4a30' }, body: 1.12, sleeves: { over: (u, v) => (Math.sin(u * 60 + v * 20) * Math.sin(v * 50) > 0.2 ? '#51453f' : '#231c1c'), long: true, edge: '#2f2624', skin: '#9a7050', thick: 1.45 }, hands: { left: [[-15.4, 30, 4 + stride(step) * 3], [-14.6, 26, 6]], right: [[15.4, 30, 4 - stride(step) * 3], [14.6, 26, 6]] } });
  m.top.add(fleece('#5c4f48', '#2b2322', { top: 50, long: 32, wide: 12.4, gap: 0 }));
  m.top.add(place(visor('#2e1d16', '#160d0a', '#c09aff', 1.6), 0, 55, 1.6));
  m.top.add(surface((u, v) => { const a = (0.14 + u * 0.72) * Math.PI * 2, b = Math.min(1, v * 1.6) * 1.8, low = Math.max(0, v - 0.6) / 0.4; return [Math.sin(a) * (Math.sin(b) * 6 + low * 3.4), 56 + Math.cos(b) * 7.2 - low * 7, Math.cos(a) * (Math.sin(b) * 6.4 + low * 3) - 0.2]; }, (u, v) => (v > 0.94 ? '#c9a24a' : Math.sin(u * 42) * Math.sin(v * 26) > 0.72 ? '#d8a86a' : tone('#6e4326', Math.sin(u * 40 + v * 4) > 0.5 ? 1.25 : 1)), 80, 36)); // su muncadore
  const brass: Paint = (u, v) => (v > 0.88 ? '#6a4418' : v < 0.14 ? '#e8c070' : Math.sin(u * 19) > 0.3 ? '#c8933e' : '#96682a');
  for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - (r % 2); i++) { const x = (i - (3 - (r % 2)) / 2) * 5.6, y = 49 - r * 6.6 + Math.sin(i * 2 + step * 0.8) * 0.7, z = -10.6 - (r % 2) * 1.2; m.top.add(tube([[x, y, z], [x * 1.04, y - 3, z - 1.6], [x * 1.08, y - 7, z - 2.4]], [1.2, 2.5, 3.1], brass, { metal: true, nu: 18 })); }
  for (const s of [-1, 1]) m.top.add(tube([[s * 6.4, 49, -4], [s * 7.4, 45, 7.6], [s * 3, 36, 10], [s * 1, 30, 10.4]], [0.9, 0.9, 0.9, 0.9], '#7a4c28', { nu: 10 }));
  return m.all;
}
/** Issohadore: giubba rossa, maschera bianca, berritta e la fune di giunco. */
export function roper(step: number): THREE.Group {
  const m = man(step, { ...black, face: { skin: '#c98f68', man: true, hair: '#2a1a14' }, vest: '#b02a2c', trim: '#ffd06a', ragas: '#2f2436', belt: '#c9a24a', legs: { trousers: '#f3ecdc', gaiter: '#231e26' }, sleeves: { over: wool('#b02a2c'), long: true, edge: '#ffd06a' }, hands: { left: [[-10.6, 36, 10], [-13, 32, 14]] }, band: '#c9a24a' });
  m.top.add(place(visor('#f4ede2', '#d8c0b0', '#b58cff'), 0, 55.4, 1.4));
  for (let i = 0; i < 13; i++) { const t = i / 12; m.top.add(ball([-8 + t * 15.6, 47 - t * 12.6, 6.6 + Math.sin(t * Math.PI) * 1.4], [1.15, 1.15, 1.15], i % 2 ? '#ffd880' : '#d8a040', 12, true)); } // la bandoliera di sonagli
  m.top.add(surface((u, v) => { const x = (u - 0.5) * 6; return [7.4 + x * 0.35, 33 - v * 15 - Math.abs(u - 0.5) * 2, 5 - x * 0.7 + Math.sin(v * 5) * 0.4]; }, (u, v) => (v > 0.88 ? '#ffd06a' : Math.sin(u * 14) * Math.sin(v * 26) > 0.4 ? '#e0b45a' : '#8a2f5a'), 20, 26)); // lo scialle in vita
  const loop = (i: number, r: number): V3 => { const a = i / 14 * Math.PI * 2; return [-14 + Math.sin(a) * 6.6 * r, 25 + Math.cos(a) * 8.6 * r, 14.6 + Math.sin(a * 2 + r * 9)]; };
  for (const r of [1, 0.86]) m.top.add(tube(Array.from({ length: 15 }, (_, i) => loop(i, r)), Array(15).fill(0.7), (u, v) => (Math.sin(v * 150 + u * 6) > 0 ? '#dcbc7a' : '#a07c44'), { nu: 8, nv: 110 }));
  return m.all;
}

// ---- il laghetto, l'isola, il santuario ----

/** Una pana: lava nell'acqua i panni di un bambino, e non alza mai la testa. */
export function washer(step: number): THREE.Group {
  const w = woman(step, {
    face: { skin: '#b9ccd0', hair: '#1f2c36', iris: '#2a5a6a', glow: '#c8fff8', lips: '#6a8a98', brow: '#4a6472', tears: '#8ff0f4' }, skirt: { color: '#8fa9b4', hem: '#d4f4f4', band: stripes('#b8d4da', '#7f9ca8', '#5fb4c0'), folds: 18 }, bodice: '#6a8490', trim: '#d4e6ea', shirt: '#dbe9ea',
    hair: 'sciolti', shoes: '#8fa9b4', pendant: '#7fd8e0', hands: { left: [[-5, 35.4, 10.6], [-1.6, 33, 12]], right: [[5, 35.4, 10.6], [1.6, 33, 12]] }, curl: 0.9,
  });
  w.face.rotation.x = 0.2;
  w.top.add(surface((u, v) => [(u - 0.5) * (9.6 + v * 3), 34 - v * 16 + Math.cos(u * 9) * 0.7, 13 + Math.sin(u * 16 + v * 3) * 1.1 - v], (u, v) => (v > 0.93 ? '#7fd8e0' : v > 0.84 && Math.sin(u * 40) > 0 ? '#8fc8d8' : tone('#eef6f8', Math.sin(u * 16 + v * 3) > 0.4 ? 1 : Math.sin(u * 16 + v * 3) < -0.4 ? 0.74 : 0.88)), 60, 24)); // il lenzuolino
  for (let i = 0; i < 6; i++) w.all.add(ball([-5 + i * 2.2, 16 - (i * 5 + step * 2) % 13, 14.4], [0.55, 1.1, 0.55], '#9fe8f0', 8, true));
  return w.all;
}
/** Tzia Rosa: vedova, nero su nero, con la cena al braccio. */
export function rosa(step: number): THREE.Group {
  const w = woman(step, {
    face: blink({ skin: '#cf9a78', old: true, hair: '#b8b4b8', iris: '#4a3a2a', lips: '#a85a50' }, step), skirt: { color: '#2b2534', hem: '#4a3f5c', band: stripes('#2b2534', '#453a58', '#2b2534', '#453a58') }, bodice: '#241f2c', trim: '#5a4e70', shirt: '#e8e0d8', jacket: '#2b2534', long: true,
    apron: ['#1f1a27', stripes('#453a58', '#2b2534')], shawl: ['#2f2838', '#5a4e70', null], veil: { color: '#262030', edge: '#5a4e70', long: 10, wing: 0.6 }, pendant: '#c8442a', hands: { left: [[-9.4, 35, 8], [-11, 32.6, 10]] }, curl: 1,
  });
  w.top.add(basket(-11.4, 20.6, 10.4), ball([-11.4, 27.6, 10.4], [5, 2.4, 4], (u, v) => (Math.sin(u * 50) * Math.sin(v * 30) > 0.2 ? '#d8483a' : '#f6eeda'), 26), tube([[-14.4, 28, 11], [-11, 31, 11.4], [-8, 29.4, 11]], [1.2, 1.7, 1.2], '#d8a058', { nu: 12 }));
  return w.all;
}
/** Tziu Bisente, il vignaiolo: cappello di paglia, grembiule e un grappolo in mano. */
export function vintner(step: number): THREE.Group {
  const m = man(step, { face: blink({ skin: '#c0835c', man: true, old: true, hair: '#8a7a6a', beard: 'baffi', stubble: true, iris: '#4a3a24' }, step), vest: '#4a5a34', trim: '#c9a24a', hat: 'paglia', ragas: '#4a3a2e', legs: { gaiter: '#4a3626' }, hands: { right: [[10.6, 35.4, 9], [10.8, 32.6, 12]] }, sleeves: { curl: 1 } });
  m.top.add(surface((u, v) => { const a = (u - 0.5) * (1.7 + v * 0.2); return [Math.sin(a) * (8 + v * 3.4), 34.6 - v * 13.6, Math.cos(a) * (6.6 + v * 2.8) + 0.5]; }, (u, v) => (v > 0.94 || Math.min(u, 1 - u) < 0.05 ? '#7a5a38' : Math.hypot((u - 0.3) * 9, (v - 0.6) * 9) < 1.4 || Math.hypot((u - 0.66) * 11, (v - 0.35) * 9) < 1 ? '#7a3a58' : tone('#c9b088', Math.sin(u * 30) > 0.5 ? 1.12 : 0.95)), 50, 30));
  for (let i = 0; i < 26; i++) { const row = Math.floor(Math.sqrt(i * 1.7)), a = i * 2.4, r = 2.7 * (1 - row / 9); m.top.add(ball([11.2 + Math.sin(a) * r, 31.6 - row * 1.35, 12.2 + Math.cos(a) * r], [1.15, 1.2, 1.15], (u, v) => (Math.hypot(u - 0.9, v - 0.3) < 0.14 ? '#d0a8ee' : ['#5c2f70', '#74408e', '#4a2460'][i % 3]), 10)); }
  m.top.add(ball([13.6, 33.6, 12.6], [2.6, 0.5, 2.2], '#6f9a3a', 10), limb([11.2, 32, 12], [10.8, 36.4, 11], 0.4, 0.4, '#7a5a30'));
  return m.all;
}
/** Tzia Filumena: gonna color ruggine, scialle d'ocra e un cestino d'erbe. */
export function herbalist(step: number): THREE.Group {
  const w = woman(step, {
    face: blink({ skin: '#c68c68', old: true, hair: '#9a9490', iris: '#4f6a3a', lips: '#a85a48' }, step), skirt: { color: '#8a4430', hem: '#e0a83c', band: zigzag('#5a2a20', '#e0a83c', '#c25a3a') }, bodice: '#4f5f34', trim: '#e0a83c', shawl: ['#d09a38', '#7a3a2a', '#8a4430'],
    apron: ['#6f7a48', garden('#4f5a34', '#e8d080', '#a8c070')], veil: { color: '#ecdcb0', edge: '#c98a30', tied: true }, hands: { left: [[-9.4, 35, 8], [-11, 32.6, 10]] }, curl: 1,
  });
  w.top.add(basket(-11.4, 20.6, 10.4));
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 1.4 + (i % 3) * 1.2, x = -11.4 + Math.sin(a) * r, z = 10.4 + Math.cos(a) * r * 0.8, h = 30.6 + (i % 4) * 1.5; w.top.add(limb([x, 26, z], [x + Math.sin(a) * 1.6, h, z + Math.cos(a)], 0.34, 0.24, '#5f8a3e'), ball([x + Math.sin(a) * 1.7, h, z + Math.cos(a)], [0.85, 1.25, 0.85], ['#b48ae8', '#f4e08a', '#8abf5a', '#ffffff'][i % 4], 8)); }
  return w.all;
}

/** Mariedda, otto anni, con le trecce e il vestito giallo: una bambina, non una donna piccola. */
export function girl(step: number): THREE.Group {
  const w = woman(step, {
    face: blink({ skin: '#dda27a', hair: '#4e2f1e', iris: '#4a7a8a', child: true, lips: '#c8584e' }, step), skirt: { color: '#e0a234', hem: '#fff2d0', band: garden('#c8703a', '#fff2d0', '#7aa04a', '#ffffff'), top: 33, wide: 13, folds: 16, floor: 9 }, bodice: '#3f7a94', trim: '#fff0c0', shoes: null,
    hands: step && step <= WALK ? undefined : { left: [[-9.6, 31, 5.6], [-10.4, 27.4, 8]], right: [[8.2, 40, 9], [9.4, 44, 11]] }, curl: 0.3,
  });
  // sotto la gonna corta si vedono le gambe: i piedi della donna si spostano qui
  const swing = w.swing;
  for (const s of [-1, 1]) { const z = swing * s * 4.4, up = Math.max(0, -swing * s) * 1.6; w.all.add(tube([[s * 3, 14, z * 0.3], [s * 3.1, 8, z * 0.7], [s * 3.2, 2.6 + up, z]], [1.9, 1.8, 1.4], (_u, v) => (v > 0.45 ? (Math.sin(v * 44) > 0 ? '#fff6e6' : '#c8584e') : '#dda27a')), tube([[s * 3.2, 1.7 + up, z - 1], [s * 3.3, 1.7 + up, z + 1.6], [s * 3.5, 1.3 + up, z + 4]], [1.5, 1.7, 1.2], '#7a4a30', { nu: 14 })); }
  w.face.scale.setScalar(1.3); w.face.position.y += 1.2; // la testa grande dei bambini
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) w.face.add(ball([s * (4.7 + i * 0.55), -1.2 - i * 1.35, 0.6 + i * 0.16], [1.15, 1.1, 1.1], (u, v) => tone('#4e2f1e', Math.sin(u * 18 + v * 9 * s) > 0.2 ? 1.5 : 0.9), 12)); w.face.add(ball([s * 7.8, -8.8, 1.6], [1.5, 1, 0.8], '#d8483a', 10), ball([s * 7.9, -10.4, 1.6], [0.9, 1.3, 0.9], '#4e2f1e', 10)); }
  return w.all;
}

/** Tziu Barore: maglia a righe, cappello di paglia, barba bianca e la rete in spalla. */
export function fisher(step: number): THREE.Group {
  const m = man(step, { face: blink({ skin: '#b87a54', man: true, old: true, hair: '#eeeae2', beard: 'piena', iris: '#3f7a94' }, step), vest: '#2f5a7a', trim: '#f3ead8', striped: '#2f5f86', shirt: '#f6eee0', hat: 'paglia', band: '#2f5f86', ragas: null, belt: '#8a5a34', legs: { trousers: '#8a7a60', gaiter: '#c08a64', shoe: '#6a4a30', buttons: '#c08a64', loose: 0.5 }, hands: { left: [[-7.6, 42, 8.4], [-6, 45, 9]] }, sleeves: { shirt: '#f6eee0', curl: 1.1 } });
  const net: Paint = (u, v) => (Math.abs(Math.sin(u * 28 + v * 26)) < 0.32 || Math.abs(Math.sin(u * 28 - v * 26)) < 0.32 ? '#dccba0' : '#6a7a68');
  m.top.add(surface((u, v) => { const a = u * Math.PI * 2; return [-9.6 + Math.sin(a) * (2.4 + Math.sin(v * Math.PI) * 1.8), 49 - v * 23 + Math.cos(a) * 1.4, 1 - v * 6 + Math.cos(a) * (3.4 + Math.sin(v * Math.PI) * 2.6)]; }, net, 60, 60));
  for (let i = 0; i < 6; i++) m.top.add(ball([-13 + (i % 2) * 1.4, 45 - i * 3.6, 2.6 - i * 1.3], [1.4, 1.4, 1.4], (u) => (u > 0.4 && u < 0.6 ? '#fff0d0' : '#e0703a'), 12));
  return m.all;
}

/** Lùmina: l'ultima Jana. Occhi d'ambra, capelli come fili d'argento, una veste che fa luce. */
export function luminous(step: number): THREE.Group {
  const w = woman(step, {
    face: blink({ skin: '#f6d6b2', hair: '#eef0fa', iris: '#ffae2e', brow: '#b0a8bc', lips: '#d0685a' }, step), skirt: { color: '#e4ac40', hem: '#ffffff', band: zigzag('#fff2c0', '#e08a2e', '#ffffff'), wide: 15.4 }, bodice: '#d0862e', trim: '#fff6d8', shirt: '#fffaf0',
    apron: ['#fff4d0', garden('#ffe08a', '#e8783a', '#f4c050', '#ffffff')], hair: 'sciolti', pendant: '#fff2a8', hands: { left: [[-10.4, 38, 8], [-13.6, 41.6, 11]], right: [[10.4, 38, 8], [13.6, 41.6, 11]] }, curl: 0.15,
  });
  for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4, x = Math.sin(a) * 9.4, y = 59 + Math.cos(a) * 7.4; w.top.add(ball([x, y, -1], [0.9, 0.9, 0.9], '#ffffff', 10, true)); for (const [dx, dy] of [[1, 0], [0, 1]]) w.top.add(tube([[x - dx * 2.4, y - dy * 2.4, -1], [x, y, -1], [x + dx * 2.4, y + dy * 2.4, -1]], [0.05, 0.6, 0.05], '#fff2b0', { nu: 6 })); } // sette stelle
  return w.all;
}

/** Tziu Larentu: pastore, con il gabbano d'orbace, il cappuccio e la bisaccia. */
export function herder(step: number): THREE.Group {
  const m = man(step, { face: blink({ skin: '#bb8058', man: true, old: true, hair: '#8e847c', beard: 'piena', iris: '#5a4a2a' }, step), vest: '#3a4a3a', trim: '#8a6a40', hat: null, ragas: '#33291f', legs: { gaiter: '#3a2a1f' }, sleeves: { over: wool('#6a4e36'), long: true, edge: '#3a2a1c', thick: 1.15, curl: 1 }, hands: { right: [[13, 37, 9], [11.6, 35.4, 12]] } });
  const cloth: Paint = (u, v, p) => (v > 0.96 ? '#33241a' : (wool(tone('#6a4e36', Math.sin(u * 62 + v * 5) > 0.5 ? 1.25 : Math.sin(u * 62 + v * 5) < -0.7 ? 0.8 : 1)) as (u: number, v: number, p: THREE.Vector3) => string)(u, v, p));
  m.top.add(surface((u, v) => { const a = (0.075 + u * 0.85) * Math.PI * 2, r = 4.4 + Math.min(1, v * 5) ** 0.7 * 5.8 + v * 4 + Math.sin(a * 8) * 0.6 * v; return [Math.sin(a) * r, 49.4 - v * 36, Math.cos(a) * r * 0.78 - 0.4]; }, cloth, 120, 44));
  m.top.add(surface((u, v) => { const a = (0.135 + u * 0.73) * Math.PI * 2, b = Math.min(1, v * 1.5) * 1.85, low = Math.max(0, v - 0.62) / 0.38; return [Math.sin(a) * (Math.sin(b) * 5.9 + low * 3.6), 55.8 + Math.cos(b) * 7.4 + Math.max(0, 0.2 - v) * 7 - low * 6, Math.cos(a) * (Math.sin(b) * 6.4 + low * 3.2) - Math.max(0, 0.2 - v) * 9]; }, (u, v, p) => (Math.min(u, 1 - u) < 0.03 ? '#33241a' : (cloth as (u: number, v: number, p: THREE.Vector3) => string)(u, v * 0.9, p)), 80, 40)); // il cappuccio
  m.all.add(staff(13.8, 12, 58, m.swing * 2), tube([[13.8, 57, 12], [13.8, 64, 12], [13.8, 67, 15.4], [13.8, 63.6, 17.4]], [1.2, 1.1, 1, 0.7], '#80562f', { nu: 10 }));
  m.top.add(tube([[-7, 48.6, 5], [0, 41, 9.6], [7, 32, 10]], [0.75, 0.75, 0.75], '#3a2a1c', { nu: 8 }), loft([[34, 3.6, 2.2], [31, 4.6, 2.8], [26, 4.8, 3], [23.6, 3.6, 2.2], [23.2, 0.2, 0.2]], (_u, v) => (v < 0.45 ? tone('#b07c4c', v > 0.4 ? 0.6 : 1.1) : '#a06e40'), { nu: 40, nv: 24 }).translateX(8).translateZ(9.4));
  return m.all;
}

