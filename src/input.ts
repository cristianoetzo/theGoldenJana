import type { Point } from './tuning';

export type Action = 'confirm' | 'up' | 'down' | 'left' | 'right' | 'more' | 'less' | 'pause' | 'mute' | 'bag';

const KEYS: Record<string, Action> = {
  KeyJ: 'confirm', Enter: 'confirm', Space: 'confirm', KeyE: 'more', KeyQ: 'less', Escape: 'pause', KeyM: 'mute', KeyB: 'bag', KeyI: 'bag',
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
};
const PAD: [number, Action][] = [[0, 'confirm'], [12, 'up'], [13, 'down'], [14, 'left'], [15, 'right'], [5, 'more'], [4, 'less'], [9, 'pause'], [3, 'bag']];
const MOVES: Partial<Record<Action, [number, number]>> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
/** Un tasto premuto poco prima del momento giusto vale lo stesso. */
const BUFFER = 130;

export class Input {
  private held = new Set<string>();
  private pressedAt = new Map<Action, number>();
  private padHeld = new Set<string>();
  /** Punto dello schermo tenuto premuto, per camminare con mouse o dito. */
  pointer: Point | null = null;

  constructor(private readonly surface: HTMLElement) {
    addEventListener('keydown', (e) => {
      const action = KEYS[e.code];
      if (!action || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof HTMLButtonElement && action === 'confirm' && e.code !== 'KeyJ') return; // il pulsante fa già da sé
      e.preventDefault();
      if (MOVES[action]) this.held.add(e.code);
      if (!e.repeat || MOVES[action]) this.pressedAt.set(action, performance.now());
    });
    addEventListener('keyup', (e) => this.held.delete(e.code));
    addEventListener('blur', () => this.clear());
    const track = (e: PointerEvent) => { const r = surface.getBoundingClientRect(); this.pointer = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
    surface.addEventListener('pointerdown', (e) => { surface.setPointerCapture(e.pointerId); track(e); });
    surface.addEventListener('pointermove', (e) => { if (this.pointer) track(e); });
    for (const end of ['pointerup', 'pointercancel'] as const) surface.addEventListener(end, () => { this.pointer = null; });
  }

  clear(): void { this.held.clear(); this.pressedAt.clear(); this.pointer = null; }

  private pad(): Gamepad | null {
    try { return navigator.getGamepads().find((p) => p?.connected) ?? null; } catch { return null; }
  }

  poll(): void {
    const pad = this.pad();
    if (!pad) return;
    const press = (key: string, down: boolean, action: Action) => {
      if (down && !this.padHeld.has(key)) this.pressedAt.set(action, performance.now());
      if (down) this.padHeld.add(key); else this.padHeld.delete(key);
    };
    for (const [i, action] of PAD) press(`b${i}`, pad.buttons[i]?.pressed ?? false, action);
    const [x = 0, y = 0] = pad.axes;
    press('x-', x < -0.6, 'left'); press('x+', x > 0.6, 'right'); press('y-', y < -0.6, 'up'); press('y+', y > 0.6, 'down');
  }

  /** Direzione di cammino, normalizzata; from è dove si trova Atzara sullo schermo. */
  move(from: Point): Point {
    let x = 0, y = 0;
    for (const code of this.held) { const m = MOVES[KEYS[code]]!; x += m[0]; y += m[1]; }
    x = Math.sign(x); y = Math.sign(y);
    if (!x && !y && this.pointer) {
      x = (this.pointer.x - from.x) * this.surface.clientWidth / this.surface.clientHeight; y = (this.pointer.y - from.y) * 1.8; // la terra è vista di scorcio
      if (Math.hypot(x, y) < 0.05) return { x: 0, y: 0 };
    }
    const pad = this.pad();
    if (pad && !x && !y) {
      const on = (i: number) => (pad.buttons[i]?.pressed ? 1 : 0);
      x = (pad.axes[0] ?? 0) + on(15) - on(14);
      y = (pad.axes[1] ?? 0) + on(13) - on(12);
      if (Math.hypot(x, y) < 0.3) return { x: 0, y: 0 };
    }
    const len = Math.hypot(x, y);
    return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
  }

  /** Consuma la pressione, se è abbastanza recente. */
  take(action: Action): boolean {
    const at = this.pressedAt.get(action);
    if (at === undefined || performance.now() - at > BUFFER) return false;
    this.pressedAt.delete(action);
    return true;
  }
}
