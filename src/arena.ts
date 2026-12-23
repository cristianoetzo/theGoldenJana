import * as Phaser from 'phaser';
import { Reel, inArc, pickTarget, type Point } from './combat';
import type { Input } from './input';
import { BUSHES, HOOKS, WALL, makeRoom } from './room';
import { play } from './sfx';
import { makeSprites } from './sprites';
import { DASH, DEVIL, FLY, PLAYER, REEL, THROW, VIEW, WAVES, WHIP, type EnemyKind } from './tuning';

type Body = Phaser.Physics.Arcade.Body;
type Sprite = Phaser.GameObjects.Sprite & { body: Body };
type EnemyState = 'spawn' | 'roam' | 'windup' | 'attack' | 'rest';

interface Enemy {
  kind: EnemyKind; sprite: Sprite; hp: number; radius: number;
  state: EnemyState; timer: number; bound: number; knock: number; flash: number;
  aim: number; phase: number;
}
interface Thread { tip: Point; dir: number; travelled: number; state: 'out' | 'back' | 'pull'; hook: Point | null }

export interface Result { won: boolean; seconds: number; hurts: number; wave: number }
export interface ArenaEvents { onWave(wave: number, total: number): void; onEnd(result: Result): void }

const GOLD = 0xffc94a;
/** Distanza dal punto di riferimento di Atzara ai suoi piedi. */
const FOOT = 8;

export class Arena extends Phaser.Scene {
  onReady = (): void => {};
  player!: Sprite;
  enemies: Enemy[] = [];
  reel = new Reel(REEL.max);
  hearts = PLAYER.hearts;
  running = false;
  thread: Thread | null = null;

  private facing = Math.PI / 2;
  private wave = 0;
  private waveDelay = 0;
  private clock = 0;
  private hurts = 0;
  private walk = 0;
  private freeze = 0;
  private reelShake = 0;
  private whip = { time: 0, wait: 0, side: 1, dir: 0, hit: new Set<Enemy>() };
  private dash = { time: 0, wait: 0, x: 0, y: 0 };
  private safe = 0;
  private stun = 0;
  private lines!: Phaser.GameObjects.Graphics;
  private ground!: Phaser.GameObjects.Graphics;
  private hud!: Phaser.GameObjects.Graphics;
  private heartIcons: Phaser.GameObjects.Image[] = [];
  private solids!: Phaser.Physics.Arcade.StaticGroup;

  constructor(private readonly controls: Input, private readonly events_: ArenaEvents) { super('arena'); }

  create(): void {
    makeSprites(this);
    makeRoom(this);
    this.add.image(0, 0, 'room').setOrigin(0).setDepth(-20);
    this.ground = this.add.graphics().setDepth(-10);
    this.lines = this.add.graphics().setDepth(900);
    this.hud = this.add.graphics().setDepth(1000);
    this.heartIcons = [0, 1, 2].map((i) => this.add.image(16 + i * 9, 3, 'heart').setOrigin(0).setDepth(1001));

    for (let i = 0; i < 14; i++) { // lucciole
      const mote = this.add.rectangle(Phaser.Math.Between(20, 300), Phaser.Math.Between(20, 160), 1, 1, 0xf3e7a6).setDepth(800).setAlpha(0.1);
      this.tweens.add({
        targets: mote, x: mote.x + Phaser.Math.Between(-24, 24), y: mote.y - Phaser.Math.Between(8, 26), alpha: 0.8,
        duration: Phaser.Math.Between(2200, 4200), delay: i * 210, yoyo: true, repeat: -1, ease: 'Sine.inOut',
      });
    }

    this.solids = this.physics.add.staticGroup();
    for (const b of BUSHES) this.solids.add(this.add.zone(b.x + b.w / 2, b.y + b.h / 2, b.w, b.h));
    for (const h of HOOKS) {
      this.add.image(h.x, h.y + 4, 'hook').setOrigin(0.5, 1).setDepth(h.y);
      this.solids.add(this.add.zone(h.x, h.y, 10, 7));
    }
    this.physics.world.setBounds(WALL, WALL, VIEW.width - WALL * 2, VIEW.height - WALL * 2);

    this.player = this.actor(VIEW.width / 2, 92, 'atzara-down0', 9, 6);
    this.player.setOrigin(0.5, (this.player.height - FOOT) / this.player.height);
    this.physics.add.collider(this.player, this.solids, undefined, () => this.thread?.state !== 'pull');
    this.player.setVisible(false);
    this.physics.pause();
    this.onReady();
  }

