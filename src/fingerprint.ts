const sources = import.meta.glob<string>(['./bake.ts', './cast.ts', './figures.ts', './folk.ts', './model.ts', './people.ts'], { query: '?raw', import: 'default', eager: true });

/** L'impronta dei file da cui nascono le figure: se cambia, i fogli in src/assets/figures sono vecchi. */
export function fingerprint(): string {
  let n = 0x811c9dc5;
  for (const [, text] of Object.entries(sources).sort(([a], [b]) => (a < b ? -1 : 1))) for (const c of text.replace(/\r/g, '')) n = Math.imul(n ^ c.codePointAt(0)!, 0x01000193) >>> 0;
  return n.toString(16);
}
