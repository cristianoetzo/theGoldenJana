import * as THREE from 'three';
import { ball, bend, limb, loft, surface, tone, tube, type Paint, type V3 } from './model';

/**
 * Le persone: circa 62 unità, piedi a zero, sguardo verso +z. Corpo, volto e abiti si compongono
 * da pochi pezzi comuni; ognuno ha i suoi colori, i suoi ricami e le sue cose in mano.
 */

/** Passi di una camminata completa. Il passo 0 è fermo, BLINK è fermo a occhi chiusi. */
export const WALK = 16, BLINK = 17;
const walking = (step: number) => step > 0 && step <= WALK;
/** Oscillazione della camminata, da -1 a 1. */
export const stride = (step: number) => (walking(step) ? Math.sin(step / WALK * Math.PI * 2) : 0);

/** Chi vola va da una posa all'altra e ritorno: dal passo 0 al passo FLAP. */
export const FLAP = 4;
export const flap = (step: number, low: number, high: number) => low + (high - low) * (1 - Math.cos(Math.min(1, step / FLAP) * Math.PI)) / 2;

const bell = (x: number, wide: number) => Math.exp(-((x / wide) ** 2));
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ramp = (from: number, to: number, x: number) => { const t = clamp((x - from) / (to - from)); return t * t * (3 - 2 * t); };
const pick = (paint: Paint, u: number, v: number, p: THREE.Vector3) => (typeof paint === 'string' ? paint : paint(u, v, p));

// ---- stoffe ----

/** Una riga di fiori ricamati: s lungo la stoffa, t da 0 a 1 attraverso. */
const flowers = (s: number, t: number, wide: number, ground: string, petal = '#d8332a', heart = '#ffd06a', leaf = '#4f9a4a', every = 4.6) => {
  const x = ((s % every) + every) % every - every / 2, y = (t - 0.5) * wide, d = Math.hypot(x, y);
  if (d < 0.42) return heart;
  if (d < 1.15) return petal;
  return Math.abs(Math.abs(x) - 1.75 - y * 0.3) < 0.32 && Math.abs(y) < 0.9 ? leaf : t < 0.1 || t > 0.9 ? heart : ground;
};
/** Panno di lana con la trama appena visibile. */
export const wool = (color: string, grain = 0.12): Paint => (u, v, p) => tone(color, 1 + (Math.sin(p.y * 5 + p.x * 3) * Math.sin(p.x * 6 - p.z * 4) > 0.35 ? grain : 0) - (Math.sin(u * 30 + v * 17) > 0.8 ? grain : 0));
const straw: Paint = (u, v) => (Math.sin(u * 90) * Math.sin(v * 40) > 0 ? '#e6ca80' : '#c39a4c');

/** Gonna a pieghe fitte: scura nel fondo delle pieghe, con la balza all'orlo. */
interface Skirt { color: string; hem: string; band?: (s: number, t: number) => string; stripe?: string; top?: number; waist?: number; wide?: number; folds?: number; floor?: number; sway?: number; lift?: number }
export function skirt({ color, hem, band, stripe, top = 34, waist = 6.6, wide = 14.6, folds = 26, floor = 0.8, sway = 0, lift = 0 }: Skirt): THREE.Mesh {
  return surface((u, v) => {
    const a = u * Math.PI * 2, fold = Math.sin(a * folds), big = Math.sin(a * 5 + 0.7) * v;
    const r = (waist + (wide - waist) * (1 - (1 - v) ** 1.9)) * (1 + fold * 0.035 * Math.min(1, v * 3) + big * 0.035);
    return [Math.sin(a) * r + sway * v * v * 1.3, top + (floor - top) * v + Math.max(0, Math.cos(a)) * lift * v ** 4, Math.cos(a) * r * 0.86 - Math.abs(sway) * v * 0.4];
  }, (u, v) => {
    const fold = Math.sin(u * Math.PI * 2 * folds), dark = fold < -0.35 ? 0.6 : fold > 0.5 ? 1.25 : 1;
    if (v > 0.965) return hem;
    if (v > 0.86 && band) return tone(band(u * 84, (v - 0.86) / 0.105), fold < -0.5 ? 0.8 : 1);
    return stripe && fold > 0.72 ? stripe : tone(color, dark);
  }, 240, 34);
}

/** Grembiule teso davanti alla gonna, con il bordo ricamato su tre lati. */
function apron(color: string, edge: (s: number, t: number) => string, { top = 33.6, long = 27, wide = 14.6, waist = 7, sway = 0, open = 0.86 } = {}): THREE.Mesh {
  return surface((u, v) => {
    const a = (u - 0.5) * open * (1.25 + v * 0.55), k = v * long / 33, r = (waist + (wide - waist) * (1 - (1 - k) ** 1.9)) * 1.045 + 0.35 + Math.sin(u * 22) * 0.16 * v;
    return [Math.sin(a) * r + sway * k * k * 1.3, top - v * long, Math.cos(a) * r * 0.86 + 0.4];
  }, (u, v) => {
    const side = Math.min(u, 1 - u) * (11 + v * 9), low = (1 - v) * long;
    if (low < 4) return edge(u * 19, low / 4);
    if (side < 2.2) return edge(v * long, side / 2.2);
    return tone(color, Math.sin(u * 40) > 0.55 ? 1.2 : Math.sin(u * 40) < -0.7 ? 0.78 : 1);
  }, 90, 60);
}

