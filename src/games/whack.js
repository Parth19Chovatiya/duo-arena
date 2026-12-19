// Whack-a-Bot — Simultaneous 30s neon frenzy! Hit bots (+1), Gold (+2), dodge Bombs (-1).
const ROUND_TIME = 30;
const HOLES = 9;

export default {
  id: 'whack',
  init(ctx) {
    this.ctx = ctx;
    this.score = { red: 0, blue: 0 };
    this.timeLeft = ROUND_TIME;
    this.grids = {
      red: Array.from({ length: HOLES }, () => ({ type: null, t: 0, maxT: 1 })),
      blue: Array.from({ length: HOLES }, () => ({ type: null, t: 0, maxT: 1 })),
    };
    this.spawnTimer = 0.4;
    this.aiTimer = 0.6;
    this.rects = { red: [], blue: [] };

    ctx.input.bind({
      pointerDown: (p) => {
        if (!this.ctx.isActive()) return;
        for (const side of ['red', 'blue']) {
          if (side === 'blue' && this.ctx.mode === 'ai') continue;
          this.rects[side].forEach((r, idx) => {
            if (Math.hypot(p.x - r.cx, p.y - r.cy) <= r.rad * 1.1) {
              this.hit(side, idx);
            }
          });
        }
      },
    });
  },

  spawnBot(side) {
    const empties = [];
    this.grids[side].forEach((h, i) => { if (!h.type) empties.push(i); });
    if (!empties.length) return;
    const idx = empties[Math.floor(Math.random() * empties.length)];
    const roll = Math.random();
    const type = roll < 0.18 ? 'bomb' : (roll < 0.42 ? 'gold' : 'bot');
    const dur = type === 'gold' ? 0.95 : (type === 'bomb' ? 1.25 : 1.35);
    this.grids[side][idx] = { type, t: dur, maxT: dur };
  },

  hit(side, idx) {
    const cell = this.grids[side][idx];
    if (!cell || !cell.type) return;
    const r = this.rects[side][idx];
    const type = cell.type;
    cell.type = null;

    if (type === 'bomb') {
      this.score[side] = Math.max(0, this.score[side] - 1);
      this.ctx.sound('boom');
      this.ctx.haptic(28);
      this.ctx.vfx.shake(7, 0.18);
      if (r) {
        this.ctx.vfx.burst(r.cx, r.cy, '#ef4444', 14, 180, 4);
        this.ctx.vfx.text(r.cx, r.cy - 12, '-1', '#ef4444', 26, 0.6);
      }
    } else {
      const pts = type === 'gold' ? 2 : 1;
      this.score[side] += pts;
      this.ctx.sound(type === 'gold' ? 'score' : 'tap');
      this.ctx.haptic(12);
      const col = type === 'gold' ? '#fbbf24' : (side === 'red' ? '#ff4d6d' : '#2f80ff');
      if (r) {
        this.ctx.vfx.burst(r.cx, r.cy, col, 10, 150, 3);
        this.ctx.vfx.text(r.cx, r.cy - 12, `+${pts}`, col, 26, 0.6);
      }
    }
    this.ctx.setScore(this.score.red, this.score.blue);
  },

  update(dt, active) {
    if (!active) return;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft <= 0) {
      const w = this.score.red > this.score.blue ? 'red' : (this.score.blue > this.score.red ? 'blue' : 'tie');
      return this.ctx.finish(w);
    }

    for (const side of ['red', 'blue']) {
      for (const h of this.grids[side]) {
        if (h.type) {
          h.t -= dt;
          if (h.t <= 0) h.type = null;
        }
      }
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnBot('red');
      this.spawnBot('blue');
      this.spawnTimer = 0.55 + Math.random() * 0.35;
    }

    if (this.ctx.mode === 'ai') {
      const diff = this.ctx.difficulty;
      this.aiTimer -= dt;
      if (this.aiTimer <= 0) {
        const targets = [];
        this.grids.blue.forEach((h, i) => {
          if (h.type === 'gold' || h.type === 'bot') targets.push(i);
        });
        if (targets.length) {
          this.hit('blue', targets[Math.floor(Math.random() * targets.length)]);
        } else if (diff === 'easy') {
          const bombIdx = this.grids.blue.findIndex((h) => h.type === 'bomb');
          if (bombIdx >= 0 && Math.random() < 0.1) this.hit('blue', bombIdx);
        }
        const base = diff === 'easy' ? 0.92 : (diff === 'medium' ? 0.62 : 0.42);
        this.aiTimer = base + Math.random() * 0.28;
      }
    }
  },

  render(g, w, h) {
    const portrait = h > w * 1.08;

    if (portrait) {
      g.fillStyle = '#0c1c38'; g.fillRect(0, 0, w, h / 2);
      g.fillStyle = '#200f1b'; g.fillRect(0, h / 2, w, h / 2);
      g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    } else {
      g.fillStyle = '#200f1b'; g.fillRect(0, 0, w / 2, h);
      g.fillStyle = '#0c1c38'; g.fillRect(w / 2, 0, w / 2, h);
      g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
    }

    // Timer bar (center seam on portrait, top on desktop)
    const bw = Math.min(w * 0.68, 420);
    const bx = (w - bw) / 2;
    const by = portrait ? h / 2 - 7 : 22;
    g.fillStyle = 'rgba(15, 23, 42, 0.9)';
    g.beginPath(); g.roundRect(bx, by, bw, 14, 7); g.fill();
    const frac = this.timeLeft / ROUND_TIME;
    g.fillStyle = frac < 0.25 ? '#ef4444' : '#fbbf24';
    g.beginPath(); g.roundRect(bx, by, bw * frac, 14, 7); g.fill();

    g.save();
    g.textAlign = 'center';
    g.font = '900 16px system-ui, sans-serif';
    g.fillStyle = '#f8fafc';
    g.fillText(`${Math.ceil(this.timeLeft)}s`, w / 2, portrait ? by - 10 : by + 34);
    g.restore();

    // Draw both 3x3 boards (stacked on portrait mobile for big thumb-friendly holes!)
    const gridSz = portrait
      ? Math.min(w * 0.72, (h - 140) / 2, 270)
      : Math.min(w * 0.39, h * 0.64, 340);
    const step = gridSz / 3;

    for (const side of ['red', 'blue']) {
      const ox = portrait ? (w - gridSz) / 2 : (side === 'red' ? w * 0.25 : w * 0.75) - gridSz / 2;
      const oy = portrait
        ? (side === 'blue' ? (h / 2 - gridSz) / 2 + 8 : h / 2 + (h / 2 - gridSz) / 2 - 14)
        : (h - gridSz) / 2 + 20;
      this.rects[side] = [];
      const col = side === 'red' ? '#ff4d6d' : '#2f80ff';

      for (let i = 0; i < HOLES; i++) {
        const r = Math.floor(i / 3), c = i % 3;
        const hx = ox + (c + 0.5) * step;
        const hy = oy + (r + 0.5) * step;
        const rad = step * 0.36;
        this.rects[side].push({ cx: hx, cy: hy, rad });

        // Hole base
        g.fillStyle = '#070b14';
        g.beginPath();
        g.arc(hx, hy, rad, 0, Math.PI * 2);
        g.fill();
        g.lineWidth = 3;
        g.strokeStyle = 'rgba(255,255,255,0.14)';
        g.stroke();

        const cell = this.grids[side][i];
        if (cell.type) {
          const pop = Math.min(1, (cell.maxT - cell.t) * 8);
          const sc = 0.5 + pop * 0.5;
          g.save();
          g.translate(hx, hy);
          g.scale(sc, sc);
          if (cell.type === 'bomb') {
            g.fillStyle = '#1e293b';
            g.shadowColor = '#f97316';
            g.shadowBlur = 12;
            g.beginPath(); g.arc(0, 0, rad * 0.74, 0, Math.PI * 2); g.fill();
            g.lineWidth = 3;
            g.strokeStyle = '#f97316';
            g.stroke();
            g.shadowBlur = 0;
            // Fuse spark
            g.fillStyle = '#fbbf24';
            g.beginPath(); g.arc(rad * 0.34, -rad * 0.62, rad * 0.16, 0, Math.PI * 2); g.fill();
            g.fillStyle = '#fed7aa';
            g.font = `900 ${Math.floor(rad * 0.72)}px system-ui, sans-serif`;
            g.textAlign = 'center'; g.textBaseline = 'middle';
            g.fillText('!', 0, 2);
          } else if (cell.type === 'gold') {
            g.fillStyle = '#fbbf24';
            g.shadowColor = '#fbbf24';
            g.shadowBlur = 16;
            g.beginPath(); g.arc(0, 0, rad * 0.82, 0, Math.PI * 2); g.fill();
            g.fillStyle = '#111827';
            g.font = `900 ${Math.floor(rad * 0.78)}px system-ui, sans-serif`;
            g.textAlign = 'center'; g.textBaseline = 'middle';
            g.fillText('★', 0, 2);
          } else {
            g.fillStyle = col;
            g.shadowColor = col;
            g.shadowBlur = 14;
            g.beginPath(); g.arc(0, 0, rad * 0.76, 0, Math.PI * 2); g.fill();
            g.fillStyle = '#fff';
            g.beginPath();
            g.arc(-rad * 0.24, -rad * 0.12, rad * 0.12, 0, Math.PI * 2);
            g.arc(rad * 0.24, -rad * 0.12, rad * 0.12, 0, Math.PI * 2);
            g.fill();
          }
          g.restore();
        }
      }
    }
  },

  destroy() {},
};
