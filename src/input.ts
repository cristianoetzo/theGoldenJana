export type Action = 'whip' | 'throw' | 'dash' | 'pause' | 'mute' | 'view';

const KEYS: Record<string, Action> = { KeyJ: 'whip', KeyK: 'throw', KeyL: 'dash', Escape: 'pause', KeyM: 'mute', KeyV: 'view' };
const PAD: [number, Action][] = [[2, 'whip'], [0, 'throw'], [1, 'dash'], [9, 'pause'], [3, 'view']];
const MOVES: Record<string, [number, number]> = {
  KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};
/** Un tasto premuto poco prima del momento giusto vale lo stesso. */
const BUFFER = 130;

export class Input {
  private held = new Set<string>();
  private pressedAt = new Map<Action, number>();
  private padHeld = new Set<number>();

  constructor() {
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (MOVES[e.code]) { this.held.add(e.code); e.preventDefault(); }
      const action = KEYS[e.code];
      if (action && !e.repeat) this.pressedAt.set(action, performance.now());
    });
    addEventListener('keyup', (e) => this.held.delete(e.code));
    addEventListener('blur', () => this.clear());
  }

  clear(): void { this.held.clear(); this.pressedAt.clear(); }

  private pad(): Gamepad | null {
    try { return navigator.getGamepads().find((p) => p?.connected) ?? null; } catch { return null; }
  }

  poll(): void {
    const pad = this.pad();
    if (!pad) return;
    for (const [i, action] of PAD) {
      const down = pad.buttons[i]?.pressed ?? false;
      if (down && !this.padHeld.has(i)) this.pressedAt.set(action, performance.now());
      if (down) this.padHeld.add(i); else this.padHeld.delete(i);
    }
  }

  /** Direzione sullo schermo, normalizzata; zero se fermo. */
  move(): { x: number; y: number } {
    let x = 0, y = 0;
    for (const code of this.held) { x += MOVES[code][0]; y += MOVES[code][1]; }
    x = Math.sign(x); y = Math.sign(y);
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