  begin(): void {
    for (const e of this.enemies) e.sprite.destroy();
    this.enemies = [];
    this.reel = new Reel(REEL.max);
    this.hearts = PLAYER.hearts;
    this.thread = null;
    this.facing = Math.PI / 2;
    this.wave = this.clock = this.hurts = this.freeze = this.safe = this.stun = 0;
    this.whip.time = this.whip.wait = this.dash.time = this.dash.wait = 0;
    this.waveDelay = 700;
    this.player.setVisible(true);
    this.player.body.reset(VIEW.width / 2, 92);
    this.controls.clear();
    this.resume();
  }

  pause(): void { this.running = false; this.physics.pause(); }
  resume(): void { this.running = true; this.physics.resume(); }

  /** Sprite con i piedi sul punto (x, y) e un corpo piccolo alla base. */
  private actor(x: number, y: number, texture: string, w: number, h: number): Sprite {
    const s = this.physics.add.sprite(x, y, texture) as unknown as Sprite;
    s.body.setSize(w, h).setOffset((s.width - w) / 2, s.height - h);
    s.body.setCollideWorldBounds(true);
    return s;
  }

  update(_time: number, delta: number): void {
    this.controls.poll();
    if (!this.running) return;
    const dt = Math.min(delta, 50);
    if (this.freeze > 0) { // un attimo di fermo immagine rende il colpo più pesante
      this.freeze -= dt;
      if (this.freeze > 0) return;
      this.physics.resume();
    }
    this.clock += dt;
    this.updateWaves(dt);
    this.updatePlayer(dt);
    this.updateThread(dt);
    for (const e of [...this.enemies]) this.updateEnemy(e, dt);
    this.enemies = this.enemies.filter((e) => e.hp > 0);
    this.draw(dt);
  }

  private hitStop(ms: number, shake: number): void {
    this.freeze = ms;
    this.physics.pause();
    this.cameras.main.shake(90, shake);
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
    this.events_.onWave(this.wave, WAVES.length);
    play('wave');
    const spots = [[34, 34], [286, 34], [34, 150], [286, 150], [110, 30], [210, 30], [110, 154], [210, 154]]
      .map(([x, y]) => ({ x, y }))
      .sort((a, b) => this.toPlayer(b).dist - this.toPlayer(a).dist);
    kinds.forEach((kind, i) => {
      const spot = spots[i % spots.length];
      const fly = kind === 'fly';
      const sprite = this.actor(spot.x, spot.y, fly ? 'fly0' : 'devil0', fly ? 8 : 10, fly ? 6 : 7);
      if (!fly) this.physics.add.collider(sprite, this.solids);
      this.enemies.push({
        kind, sprite, hp: fly ? FLY.hp : DEVIL.hp, radius: fly ? 6 : 8,
        state: 'spawn', timer: 500 + i * 120, bound: 0, knock: 0, flash: 0, aim: 0, phase: i * 1.7,
      });
    });
  }

  private end(won: boolean): void {
    this.pause();
    this.draw(0);
    play(won ? 'win' : 'hurt');
    this.events_.onEnd({ won, seconds: this.clock / 1000, hurts: this.hurts, wave: this.wave });
  }

  private toPlayer(p: Point): { angle: number; dist: number } {
    const dx = this.player.x - p.x, dy = this.player.y - p.y;
    return { angle: Math.atan2(dy, dx), dist: Math.hypot(dx, dy) };
  }

  // ---- jana ----

