// Neon Snakes — Light-cycle trail battle! Best of 3 rounds.
const WIN_ROUNDS = 2;

export default {
  id: 'snakes',
  init(ctx) {
    this.ctx = ctx;
    this.score = { red: 0, blue: 0 };
    this.roundPause = 0;
    this.computeLayout(ctx.width, ctx.height);
    this.resetRound();

    ctx.input.bind({
      pointerDown: (p) => {
        if (!this.ctx.isActive() || this.roundPause > 0) return;
        this.swipeStart = this.swipeStart || {};
        this.swipeStart[p.id] = { x: p.x, y: p.y, side: p.x < this.w / 2 ? 'red' : 'blue' };
      },
      pointerUp: (p) => {
        const st = this.swipeStart?.[p.id];
        if (!st) return;
        delete this.swipeStart[p.id];
        if (!this.ctx.isActive() || this.roundPause > 0) return;
        const dx = p.x - st.x, dy = p.y - st.y;
        const target = st.side === 'red' || this.ctx.mode === 'ai' ? this.red : this.blue;
        if (Math.hypot(dx, dy) >= 22) {
          if (Math.abs(dx) > Math.abs(dy)) this.setDir(target, dx > 0 ? 1 : -1, 0);
          else this.setDir(target, 0, dy > 0 ? 1 : -1);
        }
      },
      keyDown: (code) => {
        if (!this.ctx.isActive() || this.roundPause > 0) return;
        const is1P = this.ctx.mode === 'ai';
        if (code === 'KeyW' || (is1P && code === 'ArrowUp')) this.setDir(this.red, 0, -1);
        if (code === 'KeyS' || (is1P && code === 'ArrowDown')) this.setDir(this.red, 0, 1);
        if (code === 'KeyA' || (is1P && code === 'ArrowLeft')) this.setDir(this.red, -1, 0);
        if (code === 'KeyD' || (is1P && code === 'ArrowRight')) this.setDir(this.red, 1, 0);
        if (!is1P) {
          if (code === 'ArrowUp') this.setDir(this.blue, 0, -1);
          if (code === 'ArrowDown') this.setDir(this.blue, 0, 1);
          if (code === 'ArrowLeft') this.setDir(this.blue, -1, 0);
          if (code === 'ArrowRight') this.setDir(this.blue, 1, 0);
        }
      },
    });

    ctx.setTouchControls?.({
      left: [{ kind: 'dpad', color: 'red', keys: { up: 'KeyW', left: 'KeyA', down: 'KeyS', right: 'KeyD' } }],
      right: ctx.mode === '2p'
        ? [{ kind: 'dpad', color: 'blue', keys: { up: 'ArrowUp', left: 'ArrowLeft', down: 'ArrowDown', right: 'ArrowRight' } }]
        : [],
    });
  },

  onResize(w, h) {
    this.computeLayout(w, h);
  },

  computeLayout(w, h) {
    this.w = w;
    this.h = h;
    const padX = Math.max(20, w * 0.04);
    const padY = 20;
    const maxW = w - padX * 2;
    const maxH = h - padY * 2 - 26;
    const cols = 48;
    const rows = 30;
    this.cell = Math.max(8, Math.floor(Math.min(maxW / cols, maxH / rows)));
    this.cols = cols;
    this.rows = rows;
    this.bw = cols * this.cell;
    this.bh = rows * this.cell;
    this.ox = (w - this.bw) / 2;
    this.oy = (h - this.bh) / 2 - 6;
  },

  resetRound() {
    this.grid = Array.from({ length: this.rows }, () => Array(this.cols).fill(0));
    const midY = Math.floor(this.rows / 2);
    this.red = { id: 1, x: 8, y: midY, dx: 1, dy: 0, ndx: 1, ndy: 0, trail: [[8, midY]], alive: true, color: '#ff4d6d' };
    this.blue = { id: 2, x: this.cols - 9, y: midY, dx: -1, dy: 0, ndx: -1, ndy: 0, trail: [[this.cols - 9, midY]], alive: true, color: '#2f80ff' };
    this.grid[midY][8] = 1;
    this.grid[midY][this.cols - 9] = 2;
    this.tickTimer = 0;
    this.stepRate = 0.072;
  },

  setDir(s, dx, dy) {
    // Prevent immediate 180 reversal
    if (s.dx === -dx && s.dy === -dy) return;
    s.ndx = dx;
    s.ndy = dy;
  },

  turnRel(s, side) {
    // side: -1 left, +1 right
    if (side < 0) this.setDir(s, s.dy, -s.dx);
    else this.setDir(s, -s.dy, s.dx);
  },

  isFree(x, y) {
    if (x < 0 || x >= this.cols || y < 0 || y >= this.rows) return false;
    return this.grid[y][x] === 0;
  },

  freeRun(x, y, dx, dy, max = 12) {
    let steps = 0;
    let cx = x + dx, cy = y + dy;
    while (steps < max && this.isFree(cx, cy)) {
      steps++;
      cx += dx;
      cy += dy;
    }
    return steps;
  },

  aiStep() {
    const b = this.blue;
    const dirs = [[b.dx, b.dy], [b.dy, -b.dx], [-b.dy, b.dx]];
    const diff = this.ctx.difficulty;
    const maxLook = diff === 'easy' ? 4 : (diff === 'medium' ? 8 : 16);

    let bestDir = dirs[0];
    let bestScore = -999;
    for (const [dx, dy] of dirs) {
      const nx = b.x + dx, ny = b.y + dy;
      if (!this.isFree(nx, ny)) continue;
      let sc = this.freeRun(b.x, b.y, dx, dy, maxLook);
      // Slight bias toward open sides
      if (this.isFree(nx + dy, ny - dx)) sc += 0.6;
      if (this.isFree(nx - dy, ny + dx)) sc += 0.6;
      if (diff === 'easy') sc += Math.random() * 4;
      else if (dx === b.dx && dy === b.dy) sc += 0.4;
      if (sc > bestScore) { bestScore = sc; bestDir = [dx, dy]; }
    }
    this.setDir(b, bestDir[0], bestDir[1]);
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

    this.tickTimer += dt;
    if (this.tickTimer < this.stepRate) return;
    this.tickTimer -= this.stepRate;

    if (this.ctx.mode === 'ai') this.aiStep();

    for (const s of [this.red, this.blue]) {
      s.dx = s.ndx;
      s.dy = s.ndy;
    }

    const rnx = this.red.x + this.red.dx;
    const rny = this.red.y + this.red.dy;
    const bnx = this.blue.x + this.blue.dx;
    const bny = this.blue.y + this.blue.dy;

    let redCrash = !this.isFree(rnx, rny);
    let blueCrash = !this.isFree(bnx, bny);
    if (rnx === bnx && rny === bny) {
      redCrash = true;
      blueCrash = true;
    }

    if (redCrash || blueCrash) {
      if (redCrash && blueCrash) {
        this.ctx.sound('foul');
        this.ctx.vfx.text(this.w / 2, this.oy + this.bh / 2, 'DOUBLE CRASH!', '#fbbf24', 34, 0.9);
      } else if (redCrash) {
        this.score.blue++;
        this.ctx.setScore(this.score.red, this.score.blue);
        this.ctx.sound('boom');
        this.ctx.haptic(30);
        this.ctx.vfx.burst(this.ox + this.red.x * this.cell, this.oy + this.red.y * this.cell, '#ff4d6d', 24, 240, 4);
        this.ctx.vfx.text(this.w / 2, this.oy + this.bh / 2, this.ctx.mode === 'ai' ? 'AI WINS ROUND' : 'BLUE WINS ROUND', '#2f80ff', 32, 0.9);
      } else {
        this.score.red++;
        this.ctx.setScore(this.score.red, this.score.blue);
        this.ctx.sound('boom');
        this.ctx.haptic(30);
        this.ctx.vfx.burst(this.ox + this.blue.x * this.cell, this.oy + this.blue.y * this.cell, '#2f80ff', 24, 240, 4);
        this.ctx.vfx.text(this.w / 2, this.oy + this.bh / 2, 'RED WINS ROUND', '#ff4d6d', 32, 0.9);
      }
      this.ctx.vfx.shake(10, 0.22);
      this.roundPause = 1.05;
      return;
    }

    this.red.x = rnx; this.red.y = rny;
    this.blue.x = bnx; this.blue.y = bny;
    this.grid[rny][rnx] = 1;
    this.grid[bny][bnx] = 2;
    this.red.trail.push([rnx, rny]);
    this.blue.trail.push([bnx, bny]);
  },

  render(g, w, h) {
    g.fillStyle = '#070c18';
    g.fillRect(0, 0, w, h);

    // Arena background
    g.fillStyle = '#0f172a';
    g.fillRect(this.ox, this.oy, this.bw, this.bh);
    g.strokeStyle = 'rgba(255,255,255,0.04)';
    g.lineWidth = 1;
    for (let c = 0; c <= this.cols; c += 2) {
      g.beginPath(); g.moveTo(this.ox + c * this.cell, this.oy); g.lineTo(this.ox + c * this.cell, this.oy + this.bh); g.stroke();
    }
    for (let r = 0; r <= this.rows; r += 2) {
      g.beginPath(); g.moveTo(this.ox, this.oy + r * this.cell); g.lineTo(this.ox + this.bw, this.oy + r * this.cell); g.stroke();
    }
    g.strokeStyle = 'rgba(255,255,255,0.22)';
    g.lineWidth = 3;
    g.strokeRect(this.ox, this.oy, this.bw, this.bh);

    // Trails
    for (const s of [this.red, this.blue]) {
      g.save();
      g.shadowColor = s.color;
      g.shadowBlur = 12;
      g.strokeStyle = s.color;
      g.lineWidth = Math.max(4, this.cell * 0.72);
      g.lineJoin = 'round';
      g.lineCap = 'round';
      g.beginPath();
      for (let i = 0; i < s.trail.length; i++) {
        const [tx, ty] = s.trail[i];
        const px = this.ox + (tx + 0.5) * this.cell;
        const py = this.oy + (ty + 0.5) * this.cell;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.stroke();

      // Head glow
      const hx = this.ox + (s.x + 0.5) * this.cell;
      const hy = this.oy + (s.y + 0.5) * this.cell;
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(hx, hy, this.cell * 0.45, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  },

  destroy() {},
};
