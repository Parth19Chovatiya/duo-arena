// Memory Duel — Match pairs on a 4x4 grid. Match = +1 & bonus turn!
const GRID = 4;
const SYMBOLS = [
  { glyph: '★', color: '#fbbf24' },
  { glyph: '◆', color: '#38bdf8' },
  { glyph: '♥', color: '#ff4d6d' },
  { glyph: '⚡', color: '#facc15' },
  { glyph: '♣', color: '#34d399' },
  { glyph: '▲', color: '#a78bfa' },
  { glyph: '●', color: '#fb923c' },
  { glyph: '✦', color: '#f472b6' },
];

export default {
  id: 'memory',
  init(ctx) {
    this.ctx = ctx;
    this.score = { red: 0, blue: 0 };
    this.turn = 'red';
    this.flipped = [];
    this.resolveTimer = 0;
    this.aiTimer = 0;
    this.aiPendingSecond = null;
    this.memoryMap = new Map(); // index -> symbolId
    this.computeLayout(ctx.width, ctx.height);
    this.setupCards();

    ctx.input.bind({
      pointerDown: (p) => {
        if (!this.ctx.isActive() || this.resolveTimer > 0) return;
        if (this.ctx.mode === 'ai' && this.turn === 'blue') return;
        if (this.ctx.online && this.turn !== this.ctx.online.role) return;
        const idx = this.cardAt(p.x, p.y);
        if (idx >= 0 && !this.cards[idx]?.open && !this.cards[idx]?.matched) {
          if (this.ctx.online) this.ctx.online.send('move', { idx });
          this.flipCard(idx);
        }
      },
    });

    if (ctx.online) {
      ctx.online.on('move', (msg) => {
        if (typeof msg.idx === 'number') this.flipCard(msg.idx);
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
    const size = Math.min(w * 0.86, h * 0.74, 430);
    this.gap = Math.max(8, size * 0.032);
    this.cardSz = (size - this.gap * (GRID - 1)) / GRID;
    this.ox = (w - size) / 2;
    this.oy = (h - size) / 2 - 4;
  },

  setupCards() {
    const deck = [];
    for (let i = 0; i < 8; i++) deck.push(i, i);
    // Deterministic seeded shuffle in online mode so both devices see the exact same deck
    let seed = this.ctx.online ? (this.ctx.online.seed >>> 0) : (Math.random() * 1e9) >>> 0;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    this.cards = deck.map((sym) => ({ sym, open: false, matched: null, flip: 0 }));
  },

  cardAt(x, y) {
    for (let i = 0; i < 16; i++) {
      const r = Math.floor(i / GRID), c = i % GRID;
      const cx = this.ox + c * (this.cardSz + this.gap);
      const cy = this.oy + r * (this.cardSz + this.gap);
      if (x >= cx && x <= cx + this.cardSz && y >= cy && y <= cy + this.cardSz) return i;
    }
    return -1;
  },

  flipCard(idx) {
    const card = this.cards[idx];
    if (!card || card.open || card.matched || this.flipped.includes(idx)) return;
    card.open = true;
    this.flipped.push(idx);
    this.ctx.sound('place');
    this.ctx.haptic(8);

    // AI remembers card based on difficulty
    const memChance = this.ctx.difficulty === 'easy' ? 0.35 : (this.ctx.difficulty === 'medium' ? 0.7 : 0.98);
    if (Math.random() < memChance) this.memoryMap.set(idx, card.sym);

    if (this.flipped.length === 2) {
      this.resolveTimer = 0.72;
    }
  },

  aiStep() {
    const hidden = this.cards.map((c, i) => (!c.open && !c.matched ? i : -1)).filter((i) => i >= 0);
    if (!hidden.length) return;

    if (this.flipped.length === 0) {
      // Check if AI knows a complete pair
      const bySym = new Map();
      for (const idx of hidden) {
        if (!this.memoryMap.has(idx)) continue;
        const s = this.memoryMap.get(idx);
        if (bySym.has(s)) {
          const first = bySym.get(s);
          this.aiPendingSecond = idx;
          this.flipCard(first);
          this.aiTimer = 0.48;
          return;
        }
        bySym.set(s, idx);
      }
      // Otherwise pick random unknown card
      const pick = hidden[Math.floor(Math.random() * hidden.length)];
      this.aiPendingSecond = null;
      this.flipCard(pick);
      this.aiTimer = 0.48;
    } else if (this.flipped.length === 1) {
      const firstIdx = this.flipped[0];
      const firstSym = this.cards[firstIdx].sym;
      if (this.aiPendingSecond !== null && hidden.includes(this.aiPendingSecond)) {
        const sIdx = this.aiPendingSecond;
        this.aiPendingSecond = null;
        this.flipCard(sIdx);
        return;
      }
      const match = hidden.find((i) => this.memoryMap.get(i) === firstSym);
      const pick = match !== undefined ? match : hidden[Math.floor(Math.random() * hidden.length)];
      this.flipCard(pick);
    }
  },

  update(dt, active) {
    // Animate flip progress
    for (const c of this.cards) {
      const target = c.open || c.matched ? 1 : 0;
      c.flip += (target - c.flip) * Math.min(1, dt * 12);
    }
    if (!active) return;

    if (this.resolveTimer > 0) {
      this.resolveTimer -= dt;
      if (this.resolveTimer <= 0) {
        const [a, b] = this.flipped;
        this.flipped = [];
        if (this.cards[a].sym === this.cards[b].sym) {
          this.cards[a].matched = this.turn;
          this.cards[b].matched = this.turn;
          this.memoryMap.delete(a);
          this.memoryMap.delete(b);
          this.score[this.turn]++;
          this.ctx.setScore(this.score.red, this.score.blue);
          this.ctx.sound('score');
          this.ctx.haptic(20);
          const col = this.turn === 'red' ? '#ff4d6d' : '#2f80ff';
          for (const idx of [a, b]) {
            const r = Math.floor(idx / GRID), c = idx % GRID;
            const px = this.ox + c * (this.cardSz + this.gap) + this.cardSz / 2;
            const py = this.oy + r * (this.cardSz + this.gap) + this.cardSz / 2;
            this.ctx.vfx.burst(px, py, col, 10, 140, 3);
          }
          if (this.cards.every((c) => c.matched)) {
            const w = this.score.red > this.score.blue ? 'red' : (this.score.blue > this.score.red ? 'blue' : 'tie');
            return this.ctx.finish(w);
          }
          this.ctx.setTurn(this.turn);
          if (this.ctx.mode === 'ai' && this.turn === 'blue') this.aiTimer = 0.55;
        } else {
          this.cards[a].open = false;
          this.cards[b].open = false;
          this.ctx.sound('wall');
          this.turn = this.turn === 'red' ? 'blue' : 'red';
          this.ctx.setTurn(this.turn);
          if (this.ctx.mode === 'ai' && this.turn === 'blue') this.aiTimer = 0.55;
        }
      }
      return;
    }

    if (this.ctx.mode === 'ai' && this.turn === 'blue' && this.flipped.length < 2) {
      this.aiTimer -= dt;
      if (this.aiTimer <= 0) this.aiStep();
    }
  },

  render(g, w, h) {
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(1, '#1a153a');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    for (let i = 0; i < 16; i++) {
      const card = this.cards[i];
      const r = Math.floor(i / GRID), c = i % GRID;
      const cx = this.ox + c * (this.cardSz + this.gap) + this.cardSz / 2;
      const cy = this.oy + r * (this.cardSz + this.gap) + this.cardSz / 2;
      const scaleX = Math.max(0.06, Math.abs(Math.cos(card.flip * Math.PI)));
      const showFront = card.flip >= 0.5;

      g.save();
      g.translate(cx, cy);
      g.scale(scaleX, 1);

      const hs = this.cardSz / 2;
      g.beginPath();
      g.roundRect(-hs, -hs, this.cardSz, this.cardSz, 14);
      if (showFront) {
        const sym = SYMBOLS[card.sym];
        g.fillStyle = card.matched
          ? (card.matched === 'red' ? '#4c1d2e' : '#172d5c')
          : '#1e293b';
        g.fill();
        g.lineWidth = card.matched ? 3.5 : 2.5;
        g.strokeStyle = card.matched
          ? (card.matched === 'red' ? '#ff4d6d' : '#2f80ff')
          : 'rgba(255,255,255,0.28)';
        g.stroke();
        g.fillStyle = sym.color;
        g.font = `900 ${Math.floor(this.cardSz * 0.44)}px system-ui, sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(sym.glyph, 0, 2);
      } else {
        const grad = g.createLinearGradient(-hs, -hs, hs, hs);
        grad.addColorStop(0, '#27385c');
        grad.addColorStop(1, '#192642');
        g.fillStyle = grad;
        g.fill();
        g.lineWidth = 2;
        g.strokeStyle = 'rgba(255,255,255,0.14)';
        g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.22)';
        g.font = `900 ${Math.floor(this.cardSz * 0.34)}px system-ui, sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('?', 0, 1);
      }
      g.restore();
    }
  },

  destroy() {},
};
