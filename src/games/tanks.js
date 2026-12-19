// Tank Duel — Best of 3 (ricochet shells inside a tactical arena!)
const WIN_ROUNDS = 2;

export default {
  id: 'tanks',
  init(ctx) {
    this.ctx = ctx;
    this.score = { red: 0, blue: 0 };
    this.roundPause = 0;
    this.bullets = [];
    this.tapHold = { red: false, blue: false };
    this.computeLayout(ctx.width, ctx.height);
    this.resetRound();

    ctx.input.bind({
      pointerDown: (p) => {
        if (!this.ctx.isActive()) return;
        if (p.x < this.w / 2) {
          this.tapHold.red = true;
          this.fire(this.red);
        } else if (this.ctx.mode === '2p') {
          this.tapHold.blue = true;
          this.fire(this.blue);
        }
      },
      pointerUp: (p) => {
        if (p.x < this.w / 2) this.tapHold.red = false;
        else this.tapHold.blue = false;
      },
      keyDown: (code) => {
        if (!this.ctx.isActive() || this.roundPause > 0) return;
        if (code === 'Space' || (this.ctx.mode === 'ai' && code === 'Enter')) this.fire(this.red);
        if (code === 'Enter' && this.ctx.mode === '2p') this.fire(this.blue);
      },
    });

    ctx.setTouchControls?.({
      left: [
        { kind: 'dpad', color: 'red', keys: { up: 'KeyW', left: 'KeyA', down: 'KeyS', right: 'KeyD' } },
        { kind: 'btn', label: 'FIRE', code: 'Space', color: 'red', action: true },
      ],
      right: ctx.mode === '2p' ? [
        { kind: 'dpad', color: 'blue', keys: { up: 'ArrowUp', left: 'ArrowLeft', down: 'ArrowDown', right: 'ArrowRight' } },
        { kind: 'btn', label: 'FIRE', code: 'Enter', color: 'blue', action: true },
      ] : [],
    });
  },

  onResize(w, h) {
    this.computeLayout(w, h);
  },

  computeLayout(w, h) {
    this.w = w;
    this.h = h;
    const padX = Math.max(24, w * 0.05);
    const padY = 24;
    const maxW = w - padX * 2;
    const maxH = h - padY * 2 - 24;
    const aspect = 1.6;
    let aw = maxW, ah = aw / aspect;
    if (ah > maxH) { ah = maxH; aw = ah * aspect; }
    this.arena = { x: (w - aw) / 2, y: (h - ah) / 2 - 6, w: aw, h: ah };

    // Symmetrical cover walls
    const ax = this.arena.x, ay = this.arena.y;
    this.walls = [
      { x: ax + aw * 0.46, y: ay + ah * 0.16, w: aw * 0.08, h: ah * 0.24 },
      { x: ax + aw * 0.46, y: ay + ah * 0.60, w: aw * 0.08, h: ah * 0.24 },
      { x: ax + aw * 0.22, y: ay + ah * 0.43, w: aw * 0.05, h: ah * 0.14 },
      { x: ax + aw * 0.73, y: ay + ah * 0.43, w: aw * 0.05, h: ah * 0.14 },
    ];
    this.tr = Math.max(14, Math.min(22, ah * 0.052));
  },

  resetRound() {
    const a = this.arena;
    this.bullets = [];
    this.red = {
      id: 'red', x: a.x + a.w * 0.1, y: a.y + a.h / 2, ang: 0,
      cd: 0, alive: true, color: '#ff4d6d', dark: '#9f1239',
    };
    this.blue = {
      id: 'blue', x: a.x + a.w * 0.9, y: a.y + a.h / 2, ang: Math.PI,
      cd: 0, alive: true, color: '#2f80ff', dark: '#1e3a8a',
    };
    this.aiStrafe = 1;
    this.aiStrafeTimer = 1.2;
  },

  fire(tank) {
    if (!tank.alive || tank.cd > 0 || this.roundPause > 0) return;
    const spd = this.arena.w * 0.68;
    this.bullets.push({
      owner: tank.id,
      x: tank.x + Math.cos(tank.ang) * (this.tr + 10),
      y: tank.y + Math.sin(tank.ang) * (this.tr + 10),
      vx: Math.cos(tank.ang) * spd,
      vy: Math.sin(tank.ang) * spd,
      bounces: 0,
      life: 3.2,
      color: tank.id === 'red' ? '#ff8fa3' : '#60a5fa',
    });
    tank.cd = 0.55;
    this.ctx.sound('shoot');
    this.ctx.haptic(10);
    this.ctx.vfx.burst(tank.x + Math.cos(tank.ang) * (this.tr + 12), tank.y + Math.sin(tank.ang) * (this.tr + 12), '#fbbf24', 6, 120, 2.5);
  },

  update(dt, active) {
    if (!active) return;
    if (this.roundPause > 0) {
      this.roundPause -= dt;
      if (this.roundPause <= 0) {
        if (this.score.red >= WIN_ROUNDS) return this.ctx.finish('red');
        if (this.score.blue >= WIN_ROUNDS) return this.ctx.finish('blue');
        this.resetRound();
      }
      return;
    }

    const inp = this.ctx.input;
    const moveSpd = this.arena.w * 0.24;
    const turnSpd = 3.2;

    // Red controls (WASD, or Arrows too when vs AI, or touch pads)
    const is1P = this.ctx.mode === 'ai';
    this.red.cd = Math.max(0, this.red.cd - dt);
    const rTurn = (inp.isDown('KeyD') || (is1P && inp.isDown('ArrowRight')) ? 1 : 0)
                - (inp.isDown('KeyA') || (is1P && inp.isDown('ArrowLeft')) ? 1 : 0);
    const rMove = (inp.isDown('KeyW') || (is1P && inp.isDown('ArrowUp')) ? 1 : 0)
                - (inp.isDown('KeyS') || (is1P && inp.isDown('ArrowDown')) ? 1 : 0);
    if (rTurn) this.red.ang += rTurn * turnSpd * dt;
    if (this.tapHold.red) this.red.ang += turnSpd * 0.85 * dt;
    if (rMove) this.moveTank(this.red, rMove * moveSpd * dt);

    // Blue controls or AI
    this.blue.cd = Math.max(0, this.blue.cd - dt);
    if (this.ctx.mode === '2p') {
      const bTurn = (inp.isDown('ArrowRight') ? 1 : 0) - (inp.isDown('ArrowLeft') ? 1 : 0);
      const bMove = (inp.isDown('ArrowUp') ? 1 : 0) - (inp.isDown('ArrowDown') ? 1 : 0);
      if (bTurn) this.blue.ang += bTurn * turnSpd * dt;
      if (this.tapHold.blue) this.blue.ang += turnSpd * 0.85 * dt;
      if (bMove) this.moveTank(this.blue, bMove * moveSpd * dt);
    } else {
      this.stepAI(dt, moveSpd, turnSpd);
    }

    // Update bullets
    const a = this.arena;
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.life <= 0) { this.bullets.splice(i, 1); continue; }

      let bounced = false;
      if (b.x < a.x + 5) { b.x = a.x + 5; b.vx = Math.abs(b.vx); bounced = true; }
      else if (b.x > a.x + a.w - 5) { b.x = a.x + a.w - 5; b.vx = -Math.abs(b.vx); bounced = true; }
      if (b.y < a.y + 5) { b.y = a.y + 5; b.vy = Math.abs(b.vy); bounced = true; }
      else if (b.y > a.y + a.h - 5) { b.y = a.y + a.h - 5; b.vy = -Math.abs(b.vy); bounced = true; }

      // Wall bounce
      for (const wl of this.walls) {
        if (b.x + 5 > wl.x && b.x - 5 < wl.x + wl.w && b.y + 5 > wl.y && b.y - 5 < wl.y + wl.h) {
          const ol = b.x + 5 - wl.x;
          const or = wl.x + wl.w - (b.x - 5);
          const ot = b.y + 5 - wl.y;
          const ob = wl.y + wl.h - (b.y - 5);
          const m = Math.min(ol, or, ot, ob);
          if (m === ol) { b.x = wl.x - 5; b.vx = -Math.abs(b.vx); }
          else if (m === or) { b.x = wl.x + wl.w + 5; b.vx = Math.abs(b.vx); }
          else if (m === ot) { b.y = wl.y - 5; b.vy = -Math.abs(b.vy); }
          else { b.y = wl.y + wl.h + 5; b.vy = Math.abs(b.vy); }
          bounced = true;
        }
      }

      if (bounced) {
        b.bounces++;
        this.ctx.sound('wall');
        if (b.bounces > 3) {
          this.ctx.vfx.burst(b.x, b.y, '#fbbf24', 5, 90, 2);
          this.bullets.splice(i, 1);
          continue;
        }
      }

      // Hit tank check (allow self-hit only after 2 bounces so a front-wall ricochet never suicides)
      for (const t of [this.red, this.blue]) {
        if (!t.alive) continue;
        if (b.owner === t.id && b.bounces < 2) continue;
        if (Math.hypot(b.x - t.x, b.y - t.y) < this.tr + 5) {
          t.alive = false;
          this.bullets.splice(i, 1);
          const winner = t.id === 'red' ? 'blue' : 'red';
          this.score[winner]++;
          this.ctx.setScore(this.score.red, this.score.blue);
          this.ctx.sound('boom');
          this.ctx.haptic(40);
          this.ctx.vfx.burst(t.x, t.y, t.color, 34, 300, 5);
          this.ctx.vfx.ring(t.x, t.y, '#fbbf24', 95, 0.42);
          this.ctx.vfx.shake(12, 0.28);
          this.ctx.vfx.text(a.x + a.w / 2, a.y + a.h / 2, 'BOOM!', winner === 'red' ? '#ff4d6d' : '#2f80ff', 42, 0.9);
          this.roundPause = 1.05;
          break;
        }
      }
    }
  },

  stepAI(dt, moveSpd, turnSpd) {
    const b = this.blue;
    const r = this.red;
    if (!b.alive) return;
    const diff = this.ctx.difficulty;
    const aimSpeed = diff === 'easy' ? 0.52 : (diff === 'medium' ? 0.8 : 1.08);
    const targetAng = Math.atan2(r.y - b.y, r.x - b.x);
    let delta = targetAng - b.ang;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    b.ang += Math.sign(delta) * Math.min(Math.abs(delta), turnSpd * aimSpeed * dt);

    this.aiStrafeTimer -= dt;
    if (this.aiStrafeTimer <= 0) {
      this.aiStrafe = Math.random() < 0.5 ? 1 : -1;
      this.aiStrafeTimer = 0.8 + Math.random() * 1.1;
    }
    this.moveTank(b, this.aiStrafe * moveSpd * 0.5 * dt);

    const aimThresh = diff === 'easy' ? 0.35 : (diff === 'medium' ? 0.22 : 0.14);
    if (Math.abs(delta) < aimThresh && b.cd <= 0 && !this.wallDirectlyAhead(b, this.arena.w * 0.32)) {
      this.fire(b);
    }
  },

  wallDirectlyAhead(tank, dist) {
    const steps = 12;
    for (let s = 1; s <= steps; s++) {
      const px = tank.x + Math.cos(tank.ang) * ((dist * s) / steps);
      const py = tank.y + Math.sin(tank.ang) * ((dist * s) / steps);
      for (const wl of this.walls) {
        if (px >= wl.x - 4 && px <= wl.x + wl.w + 4 && py >= wl.y - 4 && py <= wl.y + wl.h + 4) {
          return true;
        }
      }
    }
    return false;
  },

  moveTank(tank, step) {
    const nx = tank.x + Math.cos(tank.ang) * step;
    const ny = tank.y + Math.sin(tank.ang) * step;
    const a = this.arena;
    const r = this.tr;
    let cx = Math.max(a.x + r, Math.min(a.x + a.w - r, nx));
    let cy = Math.max(a.y + r, Math.min(a.y + a.h - r, ny));
    for (const wl of this.walls) {
      const closestX = Math.max(wl.x, Math.min(cx, wl.x + wl.w));
      const closestY = Math.max(wl.y, Math.min(cy, wl.y + wl.h));
      const dx = cx - closestX, dy = cy - closestY;
      const dist = Math.hypot(dx, dy);
      if (dist < r && dist > 0.001) {
        cx += (dx / dist) * (r - dist);
        cy += (dy / dist) * (r - dist);
      }
    }
    tank.x = cx;
    tank.y = cy;
  },

  render(g, w, h) {
    const a = this.arena;
    g.fillStyle = '#091020';
    g.fillRect(0, 0, w, h);

    // Arena floor
    g.fillStyle = '#151f33';
    g.fillRect(a.x, a.y, a.w, a.h);
    g.strokeStyle = 'rgba(255,255,255,0.04)';
    g.lineWidth = 1;
    const step = 34;
    for (let gx = a.x; gx < a.x + a.w; gx += step) {
      g.beginPath(); g.moveTo(gx, a.y); g.lineTo(gx, a.y + a.h); g.stroke();
    }
    for (let gy = a.y; gy < a.y + a.h; gy += step) {
      g.beginPath(); g.moveTo(a.x, gy); g.lineTo(a.x + a.w, gy); g.stroke();
    }
    g.strokeStyle = 'rgba(255,255,255,0.22)';
    g.lineWidth = 4;
    g.strokeRect(a.x, a.y, a.w, a.h);

    // Cover walls
    for (const wl of this.walls) {
      g.fillStyle = '#2c3d5e';
      g.beginPath();
      g.roundRect(wl.x, wl.y, wl.w, wl.h, 6);
      g.fill();
      g.strokeStyle = '#64748b';
      g.lineWidth = 2;
      g.stroke();
    }

    // Bullets
    for (const b of this.bullets) {
      g.save();
      g.shadowColor = '#fbbf24';
      g.shadowBlur = 12;
      g.fillStyle = '#fbbf24';
      g.beginPath();
      g.arc(b.x, b.y, 5.5, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    // Tanks
    if (this.red.alive) this.drawTank(g, this.red);
    if (this.blue.alive) this.drawTank(g, this.blue);
  },

  drawTank(g, t) {
    const r = this.tr;
    g.save();
    g.translate(t.x, t.y);
    g.rotate(t.ang);
    // Treads
    g.fillStyle = '#0f172a';
    g.fillRect(-r, -r * 0.92, r * 2, r * 0.34);
    g.fillRect(-r, r * 0.58, r * 2, r * 0.34);
    // Body
    g.shadowColor = t.color;
    g.shadowBlur = 14;
    g.fillStyle = t.color;
    g.beginPath();
    g.roundRect(-r * 0.85, -r * 0.68, r * 1.7, r * 1.36, 7);
    g.fill();
    g.lineWidth = 2.5;
    g.strokeStyle = '#ffffff';
    g.stroke();
    g.shadowBlur = 0;
    // Barrel
    g.fillStyle = '#f8fafc';
    g.beginPath();
    g.roundRect(0, -r * 0.2, r * 1.4, r * 0.4, 4);
    g.fill();
    // Turret dome
    g.fillStyle = t.dark;
    g.beginPath();
    g.arc(0, 0, r * 0.45, 0, Math.PI * 2);
    g.fill();
    g.restore();
  },

  destroy() {},
};
