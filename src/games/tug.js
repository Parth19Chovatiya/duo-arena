// Tug of War — Best of 3 (haul the knot across your victory line!)
const WIN_ROUNDS = 2;

export default {
  id: 'tug',
  init(ctx) {
    this.ctx = ctx;
    this.score = { red: 0, blue: 0 };
    this.resetRound();

    ctx.input.bind({
      pointerDown: (p) => {
        if (!this.ctx.isActive()) return;
        if (this.ctx.online) { this.pull(this.ctx.online.role); return; }
        const { w, h } = ctx.getSize();
        const portrait = h > w * 1.08;
        const isRed = portrait ? (p.y >= h / 2) : (p.x < w / 2);
        if (isRed) this.pull('red');
        else if (this.ctx.mode === '2p') this.pull('blue');
      },
      keyDown: (code) => {
        if (!this.ctx.isActive()) return;
        if (this.ctx.online) {
          if (['KeyA', 'Space', 'KeyL', 'Enter'].includes(code)) this.pull(this.ctx.online.role);
          return;
        }
        if (code === 'KeyA' || code === 'Space') this.pull('red');
        if ((code === 'KeyL' || code === 'Enter') && this.ctx.mode === '2p') this.pull('blue');
      },
    });

    if (ctx.online) {
      ctx.online.on('move', (msg) => {
        if (msg.from) this.pull(msg.from, true);
      });
    }
  },

  resetRound() {
    this.pos = 0; // -1 (red wins) to +1 (blue wins)
    this.vel = 0;
    this.roundPause = 0;
    this.aiTimer = 0;
    this.redPulse = 0;
    this.bluePulse = 0;
    this.taps = { red: 0, blue: 0 };
  },

  pull(player, fromRemote = false) {
    if (this.roundPause > 0) return;
    if (this.ctx.online && !fromRemote) {
      this.ctx.online.send('move', {});
    }
    const force = 0.085;
    if (player === 'red') {
      this.vel -= force;
      this.redPulse = 1;
      this.taps.red++;
    } else {
      this.vel += force;
      this.bluePulse = 1;
      this.taps.blue++;
    }
    const { w, h } = this.ctx.getSize();
    const portrait = h > w * 1.08;
    const kx = portrait ? w / 2 : w / 2 + this.pos * (w * 0.34);
    const ky = portrait ? h / 2 - this.pos * (h * 0.3) : h / 2;
    const col = player === 'red' ? '#ff4d6d' : '#2f80ff';
    this.ctx.sound('tap');
    this.ctx.haptic(8);
    this.ctx.vfx.burst(kx, ky, col, 4, 120, 2.5);
  },

  update(dt, active) {
    this.redPulse = Math.max(0, this.redPulse - dt * 6);
    this.bluePulse = Math.max(0, this.bluePulse - dt * 6);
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

    // AI tapping rhythm
    if (this.ctx.mode === 'ai') {
      const diff = this.ctx.difficulty;
      const tps = diff === 'easy' ? 4.2 : (diff === 'medium' ? 6.4 : 8.4);
      this.aiTimer -= dt;
      if (this.aiTimer <= 0) {
        this.pull('blue');
        this.aiTimer = (1 / tps) * (0.75 + Math.random() * 0.5);
      }
    }

    this.pos += this.vel * dt * 7;
    this.vel *= Math.pow(0.76, dt * 60);
    // Subtle elastic pull keeps matches lively near edges
    this.pos = Math.max(-1.05, Math.min(1.05, this.pos));

    if (this.pos <= -1) this.winRound('red');
    else if (this.pos >= 1) this.winRound('blue');
  },

  winRound(winner) {
    this.score[winner]++;
    this.ctx.setScore(this.score.red, this.score.blue);
    this.ctx.sound('score');
    this.ctx.haptic(35);
    const { w, h } = this.ctx.getSize();
    const col = winner === 'red' ? '#ff4d6d' : '#2f80ff';
    this.ctx.vfx.shake(10, 0.25);
    this.ctx.vfx.flash(col, 0.22);
    this.ctx.vfx.burst(winner === 'red' ? w * 0.16 : w * 0.84, h / 2, col, 28, 300, 5);
    this.ctx.vfx.text(w / 2, h * 0.34, winner === 'red' ? 'RED PULLS IT!' : (this.ctx.mode === 'ai' ? 'AI PULLS IT!' : 'BLUE PULLS IT!'), col, 34, 0.95);
    this.roundPause = 1.1;
  },

  render(g, w, h) {
    const portrait = h > w * 1.08;

    if (portrait) {
      const cx = w / 2;
      const span = h * 0.27;
      const ky = h / 2 - this.pos * span; // pos=-1 -> Red wins (bottom), +1 -> Blue wins (top)

      g.fillStyle = `rgba(47, 128, 255, ${0.06 + this.bluePulse * 0.18})`;
      g.fillRect(0, 0, w, h / 2);
      g.fillStyle = `rgba(255, 77, 109, ${0.06 + this.redPulse * 0.18})`;
      g.fillRect(0, h / 2, w, h / 2);

      // Victory lines
      g.save();
      g.lineWidth = 6; g.setLineDash([10, 10]);
      g.strokeStyle = 'rgba(47, 128, 255, 0.7)';
      g.beginPath(); g.moveTo(cx - 100, h / 2 - span); g.lineTo(cx + 100, h / 2 - span); g.stroke();
      g.strokeStyle = 'rgba(255, 77, 109, 0.7)';
      g.beginPath(); g.moveTo(cx - 100, h / 2 + span); g.lineTo(cx + 100, h / 2 + span); g.stroke();
      g.setLineDash([]);
      g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(cx - 80, h / 2); g.lineTo(cx + 80, h / 2); g.stroke();
      g.restore();

      const blueY = Math.max(74, h * 0.13 - this.bluePulse * 8);
      const redY = Math.min(h - 118, h * 0.85 + this.redPulse * 8);
      g.save();
      g.lineCap = 'round';
      g.strokeStyle = '#ca8a04'; g.lineWidth = 18;
      g.beginPath(); g.moveTo(cx, blueY); g.lineTo(cx, redY); g.stroke();
      g.strokeStyle = '#fde047'; g.lineWidth = 7;
      g.setLineDash([14, 14]); g.lineDashOffset = this.pos * 120;
      g.beginPath(); g.moveTo(cx, blueY); g.lineTo(cx, redY); g.stroke();
      g.restore();

      this.drawPuller(g, cx, blueY, '#2f80ff', 1 + this.bluePulse * 0.16);
      this.drawPuller(g, cx, redY, '#ff4d6d', 1 + this.redPulse * 0.16);

      g.save();
      g.shadowColor = '#fbbf24'; g.shadowBlur = 20;
      g.fillStyle = '#fbbf24';
      g.beginPath(); g.arc(cx, ky, 22, 0, Math.PI * 2); g.fill();
      g.lineWidth = 4; g.strokeStyle = '#ffffff'; g.stroke();
      g.restore();

      g.save();
      g.textAlign = 'center'; g.font = '900 15px system-ui, sans-serif';
      g.fillStyle = 'rgba(47, 128, 255, 0.9)';
      g.fillText(this.ctx.mode === 'ai' ? 'AI TEAM' : 'MASH TOP', cx, 32);
      g.fillStyle = 'rgba(255, 77, 109, 0.9)';
      g.fillText('MASH BOTTOM', cx, h - 66);
      g.restore();
      return;
    }

    const cy = h / 2;
    const span = w * 0.34;
    const kx = w / 2 + this.pos * span;

    // Split tap zone backgrounds
    g.fillStyle = `rgba(255, 77, 109, ${0.06 + this.redPulse * 0.18})`;
    g.fillRect(0, 0, w / 2, h);
    g.fillStyle = `rgba(47, 128, 255, ${0.06 + this.bluePulse * 0.18})`;
    g.fillRect(w / 2, 0, w / 2, h);

    // Victory lines
    g.save();
    g.lineWidth = 6;
    g.setLineDash([10, 10]);
    g.strokeStyle = 'rgba(255, 77, 109, 0.7)';
    g.beginPath(); g.moveTo(w / 2 - span, cy - 110); g.lineTo(w / 2 - span, cy + 110); g.stroke();
    g.strokeStyle = 'rgba(47, 128, 255, 0.7)';
    g.beginPath(); g.moveTo(w / 2 + span, cy - 110); g.lineTo(w / 2 + span, cy + 110); g.stroke();
    g.setLineDash([]);
    g.strokeStyle = 'rgba(255,255,255,0.16)';
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(w / 2, cy - 85); g.lineTo(w / 2, cy + 85); g.stroke();
    g.restore();

    // Rope
    const redX = Math.max(36, w * 0.11 - this.redPulse * 10);
    const blueX = Math.min(w - 36, w * 0.89 + this.bluePulse * 10);
    g.save();
    g.lineCap = 'round';
    g.strokeStyle = '#ca8a04';
    g.lineWidth = 18;
    g.beginPath(); g.moveTo(redX, cy); g.lineTo(blueX, cy); g.stroke();
    g.strokeStyle = '#fde047';
    g.lineWidth = 7;
    g.setLineDash([14, 14]);
    g.lineDashOffset = -this.pos * 120;
    g.beginPath(); g.moveTo(redX, cy); g.lineTo(blueX, cy); g.stroke();
    g.restore();

    // Characters (Stylized team pullers)
    this.drawPuller(g, redX, cy, '#ff4d6d', 1 + this.redPulse * 0.16);
    this.drawPuller(g, blueX, cy, '#2f80ff', 1 + this.bluePulse * 0.16);

    // Center flag/knot
    g.save();
    g.shadowColor = '#fbbf24';
    g.shadowBlur = 20;
    g.fillStyle = '#fbbf24';
    g.beginPath();
    g.arc(kx, cy, 22, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = '#ffffff';
    g.stroke();
    // Flag ribbon
    g.fillStyle = this.pos < 0 ? '#ff4d6d' : (this.pos > 0 ? '#2f80ff' : '#fbbf24');
    g.beginPath();
    g.moveTo(kx, cy + 20);
    g.lineTo(kx - 14, cy + 56);
    g.lineTo(kx, cy + 46);
    g.lineTo(kx + 14, cy + 56);
    g.closePath();
    g.fill();
    g.restore();

    // Big tap hints
    g.save();
    g.textAlign = 'center';
    g.font = '900 18px system-ui, sans-serif';
    g.fillStyle = 'rgba(255, 77, 109, 0.85)';
    g.fillText('MASH LEFT / [A]', w * 0.25, h - 56);
    g.fillStyle = 'rgba(47, 128, 255, 0.85)';
    g.fillText(this.ctx.mode === 'ai' ? 'AI TEAM' : 'MASH RIGHT / [L]', w * 0.75, h - 56);
    g.restore();
  },

  drawPuller(g, x, y, color, scale) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.shadowColor = color;
    g.shadowBlur = 18;
    g.fillStyle = color;
    g.beginPath();
    g.arc(0, 0, 28, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = '#ffffff';
    g.stroke();
    g.restore();
  },

  destroy() {},
};
