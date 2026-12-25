/** Un effetto della galleria; size e origin sono in pixel, duration in secondi. */
export interface Module { meta: { name: string; size: [number, number]; origin: [number, number]; duration: number; loop: boolean } }
export interface Frame { w: number; h: number; color: Uint32Array; light: Uint32Array }
export interface Actor { mask: { w: number; h: number; data: Uint8Array }; pixels: Uint32Array }
export interface Options { x?: number; y?: number; flip?: boolean; seed?: number; palette?: string[]; actor?: Actor; [more: string]: unknown }
export interface Fx { update(dt: number): void; draw(frame: Frame, layer?: 'back' | 'front'): void; stop(): void; done(): boolean }
export function createFrame(w: number, h: number): Frame;
export function clearFrame(frame: Frame): Frame;
export function createFx(module: Module, options?: Options): Fx;
export function stockActor(k?: 1 | 2): Actor;
export const flame: Module, timeStop: Module, flamePillar: Module, featherBurst: Module, healAoe: Module, heal: Module, resurrection: Module, smite: Module, sunburst: Module, iceSpikes: Module, bluntHit: Module, critHit: Module, hitSpark: Module, parry: Module, shieldBlock: Module, clawSwipe: Module, healingBloom: Module, rootSnare: Module, tornado: Module, collectBurst: Module, curse: Module, darkExplosion: Module, poof: Module, waveCrash: Module;
