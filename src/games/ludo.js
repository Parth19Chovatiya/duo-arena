// Ludo — Classic 15×15 Strategy Board Game for 2, 3, or 4 Players!
// Supports Local Pass-and-Play, Smart AI Bots, and Online Room-Code Multiplayer (2-4P).
// Authentic rules: roll 6 to leave yard, safe star squares, capture + bonus roll,
// bonus roll on 6 (capped at 3 consecutive sixes), smooth hopping, auto-move when 1 choice.

const OUTER = [
  // 0..4 (Red arm -> right)
  [1,6],[2,6],[3,6],[4,6],[5,6],
  // 5..10 (up)
  [6,5],[6,4],[6,3],[6,2],[6,1],[6,0],
  // 11..12 (top center)
  [7,0],[8,0],
  // 13..17 (Green arm -> down)
  [8,1],[8,2],[8,3],[8,4],[8,5],
  // 18..23 (right)
  [9,6],[10,6],[11,6],[12,6],[13,6],[14,6],
  // 24..25 (right center)
  [14,7],[14,8],
  // 26..30 (Yellow arm -> left)
  [13,8],[12,8],[11,8],[10,8],[9,8],
  // 31..36 (down)
  [8,9],[8,10],[8,11],[8,12],[8,13],[8,14],
  // 37..38 (bottom center)
  [7,14],[6,14],
  // 39..43 (Blue arm -> up)
  [6,13],[6,12],[6,11],[6,10],[6,9],
  // 44..49 (left)
  [5,8],[4,8],[3,8],[2,8],[1,8],[0,8],
  // 50..51 (left center)
  [0,7],[0,6],
];

const SAFE_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
const GOAL_STEP = 56; // -1 = yard, 0..50 = outer track, 51..55 = home stretch, 56 = finished home

const LUDO_PLAYERS = {
  red: {
    id: 'red', label: 'RED', short: 'R',
    color: '#ff4d6d', dark: '#9f1239', light: '#fda4af', tint: 'rgba(255,77,109,0.22)',
    startIdx: 0,
    yardOrigin: [0, 0],
    yardSlots: [[1.5,1.5],[4.5,1.5],[1.5,4.5],[4.5,4.5]],
    homePath: [[1,7],[2,7],[3,7],[4,7],[5,7]],
    homeGoal: [6.42, 7.5],
    tri: [[6,6],[7.5,7.5],[6,9]],
  },
  green: {
    id: 'green', label: 'GREEN', short: 'G',
    color: '#22c55e', dark: '#14532d', light: '#86efac', tint: 'rgba(34,197,94,0.22)',
    startIdx: 13,
    yardOrigin: [9, 0],
    yardSlots: [[10.5,1.5],[13.5,1.5],[10.5,4.5],[13.5,4.5]],
    homePath: [[7,1],[7,2],[7,3],[7,4],[7,5]],
    homeGoal: [7.5, 6.42],
    tri: [[6,6],[9,6],[7.5,7.5]],
  },
  yellow: {
    id: 'yellow', label: 'YELLOW', short: 'Y',
    color: '#facc15', dark: '#854d0e', light: '#fef08a', tint: 'rgba(250,204,21,0.22)',
    startIdx: 26,
    yardOrigin: [9, 9],
    yardSlots: [[10.5,10.5],[13.5,10.5],[10.5,13.5],[13.5,13.5]],
    homePath: [[13,7],[12,7],[11,7],[10,7],[9,7]],
    homeGoal: [8.58, 7.5],
    tri: [[9,6],[9,9],[7.5,7.5]],
  },
  blue: {
    id: 'blue', label: 'BLUE', short: 'B',
    color: '#2f80ff', dark: '#1e3a8a', light: '#93c5fd', tint: 'rgba(47,128,255,0.22)',
    startIdx: 39,
    yardOrigin: [0, 9],
    yardSlots: [[1.5,10.5],[4.5,10.5],[1.5,13.5],[4.5,13.5]],
    homePath: [[7,13],[7,12],[7,11],[7,10],[7,9]],
    homeGoal: [7.5, 8.58],
    tri: [[6,9],[7.5,7.5],[9,9]],
  },
};