/** Scialle sulle spalle, che si chiude a punta sul petto. */
function shawl(color: string, edge: string, dots: string | null, { top = 48.6, drop = 13, wide = 11.4, lean = 0 } = {}): THREE.Mesh {
  return surface((u, v) => {
    const a = u * Math.PI * 2, front = Math.max(0, Math.cos(a)), r = 3.4 + (wide - 3.4) * Math.sin(Math.min(1, v * 1.25) * Math.PI / 2);
    return [Math.sin(a) * r * (1 + Math.sin(a * 14) * 0.02 * v), top - v ** 1.5 * (drop + front ** 6 * 5 - Math.abs(Math.sin(a)) * 1.6), Math.cos(a) * r * (0.72 + v * 0.08) + 0.5 + lean];
  }, (u, v) => {
    if (v > 0.93) return Math.sin(u * 230) > 0 ? edge : tone(edge, 0.7); // la frangia
    if (Math.abs(((u + 0.5) % 1) - 0.5) < 0.012 && v > 0.1) return tone(color, 0.5);
    if (dots && v > 0.42) { const s = u * 60, x = s % 5 - 2.5, y = (v - 0.7) * 13; if (Math.hypot(x, y) < 1.1) return Math.hypot(x, y) < 0.45 ? edge : dots; }
    return tone(color, Math.sin(u * 88) > 0.6 ? 1.22 : Math.sin(u * 88) < -0.7 ? 0.75 : 1);
  }, 130, 34);
}

// ---- volto ----

export interface Face {
  skin: string; iris?: string; brow?: string; lips?: string; hair?: string;
  /** Più uomo che donna: mascella larga, sopracciglia folte. */
  man?: boolean; child?: boolean; old?: boolean; shut?: boolean;
  beard?: 'corta' | 'piena' | 'lunga' | 'baffi'; stubble?: boolean;
  /** Occhi che fanno luce, senza bianco. */
  glow?: string; tears?: string;
}
const HEAD: V3 = [4.25, 5.6, 4.75];
/** La testa punto per punto: cranio, mascella, naso, orbite, labbra. "out" la allarga per capelli e barba. */
function skull(f: Face, a: number, b: number, out = 0): V3 {
  const nx = Math.sin(a) * Math.sin(b), ny = Math.cos(b), nz = Math.cos(a) * Math.sin(b), low = Math.max(0, -ny);
  const jaw = 1 - (f.man ? 0.2 : f.child ? 0.22 : 0.33) * low ** 1.5, x = nx * (HEAD[0] * jaw + out), y = ny * (HEAD[1] * (f.child ? 0.94 : 1) + out);
  let z = Math.sign(nz) * Math.abs(nz) ** (nz > 0 ? 0.66 : 1) * (HEAD[2] * (nz > 0 ? 0.94 : 1) + out); // il viso è quasi piatto: prende luce fino al mento
  if (nz > 0) {
    const s = Math.abs(x), nose = y > 1.6 || y < -2 ? 0 : (f.child ? 0.45 : f.man ? 1 : 0.66) * (y > -1.15 ? ramp(1.6, -1.15, y) * 1.5 + 0.12 : (1.62) * ramp(-2, -1.4, y));
    z += nose * bell(x, 0.62 + ramp(0.6, -1.2, y) * 0.5);
    z -= (f.old ? 0.75 : 0.5) * bell(s - 1.85, 1.25) * bell(y - 0.45, 0.85);
    z += (f.man ? 0.5 : 0.25) * bell(y - 1.75, 0.6) * bell(x, 3) + (f.old ? 0.35 : 0.12) * bell(s - 2.5, 1.1) * bell(y + 1.1, 0.9);
    z += 0.5 * bell(x, 1.5) * (bell(y + 2.55, 0.42) + bell(y + 3.35, 0.4) * 1.1) - 0.25 * bell(y + 2.95, 0.2) * bell(x, 1.6);
    z += (f.man ? 0.95 : 0.55) * bell(x, 1.5) * bell(y + 4.7, 0.9);
    if (f.old) z -= 0.55 * bell(s - 2.3, 0.8) * bell(y + 2.4, 1.1); // guance scavate
  }
  return [x, y, z];
}
/** Dipinge il volto: ciglia, bianco dell'occhio, iride, sopracciglia, labbra, guance, rughe. */
function features(f: Face): Paint {
  const small = f.man ? 1 : f.child ? 0.72 : 0.8;
  const { skin, iris = '#4a2c1a', hair = '#2a1a14', lips = f.man ? tone(skin, 0.7) : '#b8463e', brow = hair } = f;
  const hairs = (x: number, y: number) => Math.sin(x * 5.2 + Math.sin(y * 2.1)) > 0.3;
  return (_u, _v, p) => {
    if (p.z < 0) return skin;
    const { x, y } = p, s = Math.abs(x), eye = s - 1.88, ey = y - 0.42 - eye * 0.08, wide = f.child ? 1.3 : 1.22, tall = f.child ? 0.98 : f.old ? 0.58 : 0.7;
    const lid = tall * Math.sqrt(Math.max(0, 1 - (eye / wide) ** 2));
    if (f.shut) { if (Math.abs(eye) < wide && Math.abs(ey + 0.35 - (eye * eye) * 0.18) < 0.24) return '#1a100e'; }
    else if (Math.abs(eye) < wide) {
      if (ey < lid && ey > -lid * 0.85) {
        if (f.glow) return Math.hypot(eye, ey) < 0.5 ? '#ffffff' : f.glow;
        const at = Math.hypot(eye + 0.08, ey);
        return Math.hypot(x - Math.sign(x) * 1.88 + 0.32, ey - 0.3) < 0.24 ? '#ffffff' : at < 0.34 ? '#120a0a' : at < 0.8 ? iris : tone('#fbf6ee', eye > 0.7 ? 0.85 : 1);
      }
      if (ey >= lid && ey < lid + (f.man ? 0.3 : 0.42)) return '#1a100e';
      if (ey > lid + 0.55 && ey < lid + 0.85) return tone(skin, 0.75); // la palpebra
      if (ey <= -lid * 0.85 && ey > -lid * 0.85 - 0.2) return tone(skin, 0.72);
    }
    const arch = y - (f.man ? 1.92 : 2.15) - (f.old ? -0.14 : f.man ? 0.06 : -0.03) * (s - 1.9) + (s - 2.1) ** 2 * 0.13;
    if (s > 0.8 && s < 3.3 && Math.abs(arch) < (f.man ? 0.36 : 0.24) * (1.15 - (s - 0.8) * 0.2)) return brow;
    const m = s / small, smile = y + 2.95 - x * x * (f.old ? -0.02 : 0.08);
    if (m < 1.65 && Math.abs(smile) < 0.15) return tone(lips, f.man ? 0.45 : 0.6);
    if (f.beard) {
      const edge = f.beard === 'corta' ? -2.1 : -1.5, side = s > 3.1 ? 0.9 : edge + ramp(1.4, 3.2, s) * 2.2;
      const chin = f.beard !== 'baffi' && y < side - (s < 1.5 && y > -3.9 ? 1.9 : 0), whisk = y > -2.72 && y < -1.72 - s * 0.12 && s < 2.3;
      if (chin || whisk) return tone(hair, hairs(x, y) ? 1.3 : 0.92);
    }
    if (m < 1.45 - Math.abs(smile) * 0.9 && smile > 0 && smile < 0.5) return tone(lips, 0.92);
    if (m < 1.3 - Math.abs(smile) * 0.7 && smile < 0 && smile > -0.6) return tone(lips, 1.3);
    if (y < -1.55 && y > -1.95 && s < 1) return tone(skin, s > 0.35 && s < 0.8 ? (f.man ? 0.5 : 0.62) : f.man ? 0.75 : 0.9); // narici
    if (f.stubble && y < -1.7 + ramp(2, 3.4, s) * 1.8) return tone(skin, hairs(x * 1.7, y * 3) ? 0.72 : 0.82);
    if (f.old) {
      if (y > 2.8 && s < 2.6 && Math.sin(y * 7.4 + Math.cos(x) * 0.8) > 0.82) return tone(skin, 0.78);
      if (Math.abs(s - 1.35 - (-1.4 - y) * 0.5) < 0.18 && y < -1.4 && y > -3.6) return tone(skin, 0.68);
      if (s > 0.9 && s < 2.9 && Math.abs(y + 0.75 + (s - 1.9) * 0.1) < 0.15) return tone(skin, 0.75);
      if (s > 3.1 && Math.sin((y - 0.4) * 6 + s) > 0.75 && Math.abs(y - 0.3) < 1) return tone(skin, 0.75);
    }
    if (f.tears && Math.abs(eye - 0.1) < 0.2 && y < -0.5 && y > -4) return f.tears;
    if (!f.man && bell(s - 2.7, 1) * bell(y + 1.4, 0.9) > 0.45) return `#${new THREE.Color(skin).lerp(new THREE.Color('#f0806a'), 0.22).getHexString()}`;
    return tone(skin, (s < 0.35 && y < 1.2 && y > -1.4 ? 1.1 : 1) + ramp(-0.9, -2.6, y) * (f.man ? 0.12 : 0.28)); // mento e gola non restano in ombra
  };
}
/** Capelli aderenti alla testa: "end" dice fin dove scendono, per ogni direzione attorno al capo. */
const scalp = (f: Face, end: (a: number) => number, thick = 0.75, wave = 0.12): THREE.Mesh => {
  const hair = f.hair ?? '#2a1a14';
  return surface((u, v) => {
    const a = (u - 0.5) * Math.PI * 2, b = v * end(Math.abs(a));
    return skull({ ...f, old: false }, a, b, (thick + Math.sin(a * 17 + v * 6) * wave) * Math.min(1, (1.02 - v) * 9));
  }, (u, v) => tone(hair, Math.sin(u * 120 + v * 9) > 0.45 ? 1.45 : Math.sin(u * 120 + v * 9) < -0.6 ? 0.75 : 1), 110, 30);
};
/** Attaccatura dei capelli: alta sulla fronte, dietro le orecchie, giù sulla nuca. */
const hairline = (front: number, nape: number) => (a: number) => front + ramp(0.9, 1.35, a) * (1.5 - front) + ramp(1.6, 2.2, a) * (nape - 1.5);

