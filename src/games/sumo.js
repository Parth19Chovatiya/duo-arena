// Sumo Clash — Best of 3 (first to 2 ring-outs)
const WIN_ROUNDS = 2;

export default {
  id: 'sumo',
  init(ctx) {
    this.ctx = ctx;
    this.score = { red: 0, blue: 0 };
    this.roundPause = 0;
    this.drags = { red: null, blue: null };
    this.computeLayout(ctx.width, ctx.height);
    this.resetRound();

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
          const dist = Math.hypot(p.x - this.drags.red.sx, p.y - this.drags.red.sy);
          if (dist < 18) this.tryDash(this.red, this.blue);
          this.drags.red = null;
        }
        if (this.drags.blue?.id === p.id) {
          const dist = Math.hypot(p.x - this.drags.blue.sx, p.y - this.drags.blue.sy);
          if (dist < 18) this.tryDash(this.blue, this.red);
          this.drags.blue = null;
        }
      },
      keyDown: (code) => {
        if (!this.ctx.isActive() || this.roundPause > 0) return;
        if (code === 'Space' || (this.ctx.mode === 'ai' && code === 'Enter')) this.tryDash(this.red, this.blue);
        if (code === 'Enter' && this.ctx.mode === '2p') this.tryDash(this.blue, this.red);
      },
    });

    ctx.setTouchControls?.({
      left: [{ kind: 'btn', label: 'DASH', code: 'Space', color: 'red', action: true }],
      right: ctx.mode === '2p' ? [{ kind: 'btn', label: 'DASH', code: 'Enter', color: 'blue', action: true }] : [],
    });
  },

  onResize(w, h) {
    this.computeLayout(w, h);
  },

  computeLayout(w, h) {
    this.w = w;
    this.h = h;
    this.cx = w / 2;
    this.cy = h / 2 - 4;
    this.maxR = Math.min(w, h) * 0.4;
    this.pr = Math.max(20, this.maxR * 0.14);
  },

  resetRound() {
    this.ringR = this.maxR;
    this.minR = this.pr * 2.5;
    this.elapsed = 0;
    const offset = this.maxR * 0.46;
    this.red = { x: this.cx - offset, y: this.cy, vx: 0, vy: 0, ang: 0, cd: 0, color: '#ff4d6d', dark: '#9f1239' };
    this.blue = { x: this.cx + offset, y: this.cy, vx: 0, vy: 0, ang: Math.PI, cd: 0, color: '#2f80ff', dark: '#1e3a8a' };
  },

  tryDash(p, other) {
    if (p.cd > 0) return;
    let dx = p.vx, dy = p.vy;
    if (Math.hypot(dx, dy) < 25) {
      dx = other.x - p.x;
      dy = other.y - p.y;
    }
    const len = Math.max(1, Math.hypot(dx, dy));
    const dashForce = this.maxR * 2.75;
    p.vx += (dx / len) * dashForce;
    p.vy += (dy / len) * dashForce;
    p.ang = Math.atan2(dy, dx);
    p.cd = 1.05;
    this.ctx.sound('dash');
    this.ctx.haptic(14);
    this.ctx.vfx.ring(p.x, p.y, p.color, this.pr * 2.2, 0.25);
    this.ctx.vfx.burst(p.x, p.y, p.color, 8, 130, 3);
  },

  update(dt, active) {
    if (!active) return;

    if (this.roundPause > 0) {
      this.roundPause -= dt;
      if (this.roundPause <= 0) this.resetRound();
      return;
    }

    this.elapsed += dt;
    // Shrink ring slowly over time
    if (this.ringR > this.minR) {
      this.ringR = Math.max(this.minR, this.ringR - dt * (this.maxR * 0.022));
    }

    const inp = this.ctx.input;
    const accel = this.maxR * 3.8;

    // Red input (WASD, or Arrows too when vs AI, or drag)
    const is1P = this.ctx.mode === 'ai';
    let rx = (inp.isDown('KeyD') || (is1P && inp.isDown('ArrowRight')) ? 1 : 0)
           - (inp.isDown('KeyA') || (is1P && inp.isDown('ArrowLeft')) ? 1 : 0);
    let ry = (inp.isDown('KeyS') || (is1P && inp.isDown('ArrowDown')) ? 1 : 0)
           - (inp.isDown('KeyW') || (is1P && inp.isDown('ArrowUp')) ? 1 : 0);
    if (rx === 0 && ry === 0 && this.drags.red) {
      rx = this.drags.red.x - this.drags.red.sx;
      ry = this.drags.red.y - this.drags.red.sy;
      if (Math.hypot(rx, ry) < 8) { rx = 0; ry = 0; }
    }
    this.applyControl(this.red, rx, ry, accel, dt);

    // Blue input or AI
    if (this.ctx.mode === '2p') {
      let bx = (inp.isDown('ArrowRight') ? 1 : 0) - (inp.isDown('ArrowLeft') ? 1 : 0);
      let by = (inp.isDown('ArrowDown') ? 1 : 0) - (inp.isDown('ArrowUp') ? 1 : 0);
      if (bx === 0 && by === 0 && this.drags.blue) {
        bx = this.drags.blue.x - this.drags.blue.sx;
        by = this.drags.blue.y - this.drags.blue.sy;
        if (Math.hypot(bx, by) < 8) { bx = 0; by = 0; }
      }
      this.applyControl(this.blue, bx, by, accel, dt);
    } else {
      this.stepAI(accel, dt);
    }

    // Integrate physics
    for (const p of [this.red, this.blue]) {
      p.cd = Math.max(0, p.cd - dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const damp = Math.pow(0.91, dt * 60);
      p.vx *= damp;
      p.vy *= damp;
    }

    // Sumo body collision
    const dx = this.blue.x - this.red.x;
    const dy = this.blue.y - this.red.y;
    const dist = Math.hypot(dx, dy);
    const minDist = this.pr * 2;
    if (dist < minDist && dist > 0.001) {
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = (minDist - dist) * 0.5;
      this.red.x -= nx * overlap;
      this.red.y -= ny * overlap;
      this.blue.x += nx * overlap;
      this.blue.y += ny * overlap;

      const rvx = this.blue.vx - this.red.vx;
      const rvy = this.blue.vy - this.red.vy;
      const vn = rvx * nx + rvy * ny;
      if (vn < 0) {
        const imp = -vn * 1.38 + this.maxR * 0.3;
        this.red.vx -= nx * imp;
        this.red.vy -= ny * imp;
        this.blue.vx += nx * imp;
        this.blue.vy += ny * imp;
        const mx = (this.red.x + this.blue.x) / 2;
        const my = (this.red.y + this.blue.y) / 2;
        this.ctx.sound('hit');
        this.ctx.haptic(16);
        this.ctx.vfx.burst(mx, my, '#fbbf24', 12, 200, 3.5);
        this.ctx.vfx.shake(7, 0.14);
      }
    }

    // Check ring-out
    const redDist = Math.hypot(this.red.x - this.cx, this.red.y - this.cy);
    const blueDist = Math.hypot(this.blue.x - this.cx, this.blue.y - this.cy);
    if (redDist > this.ringR + this.pr * 0.45) {
      this.winRound('blue', this.red);
    } else if (blueDist > this.ringR + this.pr * 0.45) {
      this.winRound('red', this.blue);
    }
  },

  applyControl(p, dx, dy, accel, dt) {
    const len = Math.hypot(dx, dy);
    if (len > 0.01) {
      const nx = dx / len, ny = dy / len;
      p.vx += nx * accel * dt;
      p.vy += ny * accel * dt;
      p.ang = Math.atan2(ny, nx);
    }
  },

  stepAI(accel, dt) {
    const b = this.blue;
    const r = this.red;
    const diff = this.ctx.difficulty;
    const aiScale = diff === 'easy' ? 0.62 : (diff === 'medium' ? 0.82 : 1.0);
    const distFromCenter = Math.hypot(b.x - this.cx, b.y - this.cy);

    let tx = r.x;
    let ty = r.y;
    // Recover toward center if near edge
    if (distFromCenter > this.ringR * 0.72) {
      tx = this.cx;
      ty = this.cy;
    }
    this.applyControl(b, tx - b.x, ty - b.y, accel * aiScale, dt);

    const dToRed = Math.hypot(r.x - b.x, r.y - b.y);
    const dashChance = diff === 'easy' ? 0.01 : (diff === 'medium' ? 0.03 : 0.06);
    if (b.cd <= 0 && dToRed < this.ringR * 0.85 && Math.random() < dashChance) {
      this.tryDash(b, r);
    }
  },

  winRound(winner, loser) {
    this.score[winner]++;
    this.ctx.setScore(this.score.red, this.score.blue);
    this.ctx.sound('boom');
    this.ctx.haptic(34);
    const col = winner === 'red' ? '#ff4d6d' : '#2f80ff';
    this.ctx.vfx.burst(loser.x, loser.y, loser.color, 26, 280, 5);
    this.ctx.vfx.ring(loser.x, loser.y, col, 90, 0.4);
    this.ctx.vfx.shake(12, 0.25);
    this.ctx.vfx.text(this.cx, this.cy, 'RING OUT!', col, 40, 0.85);
    if (this.score[winner] >= WIN_ROUNDS) {
      this.ctx.finish(winner);
      return;
    }
    this.roundPause = 0.9;
  },

  render(g, w, h) {
    const bg = g.createRadialGradient(this.cx, this.cy, this.ringR * 0.2, this.cx, this.cy, Math.max(w, h) * 0.75);
    bg.addColorStop(0, '#1e293b');
    bg.addColorStop(1, '#070c18');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Outer danger pulse ring
    g.save();
    g.strokeStyle = 'rgba(255, 77, 109, 0.28)';
    g.lineWidth = 3;
    g.setLineDash([8, 10]);
    g.beginPath();
    g.arc(this.cx, this.cy, this.maxR, 0, Math.PI * 2);
    g.stroke();
    g.restore();

    // Dohyo ring
    g.save();
    const ringGrad = g.createRadialGradient(this.cx, this.cy, this.ringR * 0.1, this.cx, this.cy, this.ringR);
    ringGrad.addColorStop(0, '#334155');
    ringGrad.addColorStop(0.82, '#1e293b');
    ringGrad.addColorStop(1, '#0f172a');
    g.fillStyle = ringGrad;
    g.beginPath();
    g.arc(this.cx, this.cy, this.ringR, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 10;
    g.strokeStyle = '#fbbf24';
    g.stroke();

    // Inner ring markings
    g.strokeStyle = 'rgba(255,255,255,0.12)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(this.cx, this.cy, this.ringR * 0.52, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.moveTo(this.cx - this.ringR * 0.12, this.cy - this.ringR * 0.28);
    g.lineTo(this.cx - this.ringR * 0.12, this.cy + this.ringR * 0.28);
    g.moveTo(this.cx + this.ringR * 0.12, this.cy - this.ringR * 0.28);
    g.lineTo(this.cx + this.ringR * 0.12, this.cy + this.ringR * 0.28);
    g.stroke();
    g.restore();

    // Draw players
    this.drawSumo(g, this.red);
    this.drawSumo(g, this.blue);

    // Draw active drag indicator
    for (const d of [this.drags.red, this.drags.blue]) {
      if (!d) continue;
      g.strokeStyle = 'rgba(255,255,255,0.35)';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(d.sx, d.sy);
      g.lineTo(d.x, d.y);
      g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.45)';
      g.beginPath();
      g.arc(d.x, d.y, 10, 0, Math.PI * 2);
      g.fill();
    }
  },

  drawSumo(g, p) {
    g.save();
    g.translate(p.x, p.y);
    // Dash cooldown ring
    if (p.cd > 0) {
      g.strokeStyle = 'rgba(255,255,255,0.3)';
      g.lineWidth = 4;
      g.beginPath();
      g.arc(0, 0, this.pr + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - p.cd / 1.05));
      g.stroke();
    } else {
      g.strokeStyle = '#fbbf24';
      g.lineWidth = 2.5;
      g.globalAlpha = 0.5;
      g.beginPath();
      g.arc(0, 0, this.pr + 7, 0, Math.PI * 2);
      g.stroke();
      g.globalAlpha = 1;
    }

    g.rotate(p.ang);
    g.shadowColor = p.color;
    g.shadowBlur = 16;
    g.fillStyle = p.color;
    g.beginPath();
    g.arc(0, 0, this.pr, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = '#ffffff';
    g.stroke();
    g.shadowBlur = 0;

    // Headband / eyes
    g.fillStyle = p.dark;
    g.beginPath();
    g.arc(0, 0, this.pr * 0.58, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(this.pr * 0.42, -this.pr * 0.24, this.pr * 0.14, 0, Math.PI * 2);
    g.arc(this.pr * 0.42, this.pr * 0.24, this.pr * 0.14, 0, Math.PI * 2);
    g.fill();
    g.restore();
  },

  destroy() {},
};