  private updatePlayer(dt: number): void {
    const p = this.player, move = this.controls.move();
    this.whip.wait -= dt; this.dash.wait -= dt; this.safe -= dt; this.stun -= dt;
    if (this.thread?.state === 'pull') return;

    const moving = move.x !== 0 || move.y !== 0;
    if (moving && this.whip.time <= 0) this.facing = Math.atan2(move.y, move.x);

    if (this.dash.time > 0) {
      this.dash.time -= dt;
      p.body.setVelocity(this.dash.x * DASH.speed, this.dash.y * DASH.speed);
    } else if (this.stun <= 0) {
      const slow = this.whip.time > 0 ? 0.55 : 1;
      p.body.setVelocity(move.x * PLAYER.speed * slow, move.y * PLAYER.speed * slow);
    }

    if (this.dash.wait <= 0 && this.stun <= 0 && this.controls.take('dash')) {
      this.dash = { time: DASH.duration, wait: DASH.cooldown, x: Math.cos(this.facing), y: Math.sin(this.facing) };
      this.safe = Math.max(this.safe, DASH.invulnerable);
      this.whip.time = 0;
      play('dash');
    }
    if (this.whip.wait <= 0 && this.dash.time <= 0 && this.controls.take('whip')) {
      this.whip = { time: WHIP.duration, wait: WHIP.cooldown, side: -this.whip.side, dir: this.facing, hit: new Set() };
      play('whip');
    }
    if (!this.thread && this.dash.time <= 0 && this.controls.take('throw')) this.throwThread();
    if (this.whip.time > 0) { this.whip.time -= dt; this.strike(); }

    const side = Math.abs(Math.cos(this.facing)) > 0.5;
    this.walk = moving ? this.walk + dt : 0;
    const step = moving ? 1 + (Math.floor(this.walk / 130) % 2) : 0;
    p.setTexture(`atzara-${side ? 'side' : Math.sin(this.facing) < 0 ? 'up' : 'down'}${step}`).setFlipX(side && Math.cos(this.facing) < 0);
  }

  private strike(): void {
    for (const e of this.enemies) {
      if (e.hp <= 0 || e.state === 'spawn' || this.whip.hit.has(e)) continue;
      if (!inArc(this.player, this.whip.dir, e.sprite, e.radius, WHIP.radius, WHIP.halfAngle)) continue;
      this.whip.hit.add(e);
      const open = e.kind === 'fly' || e.bound > 0 || e.state === 'rest';
      if (open) {
        this.reel.refill(WHIP.refill);
        this.damage(e);
      } else { // il diavoletto para con lo spiedo: poco filo, nessun danno
        this.reel.refill(WHIP.parryRefill);
        this.burst(e.sprite, 0xe8dcc0, 4);
        play('parry');
      }
    }
  }

  private damage(e: Enemy): void {
    e.hp -= WHIP.damage;
    e.flash = 110;
    const away = this.toPlayer(e.sprite).angle + Math.PI;
    if (e.bound <= 0) { e.knock = 130; e.sprite.body.setVelocity(Math.cos(away) * WHIP.knock, Math.sin(away) * WHIP.knock); }
    this.burst(e.sprite, GOLD, e.hp <= 0 ? 12 : 5);
    play('hit');
    this.hitStop(e.hp <= 0 ? 70 : 45, 0.004);
    if (e.hp <= 0) e.sprite.destroy();
  }

  private hurt(from: Point): void {
    if (this.safe > 0 || this.thread?.state === 'pull') return;
    this.hearts--;
    this.hurts++;
    this.safe = PLAYER.hurtInvulnerable;
    this.stun = PLAYER.hurtStun;
    this.dash.time = this.whip.time = 0;
    const a = this.toPlayer(from).angle;
    this.player.body.setVelocity(Math.cos(a) * PLAYER.hurtKnock, Math.sin(a) * PLAYER.hurtKnock);
    this.burst(this.player, 0xc8323c, 8);
    play('hurt');
    if (this.hearts <= 0) this.end(false);
    else this.hitStop(110, 0.01);
  }

  // ---- filo d'oro ----

  private hand(): Point { return { x: this.player.x + Math.cos(this.facing) * 5, y: this.player.y - 3 + Math.sin(this.facing) * 3 }; }