export function head(f: Face): THREE.Group {
  const g = new THREE.Group(), hair = f.hair ?? '#2a1a14';
  g.add(surface((u, v) => skull(f, (u - 0.5) * Math.PI * 2 * (0.55 + 0.45 * Math.abs(u - 0.5) * 2), v * Math.PI), features(f), 130, 100));
  for (const s of [-1, 1]) g.add(ball([s * 4.35, -0.3, -0.5], [0.7, 1.35, 0.95], tone(f.skin, 0.9), 12));
  if (f.beard === 'piena' || f.beard === 'lunga') {
    const long = f.beard === 'lunga';
    g.add(surface((u, v) => { // la barba: una lingua di ciocche sotto le labbra
      const a = (u - 0.5) * 2.5, p = skull(f, a, 2.12 + Math.abs(a) * -0.32 + v * 0.75, 0.3 + Math.sin(v * Math.PI) * 0.5), fall = v ** 1.3 * (long ? 6.4 : 2.2) * Math.max(0, Math.cos(a * 1.25));
      return [p[0] * (1 - v * (long ? 0.32 : 0.1)) + Math.sin(u * 40 + v * 4) * 0.12, p[1] - fall, p[2] + Math.sin(v * 2.6) * 0.5 + Math.sin(u * 40) * 0.14];
    }, (u, v) => tone(hair, Math.sin(u * 52 + v * 5) > 0.35 ? 1.35 : Math.sin(u * 52 + v * 5) < -0.5 ? 0.72 : 1), 70, 26));
  }
  if (f.beard) for (const s of [-1, 1]) g.add(tube([[s * 0.15, -2, 5.35], [s * 1.3, -2.25, 5.1], [s * 2.5, -2.9, 4]], [0.5, 0.6, 0.15], (u) => tone(hair, u > 0.5 ? 1.25 : 0.85), { nu: 10 }));
  return g;
}

