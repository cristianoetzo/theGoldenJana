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
/** Il pad sullo schermo: sotto questa parte del raggio non cammina, e vicino a una croce va dritto. */
const REST = 0.22, STRAIGHT = Math.PI / 14;

/** Direzione del pad, dallo scostamento del pollice in parti di raggio. */
export function lean(x: number, y: number): Point {
  if (Math.hypot(x, y) < REST) return { x: 0, y: 0 };
  const angle = Math.atan2(y, x), quarter = Math.round(angle / (Math.PI / 2)) * (Math.PI / 2), way = Math.abs(angle - quarter) < STRAIGHT ? quarter : angle;
  return { x: Math.round(Math.cos(way) * 1e6) / 1e6, y: Math.round(Math.sin(way) * 1e6) / 1e6 };
}

export class Input {
  private held = new Set<string>();
  private pressedAt = new Map<Action, number>();
  private padHeld = new Set<string>();
  /** Punto dello schermo tenuto premuto, per camminare con mouse o dito. */
  pointer: Point | null = null;

  /** Direzione data dal pad sullo schermo, e il dito che lo tiene. */
  private lean: Point = { x: 0, y: 0 };
  private thumb: number | null = null;

  constructor(private readonly surface: HTMLElement, private readonly stick: HTMLElement) {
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
    this.watchStick();
  }

  /** Il pad compare sui telefoni e tablet, e altrove al primo tocco con un dito. */
  private watchStick(): void {
    const { stick } = this, show = () => document.documentElement.classList.add('touch');
    if (matchMedia('(pointer: coarse)').matches) show();
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') show(); }, true);
    const follow = (e: PointerEvent) => {
      const r = stick.querySelector('svg')!.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, far = Math.max(1, Math.hypot(x, y) / 0.62);
      this.lean = lean(x, y);
      stick.style.setProperty('--x', `${x / far * r.width / 2}px`); stick.style.setProperty('--y', `${y / far * r.height / 2}px`);
    };
    stick.addEventListener('pointerdown', (e) => {
      if (this.thumb !== null) return;
      e.preventDefault();
      this.thumb = e.pointerId;
      stick.setPointerCapture(e.pointerId);
      stick.classList.add('on');
      follow(e);
    });
    stick.addEventListener('pointermove', (e) => { if (e.pointerId === this.thumb) follow(e); });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) stick.addEventListener(end, (e) => { if (e.pointerId === this.thumb) this.release(); });
    stick.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private release(): void {
    this.thumb = null;
    this.lean = { x: 0, y: 0 };
    this.stick.classList.remove('on');
    this.stick.style.setProperty('--x', '0px'); this.stick.style.setProperty('--y', '0px');
  }

  clear(): void { this.held.clear(); this.pressedAt.clear(); this.pointer = null; this.release(); }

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
    if (!x && !y && this.thumb !== null) return this.lean; // un altro dito sulla scena non conta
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
