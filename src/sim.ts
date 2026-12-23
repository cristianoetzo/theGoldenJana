import { Reel, inArc, pickTarget, type Point } from './combat';
import { move, type Mover, type Solid } from './physics';
import type { SoundName } from './sfx';
import { BUSHES, BUSH_SIZE, DASH, DEVIL, FLY, HOOKS, HOOK_SIZE, PLAYER, REEL, ROOM, START, THROW, WAVES, WHIP, type EnemyKind } from './tuning';

export type EnemyState = 'spawn' | 'roam' | 'windup' | 'attack' | 'rest';
export interface Enemy extends Mover {
  kind: EnemyKind; hp: number; radius: number; state: EnemyState;
  timer: number; bound: number; knock: number; flash: number; aim: number; phase: number;
}
export interface Thread { tip: Point; dir: number; travelled: number; state: 'out' | 'back' | 'pull'; hook: Point | null }
export interface Result { won: boolean; seconds: number; hurts: number; wave: number }
export type Spark = 'gold' | 'blood' | 'bone' | 'stone';

/** I comandi del giocatore; move è già nella direzione del terreno. */
export interface Controls { move(): Point; take(action: 'whip' | 'throw' | 'dash'): boolean }
/** Quello che il combattimento chiede di mostrare e far sentire. */
export interface Effects {
  sound(name: SoundName): void;
  burst(at: Point, spark: Spark, count: number): void;
  shake(strength: number): void;
  wave(n: number, total: number): void;
  end(result: Result): void;
}

const SOLIDS: Solid[] = [...BUSHES.map((b) => ({ ...b, half: BUSH_SIZE / 2 })), ...HOOKS.map((h) => ({ ...h, half: HOOK_SIZE / 2 }))];
const SPAWNS: Point[] = [[24, 24], [264, 24], [24, 152], [264, 152], [105, 20], [183, 20], [105, 156], [183, 156]].map(([x, y]) => ({ x, y }));

/** Le regole del combattimento, senza grafica: si possono provare anche fuori dal browser. */
export class Sim {
  player: Mover = { ...START, vx: 0, vy: 0, half: 5 };
  enemies: Enemy[] = [];
  reel = new Reel(REEL.max);
  hearts = PLAYER.hearts;
  running = false;
  started = false;
  facing = Math.PI / 2;
  walk = 0;
  safe = 0;
  whip = { time: 0, wait: 0, side: 1, dir: 0, hit: new Set<Enemy>() };
  dash = { time: 0, wait: 0, x: 0, y: 0 };
  thread: Thread | null = null;
  reelShake = 0;

  private wave = 0;
  private waveDelay = 0;
  private clock = 0;
  private hurts = 0;
  private freeze = 0;
  private stun = 0;

  constructor(private readonly controls: Controls, private readonly fx: Effects) {}

  begin(): void {
    Object.assign(this.player, START, { vx: 0, vy: 0 });
    this.enemies = [];
    this.reel = new Reel(REEL.max);
    this.hearts = PLAYER.hearts;
    this.thread = null;
    this.facing = Math.PI / 2;
    this.wave = this.clock = this.hurts = this.freeze = this.safe = this.stun = this.walk = this.reelShake = 0;
    this.whip.time = this.whip.wait = this.dash.time = this.dash.wait = 0;
    this.waveDelay = 700;
    this.running = this.started = true;
  }

  update(delta: number): void {
    if (!this.running) return;
    const dt = Math.min(delta, 50);
    if (this.freeze > 0) { this.freeze -= dt; return; } // un attimo di fermo immagine rende il colpo più pesante
    this.clock += dt;
    this.reelShake = Math.max(0, this.reelShake - dt);
    this.updateWaves(dt);
    this.updatePlayer(dt);
    this.updateThread(dt);
    for (const e of this.enemies) this.updateEnemy(e, dt);
    this.enemies = this.enemies.filter((e) => e.hp > 0);
  }

  private hitStop(ms: number, shake: number): void {
    this.freeze = ms;
    this.fx.shake(shake);
  }

