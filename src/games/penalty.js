// Penalty Kick — Fixed & overhauled 3D-perspective stadium shootout! First to 3 goals.
const WIN_GOALS = 3;
const ZONES = ['LEFT', 'CENTER', 'RIGHT'];

export default {
  id: 'penalty',
  init(ctx) {
    this.ctx = ctx;
    this.score = { red: 0, blue: 0 };
    this.striker = 'red';
    this.phase = 'pick'; // 'pick' | 'flight' | 'result'
    this.choices = { red: null, blue: null };
    this.hoverZone = -1;
    this.flightT = 0;
    this.resultTimer = 0;
    this.lastOutcome = '';
    this.lastOutcomeColor = '#fbbf24';
    this.kicks = { red: [], blue: [] }; // true=goal, false=save
    this.ballSpin = 0;
    this.netShake = 0;
    this.computeLayout(ctx.width, ctx.height);

    ctx.input.bind({
      pointerMove: (p) => {
        if (this.phase !== 'pick') { this.hoverZone = -1; return; }
        this.hoverZone = this.zoneAt(p.x);
      },
      pointerDown: (p) => {
        if (!this.ctx.isActive() || this.phase !== 'pick') return;
        const zone = this.zoneAt(p.x);
        this.handleChoice(zone, 'pointer');
      },
      keyDown: (code) => {
        if (!this.ctx.isActive() || this.phase !== 'pick') return;
        const rMap = { KeyA: 0, KeyW: 1, KeyD: 2, Digit1: 0, Digit2: 1, Digit3: 2 };
        const bMap = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2 };
        if (code in rMap) {
          this.handleChoice(rMap[code], this.ctx.mode === 'ai' ? 'pointer' : 'red');
        } else if (code in bMap) {
          this.handleChoice(bMap[code], this.ctx.mode === 'ai' ? 'pointer' : 'blue');
        }
      },
    });
    if (ctx.online) {
      ctx.online.on('move', (msg) => {
        if (typeof msg.zone === 'number' && msg.from) {
          this.choices[msg.from] = msg.zone;
          if (this.choices.red !== null && this.choices.blue !== null && this.phase === 'pick') {
            this.launchShot();
          }
        }
      });
    }
  },

  handleChoice(zone, source) {
    if (zone < 0 || zone > 2) return;
    if (this.ctx.online) {
      const me = this.ctx.online.role;
      if (this.choices[me] !== null) return;
      this.choices[me] = zone;
      this.ctx.sound('click');
      this.ctx.online.send('move', { zone });
      if (this.choices.red !== null && this.choices.blue !== null) {
        this.launchShot();
      }
      return;
    }
    if (this.ctx.mode === 'ai') {
      this.choices.red = zone;
      this.choices.blue = this.aiPickZone();
      this.launchShot();
      return;
    }
    // 2P alternating secret pick: striker picks first, then keeper picks
    const keeper = this.striker === 'red' ? 'blue' : 'red';
    if (this.choices[this.striker] === null) {
      if (source !== 'pointer' && source !== this.striker) return;
      this.choices[this.striker] = zone;
      this.ctx.sound('click');
      this.ctx.setTurn(keeper);
    } else {
      if (source !== 'pointer' && source !== keeper) return;
      this.choices[keeper] = zone;
      this.launchShot();
    }
  },

  onStart() {
    this.ctx.setTurn(this.striker);
  },

  onResize(w, h) {
    this.computeLayout(w, h);
  },

  computeLayout(w, h) {
    this.w = w;
    this.h = h;
    this.gw = w < 560 ? w * 0.88 : Math.min(w * 0.72, 540);
    this.gh = w < 560 ? Math.min(h * 0.25, 195) : Math.min(h * 0.32, 215);
    this.gx = (w - this.gw) / 2;
    this.gy = Math.max(82, Math.min(h * 0.16, 150));
    this.horizon = this.gy + this.gh;
    this.ballStart = { x: w / 2, y: Math.min(h - 92, this.horizon + Math.max(150, (h - this.horizon) * 0.66)) };
  },

  // Anywhere on the screen left / center / right picks that lane!
  zoneAt(x) {
    if (x < this.w * 0.36) return 0;
    if (x > this.w * 0.64) return 2;
    return 1;
  },

  aiPickZone() {
    const diff = this.ctx.difficulty;
    if (this.striker === 'red' && this.choices.red !== null) {
      const readChance = diff === 'easy' ? 0.15 : (diff === 'medium' ? 0.32 : 0.45);
      if (Math.random() < readChance) return this.choices.red;
    }
    return Math.floor(Math.random() * 3);
  },

  launchShot() {
    this.phase = 'flight';
    this.flightT = 0;
    this.ctx.sound('dash');
  },

  zoneX(z) {
    return this.gx + this.gw * (z === 0 ? 0.18 : (z === 1 ? 0.5 : 0.82));
  },

  update(dt, active) {
    this.netShake = Math.max(0, this.netShake - dt * 3.5);
    if (!active) return;

    if (this.phase === 'flight') {
      this.flightT = Math.min(1, this.flightT + dt * 2.15);
      this.ballSpin += dt * 14;
      if (this.flightT >= 1) {
        const keeper = this.striker === 'red' ? 'blue' : 'red';
        const shotZ = this.choices[this.striker];
        const diveZ = this.choices[keeper];
        const saved = shotZ === diveZ;
        const bx = this.zoneX(shotZ);
        const by = this.gy + this.gh * 0.48;
        this.kicks[this.striker].push(!saved);

        if (saved) {
          this.lastOutcome = 'SAVED!';
          this.lastOutcomeColor = '#fbbf24';
          this.ctx.sound('wall');
          this.ctx.haptic(22);
          this.ctx.vfx.burst(bx, by, '#fbbf24', 20, 210, 4);
          this.ctx.vfx.ring(bx, by, '#fbbf24', 75, 0.35);
          this.ctx.vfx.text(this.w / 2, this.horizon + 54, 'SAVED!', '#fbbf24', 40, 0.95);
        } else {
          this.score[this.striker]++;
          this.ctx.setScore(this.score.red, this.score.blue);
          const col = this.striker === 'red' ? '#ff4d6d' : '#2f80ff';
          this.lastOutcome = 'GOAL!';
          this.lastOutcomeColor = col;
          this.netShake = 1;
          this.ctx.sound('score');
          this.ctx.haptic(34);
          this.ctx.vfx.burst(bx, by, col, 30, 270, 5);
          this.ctx.vfx.ring(bx, by, col, 95, 0.42);
          this.ctx.vfx.shake(10, 0.22);
          this.ctx.vfx.flash(col, 0.16);
          this.ctx.vfx.text(this.w / 2, this.horizon + 54, 'GOAL!', col, 46, 0.95);
        }
        this.phase = 'result';
        this.resultTimer = 1.1;
      }
    } else if (this.phase === 'result') {
      this.resultTimer -= dt;
      if (this.resultTimer <= 0) {
        if (this.score.red >= WIN_GOALS) return this.ctx.finish('red');
        if (this.score.blue >= WIN_GOALS) return this.ctx.finish('blue');
        this.striker = this.striker === 'red' ? 'blue' : 'red';
        this.choices = { red: null, blue: null };
        this.phase = 'pick';
        this.ctx.setTurn(this.striker);
      }
    }
  },

  render(g, w, h) {
    const horizon = this.horizon;

    // 1. Night stadium sky
    const sky = g.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#071122');
    sky.addColorStop(1, '#122645');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, horizon);

    // Crowd silhouette arc
    g.fillStyle = 'rgba(255,255,255,0.035)';
    for (let i = 0; i < 42; i++) {
      const cx = (w / 41) * i;
      const cy = horizon - 18 - (Math.sin(i * 1.7) * 14 + 14);
      g.beginPath();
      g.arc(cx, cy, 18, 0, Math.PI * 2);
      g.fill();
    }

    // Stadium floodlight bloom behind goal
    const glow = g.createRadialGradient(w / 2, this.gy + this.gh * 0.35, 30, w / 2, this.gy + this.gh * 0.35, this.gw * 0.85);
    glow.addColorStop(0, 'rgba(255,255,255,0.16)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, w, horizon);

    // 2. Lush mowed turf field
    const turf = g.createLinearGradient(0, horizon, 0, h);
    turf.addColorStop(0, '#166e4d');
    turf.addColorStop(0.5, '#11583d');
    turf.addColorStop(1, '#0b3c29');
    g.fillStyle = turf;
    g.fillRect(0, horizon, w, h - horizon);

    const stripeCount = 8;
    const sh = (h - horizon) / stripeCount;
    for (let i = 0; i < stripeCount; i++) {
      if (i % 2 === 0) {
        g.fillStyle = 'rgba(255,255,255,0.04)';
        g.fillRect(0, horizon + i * sh, w, sh);
      }
    }

    // 3. Perspective pitch lines (behind goalposts & keeper)
    g.strokeStyle = 'rgba(255,255,255,0.48)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, horizon);
    g.lineTo(w, horizon);
    g.stroke();

    const boxTopHalf = this.gw * 0.62;
    const boxBotHalf = this.gw * 0.88;
    const boxBotY = Math.min(h - 32, horizon + (h - horizon) * 0.56);
    g.beginPath();
    g.moveTo(w / 2 - boxTopHalf, horizon);
    g.lineTo(w / 2 - boxBotHalf, boxBotY);
    g.lineTo(w / 2 + boxBotHalf, boxBotY);
    g.lineTo(w / 2 + boxTopHalf, horizon);
    g.stroke();

    // Penalty spot
    g.fillStyle = 'rgba(255,255,255,0.65)';
    g.beginPath();
    g.ellipse(this.ballStart.x, this.ballStart.y + 16, 14, 5, 0, 0, Math.PI * 2);
    g.fill();

    // 4. 3D-perspective goal net
    const shakeX = this.netShake > 0 ? Math.sin(performance.now() * 0.06) * 5 * this.netShake : 0;
    const depth = 24;
    const bx0 = this.gx + depth + shakeX;
    const bx1 = this.gx + this.gw - depth + shakeX;
    const by0 = this.gy + 16;
    const by1 = horizon - 8;

    g.save();
    // Net back shadow
    g.fillStyle = 'rgba(5, 12, 24, 0.55)';
    g.beginPath();
    g.moveTo(this.gx, horizon);
    g.lineTo(this.gx, this.gy);
    g.lineTo(this.gx + this.gw, this.gy);
    g.lineTo(this.gx + this.gw, horizon);
    g.closePath();
    g.fill();

    // Mesh lines
    g.strokeStyle = 'rgba(255,255,255,0.22)';
    g.lineWidth = 1.25;
    const cols = 14;
    for (let i = 0; i <= cols; i++) {
      const t = i / cols;
      g.beginPath();
      g.moveTo(this.gx + this.gw * t, this.gy);
      g.lineTo(bx0 + (bx1 - bx0) * t, by0);
      g.lineTo(bx0 + (bx1 - bx0) * t, by1);
      g.stroke();
    }
    const rows = 7;
    for (let i = 0; i <= rows; i++) {
      const t = i / rows;
      g.beginPath();
      g.moveTo(bx0, by0 + (by1 - by0) * t);
      g.lineTo(bx1, by0 + (by1 - by0) * t);
      g.stroke();
    }
    g.restore();

    // 5. Kick history pips above goal
    this.drawKickPips(g, this.gx + 24, this.gy - 22, 'red');
    this.drawKickPips(g, this.gx + this.gw - 24, this.gy - 22, 'blue');

    // 6. Interactive lane zones (during pick)
    if (this.phase === 'pick') {
      for (let z = 0; z < 3; z++) {
        const zx = this.zoneX(z);
        const zy = this.gy + this.gh * 0.44;
        const hovered = this.hoverZone === z;
        g.save();
        g.fillStyle = hovered ? 'rgba(251, 191, 36, 0.28)' : 'rgba(251, 191, 36, 0.12)';
        g.strokeStyle = hovered ? '#fbbf24' : 'rgba(251, 191, 36, 0.6)';
        g.lineWidth = hovered ? 4 : 2.5;
        if (!hovered) g.setLineDash([6, 6]);
        g.beginPath();
        g.arc(zx, zy, hovered ? 38 : 32, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.setLineDash([]);
        g.fillStyle = hovered ? '#ffffff' : '#fef3c7';
        g.font = '900 12px system-ui, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(ZONES[z], zx, zy);
        g.restore();
      }
    }

    // 7. Goalkeeper (expressive diving figure!)
    const keeper = this.striker === 'red' ? 'blue' : 'red';
    const kCol = keeper === 'red' ? '#ff4d6d' : '#2f80ff';
    let kx = w / 2;
    let ky = horizon - 38;
    let tilt = 0;
    if (this.phase === 'flight' || this.phase === 'result') {
      const diveZ = this.choices[keeper];
      const targetX = this.zoneX(diveZ);
      const t = this.phase === 'result' ? 1 : Math.min(1, this.flightT * 1.18);
      const ease = 1 - Math.pow(1 - t, 3);
      kx = w / 2 + (targetX - w / 2) * ease;
      tilt = diveZ === 0 ? -0.62 * ease : (diveZ === 2 ? 0.62 * ease : 0);
      if (diveZ !== 1) ky -= Math.sin(ease * Math.PI) * 14;
    }
    this.drawKeeper(g, kx, ky, kCol, tilt);

    // 8. Front Goalposts drawn cleanly over net edges
    g.save();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 10;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.shadowColor = 'rgba(0,0,0,0.4)';
    g.shadowBlur = 8;
    g.beginPath();
    g.moveTo(this.gx, horizon);
    g.lineTo(this.gx, this.gy);
    g.lineTo(this.gx + this.gw, this.gy);
    g.lineTo(this.gx + this.gw, horizon);
    g.stroke();
    g.restore();

    // 9. Soccer ball + ground shadow
    let bx = this.ballStart.x;
    let by = this.ballStart.y;
    let shadowY = this.ballStart.y + 16;
    let br = 24;
    if (this.phase === 'flight' || this.phase === 'result') {
      const tx = this.zoneX(this.choices[this.striker]);
      const ty = this.gy + this.gh * 0.48;
      const t = this.phase === 'result' ? 1 : this.flightT;
      const ease = 1 - Math.pow(1 - t, 1.5);
      bx = this.ballStart.x + (tx - this.ballStart.x) * ease;
      shadowY = (this.ballStart.y + 16) + (horizon - (this.ballStart.y + 16)) * ease;
      by = this.ballStart.y + (ty - this.ballStart.y) * ease - Math.sin(t * Math.PI) * 68;
      br = 24 - t * 9;
    }
    // Shadow
    g.fillStyle = 'rgba(0,0,0,0.34)';
    g.beginPath();
    g.ellipse(bx, shadowY, br * 0.9, br * 0.3, 0, 0, Math.PI * 2);
    g.fill();
    // Ball
    this.drawBall(g, bx, by, br, this.ballSpin);

    // 10. Action prompt (responsive font + fits cleanly on mobile portrait)
    if (this.phase === 'pick') {
      const narrow = w < 520;
      const promptRole = this.ctx.online
        ? (this.choices[this.ctx.online.role] !== null
          ? 'LOCKED IN! WAITING...'
          : (this.striker === this.ctx.online.role ? (narrow ? 'YOUR SHOT — PICK A LANE' : 'YOUR SHOT — PICK LEFT, CENTER, OR RIGHT') : (narrow ? 'SAVE IT — PICK DIVE LANE' : 'SAVE IT — PICK WHERE TO DIVE!')))
        : (this.ctx.mode === 'ai'
          ? (this.striker === 'red' ? (narrow ? 'YOUR SHOT — PICK A LANE' : 'YOUR SHOT — PICK LEFT, CENTER, OR RIGHT') : (narrow ? 'SAVE IT — PICK DIVE LANE' : 'SAVE IT — PICK WHERE TO DIVE!'))
          : (this.choices[this.striker] === null
            ? `${this.striker.toUpperCase()} KICKS — CHOOSE LANE`
            : `${keeper.toUpperCase()} DIVES — CHOOSE LANE`));
      const promptCol = this.striker === 'red' ? '#ff8fa3' : '#93c5fd';
      g.save();
      g.textAlign = 'center';
      g.font = `900 ${narrow ? 15 : 18}px system-ui, sans-serif`;
      g.fillStyle = '#071122';
      g.fillText(promptRole, w / 2 + 1, horizon + 45, w - 24);
      g.fillStyle = promptCol;
      g.fillText(promptRole, w / 2, horizon + 44, w - 24);
      g.restore();
    }
  },

  drawKeeper(g, x, y, color, tilt) {
    g.save();
    g.translate(x, y);
    g.rotate(tilt);
    // Legs
    g.strokeStyle = '#0f172a';
    g.lineWidth = 10;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-10, 14); g.lineTo(-14, 34);
    g.moveTo(10, 14); g.lineTo(14, 34);
    g.stroke();
    // Arms
    g.strokeStyle = color;
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(-18, -6); g.lineTo(-42, -14);
    g.moveTo(18, -6); g.lineTo(42, -14);
    g.stroke();
    // Gloves
    g.fillStyle = '#fbbf24';
    g.strokeStyle = '#ffffff';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(-44, -15, 10, 0, Math.PI * 2);
    g.arc(44, -15, 10, 0, Math.PI * 2);
    g.fill(); g.stroke();
    // Jersey torso
    g.fillStyle = color;
    g.strokeStyle = '#ffffff';
    g.lineWidth = 3;
    g.beginPath();
    g.roundRect(-22, -18, 44, 36, 12);
    g.fill(); g.stroke();
    // Head
    g.fillStyle = '#fde68a';
    g.beginPath();
    g.arc(0, -30, 14, 0, Math.PI * 2);
    g.fill(); g.stroke();
    g.restore();
  },

  drawBall(g, x, y, r, rot) {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 2.5;
    g.strokeStyle = '#0f172a';
    g.stroke();
    // Center pentagon
    g.fillStyle = '#0f172a';
    g.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
      const px = Math.cos(a) * r * 0.36;
      const py = Math.sin(a) * r * 0.36;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
    g.fill();
    // Outer hints
    for (let i = 0; i < 5; i++) {
      const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
      g.beginPath();
      g.arc(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85, r * 0.16, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  },

  drawKickPips(g, anchorX, y, side) {
    const arr = this.kicks[side];
    const dir = side === 'red' ? 1 : -1;
    const col = side === 'red' ? '#ff4d6d' : '#2f80ff';
    for (let i = 0; i < 5; i++) {
      const px = anchorX + dir * i * 20;
      g.save();
      g.beginPath();
      g.arc(px, y, 6.5, 0, Math.PI * 2);
      if (i < arr.length) {
        g.fillStyle = arr[i] ? col : '#475569';
        g.fill();
      } else {
        g.strokeStyle = 'rgba(255,255,255,0.28)';
        g.lineWidth = 2;
        g.stroke();
      }
      g.restore();
    }
  },

  destroy() {},
};
