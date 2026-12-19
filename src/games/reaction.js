// Reaction Duel — First to 5 points (wait for GOLD signal; early tap = foul!)
const WIN_SCORE = 5;

export default {
  id: 'reaction',
  init(ctx) {
    this.ctx = ctx;
    this.score = { red: 0, blue: 0 };
    this.phase = 'waiting'; // 'waiting' | 'go' | 'resolved'
    this.waitTimer = 1.6;
    this.fakeTimer = 0;
    this.fakeMsg = '';
    this.resolveTimer = 0;
    this.signalAt = 0;
    this.aiReactTimer = 99;
    this.banner = 'WAIT...';
    this.bannerColor = '#94a3b8';
    this.lastMs = null;

    ctx.input.bind({
      pointerDown: (p) => {
        if (!this.ctx.isActive()) return;
        if (this.ctx.online) { this.tap(this.ctx.online.role); return; }
        const { w, h } = ctx.getSize();
        const portrait = h > w * 1.08;
        const isRed = portrait ? (p.y >= h / 2) : (p.x < w / 2);
        if (isRed) this.tap('red');
        else if (this.ctx.mode === '2p') this.tap('blue');
      },
      keyDown: (code) => {
        if (!this.ctx.isActive()) return;
        if (this.ctx.online) {
          if (['KeyA', 'Space', 'KeyL', 'Enter'].includes(code)) this.tap(this.ctx.online.role);
          return;
        }
        if (code === 'KeyA' || code === 'Space') this.tap('red');
        if ((code === 'KeyL' || code === 'Enter') && this.ctx.mode === '2p') this.tap('blue');
      },
    });

    if (ctx.online) {
      ctx.online.on('sync', (msg) => {
        if (msg.action === 'go') this.triggerGo(false);
        if (msg.action === 'next') this.nextRound(false);
      });
      ctx.online.on('move', (msg) => {
        if (msg.from) this.tap(msg.from, true, msg.ms);
      });
    }
  },

  onStart() {
    if (!this.ctx.online || this.ctx.online.isHost) this.nextRound();
  },

  nextRound(broadcast = true) {
    this.phase = 'waiting';
    this.waitTimer = this.ctx.online && !this.ctx.online.isHost ? 99 : (1.5 + Math.random() * 2.6);
    this.fakeTimer = this.ctx.online && !this.ctx.online.isHost ? 99 : (Math.random() < 0.55 ? 0.8 + Math.random() * 0.9 : 99);
    this.fakeMsg = '';
    this.banner = 'WAIT...';
    this.bannerColor = '#cbd5e1';
    this.lastMs = null;
    this.aiReactTimer = 99;
    if (this.ctx.online?.isHost && broadcast) {
      this.ctx.online.send('sync', { action: 'next' });
    }
  },

  triggerGo(broadcast = true) {
    this.phase = 'go';
    this.fakeMsg = '';
    this.signalAt = performance.now();
    this.banner = 'TAP NOW!';
    this.bannerColor = '#fbbf24';
    this.ctx.sound('signal');
    this.ctx.vfx.ring(this.ctx.getSize().w / 2, this.ctx.getSize().h / 2, '#fbbf24', 200, 0.4);
    this.ctx.vfx.flash('#fbbf24', 0.16);
    if (this.ctx.online?.isHost && broadcast) {
      this.ctx.online.send('sync', { action: 'go' });
    }
    if (this.ctx.mode === 'ai') {
      const diff = this.ctx.difficulty;
      const base = diff === 'easy' ? 0.52 : (diff === 'medium' ? 0.31 : 0.21);
      this.aiReactTimer = base + Math.random() * 0.14;
    }
  },

  tap(player, fromRemote = false, remoteMs = null) {
    if (this.phase === 'resolved') return;
    const ms = remoteMs ?? Math.max(1, Math.round(performance.now() - this.signalAt));
    if (this.ctx.online && !fromRemote) {
      this.ctx.online.send('move', { ms: this.phase === 'go' ? ms : null });
    }
    const { w, h } = this.ctx.getSize();
    const px = player === 'red' ? w * 0.25 : w * 0.75;

    if (this.phase === 'waiting') {
      // Early foul! Opponent gets the point
      const opp = player === 'red' ? 'blue' : 'red';
      this.score[opp]++;
      this.ctx.setScore(this.score.red, this.score.blue);
      this.ctx.sound('foul');
      this.ctx.haptic(35);
      this.ctx.vfx.shake(9, 0.22);
      this.ctx.vfx.flash('#ff4d6d', 0.22);
      this.ctx.vfx.text(px, h * 0.5, 'TOO EARLY!', '#fbbf24', 32, 0.9);
      this.phase = 'resolved';
      this.resolveTimer = 1.15;
      this.banner = opp === 'red' ? 'RED +1 (FOUL)' : (this.ctx.mode === 'ai' ? 'AI +1 (FOUL)' : 'BLUE +1 (FOUL)');
      this.bannerColor = opp === 'red' ? '#ff4d6d' : '#2f80ff';
      return;
    }

    if (this.phase === 'go') {
      const shownMs = remoteMs ?? Math.max(1, Math.round(performance.now() - this.signalAt));
      this.lastMs = shownMs;
      this.score[player]++;
      this.ctx.setScore(this.score.red, this.score.blue);
      this.ctx.sound('score');
      this.ctx.haptic(28);
      const col = player === 'red' ? '#ff4d6d' : '#2f80ff';
      this.ctx.vfx.burst(px, h * 0.5, col, 26, 280, 5);
      this.ctx.vfx.ring(w / 2, h / 2, col, 160, 0.4);
      this.ctx.vfx.flash(col, 0.22);
      this.ctx.vfx.text(px, h * 0.42, `${shownMs} ms`, '#ffffff', 34, 1.0);
      this.phase = 'resolved';
      this.resolveTimer = 1.15;
      this.banner = player === 'red' ? 'RED WINS ROUND!' : (this.ctx.mode === 'ai' ? 'AI WINS ROUND!' : 'BLUE WINS ROUND!');
      this.bannerColor = col;
    }
  },

  update(dt, active) {
    if (!active) return;

    if (this.phase === 'waiting') {
      this.waitTimer -= dt;
      this.fakeTimer -= dt;
      if (this.fakeTimer <= 0 && this.waitTimer > 0.55) {
        this.fakeTimer = 99;
        this.fakeMsg = 'HOLD!';
        this.ctx.sound('fake');
        this.ctx.vfx.ring(this.ctx.getSize().w / 2, this.ctx.getSize().h / 2, '#94a3b8', 110, 0.3);
      }
      if (this.waitTimer <= 0) {
        this.triggerGo(true);
      }
    } else if (this.phase === 'go') {
      if (this.ctx.mode === 'ai') {
        this.aiReactTimer -= dt;
        if (this.aiReactTimer <= 0) this.tap('blue');
      }
    } else if (this.phase === 'resolved') {
      this.resolveTimer -= dt;
      if (this.resolveTimer <= 0) {
        if (this.score.red >= WIN_SCORE) return this.ctx.finish('red');
        if (this.score.blue >= WIN_SCORE) return this.ctx.finish('blue');
        this.nextRound();
      }
    }
  },

  render(g, w, h) {
    const portrait = h > w * 1.08;

    // Split Red / Blue zones (Top/Bottom on portrait mobile, Left/Right on PC!)
    if (portrait) {
      const blueBg = g.createLinearGradient(0, 0, 0, h / 2);
      blueBg.addColorStop(0, this.phase === 'go' ? '#1e3a8a' : '#0f2042');
      blueBg.addColorStop(1, '#0a1226');
      g.fillStyle = blueBg;
      g.fillRect(0, 0, w, h / 2);

      const redBg = g.createLinearGradient(0, h / 2, 0, h);
      redBg.addColorStop(0, this.phase === 'go' ? '#7f1d3a' : '#2d1221');
      redBg.addColorStop(1, '#180d18');
      g.fillStyle = redBg;
      g.fillRect(0, h / 2, w, h / 2);

      g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    } else {
      const redBg = g.createLinearGradient(0, 0, w / 2, h);
      redBg.addColorStop(0, this.phase === 'go' ? '#7f1d3a' : '#2d1221');
      redBg.addColorStop(1, '#180d18');
      g.fillStyle = redBg;
      g.fillRect(0, 0, w / 2, h);

      const blueBg = g.createLinearGradient(w / 2, 0, w, h);
      blueBg.addColorStop(0, this.phase === 'go' ? '#1e3a8a' : '#0f2042');
      blueBg.addColorStop(1, '#0a1226');
      g.fillStyle = blueBg;
      g.fillRect(w / 2, 0, w / 2, h);

      g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
    }

    // Zone labels
    g.save();
    g.font = '900 15px system-ui, sans-serif';
    g.textAlign = 'center';
    if (portrait) {
      g.fillStyle = 'rgba(47, 128, 255, 0.88)';
      g.fillText(this.ctx.mode === 'ai' ? 'AI OPPONENT' : 'BLUE · TAP TOP', w / 2, 56);
      g.fillStyle = 'rgba(255, 77, 109, 0.88)';
      g.fillText('RED · TAP BOTTOM', w / 2, h - 54);
    } else {
      g.fillStyle = 'rgba(255, 77, 109, 0.85)';
      g.fillText('RED · TAP OR [A]', w * 0.25, h - 54);
      g.fillStyle = 'rgba(47, 128, 255, 0.85)';
      g.fillText(this.ctx.mode === 'ai' ? 'AI OPPONENT' : 'BLUE · TAP OR [L]', w * 0.75, h - 54);
    }
    g.restore();

    // Center signal orb
    const orbR = Math.min(w, h) * 0.17;
    const isGo = this.phase === 'go';
    g.save();
    if (isGo) {
      g.shadowColor = '#fbbf24';
      g.shadowBlur = 45;
      g.fillStyle = '#fbbf24';
    } else if (this.fakeMsg) {
      g.fillStyle = '#64748b';
    } else {
      g.fillStyle = '#1e293b';
    }
    g.beginPath();
    g.arc(w / 2, h / 2, orbR, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = isGo ? '#ffffff' : 'rgba(255,255,255,0.22)';
    g.stroke();
    g.restore();

    // Center text inside orb
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `900 ${Math.max(20, Math.floor(orbR * 0.34))}px system-ui, sans-serif`;
    g.fillStyle = isGo ? '#111827' : '#f8fafc';
    g.fillText(isGo ? 'TAP!' : (this.fakeMsg || 'WAIT'), w / 2, h / 2);

    // Top status banner
    g.font = '900 26px system-ui, sans-serif';
    g.fillStyle = this.bannerColor;
    g.fillText(this.banner, w / 2, Math.max(46, h * 0.14));
    g.restore();
  },

  destroy() {},
};
