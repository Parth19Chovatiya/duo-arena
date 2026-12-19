// Bumper Soccer — Fast-paced top-down 2P physics football! First to 5 goals.
const WIN_SCORE = 5;

export default {
  id: 'soccer',
  init(ctx) {
    this.ctx = ctx;
    this.score = { red: 0, blue: 0 };
    this.goalPause = 0;
    this.drags = { red: null, blue: null };
    this.computeLayout(ctx.width, ctx.height);
    this.resetKickoff('red');

    ctx.input.bind({
      pointerDown: (p) => {
        if (p.x < this.w / 2) {
          this.drags.red = { id: p.id, sx: p.x, sy: p.y, x: p.x, y: p.y };
        } else if (this.ctx.mode === '2p') {
          this.drags.blue = { id: p.id, sx: p.x, sy: p.y, x: p.x, y: p.y };
        }
      },
      pointerMove: (p) => {
        if (p.hover) return;
        if (this.drags.red?.id === p.id) { this.drags.red.x = p.x; this.drags.red.y = p.y; }
        if (this.drags.blue?.id === p.id) { this.drags.blue.x = p.x; this.drags.blue.y = p.y; }
      },
      pointerUp: (p) => {
        if (this.drags.red?.id === p.id) {
          if (Math.hypot(p.x - this.drags.red.sx, p.y - this.drags.red.sy) < 16) this.kick(this.red);
          this.drags.red = null;
        }
        if (this.drags.blue?.id === p.id) {
          if (Math.hypot(p.x - this.drags.blue.sx, p.y - this.drags.blue.sy) < 16) this.kick(this.blue);
          this.drags.blue = null;
        }
      },
      keyDown: (code) => {
        if (!this.ctx.isActive() || this.goalPause > 0) return;
        if (code === 'Space' || (this.ctx.mode === 'ai' && code === 'Enter')) this.kick(this.red);
        if (code === 'Enter' && this.ctx.mode === '2p') this.kick(this.blue);
      },
    });

    ctx.setTouchControls?.({
      left: [{ kind: 'btn', label: 'KICK', code: 'Space', color: 'red', action: true }],
      right: ctx.mode === '2p' ? [{ kind: 'btn', label: 'KICK', code: 'Enter', color: 'blue', action: true }] : [],
    });
  },

  onResize(w, h) {
    this.computeLayout(w, h);
  },

  computeLayout(w, h) {
    this.w = w;
    this.h = h;
    const padX = w < 560 ? 18 : Math.max(26, w * 0.055);
    const padY = w < 560 ? 18 : 24;
    const maxW = w - padX * 2;
    const maxH = h - padY * 2 - 28;
    const aspect = 1.62;
    let fw = maxW, fh = fw / aspect;
    if (fh > maxH) { fh = maxH; fw = fh * aspect; }
    this.field = {
      x: (w - fw) / 2,
      y: (h - fh) / 2 - 6,
      w: fw,
      h: fh,
      goalH: fh * 0.38,
      pr: Math.max(18, Math.min(28, fh * 0.072)),
      br: Math.max(12, Math.min(18, fh * 0.045)),
    };
  },

  resetKickoff() {
    const f = this.field;
    this.red = { x: f.x + f.w * 0.24, y: f.y + f.h / 2, vx: 0, vy: 0, ang: 0, cd: 0, color: '#ff4d6d', dark: '#9f1239' };
    this.blue = { x: f.x + f.w * 0.76, y: f.y + f.h / 2, vx: 0, vy: 0, ang: Math.PI, cd: 0, color: '#2f80ff', dark: '#1e3a8a' };
    this.ball = { x: f.x + f.w / 2, y: f.y + f.h / 2, vx: 0, vy: 0, rot: 0 };
  },

  kick(p) {
    if (p.cd > 0) return;
    const f = this.field;
    const dToBall = Math.hypot(this.ball.x - p.x, this.ball.y - p.y);
    if (dToBall < f.pr + f.br + 34) {
      const nx = (this.ball.x - p.x) / Math.max(1, dToBall);
      const ny = (this.ball.y - p.y) / Math.max(1, dToBall);
      this.ball.vx += nx * f.w * 0.95;
      this.ball.vy += ny * f.w * 0.95;
      this.ctx.sound('hit');
      this.ctx.haptic(18);
      this.ctx.vfx.burst(this.ball.x, this.ball.y, '#fbbf24', 12, 180, 3.5);
      this.ctx.vfx.ring(this.ball.x, this.ball.y, '#ffffff', 42, 0.22);
    } else {
      // Sprint boost toward facing angle
      p.vx += Math.cos(p.ang) * f.w * 0.65;
      p.vy += Math.sin(p.ang) * f.w * 0.65;
      this.ctx.sound('dash');
      this.ctx.vfx.ring(p.x, p.y, p.color, f.pr * 1.9, 0.2);
    }
    p.cd = 0.65;
  },

  update(dt, active) {
    if (!active) return;
    const f = this.field;

    if (this.goalPause > 0) {
      this.goalPause -= dt;
      if (this.goalPause <= 0) this.resetKickoff();
      return;
    }

    const inp = this.ctx.input;
    const accel = f.w * 2.55;

    // Red (WASD, or Arrows too when vs AI, or drag)
    const is1P = this.ctx.mode === 'ai';
    let rx = (inp.isDown('KeyD') || (is1P && inp.isDown('ArrowRight')) ? 1 : 0)
           - (inp.isDown('KeyA') || (is1P && inp.isDown('ArrowLeft')) ? 1 : 0);
    let ry = (inp.isDown('KeyS') || (is1P && inp.isDown('ArrowDown')) ? 1 : 0)
           - (inp.isDown('KeyW') || (is1P && inp.isDown('ArrowUp')) ? 1 : 0);
    if (!rx && !ry && this.drags.red) {
      rx = this.drags.red.x - this.drags.red.sx;
      ry = this.drags.red.y - this.drags.red.sy;
      if (Math.hypot(rx, ry) < 8) { rx = 0; ry = 0; }
    }
    this.steer(this.red, rx, ry, accel, dt);

    // Blue or AI
    if (this.ctx.mode === '2p') {
      let bx = (inp.isDown('ArrowRight') ? 1 : 0) - (inp.isDown('ArrowLeft') ? 1 : 0);
      let by = (inp.isDown('ArrowDown') ? 1 : 0) - (inp.isDown('ArrowUp') ? 1 : 0);
      if (!bx && !by && this.drags.blue) {
        bx = this.drags.blue.x - this.drags.blue.sx;
        by = this.drags.blue.y - this.drags.blue.sy;
        if (Math.hypot(bx, by) < 8) { bx = 0; by = 0; }
      }
      this.steer(this.blue, bx, by, accel, dt);
    } else {
      this.stepAI(accel, dt);
    }

    // Integrate players
    for (const p of [this.red, this.blue]) {
      p.cd = Math.max(0, p.cd - dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const damp = Math.pow(0.89, dt * 60);
      p.vx *= damp;
      p.vy *= damp;
      p.x = Math.max(f.x + f.pr, Math.min(f.x + f.w - f.pr, p.x));
      p.y = Math.max(f.y + f.pr, Math.min(f.y + f.h - f.pr, p.y));
    }

    // Player-vs-player bump
    this.circleBounce(this.red, this.blue, f.pr, f.pr, 0.9);

    // Ball physics
    const b = this.ball;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const bDamp = Math.pow(0.982, dt * 60);
    b.vx *= bDamp;
    b.vy *= bDamp;
    b.rot += Math.hypot(b.vx, b.vy) * dt * 0.025;

    const gTop = f.y + (f.h - f.goalH) / 2;
    const gBot = gTop + f.goalH;
    const inGoal = b.y > gTop + f.br * 0.25 && b.y < gBot - f.br * 0.25;

    if (b.y - f.br < f.y) { b.y = f.y + f.br; b.vy = Math.abs(b.vy) * 0.85; this.ctx.sound('wall'); }
    else if (b.y + f.br > f.y + f.h) { b.y = f.y + f.h - f.br; b.vy = -Math.abs(b.vy) * 0.85; this.ctx.sound('wall'); }

    if (b.x - f.br < f.x) {
      if (inGoal) { this.onGoal('blue'); return; }
      b.x = f.x + f.br; b.vx = Math.abs(b.vx) * 0.85; this.ctx.sound('wall');
    } else if (b.x + f.br > f.x + f.w) {
      if (inGoal) { this.onGoal('red'); return; }
      b.x = f.x + f.w - f.br; b.vx = -Math.abs(b.vx) * 0.85; this.ctx.sound('wall');
    }

    // Player-vs-ball bounce
    for (const p of [this.red, this.blue]) {
      const dx = b.x - p.x, dy = b.y - p.y;
      const dist = Math.hypot(dx, dy);
      const minD = f.pr + f.br;
      if (dist < minD && dist > 0.001) {
        const nx = dx / dist, ny = dy / dist;
        b.x = p.x + nx * minD;
        b.y = p.y + ny * minD;
        const relVn = (b.vx - p.vx) * nx + (b.vy - p.vy) * ny;
        if (relVn < 0) {
          b.vx -= 1.85 * relVn * nx;
          b.vy -= 1.85 * relVn * ny;
          b.vx += p.vx * 0.35;
          b.vy += p.vy * 0.35;
          this.ctx.sound('hit');
          this.ctx.haptic(8);
          this.ctx.vfx.burst(p.x + nx * f.pr, p.y + ny * f.pr, '#ffffff', 6, 120, 2.5);
        }
      }
    }
  },

  circleBounce(a, b, ra, rb, e) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    const minD = ra + rb;
    if (dist < minD && dist > 0.001) {
      const nx = dx / dist, ny = dy / dist;
      const ov = (minD - dist) * 0.5;
      a.x -= nx * ov; a.y -= ny * ov;
      b.x += nx * ov; b.y += ny * ov;
      const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (vn < 0) {
        const imp = -(1 + e) * vn * 0.5;
        a.vx -= nx * imp; a.vy -= ny * imp;
        b.vx += nx * imp; b.vy += ny * imp;
      }
    }
  },

  steer(p, dx, dy, accel, dt) {
    const len = Math.hypot(dx, dy);
    if (len > 0.01) {
      p.vx += (dx / len) * accel * dt;
      p.vy += (dy / len) * accel * dt;
      p.ang = Math.atan2(dy, dx);
    }
  },

  stepAI(accel, dt) {
    const f = this.field;
    const b = this.blue;
    const ball = this.ball;
    const diff = this.ctx.difficulty;
    const factor = diff === 'easy' ? 0.56 : (diff === 'medium' ? 0.78 : 0.96);

    // Position behind ball to drive it left toward Red's goal
    const tx = ball.x + f.pr * 1.1;
    const ty = ball.y;
    this.steer(b, tx - b.x, ty - b.y, accel * factor, dt);

    const d = Math.hypot(ball.x - b.x, ball.y - b.y);
    if (d < f.pr + f.br + 24 && b.x > ball.x && b.cd <= 0 && Math.random() < 0.08) {
      this.kick(b);
    }
  },

  onGoal(scorer) {
    this.score[scorer]++;
    this.ctx.setScore(this.score.red, this.score.blue);
    this.ctx.sound('score');
    this.ctx.haptic(34);
    const col = scorer === 'red' ? '#ff4d6d' : '#2f80ff';
    this.ctx.vfx.flash(col, 0.22);
    this.ctx.vfx.shake(12, 0.24);
    this.ctx.vfx.burst(scorer === 'red' ? this.field.x + this.field.w : this.field.x, this.ball.y, col, 32, 320, 5);
    this.ctx.vfx.text(this.w / 2, this.field.y + this.field.h / 2, 'GOAL!', col, 48, 0.9);
    if (this.score[scorer] >= WIN_SCORE) return this.ctx.finish(scorer);
    this.goalPause = 0.95;
  },

  render(g, w, h) {
    const f = this.field;
    g.fillStyle = '#071c15';
    g.fillRect(0, 0, w, h);

    // Turf pitch
    g.save();
    g.beginPath();
    g.roundRect(f.x, f.y, f.w, f.h, 18);
    g.clip();
    const stripes = 10;
    const sw = f.w / stripes;
    for (let i = 0; i < stripes; i++) {
      g.fillStyle = i % 2 === 0 ? '#156b49' : '#11583c';
      g.fillRect(f.x + i * sw, f.y, sw + 1, f.h);
    }
    // Field markings
    g.strokeStyle = 'rgba(255,255,255,0.42)';
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(f.x + f.w / 2, f.y); g.lineTo(f.x + f.w / 2, f.y + f.h); g.stroke();
    g.beginPath(); g.arc(f.x + f.w / 2, f.y + f.h / 2, f.h * 0.17, 0, Math.PI * 2); g.stroke();
    g.strokeRect(f.x, f.y + f.h * 0.22, f.w * 0.14, f.h * 0.56);
    g.strokeRect(f.x + f.w * 0.86, f.y + f.h * 0.22, f.w * 0.14, f.h * 0.56);
    g.restore();

    // Pitch outline
    g.strokeStyle = 'rgba(255,255,255,0.65)';
    g.lineWidth = 4;
    g.beginPath();
    g.roundRect(f.x, f.y, f.w, f.h, 18);
    g.stroke();

    // Goal mouths
    const gTop = f.y + (f.h - f.goalH) / 2;
    g.fillStyle = 'rgba(255, 77, 109, 0.26)';
    g.fillRect(f.x - 16, gTop, 16, f.goalH);
    g.strokeStyle = '#ff4d6d'; g.lineWidth = 5;
    g.strokeRect(f.x - 16, gTop, 16, f.goalH);

    g.fillStyle = 'rgba(47, 128, 255, 0.26)';
    g.fillRect(f.x + f.w, gTop, 16, f.goalH);
    g.strokeStyle = '#2f80ff'; g.lineWidth = 5;
    g.strokeRect(f.x + f.w, gTop, 16, f.goalH);

    // Ball
    g.save();
    g.translate(this.ball.x, this.ball.y);
    g.rotate(this.ball.rot);
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(0, 0, f.br, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#0f172a'; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = '#0f172a';
    g.beginPath(); g.arc(0, 0, f.br * 0.36, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 5; i++) {
      const a = (Math.PI * 2 * i) / 5;
      g.beginPath(); g.arc(Math.cos(a) * f.br * 0.8, Math.sin(a) * f.br * 0.8, f.br * 0.16, 0, Math.PI * 2); g.fill();
    }
    g.restore();

    // Players
    for (const p of [this.red, this.blue]) {
      g.save();
      g.translate(p.x, p.y);
      if (p.cd <= 0) {
        g.strokeStyle = 'rgba(251,191,36,0.55)';
        g.lineWidth = 2.5;
        g.beginPath(); g.arc(0, 0, f.pr + 6, 0, Math.PI * 2); g.stroke();
      }
      g.shadowColor = p.color; g.shadowBlur = 14;
      g.fillStyle = p.color;
      g.beginPath(); g.arc(0, 0, f.pr, 0, Math.PI * 2); g.fill();
      g.lineWidth = 4; g.strokeStyle = '#ffffff'; g.stroke();
      g.shadowBlur = 0;
      g.fillStyle = p.dark;
      g.beginPath(); g.arc(0, 0, f.pr * 0.45, 0, Math.PI * 2); g.fill();
      g.restore();
    }
  },

  destroy() {},
};
