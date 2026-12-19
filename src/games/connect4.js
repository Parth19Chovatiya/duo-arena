// Connect 4 — First to 2 wins (with gravity drop + alpha-beta heuristic AI)
const COLS = 7;
const ROWS = 6;
const WIN_SCORE = 2;

export default {
  id: 'connect4',
  init(ctx) {
    this.ctx = ctx;
    this.score = { red: 0, blue: 0 };
    this.starter = 'red';
    this.computeLayout(ctx.width, ctx.height);
    this.resetBoard();

    ctx.input.bind({
      pointerDown: (p) => this.handleTap(p.x, p.y),
      pointerMove: (p) => { this.hoverCol = this.colAt(p.x, p.y); },
    });

    if (ctx.online) {
      ctx.online.on('move', (msg) => {
        if (typeof msg.col === 'number' && !this.drop) {
          this.startDrop(msg.col, msg.from || this.turn);
        }
      });
    }
  },

  onStart() {
    this.ctx.setTurn(this.turn);
    if (this.ctx.mode === 'ai' && this.turn === 'blue') this.aiTimer = 0.45;
  },

  onResize(w, h) {
    this.computeLayout(w, h);
  },

  computeLayout(w, h) {
    this.w = w;
    this.h = h;
    const maxW = Math.min(w < 560 ? w * 0.94 : w * 0.9, 540);
    const maxH = Math.min(h * 0.72, 430);
    const cellW = maxW / COLS;
    const cellH = maxH / ROWS;
    this.cell = Math.floor(Math.min(cellW, cellH));
    this.bw = this.cell * COLS;
    this.bh = this.cell * ROWS;
    this.ox = (w - this.bw) / 2;
    this.oy = (h - this.bh) / 2 + 16;
  },

  resetBoard() {
    this.grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    this.drop = null; // { col, targetRow, player, y, vy }
    this.winCells = null;
    this.roundPause = 0;
    this.aiTimer = 0;
    this.hoverCol = -1;
    this.turn = this.starter;
    if (this.ctx.isActive()) {
      this.ctx.setTurn(this.turn);
      if (this.ctx.mode === 'ai' && this.turn === 'blue') this.aiTimer = 0.48;
    }
  },

  colAt(x, y) {
    if (x < this.ox || x > this.ox + this.bw || y < this.oy - this.cell || y > this.oy + this.bh) return -1;
    return Math.max(0, Math.min(COLS - 1, Math.floor((x - this.ox) / this.cell)));
  },

  handleTap(x, y) {
    if (!this.ctx.isActive() || this.drop || this.winCells || this.roundPause > 0) return;
    if (this.ctx.mode === 'ai' && this.turn === 'blue') return;
    if (this.ctx.online && this.turn !== this.ctx.online.role) return;
    const col = this.colAt(x, y);
    if (col >= 0 && this.startDrop(col, this.turn)) {
      if (this.ctx.online) this.ctx.online.send('move', { col });
    }
  },

  lowestRow(grid, col) {
    for (let r = ROWS - 1; r >= 0; r--) {
      if (!grid[r][col]) return r;
    }
    return -1;
  },

  startDrop(col, player) {
    const row = this.lowestRow(this.grid, col);
    if (row < 0) return false;
    this.drop = { col, targetRow: row, player, y: this.oy - this.cell * 0.5, vy: 120 };
    return true;
  },

  findWin(grid) {
    const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const p = grid[r][c];
        if (!p) continue;
        for (const [dc, dr] of dirs) {
          const cells = [[r, c]];
          for (let k = 1; k < 4; k++) {
            const nr = r + dr * k, nc = c + dc * k;
            if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || grid[nr][nc] !== p) break;
            cells.push([nr, nc]);
          }
          if (cells.length === 4) return { winner: p, cells };
        }
      }
    }
    return null;
  },

  scoreWindow(win, p) {
    const opp = p === 'blue' ? 'red' : 'blue';
    let pc = 0, oc = 0, ec = 0;
    for (const v of win) {
      if (v === p) pc++;
      else if (v === opp) oc++;
      else ec++;
    }
    if (pc === 4) return 1000;
    if (pc === 3 && ec === 1) return 12;
    if (pc === 2 && ec === 2) return 4;
    if (oc === 3 && ec === 1) return -14;
    return 0;
  },

  evalBoard(grid) {
    let s = 0;
    const centerCol = Math.floor(COLS / 2);
    for (let r = 0; r < ROWS; r++) {
      if (grid[r][centerCol] === 'blue') s += 4;
    }
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c <= COLS - 4; c++) s += this.scoreWindow([grid[r][c], grid[r][c+1], grid[r][c+2], grid[r][c+3]], 'blue');
    }
    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r <= ROWS - 4; r++) s += this.scoreWindow([grid[r][c], grid[r+1][c], grid[r+2][c], grid[r+3][c]], 'blue');
    }
    for (let r = 0; r <= ROWS - 4; r++) {
      for (let c = 0; c <= COLS - 4; c++) s += this.scoreWindow([grid[r][c], grid[r+1][c+1], grid[r+2][c+2], grid[r+3][c+3]], 'blue');
      for (let c = 3; c < COLS; c++) s += this.scoreWindow([grid[r][c], grid[r+1][c-1], grid[r+2][c-2], grid[r+3][c-3]], 'blue');
    }
    return s;
  },

  minimax(grid, depth, alpha, beta, isMax) {
    const win = this.findWin(grid);
    if (win) return win.winner === 'blue' ? 10000 + depth : -10000 - depth;
    const valid = [];
    for (let c = 0; c < COLS; c++) if (this.lowestRow(grid, c) >= 0) valid.push(c);
    if (!valid.length || depth === 0) return this.evalBoard(grid);

    if (isMax) {
      let best = -Infinity;
      for (const c of valid) {
        const r = this.lowestRow(grid, c);
        grid[r][c] = 'blue';
        best = Math.max(best, this.minimax(grid, depth - 1, alpha, beta, false));
        grid[r][c] = null;
        alpha = Math.max(alpha, best);
        if (alpha >= beta) break;
      }
      return best;
    } else {
      let best = Infinity;
      for (const c of valid) {
        const r = this.lowestRow(grid, c);
        grid[r][c] = 'red';
        best = Math.min(best, this.minimax(grid, depth - 1, alpha, beta, true));
        grid[r][c] = null;
        beta = Math.min(beta, best);
        if (alpha >= beta) break;
      }
      return best;
    }
  },

  aiPickCol() {
    const valid = [];
    for (let c = 0; c < COLS; c++) if (this.lowestRow(this.grid, c) >= 0) valid.push(c);
    if (!valid.length) return -1;
    const diff = this.ctx.difficulty;
    if (diff === 'easy') return valid[Math.floor(Math.random() * valid.length)];

    const depth = diff === 'medium' ? 2 : 4;
    let bestScore = -Infinity;
    let bestCol = valid[Math.floor(valid.length / 2)];
    for (const c of valid) {
      const r = this.lowestRow(this.grid, c);
      this.grid[r][c] = 'blue';
      const s = this.minimax(this.grid, depth - 1, -Infinity, Infinity, false);
      this.grid[r][c] = null;
      if (s > bestScore || (s === bestScore && Math.random() < 0.25)) {
        bestScore = s;
        bestCol = c;
      }
    }
    return bestCol;
  },

  update(dt, active) {
    if (!active) return;

    if (this.roundPause > 0) {
      this.roundPause -= dt;
      if (this.roundPause <= 0) {
        if (this.score.red >= WIN_SCORE) return this.ctx.finish('red');
        if (this.score.blue >= WIN_SCORE) return this.ctx.finish('blue');
        this.resetBoard();
      }
      return;
    }

    if (this.drop) {
      const d = this.drop;
      d.vy += 2600 * dt;
      d.y += d.vy * dt;
      const targetY = this.oy + (d.targetRow + 0.5) * this.cell;
      if (d.y >= targetY) {
        this.grid[d.targetRow][d.col] = d.player;
        const cx = this.ox + (d.col + 0.5) * this.cell;
        const col = d.player === 'red' ? '#ff4d6d' : '#2f80ff';
        this.ctx.sound('drop');
        this.ctx.haptic(10);
        this.ctx.vfx.burst(cx, targetY, col, 8, 120, 3);
        this.drop = null;

        const res = this.findWin(this.grid);
        if (res) {
          this.winCells = res.cells;
          this.score[res.winner]++;
          this.ctx.setScore(this.score.red, this.score.blue);
          this.ctx.sound('score');
          this.ctx.haptic(30);
          this.ctx.vfx.shake(8, 0.22);
          const wcol = res.winner === 'red' ? '#ff4d6d' : '#2f80ff';
          this.ctx.vfx.text(this.w / 2, this.oy - 28, 'CONNECT 4!', wcol, 32, 1.0);
          this.starter = this.starter === 'red' ? 'blue' : 'red';
          this.roundPause = 1.25;
          return;
        }

        if (this.grid[0].every(Boolean)) {
          this.ctx.sound('foul');
          this.ctx.vfx.text(this.w / 2, this.oy - 28, 'DRAW!', '#fbbf24', 28, 0.95);
          this.starter = this.starter === 'red' ? 'blue' : 'red';
          this.roundPause = 1.0;
          return;
        }

        this.turn = d.player === 'red' ? 'blue' : 'red';
        this.ctx.setTurn(this.turn);
        if (this.ctx.mode === 'ai' && this.turn === 'blue') this.aiTimer = 0.38;
      }
      return;
    }

    if (this.aiTimer > 0) {
      this.aiTimer -= dt;
      if (this.aiTimer <= 0) {
        const col = this.aiPickCol();
        if (col >= 0) this.startDrop(col, 'blue');
      }
    }
  },

  render(g, w, h) {
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0a1224');
    bg.addColorStop(1, '#121c38');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Ghost preview disc
    if (!this.drop && !this.winCells && this.roundPause <= 0 && this.hoverCol >= 0) {
      if (!(this.ctx.mode === 'ai' && this.turn === 'blue')) {
        const gx = this.ox + (this.hoverCol + 0.5) * this.cell;
        const gy = this.oy - this.cell * 0.45;
        g.save();
        g.globalAlpha = 0.88;
        g.fillStyle = this.turn === 'red' ? '#ff4d6d' : '#2f80ff';
        g.beginPath();
        g.arc(gx, gy, this.cell * 0.38, 0, Math.PI * 2);
        g.fill();
        g.restore();

        // Column highlight strip
        g.fillStyle = 'rgba(255,255,255,0.06)';
        g.fillRect(this.ox + this.hoverCol * this.cell, this.oy, this.cell, this.bh);
      }
    }

    // Falling disc behind board frame
    if (this.drop) {
      const d = this.drop;
      this.drawDisc(g, this.ox + (d.col + 0.5) * this.cell, d.y, this.cell * 0.39, d.player, false);
    }

    // Board frame
    g.save();
    const frameGrad = g.createLinearGradient(this.ox, this.oy, this.ox, this.oy + this.bh);
    frameGrad.addColorStop(0, '#2563eb');
    frameGrad.addColorStop(1, '#1e3a8a');
    g.fillStyle = frameGrad;
    g.beginPath();
    g.roundRect(this.ox - 10, this.oy - 10, this.bw + 20, this.bh + 20, 22);
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = 'rgba(255,255,255,0.22)';
    g.stroke();
    g.restore();

    const winSet = new Set((this.winCells || []).map(([r, c]) => `${r},${c}`));

    // Slots & placed discs
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cx = this.ox + (c + 0.5) * this.cell;
        const cy = this.oy + (r + 0.5) * this.cell;
        const p = this.grid[r][c];
        if (!p) {
          g.fillStyle = '#0a1020';
          g.beginPath();
          g.arc(cx, cy, this.cell * 0.39, 0, Math.PI * 2);
          g.fill();
        } else {
          this.drawDisc(g, cx, cy, this.cell * 0.39, p, winSet.has(`${r},${c}`));
        }
      }
    }
  },

  drawDisc(g, x, y, rad, player, highlight) {
    g.save();
    const col = player === 'red' ? '#ff4d6d' : '#38bdf8';
    const rim = player === 'red' ? '#be123c' : '#0369a1';
    if (highlight) {
      g.shadowColor = '#fbbf24';
      g.shadowBlur = 20;
    }
    g.fillStyle = col;
    g.beginPath();
    g.arc(x, y, rad, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = highlight ? 5 : 3;
    g.strokeStyle = highlight ? '#fbbf24' : rim;
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.25)';
    g.beginPath();
    g.arc(x - rad * 0.22, y - rad * 0.22, rad * 0.26, 0, Math.PI * 2);
    g.fill();
    g.restore();
  },

  destroy() {},
};
