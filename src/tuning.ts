/** Tutti i numeri che cambiano la sensazione del combattimento. Tempi in ms, distanze in pixel. */
export const VIEW = { width: 320, height: 180 };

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
