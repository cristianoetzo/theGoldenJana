import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { TexturePass } from 'three/examples/jsm/postprocessing/TexturePass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { Baker, chunky } from './bake';
import type { Foe, Who } from './battle';
import { buildBosco } from './bosco';
import { blow, Effects, Fires, type CueId } from './effects';
import { buildCorte } from './corte';
import { buildPiazza, buildSantuario, buildVicoli } from './maschere';
import { buildCampo, buildGalleria, buildSala } from './miniera';
import { argia, bat, boar, boy, bronze, CANDLES, crab, deep, eater, fly, giant, governor, idol, king, loom, nameless, nightmare, owl, ox, penitent, pupia, reeds, shade, sorrow, spinner, visage, water } from './figures';
import { bard, bells, elder, fisher, freed, girl, herbalist, herder, jana, luminous, masked, master, miner, mother, piper, roper, rosa, shepherd, sister, sorter, veiled, vintner, wanderer, washer } from './folk';
import { BLINK, FLAP, WALK } from './people';
import { buildCaverne, buildCuore, buildSentiero } from './montagna';
import { billboard, pixelTexture, worldX, worldZ, type Scenery } from './kit';
import { buildAltopiano, buildIpogeo, buildNecropoli } from './domus';
import { buildGrotta, buildPorto, buildSpiaggia } from './isola';
import { buildFilari, buildLaghetto, buildPozzo } from './laghetto';
import { Puppet, PUPPET, type Clip } from './puppet';
import { buildNuraghe } from './nuraghe';
import type { Actor, Extra, Shot, Step } from './story';
import { PLACES, type Element, type FoeKind, type Mood, type Place, type Point } from './tuning';
import { buildVigna } from './vigna';
import type { Trial } from './trials';
import type { Band, World } from './world';

/** Inquadratura frontale dall'alto, come in Octopath Traveler; in battaglia si abbassa e si avvicina. */
const EXPLORE = { distance: 372, follow: 0.42 };
const FIGHT = { distance: 268, pitch: 0.34, aim: 6 };
/** Schieramento attorno al centro del campo: Atzara a sinistra, i nemici a destra. */
const HERO_SPOT = { x: -50, z: 3 }, FRIEND_SPOT = { x: -78, z: -14 };
const FOE_SPOTS: Record<number, [number, number][]> = { 1: [[44, 0]], 2: [[34, 8], [66, -10]], 3: [[30, 10], [56, -12], [80, 8]] };
/** Sa Caratza e le sue illusioni sono larghe: stanno più distanti. */
const MASK_SPOTS = [[22, 12], [58, -18], [94, 6]];

export type Tint = 'shade' | 'crystal' | 'gold' | 'blood' | 'bone' | 'wind' | 'leaf' | 'fire';
const TINTS: Record<Tint, string> = { shade: '#7a55b8', crystal: '#8fe4ff', gold: '#ffc94a', blood: '#ff3a26', bone: '#ece0c4', wind: '#a9e6e0', leaf: '#9fd45a', fire: '#ff7a2a' };