// ---- mani e braccia ----

/** Una mano raccolta: palmo, quattro dita e il pollice. "to" è dove puntano le dita. */
export function hand(at: V3, to: V3, s: number, skin: string, curl = 0.5, big = 1): THREE.Group {
  const g = new THREE.Group(), dir = new THREE.Vector3(to[0] - at[0], to[1] - at[1], to[2] - at[2]).normalize();
  const across = new THREE.Vector3(0, 0, 1).cross(dir); if (across.lengthSq() < 0.2) across.set(1, 0, 0); across.normalize();
  const down = dir.clone().cross(across), o = new THREE.Vector3(...at);
  const spot = (f: number, w: number, d: number): V3 => { const p = o.clone().addScaledVector(dir, f * big).addScaledVector(across, w * big).addScaledVector(down, d * big); return [p.x, p.y, p.z]; };
  g.add(tube([spot(-0.7, 0, 0), spot(0.4, 0, 0), spot(1.8, 0, 0.1)], [1.05 * big, 1.35 * big, 1.25 * big], skin, { flat: 0.68, nu: 14 }));
  for (let i = 0; i < 4; i++) { const w = (i - 1.5) * 0.72, long = 1.9 - Math.abs(i - 1.4) * 0.3; g.add(tube([spot(1.4, w, 0), spot(1.4 + long * 0.6, w * 1.05, 0.25 * curl), spot(1.4 + long * (1 - curl * 0.35), w, 1.5 * curl)], [0.46 * big, 0.43 * big, 0.34 * big], i % 2 ? skin : tone(skin, 0.9), { nu: 8, nv: 10 })); }
  g.add(tube([spot(0.2, -s * 1.1, 0.2), spot(1.2, -s * 1.75, 0.6), spot(2, -s * 1.5, 1.1)], [0.55 * big, 0.5 * big, 0.36 * big], skin, { nu: 8, nv: 10 }));
  return g;
}

interface Sleeve {
  /** Camicia: gonfia sotto il gomito e stretta al polso. */
  shirt: string; cuff?: string;
  /** Giacchetta sopra la camicia fino al gomito, o fino al polso se "long". */
  over?: Paint; edge?: string; long?: boolean; skin: string; puff?: number; thick?: number; curl?: number;
}
/** Braccio dalla spalla alla mano, con il gomito che si piega da sé. */
export function arm(s: number, wrist: V3, to: V3, o: Sleeve, shoulder: V3 = [s * 7.2, 45.4, 0], pole: V3 = [s * 1, -0.25, -0.75], reach = 10.2): THREE.Group {
  const g = new THREE.Group(), puff = o.puff ?? 1, k = o.thick ?? 1, elbow = bend(shoulder, wrist, reach, reach * 0.94, pole);
  const mid = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const folds: Paint = (u, v) => tone(o.shirt, Math.sin(v * 34 + Math.sin(u * 12.6) * 1.8) > 0.55 ? 1.06 : Math.sin(v * 34 + Math.sin(u * 12.6) * 1.8) < -0.6 ? 0.76 : 0.95);
  const round: V3 = mid(elbow, mid(shoulder, wrist, 0.5), 0.12), line = [shoulder, mid(shoulder, elbow, 0.55), round, mid(elbow, wrist, 0.5), wrist], high = mid(shoulder, line[1], -0.12);
  if (o.over && o.long) g.add(tube([high, ...line.slice(1)], [2.7 * k, 2.9 * k, 2.7 * k, 2.4 * k, 2.1 * k], o.over, { folds: 0.035 }), limb(mid(elbow, wrist, 0.86), mid(elbow, wrist, 0.98), 2.3 * k, 2.4 * k, o.edge ?? '#ffd06a'));
  else {
    g.add(tube([high, ...line.slice(1)], [2.7 * k, 3 * k, 2.8 * k + puff * 0.3, 2.3 * k + puff * 1.05, 1.5 * k], folds, { folds: 0.05 }));
    if (o.over) g.add(tube([high, line[1], mid(line[1], elbow, 0.8)], [3 * k, 3.4 * k, 3.3 * k], o.over, { folds: 0.03 }), limb(mid(line[1], elbow, 0.7), mid(line[1], elbow, 0.98), 3.6 * k, 3.6 * k, o.edge ?? '#ffd06a'));
  }
  g.add(limb(mid(elbow, wrist, 0.93), mid(elbow, wrist, 1.08), 1.55 * k, 1.6 * k, o.cuff ?? tone(o.shirt, 0.85)), hand(mid(elbow, wrist, 1.13), to, s, o.skin, o.curl ?? 0.5, k));
  return g;
}

// ---- gambe ----

