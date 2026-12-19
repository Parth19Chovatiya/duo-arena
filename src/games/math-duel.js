// Math Blitz — First to 5 correct answers! Wrong tap = rival +1!
const WIN_SCORE = 5;

export default {
  id: 'math-duel',
  init(ctx) {
    this.ctx = ctx;
    this.score = { red: 0, blue: 0 };
    this.resolved = false;
    this.roundTimer = 0;
    this.aiTimer = 99;
    this.buttons = { red: [], blue: [] };
    if (!ctx.online || ctx.online.isHost) {
      this.makeQuestion();
    } else {
      this.question = 'SYNCING...';
      this.options = [0, 0, 0, 0];
      this.correct = -1;
      this.resolved = true;
    }

    if (ctx.online) {
      ctx.online.on('sync', (msg) => {
        if (msg.question) {
          this.question = msg.question;
          this.correct = msg.correct;
          this.options = msg.options;
          this.resolved = false;
          this.feedback = '';
          this.feedbackColor = '#fbbf24';
        }
      });
      ctx.online.on('move', (msg) => {
        if (typeof msg.val === 'number' && msg.from) {
          this.answer(msg.from, msg.val, true);
        }
      });
    }

    ctx.input.bind({
      pointerDown: (p) => {
        if (!this.ctx.isActive() || this.resolved) return;
        for (const side of ['red', 'blue']) {
          if (side === 'blue' && this.ctx.mode === 'ai') continue;
          if (this.ctx.online && side !== this.ctx.online.role) continue;
          for (const b of this.buttons[side]) {
            if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
              this.answer(side, b.val);
              return;
            }
          }
        }
      },
      keyDown: (code) => {
        if (!this.ctx.isActive() || this.resolved) return;
        const rKeys = ['Digit1', 'Digit2', 'Digit3', 'Digit4'];
        const bKeys = ['Digit7', 'Digit8', 'Digit9', 'Digit0'];
        if (this.ctx.online) {
          const idx = rKeys.indexOf(code) >= 0 ? rKeys.indexOf(code) : bKeys.indexOf(code);
          if (idx >= 0 && this.options[idx] !== undefined) this.answer(this.ctx.online.role, this.options[idx]);
          return;
        }
        const ri = rKeys.indexOf(code);
        if (ri >= 0 && this.options[ri] !== undefined) this.answer('red', this.options[ri]);
        const bi = bKeys.indexOf(code);
        if (bi >= 0 && this.ctx.mode === '2p' && this.options[bi] !== undefined) this.answer('blue', this.options[bi]);
      },
    });
  },

  onStart() {
    if (this.ctx.online?.isHost) {
      this.ctx.online.send('sync', { question: this.question, correct: this.correct, options: this.options });
    }
  },

  makeQuestion() {
    const ops = ['+', '-', '×'];
    const op = ops[Math.floor(Math.random() * ops.length)];
    let a, b, ans;
    if (op === '+') {
      a = 3 + Math.floor(Math.random() * 19);
      b = 3 + Math.floor(Math.random() * 19);
      ans = a + b;
    } else if (op === '-') {
      a = 8 + Math.floor(Math.random() * 20);
      b = 2 + Math.floor(Math.random() * (a - 2));
      ans = a - b;
    } else {
      a = 2 + Math.floor(Math.random() * 9);
      b = 2 + Math.floor(Math.random() * 9);
      ans = a * b;
    }
    const opts = new Set([ans]);
    while (opts.size < 4) {
      const delta = (Math.floor(Math.random() * 7) + 1) * (Math.random() < 0.5 ? 1 : -1);
      const fake = ans + delta;
      if (fake >= 0) opts.add(fake);
    }
    this.question = `${a} ${op} ${b} = ?`;
    this.correct = ans;
    this.options = Array.from(opts).sort(() => Math.random() - 0.5);
    this.resolved = false;
    this.feedback = '';
    this.feedbackColor = '#fbbf24';

    if (this.ctx.online?.isHost) {
      this.ctx.online.send('sync', { question: this.question, correct: this.correct, options: this.options });
    }

    if (this.ctx.mode === 'ai') {
      const diff = this.ctx.difficulty;
      const base = diff === 'easy' ? 3.8 : (diff === 'medium' ? 2.3 : 1.45);
      this.aiTimer = base + Math.random() * 1.1;
    }
  },

  answer(player, val, fromRemote = false) {
    if (this.resolved) return;
    if (this.ctx.online && !fromRemote) {
      this.ctx.online.send('move', { val });
    }
    this.resolved = true;
    const { w, h } = this.ctx.getSize();
    const correct = val === this.correct;
    const scorer = correct ? player : (player === 'red' ? 'blue' : 'red');
    this.score[scorer]++;
    this.ctx.setScore(this.score.red, this.score.blue);
    const col = scorer === 'red' ? '#ff4d6d' : '#2f80ff';

    if (correct) {
      this.ctx.sound('score');
      this.ctx.haptic(22);
      this.feedback = `${scorer === 'red' ? 'RED' : (this.ctx.mode === 'ai' ? 'AI' : 'BLUE')} CORRECT!`;
      this.ctx.vfx.burst(scorer === 'red' ? w * 0.25 : w * 0.75, h * 0.5, col, 22, 220, 4);
    } else {
      this.ctx.sound('foul');
      this.ctx.haptic(30);
      this.ctx.vfx.shake(8, 0.2);
      this.feedback = `WRONG! ANSWER: ${this.correct}`;
    }
    this.feedbackColor = col;
    this.roundTimer = 1.05;
  },

  update(dt, active) {
    if (!active) return;
    if (this.resolved) {
      this.roundTimer -= dt;
      if (this.roundTimer <= 0) {
        if (this.score.red >= WIN_SCORE) return this.ctx.finish('red');
        if (this.score.blue >= WIN_SCORE) return this.ctx.finish('blue');
        if (!this.ctx.online || this.ctx.online.isHost) {
          this.makeQuestion();
        }
      }
      return;
    }
    if (this.ctx.mode === 'ai') {
      this.aiTimer -= dt;
      if (this.aiTimer <= 0) {
        const diff = this.ctx.difficulty;
        const acc = diff === 'easy' ? 0.68 : (diff === 'medium' ? 0.85 : 0.96);
        const pick = Math.random() < acc
          ? this.correct
          : this.options.find((v) => v !== this.correct);
        this.answer('blue', pick);
      }
    }
  },

  render(g, w, h) {
    const portrait = h > w * 1.08;

    // Split backdrop: top/bottom on portrait phones, left/right on PC & landscape
    if (portrait) {
      g.fillStyle = '#0e1d3b'; g.fillRect(0, 0, w, h / 2);
      g.fillStyle = '#23101d'; g.fillRect(0, h / 2, w, h / 2);
      g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    } else {
      g.fillStyle = '#23101d'; g.fillRect(0, 0, w / 2, h);
      g.fillStyle = '#0e1d3b'; g.fillRect(w / 2, 0, w / 2, h);
      g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
    }

    // Question card
    const qw = portrait ? Math.min(w * 0.88, 360) : Math.min(w * 0.72, 420);
    const qh = portrait ? 78 : 98;
    const qx = (w - qw) / 2;
    const qy = portrait ? (h - qh) / 2 : Math.max(42, h * 0.14);
    g.save();
    g.fillStyle = '#17223b';
    g.strokeStyle = this.resolved ? this.feedbackColor : 'rgba(251, 191, 36, 0.55)';
    g.lineWidth = 3;
    g.beginPath();
    g.roundRect(qx, qy, qw, qh, 20);
    g.fill();
    g.stroke();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#f8fafc';
    g.font = `900 ${portrait ? 34 : 44}px system-ui, sans-serif`;
    g.fillText(this.question, w / 2, qy + qh / 2 + 2);
    if (this.feedback) {
      g.font = `900 ${portrait ? 15 : 18}px system-ui, sans-serif`;
      g.fillStyle = this.feedbackColor;
      g.fillText(this.feedback, w / 2, portrait ? qy - 16 : qy + qh + 26);
    }
    g.restore();

    this.buttons.red = [];
    this.buttons.blue = [];

    for (const side of ['red', 'blue']) {
      const col = side === 'red' ? '#ff4d6d' : '#2f80ff';
      const dark = side === 'red' ? '#4c1828' : '#132a57';
      const disabled = side === 'blue' && this.ctx.mode === 'ai';

      let gridW, bw, bh, gap, sx, padY;
      if (portrait) {
        gap = 10;
        gridW = Math.min(w * 0.86, 330);
        bw = (gridW - gap) / 2;
        const zoneH = (h - qh) / 2 - 66;
        bh = Math.min(82, (zoneH - gap) / 2);
        sx = (w - gridW) / 2;
        padY = side === 'blue' ? 46 : h / 2 + qh / 2 + 18;
      } else {
        gap = 12;
        const topY = qy + qh + 62;
        const availH = h - topY - 58;
        gridW = Math.min(w * 0.4, 290);
        bw = (gridW - gap) / 2;
        bh = Math.min(104, (availH - gap) / 2);
        const cx = side === 'red' ? w * 0.25 : w * 0.75;
        sx = cx - gridW / 2;
        padY = topY;
      }

      for (let i = 0; i < 4; i++) {
        const r = Math.floor(i / 2), c = i % 2;
        const bx = sx + c * (bw + gap);
        const by = padY + r * (bh + gap);
        const val = this.options[i];
        this.buttons[side].push({ x: bx, y: by, w: bw, h: bh, val });

        g.save();
        g.globalAlpha = disabled ? 0.55 : 1;
        g.fillStyle = this.resolved && val === this.correct ? '#14532d' : dark;
        g.strokeStyle = this.resolved && val === this.correct ? '#22c55e' : col;
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(bx, by, bw, bh, 16);
        g.fill();
        g.stroke();
        g.fillStyle = '#ffffff';
        g.font = `900 ${portrait ? 26 : 32}px system-ui, sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(String(val), bx + bw / 2, by + bh / 2);
        g.restore();
      }
    }
  },

  destroy() {},
};