  private toPlayer(p: Point): { angle: number; dist: number } {
    const dx = this.player.x - p.x, dy = this.player.y - p.y;
    return { angle: Math.atan2(dy, dx), dist: Math.hypot(dx, dy) };
  }

  // ---- ondate ----

  private updateWaves(dt: number): void {
    if (this.enemies.length) return;
    if (this.waveDelay > 0) {
      this.waveDelay -= dt;
      if (this.waveDelay <= 0) this.spawnWave();
    } else if (this.wave >= WAVES.length) {
      this.end(true);
    } else {
      this.waveDelay = 1100;
    }
  }

  private spawnWave(): void {
    const kinds = WAVES[this.wave++];
    this.fx.wave(this.wave, WAVES.length);
    this.fx.sound('wave');
    const spots = [...SPAWNS].sort((a, b) => this.toPlayer(b).dist - this.toPlayer(a).dist);
    kinds.forEach((kind, i) => {
      const fly = kind === 'fly';
      this.enemies.push({
        kind, ...spots[i % spots.length], vx: 0, vy: 0, half: fly ? 4 : 5.5, hp: fly ? FLY.hp : DEVIL.hp, radius: fly ? 6 : 8,
        state: 'spawn', timer: 500 + i * 120, bound: 0, knock: 0, flash: 0, aim: 0, phase: i * 1.7,
      });
    });
  }

  private end(won: boolean): void {
    this.running = false;
    this.fx.sound(won ? 'win' : 'hurt');
    this.fx.end({ won, seconds: this.clock / 1000, hurts: this.hurts, wave: this.wave });
  }

  // ---- Atzara ----

  private updatePlayer(dt: number): void {
    const p = this.player, input = this.controls.move();
    this.whip.wait -= dt; this.dash.wait -= dt; this.safe -= dt; this.stun -= dt;
    if (this.thread?.state === 'pull') return;

    const moving = input.x !== 0 || input.y !== 0;
    if (moving && this.whip.time <= 0) this.facing = Math.atan2(input.y, input.x);
    this.walk = moving ? this.walk + dt : 0;

    if (this.dash.time > 0) {
      this.dash.time -= dt;
      p.vx = this.dash.x * DASH.speed; p.vy = this.dash.y * DASH.speed;
    } else if (this.stun <= 0) {
      const speed = PLAYER.speed * (this.whip.time > 0 ? 0.55 : 1);
      p.vx = input.x * speed; p.vy = input.y * speed;
    }

    if (this.dash.wait <= 0 && this.stun <= 0 && this.controls.take('dash')) {
      this.dash = { time: DASH.duration, wait: DASH.cooldown, x: Math.cos(this.facing), y: Math.sin(this.facing) };
      this.safe = Math.max(this.safe, DASH.invulnerable);
      this.whip.time = 0;
      this.fx.sound('dash');
    }
    if (this.whip.wait <= 0 && this.dash.time <= 0 && this.controls.take('whip')) {
      this.whip = { time: WHIP.duration, wait: WHIP.cooldown, side: -this.whip.side, dir: this.facing, hit: new Set() };
      this.fx.sound('whip');
    }
    if (!this.thread && this.dash.time <= 0 && this.controls.take('throw')) this.throwThread();
    if (this.whip.time > 0) { this.whip.time -= dt; this.strike(); }
    move(p, dt, SOLIDS, ROOM);
  }

  private strike(): void {
    for (const e of this.enemies) {
      if (e.hp <= 0 || e.state === 'spawn' || this.whip.hit.has(e)) continue;
      if (!inArc(this.player, this.whip.dir, e, e.radius, WHIP.radius, WHIP.halfAngle)) continue;
      this.whip.hit.add(e);
      if (e.kind === 'fly' || e.bound > 0 || e.state === 'rest') {
        this.reel.refill(WHIP.refill);
        this.damage(e);
      } else { // il diavoletto para con lo spiedo: poco filo, nessun danno
        this.reel.refill(WHIP.parryRefill);
        this.fx.burst(e, 'bone', 5);
        this.fx.sound('parry');
      }
    }
  }