interface Legs { trousers: string; gaiter: string; shoe: string; buttons?: string; loose?: number }
/** Calzoni larghi raccolti nelle ghette, ginocchia che si piegano camminando. */
function legs(step: number, { trousers, gaiter, shoe, buttons = '#c9a24a', loose = 1 }: Legs, hip = 29.5): THREE.Group {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const w = step / WALK * Math.PI * 2 + (s > 0 ? 0 : Math.PI), go = walking(step), z = go ? Math.sin(w) * 6.2 : s * 0.7, up = go ? Math.max(0, Math.cos(w)) * 3.4 : 0, tip = go ? Math.max(0, -Math.sin(w)) * 0.5 - Math.max(0, Math.sin(w)) * 0.22 : 0;
    const top: V3 = [s * 3.5, hip, 0], ankle: V3 = [s * 4.4, 3.2 + up, z - 0.6], knee = bend(top, ankle, 13.8, 13.6, [s * 0.18, 0, 1]);
    const at = (t: number): V3 => [knee[0] + (ankle[0] - knee[0]) * t, knee[1] + (ankle[1] - knee[1]) * t, knee[2] + (ankle[2] - knee[2]) * t];
    g.add(tube([top, [(top[0] + knee[0]) / 2, (top[1] + knee[1]) / 2, (top[2] + knee[2]) / 2 + 0.2], knee, at(0.22)], [4.2, 4 + loose * 0.6, 3.4 + loose * 0.7, 2.6], (u, v) => tone(trousers, Math.sin(u * 44 + v * 5) > 0.5 ? 1.06 : Math.sin(u * 44 + v * 5) < -0.6 ? 0.74 : 0.95), { folds: 0.02 }));
    g.add(tube([at(0.12), at(0.45), at(0.95)], [3.1, 3.05, 2.1], (u, v) => (Math.abs(u - 0.02) < 0.035 && Math.sin(v * 40) > 0.1 ? buttons : v < 0.12 ? tone(gaiter, 1.6) : tone(gaiter, Math.sin(v * 15 + u * 6) > 0.7 ? 1.3 : 1))));
    const heel: V3 = [ankle[0], ankle[1] - 1.7 + tip * 1.6, ankle[2] - 0.8], toe: V3 = [ankle[0] + s * 0.9, ankle[1] - 1.9 - tip * 2.4 + (z > 3 && go ? 0.8 : 0), ankle[2] + 5.6];
    g.add(tube([heel, [(heel[0] + toe[0]) / 2, (heel[1] + toe[1]) / 2 + 0.3, (heel[2] + toe[2]) / 2], toe], [1.7, 1.85, 1.35], (_u, _v, p) => (p.y < Math.min(heel[1], toe[1]) - 0.9 ? tone(shoe, 0.55) : shoe), { flat: 0.9, nu: 16 }), ball([ankle[0], ankle[1] - 0.2, ankle[2]], [1.9, 1.6, 2], shoe, 14));
  }
  return g;
}

// ---- uomini ----

