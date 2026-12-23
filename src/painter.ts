export type Pt = [x: number, y: number];

/** Una piccola tela a pixel netti: forme semplici, nessuna sfumatura automatica. */
export class Painter {
  private cells: (string | null)[];
  constructor(readonly width: number, readonly height: number) { this.cells = new Array(width * height).fill(null); }

  px(color: string, ...points: Pt[]): this {
    for (const [px, py] of points) {
      const x = Math.round(px), y = Math.round(py);
      if (x >= 0 && y >= 0 && x < this.width && y < this.height) this.cells[y * this.width + x] = color;
    }
    return this;
  }

  rect(color: string, x: number, y: number, w: number, h: number): this {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(color, [x + i, y + j]);
    return this;
  }

  poly(color: string, points: Pt[]): this {
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
    const x0 = Math.max(0, Math.floor(Math.min(...xs))), x1 = Math.min(this.width - 1, Math.ceil(Math.max(...xs)));
    const y0 = Math.max(0, Math.floor(Math.min(...ys))), y1 = Math.min(this.height - 1, Math.ceil(Math.max(...ys)));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [ax, ay] = points[i], [bx, by] = points[j], cy = y + 0.5;
        if (ay > cy !== by > cy && x + 0.5 < (bx - ax) * (cy - ay) / (by - ay) + ax) inside = !inside;
      }
      if (inside) this.px(color, [x, y]);
    }
    return this;
  }

  ellipse(color: string, cx: number, cy: number, rx: number, ry: number): this {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) this.px(color, [x, y]);
    }
    return this;
  }

  line(color: string, [ax, ay]: Pt, [bx, by]: Pt): this {
    const n = Math.max(1, Math.round(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
    for (let i = 0; i <= n; i++) this.px(color, [ax + (bx - ax) * i / n, ay + (by - ay) * i / n]);
    return this;
  }

  /** Contorno scuro attorno a tutto ciò che è stato dipinto finora. */
  outline(color: string): this {
    const before = [...this.cells], filled = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < this.width && y < this.height && before[y * this.width + x] !== null;
    for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) {
      if (!filled(x, y) && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1))) this.px(color, [x, y]);
    }
    return this;
  }

  toCanvas(): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = this.width;
    canvas.height = this.height;
    const g = canvas.getContext('2d')!;
    const image = g.createImageData(this.width, this.height);
    this.cells.forEach((color, i) => {
      if (!color) return;
      const n = parseInt(color.slice(1), 16);
      image.data.set([n >> 16, (n >> 8) & 255, n & 255, 255], i * 4);
    });
    g.putImageData(image, 0, 0);
    return canvas;
  }
}

/** Numeri casuali ripetibili: lo stesso seme disegna sempre la stessa cosa. */
export function random(seed: number) {
  const next = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  return {
    next,
    between: (a: number, b: number) => a + next() * (b - a),
    pick: <T>(list: readonly T[]): T => list[Math.floor(next() * list.length)],
  };
}
