// Dots & Boxes — 4x4 boxes (5x5 dots). Complete a box to score & go again!
const DOTS = 5;
const BOXES = DOTS - 1;

export default {
  id: 'dots-boxes',
  init(ctx) {
    this.ctx = ctx;
    this.score = { red: 0, blue: 0 };
    this.turn = 'red';
    this.aiTimer = 0;
    this.hoverEdge = null;
    this.resetBoard();
    this.computeLayout(ctx.width, ctx.height);

    ctx.input.bind({
      pointerMove: (p) => { this.hoverEdge = this.nearestEdge(p.x, p.y); },
      pointerDown: (p) => {
        if (!this.ctx.isActive() || this.finishedRound) return;
        if (this.ctx.mode === 'ai' && this.turn === 'blue') return;
        if (this.ctx.online && this.turn !== this.ctx.online.role) return;
        const e = this.nearestEdge(p.x, p.y);
        if (e) {
          if (this.ctx.online) this.ctx.online.send('move', { edgeType: e.type, r: e.r, c: e.c });
          this.claimEdge(e.type, e.r, e.c, this.turn);
        }
      },
    });

    if (ctx.online) {
      ctx.online.on('move', (msg) => {
        if (msg.edgeType && typeof msg.r === 'number' && typeof msg.c === 'number') {
          this.claimEdge(msg.edgeType, msg.r, msg.c, msg.from || this.turn);
        }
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
    const size = Math.min(w < 560 ? w * 0.84 : w * 0.8, h * 0.72, 420);
    this.step = size / BOXES;
    this.ox = (w - size) / 2;
    this.oy = (h - size) / 2 - 4;
    this.size = size;
  },

  resetBoard() {
    // hEdges[r][c]: r=0..BOXES, c=0..BOXES-1
    this.hEdges = Array.from({ length: DOTS }, () => Array(BOXES).fill(null));
    // vEdges[r][c]: r=0..BOXES-1, c=0..BOXES
    this.vEdges = Array.from({ length: BOXES }, () => Array(DOTS).fill(null));
    this.boxes = Array.from({ length: BOXES }, () => Array(BOXES).fill(null));
    this.boxAnims = Array.from({ length: BOXES }, () => Array(BOXES).fill(0));
    this.finishedRound = false;
    this.endTimer = 0;
  },

  nearestEdge(x, y) {
    const thr = Math.max(18, this.step * 0.28);
    let best = null;
    let bestD = thr;
    for (let r = 0; r < DOTS; r++) {
      for (let c = 0; c < BOXES; c++) {
        if (this.hEdges[r][c]) continue;
        const mx = this.ox + (c + 0.5) * this.step;
        const my = this.oy + r * this.step;
        const d = Math.hypot(x - mx, y - my);
        if (d < bestD) { bestD = d; best = { type: 'h', r, c }; }
      }
    }
    for (let r = 0; r < BOXES; r++) {
      for (let c = 0; c < DOTS; c++) {
        if (this.vEdges[r][c]) continue;
        const mx = this.ox + c * this.step;
        const my = this.oy + (r + 0.5) * this.step;
        const d = Math.hypot(x - mx, y - my);
        if (d < bestD) { bestD = d; best = { type: 'v', r, c }; }
      }
    }
    return best;
  },

  boxEdgeCount(r, c) {
    let n = 0;
    if (this.hEdges[r][c]) n++;
    if (this.hEdges[r + 1][c]) n++;
    if (this.vEdges[r][c]) n++;
    if (this.vEdges[r][c + 1]) n++;
    return n;
  },

  claimEdge(type, r, c, player) {
    if (type === 'h') {
      if (this.hEdges[r][c]) return;
      this.hEdges[r][c] = player;
    } else {
      if (this.vEdges[r][c]) return;
      this.vEdges[r][c] = player;
    }

    const col = player === 'red' ? '#ff4d6d' : '#2f80ff';
    let mx, my;
    if (type === 'h') {
      mx = this.ox + (c + 0.5) * this.step;
      my = this.oy + r * this.step;
    } else {
      mx = this.ox + c * this.step;
      my = this.oy + (r + 0.5) * this.step;
    }
    this.ctx.sound('place');
    this.ctx.haptic(8);
    this.ctx.vfx.burst(mx, my, col, 6, 95, 2.5);

    // Check completed boxes
    let claimed = 0;
    for (let br = 0; br < BOXES; br++) {
      for (let bc = 0; bc < BOXES; bc++) {
        if (!this.boxes[br][bc] && this.boxEdgeCount(br, bc) === 4) {
          this.boxes[br][bc] = player;
          this.boxAnims[br][bc] = 0.01;
          this.score[player]++;
          claimed++;
          const bx = this.ox + (bc + 0.5) * this.step;
          const by = this.oy + (br + 0.5) * this.step;
          this.ctx.vfx.burst(bx, by, col, 14, 150, 3.5);
          this.ctx.vfx.ring(bx, by, col, this.step * 0.65, 0.35);
        }
      }
    }

    if (claimed > 0) {
      this.ctx.setScore(this.score.red, this.score.blue);
      this.ctx.sound('score');
      this.ctx.haptic(18);
      if (this.score.red + this.score.blue >= BOXES * BOXES) {
        this.finishedRound = true;
        this.endTimer = 0.85;
        return;
      }
      // Bonus turn!
      this.ctx.setTurn(player);
      if (this.ctx.mode === 'ai' && player === 'blue') this.aiTimer = 0.42;
      return;
    }

    this.turn = player === 'red' ? 'blue' : 'red';
    this.ctx.setTurn(this.turn);
    if (this.ctx.mode === 'ai' && this.turn === 'blue') this.aiTimer = 0.45;
  },

  aiPickEdge() {
    const avail = [];
    for (let r = 0; r < DOTS; r++) for (let c = 0; c < BOXES; c++) if (!this.hEdges[r][c]) avail.push({ type: 'h', r, c });
    for (let r = 0; r < BOXES; r++) for (let c = 0; c < DOTS; c++) if (!this.vEdges[r][c]) avail.push({ type: 'v', r, c });
    if (!avail.length) return null;

    const diff = this.ctx.difficulty;
    if (diff === 'easy') return avail[Math.floor(Math.random() * avail.length)];

    const adjacentBoxes = (e) => {
      const res = [];
      if (e.type === 'h') {
        if (e.r > 0) res.push([e.r - 1, e.c]);
        if (e.r < BOXES) res.push([e.r, e.c]);
      } else {
        if (e.c > 0) res.push([e.r, e.c - 1]);
        if (e.c < BOXES) res.push([e.r, e.c]);
      }
      return res;
    };

    // 1. Always take a completing edge (3 sides filled)
    const scorers = avail.filter((e) => adjacentBoxes(e).some(([br, bc]) => this.boxEdgeCount(br, bc) === 3));
    if (scorers.length) return scorers[Math.floor(Math.random() * scorers.length)];

    // 2. Avoid edges that give opponent a 3-sided box
    const safe = avail.filter((e) => adjacentBoxes(e).every(([br, bc]) => this.boxEdgeCount(br, bc) < 2));
    if (safe.length && (diff === 'hard' || Math.random() < 0.72)) {
      return safe[Math.floor(Math.random() * safe.length)];
    }
    return avail[Math.floor(Math.random() * avail.length)];
  },

  update(dt, active) {
    for (let r = 0; r < BOXES; r++) {
      for (let c = 0; c < BOXES; c++) {
        if (this.boxes[r][c] && this.boxAnims[r][c] < 1) {
          this.boxAnims[r][c] = Math.min(1, this.boxAnims[r][c] + dt * 5);
        }
      }
    }
    if (!active) return;

    if (this.finishedRound) {
      this.endTimer -= dt;
      if (this.endTimer <= 0) {
        const w = this.score.red > this.score.blue ? 'red' : (this.score.blue > this.score.red ? 'blue' : 'tie');
        this.ctx.finish(w);
      }
      return;
    }

    if (this.aiTimer > 0) {
      this.aiTimer -= dt;
      if (this.aiTimer <= 0) {
        const e = this.aiPickEdge();
        if (e) this.claimEdge(e.type, e.r, e.c, 'blue');
      }
    }
  },

  render(g, w, h) {
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0d152a');
    bg.addColorStop(1, '#121c36');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Board backing card
    g.save();
    g.fillStyle = 'rgba(23, 34, 59, 0.85)';
    g.strokeStyle = 'rgba(255,255,255,0.12)';
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(this.ox - 28, this.oy - 28, this.size + 56, this.size + 56, 26);
    g.fill();
    g.stroke();
    g.restore();

    // Faint unplaced grid guides
    g.strokeStyle = 'rgba(255,255,255,0.08)';
    g.lineWidth = 4;
    g.lineCap = 'round';
    for (let r = 0; r < DOTS; r++) {
      g.beginPath(); g.moveTo(this.ox, this.oy + r * this.step); g.lineTo(this.ox + this.size, this.oy + r * this.step); g.stroke();
    }
    for (let c = 0; c < DOTS; c++) {
      g.beginPath(); g.moveTo(this.ox + c * this.step, this.oy); g.lineTo(this.ox + c * this.step, this.oy + this.size); g.stroke();
    }

    // Completed boxes
    for (let r = 0; r < BOXES; r++) {
      for (let c = 0; c < BOXES; c++) {
        const owner = this.boxes[r][c];
        if (!owner) continue;
        const t = this.boxAnims[r][c];
        const bx = this.ox + c * this.step;
        const by = this.oy + r * this.step;
        const pad = 6;
        g.save();
        g.fillStyle = owner === 'red' ? `rgba(255, 77, 109, ${0.32 * t})` : `rgba(47, 128, 255, ${0.32 * t})`;
        g.beginPath();
        g.roundRect(bx + pad, by + pad, this.step - pad * 2, this.step - pad * 2, 10);
        g.fill();
        g.fillStyle = owner === 'red' ? '#ff8fa3' : '#93c5fd';
        g.globalAlpha = t;
        g.font = `900 ${Math.floor(this.step * 0.34)}px system-ui, sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(owner === 'red' ? 'R' : 'B', bx + this.step / 2, by + this.step / 2);
        g.restore();
      }
    }

    // Hover edge preview
    if (this.hoverEdge && !this.finishedRound && !(this.ctx.mode === 'ai' && this.turn === 'blue')) {
      const e = this.hoverEdge;
      g.save();
      g.strokeStyle = this.turn === 'red' ? 'rgba(255, 77, 109, 0.5)' : 'rgba(47, 128, 255, 0.5)';
      g.lineWidth = 10;
      g.lineCap = 'round';
      this.strokeEdge(g, e.type, e.r, e.c);
      g.restore();
    }

    // Claimed edges
    g.lineWidth = 8;
    g.lineCap = 'round';
    for (let r = 0; r < DOTS; r++) {
      for (let c = 0; c < BOXES; c++) {
        const p = this.hEdges[r][c];
        if (!p) continue;
        g.strokeStyle = p === 'red' ? '#ff4d6d' : '#2f80ff';
        this.strokeEdge(g, 'h', r, c);
      }
    }
    for (let r = 0; r < BOXES; r++) {
      for (let c = 0; c < DOTS; c++) {
        const p = this.vEdges[r][c];
        if (!p) continue;
        g.strokeStyle = p === 'red' ? '#ff4d6d' : '#2f80ff';
        this.strokeEdge(g, 'v', r, c);
      }
    }

    // Dots
    for (let r = 0; r < DOTS; r++) {
      for (let c = 0; c < DOTS; c++) {
        const dx = this.ox + c * this.step;
        const dy = this.oy + r * this.step;
        g.fillStyle = '#f8fafc';
        g.beginPath();
        g.arc(dx, dy, 7, 0, Math.PI * 2);
        g.fill();
      }
    }
  },

  strokeEdge(g, type, r, c) {
    g.beginPath();
    if (type === 'h') {
      g.moveTo(this.ox + c * this.step, this.oy + r * this.step);
      g.lineTo(this.ox + (c + 1) * this.step, this.oy + r * this.step);
    } else {
      g.moveTo(this.ox + c * this.step, this.oy + r * this.step);
      g.lineTo(this.ox + c * this.step, this.oy + (r + 1) * this.step);
    }
    g.stroke();
  },

  destroy() {},
};