export interface Man {
  face: Face; shirt?: string; vest: string; trim: string; belt?: string; ragas?: string | null; legs?: Partial<Legs>;
  buttons?: string; body?: number; sleeves?: Partial<Sleeve>;
  /** Polsi e direzione delle dita, da sinistra (-1) e da destra (1). Se mancano, le braccia seguono il passo. */
  hands?: Partial<Record<'left' | 'right', [V3, V3]>>;
  hat?: 'berritta' | 'paglia' | 'elmetto' | null; band?: string; striped?: string; lean?: number; scarf?: string;
}
const HEAD_AT = 55.4;
/** Un uomo in costume. Restituisce la figura e il busto, a cui si possono appendere altre cose. */
export function man(step: number, m: Man): { all: THREE.Group; top: THREE.Group; swing: number } {
  const all = new THREE.Group(), top = new THREE.Group(), swing = stride(step), wide = m.body ?? 1, shirt = m.shirt ?? '#f1e9da', skin = m.face.skin;
  const bob = walking(step) ? -0.9 * Math.abs(swing) : 0;
  const base = legs(step, { trousers: '#efe6d6', gaiter: '#2a2228', shoe: '#4a2e20', ...m.legs });
  all.add(base);
  if (m.ragas !== null) { // le ragas: un gonnellino d'orbace a pieghe sopra i calzoni
    const cloth = m.ragas ?? '#2a2530';
    top.add(surface((u, v) => { const a = u * Math.PI * 2, r = (7.1 + v * 3.4) * wide * (1 + Math.sin(a * 18) * 0.05 * v); return [Math.sin(a) * r, 33.4 - v * (9.4 + Math.sin(a * 18) * 0.3), Math.cos(a) * r * (0.82 + (walking(step) && Math.cos(a) > 0 ? 0.24 * v : 0)) + swing * Math.sin(a) * v * 0.8]; }, (u, v) => (v > 0.93 ? m.trim : tone(cloth, Math.sin(u * Math.PI * 36) > 0.4 ? 1.5 : Math.sin(u * Math.PI * 36) < -0.4 ? 0.7 : 1.05)), 150, 16));
  }
  // camicia, poi il corpetto aperto davanti con i bottoni d'argento
  const chest: [number, number, number, number?][] = [[49, 3, 2.8, 0], [47.2, 6.2, 4.2, 0], [44.4, 8.5 * wide, 5.4, 0.2], [40, 8.3 * wide, 5.9, 0.5], [36, 7.3 * wide, 5.4, 0.3], [32.6, 7.2 * wide, 5.4, 0]];
  top.add(loft(chest, (u, _v, p) => (m.striped ? (Math.sin(p.y * 1.9) > 0 ? m.striped : shirt) : tone(shirt, Math.sin(u * 150) > 0.5 && p.z > 0 ? 0.8 : 1))));
  if (!m.striped) {
    const grown = chest.map(([y, x, z, f]) => [y, x + 0.5, z + 0.5, f] as [number, number, number, number]);
    top.add(surface((u, v) => { // il corpetto lascia vedere la camicia al centro
      const gap = 0.05 + Math.max(0, 0.45 - v) * 0.12, w = gap + u * (1 - gap * 2), a = w * Math.PI * 2, i = v * (grown.length - 1), k = Math.min(grown.length - 2, Math.floor(i)), t = i - k, mix = (n: number) => (grown[k][n] ?? 0) + ((grown[k + 1][n] ?? 0) - (grown[k][n] ?? 0)) * t;
      return [Math.sin(a) * mix(1), mix(0) + 0.2, Math.cos(a) * mix(2) + mix(3)];
    }, (u, v, p) => {
      const side = Math.min(u, 1 - u);
      if (side < 0.022) return m.trim;
      if (side > 0.03 && side < 0.05 && Math.sin(v * 44) > 0.35) return m.buttons ?? '#e4e6ee';
      if (side > 0.055 && side < 0.12 && p.z > 0) { const f = flowers(v * 15, (side - 0.055) / 0.065, 2.6, m.vest, m.trim, '#ffd06a', tone(m.trim, 0.7), 5); return f; }
      return pick(wool(m.vest), u, v, p);
    }, 110, 34));
  }
  top.add(loft([[35.4, 7.5 * wide, 5.8], [34.4, 7.8 * wide, 6.1], [32.6, 7.8 * wide, 6.1], [31.8, 7.5 * wide, 5.8]], (u, v) => (Math.sin(u * 160) > 0.6 && v > 0.3 && v < 0.7 ? '#ffd06a' : m.belt ?? '#6a3e22'), { nv: 8 }), limb([0, 33.5, 6.2], [0, 33.5, 6.9], 1.5, 1.4, '#e0c070', true));
  top.add(limb([0, 47, -0.2], [0, 51.6, 0.4], 2.7, 2.4, tone(skin, 0.86)));
  if (m.scarf) top.add(surface((u, v) => { const a = u * Math.PI * 2, f = Math.max(0, Math.cos(a)) ** 8; return [Math.sin(a) * (3 + v * 3), 50 - v * (3 + f * 4), Math.cos(a) * (2.9 + v * 2.6) + 0.5]; }, (u, v) => (v > 0.85 ? '#ffd06a' : tone(m.scarf!, Math.sin(u * 50) > 0.4 ? 1.2 : 0.95)), 50, 12), ball([0, 46.2, 5.6], [1, 1, 0.8], tone(m.scarf, 0.75), 12));
  else top.add(loft([[50.4, 2.9, 2.8, 0.3], [48.4, 3.5, 3.4, 0.4], [47.4, 4, 3.8, 0.4]], (u) => (Math.min(u, 1 - u) < 0.03 ? '#e0c070' : shirt), { nv: 8, nu: 40 }));
  for (const s of [-1, 1]) {
    const set = m.hands?.[s < 0 ? 'left' : 'right'], wrist: V3 = set?.[0] ?? [s * (10.6 + (wide - 1) * 6), 28.6 + Math.abs(swing) * 1.2, 2.6 - swing * s * 5.4];
    top.add(arm(s, wrist, set?.[1] ?? [wrist[0] - s * 0.6, wrist[1] - 4, wrist[2] + 1.4], { shirt, skin, puff: 1, ...m.sleeves }, [s * 7.8 * wide, 45, 0], set ? undefined : [s * 0.35, 0, -1]));
  }
  const face = head(m.face); face.position.set(0, HEAD_AT, 0.7); face.rotation.x = m.lean ?? 0; top.add(face);
  if (m.hat === 'berritta') { // il lungo berretto nero, piegato e lasciato cadere di lato
    face.add(scalp(m.face, hairline(0.75, 2.25), 0.5));
    const cloth: Paint = (u, v) => tone('#28222e', Math.sin(u * 13 + v * 8) > 0.6 ? 1.6 : Math.sin(u * 13 + v * 8) < -0.6 ? 0.75 : 1.1);
    face.add(loft([[2.5, 4.7, 5.2, -0.1], [3.4, 5, 5.5, -0.2], [5.4, 4.9, 5.2, -0.5], [7.4, 4.1, 4.3, -0.9], [8.2, 1.6, 1.8, -1], [8.3, 0.1, 0.1, -1]], (u, v, p) => (v < 0.13 ? tone(m.band ?? '#28222e', 1.5) : pick(cloth, u, v, p)), { nv: 24 }), tube([[-0.6, 6.4, -1.2], [2.8, 7.6, -2], [6, 5.2, -2.6], [6.9, 0.6, -2.4], [6.6, -3.4, -1.6]], [3.6, 3.3, 2.7, 2.2, 1.5], cloth, { flat: 0.72, folds: 0.03 }));
  } else if (m.hat === 'paglia') {
    const hat = surface((u, v) => { const a = u * Math.PI * 2, brim = ramp(0.55, 1, v), b = Math.min(1, v / 0.6) * Math.PI / 2; return [Math.sin(a) * (Math.sin(b) ** 0.6 * 4.9 + brim * 6), 3 + Math.cos(b) * 5 - brim * (0.4 + Math.cos(a * 2) * 0.9 + Math.sin(a * 3) * 0.3), Math.cos(a) * (Math.sin(b) ** 0.6 * 5.3 + brim * 6) - 0.2]; }, (u, v, p) => (v > 0.42 && v < 0.58 ? m.band ?? '#8a2f2a' : v > 0.97 ? '#a87f3a' : pick(straw, u, v * 1.4, p)), 90, 44);
    hat.position.y = 0.9; hat.rotation.x = -0.24; // calato all'indietro, che si vedano gli occhi
    face.add(scalp(m.face, hairline(0.85, 2.2), 0.5), hat);
  } else if (m.hat === 'elmetto') {
    face.add(scalp(m.face, hairline(0.95, 2.2), 0.5), surface((u, v) => { const a = u * Math.PI * 2, b = v * Math.PI / 2, brim = v ** 7 * 1.9; return [Math.sin(a) * (Math.sin(b) * 5.1 + brim), 2.4 + Math.cos(b) * 5.2, Math.cos(a) * (Math.sin(b) * 5.6 + brim)]; }, (u, v) => (v > 0.86 ? '#4f341e' : Math.abs(Math.sin(u * Math.PI * 4)) < 0.1 ? '#4f341e' : tone('#8a6038', Math.sin(u * 40 + v * 11) > 0.6 ? 1.2 : 1)), 60, 20), limb([0, 4.6, 5], [0, 4.6, 6.4], 1.9, 2.1, '#c9a24a', true), ball([0, 4.6, 6.6], [1.5, 1.5, 0.9], '#fff2b0', 14));
  }
  top.position.y = bob; top.rotation.y = swing * 0.07;
  all.add(top);
  return { all, top, swing };
}

