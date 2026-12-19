// Checkers (Mini Draughts) — 8x8 board, captures, kings & smart AI!
const N = 8;

export default {
  id: 'checkers',
  init(ctx) {
    this.ctx = ctx;
    this.score = { red: 0, blue: 0 };
    this.turn = 'red';
    this.selected = null;
    this.aiTimer = 0;
    this.resetBoard();
    this.computeLayout(ctx.width, ctx.height);

    ctx.input.bind({
      pointerDown: (p) => {
        if (!this.ctx.isActive()) return;
        if (this.ctx.mode === 'ai' && this.turn === 'blue') return;
        if (this.ctx.online && this.turn !== this.ctx.online.role) return;
        const c = Math.floor((p.x - this.ox) / this.cell);
        const r = Math.floor((p.y - this.oy) / this.cell);
        if (r < 0 || r >= N || c < 0 || c >= N) return;
        this.handleCell(r, c);
      },
    });

    if (ctx.online) {
      ctx.online.on('move', (msg) => {
        if (msg.m) this.execMove(msg.m, true);
      });
    }
  },

  onStart() {
    this.ctx.setTurn(this.turn);
  },

  onResize(w, h) {
    this.computeLayout(w, h);
  },

  computeLayout(w, h) {
    this.w = w;
    this.h = h;
    this.size = Math.min(w < 560 ? w * 0.94 : w * 0.9, h * 0.78, 460);
    this.cell = this.size / N;
    this.ox = (w - this.size) / 2;
    this.oy = (h - this.size) / 2 - 4;
  },

  resetBoard() {
    this.board = Array.from({ length: N }, () => Array(N).fill(null));
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < N; c++) if ((r + c) % 2 === 1) this.board[r][c] = { p: 'blue', k: false };
    }
    for (let r = 5; r < N; r++) {
      for (let c = 0; c < N; c++) if ((r + c) % 2 === 1) this.board[r][c] = { p: 'red', k: false };
    }
    this.validMoves = [];
  },

  movesFor(r, c, piece) {
    const dirs = piece.k ? [[-1,-1],[-1,1],[1,-1],[1,1]] : (piece.p === 'red' ? [[-1,-1],[-1,1]] : [[1,-1],[1,1]]);
    const moves = [];
    for (const [dr, dc] of dirs) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < N && nc >= 0 && nc < N && !this.board[nr][nc]) {
        moves.push({ r, c, nr, nc, cap: null });
      }
      const jr = r + dr * 2, jc = c + dc * 2;
      if (jr >= 0 && jr < N && jc >= 0 && jc < N && !this.board[jr][jc] && this.board[nr]?.[nc]?.p && this.board[nr][nc].p !== piece.p) {
        moves.push({ r, c, nr: jr, nc: jc, cap: [nr, nc] });
      }
    }
    return moves;
  },

  allMoves(player) {
    const all = [];
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const pc = this.board[r][c];
        if (pc && pc.p === player) all.push(...this.movesFor(r, c, pc));
      }
    }
    const caps = all.filter((m) => m.cap);
    return caps.length ? caps : all;
  },

  handleCell(r, c) {
    const chosen = this.validMoves.find((m) => m.nr === r && m.nc === c);
    if (chosen) {
      this.execMove(chosen);
      return;
    }
    const pc = this.board[r][c];
    if (pc && pc.p === this.turn) {
      const legal = this.allMoves(this.turn).filter((m) => m.r === r && m.c === c);
      this.selected = [r, c];
      this.validMoves = legal;
      this.ctx.sound('click');
    } else {
      this.selected = null;
      this.validMoves = [];
    }
  },

  execMove(m, fromRemote = false) {
    if (this.ctx.online && !fromRemote) {
      this.ctx.online.send('move', { m });
    }
    const pc = this.board[m.r][m.c];
    this.board[m.r][m.c] = null;
    this.board[m.nr][m.nc] = pc;
    let captured = false;
    if (m.cap) {
      this.board[m.cap[0]][m.cap[1]] = null;
      captured = true;
      this.score[pc.p]++;
      this.ctx.setScore(this.score.red, this.score.blue);
      const col = pc.p === 'red' ? '#ff4d6d' : '#2f80ff';
      this.ctx.vfx.burst(this.ox + (m.cap[1] + 0.5) * this.cell, this.oy + (m.cap[0] + 0.5) * this.cell, col, 14, 150, 3.5);
      this.ctx.sound('score');
      this.ctx.haptic(20);
    } else {
      this.ctx.sound('place');
    }

    if (pc.p === 'red' && m.nr === 0) pc.k = true;
    if (pc.p === 'blue' && m.nr === N - 1) pc.k = true;

    this.selected = null;
    this.validMoves = [];

    // Multi-jump check
    if (captured) {
      const more = this.movesFor(m.nr, m.nc, pc).filter((x) => x.cap);
      if (more.length) {
        this.selected = [m.nr, m.nc];
        this.validMoves = more;
        if (this.ctx.mode === 'ai' && pc.p === 'blue') this.aiTimer = 0.45;
        return;
      }
    }

    const opp = pc.p === 'red' ? 'blue' : 'red';
    if (this.allMoves(opp).length === 0) {
      return this.ctx.finish(pc.p);
    }
    this.turn = opp;
    this.ctx.setTurn(this.turn);
    if (this.ctx.mode === 'ai' && this.turn === 'blue') this.aiTimer = 0.48;
  },

  update(dt, active) {
    if (!active) return;
    if (this.ctx.mode === 'ai' && this.turn === 'blue') {
      this.aiTimer -= dt;
      if (this.aiTimer <= 0) {
        const list = this.validMoves.length ? this.validMoves : this.allMoves('blue');
        if (!list.length) return this.ctx.finish('red');
        const diff = this.ctx.difficulty;
        const caps = list.filter((m) => m.cap);
        const kings = list.filter((m) => m.nr === N - 1);
        let pick;
        if (caps.length && diff !== 'easy') pick = caps[Math.floor(Math.random() * caps.length)];
        else if (kings.length && diff === 'hard') pick = kings[0];
        else pick = list[Math.floor(Math.random() * list.length)];
        this.execMove(pick);
      }
    }
  },

  render(g, w, h) {
    g.fillStyle = '#0d152a'; g.fillRect(0, 0, w, h);

    // Frame
    g.fillStyle = '#1e293b';
    g.beginPath(); g.roundRect(this.ox - 10, this.oy - 10, this.size + 20, this.size + 20, 18); g.fill();

    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const dark = (r + c) % 2 === 1;
        g.fillStyle = dark ? '#1f3054' : '#cbd5e1';
        g.fillRect(this.ox + c * this.cell, this.oy + r * this.cell, this.cell, this.cell);

        if (this.selected && this.selected[0] === r && this.selected[1] === c) {
          g.strokeStyle = '#fbbf24';
          g.lineWidth = 4;
          g.strokeRect(this.ox + c * this.cell + 2, this.oy + r * this.cell + 2, this.cell - 4, this.cell - 4);
        }
        const pc = this.board[r][c];
        if (pc) {
          const cx = this.ox + (c + 0.5) * this.cell;
          const cy = this.oy + (r + 0.5) * this.cell;
          const rad = this.cell * 0.37;
          g.save();
          g.fillStyle = pc.p === 'red' ? '#ff4d6d' : '#2f80ff';
          g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.fill();
          g.lineWidth = 3; g.strokeStyle = '#ffffff'; g.stroke();
          if (pc.k) {
            g.fillStyle = '#fbbf24';
            g.font = `900 ${Math.floor(rad * 1.1)}px system-ui, sans-serif`;
            g.textAlign = 'center'; g.textBaseline = 'middle';
            g.fillText('♛', cx, cy + 1);
          }
          g.restore();
        }
      }
    }

    // Valid target dots
    for (const m of this.validMoves) {
      const cx = this.ox + (m.nc + 0.5) * this.cell;
      const cy = this.oy + (m.nr + 0.5) * this.cell;
      g.fillStyle = m.cap ? 'rgba(251, 191, 36, 0.85)' : 'rgba(34, 197, 94, 0.78)';
      g.beginPath(); g.arc(cx, cy, this.cell * 0.16, 0, Math.PI * 2); g.fill();
    }
  },

  destroy() {},
};
