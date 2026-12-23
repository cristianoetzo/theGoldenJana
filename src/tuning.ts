/** Tutti i numeri che cambiano la sensazione del combattimento. Tempi in ms, distanze in unità di terreno. */

/** La stanza è un piano: x va verso destra, y verso chi guarda. */
export const ROOM = { width: 288, depth: 176 };
export const START = { x: 144, y: 96 };

/** Pietre con l'anello d'oro: il lancio le aggancia. */
export const HOOKS = [{ x: 66, y: 42 }, { x: 222, y: 42 }, { x: 66, y: 142 }, { x: 222, y: 142 }];
export const HOOK_SIZE = 12;
/** Rosmarino fitto: ferma chi cammina, non chi vola né chi è tirato dal filo. Due siepi con un varco sul lastricato. */
export const BUSHES = [8, 23, 38, 53, 128, 143, 158, 171].map((y) => ({ x: 144, y }));
export const BUSH_SIZE = 15;

export const PLAYER = { speed: 84, hearts: 3, hurtInvulnerable: 1000, hurtKnock: 170, hurtStun: 160 };

export const WHIP = { radius: 36, halfAngle: 1.15, duration: 170, cooldown: 270, damage: 1, knock: 150, refill: 20, parryRefill: 8 };

export const THROW = { cost: 35, range: 112, speed: 480, aimCone: 0.5, tipRadius: 9, bindTime: 2000, pullSpeed: 340, pullStop: 13 };

export const REEL = { max: 100 };

export const DASH = { speed: 270, duration: 170, invulnerable: 230, cooldown: 480 };

export const FLY = { hp: 1, speed: 44, windupRange: 52, windup: 380, dartSpeed: 190, dart: 300, rest: 700 };

export const DEVIL = { hp: 3, speed: 38, aimRange: 130, aim: 620, chargeSpeed: 235, charge: 750, stun: 850 };

export type EnemyKind = 'fly' | 'devil';
export const WAVES: EnemyKind[][] = [
  ['fly', 'fly', 'fly'],
  ['devil'],
  ['fly', 'fly', 'fly', 'fly', 'fly'],
  ['devil', 'fly', 'fly', 'fly'],
  ['devil', 'devil', 'fly', 'fly', 'fly'],
];