  private throwThread(): void {
    if (!this.reel.spend(THROW.cost)) { this.reelShake = 260; play('empty'); return; }
    const foes = this.enemies.filter((e) => e.state !== 'spawn' && e.bound <= 0).map((e) => ({ x: e.sprite.x, y: e.sprite.y }));
    const target = pickTarget(this.player, this.facing, foes, THROW.range, THROW.aimCone)
      ?? pickTarget(this.player, this.facing, HOOKS, THROW.range, THROW.aimCone);
    const tip = this.hand();
    const dir = target ? Math.atan2(target.y - tip.y, target.x - tip.x) : this.facing;
    this.thread = { tip, dir, travelled: 0, state: 'out', hook: null };
    play('throw');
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
      const foe = this.enemies.find((e) => e.hp > 0 && e.state !== 'spawn' && e.bound <= 0 && near(e.sprite, e.radius - 3));
      if (foe) {
        foe.bound = THROW.bindTime;
        foe.state = 'roam';
        foe.knock = 0;
        foe.sprite.body.setVelocity(0);
        this.burst(foe.sprite, GOLD, 6);
        play('bind');
        t.state = 'back';
        return;
      }
      const hook = HOOKS.find((h) => near({ x: h.x, y: h.y - 3 }, 0));
      if (hook) { t.state = 'pull'; t.hook = hook; t.tip = { x: hook.x, y: hook.y - 3 }; t.travelled = 0; play('pull'); return; }
      const { x, y } = t.tip;
      if (t.travelled > THROW.range || x < WALL || y < WALL || x > VIEW.width - WALL || y > VIEW.height - WALL) t.state = 'back';
    } else if (t.state === 'back') {
      const h = this.hand(), dx = h.x - t.tip.x, dy = h.y - t.tip.y, dist = Math.hypot(dx, dy);
      if (dist <= step * 1.6) { this.thread = null; return; }
      t.tip.x += dx / dist * step * 1.6;
      t.tip.y += dy / dist * step * 1.6;
    } else if (t.hook) {
      const dx = t.hook.x - this.player.x, dy = t.hook.y - this.player.y, dist = Math.hypot(dx, dy);
      t.travelled += dt;
      if (dist <= THROW.pullStop || t.travelled > 700) {
        this.player.body.setVelocity(0);
        this.safe = Math.max(this.safe, 150);
        this.thread = null;
        return;
      }
      const speed = Math.min(THROW.pullSpeed, (dist - THROW.pullStop + 2) * 1000 / dt); // non supera la pietra
      this.player.body.setVelocity(dx / dist * speed, dy / dist * speed);
    }
  }

  // ---- nemici ----

  private updateEnemy(e: Enemy, dt: number): void {
    if (e.hp <= 0 || !this.running) return;
    const s = e.sprite, body = s.body;
    e.timer -= dt; e.phase += dt / 1000; e.flash -= dt;
    if (e.flash > 0) s.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else s.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);

    if (e.state === 'spawn') {
      s.setAlpha(Math.floor(e.phase * 12) % 2 ? 0.25 : 0.7);
      if (e.timer <= 0) { e.state = 'roam'; e.timer = 400; s.setAlpha(1); }
      return;
    }
    if (e.bound > 0) {
      e.bound -= dt;
      body.setVelocity(0);
      s.setTexture(`${e.kind}0`);
      return;
    }
    if (e.knock > 0) { e.knock -= dt; return; }
    if (e.kind === 'fly') this.updateFly(e); else this.updateDevil(e);
    const { dist } = this.toPlayer(s);
    if (dist < e.radius + 5 && (e.kind === 'fly' ? e.state === 'attack' : e.state !== 'rest')) this.hurt(s);
  }

  private updateFly(e: Enemy): void {
    const s = e.sprite, body = s.body, { angle, dist } = this.toPlayer(s);
    s.setTexture(`fly${Math.floor(e.phase * 18) % 2}`);
    if (e.state === 'roam') {
      const wobble = angle + Math.sin(e.phase * 3) * 0.9;
      let vx = Math.cos(wobble) * FLY.speed, vy = Math.sin(wobble) * FLY.speed;
      for (const o of this.enemies) { // lo sciame non si ammucchia
        if (o === e || o.hp <= 0) continue;
        const dx = s.x - o.sprite.x, dy = s.y - o.sprite.y, d = Math.hypot(dx, dy);
        if (d > 0 && d < 20) { vx += dx / d * 40; vy += dy / d * 40; }
      }
      body.setVelocity(vx, vy);
      if (dist < FLY.windupRange && e.timer <= 0) { e.state = 'windup'; e.timer = FLY.windup; e.aim = angle; play('warn'); }
    } else if (e.state === 'windup') {
      e.aim = angle;
      body.setVelocity(-Math.cos(angle) * 22, -Math.sin(angle) * 22);
      if (e.timer <= 0) { e.state = 'attack'; e.timer = FLY.dart; body.setVelocity(Math.cos(e.aim) * FLY.dartSpeed, Math.sin(e.aim) * FLY.dartSpeed); }
    } else if (e.state === 'attack') {
      if (e.timer <= 0) { e.state = 'rest'; e.timer = FLY.rest; }
    } else {
      body.setVelocity(body.velocity.x * 0.9, body.velocity.y * 0.9);
      if (e.timer <= 0) { e.state = 'roam'; e.timer = 200; }
    }
  }

  private updateDevil(e: Enemy): void {
    const s = e.sprite, body = s.body, { angle, dist } = this.toPlayer(s);
    const step = body.velocity.length() > 5 ? 1 + (Math.floor(e.phase * 7) % 2) : 0;
    s.setTexture(`devil${step}`);
    if (e.state === 'roam') {
      e.aim = angle;
      body.setVelocity(Math.cos(angle) * DEVIL.speed, Math.sin(angle) * DEVIL.speed);
      if (dist < DEVIL.aimRange && e.timer <= 0) { e.state = 'windup'; e.timer = DEVIL.aim; body.setVelocity(0); play('warn'); }
    } else if (e.state === 'windup') {
      if (e.timer > 200) e.aim = angle; // negli ultimi istanti la mira è fissa: è il momento di schivare
      if (e.timer <= 0) { e.state = 'attack'; e.timer = DEVIL.charge; body.setVelocity(Math.cos(e.aim) * DEVIL.chargeSpeed, Math.sin(e.aim) * DEVIL.chargeSpeed); }
    } else if (e.state === 'attack') {
      const crashed = !body.blocked.none || !body.touching.none;
      if (crashed) { this.burst(s, 0xa49b85, 6); this.cameras.main.shake(80, 0.004); play('parry'); }
      if (crashed || e.timer <= 0) { e.state = 'rest'; e.timer = DEVIL.stun; body.setVelocity(0); }
    } else {
      body.setVelocity(0);
      if (e.timer <= 0) { e.state = 'roam'; e.timer = 500; }
    }
  }

  // ---- disegno ----

  private burst(at: Point, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const bit = this.add.rectangle(at.x, at.y, 2, 2, color).setDepth(950);
      const a = Math.random() * Math.PI * 2, d = 8 + Math.random() * 18;
      this.tweens.add({
        targets: bit, x: at.x + Math.cos(a) * d, y: at.y + Math.sin(a) * d, alpha: 0,
        duration: 220 + Math.random() * 200, onComplete: () => bit.destroy(),
      });
    }
  }

  private draw(dt: number): void {
    const { lines, ground, hud, player } = this;
    lines.clear(); ground.clear(); hud.clear();

    ground.fillStyle(0x0c100b, 0.45);
    ground.fillEllipse(player.x, player.y + FOOT, 16, 6);
    player.setDepth(player.y + FOOT).setAlpha(this.safe > 0 && this.dash.time <= 0 && Math.floor(this.safe / 70) % 2 ? 0.35 : 1);
    if (this.dash.time > 0) {
      ground.fillStyle(0xdc2c1e, 0.35);
      ground.fillEllipse(player.x - this.dash.x * 9, player.y - 4 - this.dash.y * 9, 11, 20);
    }

    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const s = e.sprite, foot = s.y + s.height / 2;
      s.setDepth(foot);
      ground.fillStyle(0x0c100b, 0.4);
      ground.fillEllipse(s.x, foot + (e.kind === 'fly' ? 5 : 0), 12, 4);
      if (e.kind === 'devil' && e.state !== 'spawn') this.drawSkewer(e);
      if (e.kind === 'fly' && e.state === 'windup' && e.bound <= 0) { lines.fillStyle(0xff5a4a); lines.fillRect(s.x - 1, s.y - 11, 2, 4); lines.fillRect(s.x - 1, s.y - 6, 2, 1); }
      if (e.kind === 'devil' && e.state === 'rest' && e.bound <= 0) {
        lines.fillStyle(0xfff0a0);
        for (let i = 0; i < 3; i++) lines.fillRect(s.x + Math.cos(e.phase * 6 + i * 2.1) * 8, s.y - 11 + Math.sin(e.phase * 6 + i * 2.1) * 2, 2, 2);
      }
      if (e.bound > 0) {
        const ending = e.bound < 500 && Math.floor(e.bound / 70) % 2 === 0;
        lines.lineStyle(1, ending ? 0xffffff : GOLD);
        for (let i = -1; i <= 1; i++) lines.lineBetween(s.x - e.radius - 1, s.y + i * 4 + 2, s.x + e.radius + 1, s.y + i * 4 - 1);
      }
    }

    if (this.whip.time > 0) this.drawWhip();
    if (this.thread) {
      const h = this.hand(), t = this.thread.tip;
      lines.lineStyle(1, GOLD);
      const slack = this.thread.state === 'back' ? 7 : this.thread.state === 'out' ? 3 : 0;
      this.curve(h, t, slack);
      lines.fillStyle(0xfff6c8);
      lines.fillRect(t.x - 1, t.y - 1, 3, 3);
    }

    this.heartIcons.forEach((icon, i) => icon.setTexture(i < this.hearts ? 'heart' : 'heartEmpty'));
    this.reelShake = Math.max(0, this.reelShake - dt);
    const x = 46 + (this.reelShake > 0 ? Math.sin(this.reelShake / 12) * 2 : 0);
    hud.fillStyle(0x0c100b); hud.fillRect(x, 3, 54, 7);
    hud.fillStyle(this.reelShake > 0 ? 0xc8323c : 0x4b463c); hud.fillRect(x + 1, 4, 52, 5);
    hud.fillStyle(this.reel.amount >= THROW.cost ? GOLD : 0x9a7a35); hud.fillRect(x + 1, 4, Math.round(52 * this.reel.amount / REEL.max), 5);
    hud.fillStyle(0x0c100b);
    for (let c = THROW.cost; c < REEL.max; c += THROW.cost) hud.fillRect(x + 1 + Math.round(52 * c / REEL.max), 4, 1, 5); // una tacca per ogni lancio
  }

  private curve(a: Point, b: Point, slack: number): void {
    let prev = a;
    for (let i = 1; i <= 8; i++) {
      const k = i / 8;
      const next = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * slack };
      this.lines.lineBetween(prev.x, prev.y, next.x, next.y);
      prev = next;
    }
  }

  private drawWhip(): void {
    const k = 1 - this.whip.time / WHIP.duration, h = this.hand(), lines = this.lines;
    const head = this.whip.dir + this.whip.side * WHIP.halfAngle * (k * 2 - 1);
    for (let trail = 0; trail < 6; trail++) {
      const a = head - this.whip.side * trail * 0.13;
      if (Math.abs(a - this.whip.dir) > WHIP.halfAngle) continue;
      const r = WHIP.radius - trail;
      lines.fillStyle(trail < 2 ? 0xfff6c8 : GOLD, 1 - trail * 0.14);
      lines.fillRect(this.player.x + Math.cos(a) * r - 1, this.player.y + Math.sin(a) * r - 1, 3, 3);
    }
    lines.lineStyle(1, GOLD);
    this.curve(h, { x: this.player.x + Math.cos(head) * WHIP.radius, y: this.player.y + Math.sin(head) * WHIP.radius }, 4 * this.whip.side);
  }

  private drawSkewer(e: Enemy): void {
    const s = e.sprite, lines = this.lines, aiming = e.state === 'windup' && e.bound <= 0;
    const down = e.bound > 0 || e.state === 'rest';
    const a = down ? 1.2 : e.aim, cx = s.x + Math.cos(a) * 4, cy = s.y + 3 + Math.sin(a) * 2;
    const back = aiming ? 5 : 0; // tira indietro lo spiedo prima di caricare
    const tip = { x: cx + Math.cos(a) * (15 - back), y: cy + Math.sin(a) * (15 - back) };
    lines.lineStyle(1, 0xe8dcc0);
    lines.lineBetween(cx - Math.cos(a) * (5 + back), cy - Math.sin(a) * (5 + back), tip.x, tip.y);
    lines.fillStyle(aiming ? 0xff5a4a : 0xffffff);
    lines.fillRect(tip.x - 1, tip.y - 1, 2, 2);
    if (!aiming) return;
    this.ground.fillStyle(0xff5a4a, e.timer < 200 ? 0.9 : 0.45); // la linea della carica
    for (let d = 20; d < DEVIL.aimRange; d += 7) this.ground.fillRect(s.x + Math.cos(e.aim) * d - 1, s.y + 3 + Math.sin(e.aim) * d - 1, 3, 2);
  }
}
