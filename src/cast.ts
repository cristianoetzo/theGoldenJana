import type * as THREE from 'three';
import { argia, bat, boar, boy, bronze, crab, deep, eater, fly, giant, governor, idol, king, loom, nameless, nightmare, owl, ox, penitent, pupia, reeds, shade, sorrow, spinner, visage, water } from './figures';
import { bard, bells, elder, fisher, freed, girl, herbalist, herder, jana, luminous, masked, master, miner, mother, piper, roper, rosa, shepherd, sister, sorter, veiled, vintner, wanderer, washer } from './folk';
import { BLINK, FLAP, WALK } from './people';
import { STORY, TALKS } from './story';
import type { Extra } from './story';
import { PLACES, type FoeKind } from './tuning';

/** Le figure del gioco oltre ad Atzara: come si modellano, che misura hanno, come si muovono. Dopo una modifica: npm run figure. */
export type Kind = FoeKind | Extra;
/** Come si modella ogni figura; step è il passo della camminata o il battito d'ali. */
export const MODELS: Record<Kind, (step: number) => THREE.Group> = { reula: penitent, stria: owl, re: king, ismentigadu: sorrow, pizzinnu: boy, cantadore: bard, ammutadori: nightmare, idolo: idol, macedda: fly, numene: nameless, lumina: luminous, larentu: herder, pupia, cavuru: crab, filonzana: spinner, telargiu: loom, mariedda: girl, barore: fisher, pana: washer, annegau: reeds, maimone: bronze, abba: water, rosa, bisente: vintner, filumena: herbalist, antoni: freed, ombra: shade, sirbone: boar, mangiadora: eater, erchitu: ox, elene: elder, padre: shepherd, gavinu: wanderer, jana, madre: mother, pipistrello: bat, argia, mere: master, suta: deep, gorru: giant, efis: miner, luxia: sorter, mamuthone: bells, issohadore: roper, guvernadore: governor, caratza: visage, riflesso: visage, bastianu: piper, mascherato: masked, mascherata: veiled, liberato: freed, grazia: sister };
/** Formati delle figure: pixel per unità del modello e misura di un pixel nel mondo. */
export const CAST: Record<Kind, { size: { width: number; height: number }; foot: number; sink: number; detail: number; pixel: number; top: number }> = {
  reula: { size: { width: 136, height: 236 }, foot: 24, sink: 12, detail: 2.7, pixel: 0.235, top: 50 },
  stria: { size: { width: 290, height: 270 }, foot: 46, sink: 14, detail: 2.6, pixel: 0.2, top: 46 },
  re: { size: { width: 270, height: 372 }, foot: 36, sink: 18, detail: 2.4, pixel: 0.195, top: 64 },
  ismentigadu: { size: { width: 330, height: 390 }, foot: 50, sink: 24, detail: 2.4, pixel: 0.178, top: 67 },
  pizzinnu: { size: { width: 104, height: 196 }, foot: 18, sink: 9, detail: 2.7, pixel: 0.165, top: 30 },
  cantadore: { size: { width: 116, height: 204 }, foot: 20, sink: 10, detail: 2.75, pixel: 0.25, top: 46 },
  ammutadori: { size: { width: 156, height: 206 }, foot: 26, sink: 14, detail: 2.6, pixel: 0.235, top: 42 },
  idolo: { size: { width: 190, height: 236 }, foot: 24, sink: 13, detail: 2.5, pixel: 0.235, top: 50 },
  macedda: { size: { width: 330, height: 300 }, foot: 34, sink: 14, detail: 2.55, pixel: 0.235, top: 58 },
  numene: { size: { width: 268, height: 336 }, foot: 30, sink: 15, detail: 2.4, pixel: 0.205, top: 61 },
  lumina: { size: { width: 110, height: 190 }, foot: 16, sink: 8, detail: 2.5, pixel: 0.145, top: 26 },
  larentu: { size: { width: 136, height: 214 }, foot: 20, sink: 10, detail: 2.75, pixel: 0.25, top: 50 },
  pupia: { size: { width: 124, height: 250 }, foot: 16, sink: 8, detail: 2.7, pixel: 0.25, top: 46 },
  cavuru: { size: { width: 210, height: 230 }, foot: 34, sink: 20, detail: 2.4, pixel: 0.235, top: 38 },
  filonzana: { size: { width: 262, height: 314 }, foot: 30, sink: 15, detail: 2.6, pixel: 0.235, top: 62 },
  telargiu: { size: { width: 290, height: 334 }, foot: 30, sink: 16, detail: 2.3, pixel: 0.23, top: 66 },
  mariedda: { size: { width: 116, height: 196 }, foot: 18, sink: 9, detail: 2.7, pixel: 0.175, top: 32 },
  barore: { size: { width: 124, height: 210 }, foot: 20, sink: 10, detail: 2.75, pixel: 0.25, top: 48 },
  pana: { size: { width: 112, height: 196 }, foot: 18, sink: 9, detail: 2.7, pixel: 0.25, top: 46 },
  annegau: { size: { width: 132, height: 232 }, foot: 22, sink: 11, detail: 2.55, pixel: 0.25, top: 52 },
  maimone: { size: { width: 210, height: 316 }, foot: 24, sink: 12, detail: 2.45, pixel: 0.228, top: 69 },
  abba: { size: { width: 236, height: 316 }, foot: 34, sink: 18, detail: 2.5, pixel: 0.235, top: 67 },
  rosa: { size: { width: 112, height: 196 }, foot: 18, sink: 9, detail: 2.7, pixel: 0.25, top: 45 },
  antoni: { size: { width: 112, height: 204 }, foot: 20, sink: 10, detail: 2.75, pixel: 0.25, top: 48 },
  ombra: { size: { width: 96, height: 128 }, foot: 18, sink: 14, detail: 1.95, pixel: 0.25, top: 27 },
  sirbone: { size: { width: 158, height: 126 }, foot: 28, sink: 20, detail: 2, pixel: 0.25, top: 27 },
  mangiadora: { size: { width: 190, height: 262 }, foot: 26, sink: 14, detail: 2.4, pixel: 0.25, top: 58 },
  erchitu: { size: { width: 250, height: 230 }, foot: 42, sink: 30, detail: 2.6, pixel: 0.25, top: 50 },
  elene: { size: { width: 116, height: 190 }, foot: 20, sink: 10, detail: 2.75, pixel: 0.25, top: 44 },
  padre: { size: { width: 112, height: 204 }, foot: 20, sink: 10, detail: 2.75, pixel: 0.25, top: 48 },
  bisente: { size: { width: 132, height: 212 }, foot: 20, sink: 10, detail: 2.75, pixel: 0.25, top: 49 },
  filumena: { size: { width: 116, height: 196 }, foot: 18, sink: 9, detail: 2.7, pixel: 0.25, top: 45 },
  gavinu: { size: { width: 116, height: 204 }, foot: 20, sink: 10, detail: 2.75, pixel: 0.25, top: 48 },
  jana: { size: { width: 96, height: 170 }, foot: 16, sink: 8, detail: 2.3, pixel: 0.13, top: 22 },
  madre: { size: { width: 112, height: 196 }, foot: 18, sink: 9, detail: 2.7, pixel: 0.25, top: 45 },
  pipistrello: { size: { width: 150, height: 130 }, foot: 14, sink: 10, detail: 2.1, pixel: 0.25, top: 26 },
  argia: { size: { width: 150, height: 130 }, foot: 34, sink: 24, detail: 2.25, pixel: 0.25, top: 26 },
  mere: { size: { width: 168, height: 226 }, foot: 20, sink: 10, detail: 2.95, pixel: 0.25, top: 56 },
  suta: { size: { width: 310, height: 260 }, foot: 34, sink: 20, detail: 2.4, pixel: 0.29, top: 64 },
  gorru: { size: { width: 430, height: 372 }, foot: 46, sink: 26, detail: 2.2, pixel: 0.36, top: 110 },
  efis: { size: { width: 116, height: 212 }, foot: 20, sink: 10, detail: 2.75, pixel: 0.25, top: 48 },
  luxia: { size: { width: 112, height: 196 }, foot: 18, sink: 9, detail: 2.7, pixel: 0.25, top: 45 },
  mamuthone: { size: { width: 140, height: 212 }, foot: 24, sink: 12, detail: 2.7, pixel: 0.25, top: 48 },
  issohadore: { size: { width: 128, height: 214 }, foot: 20, sink: 10, detail: 2.7, pixel: 0.25, top: 48 },
  guvernadore: { size: { width: 150, height: 250 }, foot: 22, sink: 11, detail: 2.75, pixel: 0.26, top: 62 },
  caratza: { size: { width: 216, height: 268 }, foot: 20, sink: 8, detail: 2.35, pixel: 0.26, top: 72 },
  riflesso: { size: { width: 216, height: 268 }, foot: 20, sink: 8, detail: 2.35, pixel: 0.26, top: 72 },
  bastianu: { size: { width: 112, height: 200 }, foot: 20, sink: 10, detail: 2.75, pixel: 0.25, top: 46 },
  mascherato: { size: { width: 112, height: 204 }, foot: 20, sink: 10, detail: 2.75, pixel: 0.25, top: 48 },
  mascherata: { size: { width: 112, height: 196 }, foot: 18, sink: 9, detail: 2.7, pixel: 0.25, top: 45 },
  liberato: { size: { width: 112, height: 204 }, foot: 20, sink: 10, detail: 2.75, pixel: 0.25, top: 48 },
  grazia: { size: { width: 112, height: 196 }, foot: 18, sink: 9, detail: 2.7, pixel: 0.25, top: 45 },
};
/** Ritaglio del volto: larghezza e inizio dall'alto in parti dell'immagine, direzione e spostamento dal centro. */
export const FACES: Record<Kind, [wide: number, from: number, turn: number, aside?: number]> = { reula: [0.52, 0.06, 0], stria: [0.28, 0.24, 0], re: [0.34, 0.04, 0], ismentigadu: [0.3, 0.05, 0], pizzinnu: [0.56, 0.08, 0], cantadore: [0.56, 0.03, 0], ammutadori: [0.56, 0.3, 0], idolo: [0.4, 0.08, 0], macedda: [0.36, 0.16, 0], numene: [0.32, 0.04, 0], lumina: [0.54, 0.09, 0], larentu: [0.56, 0.08, 0], pupia: [0.5, 0.26, 0], cavuru: [0.8, 0.158, 1], filonzana: [0.34, 0.2, 0], telargiu: [0.44, 0.3, 0], mariedda: [0.52, 0.05, 0], barore: [0.6, 0, 0], pana: [0.52, 0.05, 0], annegau: [0.44, 0.21, 0], maimone: [0.32, 0.31, 0], abba: [0.36, 0.13, 0], rosa: [0.52, 0.05, 0], bisente: [0.56, 0.03, 0], filumena: [0.52, 0.05, 0], antoni: [0.56, 0.03, 0], ombra: [0.7, 0.12, 0], sirbone: [0.56, 0.22, 0, -0.12], mangiadora: [0.4, 0.13, 0], erchitu: [0.42, 0.2, 0, -0.11], elene: [0.56, 0.06, 0], padre: [0.56, 0.03, 0], gavinu: [0.56, 0.03, 0], jana: [0.56, 0.05, 0], madre: [0.52, 0.05, 0], pipistrello: [0.42, 0.16, 0], argia: [0.52, 0.3, 0], mere: [0.44, 0.03, 0], suta: [0.355, 0.24, 0], gorru: [0.265, 0.04, 0], efis: [0.56, 0.05, 0], luxia: [0.56, 0.05, 0], mamuthone: [0.5, 0.07, 0], issohadore: [0.5, 0.05, 0], guvernadore: [0.5, 0.1, 0], caratza: [0.62, 0.2, 0], riflesso: [0.62, 0.2, 0], bastianu: [0.56, 0.03, 0], mascherato: [0.56, 0.03, 0], mascherata: [0.52, 0.05, 0], liberato: [0.56, 0.03, 0], grazia: [0.52, 0.05, 0] };
export const DIRECTIONS = 8;
/** Le pose di chi cammina: fermo, poi un passo intero. */
export const STEPS = Array.from({ length: WALK + 1 }, (_, i) => String(i));
/** Tutte le figure hanno pixel della stessa misura, grandi come quelli di Atzara; le più piccole un po' più fini. */
export const BIG = 0.472;
/** Le pose di mezzo: quelle senza cui il movimento c'è già. */
export const BETWEEN = (kind: Kind, step: string) => (BEATS[kind] ? Number(step) % 2 === 1 : Number(step) > 0 && Number(step) <= WALK && Number(step) % 2 === 0);
export const FLAPS = Array.from({ length: FLAP + 1 }, (_, i) => String(i));
/** Chi ha un volto vivo: ogni tanto sbatte gli occhi. */
export const BLINKS = new Set<Kind>(['elene', 'padre', 'gavinu', 'jana', 'madre', 'efis', 'luxia', 'bastianu', 'liberato', 'antoni', 'grazia', 'rosa', 'bisente', 'filumena', 'mariedda', 'barore', 'lumina', 'larentu', 'cantadore']);
/** Chi vola batte sempre le ali o il mantello, a questo ritmo. */
export const BEATS: Partial<Record<Kind, number>> = { ombra: 3, pupia: 1.7, ammutadori: 2, pipistrello: 11, macedda: 13, stria: 3.4 };
/** Lato del ritratto in pixel. */
export const PORTRAIT = 40;
/** Le misure di una figura in pixel grandi: si fotografa al doppio, poi "chunky" dimezza. */
export function coarse(kind: Kind): { size: { width: number; height: number }; foot: number; sink: number; detail: number; pixel: number } {
  const { size, foot, sink, detail, pixel } = CAST[kind], big = Math.min(BIG, pixel * 2.2), k = pixel / big * 2, fit = (n: number) => Math.ceil(n * k / 2) * 2;
  const height = fit(size.height), low = Math.round(foot * k);
  return { size: { width: fit(size.width), height }, foot: low, sink: sink * k / 2, detail: detail * k, pixel: big };
}

