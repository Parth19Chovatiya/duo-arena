// Pong Pulse — First to 5 points
const WIN_SCORE = 5;

export default {
  id: 'pong',
  init(ctx) {
    this.ctx = ctx;
    this.score = { red: 0, blue: 0 };
    this.dragIds = { red: null, blue: null };
    this.pause = 0;
    this.trail = [];
    this.computeLayout(ctx.width, ctx.height);
    this.resetBall(Math.random() < 0.5 ? 1 : -1);

    ctx.input.bind({
      pointerDown: (p) => {
        if (p.x < this.w / 2) {
          this.dragIds.red = p.id;
          this.red.ty = p.y;
        } else if (this.ctx.mode === '2p') {
          this.dragIds.blue = p.id;
          this.blue.ty = p.y;
        }
      },
      pointerMove: (p) => {
        if (p.hover) return;
        if (p.id === this.dragIds.red) this.red.ty = p.y;
        if (p.id === this.dragIds.blue && this.ctx.mode === '2p') this.blue.ty = p.y;
      },
      pointerUp: (p) => {
        if (p.id === this.dragIds.red) this.dragIds.red = null;
        if (p.id === this.dragIds.blue) this.dragIds.blue = null;
      },
    });
  },

  onResize(w, h) {
    this.computeLayout(w, h);
  },

  computeLayout(w, h) {
    this.w = w;
    this.h = h;
    const marginX = w < 560 ? 12 : Math.max(24, w * 0.055);
    const marginY = w < 560 ? 20 : 26;
    this.field = {
      x: marginX,
      y: marginY,
      w: w - marginX * 2,
      h: h - marginY * 2 - 22,
      pw: Math.max(12, Math.min(18, w * 0.02)),
      ph: Math.max(76, Math.min(130, h * 0.24)),
      br: Math.max(9, Math.min(14, h * 0.026)),
    };
    if (!this.red) {
      this.red = { y: this.field.y + this.field.h / 2, ty: null, vy: 0 };
      this.blue = { y: this.field.y + this.field.h / 2, ty: null, vy: 0 };
    }
  },

  resetBall(dir = 1) {
    const f = this.field;
    const spd = Math.max(300, f.w * 0.48);
    const ang = (Math.random() - 0.5) * 0.65;
    this.ball = {
      x: f.x + f.w / 2,
      y: f.y + f.h / 2,
      vx: Math.cos(ang) * spd * dir,
      vy: Math.sin(ang) * spd,
      spd,
    };
    this.trail = [];
  },

  update(dt, active) {
    if (!active) return;
    const f = this.field;
    const inp = this.ctx.input;
    const padSpd = f.h * 1.15;

    // Red paddle (WASD, or Arrows too when vs AI, or touch drag)
    const is1P = this.ctx.mode === 'ai';
    const rPrev = this.red.y;
    const rDir = (inp.isDown('KeyS') || (is1P && inp.isDown('ArrowDown')) ? 1 : 0)
               - (inp.isDown('KeyW') || (is1P && inp.isDown('ArrowUp')) ? 1 : 0);
    if (rDir !== 0) {
      this.red.ty = null;
      this.red.y += rDir * padSpd * dt;
    } else if (this.red.ty !== null) {
      this.red.y += (this.red.ty - this.red.y) * Math.min(1, dt * 18);
    }
    this.red.y = Math.max(f.y + f.ph / 2, Math.min(f.y + f.h - f.ph / 2, this.red.y));
    this.red.vy = (this.red.y - rPrev) / Math.max(0.001, dt);

    // Blue paddle
    const bPrev = this.blue.y;
    if (this.ctx.mode === '2p') {
      const bDir = (inp.isDown('ArrowDown') ? 1 : 0) - (inp.isDown('ArrowUp') ? 1 : 0);
      if (bDir !== 0) {
        this.blue.ty = null;
        this.blue.y += bDir * padSpd * dt;
      } else if (this.blue.ty !== null) {
        this.blue.y += (this.blue.ty - this.blue.y) * Math.min(1, dt * 18);
      }
    } else {
      const diff = this.ctx.difficulty;
      const aiFactor = diff === 'easy' ? 0.56 : (diff === 'medium' ? 0.78 : 1.05);
      const target = this.ball.vx > 0
        ? this.ball.y + (diff === 'easy' ? Math.sin(performance.now() * 0.003) * 34 : 0)
        : f.y + f.h / 2;
      const d = target - this.blue.y;
      const step = Math.min(Math.abs(d), padSpd * aiFactor * dt);
      this.blue.y += Math.sign(d) * step;
    }
    this.blue.y = Math.max(f.y + f.ph / 2, Math.min(f.y + f.h - f.ph / 2, this.blue.y));
    this.blue.vy = (this.blue.y - bPrev) / Math.max(0.001, dt);

    if (this.pause > 0) {
      this.pause -= dt;
      if (this.pause <= 0) this.resetBall(this.lastScorer === 'red' ? -1 : 1);
      return;
    }

    const b = this.ball;
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    // Top / Bottom bounce
    if (b.y - f.br < f.y) {
      b.y = f.y + f.br;
      b.vy = Math.abs(b.vy);
      this.ctx.sound('wall');
      this.ctx.vfx.burst(b.x, f.y, '#e2e8f0', 5, 120, 2.5);
    } else if (b.y + f.br > f.y + f.h) {
      b.y = f.y + f.h - f.br;
      b.vy = -Math.abs(b.vy);
      this.ctx.sound('wall');
      this.ctx.vfx.burst(b.x, f.y + f.h, '#e2e8f0', 5, 120, 2.5);
    }

    // Left paddle collision
    const rx = f.x + 18;
    if (b.vx < 0 && b.x - f.br <= rx + f.pw && b.x + f.br >= rx && Math.abs(b.y - this.red.y) <= f.ph / 2 + f.br) {
      const rel = (b.y - this.red.y) / (f.ph / 2);
      b.spd = Math.min(f.w * 1.15, b.spd * 1.07);
      const ang = rel * 0.92;
      b.vx = Math.cos(ang) * b.spd;
      b.vy = Math.sin(ang) * b.spd + this.red.vy * 0.14;
      b.x = rx + f.pw + f.br;
      this.ctx.sound('hit');
      this.ctx.haptic(10);
      this.ctx.vfx.burst(b.x, b.y, '#ff4d6d', 10, 170, 3);
      this.ctx.vfx.ring(b.x, b.y, '#ff4d6d', 46, 0.25);
    }

    // Right paddle collision
    const bx = f.x + f.w - 18 - f.pw;
    if (b.vx > 0 && b.x + f.br >= bx && b.x - f.br <= bx + f.pw && Math.abs(b.y - this.blue.y) <= f.ph / 2 + f.br) {
      const rel = (b.y - this.blue.y) / (f.ph / 2);
      b.spd = Math.min(f.w * 1.15, b.spd * 1.07);
      const ang = rel * 0.92;
      b.vx = -Math.cos(ang) * b.spd;
      b.vy = Math.sin(ang) * b.spd + this.blue.vy * 0.14;
      b.x = bx - f.br;
      this.ctx.sound('hit');
      this.ctx.haptic(10);
      this.ctx.vfx.burst(b.x, b.y, '#2f80ff', 10, 170, 3);
      this.ctx.vfx.ring(b.x, b.y, '#2f80ff', 46, 0.25);
    }

    // Score
    if (b.x < f.x - f.br) {
      this.scorePoint('blue');
    } else if (b.x > f.x + f.w + f.br) {
      this.scorePoint('red');
    }

    this.trail.push({ x: b.x, y: b.y });
    if (this.trail.length > 14) this.trail.shift();
  },

  scorePoint(player) {
    this.score[player]++;
    this.lastScorer = player;
    this.ctx.setScore(this.score.red, this.score.blue);
    this.ctx.sound('score');
    this.ctx.haptic(28);
    const col = player === 'red' ? '#ff4d6d' : '#2f80ff';
    this.ctx.vfx.flash(col, 0.2);
    this.ctx.vfx.shake(8, 0.2);
    this.ctx.vfx.text(this.field.x + this.field.w / 2, this.field.y + this.field.h / 2, '+1 POINT', col, 40, 0.75);
    if (this.score[player] >= WIN_SCORE) {
      this.ctx.finish(player);
      return;
    }
    this.pause = 0.7;
  },

  render(g, w, h) {
    const f = this.field;
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0a0f22');
    bg.addColorStop(1, '#1a1033');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Arena box
    g.fillStyle = 'rgba(15, 23, 42, 0.72)';
    g.fillRect(f.x, f.y, f.w, f.h);
    g.strokeStyle = 'rgba(255,255,255,0.2)';
    g.lineWidth = 3;
    g.strokeRect(f.x, f.y, f.w, f.h);

    // Center dashed net
    g.save();
    g.strokeStyle = 'rgba(255,255,255,0.16)';
    g.lineWidth = 4;
    g.setLineDash([12, 12]);
    g.beginPath();
    g.moveTo(f.x + f.w / 2, f.y + 8);
    g.lineTo(f.x + f.w / 2, f.y + f.h - 8);
    g.stroke();
    g.restore();

    // Ball trail
    for (let i = 0; i < this.trail.length; i++) {
      const t = this.trail[i];
      const a = (i + 1) / this.trail.length;
      g.fillStyle = `rgba(251, 191, 36, ${a * 0.3})`;
      g.beginPath();
      g.arc(t.x, t.y, f.br * a * 0.95, 0, Math.PI * 2);
      g.fill();
    }

    // Ball
    if (this.pause <= 0) {
      g.save();
      g.shadowColor = '#fbbf24';
      g.shadowBlur = 18;
      g.fillStyle = '#fbbf24';
      g.beginPath();
      g.arc(this.ball.x, this.ball.y, f.br, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fffbeb';
      g.beginPath();
      g.arc(this.ball.x - 2, this.ball.y - 2, f.br * 0.4, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    // Paddles
    this.drawPaddle(g, f.x + 18, this.red.y - f.ph / 2, f.pw, f.ph, '#ff4d6d');
    this.drawPaddle(g, f.x + f.w - 18 - f.pw, this.blue.y - f.ph / 2, f.pw, f.ph, '#2f80ff');
  },

  drawPaddle(g, x, y, w, h, color) {
    g.save();
    g.shadowColor = color;
    g.shadowBlur = 18;
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(x, y, w, h, w / 2);
    g.fill();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 2.5;
    g.stroke();
    g.restore();
  },

  destroy() {},
};
