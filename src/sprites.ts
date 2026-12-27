import data from './assets/figures/figures.json';
import type { Kind } from './cast';
import { PORTRAIT } from './cast';

/** Un foglio: pose tutte della stessa misura, in righe da cols; at dice dove sta "passo-direzione", perché le pose uguali ci sono una volta sola. */
export interface Sheet { w: number; h: number; cols: number; at: Record<string, number> }
const urls = import.meta.glob<string>('./assets/figures/*.webp', { query: '?inline', import: 'default', eager: true });
const sheets = data.sheets as Partial<Record<Kind, Sheet>>, faces = data.faces as Kind[];
const images = new Map<string, HTMLImageElement>();

/** Carica i fogli; il gioco comincia quando ci sono. Un foglio che non si apre non ferma niente: quelle pose si disegnano sul momento. */
export async function loadSheets(): Promise<void> {
  await Promise.all(Object.entries(urls).map(([path, url]) => new Promise<void>((done) => {
    const image = new Image();
    image.onload = () => { images.set(path.slice(path.lastIndexOf('/') + 1, -5), image); done(); };
    image.onerror = () => done();
    image.src = url;
  })));
}

/**
 * Le figure già fotografate da tools/figures/bake.mjs. Prima si fotografavano durante il gioco,
 * e a ogni luogo nuovo i telefoni andavano a scatti per minuti.
 */
export class Sprites {
  /** I fogli di chi è qui, già aperti: aprirli costa, e si fa mentre il sipario è chiuso. */
  private ready = new Map<Kind, ImageBitmap | null>();

  open(kinds: ReadonlySet<Kind>): void {
    for (const [kind, bitmap] of this.ready) if (!kinds.has(kind)) { bitmap?.close(); this.ready.delete(kind); }
    for (const kind of kinds) {
      const image = images.get(kind);
      if (!image || this.ready.has(kind)) continue;
      this.ready.set(kind, null);
      createImageBitmap(image).then((bitmap) => { if (this.ready.get(kind) === null) this.ready.set(kind, bitmap); else bitmap.close(); }, () => {});
    }
  }
  has(kind: Kind, step: string, direction: number): boolean { return images.has(kind) && sheets[kind]?.at[`${step}-${direction}`] !== undefined; }

  frame(kind: Kind, step: string, direction: number): HTMLCanvasElement | null {
    if (!this.has(kind, step, direction)) return null;
    const { w, h, cols, at } = sheets[kind]!, i = at[`${step}-${direction}`];
    return cut(this.ready.get(kind) ?? images.get(kind)!, i % cols * w, Math.floor(i / cols) * h, w, h);
  }
  face(kind: Kind): HTMLCanvasElement | null {
    const image = images.get('volti'), i = faces.indexOf(kind);
    return image && i >= 0 ? cut(image, i % 8 * PORTRAIT, Math.floor(i / 8) * PORTRAIT, PORTRAIT, PORTRAIT) : null;
  }
}

function cut(from: CanvasImageSource, x: number, y: number, w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d')!.drawImage(from, x, y, w, h, 0, 0, w, h);
  return c;
}
