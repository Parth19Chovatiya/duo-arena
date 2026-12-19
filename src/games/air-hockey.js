// Air Hockey — First to 5 goals
const WIN_SCORE = 5;

export default {
  id: 'air-hockey',
  init(ctx) {
    this.ctx = ctx;
    this.score = { red: 0, blue: 0 };
    this.goalPause = 0;
    this.lastScorer = null;
    this.dragIds = { red: null, blue: null };
    this.trail = [];
    this.computeLayout(ctx.width, ctx.height);
    this.resetPositions('red');

    ctx.input.bind({
      pointerDown: (p) => {
        if (p.x < this.w / 2) {
          this.dragIds.red = p.id;
          this.movePaddleTarget('red', p.x, p.y);
        } else if (this.ctx.mode === '2p') {
          this.dragIds.blue = p.id;
          this.movePaddleTarget('blue', p.x, p.y);
        }
      },
      pointerMove: (p) => {
        if (p.hover) return;
        if (p.id === this.dragIds.red) this.movePaddleTarget('red', p.x, p.y);
        if (p.id === this.dragIds.blue && this.ctx.mode === '2p') this.movePaddleTarget('blue', p.x, p.y);
      },
      pointerUp: (p) => {
        if (p.id === this.dragIds.red) this.dragIds.red = null;
        if (p.id === this.dragIds.blue) this.dragIds.blue = null;
      },
    });
  },

  onResize(w, h) {
    this.computeLayout(w, h);
    this.clampPaddles();
  },

  computeLayout(w, h) {
    this.w = w;
    this.h = h;
    const padX = w < 560 ? 12 : Math.max(22, Math.min(54, w * 0.05));
    const padY = w < 560 ? 16 : Math.max(22, Math.min(46, h * 0.06));
    const maxW = w - padX * 2;
    const maxH = h - padY * 2 - 26;
    const aspect = 1.65;
    let rw = maxW;
    let rh = rw / aspect;
    if (rh > maxH) {
      rh = maxH;
      rw = rh * aspect;
    }
    this.rink = {
      x: (w - rw) / 2,
      y: (h - rh) / 2 - 6,
      w: rw,
      h: rh,
      goalH: rh * 0.42,
      pr: Math.max(12, Math.min(20, rh * 0.048)),
      mr: Math.max(20, Math.min(34, rh * 0.088)),
    };
  },

  resetPositions(serveSide = 'red') {
    const { x, y, w, h } = this.rink;
    this.red = { x: x + w * 0.18, y: y + h / 2, vx: 0, vy: 0, tx: null, ty: null };
    this.blue = { x: x + w * 0.82, y: y + h / 2, vx: 0, vy: 0, tx: null, ty: null };
    const serveOffset = serveSide === 'red' ? -w * 0.1 : w * 0.1;
    this.puck = { x: x + w / 2 + serveOffset, y: y + h / 2, vx: 0, vy: 0 };
    this.trail = [];
  },

  movePaddleTarget(side, px, py) {
    const r = this.rink;
    const p = side === 'red' ? this.red : this.blue;
    if (side === 'red') {
      p.tx = Math.max(r.x + r.mr, Math.min(r.x + r.w / 2 - r.mr, px));
    } else {
      p.tx = Math.max(r.x + r.w / 2 + r.mr, Math.min(r.x + r.w - r.mr, px));
    }
    p.ty = Math.max(r.y + r.mr, Math.min(r.y + r.h - r.mr, py));
  },

  clampPaddles() {
    const r = this.rink;
    if (!this.red || !this.blue) return;
    this.red.x = Math.max(r.x + r.mr, Math.min(r.x + r.w / 2 - r.mr, this.red.x));
    this.red.y = Math.max(r.y + r.mr, Math.min(r.y + r.h - r.mr, this.red.y));
    this.blue.x = Math.max(r.x + r.w / 2 + r.mr, Math.min(r.x + r.w - r.mr, this.blue.x));
    this.blue.y = Math.max(r.y + r.mr, Math.min(r.y + r.h - r.mr, this.blue.y));
  },

  update(dt, active) {
    if (!active) return;
    const r = this.rink;
    const inp = this.ctx.input;

    if (this.goalPause > 0) {
      this.goalPause -= dt;
      if (this.goalPause <= 0) {
        this.resetPositions(this.lastScorer === 'red' ? 'blue' : 'red');
      }
      return;
    }

    // Move Red (WASD, or Arrows too when vs AI, or touch drag)
    const is1P = this.ctx.mode === 'ai';
    const keySpd = r.w * 0.92;
    let rdx = (inp.isDown('KeyD') || (is1P && inp.isDown('ArrowRight')) ? 1 : 0)
            - (inp.isDown('KeyA') || (is1P && inp.isDown('ArrowLeft')) ? 1 : 0);
    let rdy = (inp.isDown('KeyS') || (is1P && inp.isDown('ArrowDown')) ? 1 : 0)
            - (inp.isDown('KeyW') || (is1P && inp.isDown('ArrowUp')) ? 1 : 0);
    this.stepPaddle(this.red, rdx, rdy, keySpd, dt, 'red');

    // Move Blue (2P Arrows/touch OR AI)
    if (this.ctx.mode === '2p') {
      let bdx = (inp.isDown('ArrowRight') ? 1 : 0) - (inp.isDown('ArrowLeft') ? 1 : 0);
      let bdy = (inp.isDown('ArrowDown') ? 1 : 0) - (inp.isDown('ArrowUp') ? 1 : 0);
      this.stepPaddle(this.blue, bdx, bdy, keySpd, dt, 'blue');
    } else {
      this.stepAI(dt);
    }

    // Puck physics (sub-stepped for crisp hits)
    const steps = 3;
    const sdt = dt / steps;
    const puck = this.puck;
    for (let s = 0; s < steps; s++) {
      puck.x += puck.vx * sdt;
      puck.y += puck.vy * sdt;

      const damp = Math.pow(0.992, sdt * 60);
      puck.vx *= damp;
      puck.vy *= damp;

      // Top/bottom walls
      if (puck.y - r.pr < r.y) {
        puck.y = r.y + r.pr;
        puck.vy = Math.abs(puck.vy) * 0.94;
        this.ctx.sound('wall');
        this.ctx.vfx.burst(puck.x, r.y, '#94a3b8', 5, 110, 2.5);
      } else if (puck.y + r.pr > r.y + r.h) {
        puck.y = r.y + r.h - r.pr;
        puck.vy = -Math.abs(puck.vy) * 0.94;
        this.ctx.sound('wall');
        this.ctx.vfx.burst(puck.x, r.y + r.h, '#94a3b8', 5, 110, 2.5);
      }

      const goalTop = r.y + (r.h - r.goalH) / 2;
      const goalBot = goalTop + r.goalH;
      const inGoal = puck.y > goalTop + r.pr * 0.2 && puck.y < goalBot - r.pr * 0.2;

      // Left wall / Red goal
      if (puck.x - r.pr < r.x) {
        if (inGoal) {
          this.onGoal('blue');
          return;
        }
        puck.x = r.x + r.pr;
        puck.vx = Math.abs(puck.vx) * 0.94;
        this.ctx.sound('wall');
      }
      // Right wall / Blue goal
      if (puck.x + r.pr > r.x + r.w) {
        if (inGoal) {
          this.onGoal('red');
          return;
        }
        puck.x = r.x + r.w - r.pr;
        puck.vx = -Math.abs(puck.vx) * 0.94;
        this.ctx.sound('wall');
      }

      this.collidePaddle(this.red, '#ff4d6d');
      this.collidePaddle(this.blue, '#2f80ff');
    }

    // Clamp max puck speed
    const spd = Math.hypot(puck.vx, puck.vy);
    const maxSpd = r.w * 1.65;
    if (spd > maxSpd) {
      puck.vx = (puck.vx / spd) * maxSpd;
      puck.vy = (puck.vy / spd) * maxSpd;
    }

    // Trail
    if (spd > 80) {
      this.trail.push({ x: puck.x, y: puck.y });
      if (this.trail.length > 12) this.trail.shift();
    } else if (this.trail.length > 0) {
      this.trail.shift();
    }
  },

  stepPaddle(p, dx, dy, keySpd, dt, side) {
    const prevX = p.x;
    const prevY = p.y;
    if (dx !== 0 || dy !== 0) {
      p.tx = null;
      p.ty = null;
      const len = Math.hypot(dx, dy);
      p.x += (dx / len) * keySpd * dt;
      p.y += (dy / len) * keySpd * dt;
    } else if (p.tx !== null && p.ty !== null) {
      const k = Math.min(1, dt * 22);
      p.x += (p.tx - p.x) * k;
      p.y += (p.ty - p.y) * k;
    }
    const r = this.rink;
    if (side === 'red') {
      p.x = Math.max(r.x + r.mr, Math.min(r.x + r.w / 2 - r.mr, p.x));
    } else {
      p.x = Math.max(r.x + r.w / 2 + r.mr, Math.min(r.x + r.w - r.mr, p.x));
    }
    p.y = Math.max(r.y + r.mr, Math.min(r.y + r.h - r.mr, p.y));
    p.vx = (p.x - prevX) / Math.max(0.001, dt);
    p.vy = (p.y - prevY) / Math.max(0.001, dt);
  },

  stepAI(dt) {
    const r = this.rink;
    const b = this.blue;
    const puck = this.puck;
    const diff = this.ctx.difficulty;
    const speedFactor = diff === 'easy' ? 0.48 : (diff === 'medium' ? 0.72 : 0.98);
    const maxSpd = r.w * 0.92 * speedFactor;

    let tx = r.x + r.w * 0.85;
    let ty = puck.y;

    const puckOnAISide = puck.x > r.x + r.w * 0.48;
    if (puckOnAISide) {
      // Attack puck toward left goal
      tx = puck.x + r.mr * 0.4;
      ty = puck.y;
    } else {
      // Guard goal with slight tracking
      const goalY = r.y + r.h / 2;
      ty = goalY + (puck.y - goalY) * (diff === 'easy' ? 0.45 : 0.78);
    }

    // Add tiny human error on Easy
    if (diff === 'easy') {
      ty += Math.sin(performance.now() * 0.003) * 28;
    }

    const prevX = b.x, prevY = b.y;
    const dx = tx - b.x;
    const dy = ty - b.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 2) {
      const move = Math.min(dist, maxSpd * dt);
      b.x += (dx / dist) * move;
      b.y += (dy / dist) * move;
    }
    b.x = Math.max(r.x + r.w / 2 + r.mr, Math.min(r.x + r.w - r.mr, b.x));
    b.y = Math.max(r.y + r.mr, Math.min(r.y + r.h - r.mr, b.y));
    b.vx = (b.x - prevX) / Math.max(0.001, dt);
    b.vy = (b.y - prevY) / Math.max(0.001, dt);
  },

  collidePaddle(pad, color) {
    const r = this.rink;
    const p = this.puck;
    const dx = p.x - pad.x;
    const dy = p.y - pad.y;
    const dist = Math.hypot(dx, dy);
    const minDist = r.pr + r.mr;
    if (dist < minDist && dist > 0.0001) {
      const nx = dx / dist;
      const ny = dy / dist;
      p.x = pad.x + nx * minDist;
      p.y = pad.y + ny * minDist;

      const relVx = p.vx - pad.vx;
      const relVy = p.vy - pad.vy;
      const vn = relVx * nx + relVy * ny;
      if (vn < 0) {
        const bounce = 1.12;
        p.vx -= (1 + bounce) * vn * nx;
        p.vy -= (1 + bounce) * vn * ny;
        p.vx += pad.vx * 0.45;
        p.vy += pad.vy * 0.45;

        // Guarantee lively minimum impulse
        const spd = Math.hypot(p.vx, p.vy);
        if (spd < r.w * 0.38) {
          p.vx = nx * r.w * 0.48;
          p.vy = ny * r.w * 0.48;
        }
        this.ctx.sound('hit');
        this.ctx.haptic(12);
        this.ctx.vfx.burst(pad.x + nx * r.mr, pad.y + ny * r.mr, color, 8, 160, 3);
        this.ctx.vfx.shake(4, 0.08);
      }
    }
  },

  onGoal(scorer) {
    this.score[scorer]++;
    this.lastScorer = scorer;
    this.ctx.setScore(this.score.red, this.score.blue);
    this.ctx.sound('score');
    this.ctx.haptic(30);
    const col = scorer === 'red' ? '#ff4d6d' : '#2f80ff';
    const gx = scorer === 'red' ? this.rink.x + this.rink.w : this.rink.x;
    this.ctx.vfx.burst(gx, this.puck.y, col, 32, 320, 5);
    this.ctx.vfx.ring(gx, this.puck.y, col, 110, 0.45);
    this.ctx.vfx.shake(11, 0.25);
    this.ctx.vfx.flash(col, 0.24);
    this.ctx.vfx.text(this.rink.x + this.rink.w / 2, this.rink.y + this.rink.h / 2, 'GOAL!', col, 48, 0.9);

    if (this.score[scorer] >= WIN_SCORE) {
      this.ctx.finish(scorer);
      return;
    }
    this.goalPause = 0.85;
  },

  render(g, w, h) {
    const r = this.rink;
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#091122');
    bg.addColorStop(1, '#101830');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Rink surface
    g.save();
    this.roundRect(g, r.x, r.y, r.w, r.h, 28);
    const surf = g.createLinearGradient(r.x, r.y, r.x + r.w, r.y);
    surf.addColorStop(0, '#13223f');
    surf.addColorStop(0.5, '#0f1c33');
    surf.addColorStop(1, '#102344');
    g.fillStyle = surf;
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = 'rgba(255,255,255,0.22)';
    g.stroke();
    g.clip();

    // Subtle zone tints
    g.fillStyle = 'rgba(255, 77, 109, 0.05)';
    g.fillRect(r.x, r.y, r.w / 2, r.h);
    g.fillStyle = 'rgba(47, 128, 255, 0.05)';
    g.fillRect(r.x + r.w / 2, r.y, r.w / 2, r.h);

    // Center markings
    g.strokeStyle = 'rgba(255,255,255,0.16)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(r.x + r.w / 2, r.y);
    g.lineTo(r.x + r.w / 2, r.y + r.h);
    g.stroke();

    g.beginPath();
    g.arc(r.x + r.w / 2, r.y + r.h / 2, Math.min(r.w, r.h) * 0.16, 0, Math.PI * 2);
    g.stroke();

    // Goal creases
    const gTop = r.y + (r.h - r.goalH) / 2;
    g.strokeStyle = 'rgba(255, 77, 109, 0.5)';
    g.beginPath();
    g.arc(r.x, r.y + r.h / 2, r.goalH / 2, -Math.PI / 2, Math.PI / 2);
    g.stroke();

    g.strokeStyle = 'rgba(47, 128, 255, 0.5)';
    g.beginPath();
    g.arc(r.x + r.w, r.y + r.h / 2, r.goalH / 2, Math.PI / 2, -Math.PI / 2);
    g.stroke();
    g.restore();

    // Goal posts glow
    g.lineWidth = 9;
    g.lineCap = 'round';
    g.strokeStyle = '#ff4d6d';
    g.beginPath();
    g.moveTo(r.x, gTop);
    g.lineTo(r.x, gTop + r.goalH);
    g.stroke();
    g.strokeStyle = '#2f80ff';
    g.beginPath();
    g.moveTo(r.x + r.w, gTop);
    g.lineTo(r.x + r.w, gTop + r.goalH);
    g.stroke();

    // Puck trail
    for (let i = 0; i < this.trail.length; i++) {
      const t = this.trail[i];
      const a = (i + 1) / this.trail.length;
      g.fillStyle = `rgba(251, 191, 36, ${a * 0.28})`;
      g.beginPath();
      g.arc(t.x, t.y, r.pr * (0.45 + a * 0.5), 0, Math.PI * 2);
      g.fill();
    }

    // Puck
    g.save();
    g.shadowColor = 'rgba(251, 191, 36, 0.7)';
    g.shadowBlur = 16;
    g.fillStyle = '#fbbf24';
    g.beginPath();
    g.arc(this.puck.x, this.puck.y, r.pr, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = '#fffbeb';
    g.stroke();
    g.restore();

    // Mallets
    this.drawMallet(g, this.red.x, this.red.y, r.mr, '#ff4d6d', '#9f1239');
    this.drawMallet(g, this.blue.x, this.blue.y, r.mr, '#2f80ff', '#1e3a8a');
  },

  drawMallet(g, x, y, mr, color, dark) {
    g.save();
    g.shadowColor = color;
    g.shadowBlur = 18;
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, mr, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = '#ffffff';
    g.stroke();
    g.shadowBlur = 0;
    g.fillStyle = dark;
    g.beginPath();
    g.arc(x, y, mr * 0.56, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(x, y, mr * 0.26, 0, Math.PI * 2);
    g.fill();
    g.restore();
  },

  roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  },

  destroy() {},
};