/** Le pose che servono al gioco, figura per figura: ognuna si fotografa dalle direzioni date. */
export function poses(): Map<Kind, { steps: string[]; turns: number }> {
  const roam = new Set<Kind>(['bastianu']), walk = new Set<Kind>(), seen = new Set<Kind>();
  for (const { encounters, finds = [] } of PLACES) {
    // chi fa la ronda si vede camminare a lungo; gli altri inseguono, o si lanciano in battaglia
    for (const e of encounters) e.foes.forEach((f, i) => (i || e.last ? walk : roam).add(f));
    for (const f of finds) if (f.who) seen.add(f.who);
  }
  const read = (o: unknown): void => {
    if (!o || typeof o !== 'object') return;
    if ('walk' in o) walk.add(o.walk as Kind);
    if ('enter' in o) seen.add(o.enter as Kind);
    Object.values(o).forEach(read);
  };
  read([STORY, TALKS]);
  walk.delete('atzara' as Kind); seen.delete('atzara' as Kind);
  const all = new Map<Kind, { steps: string[]; turns: number }>();
  for (const kind of Object.keys(CAST) as Kind[]) {
    if (kind === 'gorru') { all.set(kind, { steps: ['0', '1'], turns: 1 }); continue; } // sempre di fronte: vivo, poi spento
    if (![roam, walk, seen].some((s) => s.has(kind))) continue;
    const steps = BEATS[kind] ? FLAPS : roam.has(kind) ? STEPS : walk.has(kind) ? STEPS.filter((s) => !BETWEEN(kind, s)) : ['0'];
    all.set(kind, { steps: BLINKS.has(kind) ? [...steps, String(BLINK)] : steps, turns: DIRECTIONS });
  }
  return all;
}