  private damage(e: Enemy): void {
    e.hp -= WHIP.damage;
    e.flash = 110;
    const away = this.toPlayer(e).angle + Math.PI;
    if (e.bound <= 0) { e.knock = 130; e.vx = Math.cos(away) * WHIP.knock; e.vy = Math.sin(away) * WHIP.knock; }
    this.fx.burst(e, 'gold', e.hp <= 0 ? 22 : 9);
    this.fx.sound('hit');
    this.hitStop(e.hp <= 0 ? 70 : 45, e.hp <= 0 ? 1.4 : 0.9);
  }

  private hurt(from: Point): void {
    if (this.safe > 0 || this.thread?.state === 'pull') return;
    this.hearts--;
    this.hurts++;
    this.safe = PLAYER.hurtInvulnerable;
    this.stun = PLAYER.hurtStun;
    this.dash.time = this.whip.time = 0;
    const a = this.toPlayer(from).angle;
    this.player.vx = Math.cos(a) * PLAYER.hurtKnock;
    this.player.vy = Math.sin(a) * PLAYER.hurtKnock;
    this.fx.burst(this.player, 'blood', 12);
    this.fx.sound('hurt');
    if (this.hearts <= 0) this.end(false);
    else this.hitStop(110, 3);
  }

  // ---- filo d'oro ----

  private hand(): Point { return { x: this.player.x + Math.cos(this.facing) * 5, y: this.player.y + Math.sin(this.facing) * 5 }; }

  private throwThread(): void {
    if (!this.reel.spend(THROW.cost)) { this.reelShake = 260; this.fx.sound('empty'); return; }
    const foes = this.enemies.filter((e) => e.state !== 'spawn' && e.bound <= 0);
    const target: Point | null = pickTarget(this.player, this.facing, foes, THROW.range, THROW.aimCone)
      ?? pickTarget(this.player, this.facing, HOOKS, THROW.range, THROW.aimCone);
    const tip = this.hand();
    const dir = target ? Math.atan2(target.y - tip.y, target.x - tip.x) : this.facing;
    this.thread = { tip, dir, travelled: 0, state: 'out', hook: null };
    this.fx.sound('throw');
  }

  private updateThread(dt: number): void {
    const t = this.thread;
    if (!t) return;
    const step = THROW.speed * dt / 1000;
    if (t.state === 'out') {
      t.tip.x += Math.cos(t.dir) * step;
      t.tip.y += Math.sin(t.dir) * step;
      t.travelled += step;
      const near = (p: Point, r: number) => Math.hypot(p.x - t.tip.x, p.y - t.tip.y) < THROW.tipRadius + r;
      const foe = this.enemies.find((e) => e.hp > 0 && e.state !== 'spawn' && e.bound <= 0 && near(e, e.radius - 3));
      if (foe) {
        Object.assign(foe, { bound: THROW.bindTime, state: 'roam', knock: 0, vx: 0, vy: 0 });
        this.fx.burst(foe, 'gold', 10);
        this.fx.sound('bind');
        t.state = 'back';
        return;
      }
      const hook = HOOKS.find((h) => near(h, 0));
      if (hook) { Object.assign(t, { state: 'pull', hook, tip: { ...hook }, travelled: 0 }); this.fx.sound('pull'); return; }
      const { x, y } = t.tip;
      if (t.travelled > THROW.range || x < 0 || y < 0 || x > ROOM.width || y > ROOM.depth) t.state = 'back';
    } else if (t.state === 'back') {
      const h = this.hand(), dx = h.x - t.tip.x, dy = h.y - t.tip.y, dist = Math.hypot(dx, dy);
      if (dist <= step * 1.6) { this.thread = null; return; }
      t.tip.x += dx / dist * step * 1.6;
      t.tip.y += dy / dist * step * 1.6;
    } else if (t.hook) {
      const p = this.player, dx = t.hook.x - p.x, dy = t.hook.y - p.y, dist = Math.hypot(dx, dy);
      t.travelled += dt;
      const left = dist - THROW.pullStop;
      if (left <= 0.5 || t.travelled > 700) {
        p.vx = p.vy = 0;
        this.safe = Math.max(this.safe, 150);
        this.thread = null;
        return;
      }
      const hop = Math.min(left, THROW.pullSpeed * dt / 1000); // vola sopra i cespugli, senza superare la pietra
      p.x += dx / dist * hop;
      p.y += dy / dist * hop;
    }
  }

