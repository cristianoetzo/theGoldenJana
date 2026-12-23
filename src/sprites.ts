import type * as Phaser from 'phaser';

/** Ogni lettera è un pixel. */
const COLORS: Record<string, string> = {
  k: '#140f16', r: '#dc2c1e', s: '#d79f70', h: '#241614', m: '#a04a3e', g: '#ffc94a', w: '#f6f4ee', W: '#c3c6d4', f: '#e0506c',
  b: '#25222c', B: '#45414f', p: '#6f5fc0', G: '#4aa83e',
  v: '#6a5a94', e: '#ff5a4a', d: '#d8562f', D: '#9a3322', c: '#e8dcc0', y: '#fff0a0',
  n: '#77705f', N: '#4b463c', l: '#a49b85',
};

/** Metà sinistra di Atzara: la destra è speculare. L'abito viene dall'immagine di riferimento. */
const mirror = (rows: string[]) => rows.map((r) => r + [...r].reverse().join(''));
/** Scrive un dettaglio sopra lo sprite: serve per ciò che non è simmetrico. */
const stamp = (rows: string[], x: number, y: number, detail: string[]) =>
  rows.map((r, i) => { const d = detail[i - y]; return d ? r.slice(0, x) + d + r.slice(x + d.length) : r; });

const POUCH = ['kgk', 'gfg', 'gfg', 'kgk'];
const JANA_DOWN = stamp(mirror([
  'kkk.kkkkkk', 'kwwkwwwwww', '.kwwwwwwww', '.kwwwwWhhh', '..kwwWhsss', '..kwwWshss', '..kwwWssss', '..kwWwsssm', '...kWwwwww',
  '....kbwwgg', '...krrbpww', '..krrrbpww', '..krgrbpww', '..kbrkbpww', '..kwwkGGGG', '...kskGGGG', '....kfgfbb', '....kGbbBb',
  '...kGGbBbB', '...kGgbBbB', '...kGgbBbB', '..kGGgfbBf', '..kGGgggfg', '..kGGGGGGG', '..kbbbbbbb', '..krrrrrrr',
]), 14, 17, POUCH);
const JANA_UP = stamp(mirror([
  'kkk.kkkkkk', 'kwwkwwwwww', '.kwwwwwwww', '.kwwwwwwww', '..kwwWwwww', '..kwwWwwwW', '..kwWwwwwW', '..kwWwwwWw', '...kWwwwWw',
  '....kkWWww', '...krrrrrr', '..krrrrrrb', '..krgrrrrb', '..kbrkrrrb', '..kwwkGGGG', '...kskGGGG', '....kbbBbB', '....kbBbBb',
  '...kbbBbBb', '...kbbBbBb', '...kbbBbBb', '..kbbBbBbB', '..kbbBbBbB', '..kggggggg', '..kbbbbbbb', '..krrrrrrr',
]), 3, 17, POUCH);
const JANA_SIDE = [
  '.....kkkkkkkkk......', '...kkwwwwwwwwwkk....', '..kwwwwwwwwwwwwwk...', '..kwwwwwwwwwwkkk....', '..kwwwwwwwwhhk......',
  '..kwwWwwwwsssk......', '..kwwWwwwsshsk......', '..kwWwwwwssssk......', '..kwWwwwwssmk.......', '..kWwkwwwwwk........',
  '...kk.kbrrbwk.......', '......krrrbwwk......', '......krrrrbwk......', '......kgrgrbwk......', '......kbrbkGGk......',
  '......kwwskGGk......', '......kkgkfgfk......', '.....kbgfgbbGk......', '.....kbbgbBbGGk.....', '.....kbBbBbBgGk.....',
  '....kbBbBbBbgGk.....', '....kbBbBbBfgGGk....', '....kbBbBbgggGGk....', '....kgggggGGGGGk....', '....kbbbbbbbbbbk....',
  '....krrrrrrrrrrk....',
];
const FEET = ['.....kkkk..kkkk.....', '.....kkkk...........', '...........kkkk.....'];

const FLY_BODY = ['....kvvvvk....', '...kevvvvek...', '...kevvvvek...', '....kvvvvk....', '...k.kkkk.k...'];
const DEVIL = [
  '..kk........kk..', '.kck........kck.', '.kcck.kkkk.kcck.', '..kcckddddkcck..', '...kkddddddkk...', '...kdyyddyydk...',
  '...kdykddkydk...', '...kddddddddk...', '...kdkwkwkwdk...', '....kddddddk....', '..kkkDddddDkkk..', '.kddkDDddDDkddk.',
  '.kdk.kDDDDk.kdk.', '..k..kDddDk..k..',
];
const HOOK = [
  '.....kkkk.....', '....klllnk....', '...kllnnnnk...', '...klnnnnNk...', '..klnnnnnNNk..', '..klnggggnNk..', '..klggnnggNk..',
  '..klgnkkngNk..', '..klgnkkngNk..', '..klggnnggNk..', '..klnggggnNk..', '..klnnnnnNNk..', '.klnnnnnnNNNk.', '.kNNNNNNNNNNk.', '..kkkkkkkkkk..',
];
const HEART = ['.kk.kk.', 'krrkrrk', 'krfrrrk', 'krrrrrk', '.krrrk.', '..krk..', '...k...'];

const SPRITES: Record<string, string[]> = {
  fly0: ['..ww......ww..', '.wwww....wwww.', '..wwwwkkwwww..', ...FLY_BODY],
  fly1: ['..............', '..............', '......kk......', ...FLY_BODY.slice(0, 1), '.wwkevvvvekww.', 'wwwkevvvvekwww', ...FLY_BODY.slice(3)],
  devil0: [...DEVIL, '.....kdkkdk.....', '....kkk..kkk....'],
  devil1: [...DEVIL, '.....kdkkdk.....', '....kkk..k......'],
  devil2: [...DEVIL, '.....kdkkdk.....', '......k..kkk....'],
  hook: HOOK,
  heart: HEART,
  heartEmpty: HEART.map((row) => row.replace(/[rf]/g, 'N')),
};
for (const [dir, body] of Object.entries({ down: JANA_DOWN, up: JANA_UP, side: JANA_SIDE })) {
  FEET.forEach((feet, i) => { SPRITES[`atzara-${dir}${i}`] = [...body, feet]; });
}

export function makeSprites(scene: Phaser.Scene): void {
  for (const [key, rows] of Object.entries(SPRITES)) {
    const width = rows[0].length;
    if (rows.some((r) => r.length !== width)) throw new Error(`Sprite ${key}: righe di larghezza diversa`);
    const texture = scene.textures.createCanvas(key, width, rows.length);
    if (!texture) continue;
    const g = texture.getContext();
    rows.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === '.') return;
      g.fillStyle = COLORS[c];
      g.fillRect(x, y, 1, 1);
    }));
    texture.refresh();
  }
}