export default {
  id: 'ludo',
  init(ctx) {
    this.ctx = ctx;
    this.resetState();
    this.computeLayout(ctx.width, ctx.height);

    ctx.input.bind({
      pointerDown: (p) => this.handlePointerDown(p.x, p.y),
      pointerMove: (p) => this.handlePointerMove(p.x, p.y),
      keyDown: (code) => this.handleKeyDown(code),
    });

    if (ctx.online) {
      ctx.online.on('move', (msg) => {
        if (!msg || msg.from === ctx.online.role) return;
        this.applyRemoteAction(msg);
      });
    }
  },

  onStart() {
    this.ctx.setTurn(this.turn);
    this.syncHUD();
    this.maybeTriggerAI(0.6);
  },

  onResize(w, h) {
    this.computeLayout(w, h);
  },

  resetState() {
    const active = Array.isArray(this.ctx.activePlayers) && this.ctx.activePlayers.length >= 2
      ? this.ctx.activePlayers.slice(0, 4)
      : ['red', 'blue'];
    // Order turns clockwise around the board visually!
    const cw = ['red', 'green', 'yellow', 'blue'];
    this.order = cw.filter((id) => active.includes(id));
    this.activeSet = new Set(this.order);

    this.tokens = {}; // id -> [-1, -1, -1, -1]
    this.names = {};
    for (const id of this.order) {
      this.tokens[id] = [-1, -1, -1, -1];
      this.names[id] = (this.ctx.mode === 'ai' && id !== 'red') ? `AI-${LUDO_PLAYERS[id].short}` : LUDO_PLAYERS[id].label;
    }

    this.turnIdx = 0;
    this.turn = this.order[0];
    this.phase = 'roll'; // 'roll'|'rolling'|'pick'|'moving'|'gameover'
    this.dice = 1;
    this.diceDisplay = 1;
    this.diceTimer = 0;
    this.diceSpin = 0;
    this.sixStreak = 0;
    this.movable = [];
    this.bonusTurn = false;
    this.autoPickTimer = 0;
    this.animTime = 0;

    this.moveInfo = null; // { id, ti, steps: [coords], idx, prog }
    this.hoverBtn = null;
    this.buttons = [];
    this.statusMsg = `${this.names[this.turn]}: Roll a 6 to launch!`;
    this.aiTimer = 0;
  },

  computeLayout(w, h) {
    this.w = w;
    this.h = h;
    this.portrait = h > w * 1.04;
    if (this.portrait) {
      const topPad = 48;
      const botPad = 112;
      const availH = h - topPad - botPad;
      const availW = w - 12;
      this.boardSize = Math.max(280, Math.min(availW, availH, 460));
      this.cell = this.boardSize / 15;
      this.bx = (w - this.boardSize) / 2;
      this.by = topPad + Math.max(0, (availH - this.boardSize) * 0.25);
      // Dock underneath board
      this.dock = { x: (w - Math.min(w - 24, 380)) / 2, y: this.by + this.boardSize + 14, w: Math.min(w - 24, 380), h: 78 };
    } else {
      // Desktop: large board centered-left, sleek die control panel on right
      const topPad = 48;
      const botPad = 32;
      const panelW = Math.min(220, Math.max(170, w * 0.22));
      const availW = w - panelW - 56;
      const availH = h - topPad - botPad;
      this.boardSize = Math.max(300, Math.min(availW, availH, 660));
      this.cell = this.boardSize / 15;
      const totalW = this.boardSize + 24 + panelW;
      this.bx = (w - totalW) / 2;
      this.by = topPad + Math.max(0, (availH - this.boardSize) * 0.45);
      this.dock = { x: this.bx + this.boardSize + 24, y: this.by + this.boardSize * 0.2, w: panelW, h: this.boardSize * 0.6 };
    }
  },

  gridToPx(col, row) {
    return { x: this.bx + col * this.cell, y: this.by + row * this.cell };
  },

  tokenCoord(id, ti, stepOverride = null) {
    const step = stepOverride !== null ? stepOverride : this.tokens[id][ti];
    const meta = LUDO_PLAYERS[id];
    if (step === -1) {
      const [col, row] = meta.yardSlots[ti];
      return this.gridToPx(col, row);
    }
    if (step >= 0 && step <= 50) {
      const idx = (meta.startIdx + step) % 52;
      const [c, r] = OUTER[idx];
      return this.gridToPx(c + 0.5, r + 0.5);
    }
    if (step >= 51 && step <= 55) {
      const [c, r] = meta.homePath[step - 51];
      return this.gridToPx(c + 0.5, r + 0.5);
    }
    // Goal finished cluster around triangle center
    const [gx, gy] = meta.homeGoal;
    const off = [[-0.22, -0.18], [0.22, -0.18], [-0.22, 0.18], [0.22, 0.18]][ti];
    return this.gridToPx(gx + off[0], gy + off[1]);
  },

  outerIndexOf(id, step) {
    if (step < 0 || step > 50) return -1;
    return (LUDO_PLAYERS[id].startIdx + step) % 52;
  },

  homeCount(id) {
    return this.tokens[id].filter((s) => s === GOAL_STEP).length;
  },

  syncHUD() {
    const map = {};
    for (const id of this.order) map[id] = this.homeCount(id);
    if (this.ctx.setScores) this.ctx.setScores(map);
    else this.ctx.setScore(map.red ?? 0, map.blue ?? 0);
  },

  isMyTurnLocal() {
    if (!this.ctx.isActive()) return false;
    if (this.ctx.mode === 'ai' && this.turn !== 'red') return false;
    if (this.ctx.online && this.turn !== this.ctx.online.role) return false;
    return true;
  },

  legalMoves(id, roll) {
    const out = [];
    const arr = this.tokens[id];
    for (let i = 0; i < 4; i++) {
      const s = arr[i];
      if (s === GOAL_STEP) continue;
      if (s === -1) {
        if (roll === 6) out.push(i);
      } else if (s + roll <= GOAL_STEP) {
        out.push(i);
      }
    }
    return out;
  },

  handleKeyDown(code) {
    if (!this.isMyTurnLocal()) return;
    if (code === 'Space' || code === 'Enter') {
      if (this.phase === 'roll') this.rollDice();
      else if (this.phase === 'pick' && this.movable.length === 1) {
        this.pickToken(this.movable[0]);
      }
    }
  },

  handlePointerMove(x, y) {
    this.hoverBtn = null;
    for (const b of this.buttons) {
      if (!b.disabled && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        this.hoverBtn = b.id;
        return;
      }
    }
  },

  handlePointerDown(x, y) {
    if (!this.isMyTurnLocal()) return;
    for (const b of this.buttons) {
      if (!b.disabled && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        if (b.id === 'roll' && this.phase === 'roll') this.rollDice();
        return;
      }
    }
    if (this.phase === 'pick') {
      // Hit-test movable tokens generously for comfortable touch play
      const hitRad = Math.max(20, this.cell * 0.72);
      let best = -1, bestD = hitRad;
      for (const ti of this.movable) {
        const pt = this.tokenCoord(this.turn, ti);
        const d = Math.hypot(x - pt.x, y - pt.y);
        if (d < bestD) { bestD = d; best = ti; }
      }
      if (best >= 0) {
        this.pickToken(best);
      } else if (this.movable.length === 1) {
        // Check if tapping roll button wasn't needed
      }
    } else if (this.phase === 'roll') {
      // Allow clicking die area directly even outside exact button rect
      const d = this.dock;
      if (x >= d.x && x <= d.x + d.w && y >= d.y && y <= d.y + d.h) {
        this.rollDice();
      }
    }
  },

  rollDice(remoteVal = null) {
    if (this.phase !== 'roll') return;
    const val = remoteVal ?? (1 + Math.floor(Math.random() * 6));
    this.dice = val;
    this.phase = 'rolling';
    this.diceTimer = 0.52;
    this.ctx.sound('dash');
    this.ctx.haptic(12);
    if (this.ctx.online && remoteVal === null) {
      this.ctx.online.send('move', { action: 'roll', val });
    }
  },

  afterDiceLand() {
    const id = this.turn;
    const val = this.dice;
    if (val === 6) {
      this.sixStreak++;
      if (this.sixStreak >= 3) {
        this.statusMsg = `${this.names[id]} rolled three 6s! Turn lost.`;
        this.ctx.sound('foul');
        this.ctx.vfx.text(this.bx + this.boardSize / 2, this.by + this.boardSize / 2, 'THREE 6s!', '#f87171', 26, 0.95);
        this.sixStreak = 0;
        this.bonusTurn = false;
        this.advanceTurn();
        return;
      }
    } else {
      this.sixStreak = 0;
    }

    this.bonusTurn = (val === 6);
    this.movable = this.legalMoves(id, val);
    if (!this.movable.length) {
      this.statusMsg = `${this.names[id]} rolled ${val} — No moves!`;
      this.ctx.sound('tap');
      this.bonusTurn = false;
      this.autoPickTimer = 0.65;
      this.phase = 'skipwait';
      return;
    }

    this.phase = 'pick';
    if (this.movable.length === 1) {
      this.statusMsg = `${this.names[id]} rolled ${val} — Moving!`;
      this.autoPickTimer = 0.28;
    } else {
      this.statusMsg = `${this.names[id]} rolled ${val} — Tap a glowing token!`;
      this.maybeTriggerAI(0.55);
    }
  },

  pickToken(ti, fromRemote = false) {
    if (this.phase !== 'pick' || !this.movable.includes(ti)) return;
    if (this.ctx.online && !fromRemote) {
      this.ctx.online.send('move', { action: 'pick', tokenIdx: ti });
    }
    const id = this.turn;
    const cur = this.tokens[id][ti];
    const target = cur === -1 ? 0 : cur + this.dice;
    const steps = [];
    if (cur === -1) {
      steps.push(0);
    } else {
      for (let s = cur + 1; s <= target; s++) steps.push(s);
    }
    this.moveInfo = { id, ti, from: cur, target, path: steps, idx: 0, prog: 0 };
    this.movable = [];
    this.autoPickTimer = 0;
    this.phase = 'moving';
    this.ctx.sound('place');
  },

  finishMove() {
    const m = this.moveInfo;
    this.moveInfo = null;
    this.tokens[m.id][m.ti] = m.target;
    let captured = false;

    if (m.target === GOAL_STEP) {
      this.bonusTurn = true;
      const pt = this.tokenCoord(m.id, m.ti);
      this.ctx.sound('score'); this.ctx.haptic(26);
      this.ctx.vfx.burst(pt.x, pt.y, '#fbbf24', 24, 210, 4);
      this.ctx.vfx.text(pt.x, pt.y - 16, 'HOME! +1', '#fbbf24', 20, 0.9);
      this.syncHUD();
      if (this.homeCount(m.id) >= 4) {
        this.phase = 'gameover';
        this.statusMsg = `${this.names[m.id]} WINS LUDO!`;
        this.ctx.finish(m.id);
        return;
      }
    } else if (m.target >= 0 && m.target <= 50) {
      const oIdx = this.outerIndexOf(m.id, m.target);
      if (!SAFE_INDICES.has(oIdx)) {
        for (const oid of this.order) {
          if (oid === m.id) continue;
          for (let k = 0; k < 4; k++) {
            const os = this.tokens[oid][k];
            if (os >= 0 && os <= 50 && this.outerIndexOf(oid, os) === oIdx) {
              const pt = this.tokenCoord(oid, k);
              this.tokens[oid][k] = -1;
              captured = true;
              this.ctx.vfx.burst(pt.x, pt.y, LUDO_PLAYERS[oid].color, 20, 190, 4);
              this.ctx.vfx.text(pt.x, pt.y - 14, 'CAPTURED!', '#fbbf24', 18, 0.9);
            }
          }
        }
        if (captured) {
          this.bonusTurn = true;
          this.ctx.sound('hit'); this.ctx.haptic(28); this.ctx.vfx.shake(7, 0.18);
          this.statusMsg = `${this.names[m.id]} captured! Bonus roll!`;
        }
      }
    }

    if (this.bonusTurn) {
      this.bonusTurn = false;
      this.phase = 'roll';
      if (!captured && m.target !== GOAL_STEP) {
        this.statusMsg = `${this.names[m.id]} rolled 6! Roll again!`;
      }
      this.maybeTriggerAI(0.65);
    } else {
      this.advanceTurn();
    }
  },

  advanceTurn() {
    this.turnIdx = (this.turnIdx + 1) % this.order.length;
    this.turn = this.order[this.turnIdx];
    this.sixStreak = 0;
    this.phase = 'roll';
    this.ctx.setTurn(this.turn);
    this.statusMsg = `${this.names[this.turn]}'s turn — Roll dice!`;
    this.maybeTriggerAI(0.62);
  },

  applyRemoteAction(msg) {
    if (msg.action === 'roll' && this.phase === 'roll') {
      this.rollDice(msg.val);
    } else if (msg.action === 'pick' && this.phase === 'pick') {
      this.pickToken(msg.tokenIdx, true);
    }
  },

  maybeTriggerAI(delay = 0.6) {
    if (this.ctx.mode === 'ai' && this.turn !== 'red' && this.phase !== 'gameover') {
      this.aiTimer = delay;
    }
  },

  chooseAIToken() {
    const id = this.turn;
    const moves = this.movable;
    if (moves.length === 1) return moves[0];
    let best = moves[0], bestScore = -1e9;
    for (const ti of moves) {
      const cur = this.tokens[id][ti];
      const next = cur === -1 ? 0 : cur + this.dice;
      let sc = next * 1.2;
      if (next === GOAL_STEP) sc += 500;
      else if (next >= 51) sc += 120;
      if (cur === -1) sc += 95;
      if (next >= 0 && next <= 50) {
        const oIdx = this.outerIndexOf(id, next);
        if (SAFE_INDICES.has(oIdx)) sc += 55;
        else {
          // Check capture opportunity!
          for (const oid of this.order) {
            if (oid === id) continue;
            if (this.tokens[oid].some((os) => os >= 0 && os <= 50 && this.outerIndexOf(oid, os) === oIdx)) {
              sc += 260;
            }
          }
        }
      }
      if (this.ctx.difficulty === 'easy') sc += (Math.random() - 0.5) * 160;
      else if (this.ctx.difficulty === 'medium') sc += (Math.random() - 0.5) * 40;
      if (sc > bestScore) { bestScore = sc; best = ti; }
    }
    return best;
  },

  update(dt, active) {
    this.animTime += dt;
    if (!active || this.phase === 'gameover') return;

    if (this.aiTimer > 0) {
      this.aiTimer -= dt;
      if (this.aiTimer <= 0 && this.ctx.mode === 'ai' && this.turn !== 'red') {
        if (this.phase === 'roll') this.rollDice();
        else if (this.phase === 'pick' && this.movable.length) this.pickToken(this.chooseAIToken());
      }
    }

    if (this.phase === 'rolling') {
      this.diceTimer -= dt;
      this.diceSpin += dt * 24;
      this.diceDisplay = 1 + (Math.floor(this.diceSpin * 1.35) % 6);
      if (this.diceTimer <= 0) {
        this.diceDisplay = this.dice;
        this.afterDiceLand();
      }
      return;
    }

    if (this.phase === 'skipwait') {
      this.autoPickTimer -= dt;
      if (this.autoPickTimer <= 0) this.advanceTurn();
      return;
    }

    if (this.phase === 'pick' && this.autoPickTimer > 0) {
      this.autoPickTimer -= dt;
      if (this.autoPickTimer <= 0 && this.movable.length === 1) {
        this.pickToken(this.movable[0], this.ctx.online && this.turn !== this.ctx.online.role);
      }
      return;
    }

    if (this.phase === 'moving' && this.moveInfo) {
      this.moveInfo.prog += dt * 6.8;
      if (this.moveInfo.prog >= 1) {
        this.moveInfo.prog = 0;
        this.ctx.sound('tap');
        this.moveInfo.idx++;
        if (this.moveInfo.idx >= this.moveInfo.path.length) {
          this.finishMove();
        }
      }
    }
  },

  render(g, w, h) {
    const bg = g.createRadialGradient(w / 2, h / 2, this.boardSize * 0.1, w / 2, h / 2, Math.max(w, h) * 0.78);
    bg.addColorStop(0, '#1c2b48');
    bg.addColorStop(1, '#080e1c');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 2.5D Wooden/Slate Board Frame
    const fPad = 8;
    g.save();
    g.fillStyle = 'rgba(0,0,0,0.52)';
    g.beginPath(); g.roundRect(this.bx - fPad + 3, this.by - fPad + 12, this.boardSize + fPad * 2, this.boardSize + fPad * 2, 16); g.fill();
    g.fillStyle = '#1e293b';
    g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 2;
    g.beginPath(); g.roundRect(this.bx - fPad, this.by - fPad, this.boardSize + fPad * 2, this.boardSize + fPad * 2, 14); g.fill(); g.stroke();
    g.fillStyle = '#f1f5f9';
    g.beginPath(); g.roundRect(this.bx, this.by, this.boardSize, this.boardSize, 8); g.fill();
    g.restore();

    // Draw 4 corner yards
    for (const id of ['red', 'green', 'yellow', 'blue']) {
      this.drawYard(g, id);
    }

    // Draw 52 outer track cells
    for (let i = 0; i < OUTER.length; i++) {
      const [col, row] = OUTER[i];
      const p = this.gridToPx(col, row);
      let fill = '#f8fafc';
      if (i === 0) fill = this.activeSet.has('red') ? LUDO_PLAYERS.red.color : '#cbd5e1';
      else if (i === 13) fill = this.activeSet.has('green') ? LUDO_PLAYERS.green.color : '#cbd5e1';
      else if (i === 26) fill = this.activeSet.has('yellow') ? LUDO_PLAYERS.yellow.color : '#cbd5e1';
      else if (i === 39) fill = this.activeSet.has('blue') ? LUDO_PLAYERS.blue.color : '#cbd5e1';
      g.fillStyle = fill;
      g.strokeStyle = '#cbd5e1'; g.lineWidth = 1;
      g.fillRect(p.x, p.y, this.cell, this.cell);
      g.strokeRect(p.x, p.y, this.cell, this.cell);

      if (SAFE_INDICES.has(i)) {
        const isStart = (i === 0 || i === 13 || i === 26 || i === 39);
        g.fillStyle = isStart ? 'rgba(255,255,255,0.85)' : '#94a3b8';
        g.font = `900 ${Math.floor(this.cell * 0.56)}px system-ui, sans-serif`;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('★', p.x + this.cell / 2, p.y + this.cell / 2 + 1);
      }
    }

    // Draw 4 colored home-stretch runways
    for (const id of ['red', 'green', 'yellow', 'blue']) {
      const meta = LUDO_PLAYERS[id];
      for (const [col, row] of meta.homePath) {
        const p = this.gridToPx(col, row);
        g.fillStyle = this.activeSet.has(id) ? meta.color : '#cbd5e1';
        g.strokeStyle = '#ffffff'; g.lineWidth = 1;
        g.fillRect(p.x, p.y, this.cell, this.cell);
        g.strokeRect(p.x, p.y, this.cell, this.cell);
      }
    }

    // Center Victory Triangles (3×3 area at 6..9, 6..9)
    for (const id of ['red', 'green', 'yellow', 'blue']) {
      const meta = LUDO_PLAYERS[id];
      g.beginPath();
      meta.tri.forEach(([c, r], idx) => {
        const pt = this.gridToPx(c, r);
        if (idx === 0) g.moveTo(pt.x, pt.y);
        else g.lineTo(pt.x, pt.y);
      });
      g.closePath();
      g.fillStyle = this.activeSet.has(id) ? meta.color : '#94a3b8';
      g.fill();
      g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.stroke();
    }

    // Tokens stacked neatly when sharing a cell
    this.drawAllTokens(g);

    // Control dock (die + ROLL button + status)
    this.buttons = [];
    this.drawControlDock(g);
  },

  drawYard(g, id) {
    const meta = LUDO_PLAYERS[id];
    const isActive = this.activeSet.has(id);
    const isTurn = this.turn === id;
    const p = this.gridToPx(meta.yardOrigin[0], meta.yardOrigin[1]);
    const sz = this.cell * 6;

    g.save();
    g.fillStyle = isActive ? meta.color : '#64748b';
    g.fillRect(p.x, p.y, sz, sz);
    if (isTurn) {
      g.strokeStyle = '#ffffff';
      g.lineWidth = 4;
      g.strokeRect(p.x + 2, p.y + 2, sz - 4, sz - 4);
    }

    // Crisp white inner square
    const pad = this.cell * 0.9;
    g.fillStyle = isActive ? '#ffffff' : '#e2e8f0';
    g.beginPath();
    g.roundRect(p.x + pad, p.y + pad, sz - pad * 2, sz - pad * 2, 12);
    g.fill();

    // 4 circular token pads
    for (const [cx, cy] of meta.yardSlots) {
      const pt = this.gridToPx(cx, cy);
      g.fillStyle = isActive ? meta.tint : 'rgba(100,116,139,0.22)';
      g.strokeStyle = isActive ? meta.color : '#94a3b8';
      g.lineWidth = 2;
      g.beginPath(); g.arc(pt.x, pt.y, this.cell * 0.56, 0, Math.PI * 2); g.fill(); g.stroke();
    }

    // Label corner badge
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(255,255,255,0.92)';
    g.font = `900 ${Math.max(8, Math.floor(this.cell * 0.34))}px system-ui, sans-serif`;
    const tag = isActive ? `${this.names[id]} · ${this.homeCount(id)}/4` : 'EMPTY';
    g.fillText(tag, p.x + sz / 2, p.y + this.cell * 0.46, sz - 12);
    g.restore();
  },

  drawAllTokens(g) {
    // Group static tokens by cell coordinate for clean stacking offsets
    const groups = new Map();
    const movingKey = this.moveInfo ? `${this.moveInfo.id}:${this.moveInfo.ti}` : null;

    for (const id of this.order) {
      for (let ti = 0; ti < 4; ti++) {
        if (`${id}:${ti}` === movingKey) continue;
        const step = this.tokens[id][ti];
        const pt = this.tokenCoord(id, ti);
        const key = step === -1 || step === GOAL_STEP ? `${id}:${ti}` : `${Math.round(pt.x)},${Math.round(pt.y)}`;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push({ id, ti, pt });
      }
    }

    for (const list of groups.values()) {
      const n = list.length;
      list.forEach((item, idx) => {
        const meta = LUDO_PLAYERS[item.id];
        const ox = n > 1 ? ((idx % 2 === 0 ? -1 : 1) * this.cell * 0.16) : 0;
        const oy = n > 2 ? ((idx < 2 ? -1 : 1) * this.cell * 0.16) : 0;
        const selectable = this.phase === 'pick' && item.id === this.turn && this.movable.includes(item.ti);
        this.drawToken(g, item.pt.x + ox, item.pt.y + oy, meta, selectable, n > 1 ? 0.78 : 1, 0);
      });
    }

    // Draw currently hopping token cleanly on top!
    if (this.moveInfo) {
      const m = this.moveInfo;
      const prevStep = m.idx === 0 ? m.from : m.path[m.idx - 1];
      const nextStep = m.path[m.idx];
      const a = this.tokenCoord(m.id, m.ti, prevStep);
      const b = this.tokenCoord(m.id, m.ti, nextStep);
      const x = a.x + (b.x - a.x) * m.prog;
      const y = a.y + (b.y - a.y) * m.prog;
      const lift = Math.sin(m.prog * Math.PI) * 18;
      this.drawToken(g, x, y, LUDO_PLAYERS[m.id], false, 1.12, lift);
    }
  },

  drawToken(g, x, y, meta, selectable, scale = 1, lift = 0) {
    const rad = Math.max(7, this.cell * 0.35 * scale);
    g.save();
    if (selectable) {
      const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 9);
      g.strokeStyle = '#fbbf24';
      g.lineWidth = 3;
      g.globalAlpha = 0.55 + pulse * 0.45;
      g.beginPath(); g.arc(x, y, rad + 4 + pulse * 4, 0, Math.PI * 2); g.stroke();
      g.globalAlpha = 1;
    }
    // Shadow
    g.fillStyle = 'rgba(0,0,0,0.38)';
    g.beginPath(); g.ellipse(x, y + rad * 0.58, rad * 0.78, rad * 0.3, 0, 0, Math.PI * 2); g.fill();
    // Pawn base & rim
    g.fillStyle = meta.dark;
    g.beginPath(); g.arc(x, y - lift + 2.5, rad, 0, Math.PI * 2); g.fill();
    g.fillStyle = meta.color;
    g.strokeStyle = '#ffffff'; g.lineWidth = 2;
    g.beginPath(); g.arc(x, y - lift, rad, 0, Math.PI * 2); g.fill(); g.stroke();
    // Highlight dot
    g.fillStyle = 'rgba(255,255,255,0.45)';
    g.beginPath(); g.arc(x - rad * 0.25, y - lift - rad * 0.25, rad * 0.25, 0, Math.PI * 2); g.fill();
    g.restore();
  },

  drawControlDock(g) {
    const d = this.dock;
    const meta = LUDO_PLAYERS[this.turn];
    const canRoll = this.isMyTurnLocal() && this.phase === 'roll';

    g.save();
    g.fillStyle = 'rgba(15, 23, 42, 0.9)';
    g.strokeStyle = meta.color;
    g.lineWidth = 2.5;
    g.beginPath(); g.roundRect(d.x, d.y, d.w, d.h, 16); g.fill(); g.stroke();

    if (this.portrait) {
      // Horizontal compact mobile dock: [Die] [Status + Roll button]
      const dieSz = 50;
      const dieX = d.x + 38;
      const dieY = d.y + d.h / 2;
      this.drawDie(g, dieX, dieY, dieSz, this.diceDisplay, this.phase === 'rolling', meta.color);

      const bx = d.x + 76;
      const bw = d.w - 88;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#e2e8f0';
      g.font = '800 11px system-ui, sans-serif';
      g.fillText(this.statusMsg, bx + bw / 2, d.y + 19, bw);

      const bh = 36, by = d.y + 32;
      this.buttons.push({ id: 'roll', x: bx, y: by, w: bw, h: bh, disabled: !canRoll });
      g.fillStyle = canRoll ? '#fbbf24' : '#334155';
      g.beginPath(); g.roundRect(bx, by, bw, bh, 10); g.fill();
      g.fillStyle = canRoll ? '#111827' : '#cbd5e1';
      g.font = '900 13px system-ui, sans-serif';
      g.fillText(this.phase === 'roll' ? (canRoll ? '🎲 ROLL DICE' : `${this.names[this.turn]}...`) : (this.phase === 'pick' ? 'TAP TOKEN' : '...'), bx + bw / 2, by + bh / 2, bw - 8);
    } else {
      // Vertical sleek desktop side card
      const cx = d.x + d.w / 2;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = meta.color;
      g.font = '900 16px system-ui, sans-serif';
      g.fillText(`${this.names[this.turn]}'S TURN`, cx, d.y + 30, d.w - 18);

      const dieSz = Math.min(82, d.w * 0.44);
      this.drawDie(g, cx, d.y + d.h * 0.4, dieSz, this.diceDisplay, this.phase === 'rolling', meta.color);

      g.fillStyle = '#e2e8f0';
      g.font = '700 12px system-ui, sans-serif';
      g.fillText(this.statusMsg, cx, d.y + d.h * 0.65, d.w - 18);

      const bw = d.w - 28, bh = 46, bx = d.x + 14, by = d.y + d.h - 68;
      this.buttons.push({ id: 'roll', x: bx, y: by, w: bw, h: bh, disabled: !canRoll });
      const hov = this.hoverBtn === 'roll';
      g.fillStyle = canRoll ? '#fbbf24' : '#334155';
      g.beginPath(); g.roundRect(bx, by - (hov ? 2 : 0), bw, bh, 12); g.fill();
      g.strokeStyle = hov ? '#ffffff' : 'rgba(255,255,255,0.18)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = canRoll ? '#111827' : '#cbd5e1';
      g.font = '900 15px system-ui, sans-serif';
      g.fillText(
        this.phase === 'roll'
          ? (canRoll ? '🎲 ROLL DICE' : `${this.names[this.turn]}...`)
          : (this.phase === 'rolling' ? 'ROLLING...' : (this.phase === 'pick' ? 'TAP TOKEN' : (this.phase === 'skipwait' ? 'NO MOVES' : 'MOVING...'))),
        cx, by + bh / 2 - (hov ? 2 : 0), bw - 10
      );
    }
    g.restore();
  },

  drawDie(g, cx, cy, sz, val, spinning, accent) {
    g.save();
    g.translate(cx, cy);
    if (spinning) g.rotate(Math.sin(this.diceSpin) * 0.35);
    const hs = sz / 2;
    g.fillStyle = '#cbd5e1';
    g.beginPath(); g.roundRect(-hs, -hs + 4, sz, sz, sz * 0.22); g.fill();
    g.fillStyle = '#f8fafc';
    g.strokeStyle = val === 6 ? accent : '#94a3b8';
    g.lineWidth = val === 6 ? 3 : 2;
    g.beginPath(); g.roundRect(-hs, -hs, sz, sz, sz * 0.22); g.fill(); g.stroke();
    const pips = {
      1: [[0,0]], 2: [[-0.27,-0.27],[0.27,0.27]], 3: [[-0.27,-0.27],[0,0],[0.27,0.27]],
      4: [[-0.27,-0.27],[0.27,-0.27],[-0.27,0.27],[0.27,0.27]],
      5: [[-0.27,-0.27],[0.27,-0.27],[0,0],[-0.27,0.27],[0.27,0.27]],
      6: [[-0.27,-0.27],[0.27,-0.27],[-0.27,0],[0.27,0],[-0.27,0.27],[0.27,0.27]],
    }[val] || [[0,0]];
    g.fillStyle = val === 6 ? '#ff4d6d' : '#0f172a';
    for (const [px, py] of pips) {
      g.beginPath(); g.arc(px * sz, py * sz, sz * 0.088, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  },

  destroy() {},
};