type Kind = FoeKind | Extra;
/** Come si modella ogni figura; step è il passo della camminata o il battito d'ali. */
const MODELS: Record<Kind, (step: number) => THREE.Group> = { reula: penitent, stria: owl, re: king, ismentigadu: sorrow, pizzinnu: boy, cantadore: bard, ammutadori: nightmare, idolo: idol, macedda: fly, numene: nameless, lumina: luminous, larentu: herder, pupia, cavuru: crab, filonzana: spinner, telargiu: loom, mariedda: girl, barore: fisher, pana: washer, annegau: reeds, maimone: bronze, abba: water, rosa, bisente: vintner, filumena: herbalist, antoni: freed, ombra: shade, sirbone: boar, mangiadora: eater, erchitu: ox, elene: elder, padre: shepherd, gavinu: wanderer, jana, madre: mother, pipistrello: bat, argia, mere: master, suta: deep, gorru: giant, efis: miner, luxia: sorter, mamuthone: bells, issohadore: roper, guvernadore: governor, caratza: visage, riflesso: visage, bastianu: piper, mascherato: masked, mascherata: veiled, liberato: freed, grazia: sister };
/** Formati delle figure: pixel per unità del modello e misura di un pixel nel mondo. */
/** I colori delle pietre che suonano: rossa, azzurra, oro. */
export const STONE_TONES = ['#ff5a3a', '#5ac8ff', '#ffc94a'];
const CAST: Record<Kind, { size: { width: number; height: number }; foot: number; sink: number; detail: number; pixel: number; top: number }> = {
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
/** Luce di ogni ora: cielo, foschia, luce diffusa (alto e basso) e sole o luna. */
interface Air { sky: string; fog: string; near: number; up: string; down: string; soft: number; sun: string; power: number; from: [number, number, number]; moon: string }
const AIRS: Record<Mood, Air> = {
  vetta: { sky: '#3a1830', fog: '#6a3446', near: 430, up: '#c4b2e4', down: '#74484a', soft: 2.1, sun: '#ffb48a', power: 3.3, from: [-180, 160, 140], moon: '#ff4a2e' },
  cristalli: { sky: '#0a0a1c', fog: '#181638', near: 340, up: '#a8a4e8', down: '#3c2c54', soft: 1.6, sun: '#e4dcff', power: 1.9, from: [-60, 260, 130], moon: '#fff6dc' },
  cuore: { sky: '#120a20', fog: '#221436', near: 350, up: '#a898d0', down: '#4a3040', soft: 1.55, sun: '#ffd8b8', power: 1.9, from: [60, 260, 130], moon: '#ff4a2e' },
  altopiano: { sky: '#e9cf96', fog: '#dfc48e', near: 400, up: '#bcc4ea', down: '#80683c', soft: 1.55, sun: '#ffdc98', power: 3.7, from: [-200, 180, 140], moon: '#fff6dc' },
  sera: { sky: '#4a3a68', fog: '#5a4672', near: 360, up: '#a8a0e6', down: '#6a4038', soft: 1.6, sun: '#ffb88a', power: 2.4, from: [-190, 150, 140], moon: '#fff6dc' },
  roccia: { sky: '#160806', fog: '#2c120c', near: 340, up: '#c8a088', down: '#6a2c20', soft: 1.55, sun: '#ffe0b0', power: 1.8, from: [50, 260, 130], moon: '#fff6dc' },
  calma: { sky: '#dfe0cc', fog: '#d6d8c8', near: 390, up: '#e4e6f0', down: '#8a7c64', soft: 1.7, sun: '#fff0c8', power: 2.5, from: [120, 230, 130], moon: '#fff6dc' },
  vele: { sky: '#c9b6b8', fog: '#c2b0b2', near: 360, up: '#d0c8e6', down: '#8a6a58', soft: 1.6, sun: '#ffdcae', power: 2.8, from: [-190, 160, 140], moon: '#fff6dc' },
  telaio: { sky: '#120a1c', fog: '#241634', near: 340, up: '#b8a4dc', down: '#4a3044', soft: 1.55, sun: '#fff0cc', power: 1.9, from: [60, 260, 130], moon: '#fff6dc' },
  filari: { sky: '#e8bf82', fog: '#dfb27e', near: 400, up: '#b4b8e6', down: '#7a5838', soft: 1.5, sun: '#ffd08a', power: 4, from: [-200, 150, 140], moon: '#fff6dc' },
  laghetto: { sky: '#a9c8cc', fog: '#a6c2c4', near: 370, up: '#c4dcf0', down: '#6a6044', soft: 1.6, sun: '#fff0cc', power: 2.6, from: [180, 210, 130], moon: '#fff6dc' },
  pozzo: { sky: '#050d18', fog: '#0c2030', near: 340, up: '#7fb4cc', down: '#24404a', soft: 1.5, sun: '#c8f0ee', power: 1.9, from: [-50, 260, 130], moon: '#fff6dc' },
  tramonto: { sky: '#e2a06a', fog: '#dc9c6c', near: 420, up: '#aeb2ee', down: '#7a5a44', soft: 1.45, sun: '#ffc27c', power: 4.3, from: [-215, 158, 150], moon: '#fff6dc' },
  notte: { sky: '#1b2450', fog: '#2a3668', near: 340, up: '#7f8fff', down: '#383458', soft: 1.35, sun: '#a9c0ff', power: 2.1, from: [170, 190, 130], moon: '#fff6dc' },
  alba: { sky: '#f3b9a0', fog: '#e9b09c', near: 420, up: '#cdc6f4', down: '#8a6a58', soft: 1.9, sun: '#ffdcb4', power: 3.2, from: [215, 120, 150], moon: '#fff6dc' },
  rossa: { sky: '#2a0d1e', fog: '#4a1f34', near: 340, up: '#a8a0c8', down: '#3a3040', soft: 1.4, sun: '#ffb89c', power: 2.3, from: [170, 190, 130], moon: '#ff4a2e' },
  bosco: { sky: '#0c1a1c', fog: '#16302f', near: 330, up: '#86c4b8', down: '#2f3a2a', soft: 1.35, sun: '#bfeac8', power: 1.9, from: [-90, 240, 110], moon: '#fff6dc' },
  cava: { sky: '#d9a878', fog: '#cf9a72', near: 400, up: '#b8b4dc', down: '#7a5640', soft: 1.5, sun: '#ffcf94', power: 3.9, from: [-215, 170, 120], moon: '#fff6dc' },
  galleria: { sky: '#0e0b10', fog: '#1a1418', near: 330, up: '#8a7a92', down: '#5a3c2a', soft: 1.7, sun: '#ffd0a0', power: 1.7, from: [60, 260, 140], moon: '#fff6dc' },
  festa: { sky: '#33204a', fog: '#4a2c50', near: 360, up: '#a898e0', down: '#6a4038', soft: 1.5, sun: '#ffb27a', power: 2.2, from: [-190, 170, 140], moon: '#ffe9c0' },
  vicoli: { sky: '#141a38', fog: '#202a50', near: 320, up: '#8f98cc', down: '#4a4058', soft: 1.5, sun: '#ccd4f4', power: 1.9, from: [150, 230, 120], moon: '#fff6dc' },
  santuario: { sky: '#160a10', fog: '#26121a', near: 340, up: '#b09098', down: '#5a2e2a', soft: 1.6, sun: '#ffd8b0', power: 1.8, from: [-70, 260, 140], moon: '#fff6dc' },
  abisso: { sky: '#080b18', fog: '#101a30', near: 350, up: '#8f9cc0', down: '#3a3044', soft: 1.4, sun: '#dde4f4', power: 1.9, from: [-80, 250, 130], moon: '#fff6dc' },
};
const mixAir = (a: Air, b: Air, k: number): Air => {
  const tint = (x: string, y: string) => `#${new THREE.Color(x).lerp(new THREE.Color(y), k).getHexString()}`, n = (x: number, y: number) => x + (y - x) * k;
  return { sky: tint(a.sky, b.sky), fog: tint(a.fog, b.fog), near: n(a.near, b.near), up: tint(a.up, b.up), down: tint(a.down, b.down), soft: n(a.soft, b.soft), sun: tint(a.sun, b.sun), moon: tint(a.moon, b.moon), power: n(a.power, b.power), from: a.from.map((v, i) => n(v, b.from[i])) as Air['from'] };
};
/** Ritaglio del volto: larghezza e inizio dall'alto in parti dell'immagine, direzione e spostamento dal centro. */
const FACES: Record<Kind, [wide: number, from: number, turn: number, aside?: number]> = { reula: [0.52, 0.06, 0], stria: [0.28, 0.24, 0], re: [0.34, 0.04, 0], ismentigadu: [0.3, 0.05, 0], pizzinnu: [0.56, 0.08, 0], cantadore: [0.56, 0.03, 0], ammutadori: [0.56, 0.3, 0], idolo: [0.4, 0.08, 0], macedda: [0.36, 0.16, 0], numene: [0.32, 0.04, 0], lumina: [0.54, 0.09, 0], larentu: [0.56, 0.08, 0], pupia: [0.5, 0.26, 0], cavuru: [0.8, 0.158, 1], filonzana: [0.34, 0.2, 0], telargiu: [0.44, 0.3, 0], mariedda: [0.52, 0.05, 0], barore: [0.6, 0, 0], pana: [0.52, 0.05, 0], annegau: [0.44, 0.21, 0], maimone: [0.32, 0.31, 0], abba: [0.36, 0.13, 0], rosa: [0.52, 0.05, 0], bisente: [0.56, 0.03, 0], filumena: [0.52, 0.05, 0], antoni: [0.56, 0.03, 0], ombra: [0.7, 0.12, 0], sirbone: [0.56, 0.22, 0, -0.12], mangiadora: [0.4, 0.13, 0], erchitu: [0.42, 0.2, 0, -0.11], elene: [0.56, 0.06, 0], padre: [0.56, 0.03, 0], gavinu: [0.56, 0.03, 0], jana: [0.56, 0.05, 0], madre: [0.52, 0.05, 0], pipistrello: [0.42, 0.16, 0], argia: [0.52, 0.3, 0], mere: [0.44, 0.03, 0], suta: [0.355, 0.24, 0], gorru: [0.265, 0.04, 0], efis: [0.56, 0.05, 0], luxia: [0.56, 0.05, 0], mamuthone: [0.5, 0.07, 0], issohadore: [0.5, 0.05, 0], guvernadore: [0.5, 0.1, 0], caratza: [0.62, 0.2, 0], riflesso: [0.62, 0.2, 0], bastianu: [0.56, 0.03, 0], mascherato: [0.56, 0.03, 0], mascherata: [0.52, 0.05, 0], liberato: [0.56, 0.03, 0], grazia: [0.52, 0.05, 0] };
const DIRECTIONS = 8, FLIGHT = 9;
/** Le pose di chi cammina: fermo, poi un passo intero. */
const STEPS = Array.from({ length: WALK + 1 }, (_, i) => String(i));
/** Tutte le figure hanno pixel della stessa misura, grandi come quelli di Atzara; le più piccole un po' più fini. */
const BIG = 0.472;
/** Le pose di mezzo: quelle senza cui il movimento c'è già. */
const BETWEEN = (kind: Kind, step: string) => (BEATS[kind] ? Number(step) % 2 === 1 : Number(step) > 0 && Number(step) <= WALK && Number(step) % 2 === 0);
const FLAPS = Array.from({ length: FLAP + 1 }, (_, i) => String(i));
const HERO_PIXEL = BIG;
/** Quanto resta di Atzara quando rinasce Jana. */
const JANA = 0.62;
const FLIES = new Set<Kind>(['ombra', 'pipistrello', 'pupia', 'caratza', 'riflesso', 'ammutadori', 'macedda', 'stria']);

/** Le Janas sono minuscole: stanno a mezz'aria e fanno luce. */
const TINY = new Set<Kind>(['jana', 'lumina']);
/** Chi ha un volto vivo: ogni tanto sbatte gli occhi. */
const BLINKS = new Set<Kind>(['elene', 'padre', 'gavinu', 'jana', 'madre', 'efis', 'luxia', 'bastianu', 'liberato', 'antoni', 'grazia', 'rosa', 'bisente', 'filumena', 'mariedda', 'barore', 'lumina', 'larentu', 'cantadore']);
/** Chi vola batte sempre le ali o il mantello, a questo ritmo. */
const BEATS: Partial<Record<Kind, number>> = { ombra: 3, pupia: 1.7, ammutadori: 2, pipistrello: 11, macedda: 13, stria: 3.4 };

const quadVertex = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
/** Sfoca ciò che è lontano dal piano a fuoco. Due passate, orizzontale e verticale. */
const blurFragment = `
  uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 dir; uniform float near, far, focus, sharp, falloff, radius, tilt, haze;
  varying vec2 vUv;
  float amount(vec2 uv) {
    float z = texture2D(tDepth, uv).x * 2.0 - 1.0;
    float d = 2.0 * near * far / (far + near - z * (far - near));
    float band = smoothstep(0.3, 0.52, abs(uv.y - 0.46)) * tilt; // tilt-shift: bordo alto e basso sempre morbidi
    return clamp(max(max((abs(d - focus) - sharp) / falloff, band), haze), 0.0, 1.0);
  }
  void main() {
    float here = amount(vUv);
    vec4 sum = texture2D(tColor, vUv); float total = 1.0;
    for (int i = -7; i <= 7; i++) {
      if (i == 0) continue;
      vec2 uv = vUv + dir * float(i) / 7.0 * radius * max(here, 0.35);
      float w = exp(-float(i * i) / 22.0) * min(1.0, max(here, amount(uv) - abs(float(i)) / 7.0 * 0.35));
      sum += texture2D(tColor, uv) * w; total += w;
    }
    gl_FragColor = sum / total;
  }`;
/** Ritocco finale: contrasto, toni caldi nelle luci, bordi più scuri. */
const Grade = {
  uniforms: { tDiffuse: { value: null }, haze: { value: 0 }, sway: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float haze, sway; varying vec2 vUv;
    void main() {
      vec2 off = vec2(0.012 + 0.006 * sin(sway), 0.004 * cos(sway * 0.7)) * haze; // il mirto fa vedere doppio
      vec3 c = mix(texture2D(tDiffuse, vUv + off).rgb, texture2D(tDiffuse, vUv - off).rgb, 0.5);
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l), c, 1.06);
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.3);
      c *= mix(vec3(0.93, 0.97, 1.08), vec3(1.03, 1.0, 0.95), smoothstep(0.1, 0.75, l));
      vec2 p = vUv - 0.5;
      gl_FragColor = vec4(c * (1.0 - dot(p, p) * 0.95), 1.0);
    }`,
};

/** Lato del ritratto in pixel. */
const PORTRAIT = 40;
/** Le misure di una figura in pixel grandi: si fotografa al doppio, poi "chunky" dimezza. */
function coarse(kind: Kind): { size: { width: number; height: number }; foot: number; sink: number; detail: number; pixel: number } {
  const { size, foot, sink, detail, pixel } = CAST[kind], big = Math.min(BIG, pixel * 2.2), k = pixel / big * 2, fit = (n: number) => Math.ceil(n * k / 2) * 2;
  const height = fit(size.height), low = Math.round(foot * k);
  return { size: { width: fit(size.width), height }, foot: low, sink: sink * k / 2, detail: detail * k, pixel: big };
}

type Board = ReturnType<typeof billboard>;
interface Bit { at: THREE.Vector3; speed: THREE.Vector3; life: number; color: THREE.Color; size: number; fall: number }
interface Effect { kind: Element | 'break' | 'boost' | 'erbe'; at: THREE.Vector3; time: number; span: number; power: number }
interface Fighter { board: Board; kind: FoeKind; home: THREE.Vector3; lunge: number; shake: number; flash: number; fade: number; state: Foe; phase: number }

/** Il fuoco ha le fiamme, l'oro solo la luce con qualche scintilla. */
export type Glow = 'fuoco' | 'oro';
interface Player { board: Board; at: Point; angle: number; moving: boolean; phase: number; as: Guise }
/** dark: candele spente; lying: a terra; ghost: un'eco, trasparente e dorata. */
export interface Guise { dark?: boolean; lying?: boolean; ghost?: boolean }
interface View { look: THREE.Vector3; pitch: number; distance: number }

/** Disegna esplorazione, scene e battaglie: figure in pixel dentro un piccolo mondo 3D. */
export class Stage {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(28, 16 / 9, 60, 1100);
  private places: Record<Place['id'], Scenery>;
  private scenery: Scenery;
  private place = PLACES[0];
  private open = 0;
  private baker: Baker;
  private models = new Map<string, THREE.Group>();
  private faces = new Map<string, HTMLCanvasElement>();
  private frames = new Map<string, THREE.Texture>();
  /** Attori delle scene, oltre ad Atzara. */
  private actors = new Map<Extra, Player>();
  heroShown = true;
  /** I gruppi di nemici si vedono: le scene possono nasconderli. */
  crowd = true;
  /** Luce che si sposta con le scene: il fuoco, il pendente, una Jana. */
  private glow = new THREE.PointLight('#ffb45a', 0, 90, 1.7);
  private glowing: { at: Point; kind: Glow } | null = null;
  private flight: { from: THREE.Vector3; to: THREE.Vector3; at: number; ms: number; gold: boolean } | null = null;
  private reel: { from: View; to: View; at: number; ms: number } | null = null;
  private sun = new THREE.DirectionalLight();
  private soft = new THREE.HemisphereLight();
  private air = AIRS.tramonto;
  private change: { from: Air; to: Air; at: number; ms: number } | null = null;
  private toBake: [Kind, string, number][] = [];
  private rest = 0;
  readonly puppet: Puppet;
  private hero: Board;
  private bands = new Map<Band, Board>();
  private fighters: Fighter[] = [];
  private fight = false;
  private heroAt = new THREE.Vector3();
  private heroGoal: THREE.Vector3 | null = null;
  private heroFlash = 0;
  private heroDown = 0;
  private aura = 0;
  private charging = -1;
  private stone = false;
  /** Bastianu, quando cammina con Atzara: segue i suoi passi, e in battaglia suona alle sue spalle. */
  private friend: Board | null = null;
  private friendAt = new THREE.Vector3();
  private friendAim = -Math.PI / 2;
  private friendPhase = 0;
  private playing = 0;
  private steps: Point[] = [];
  private rope: THREE.Vector3 | null = null;
  private trail: THREE.Vector3[] = [];
  /** Secondi dall'inizio della frustata e chi la riceve. */
  private lashing = 9;
  private lashAt = new THREE.Vector3();
  private effects: Effect[] = [];
  private readonly gallery = new Effects(this.scene);
  private readonly fires = new Fires(this.scene, 0.5);
  private cubes: THREE.InstancedMesh;
  private count = 0;
  private sparks: Bit[] = [];
  private dummy = new THREE.Object3D();
  private color = new THREE.Color();
  private target: THREE.WebGLRenderTarget;
  private blurA: THREE.WebGLRenderTarget;
  private blurB: THREE.WebGLRenderTarget;
  private blur: THREE.ShaderMaterial;
  private grade: ShaderPass;
  private hazy = false;
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)');
  private quad: FullScreenQuad;
  private composer: EffectComposer;
  private look = new THREE.Vector3();
  private view = { pitch: 0.5, distance: EXPLORE.distance };
  private shakeTime = 0;
  private shakeSize = 0;
  private time = 0;
  private quality = 1;
  private slow = 0;

  constructor(private readonly box: HTMLElement, loaded: () => void) {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    box.append(this.renderer.domElement);
    this.baker = new Baker(this.renderer);
    this.scene.background = new THREE.Color();
    this.scene.fog = new THREE.Fog('#dc9c6c', 420, 900);
    const { sun } = this;
    sun.target.position.set(0, 0, -40);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.6;
    Object.assign(sun.shadow.camera, { left: -270, right: 270, top: 210, bottom: -210, near: 20, far: 700 });
    this.scene.add(sun, sun.target, this.soft, this.glow);
    this.breathe(this.air);

    this.places = { villaggio: buildCorte(), vigna: buildVigna(), nuraghe: buildNuraghe(), bosco: buildBosco(), campo: buildCampo(), galleria: buildGalleria(), sala: buildSala(), piazza: buildPiazza(), vicoli: buildVicoli(), santuario: buildSantuario(), filari: buildFilari(), laghetto: buildLaghetto(), pozzo: buildPozzo(), porto: buildPorto(), spiaggia: buildSpiaggia(), grotta: buildGrotta(), altopiano: buildAltopiano(), necropoli: buildNecropoli(), ipogeo: buildIpogeo(), sentiero: buildSentiero(), caverne: buildCaverne(), cuore: buildCuore() };
    this.scenery = this.places.villaggio;
    for (const p of Object.values(this.places)) this.scene.add(p.group);

    this.puppet = new Puppet(loaded);
    this.hero = billboard(this.puppet.texture, PUPPET.width, PUPPET.height, HERO_PIXEL, PUPPET.sink);
    this.hero.material.color.setScalar(1.12);
    this.hero.material.emissiveMap = this.puppet.texture; // un filo di luce propria: il disegno ha già le sue ombre
    this.hero.material.side = THREE.DoubleSide;
    this.scene.add(this.hero);

    this.cubes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), 1400);
    this.cubes.setColorAt(0, this.color); // crea il buffer dei colori prima della prima compilazione
    this.cubes.frustumCulled = false;
    this.cubes.count = 0;
    this.scene.add(this.cubes);

    const half = { type: THREE.HalfFloatType };
    this.target = new THREE.WebGLRenderTarget(1, 1, { ...half, samples: 4, depthTexture: new THREE.DepthTexture(1, 1) });
    this.blurA = new THREE.WebGLRenderTarget(1, 1, half);
    this.blurB = new THREE.WebGLRenderTarget(1, 1, half);
    this.blur = new THREE.ShaderMaterial({
      vertexShader: quadVertex, fragmentShader: blurFragment, depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: { tColor: { value: null }, tDepth: { value: this.target.depthTexture }, dir: { value: new THREE.Vector2() }, near: { value: this.camera.near }, far: { value: this.camera.far }, focus: { value: 370 }, sharp: { value: 84 }, falloff: { value: 170 }, radius: { value: 0.013 }, tilt: { value: 0.55 }, haze: { value: 0 } },
    });
    this.quad = new FullScreenQuad(this.blur);
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new TexturePass(this.blurB.texture));
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(640, 360), 0.38, 0.6, 0.92));
    this.composer.addPass(new OutputPass());
    this.grade = new ShaderPass(Grade);
    this.composer.addPass(this.grade);

    new ResizeObserver(() => this.resize()).observe(box);
    this.resize();
    this.renderer.compile(this.scene, this.camera);
    this.arrive(PLACES[0]);
  }

  /** Cambia luogo: la telecamera ci arriva di colpo, il sipario nasconde il salto. */
  arrive(place: Place): void {
    this.place = place;
    this.scenery = this.places[place.id];
    for (const p of Object.values(this.places)) p.group.visible = p === this.scenery;
    this.open = 0;
    this.sparks = [];
    this.gallery.clear();
    this.light(place.mood, 0);
    this.settle();
    this.prepare(place);
    this.cut(place.start);
  }
  /** Mette in coda le pose di chi vive qui, e lascia andare quelle di chi è rimasto altrove. */
  private prepare(place: Place): void {
    const roam = new Set<Kind>(place.encounters.filter((e) => !e.last).flatMap((e) => e.foes)), still = new Set<Kind>(place.encounters.filter((e) => e.last).flatMap((e) => e.foes));
    for (const f of place.finds ?? []) if (f.who) still.add(f.who);
    roam.add('bastianu');
    for (const [key, t] of this.frames) { const kind = key.slice(0, key.indexOf('-')) as Kind; if (!roam.has(kind) && !still.has(kind) && !this.actors.has(kind as Extra)) { t.dispose(); this.frames.delete(key); } }
    this.toBake = [];
    for (const kind of [...roam, ...still]) for (const step of BEATS[kind] ? FLAPS : roam.has(kind) ? STEPS : BLINKS.has(kind) ? ['0', String(BLINK)] : ['0']) for (let d = 0; d < DIRECTIONS; d++) this.toBake.push([kind, step, d]);
    // prima un passo sì e uno no, che bastano per camminare; quelli in mezzo rendono poi il movimento più fluido
    this.toBake.sort((a, b) => Number(BETWEEN(a[0], a[1])) - Number(BETWEEN(b[0], b[1])));
  }

  /** Gorru non lascia mai la sua sala. */
  private settle(): void { if (this.place.giant) this.enter('gorru', this.place.giant); else this.leave('gorru'); this.folk(); }
  /** La gente del posto, che resta lì anche fuori dalle scene. */
  private folk(): void { for (const { finds = [] } of PLACES) for (const f of finds) if (f.who) { if (!this.place.finds?.includes(f)) this.leave(f.who); else if (!this.actors.has(f.who)) this.enter(f.who, f); } }

  // ---- scene ----

  /** Cambia sfondo durante una scena; il gioco resta dov'è. */
  dress(id: Place['id'], mood?: Mood): void {
    const place = PLACES.find((p) => p.id === id)!;
    this.arrive(place);
    if (mood) this.light(mood, 0);
  }
  /** Porta la telecamera su un'inquadratura, di colpo o con un movimento lungo ms. */
  film(shot: Shot, ms: number): void {
    const to = { look: new THREE.Vector3(worldX(shot.at.x), shot.high - 3, worldZ(shot.at.y)), pitch: shot.pitch, distance: shot.far * (shot.far < 260 ? 1.08 : 1) };
    this.reel = { from: ms ? { look: this.look.clone(), ...this.view } : to, to, at: 0, ms };
  }
  /** Passa alla luce di un'altra ora. */
  light(mood: Mood, ms: number): void { this.change = { from: this.air, to: AIRS[mood], at: 0, ms }; if (!ms) this.turnLight(0); }
  private turnLight(dt: number): void {
    const c = this.change;
    if (!c) return;
    c.at += dt * 1000;
    const k = c.ms ? Math.min(1, c.at / c.ms) : 1;
    this.breathe(this.air = k === 1 ? c.to : mixAir(c.from, c.to, k));
    if (k === 1) this.change = null;
  }
  private breathe(a: Air): void {
    (this.scene.background as THREE.Color).set(a.sky);
    const fog = this.scene.fog as THREE.Fog;
    fog.color.set(a.fog); fog.near = a.near;
    this.soft.color.set(a.up); this.soft.groundColor.set(a.down); this.soft.intensity = a.soft;
    this.sun.color.set(a.sun); this.sun.intensity = a.power; this.sun.position.set(...a.from);
    const moon = this.scenery?.props.luna as THREE.Mesh | undefined;
    if (moon) (moon.material as THREE.MeshBasicMaterial).color.set(a.moon).multiplyScalar(1.5);
    const stars = this.scenery?.props.stelle as THREE.Points | undefined;
    if (stars) (stars.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - (this.scene.background as THREE.Color).r * 2.5);
  }
  enter(who: Extra, at: Point, as: Guise = {}): void {
    this.leave(who);
    const board = this.board(who);
    if (as.ghost) { Object.assign(board.material, { transparent: true, opacity: 0.62, alphaTest: 0.2, depthWrite: false }); board.material.color.set('#ffe2a0').multiplyScalar(1.7); board.castShadow = false; }
    if (TINY.has(who) || as.ghost) { board.material.emissiveMap = board.material.map; board.material.emissive.set('#ffe0a0').multiplyScalar(0.3); board.castShadow = false; }
    this.actors.set(who, { board, at: { ...at }, angle: Math.PI / 2, moving: false, phase: 0, as });
  }
  leave(who: Extra): void { const a = this.actors.get(who); if (a) this.drop(a.board); this.actors.delete(who); }
  move(who: Extra, at: Point, moving: boolean): void { const a = this.actors.get(who); if (a) { a.at = { ...at }; a.moving = moving; } }
  turn(who: Extra, angle: number): void { const a = this.actors.get(who); if (a) a.angle = angle; }
  whereIs(who: Extra): Point { return this.actors.get(who)?.at ?? { x: 0, y: 0 }; }
  prop(name: string, on: boolean): void { const p = this.scenery.props[name]; if (p) p.visible = on; }
  flash(kind: Extract<Step, { fx: unknown }>['fx'], at: Point): void {
    const p = new THREE.Vector3(worldX(at.x), 0, worldZ(at.y));
    if (kind === 'ombra') { this.sparkle(p.setY(20), 'shade', 80); return; }
    this.effects.push({ kind, at: kind === 'break' ? p.setY(18) : p, time: 0, span: kind === 'break' ? 0.6 : 0.9, power: 1 });
  }
  /** La frana si sbriciola. */
  crumble(at: Point, song = false): void {
    const p = new THREE.Vector3(worldX(at.x), 14, worldZ(at.y) + 8);
    this.sparkle(p, song ? 'gold' : 'bone', 90); this.sparkle(p, song ? 'wind' : 'gold', 40);
    if (song) { this.effects.push({ kind: 'luce', at: p.setY(0), time: 0, span: 0.9, power: 1 }); return; }
    this.effects.push({ kind: 'break', at: p, time: 0, span: 0.6, power: 1 });
    this.shake(7);
  }
  /** Accende o spegne la luce delle scene. */
  shine(at: Point | null, kind: Glow = 'oro'): void { this.glowing = at && { at, kind }; }
  /** Uno sciame di ombre, o di ricordi d'oro, da un punto all'altro. */
  swarm(from: Point, to: Point, ms: number, gold = false): void {
    this.flight = { from: new THREE.Vector3(worldX(from.x), 12, worldZ(from.y)), to: new THREE.Vector3(worldX(to.x), 22, worldZ(to.y)), at: 0, ms, gold };
  }
  /** Il volto di chi parla. */
  likeness(who: Actor): HTMLCanvasElement {
    const face = this.face(who === 'atzara' ? 'hero' : who), copy = document.createElement('canvas');
    copy.width = face.width; copy.height = face.height;
    copy.getContext('2d')!.drawImage(face, 0, 0);
    return copy;
  }
  /** Torna al gioco: via gli attori, luogo e luce di prima; la telecamera rientra con dolcezza. */
  endScene(world: World): void {
    for (const who of [...this.actors.keys()]) if (who !== 'gorru') this.leave(who);
    this.heroShown = this.crowd = true;
    this.reel = this.flight = null;
    this.shine(null);
    if (this.place !== world.place) { this.arrive(world.place); this.cut(world.player); } else this.folk();
  }
  private drawActors(dt: number): void {
    for (const [who, a] of this.actors) {
      a.phase += dt;
      this.pose(a.board, who, a.angle, a.phase, a.moving);
      const breath = Math.sin(a.phase * (who === 'gorru' ? 0.9 : 2.4));
      a.board.scale.set(1 - breath * 0.004, 1 + breath * 0.008, 1);
      a.board.position.set(worldX(a.at.x), TINY.has(who) ? 14 + Math.sin(a.phase * 2) * 2.5 : a.as.lying ? 5 : 0, worldZ(a.at.y));
      if (who === 'gorru') { a.board.material.map = this.frame('gorru', a.as.dark ? '1' : '0', 0); a.board.scale.set(1 - breath * 0.002, 1 + breath * 0.004, 1); }
      a.board.rotation.z = a.as.lying ? 1.42 : 0;
      if (TINY.has(who) || a.as.ghost) a.board.material.emissiveMap = a.board.material.map;
      if (who === 'erchitu' && !a.as.dark) this.candles(a.board, 1);
      if (who === 'mangiadora' && !a.as.dark) this.stolen(a.board.position);
      if (TINY.has(who) || a.as.ghost) for (let i = 0; i < 16; i++) { const k = (i / 16 + this.time * 0.35) % 1, t = i * 2.4 + this.time; this.cube(a.board.position.x + Math.cos(t) * 9, a.board.position.y + k * (TINY.has(who) ? 26 : 46), a.board.position.z + Math.sin(t) * 5, 1.2 * (1 - k), '#ffe08a', 2.2); }
    }
    const g = this.glowing, warm = g?.kind === 'fuoco';
    this.glow.intensity += ((g ? (warm ? 1500 + Math.sin(this.time * 13) * 160 : 1100) : 0) - this.glow.intensity) * (1 - Math.exp(-dt * 5));
    if (g) {
      const x = worldX(g.at.x), z = worldZ(g.at.y);
      this.glow.position.set(x, warm ? 14 : 30, z + (warm ? 5 : 20));
      this.glow.color.set(warm ? '#ff9a4a' : '#ffd98a');
      if (warm) this.flame(x, 2, z, 3.2, 26);
    }
    const f = this.flight;
    if (!f) return;
    f.at += dt * 1000;
    if (f.at > f.ms) { this.flight = null; return; }
    for (let i = 0; i < 130; i++) {
      const k = Math.max(0, Math.min(1, f.at / f.ms * 1.5 - (i % 26) / 52)), wide = Math.sin(k * Math.PI) * 26 + 3, a = i * 2.4 + this.time * 7;
      if (k <= 0 || k >= 1) continue;
      this.cube(f.from.x + (f.to.x - f.from.x) * k + Math.cos(a) * wide, f.from.y + (f.to.y - f.from.y) * k + Math.sin(a * 1.3) * wide * 0.6 + Math.sin(k * Math.PI) * 14, f.from.z + (f.to.z - f.from.z) * k + Math.sin(a) * wide * 0.6, 1.9, f.gold ? (i % 3 ? '#ffc94a' : '#fff2c0') : i % 7 ? '#1d1430' : '#8a62d0', f.gold ? 2.2 : i % 7 ? 1 : 1.8);
    }
  }
  /** I ricordi rubati le girano attorno come braci d'oro. */
  private stolen(at: THREE.Vector3): void {
    for (let i = 0; i < 26; i++) { const a = i * 2.4 + this.time * (0.7 + (i % 3) * 0.2), d = 15 + (i % 5) * 3; this.cube(at.x + Math.cos(a) * d, at.y + 8 + (i * 7.3) % 52 + Math.sin(this.time * 2 + i) * 3, at.z + Math.sin(a) * d * 0.5, 1.4, i % 4 ? '#ffc94a' : '#fff2c0', 2); }
  }
  /** Le due fiammelle sulle corna, seguendo la direzione della figura. */
  private candles(board: Board, size: number): void {
    const { detail, pixel } = CAST.erchitu, unit = detail * pixel, { foot, sink } = CAST.erchitu, a = board.userData.yaw as number;
    for (const [x, y, z] of CANDLES) {
      const side = (x * Math.cos(a) + z * Math.sin(a)) * unit * board.scale.x, deep = -x * Math.sin(a) + z * Math.cos(a);
      const up = ((y * Math.cos(0.3) - deep * Math.sin(0.3)) * unit + (foot - sink) * pixel) * 1.1 * board.scale.y;
      this.flame(board.position.x + side, board.position.y + up, board.position.z + 1.5, size);
    }
  }
  private flame(x: number, y: number, z: number, size: number, count = 9): void {
    for (let i = 0; i < count; i++) {
      const k = (i / count + this.time * 1.7) % 1, w = Math.sin(this.time * 9 + i * 2 + x) * k * size;
      this.cube(x + w + Math.sin(i * 7.1) * size * 0.35 * (1 - k), y + k * 5.4 * size, z + Math.cos(i * 5.3) * size * 0.3, 1.7 * size * (1 - k * 0.8), k < 0.35 ? '#fff0b0' : k < 0.7 ? '#ffb040' : '#ff6a20', 2.6);
    }
  }

  private cut(p: Point): void {
    const v = this.goal(p);
    this.look.copy(v.look);
    Object.assign(this.view, { pitch: v.pitch, distance: v.distance });
  }

  private goal(p: Point): { look: THREE.Vector3; pitch: number; distance: number } {
    const f = this.place.field;
    if (this.fight) return { look: new THREE.Vector3(worldX(f.x) + 10, FIGHT.aim, worldZ(f.y)), pitch: FIGHT.pitch, distance: FIGHT.distance };
    return { look: new THREE.Vector3(worldX(p.x) * EXPLORE.follow, this.scenery.aim, worldZ(p.y) * 0.2 - 2), pitch: this.scenery.pitch, distance: EXPLORE.distance };
  }

  // ---- nemici: modellati in 3D, poi fotografati in pixel ----

  /** Direzione 0 di fronte, poi in senso antiorario. Di fronte si gira appena, per dare volume. */
  private frame(kind: Kind, step: string, direction: number): THREE.Texture {
    const key = `${kind}-${step}-${direction}`;
    let t = this.frames.get(key);
    if (!t) {
      const { size, foot, detail } = coarse(kind);
      t = pixelTexture(chunky(this.baker.shoot(this.model(kind, step), direction ? direction / DIRECTIONS * Math.PI * 2 : -0.35, size, foot, detail)));
      this.frames.set(key, t);
    }
    return t;
  }
  /** La statuina, tenuta finché serve: pesa molto più dei suoi disegni, quindi se ne conservano poche. */
  private model(kind: Kind, step: string): THREE.Group {
    const name = `${kind}-${step}`, m = this.models.get(name) ?? MODELS[kind](Number(step));
    this.models.delete(name); this.models.set(name, m); // l'ultima usata va in fondo
    for (const [old, g] of this.models) { if (this.models.size <= 4) break; g.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); this.models.delete(old); }
    return m;
  }

  private board(kind: Kind): Board {
    const { size, pixel, sink } = coarse(kind), board = billboard(this.frame(kind, '0', 0), size.width / 2, size.height / 2, pixel, sink);
    board.material.color.setScalar(1.2); // le ombre sono già dipinte: compensa la seconda illuminazione
    this.scene.add(board);
    return board;
  }

  private drop(board: Board): void { this.scene.remove(board); board.geometry.dispose(); board.material.dispose(); }

  private pose(board: Board, kind: Kind, angle: number, phase: number, moving: boolean): void {
    const turn = Math.round(Math.atan2(Math.cos(angle), Math.sin(angle)) / (Math.PI * 2) * DIRECTIONS);
    const beat = BEATS[kind], step = beat ? String(FLAP - Math.abs(Math.floor(phase * beat * FLAP) % (FLAP * 2) - FLAP)) : moving ? String(1 + Math.floor(phase * 1.625 * WALK) % WALK) : BLINKS.has(kind) && phase % 3.7 > 3.58 ? String(BLINK) : '0';
    const d = (turn + DIRECTIONS) % DIRECTIONS;
    board.userData.yaw = d ? d / DIRECTIONS * Math.PI * 2 : -0.35;
    // una posa di mezzo non ancora pronta lascia il posto a quella prima: niente scatti per disegnarla
    board.material.map = this.frame(kind, BETWEEN(kind, step) && !this.frames.has(`${kind}-${step}-${d}`) ? String(Number(step) - 1) : step, d);
  }

  /** Icona quadrata per l'ordine dei turni. */
  face(who: 'hero' | Kind): HTMLCanvasElement {
    let f = this.faces.get(who);
    if (!f) this.faces.set(who, f = this.crop(who));
    return f;
  }
  private crop(who: 'hero' | Kind): HTMLCanvasElement {
    if (who === 'hero') { // di profilo, anche se un attimo prima dava le spalle
      return this.puppet.snapshot('right-stand-0', -14, -104, 30, 30, 4);
    }
    const [wide, from, turn, aside = 0] = FACES[who];
    // il ritratto si rifà apposta, un po' più fitto della figura in scena
    const { size: small, foot, detail } = CAST[who], k = PORTRAIT * 2 / (small.width * wide), size = { width: Math.round(small.width * k / 2) * 2, height: Math.round(small.height * k / 2) * 2 };
    const image = chunky(this.baker.shoot(this.model(who, '0'), turn ? turn / DIRECTIONS * Math.PI * 2 : -0.35, size, foot * k, detail * k)), c = document.createElement('canvas'), g = (c.width = c.height = PORTRAIT * 4, c.getContext('2d')!);
    g.imageSmoothingEnabled = false;
    g.drawImage(image, Math.round((image.width - PORTRAIT) / 2 + image.width * aside), Math.round(image.height * from), PORTRAIT, PORTRAIT, 0, 0, c.width, c.height);
    return c;
  }

  portrait(): HTMLCanvasElement {
    return this.puppet.snapshot('down-hips-0', -27, -104, 55, 106, 4);
  }

  private resize(): void {
    const w = Math.max(1, this.box.clientWidth), h = Math.max(1, this.box.clientHeight);
    const ratio = Math.min(devicePixelRatio, 1080 / h, 2) * this.quality;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h);
    this.composer.setPixelRatio(ratio);
    this.composer.setSize(w, h);
    for (const t of [this.target, this.blurA, this.blurB]) t.setSize(Math.round(w * ratio), Math.round(h * ratio));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** Se il computer fatica, abbassa la risoluzione invece di rallentare il gioco. */
  private adapt(dt: number): void {
    if (this.toBake.length) return; // la fatica di adesso è passeggera
    this.slow = dt > 24 ? this.slow + 1 : Math.max(0, this.slow - 2);
    if (this.slow < 45 || this.quality <= 0.5) return;
    this.quality -= 0.25;
    this.slow = 0;
    this.resize();
  }

  shake(size: number): void { this.shakeTime = 130; this.shakeSize = size; }

  // ---- battaglia ----

  enterFight(foes: Foe[]): void {
    this.fight = this.puppet.battle = true;
    this.scenery.near.visible = false;
    const f = this.place.field, cx = worldX(f.x), cz = worldZ(f.y);
    this.heroAt.set(cx + HERO_SPOT.x, 0, cz + HERO_SPOT.z);
    this.heroGoal = null;
    this.heroDown = this.heroFlash = this.aura = 0;
    this.stone = this.hazy = false;
    this.charging = -1;
    for (const b of this.bands.values()) b.visible = false;
    this.fighters = foes.map((state, i) => {
      const [x, z] = foes.some((o) => o.fake) ? MASK_SPOTS[i] : FOE_SPOTS[foes.length][i];
      return { board: this.board(state.kind), kind: state.kind, home: new THREE.Vector3(cx + x, 0, cz + z), lunge: 0, shake: 0, flash: 0, fade: 1, state, phase: i * 1.7 };
    });
    this.cut(f);
    this.look.x += 30; // un breve carrello all'inizio
  }

  leaveFight(player: Point): void {
    this.fight = this.puppet.battle = false;
    this.scenery.near.visible = true;
    for (const f of this.fighters) this.drop(f.board);
    for (const b of this.bands.values()) b.visible = true;
    this.fighters = [];
    this.effects = [];
    this.gallery.clear();
    this.hazy = false;
    this.rope = null;
    this.heroDown = this.aura = 0;
    this.cut(player);
  }

  /** Punto del corpo di chi combatte: i piedi, il petto o sopra la testa. */
  private point(who: Who, where: 'foot' | 'chest' | 'top'): THREE.Vector3 {
    const k = { foot: 0, chest: 0.5, top: 1.08 }[where];
    if (who === 'hero') return this.heroAt.clone().setY(48 * k);
    if (who === 'bastianu') return this.friendAt.clone().setY(46 * k);
    const f = this.fighters[who];
    return f.home.clone().setY(CAST[f.kind].top * k + (FLIES.has(f.kind) && where !== 'foot' ? FLIGHT * 0.6 : 0));
  }

  /** Posizione sullo schermo, da 0 a 1, per i riquadri disegnati sopra la scena. */
  project(who: Who, where: 'foot' | 'chest' | 'top'): Point {
    const v = this.point(who, where).project(this.camera);
    return { x: v.x / 2 + 0.5, y: 0.5 - v.y / 2 };
  }

  /** Atzara esegue una mossa; restituisce i ms fino al colpo. */
  heroPlay(clip: Clip, near?: number): number {
    if (near === undefined) this.heroGoal = null;
    else this.heroGoal = this.fighters[near].home.clone().add(new THREE.Vector3(-(clip === 'slash' ? 44 : 20) - CAST[this.fighters[near].kind].size.width * 0.07, 0, 1.5));
    if (clip === 'slash' && near !== undefined) { this.lashing = 0; this.lashAt = this.point(near, 'chest'); this.trail = []; }
    return this.puppet.play(clip);
  }
  heroHome(): void { this.heroGoal = null; }
  heroThread(target: number | null): void { this.rope = target === null ? null : this.point(target, 'chest'); }
  heroHurt(): void { this.heroFlash = 0.14; this.puppet.play('hurt'); this.burst('hero', 'blood', 16); }
  heroFall(): void { this.heroDown = 0.001; }
  setAura(level: number): void { this.aura = level; }
  /** Cuore di Pietra: schegge che le girano attorno finché dura. */
  setStone(on: boolean): void { this.stone = on; }
  /** Mirto: tutta la scena si sfoca e ondeggia. */
  setHaze(on: boolean): void { this.hazy = on; }
  setCharging(who: number): void { this.charging = who; }
  /** Bastianu suona: le note volano verso un nemico o verso Atzara. */
  friendPlay(to: Who): void {
    this.playing = 0.9;
    this.flight = { from: this.point('bastianu', 'chest'), to: this.point(to, 'chest'), at: 0, ms: 620, gold: true };
  }
  /** Un'illusione torna a farsi vedere. */
  foeReturn(i: number): void { this.fighters[i].fade = 1; this.burst(i, 'shade', 40); }
  foeLunge(i: number): void { this.fighters[i].lunge = 1; }
  foeHurt(i: number, strong: boolean): void { const f = this.fighters[i]; f.shake = strong ? 0.45 : 0.28; f.flash = 0.1; }
  effect(kind: Effect['kind'], who: Who, power = 0): void {
    this.effects.push({ kind, at: this.point(who, kind === 'luce' || kind === 'vento' || kind === 'boost' || kind === 'erbe' ? 'foot' : 'chest'), time: 0, span: kind === 'break' ? 0.6 : 0.9, power });
  }

  /** Un effetto della galleria ai piedi di chi lo riceve; su più bersagli insieme costa come su uno. */
  show(id: CueId, ...to: Who[]): void {
    const alive = to.filter((w) => typeof w !== 'number' || this.fighters[w].fade > 0.5 || id === 'svanisce' || id === 'libero');
    if (!alive.length) return;
    const aimed = id === 'colpo' || id === 'debole' || id === 'rotto' || id === 'tonfo', high = id === 'occhi' || id === 'libero';
    const height = Math.round(this.point(alive[0], 'chest').y / 1.04);
    this.gallery.play(id, alive.map((w) => (high ? this.point(w, 'chest') : this.point(w, 'foot'))), FIGHT.pitch, { toLeft: alive[0] === 'hero' && id !== 'difesa', dim: this.calm.matches, options: aimed ? { height } : {} });
  }
  /** Il colpo di un nemico arriva su Atzara. */
  struck(kind: FoeKind, heavy: boolean): void { this.show(blow(kind, heavy), 'hero'); }
  /** Lo stesso, ma in un punto della mappa. */
  showAt(id: CueId, p: Point): void { this.gallery.play(id, [new THREE.Vector3(worldX(p.x), 0, worldZ(p.y))], this.view.pitch, { dim: this.calm.matches }); }

  burst(who: Who, tint: Tint, count: number): void { this.sparkle(this.point(who, 'chest'), tint, count); }
  private sparkle(at: THREE.Vector3, tint: Tint, count: number): void {
    for (let i = 0; i < count && this.sparks.length < 260; i++) {
      const a = Math.random() * Math.PI * 2, v = 14 + Math.random() * 46;
      this.sparks.push({
        at: at.clone(), speed: new THREE.Vector3(Math.cos(a) * v, 8 + Math.random() * 60, Math.sin(a) * v * 0.6),
        life: 0.35 + Math.random() * 0.4, color: new THREE.Color(TINTS[tint]).multiplyScalar(tint === 'gold' || tint === 'fire' ? 2.6 : 1.3), size: 0.8 + Math.random() * 0.9, fall: tint === 'leaf' ? -20 : 170,
      });
    }
  }

  // ---- cubetti di luce: filo, scie, scintille ----

  private cube(x: number, y: number, z: number, size: number, color: THREE.ColorRepresentation, boost = 1): void {
    if (this.count >= this.cubes.instanceMatrix.count || size <= 0) return;
    this.dummy.position.set(x, y, z);
    this.dummy.scale.setScalar(size);
    this.dummy.updateMatrix();
    this.cubes.setMatrixAt(this.count, this.dummy.matrix);
    this.cubes.setColorAt(this.count++, this.color.set(color).multiplyScalar(boost));
  }

  private line(a: THREE.Vector3, b: THREE.Vector3, bend: number): void {
    const n = Math.max(4, Math.min(160, Math.round(a.distanceTo(b) / 0.8)));
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      this.cube(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * bend + Math.sin(k * 14 - this.time * 30) * Math.sin(k * Math.PI) * 1.4, a.z + (b.z - a.z) * k + 1, 0.95, i % 5 ? '#ffb52e' : '#ffe9a0', 2.4);
    }
  }

  /** La zirogna: manico corto e nerbo di cuoio che si carica dietro la spalla, schiocca sul bersaglio e ricade. */
  private lash(hand: THREE.Vector3, grip: THREE.Vector3): void {
    const t = this.lashing, ease = (a: number, b: number) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
    const out = ease(0.17, 0.27), back = ease(0.36, 0.7), whole = Math.min(1, t / 0.12) * (1 - ease(0.6, 0.72));
    const behind = hand.clone().add(new THREE.Vector3(-30, 4 + ease(0, 0.17) * 20, 0)), low = hand.clone().add(new THREE.Vector3(16, -hand.y + 2, 3));
    const end = behind.lerp(this.lashAt, out).lerp(low, back);
    end.y += Math.sin(out * Math.PI) * 26;
    // il nerbo segue la direzione del manico, poi si piega verso la punta
    const knee = grip.clone().sub(hand).multiplyScalar(4 * (1 - out * 0.7)).add(hand).lerp(hand.clone().lerp(end, 0.5).add(new THREE.Vector3(0, 9, 0)), out * 0.75);
    const at = (k: number) => { const u = 1 - k; return new THREE.Vector3(0, Math.sin(k * 9 - t * 34) * Math.sin(k * Math.PI) * 2.2 * (1 - out * 0.6), 0).addScaledVector(grip, u * u).addScaledVector(knee, 2 * u * k).addScaledVector(end, k * k); };
    for (let i = 0; i <= 10; i++) { const p = hand.clone().lerp(grip, i / 10); this.cube(p.x, p.y, p.z + 1, 2.4, i % 5 ? '#3d2213' : '#c9a25a', 1); }
    const n = 90;
    for (let i = 0; i <= n * whole; i++) { const k = i / n, p = at(k); this.cube(p.x, p.y, p.z + 1, 2.5 - k * 1.5, i % 6 < 2 ? '#9a6a3c' : '#643f25', 1); }
    if (out > 0.05 && back < 0.1) { this.trail.push(end.clone()); this.trail = this.trail.slice(-14); } else this.trail.splice(0, 2);
  }

  private drawEffect(e: Effect): void {
    const k = e.time / e.span, { x, y, z } = e.at, more = 1 + e.power * 0.4;
    if (e.kind === 'luce') for (let i = 0; i < 90 * more; i++) { // colonna di luce che scende
      const a = i * 2.4, r = (1 - k) * 9 * more * Math.sqrt((i * 0.618) % 1), h = (i * 1.7 + e.time * 160) % 90;
      this.cube(x + Math.cos(a) * r, 90 - h, z + Math.sin(a) * r * 0.6, 1.8 * (1 - k * 0.7), i % 3 ? '#ffe9a0' : '#ffffff', 2.6);
    } else if (e.kind === 'vento') for (let i = 0; i < 60 * more; i++) { // mulinello
      const t = i / (60 * more), a = t * 16 + e.time * 13, r = (5 + t * 11) * more * Math.min(1, k * 4);
      this.cube(x + Math.cos(a) * r, 2 + t * 38, z + Math.sin(a) * r * 0.55, (1.5 - t * 0.5) * Math.sin(k * Math.PI), i % 4 ? '#a9e6e0' : '#f2fffb', 1.5);
    } else if (e.kind === 'erbe') for (let i = 0; i < 34; i++) {
      const t = (i / 34 + k) % 1, a = i * 2.4 + e.time * 3;
      this.cube(x + Math.cos(a) * 13, 3 + t * 50, z + Math.sin(a) * 6 + 2, 1.5 * Math.sin(k * Math.PI), i % 3 ? '#9fd45a' : '#fff6c0', 1.7);
    } else if (e.kind === 'boost') for (let i = 0; i < 46; i++) {
      const a = i / 46 * Math.PI * 2, r = 6 + k * 26;
      this.cube(x + Math.cos(a) * r, 1 + k * 5, z + Math.sin(a) * r * 0.6, 1.9 * (1 - k), i % 2 ? '#ffc94a' : '#ff8a3a', 2.4);
    } else if (e.kind === 'break') for (let i = 0; i < 56; i++) {
      const a = i / 14 * Math.PI, r = (4 + (i % 4) * 3) + k * 34;
      this.cube(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, z + 3, 2.6 * (1 - k), i % 2 ? '#bfe6ff' : '#ffffff', 2);
    }
  }

  // ---- fotogramma ----

  private drawHero(world: World, dt: number): void {
    const { hero, puppet } = this, p = world.player;
    if (this.fight) {
      const f = this.place.field, goal = this.heroGoal ?? new THREE.Vector3(worldX(f.x) + HERO_SPOT.x, 0, worldZ(f.y) + HERO_SPOT.z);
      this.heroAt.lerp(goal, 1 - Math.exp(-dt * 13));
      puppet.update(dt, 'right', false);
    } else {
      this.heroAt.set(worldX(p.x), 0, worldZ(p.y));
      puppet.update(dt, world.facing, world.moving);
    }
    hero.visible = puppet.ready && world.started && this.heroShown;
    const { reborn } = puppet;
    if (reborn !== world.hero.songs.includes('rinascita')) { puppet.reborn = !reborn; this.faces.delete('hero'); }
    hero.position.copy(this.heroAt).setY(reborn ? 5 + Math.sin(this.time * 2) * 1.6 : 0); // da Jana è più piccola, e non tocca terra
    hero.scale.setScalar(reborn ? JANA : 1);
    hero.castShadow = !reborn;
    if (reborn && hero.visible) for (let i = 0; i < 26; i++) { const k = (i / 26 + this.time * 0.3) % 1, a = i * 2.4 + this.time * 0.8; this.cube(this.heroAt.x + Math.cos(a) * (9 + (i % 3) * 3), 2 + k * 42, this.heroAt.z + Math.sin(a) * 6, 1.3 * Math.sin(k * Math.PI), i % 4 ? '#ffe08a' : '#ffffff', 2.2); }
    if (this.heroDown > 0) this.heroDown = Math.min(1, this.heroDown + dt * 2.6);
    hero.rotation.z = this.heroDown ** 2 * 1.35;
    this.heroFlash -= dt;
    hero.material.emissive.setScalar(this.heroFlash > 0 ? 1.6 : reborn ? 0.42 : 0.16);

    const spot = (which: 'hand' | 'tip') => { const a = puppet.anchor(which), size = HERO_PIXEL * hero.scale.x; return new THREE.Vector3(hero.position.x + a.x * size, hero.position.y + a.y * size * 1.1, hero.position.z + 1.5); };
    this.lashing += dt;
    if (this.lashing < 0.72) this.lash(spot('hand'), spot('tip')); else this.trail.splice(0, 6);
    this.trail.forEach((t, i) => { const k = (i + 1) / this.trail.length; this.cube(t.x, t.y, t.z, 1.1 * k, '#ffe9c0', 1.6 * k); });
    if (this.rope) this.line(spot('hand'), this.rope, -3);
    if (this.fight && this.stone) for (let i = 0; i < 30; i++) {
      const a = i * 0.63 + this.time * (i % 2 ? 1.1 : -0.8), y = 6 + (i * 9.7) % 42;
      this.cube(this.heroAt.x + Math.cos(a) * 15, y + Math.sin(this.time * 2 + i) * 1.5, this.heroAt.z + Math.sin(a) * 7, i % 5 ? 2.5 : 1.5, i % 5 ? (i % 2 ? '#9a9484' : '#6f6a5e') : '#ffb45a', i % 5 ? 1 : 2.2);
    }
    for (let i = 0; i < this.aura * 16; i++) {
      const t = (i * 0.137 + this.time * 0.9) % 1, a = i * 2.4 + this.time * 2;
      this.cube(this.heroAt.x + Math.cos(a) * 12, t * 46, this.heroAt.z + Math.sin(a) * 5, 1.5 * (1 - t), i % 3 ? '#ffb52e' : '#ff7a2a', 2.4);
    }
  }

  private drawFriend(world: World, dt: number): void {
    const here = world.hero.friends.includes('bastianu') && !this.actors.has('bastianu') && this.heroShown && !this.reel && this.place === world.place;
    if (!here) { if (this.friend) this.friend.visible = false; this.steps = []; return; }
    const board = this.friend ??= this.board('bastianu'), before = this.friendAt.clone();
    board.visible = true;
    this.friendPhase += dt; this.playing -= dt;
    if (this.fight) {
      const f = this.place.field;
      this.friendAt.set(worldX(f.x) + FRIEND_SPOT.x, 0, worldZ(f.y) + FRIEND_SPOT.z);
      this.pose(board, 'bastianu', 0.5, this.friendPhase, false);
    } else {
      const p = world.player, last = this.steps.at(-1);
      if (!last) this.steps = [{ x: p.x - 16, y: p.y + 6 }];
      else if (Math.hypot(p.x - last.x, p.y - last.y) > 60) this.steps = [{ x: p.x - 16, y: p.y + 6 }]; // un salto: non si attraversa la stanza
      else if (Math.hypot(p.x - last.x, p.y - last.y) > 2) this.steps.push({ x: p.x, y: p.y });
      if (this.steps.length > 11) this.steps.shift();
      const goal = new THREE.Vector3(worldX(this.steps[0].x - Math.max(0, 15 - Math.abs(p.x - this.steps[0].x))), 0, worldZ(this.steps[0].y)); // mai proprio davanti o dietro di lei
      if (this.steps.length === 1) this.friendAt.copy(goal); else this.friendAt.lerp(goal, 1 - Math.exp(-dt * 7));
      const d = this.friendAt.clone().sub(before), moving = d.length() > dt * 9 && this.steps.length > 1;
      if (moving) this.friendAim = Math.atan2(d.z, d.x);
      this.pose(board, 'bastianu', this.friendAim, this.friendPhase, moving);
    }
    const beat = this.playing > 0 ? Math.abs(Math.sin(this.playing * 14)) : 0;
    board.position.copy(this.friendAt).setY(beat * 3);
    board.scale.set(1, 1 + Math.sin(this.friendPhase * 2.4) * 0.008 - beat * 0.03, 1);
    for (let i = 0; beat && i < 10; i++) { const k = (i / 10 + this.time * 1.3) % 1, a = i * 2.4 + this.time * 3; this.cube(this.friendAt.x + 5 + Math.cos(a) * 9, 28 + k * 26, this.friendAt.z + 4, 1.7 * (1 - k), i % 2 ? '#ffd86a' : '#7af0d0', 2.2); }
  }

  private drawFighter(f: Fighter, i: number, dt: number): void {
    const { board, state } = f, fallen = state.hp <= 0 && f.fade < 1;
    f.phase += dt; f.shake -= dt; f.flash -= dt;
    f.lunge = Math.max(0, f.lunge - dt * 2.1);
    const down = state.broken > 0, reach = Math.sin(Math.min(1, (1 - f.lunge) * 1.25) * Math.PI) * (f.lunge > 0 ? 1 : 0);
    const flying = FLIES.has(f.kind) && !down && !fallen, breath = Math.sin(f.phase * (down ? 1.6 : 3.1));
    this.pose(board, f.kind, Math.PI * 0.72, f.phase, f.lunge > 0);
    board.position.set(f.home.x + (this.heroAt.x + 18 - f.home.x) * reach + (f.shake > 0 ? Math.sin(f.shake * 90) * 2.6 : 0), flying ? FLIGHT + Math.sin(f.phase * 4) * 2 : reach * 6, f.home.z + (this.heroAt.z + 2 - f.home.z) * reach);
    board.rotation.z = down ? 0.3 + breath * 0.03 : reach * 0.25 + breath * 0.012;
    board.scale.set(1 - breath * 0.012, (1 + breath * 0.022) * (down ? 0.9 : 1), 1);
    if (fallen) { board.scale.multiplyScalar(Math.max(0.01, f.fade)); f.fade -= dt * 2.4; }
    board.visible = f.fade > 0.02;
    board.material.emissive.set(f.flash > 0 ? '#ffffff' : this.charging === i ? '#7a2400' : '#000000');
    if ((f.kind === 'mangiadora' || f.kind === 'caratza' || f.kind === 'riflesso') && !down && !fallen) this.stolen(board.position);
    if (f.kind === 'erchitu' && !down && !fallen) this.candles(board, this.charging === i ? 2.2 : 1);
    if (f.flash <= 0 && this.charging === i) for (let n = 0; n < 40; n++) {
      const t = (n * 0.137 + this.time * 1.1) % 1, a = n * 2.4 - this.time * 3;
      this.cube(f.home.x + Math.cos(a) * 17 * (1 - t), t * 58, f.home.z + Math.sin(a) * 8 * (1 - t) + 2, 1.9 * (1 - t), n % 3 ? '#ff7a2a' : '#ffd05a', 2.4);
    }
    if (down && !fallen) for (let n = 0; n < 5; n++) { const a = f.phase * 3.4 + n * 1.26; this.cube(f.home.x + Math.cos(a) * 9, CAST[f.kind].top + 3, f.home.z + Math.sin(a) * 5, 1.7, '#ffe98a', 1.8); }
  }

  /** Il nemico battuto svanisce. */
  foeFall(i: number, freed = false): void { this.fighters[i].fade = 0.99; this.show(freed ? 'libero' : 'svanisce', i); this.burst(i, 'gold', 26); }

  render(world: World, delta: number): void {
    const dt = Math.min(delta, 100) / 1000;
    this.time += dt;
    this.turnLight(dt);
    this.adapt(delta);
    this.count = 0;

    this.drawHero(world, dt);
    for (const [b, board] of this.bands) if (!world.bands.includes(b)) { this.drop(board); this.bands.delete(b); }
    for (const b of world.bands) {
      const kind = b.foes[0];
      let board = this.bands.get(b);
      if (!board) { this.bands.set(b, board = this.board(kind)); board.visible = !this.fight; }
      if (this.fight) continue;
      board.visible = this.crowd && this.place === world.place && world.seen.includes(b) && !this.actors.has(kind as Extra) && !(this.reel && (b.last || this.reel.to.distance < 225)); // nei primi piani i nemici si fanno da parte
      if (!board.visible) continue;
      this.pose(board, kind, b.aim, b.phase, Math.hypot(b.vx, b.vy) > 4);
      board.position.set(worldX(b.x), FLIES.has(kind) ? FLIGHT + Math.sin(b.phase * 5) * 1.6 : 0, worldZ(b.y));
      if (kind === 'erchitu') this.candles(board, 1);
      if (kind === 'mangiadora' || kind === 'caratza') this.stolen(board.position);
      if (b.chasing || b.aware > 0) for (const y of [0, 2.4, 3.4, 4.4]) this.cube(board.position.x, board.position.y + CAST[kind].top + 3 + y, board.position.z, 1.2, b.chasing ? '#ff3a26' : '#ffc94a', 2.2);
    }
    this.drawFriend(world, dt);
    this.drawActors(dt);
    this.fires.update(dt, this.scenery.fires);
    this.gallery.update(dt);
    this.fighters.forEach((f, i) => this.drawFighter(f, i, dt));
    this.effects = this.effects.filter((e) => (e.time += dt) < e.span);
    for (const e of this.effects) this.drawEffect(e);

    const exit = world.place.exit;
    const here = this.place === world.place && !this.fight;
    if (world.open && (!world.place.rubble || world.broken) && here) for (let i = 0; i < 34; i++) { // lucciole d'oro che indicano il varco
      const k = (i / 34 + this.time * 0.35) % 1, a = i * 2.4 + this.time * 0.8;
      this.cube(worldX(exit.x) + Math.cos(a) * 11, 1 + k * 26, worldZ(exit.y) + Math.sin(a) * 5, 1.5 * (1 - k), '#ffc94a', 2.4);
    }
    const { velo } = this.scenery.props;
    if (velo && this.place === world.place) {
      velo.visible = !world.broken;
      const awake = world.hero.songs.includes(world.place.rubble!.needs), { canto, spenta } = this.scenery.props;
      if (!this.reel) { canto.visible = awake; spenta.visible = !awake; }
    }
    if (here && !this.reel) this.drawSecrets(world);
    const { frana, catena, rotta } = this.scenery.props, { echo, rubble } = this.place;
    if (frana && this.place === world.place) frana.visible = !world.broken;
    const gorru = this.actors.get('gorru');
    if (gorru && this.place === world.place && !this.reel) { // chi ha creduto a Su Mere trova la catena spezzata, e alla fine il gigante spento
      const sold = !world.hero.memories.includes('fuoco');
      if (catena) { catena.visible = !sold; rotta.visible = sold; gorru.as = { dark: sold && world.open }; }
    }
    if (echo && here && world.echoing) for (let i = 0; i < 30; i++) { // un'eco del passato aspetta qui
      const k = (i / 30 + this.time * 0.16) % 1, a = i * 2.4 + this.time * 0.9, wide = 4 + Math.sin(k * Math.PI) * 9;
      this.cube(worldX(echo.x) + Math.cos(a) * wide, 2 + k * 40, worldZ(echo.y) + Math.sin(a) * wide * 0.5, 1.7 * Math.sin(k * Math.PI), i % 3 ? '#7af0d0' : '#ffffff', 2);
    }
    if (rubble && here && world.breakable) for (let i = 0; i < 20; i++) { // crepe d'oro sulla frana
      const a = i * 2.4, y = 4 + (i * 7.3) % 26;
      this.cube(worldX(rubble.x) + Math.cos(a) * 15, y, worldZ(rubble.y) + 12 + Math.sin(a) * 4, 1.6 + Math.sin(this.time * 4 + i) * 0.7, '#ffb45a', 2.4);
    }
    const { lid } = this.scenery, { chest } = this.place;
    if (lid) lid.rotation.x += ((world.opened && here ? -1.75 : 0) - lid.rotation.x) * (1 - Math.exp(-dt * 7));
    if (!world.opened && world.started && here) for (let i = 0; i < 9; i++) { // luccichio del forziere chiuso
      const k = (i / 9 + this.time * 0.4) % 1, a = i * 2.4;
      this.cube(worldX(chest.x) + Math.cos(a) * 8, 10 + k * 12, worldZ(chest.y) + Math.sin(a) * 4, 1.1 * Math.sin(k * Math.PI), '#ffd86a', 2.4);
    }
    this.sparks = this.sparks.filter((s) => (s.life -= dt) > 0);
    for (const s of this.sparks) {
      s.speed.y -= s.fall * dt;
      s.at.addScaledVector(s.speed, dt);
      if (s.at.y < 0.6) { s.at.y = 0.6; s.speed.multiplyScalar(0.4); s.speed.y *= -0.5; }
      this.cube(s.at.x, s.at.y, s.at.z, s.size * Math.min(1, s.life * 5), s.color);
    }
    this.cubes.count = this.count;
    this.cubes.instanceMatrix.needsUpdate = true;
    if (this.cubes.instanceColor) this.cubes.instanceColor.needsUpdate = true;
    const dust = this.scenery.motes.geometry.attributes.position;
    for (let i = 0; i < dust.count; i++) dust.setXY(i, dust.getX(i) + Math.sin(this.time * 0.5 + i) * 0.04, 4 + (dust.getY(i) - 4 + dt * 2.2) % 58);
    dust.needsUpdate = true;

    if (this.toBake.length && (this.rest -= dt * 1000) <= 0) { // le pose si preparano una per volta, e poi si riposa: il gioco resta fluido
      const from = performance.now();
      this.frame(...this.toBake.shift()!);
      this.rest = (performance.now() - from) * 4;
    }
    this.open = world.open || this.place !== world.place ? Math.min(1, this.open + dt * 1.6) : 0;
    this.scenery.animate(this.time, this.open);
    this.moveCamera(world.player, dt);
    this.draw();
  }

  /** Le storie ancora da trovare e le pietre che suonano. */
  private drawSecrets(world: World): void {
    (this.place.finds ?? []).forEach((f, n) => {
      if (world.found.includes(n)) return;
      const high = f.who ? 56 : 16;
      for (let i = 0; i < 7; i++) { const k = (i / 7 + this.time * 0.3) % 1, a = i * 2.4 + this.time; this.cube(worldX(f.x) + Math.cos(a) * 6, high + k * 10, worldZ(f.y) + Math.sin(a) * 3, 1.3 * Math.sin(k * Math.PI), i % 2 ? '#8fd8ff' : '#ffffff', 2.2); }
    });
    if (world.trial) this.drawTrial(world, world.trial);
    this.place.puzzle?.stones.forEach((s, i) => {
      const lit = !world.open && !world.risen && world.tune.lit === i, tone = STONE_TONES[i];
      this.prop(`nota${i}`, lit);
      if (lit) for (let n = 0; n < 26; n++) { const k = (n / 26 + this.time * 0.8) % 1, a = n * 2.4 + this.time * 2; this.cube(worldX(s.x) + Math.cos(a) * (9 + k * 4), k * 46, worldZ(s.y) + Math.sin(a) * 5, 2 * (1 - k), tone, 2.6); }
    });
  }

  /** L'enigma del luogo: fiamme, voci, fili. */
  private drawTrial(world: World, trial: Trial): void {
    const { plan, lit, thread } = trial, t = this.time, over = trial.done || world.open;
    const halo = (p: Point, y: number, color: string, wide: number, high: number, n = 14) => { for (let i = 0; i < n; i++) { const k = (i / n + t * 0.35) % 1, a = i * 2.4 + t; this.cube(worldX(p.x) + Math.cos(a) * wide, y + k * high, worldZ(p.y) + Math.sin(a) * wide * 0.6, 1.5 * Math.sin(k * Math.PI), color, 2.4); } };
    const wisp = (p: Point, y: number, tone: string) => { for (let i = 0; i < 22; i++) { const k = i / 22, a = i * 2.4 + t * 1.4; this.cube(worldX(p.x) + Math.cos(a) * 3.4 * (1 - k), y + k * 13 + Math.sin(t * 2.4 + p.x) * 1.4, worldZ(p.y) + Math.sin(a) * 2.6 * (1 - k), 2.6 * (1 - k * 0.7), i % 4 ? tone : '#ffffff', 1.9); } };
    if (plan.kind === 'massi') {
      plan.spots.forEach((_, i) => { const m = this.scenery.props[`masso${i}`], b = trial.solids[i]; m.position.set(worldX(b.x), 0, worldZ(b.y)); });
      plan.marks.forEach((m, i) => { const on = plan.spots.some((_, n) => Math.hypot(trial.solids[n].x - m.x, trial.solids[n].y - m.y) < 1); this.prop(`lastra${i}`, on); if (on) halo(m, 2, '#ffb45a', 11, 18); else halo(m, 2, '#ffcf8a', 7, 9, 6); });
      return;
    }
    if (plan.kind === 'guida') {
      this.flame(worldX(plan.to.x), 2, worldZ(plan.to.y), 1.7, 16);
      if (!over) for (const s of trial.souls) wisp(s, s.mode === 'safe' ? 3 : 7, s.mode === 'lost' ? '#8fb4ff' : '#ffd98a');
      return;
    }
    const help = trial.helped;
    if (!over && help >= 0) halo(plan.spots[help], 4, '#8fd8ff', 9, 34, 18);
    if (plan.kind === 'lumi') {
      plan.spots.forEach((p, i) => { if (lit[i] || over) this.flame(worldX(p.x) + 4, 12.4, worldZ(p.y), 1.05, 10); else this.cube(worldX(p.x) + 4, 14.4, worldZ(p.y), 2.2 + Math.sin(t * 2 + i) * 0.5, '#5fb8a4', 1.5); });
      if (trial.ghost) { // un'eco d'argento, della statura di un ragazzo
        const { x, y } = trial.ghost;
        for (let i = 0; i < 64; i++) { const k = i / 64, a = i * 2.4 + t * 1.1, wide = k > 0.76 ? 3.6 : 5.4 - k * 3; this.cube(worldX(x) + Math.cos(a) * wide, 2 + k * 32, worldZ(y) + Math.sin(a) * wide * 0.6, 1.7 + Math.sin(t * 3 + i) * 0.4, i % 5 ? '#7af0d0' : '#ffffff', 1.7); }
        halo({ x, y }, 34, '#ffd86a', 2, 5, 5);
      }
      plan.spots.forEach((p) => { if (trial.ghost && Math.hypot(trial.ghost.x - p.x, trial.ghost.y - p.y) < 3) this.flame(worldX(p.x) + 4, 12.4, worldZ(p.y), 1.05, 10); });
    } else if (plan.kind === 'vero') {
      plan.spots.forEach((p, i) => { const weak = trial.blink && i !== trial.truth && !over; this.flame(worldX(p.x) + (weak ? Math.sin(t * 40) * 1.2 : 0), 13.4, worldZ(p.y), weak ? 0.55 : 1.35, weak ? 6 : 12); });
      for (let i = 0; i < trial.progress[0]; i++) wisp({ x: world.player.x + (i - (trial.progress[0] - 1) / 2) * 13, y: world.player.y }, 62, '#ffd86a');
    } else if (plan.kind === 'filo') {
      const tie = (a: Point, b: Point, tone: string, low = 25) => { const n = Math.max(2, Math.round(Math.hypot(a.x - b.x, a.y - b.y) / 2)); for (let i = 0; i <= n; i++) { const k = i / n; this.cube(worldX(a.x + (b.x - a.x) * k), 25 + (low - 25) * k - Math.sin(k * Math.PI) * 2, worldZ(a.y + (b.y - a.y) * k), 1.25, (i + Math.floor(t * 12)) % 6 ? tone : '#fff3c0', 2.2); } };
      const path = over && thread.length < 2 ? [] : thread;
      path.slice(1).forEach((n, i) => tie(plan.spots[path[i]], plan.spots[n], '#ffb52e'));
      if (!over && path.length) tie(plan.spots[path[path.length - 1]], world.player, trial.tangled(world.player) ? '#ff4a3a' : '#ffd86a', 30);
      if (!over && !path.length) halo(plan.spots[0], 26, '#ffc94a', 6, 14, 12);
    } else plan.spots.forEach((p, i) => { // la luce del cristallo cala con il tempo che resta
      const left = over ? 1 : lit[i];
      if (left > 0) for (let n = 0; n < 24; n++) { const k = n / 24; if (k < left) this.cube(worldX(p.x) + Math.cos(n * 2.4 + t * 1.5) * 8, 2 + k * 30, worldZ(p.y) + Math.sin(n * 2.4 + t * 1.5) * 5, 2, left < 0.3 ? '#ff5a4a' : '#ffa0b8', 2.4); }
    });
  }

  private moveCamera(player: Point, dt: number): void {
    const shot = this.reel;
    if (shot) { // nelle scene la telecamera ha un inizio e una fine precisi
      shot.at += dt * 1000;
      const k = THREE.MathUtils.smoothstep(shot.ms ? shot.at / shot.ms : 1, 0, 1), { from, to } = shot;
      this.look.lerpVectors(from.look, to.look, k);
      this.view.pitch = from.pitch + (to.pitch - from.pitch) * k;
      this.view.distance = from.distance + (to.distance - from.distance) * k;
    } else {
      const goal = this.goal(player), ease = 1 - Math.exp(-dt * 4); // la telecamera segue con dolcezza
      this.look.lerp(goal.look, ease);
      this.view.pitch += (goal.pitch - this.view.pitch) * ease;
      this.view.distance += (goal.distance - this.view.distance) * ease;
    }
    const { pitch, distance } = this.view;
    this.shakeTime = Math.max(0, this.shakeTime - dt * 1000);
    const wobble = () => (this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeSize * 2 : 0);
    this.camera.position.set(this.look.x + wobble(), this.look.y + Math.sin(pitch) * distance + wobble(), this.look.z + Math.cos(pitch) * distance);
    this.camera.lookAt(this.look);
    this.camera.updateMatrixWorld();
    const ahead = new THREE.Vector3().subVectors(this.look, this.camera.position).normalize();
    this.blur.uniforms.focus.value = (shot ? this.look : this.heroAt).clone().setY(10).sub(this.camera.position).dot(ahead);
    this.blur.uniforms.sharp.value = this.fight || (shot && distance < 260) ? 34 : 84;
    this.blur.uniforms.falloff.value = this.fight ? 130 : 170;
    const { haze } = this.blur.uniforms;
    haze.value += ((this.hazy ? 1 : 0) - haze.value) * (1 - Math.exp(-dt * 3));
    this.grade.uniforms.haze.value = haze.value;
    if (!this.calm.matches) this.grade.uniforms.sway.value = this.time * 1.6;
  }

  private draw(): void {
    const { renderer, blur, quad } = this;
    renderer.setRenderTarget(this.target);
    renderer.render(this.scene, this.camera);
    const { tColor, dir, radius } = blur.uniforms;
    tColor.value = this.target.texture; dir.value.set(1 / this.camera.aspect, 0); radius.value = 0.013 + blur.uniforms.haze.value * 0.004;
    renderer.setRenderTarget(this.blurA);
    quad.render(renderer);
    tColor.value = this.blurA.texture; dir.value.set(0, 1);
    renderer.setRenderTarget(this.blurB);
    quad.render(renderer);
    renderer.setRenderTarget(null);
    this.composer.render();
  }
}