// ---- donne ----

export interface Woman {
  face: Face; skirt: Omit<Skirt, 'sway'>; shirt?: string; bodice: string; trim: string; apron?: [string, (s: number, t: number) => string];
  /** Giacchetta con le maniche; null per la sola camicia. */
  jacket?: string | null; veil?: { color: string; edge: string; band?: string; long?: number; tied?: boolean; wing?: number } | null;
  shawl?: [color: string, edge: string, dots: string | null] | null; hair?: 'trecce' | 'sciolti' | 'corona' | null; pendant?: string; shoes?: string | null;
  hands?: Partial<Record<'left' | 'right', [V3, V3]>>; long?: boolean; hunch?: number; curl?: number;
}
/** Il velo: copre il capo, lascia libero il viso, scende a pieghe sulle spalle. */
function veil({ color, edge, band, long = 12, tied = false, wing = 1.6 }: NonNullable<Woman['veil']>): THREE.Group {
  const g = new THREE.Group();
  g.add(surface((u, v) => {
    const w = (u - 0.5) * 2, a = Math.sign(w) * Math.PI * (Math.abs(w) < 0.45 ? Math.abs(w) * 0.62 : 0.279 + (Math.abs(w) - 0.45) * 1.311), side = ramp(0.78, 1.02, Math.abs(a));
    const crown = 0.8 + side * 0.85, b = Math.min(1, v * (1 + side * 0.9)) * crown, low = side * clamp((v * 1.9 - 1) / 0.9), front = bell(Math.abs(a) - 1.02, 0.35);
    const fold = Math.sin(a * 9 + 0.6) * 0.5 * low, r = Math.sin(b);
    const spread = tied ? low * (1 - low * 0.55) * 1.2 : low ** 0.8 * (2.6 + wing * front);
    const drop = low * (tied ? 7 : long * (0.72 + 0.28 * ramp(1, 2.6, Math.abs(a)) + front * 0.12));
    return [Math.sin(a) * (r * 5.5 + spread + fold), Math.cos(b) * 6.9 - 0.2 - drop, Math.cos(a) * (r * 6.2 + spread * 0.85 + fold) - 0.1 - low * (tied ? 0 : 0.5)];
  }, (u, v) => {
    const rim = 1 - v, w = Math.abs(u - 0.5) * 2;
    if (rim < 0.045) return edge;
    if (band && rim < 0.13 && w > 0.5) return Math.sin(u * 190) > 0.1 ? band : tone(color, 0.95);
    return tone(color, Math.sin(w * 58 + v * 5) > 0.62 ? 1.06 : Math.sin(w * 58 + v * 5) < -0.55 && v > 0.45 ? 0.74 : 0.95);
  }, 170, 44));
  if (tied) g.add(surface((u, v) => { const a = (u - 0.5) * 2.7; return [Math.sin(a) * (4.4 - v * 0.6), -1.4 - v * 4.8 - Math.cos(a) * (3 - v * 0.8), Math.cos(a) * (4.2 - v * 0.4) + 0.2]; }, (u, v) => tone(color, Math.sin(v * 16 + Math.cos(u * 6) * 2) > 0.3 ? 1.05 : 0.8), 40, 14));
  return g;
}
/** Una donna in costume: gonna a pieghe, corpetto, camicia arricciata, velo. */
export function woman(step: number, w: Woman): { all: THREE.Group; top: THREE.Group; face: THREE.Group; swing: number } {
  const all = new THREE.Group(), top = new THREE.Group(), swing = stride(step), shirt = w.shirt ?? '#fbf4e8', skin = w.face.skin, go = walking(step);
  if (w.shoes === null) { /* i piedi li mette chi chiama */ }
  else if (go) for (const s of [-1, 1]) { const a = step / WALK * Math.PI * 2 + (s > 0 ? 0 : Math.PI), z = Math.sin(a) * 5, up = Math.max(0, Math.cos(a)) * 1.8; all.add(tube([[s * 3, 1.8 + up, z + 4], [s * 3.2, 1.9 + up, z + 8], [s * 3.4, 1.4 + up, z + 11.4]], [1.7, 1.7, 1], w.shoes ?? '#3a2420', { nu: 14 })); }
  else for (const s of [-1, 1]) all.add(tube([[s * 3, 1.6, 7], [s * 3.3, 1.6, 10.6], [s * 3.8, 1.2, 14]], [1.6, 1.6, 1], w.shoes ?? '#3a2420', { nu: 14 }));
  all.add(skirt({ ...w.skirt, sway: swing, lift: go ? 1.4 : 0.8 }));
  if (w.apron) all.add(apron(...w.apron, { sway: swing, wide: w.skirt.wide }));
  const chest: [number, number, number, number?][] = [[49, 2.6, 2.5, 0], [47.2, 5.2, 3.8, 0], [44.6, 7, 4.8, 0.2], [41.2, 6.9, 5.3, 0.4], [37, 5.8, 4.7, 0.2], [33.4, 6.8, 5.6, 0]];
  top.add(loft(chest, (u, _v, p) => (p.z > 0 ? tone(shirt, Math.sin(p.x * 5.4) > 0.3 ? 1 : 0.8) : tone(w.bodice, 1 + (Math.sin(u * 60) > 0.7 ? 0.2 : 0)))));
  top.add(surface((u, v) => { // corpetto stretto in vita, con i lacci sul davanti
    const gap = 0.012 + (1 - v) ** 1.6 * 0.15, x = gap + u * (1 - gap * 2), a = x * Math.PI * 2, y = 46.6 - v * 13.2, t = (y - 33.4) / 13.2, r = 5.9 + Math.abs(t - 0.28) ** 1.4 * 2.6 + 0.35 - ramp(0.85, 1, t) * 1.2;
    return [Math.sin(a) * r * 1.02, y, Math.cos(a) * r * 0.79 + 0.3];
  }, (u, v, p) => {
    const side = Math.min(u, 1 - u);
    if (side < 0.03) return w.trim;
    if (v > 0.93) return tone(w.trim, 0.85);
    if (side > 0.05 && side < 0.13) return flowers(v * 14, (side - 0.05) / 0.08, 2.8, w.bodice, w.trim, '#fff0c0', tone(w.trim, 0.65), 4.6);
    return pick(wool(w.bodice, 0.16), u, v, p);
  }, 100, 34));
  for (let i = 0; i < 3; i++) top.add(limb([-1.1 - i * 0.05, 39.6 - i * 1.9, 5.7 - i * 0.2], [1.1, 38.9 - i * 1.9, 5.7 - i * 0.2], 0.26, 0.26, w.trim));
  top.add(limb([0, 46.6, -0.2], [0, 51, 0.5], 2.1, 1.9, tone(skin, 0.9)), loft([[49.2, 2.6, 2.6, 0.3], [48.2, 3.6, 3.4, 0.4], [47, 4.6, 4, 0.5]], (u) => tone(shirt, Math.sin(u * 130) > 0 ? 1 : 0.82), { folds: 20, depth: 0.05, nu: 100, nv: 8 }));
  const coat: Paint | undefined = w.jacket ? (u, v, p) => (Math.sin(v * 30) > 0.93 ? tone(w.jacket!, 0.7) : pick(wool(w.jacket!), u, v, p)) : undefined;
  const rest = { left: [[-3.6, 33.4, 9], [1.4, 32.6, 9.6]], right: [[4, 34.6, 8.4], [-1.4, 33.4, 10.2]] } as const;
  for (const s of [-1, 1]) {
    const side = s < 0 ? 'left' : 'right', set = w.hands?.[side] ?? (go ? [[s * 9.6, 31.4, 2.4 - swing * s * 4.4], [s * 9.2, 27, 4 - swing * s * 4.4]] : rest[side]) as [V3, V3];
    top.add(arm(s, set[0], set[1], { shirt, skin, over: coat, edge: w.trim, long: w.long, puff: 1.35, thick: 0.9, curl: w.curl }, [s * 6.3, 45.2, 0], undefined, 9.4));
  }
  if (w.shawl) top.add(shawl(...w.shawl));
  const face = head(w.face); face.position.set(0, HEAD_AT - 1, 0.8);
  const hair = w.face.hair ?? '#2a1a14';
  face.add(scalp(w.face, hairline(w.face.old ? 0.98 : 0.78, 2.3), w.veil ? 0.25 : 0.8, w.veil ? 0.03 : 0.12));
  if (w.hair === 'trecce') for (const s of [-1, 1]) for (let i = 0; i < 7; i++) face.add(ball([s * (4.4 + Math.sin(i * 0.5) * 0.9), -2.4 - i * 1.7, 1.6 + i * 0.42], [1.25 - i * 0.07, 1.25, 1.2 - i * 0.07], (u, v) => (i === 6 ? w.trim : tone(hair, Math.sin(u * 18 + v * 9 * s) > 0.2 ? 1.4 : 0.85)), 14));
  if (w.hair === 'corona') { const ring = (i: number): V3 => { const a = i / 18 * Math.PI * 2; return [Math.sin(a) * 4.5, 4.3 + Math.cos(a) * 0.5, Math.cos(a) * 4.6 - 0.7]; }; for (let i = 0; i < 18; i++) face.add(ball(ring(i), [1.2, 1.15, 1.2], tone(hair, i % 2 ? 1.45 : 0.95), 12)); }
  if (w.hair === 'sciolti') for (const s of [-1, 1]) for (let i = 0; i < 6; i++) face.add(tube([[s * (2.4 + i * 0.45), 4.2 - i * 0.5, 3.6 - i * 1.3], [s * (5 + i * 0.12), -1 - i * 0.3, 2.8 - i * 1.4], [s * (5.6 + i * 0.5), -9 - i, 2.6 - i * 1.5 - swing * 0.6], [s * (5.2 + i * 0.9), -19 + (i % 3) * 2, 2.2 - i * 1.7 - swing * 1.6]], [0.9, 1.35, 1.2, 0.25], (u) => tone(hair, Math.sin(u * 19) > 0.3 ? 1.3 : 0.9), { nu: 10 }));
  if (w.veil) face.add(veil(w.veil));
  if (w.pendant) top.add(...[-1, 1].map((s) => tube([[s * 3, 48, 3.4], [s * 1.7, 45.6, 5.2], [0, 44.6, 5.9]], [0.22, 0.22, 0.22], '#c9a24a', { nu: 6 })), ball([0, 43.7, 6.1], [1.15, 1.15, 0.6], w.pendant, 14, true));
  for (const s of [-1, 1]) face.add(ball([s * 4.7, -1.9, 0.2], [0.42, 0.7, 0.42], '#ffd06a', 8, true)); // orecchini
  top.add(face);
  if (w.hunch) { top.position.y = 33; top.children.forEach((c) => { c.position.y -= 33; }); top.rotation.x = w.hunch; face.rotation.x = -w.hunch * 0.7; }
  top.position.y += go ? -0.5 * Math.abs(swing) : 0; top.rotation.y = swing * 0.06;
  all.add(top);
  return { all, top, face, swing };
}
