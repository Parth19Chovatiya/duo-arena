// Tic-Tac-Toe — First to 3 wins (with unbeatable Minimax AI on Fierce!)
const WIN_SCORE = 3;
const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export default {
  id: 'tictactoe',
  init(ctx) {
    this.ctx = ctx;
    this.score = { red: 0, blue: 0 };
    this.starter = 'red';
    this.computeLayout(ctx.width, ctx.height);
    this.resetBoard();

    ctx.input.bind({
      pointerDown: (p) => this.handleTap(p.x, p.y),
      pointerMove: (p) => { this.hoverIdx = this.cellAt(p.x, p.y); },
    });

    if (ctx.online) {
      ctx.online.on('move', (msg) => {
        if (typeof msg.idx === 'number' && !this.board[msg.idx]) {
          this.place(msg.idx, msg.from || (this.turn));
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
    this.size = Math.min(w < 560 ? w * 0.88 : w * 0.82, h * 0.72, 420);
    this.cell = this.size / 3;
    this.ox = (w - this.size) / 2;
    this.oy = (h - this.size) / 2 - 4;
  },

  resetBoard() {
    this.board = Array(9).fill(null);
    this.anims = Array(9).fill(0);
    this.winLine = null;
    this.winAnim = 0;
    this.roundPause = 0;
    this.aiTimer = 0;
    this.turn = this.starter;
    this.hoverIdx = -1;
    if (this.ctx.isActive()) {
      this.ctx.setTurn(this.turn);
      if (this.ctx.mode === 'ai' && this.turn === 'blue') this.aiTimer = 0.5;
    }
  },

  cellAt(x, y) {
    if (x < this.ox || x > this.ox + this.size || y < this.oy || y > this.oy + this.size) return -1;
    const c = Math.floor((x - this.ox) / this.cell);
    const r = Math.floor((y - this.oy) / this.cell);
    return r * 3 + c;
  },

  handleTap(x, y) {
    if (!this.ctx.isActive() || this.roundPause > 0 || this.winLine) return;
    if (this.ctx.mode === 'ai' && this.turn === 'blue') return;
    if (this.ctx.online && this.turn !== this.ctx.online.role) return;
    const idx = this.cellAt(x, y);
    if (idx < 0 || this.board[idx]) return;
    if (this.ctx.online) this.ctx.online.send('move', { idx });
    this.place(idx, this.turn);
  },

  place(idx, player) {
    this.board[idx] = player;
    this.anims[idx] = 0.001;
    const cx = this.ox + (idx % 3 + 0.5) * this.cell;
    const cy = this.oy + (Math.floor(idx / 3) + 0.5) * this.cell;
    const col = player === 'red' ? '#ff4d6d' : '#2f80ff';
    this.ctx.sound('place');
    this.ctx.haptic(12);
    this.ctx.vfx.burst(cx, cy, col, 10, 140, 3);

    const res = this.checkWinner(this.board);
    if (res) {
      this.winLine = res.line;
      this.winAnim = 0;
      this.score[res.winner]++;
      this.ctx.setScore(this.score.red, this.score.blue);
      this.ctx.sound('score');
      this.ctx.haptic(28);
      this.ctx.vfx.shake(7, 0.2);
      const wcol = res.winner === 'red' ? '#ff4d6d' : '#2f80ff';
      this.ctx.vfx.text(this.w / 2, this.oy - 28, res.winner === 'red' ? 'RED SCORES!' : (this.ctx.mode === 'ai' ? 'AI SCORES!' : 'BLUE SCORES!'), wcol, 26, 0.9);
      this.starter = this.starter === 'red' ? 'blue' : 'red';
      this.roundPause = 1.05;
      return;
    }

    if (this.board.every(Boolean)) {
      this.ctx.sound('foul');
      this.ctx.vfx.text(this.w / 2, this.oy - 28, 'DRAW!', '#fbbf24', 28, 0.9);
      this.starter = this.starter === 'red' ? 'blue' : 'red';
      this.roundPause = 0.95;
      return;
    }

    this.turn = player === 'red' ? 'blue' : 'red';
    this.ctx.setTurn(this.turn);
    if (this.ctx.mode === 'ai' && this.turn === 'blue') {
      this.aiTimer = 0.42;
    }
  },

  checkWinner(b) {
    for (const line of LINES) {
      const [a, c, d] = line;
      if (b[a] && b[a] === b[c] && b[a] === b[d]) {
        return { winner: b[a], line };
      }
    }
    return null;
  },

  aiPickMove() {
    const empty = this.board.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
    if (!empty.length) return -1;
    const diff = this.ctx.difficulty;
    if (diff === 'easy') {
      return empty[Math.floor(Math.random() * empty.length)];
    }
    if (diff === 'medium' && Math.random() < 0.35) {
      return empty[Math.floor(Math.random() * empty.length)];
    }
    let bestScore = -Infinity;
    let bestMove = empty[0];
    for (const i of empty) {
      this.board[i] = 'blue';
      const s = this.minimax(this.board, false, 0);
      this.board[i] = null;
      if (s > bestScore) {
        bestScore = s;
        bestMove = i;
      }
    }
    return bestMove;
  },

  minimax(b, isMax, depth) {
    const w = this.checkWinner(b);
    if (w) return w.winner === 'blue' ? 10 - depth : depth - 10;
    if (b.every(Boolean)) return 0;
    if (isMax) {
      let best = -Infinity;
      for (let i = 0; i < 9; i++) {
        if (!b[i]) {
          b[i] = 'blue';
          best = Math.max(best, this.minimax(b, false, depth + 1));
          b[i] = null;
        }
      }
      return best;
    } else {
      let best = Infinity;
      for (let i = 0; i < 9; i++) {
        if (!b[i]) {
          b[i] = 'red';
          best = Math.min(best, this.minimax(b, true, depth + 1));
          b[i] = null;
        }
      }
      return best;
    }
  },

  update(dt, active) {
    for (let i = 0; i < 9; i++) {
      if (this.board[i] && this.anims[i] < 1) {
        this.anims[i] = Math.min(1, this.anims[i] + dt * 5.2);
      }
    }
    if (this.winLine) {
      this.winAnim = Math.min(1, this.winAnim + dt * 4);
    }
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

    if (this.aiTimer > 0) {
      this.aiTimer -= dt;
      if (this.aiTimer <= 0) {
        const mv = this.aiPickMove();
        if (mv >= 0) this.place(mv, 'blue');
      }
    }
  },

  render(g, w, h) {
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(1, '#111c33');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Card backing
    g.save();
    g.fillStyle = 'rgba(23, 34, 59, 0.9)';
    g.strokeStyle = 'rgba(255,255,255,0.12)';
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(this.ox - 16, this.oy - 16, this.size + 32, this.size + 32, 26);
    g.fill();
    g.stroke();
    g.restore();

    // Hover highlight
    if (this.hoverIdx >= 0 && !this.board[this.hoverIdx] && !this.winLine && this.roundPause <= 0) {
      if (!(this.ctx.mode === 'ai' && this.turn === 'blue')) {
        const hx = this.ox + (this.hoverIdx % 3) * this.cell;
        const hy = this.oy + Math.floor(this.hoverIdx / 3) * this.cell;
        g.fillStyle = this.turn === 'red' ? 'rgba(255, 77, 109, 0.12)' : 'rgba(47, 128, 255, 0.12)';
        g.beginPath();
        g.roundRect(hx + 6, hy + 6, this.cell - 12, this.cell - 12, 14);
        g.fill();
      }
    }

    // Grid lines
    g.strokeStyle = 'rgba(255,255,255,0.18)';
    g.lineWidth = 6;
    g.lineCap = 'round';
    for (let i = 1; i <= 2; i++) {
      g.beginPath();
      g.moveTo(this.ox + this.cell * i, this.oy + 10);
      g.lineTo(this.ox + this.cell * i, this.oy + this.size - 10);
      g.stroke();
      g.beginPath();
      g.moveTo(this.ox + 10, this.oy + this.cell * i);
      g.lineTo(this.ox + this.size - 10, this.oy + this.cell * i);
      g.stroke();
    }

    // X / O pieces
    for (let i = 0; i < 9; i++) {
      const p = this.board[i];
      if (!p) continue;
      const t = this.anims[i];
      const cx = this.ox + (i % 3 + 0.5) * this.cell;
      const cy = this.oy + (Math.floor(i / 3) + 0.5) * this.cell;
      const rad = this.cell * 0.28;
      g.save();
      g.lineCap = 'round';
      g.lineWidth = Math.max(8, this.cell * 0.11);
      if (p === 'red') {
        g.strokeStyle = '#ff4d6d';
        g.shadowColor = 'rgba(255, 77, 109, 0.6)';
        g.shadowBlur = 14;
        const p1 = Math.min(1, t * 2);
        const p2 = Math.max(0, Math.min(1, t * 2 - 1));
        g.beginPath();
        g.moveTo(cx - rad, cy - rad);
        g.lineTo(cx - rad + rad * 2 * p1, cy - rad + rad * 2 * p1);
        g.stroke();
        if (p2 > 0) {
          g.beginPath();
          g.moveTo(cx + rad, cy - rad);
          g.lineTo(cx + rad - rad * 2 * p2, cy - rad + rad * 2 * p2);
          g.stroke();
        }
      } else {
        g.strokeStyle = '#2f80ff';
        g.shadowColor = 'rgba(47, 128, 255, 0.6)';
        g.shadowBlur = 14;
        g.beginPath();
        g.arc(cx, cy, rad, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * t);
        g.stroke();
      }
      g.restore();
    }

    // Winning beam
    if (this.winLine) {
      const [a, , c] = this.winLine;
      const ax = this.ox + (a % 3 + 0.5) * this.cell;
      const ay = this.oy + (Math.floor(a / 3) + 0.5) * this.cell;
      const cx = this.ox + (c % 3 + 0.5) * this.cell;
      const cy = this.oy + (Math.floor(c / 3) + 0.5) * this.cell;
      g.save();
      g.strokeStyle = '#fbbf24';
      g.shadowColor = '#fbbf24';
      g.shadowBlur = 18;
      g.lineWidth = 10;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(ax, ay);
      g.lineTo(ax + (cx - ax) * this.winAnim, ay + (cy - ay) * this.winAnim);
      g.stroke();
      g.restore();
    }
  },

  destroy() {},
};