  // ---- nemici ----

  private updateEnemy(e: Enemy, dt: number): void {
    if (e.hp <= 0 || !this.running) return;
    e.timer -= dt; e.phase += dt / 1000; e.flash -= dt;
    if (e.state === 'spawn') {
      if (e.timer <= 0) { e.state = 'roam'; e.timer = 400; }
      return;
    }
    if (e.bound > 0) { e.bound -= dt; e.vx = e.vy = 0; return; }
    if (e.knock > 0) e.knock -= dt;
    else if (e.kind === 'fly') this.steerFly(e);
    else this.steerDevil(e);
    const crashed = move(e, dt, e.kind === 'fly' ? [] : SOLIDS, ROOM);
    if (e.kind === 'devil' && e.state === 'attack' && e.knock <= 0 && (crashed || e.timer <= 0)) {
      if (crashed) { this.fx.burst(e, 'stone', 9); this.fx.shake(1.2); this.fx.sound('parry'); }
      e.state = 'rest'; e.timer = DEVIL.stun; e.vx = e.vy = 0;
    }
    if (e.knock > 0) return;
    if (this.toPlayer(e).dist < e.radius + 5 && (e.kind === 'fly' ? e.state === 'attack' : e.state !== 'rest')) this.hurt(e);
  }

  private steerFly(e: Enemy): void {
    const { angle, dist } = this.toPlayer(e);
    const go = (a: number, speed: number) => { e.vx = Math.cos(a) * speed; e.vy = Math.sin(a) * speed; };
    if (e.state === 'roam') {
      go(angle + Math.sin(e.phase * 3) * 0.9, FLY.speed);
      for (const o of this.enemies) { // lo sciame non si ammucchia
        if (o === e || o.hp <= 0) continue;
        const dx = e.x - o.x, dy = e.y - o.y, d = Math.hypot(dx, dy);
        if (d > 0 && d < 20) { e.vx += dx / d * 40; e.vy += dy / d * 40; }
      }
      if (dist < FLY.windupRange && e.timer <= 0) { e.state = 'windup'; e.timer = FLY.windup; this.fx.sound('warn'); }
    } else if (e.state === 'windup') {
      go(angle, -22);
      if (e.timer <= 0) { e.state = 'attack'; e.timer = FLY.dart; e.aim = angle; go(angle, FLY.dartSpeed); }
    } else if (e.state === 'attack') {
      if (e.timer <= 0) { e.state = 'rest'; e.timer = FLY.rest; }
    } else {
      e.vx *= 0.9; e.vy *= 0.9;
      if (e.timer <= 0) { e.state = 'roam'; e.timer = 200; }
    }
  }

  private steerDevil(e: Enemy): void {
    const { angle, dist } = this.toPlayer(e);
    const go = (a: number, speed: number) => { e.vx = Math.cos(a) * speed; e.vy = Math.sin(a) * speed; };
    if (e.state === 'roam') {
      e.aim = angle;
      go(angle, DEVIL.speed);
      if (dist < DEVIL.aimRange && e.timer <= 0) { e.state = 'windup'; e.timer = DEVIL.aim; go(0, 0); this.fx.sound('warn'); }
    } else if (e.state === 'windup') {
      go(0, 0);
      if (e.timer > 200) e.aim = angle; // negli ultimi istanti la mira è fissa: è il momento di schivare
      if (e.timer <= 0) { e.state = 'attack'; e.timer = DEVIL.charge; go(e.aim, DEVIL.chargeSpeed); }
    } else if (e.state === 'attack') {
      go(e.aim, DEVIL.chargeSpeed);
    } else {
      go(0, 0);
      if (e.timer <= 0) { e.state = 'roam'; e.timer = 500; }
    }
  }
}
