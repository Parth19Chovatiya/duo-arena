// Beach Volley — Side-view jumping slime volleyball! First to 5 points.
const WIN_SCORE = 5;

export default {
  id: 'volley',
  init(ctx) {
    this.ctx = ctx;
    this.score = { red: 0, blue: 0 };
    this.pointPause = 0;
    this.computeLayout(ctx.width, ctx.height);
    this.resetPoint('red');

    ctx.input.bind({
      pointerDown: (p) => {
        if (!this.ctx.isActive()) return;
        if (p.x < this.w / 2) {
          this.red.tx = p.x;
          if (p.y < this.groundY - 70) this.jump(this.red);
        } else if (this.ctx.mode === '2p') {
          this.blue.tx = p.x;
          if (p.y < this.groundY - 70) this.jump(this.blue);
        }
      },
      pointerMove: (p) => {
        if (p.hover) return;
        if (p.x < this.w / 2) this.red.tx = p.x;
        else if (this.ctx.mode === '2p') this.blue.tx = p.x;
      },
      pointerUp: (p) => {
        if (p.x < this.w / 2) this.red.tx = null;
        else this.blue.tx = null;
      },
      keyDown: (code) => {
        if (!this.ctx.isActive() || this.pointPause > 0) return;
        if (code === 'KeyW' || code === 'Space' || (this.ctx.mode === 'ai' && (code === 'ArrowUp' || code === 'Enter'))) {
          this.jump(this.red);
        }
        if ((code === 'ArrowUp' || code === 'Enter') && this.ctx.mode === '2p') this.jump(this.blue);
      },
    });

    ctx.setTouchControls?.({
      left: [{
        kind: 'row',
        buttons: [
          { label: '◀', code: 'KeyA', color: 'red' },
          { label: '▶', code: 'KeyD', color: 'red' },
          { label: 'JUMP', code: 'KeyW', color: 'red', action: true },
        ],
      }],
      right: ctx.mode === '2p' ? [{
        kind: 'row',
        buttons: [
          { label: 'JUMP', code: 'ArrowUp', color: 'blue', action: true },
          { label: '◀', code: 'ArrowLeft', color: 'blue' },
          { label: '▶', code: 'ArrowRight', color: 'blue' },
        ],
      }] : [],
    });
  },

  onResize(w, h) {
    this.computeLayout(w, h);
  },

  computeLayout(w, h) {
    this.w = w;
    this.h = h;
    this.groundY = h - 78;
    this.netH = Math.min(165, h * 0.25);
    this.netW = 14;
    this.pr = Math.max(26, Math.min(38, w * 0.04));
    this.br = Math.max(15, Math.min(22, w * 0.022));
  },

  resetPoint(serve = 'red') {
    this.red = { x: this.w * 0.24, y: this.groundY, vx: 0, vy: 0, tx: null, color: '#ff4d6d' };
    this.blue = { x: this.w * 0.76, y: this.groundY, vx: 0, vy: 0, tx: null, color: '#2f80ff' };
    this.ball = {
      x: serve === 'red' ? this.w * 0.24 : this.w * 0.76,
      y: this.groundY - 220,
      vx: 0,
      vy: 0,
    };
  },

  jump(p) {
    if (p.y >= this.groundY - 2) {
      p.vy = -560;
      this.ctx.sound('dash');
    }
  },

  update(dt, active) {
    if (!active) return;
    if (this.pointPause > 0) {
      this.pointPause -= dt;
      if (this.pointPause <= 0) {
        if (this.score.red >= WIN_SCORE) return this.ctx.finish('red');
        if (this.score.blue >= WIN_SCORE) return this.ctx.finish('blue');
        this.resetPoint(this.lastScorer);
      }
      return;
    }

    const inp = this.ctx.input;
    const spd = Math.min(440, this.w * 0.44);
    const grav = 1450;

    // Red movement (A/D, or Arrows too when vs AI, or touch)
    const is1P = this.ctx.mode === 'ai';
    let rDir = (inp.isDown('KeyD') || (is1P && inp.isDown('ArrowRight')) ? 1 : 0)
             - (inp.isDown('KeyA') || (is1P && inp.isDown('ArrowLeft')) ? 1 : 0);
    if (rDir) { this.red.tx = null; this.red.vx = rDir * spd; }
    else if (this.red.tx !== null) this.red.vx = (this.red.tx - this.red.x) * 8;
    else this.red.vx *= Math.pow(0.75, dt * 60);

    // Blue or AI
    if (this.ctx.mode === '2p') {
      let bDir = (inp.isDown('ArrowRight') ? 1 : 0) - (inp.isDown('ArrowLeft') ? 1 : 0);
      if (bDir) { this.blue.tx = null; this.blue.vx = bDir * spd; }
      else if (this.blue.tx !== null) this.blue.vx = (this.blue.tx - this.blue.x) * 8;
      else this.blue.vx *= Math.pow(0.75, dt * 60);
    } else {
      const diff = this.ctx.difficulty;
      const aiSpd = spd * (diff === 'easy' ? 0.56 : (diff === 'medium' ? 0.78 : 0.98));
      const targetX = this.ball.x > this.w / 2 - 20 ? this.ball.x + 12 : this.w * 0.76;
      const d = targetX - this.blue.x;
      this.blue.vx = Math.max(-aiSpd, Math.min(aiSpd, d * 5));
      if (this.ball.x > this.w / 2 && Math.abs(this.ball.x - this.blue.x) < 55 && this.ball.y > this.groundY - 190 && this.ball.vy > -120) {
        this.jump(this.blue);
      }
    }

    // Integrate players
    for (const [side, p] of [['red', this.red], ['blue', this.blue]]) {
      p.vy += grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y > this.groundY) { p.y = this.groundY; p.vy = 0; }
      if (side === 'red') p.x = Math.max(this.pr, Math.min(this.w / 2 - this.netW / 2 - this.pr, p.x));
      else p.x = Math.max(this.w / 2 + this.netW / 2 + this.pr, Math.min(this.w - this.pr, p.x));
    }

    // Ball physics
    const b = this.ball;
    b.vy += 860 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    if (b.x - this.br < 0) { b.x = this.br; b.vx = Math.abs(b.vx) * 0.85; this.ctx.sound('wall'); }
    if (b.x + this.br > this.w) { b.x = this.w - this.br; b.vx = -Math.abs(b.vx) * 0.85; this.ctx.sound('wall'); }
    if (b.y - this.br < 0) { b.y = this.br; b.vy = Math.abs(b.vy) * 0.7; }

    // Center net collision
    const nx0 = this.w / 2 - this.netW / 2;
    const ny0 = this.groundY - this.netH;
    const cx = Math.max(nx0, Math.min(b.x, nx0 + this.netW));
    const cy = Math.max(ny0, Math.min(b.y, this.groundY));
    const ndx = b.x - cx, ndy = b.y - cy;
    const nd = Math.hypot(ndx, ndy);
    if (nd < this.br && nd > 0.001) {
      const ux = ndx / nd, uy = ndy / nd;
      b.x = cx + ux * this.br;
      b.y = cy + uy * this.br;
      const vn = b.vx * ux + b.vy * uy;
      if (vn < 0) {
        b.vx -= 1.8 * vn * ux;
        b.vy -= 1.8 * vn * uy;
      }
      this.ctx.sound('wall');
    }

    // Semi-circle slime player hit
    for (const p of [this.red, this.blue]) {
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist < this.pr + this.br && dist > 0.001 && b.y <= p.y + 8) {
        const ux = dx / dist, uy = Math.min(-0.35, dy / dist);
        const ul = Math.hypot(ux, uy);
        const spdOut = 590;
        b.x = p.x + (ux / ul) * (this.pr + this.br + 1);
        b.y = p.y + (uy / ul) * (this.pr + this.br + 1);
        b.vx = (ux / ul) * spdOut + p.vx * 0.35;
        b.vy = (uy / ul) * spdOut + p.vy * 0.25;
        this.ctx.sound('hit');
        this.ctx.haptic(10);
        this.ctx.vfx.burst(b.x, b.y, p.color, 8, 130, 3);
      }
    }

    // Ground hit = point!
    if (b.y + this.br >= this.groundY) {
      const scorer = b.x < this.w / 2 ? 'blue' : 'red';
      this.score[scorer]++;
      this.lastScorer = scorer;
      this.ctx.setScore(this.score.red, this.score.blue);
      this.ctx.sound('score');
      this.ctx.haptic(28);
      const col = scorer === 'red' ? '#ff4d6d' : '#2f80ff';
      this.ctx.vfx.burst(b.x, this.groundY, col, 22, 220, 4);
      this.ctx.vfx.shake(8, 0.2);
      this.ctx.vfx.text(this.w / 2, this.h * 0.34, scorer === 'red' ? 'RED POINT!' : (this.ctx.mode === 'ai' ? 'AI POINT!' : 'BLUE POINT!'), col, 36, 0.85);
      this.pointPause = 0.9;
    }
  },

  render(g, w, h) {
    // Sunset beach sky
    const sky = g.createLinearGradient(0, 0, 0, this.groundY);
    sky.addColorStop(0, '#0f172a');
    sky.addColorStop(0.55, '#1e3a5f');
    sky.addColorStop(1, '#3b2b52');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, this.groundY);

    // Sun glow
    g.fillStyle = 'rgba(251, 191, 36, 0.2)';
    g.beginPath(); g.arc(w / 2, this.groundY - 24, 96, Math.PI, 0); g.fill();
    g.fillStyle = '#fbbf24';
    g.beginPath(); g.arc(w / 2, this.groundY - 12, 46, Math.PI, 0); g.fill();

    // Sand floor
    const sand = g.createLinearGradient(0, this.groundY, 0, h);
    sand.addColorStop(0, '#c29b4d');
    sand.addColorStop(1, '#7c5d29');
    g.fillStyle = sand;
    g.fillRect(0, this.groundY, w, h - this.groundY);

    // Net
    g.fillStyle = '#f8fafc';
    g.beginPath();
    g.roundRect(w / 2 - this.netW / 2, this.groundY - this.netH, this.netW, this.netH, 6);
    g.fill();

    // Slime players
    for (const p of [this.red, this.blue]) {
      g.save();
      g.fillStyle = p.color;
      g.shadowColor = p.color;
      g.shadowBlur = 14;
      g.beginPath();
      g.arc(p.x, p.y, this.pr, Math.PI, 0);
      g.closePath();
      g.fill();
      g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke();
      g.shadowBlur = 0;
      const eyeX = p === this.red ? this.pr * 0.35 : -this.pr * 0.35;
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(p.x + eyeX, p.y - this.pr * 0.42, 6, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#0f172a';
      g.beginPath(); g.arc(p.x + eyeX + (p === this.red ? 2 : -2), p.y - this.pr * 0.42, 3, 0, Math.PI * 2); g.fill();
      g.restore();
    }

    // Volleyball
    g.save();
    g.fillStyle = '#fffbeb';
    g.shadowColor = '#fbbf24';
    g.shadowBlur = 12;
    g.beginPath(); g.arc(this.ball.x, this.ball.y, this.br, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#f59e0b'; g.lineWidth = 3; g.stroke();
    g.restore();
  },

  destroy() {},
};
