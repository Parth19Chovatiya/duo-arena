// Rock Paper Scissors — First to 5! Pattern-reading AI on Balanced/Fierce.
const WIN_SCORE = 5;
const ITEMS = [
  { id: 0, label: 'ROCK', emoji: '✊' },
  { id: 1, label: 'PAPER', emoji: '✋' },
  { id: 2, label: 'SCISSORS', emoji: '✌️' },
];

export default {
  id: 'rps',
  init(ctx) {
    this.ctx = ctx;
    this.score = { red: 0, blue: 0 };
    this.picks = { red: null, blue: null };
    this.phase = 'pick'; // 'pick' | 'reveal'
    this.revealTimer = 0;
    this.banner = 'CHOOSE YOUR MOVE!';
    this.bannerCol = '#fbbf24';
    this.history = [];
    this.buttons = { red: [], blue: [] };

    ctx.input.bind({
      pointerDown: (p) => {
        if (!this.ctx.isActive() || this.phase !== 'pick') return;
        for (const side of ['red', 'blue']) {
          if (side === 'blue' && this.ctx.mode === 'ai') continue;
          if (this.ctx.online && side !== this.ctx.online.role) continue;
          for (const b of this.buttons[side]) {
            if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
              this.select(side, b.id);
              return;
            }
          }
        }
      },
      keyDown: (code) => {
        if (!this.ctx.isActive() || this.phase !== 'pick') return;
        const r = { KeyA: 0, KeyS: 1, KeyD: 2 };
        const b = { ArrowLeft: 0, ArrowDown: 1, ArrowRight: 2 };
        if (this.ctx.online) {
          if (code in r) this.select(this.ctx.online.role, r[code]);
          else if (code in b) this.select(this.ctx.online.role, b[code]);
          return;
        }
        if (code in r) this.select('red', r[code]);
        if (code in b && this.ctx.mode === '2p') this.select('blue', b[code]);
      },
    });

    if (ctx.online) {
      ctx.online.on('move', (msg) => {
        if (typeof msg.move === 'number' && msg.from) {
          this.select(msg.from, msg.move, true);
        }
      });
    }
  },

  select(side, move, fromRemote = false) {
    if (this.picks[side] !== null) return;
    this.picks[side] = move;
    this.ctx.sound('click');
    if (this.ctx.online && !fromRemote) {
      this.ctx.online.send('move', { move });
    }
    if (this.ctx.mode === 'ai' && side === 'red') {
      this.picks.blue = this.aiMove();
    }
    if (this.picks.red !== null && this.picks.blue !== null) {
      this.resolve();
    }
  },

  aiMove() {
    const diff = this.ctx.difficulty;
    if (diff !== 'easy' && this.history.length >= 2) {
      // Counter player's most frequent move
      const counts = [0, 0, 0];
      for (const m of this.history.slice(-5)) counts[m]++;
      const most = counts.indexOf(Math.max(...counts));
      const chance = diff === 'medium' ? 0.45 : 0.65;
      if (Math.random() < chance) return (most + 1) % 3;
    }
    return Math.floor(Math.random() * 3);
  },

  resolve() {
    this.phase = 'reveal';
    this.revealTimer = 1.25;
    const r = this.picks.red;
    const b = this.picks.blue;
    this.history.push(r);
    const { w, h } = this.ctx.getSize();

    if (r === b) {
      this.banner = 'DRAW! GO AGAIN';
      this.bannerCol = '#fbbf24';
      this.ctx.sound('fake');
    } else if ((r + 1) % 3 === b) {
      this.score.blue++;
      this.ctx.setScore(this.score.red, this.score.blue);
      this.banner = this.ctx.mode === 'ai' ? 'AI WINS!' : 'BLUE WINS!';
      this.bannerCol = '#2f80ff';
      this.ctx.sound('score');
      this.ctx.vfx.burst(w * 0.72, h * 0.44, '#2f80ff', 22, 220, 4);
    } else {
      this.score.red++;
      this.ctx.setScore(this.score.red, this.score.blue);
      this.banner = 'RED WINS!';
      this.bannerCol = '#ff4d6d';
      this.ctx.sound('score');
      this.ctx.vfx.burst(w * 0.28, h * 0.44, '#ff4d6d', 22, 220, 4);
    }
  },

  update(dt, active) {
    if (!active) return;
    if (this.phase === 'reveal') {
      this.revealTimer -= dt;
      if (this.revealTimer <= 0) {
        if (this.score.red >= WIN_SCORE) return this.ctx.finish('red');
        if (this.score.blue >= WIN_SCORE) return this.ctx.finish('blue');
        this.picks = { red: null, blue: null };
        this.phase = 'pick';
        this.banner = 'CHOOSE YOUR MOVE!';
        this.bannerCol = '#fbbf24';
      }
    }
  },

  render(g, w, h) {
    const portrait = h > w * 1.08;
    if (portrait) {
      g.fillStyle = '#0e1d3b'; g.fillRect(0, 0, w, h / 2);
      g.fillStyle = '#24101f'; g.fillRect(0, h / 2, w, h / 2);
      g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    } else {
      g.fillStyle = '#24101f'; g.fillRect(0, 0, w / 2, h);
      g.fillStyle = '#0e1d3b'; g.fillRect(w / 2, 0, w / 2, h);
      g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
    }

    // Banner
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `900 ${portrait ? 20 : 28}px system-ui, sans-serif`;
    g.fillStyle = this.bannerCol;
    g.fillText(this.banner, w / 2, portrait ? h / 2 : 58);
    g.restore();

    // Center reveal cards
    const cardW = portrait ? Math.min(w * 0.44, 150) : Math.min(w * 0.22, 160);
    const cardH = portrait ? Math.min(h * 0.16, 128) : Math.min(h * 0.28, 175);
    for (const side of ['red', 'blue']) {
      const cx = portrait ? w / 2 : (side === 'red' ? w * 0.28 : w * 0.72);
      const cy = portrait ? (side === 'blue' ? h * 0.31 : h * 0.69) : h * 0.36;
      const col = side === 'red' ? '#ff4d6d' : '#2f80ff';
      const chosen = this.picks[side];
      g.save();
      g.fillStyle = '#17223b';
      g.strokeStyle = chosen !== null ? col : 'rgba(255,255,255,0.16)';
      g.lineWidth = 4;
      g.beginPath();
      g.roundRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 22);
      g.fill(); g.stroke();
      g.textAlign = 'center'; g.textBaseline = 'middle';
      if (this.phase === 'reveal' && chosen !== null) {
        g.font = `${Math.floor(cardH * 0.46)}px system-ui, sans-serif`;
        g.fillText(ITEMS[chosen].emoji, cx, cy - 8);
        g.font = '900 13px system-ui, sans-serif';
        g.fillStyle = '#f8fafc';
        g.fillText(ITEMS[chosen].label, cx, cy + cardH * 0.34);
      } else {
        g.font = `900 ${Math.floor(cardH * 0.26)}px system-ui, sans-serif`;
        g.fillStyle = chosen !== null ? col : 'rgba(255,255,255,0.28)';
        g.fillText(chosen !== null ? 'READY' : '?', cx, cy);
      }
      g.restore();
    }

    // Choice buttons
    const btnW = portrait ? Math.min((w - 56) / 3, 114) : Math.min((w * 0.42 - 24) / 3, 120);
    const btnH = portrait ? 78 : 92;
    this.buttons.red = [];
    this.buttons.blue = [];

    for (const side of ['red', 'blue']) {
      const cx0 = portrait ? w / 2 : (side === 'red' ? w * 0.25 : w * 0.75);
      const totalW = btnW * 3 + 20;
      const sx = cx0 - totalW / 2;
      const by = portrait ? (side === 'blue' ? 42 : h - btnH - 48) : h - btnH - 64;
      const col = side === 'red' ? '#ff4d6d' : '#2f80ff';
      const locked = this.picks[side] !== null || (side === 'blue' && this.ctx.mode === 'ai');

      for (let i = 0; i < 3; i++) {
        const bx = sx + i * (btnW + 10);
        this.buttons[side].push({ x: bx, y: by, w: btnW, h: btnH, id: i });
        g.save();
        g.globalAlpha = locked ? 0.45 : 1;
        g.fillStyle = '#17223b';
        g.strokeStyle = col;
        g.lineWidth = 3;
        g.beginPath(); g.roundRect(bx, by, btnW, btnH, 16); g.fill(); g.stroke();
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = `${portrait ? 28 : 32}px system-ui, sans-serif`;
        g.fillText(ITEMS[i].emoji, bx + btnW / 2, by + btnH * 0.4);
        g.font = '800 10px system-ui, sans-serif';
        g.fillStyle = '#e2e8f0';
        g.fillText(ITEMS[i].label, bx + btnW / 2, by + btnH * 0.78);
        g.restore();
      }
    }
  },

  destroy() {},
};
