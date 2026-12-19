// Metro Tycoon — 24-Tile Interactive 2.5D Business / Property-Trading Board Game!
// Supports 2, 3, or 4 Players (Local, AI bots, or Online Room-Code Multiplayer),
// Electronic Contactless Debit-Card Payments ("Metro Pay"), Bonus Roll on 6,
// 16 Global Cities & Transit Hubs, Houses/Hotels, Monopoly x2 Bonus, Chance Cards,
// Bank Loans & Debt (10% interest on START pass), Mortgages, and Live Trading!

const START_CASH = 1200;
const PASS_GO_BONUS = 200;
const BAIL_COST = 80;
const MAX_DEBT = 500;
const LOAN_INTEREST = 0.10; // 10% interest charged each time you pass START
const BOARD_N = 24;         // 7x7 perimeter = 24 tiles

const PLAYER_META = {
  red:    { id: 'red',    label: 'RED',    short: 'R', color: '#ff4d6d', dark: '#9f1239', cardA: '#be123c', cardB: '#4c0519', digits: '4821' },
  blue:   { id: 'blue',   label: 'BLUE',   short: 'B', color: '#2f80ff', dark: '#1e3a8a', cardA: '#1d4ed8', cardB: '#172554', digits: '7734' },
  green:  { id: 'green',  label: 'GREEN',  short: 'G', color: '#22c55e', dark: '#14532d', cardA: '#15803d', cardB: '#052e16', digits: '1950' },
  yellow: { id: 'yellow', label: 'YELLOW', short: 'Y', color: '#facc15', dark: '#854d0e', cardA: '#ca8a04', cardB: '#422006', digits: '6042' },
  bank:   { id: 'bank',   label: 'BANK',   short: '$', color: '#fbbf24', dark: '#78350f', cardA: '#b45309', cardB: '#1e293b', digits: '0000' },
  pot:    { id: 'pot',    label: 'POT',    short: '★', color: '#f59e0b', dark: '#78350f', cardA: '#d97706', cardB: '#1f2937', digits: '9999' },
};

const GROUP_COLORS = {
  amber:  { main: '#f59e0b', dark: '#92400e', label: 'HERITAGE' },
  teal:   { main: '#14b8a6', dark: '#115e59', label: 'TECH COAST' },
  coral:  { main: '#fb7185', dark: '#9f1239', label: 'OASIS' },
  purple: { main: '#a855f7', dark: '#581c87', label: 'METRO EAST' },
  gold:   { main: '#eab308', dark: '#854d0e', label: 'GLOBAL' },
  hub:    { main: '#38bdf8', dark: '#0c4a6e', label: 'TRANSIT' },
};

// 24 tiles clockwise starting bottom-right (index 0)
const TILES = [
  // Bottom row (0..6, R->L)
  { id: 0,  name: 'START',       short: 'START',  type: 'start',    icon: '🏁', sub: '+$200' },
  { id: 1,  name: 'Jaipur',      short: 'JAIPUR', type: 'prop',     group: 'amber',  price: 90,  rent: 18, build: 50 },
  { id: 2,  name: 'Chance',      short: 'CHANCE', type: 'chance',   icon: '🎁', sub: 'EVENT' },
  { id: 3,  name: 'Goa',         short: 'GOA',    type: 'prop',     group: 'amber',  price: 110, rent: 22, build: 50 },
  { id: 4,  name: 'Ahmedabad',   short: 'AMD',    type: 'prop',     group: 'amber',  price: 120, rent: 24, build: 50 },
  { id: 5,  name: 'City Tax',    short: 'TAX',    type: 'tax',      icon: '🏛️', sub: '-$100', amount: 100 },
  { id: 6,  name: 'Jail',        short: 'JAIL',   type: 'jail',     icon: '🔒', sub: 'VISIT' },
  // Left col (7..12, B->T)
  { id: 7,  name: 'Hyderabad',   short: 'HYD',    type: 'prop',     group: 'teal',   price: 140, rent: 28, build: 70 },
  { id: 8,  name: 'Metro Hub',   short: 'METRO',  type: 'hub',      group: 'hub',    price: 150, rent: 36, icon: '🚆' },
  { id: 9,  name: 'Bengaluru',   short: 'BLR',    type: 'prop',     group: 'teal',   price: 160, rent: 32, build: 70 },
  { id: 10, name: 'Mumbai',      short: 'MUM',    type: 'prop',     group: 'teal',   price: 180, rent: 36, build: 70 },
  { id: 11, name: 'Chance',      short: 'CHANCE', type: 'chance',   icon: '🎁', sub: 'EVENT' },
  { id: 12, name: 'Free Lounge', short: 'POT',    type: 'lounge',   icon: '💰', sub: 'BONUS' },
  // Top row (13..18, L->R)
  { id: 13, name: 'Singapore',   short: 'SG',     type: 'prop',     group: 'coral',  price: 200, rent: 40, build: 90 },
  { id: 14, name: 'Airport',     short: 'AIR',    type: 'hub',      group: 'hub',    price: 180, rent: 44, icon: '✈️' },
  { id: 15, name: 'Dubai',       short: 'DUBAI',  type: 'prop',     group: 'coral',  price: 220, rent: 44, build: 90 },
  { id: 16, name: 'Chance',      short: 'CHANCE', type: 'chance',   icon: '🎁', sub: 'EVENT' },
  { id: 17, name: 'Tokyo',       short: 'TOKYO',  type: 'prop',     group: 'purple', price: 240, rent: 48, build: 100 },
  { id: 18, name: 'Go To Jail',  short: 'ARREST', type: 'gotojail', icon: '🚓', sub: 'GO TO 6' },
  // Right col (19..23, T->B)
  { id: 19, name: 'Paris',       short: 'PARIS',  type: 'prop',     group: 'purple', price: 260, rent: 52, build: 100 },
  { id: 20, name: 'London',      short: 'LDN',    type: 'prop',     group: 'gold',   price: 280, rent: 56, build: 120 },
  { id: 21, name: 'Luxury Tax',  short: 'TAX',    type: 'tax',      icon: '💎', sub: '-$150', amount: 150 },
  { id: 22, name: 'Sydney',      short: 'SYD',    type: 'prop',     group: 'gold',   price: 300, rent: 60, build: 120 },
  { id: 23, name: 'New York',    short: 'NYC',    type: 'prop',     group: 'gold',   price: 340, rent: 68, build: 130 },
];

const CHANCE_CARDS = [
  { title: 'Startup Exit!',   desc: 'Collect +$200 profit',  delta: 200,  kind: 'gain' },
  { title: 'City Festival!',  desc: 'Collect +$130 bonus',   delta: 130,  kind: 'gain' },
  { title: 'Speeding Fine!',  desc: 'Pay $100 to Bonus Pot', delta: -100, kind: 'tax' },
  { title: 'Market Audit!',   desc: 'Pay $140 to Bonus Pot', delta: -140, kind: 'tax' },
  { title: 'VIP Flight!',     desc: 'Fly to START (+$200)',  kind: 'go_start' },
  { title: 'Rival Royalty!',  desc: 'Each rival pays $60',   kind: 'steal', amount: 60 },
  { title: 'Debt Relief!',    desc: 'Bank cuts $100 debt',   kind: 'debt_cut', amount: 100 },
];

const CASH_STEPS = [0, 50, 100, 150, 200, 300];

// 7x7 perimeter mapping
function tileGridPos(i) {
  if (i <= 6)  return { col: 6 - i, row: 6 };    // bottom R->L
  if (i <= 12) return { col: 0, row: 12 - i };   // left B->T
  if (i <= 18) return { col: i - 12, row: 0 };   // top L->R
  return { col: 6, row: i - 18 };                // right T->B
}

export default {
  id: 'tycoon',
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
    this.maybeTriggerAI(0.65);
  },

  onResize(w, h) {
    this.computeLayout(w, h);
  },

  resetState() {
    const active = Array.isArray(this.ctx.activePlayers) && this.ctx.activePlayers.length >= 2
      ? this.ctx.activePlayers.slice(0, 4)
      : ['red', 'blue'];
    this.order = active;
    this.playerCount = active.length;
    this.maxRounds = this.playerCount === 2 ? 15 : (this.playerCount === 3 ? 12 : 10);
    this.maxTurns = this.maxRounds * this.playerCount;

    this.players = {};
    for (const id of active) {
      const m = PLAYER_META[id];
      const isAI = this.ctx.mode === 'ai' && id !== 'red';
      this.players[id] = {
        id,
        name: isAI ? `AI-${m.short}` : m.label,
        short: m.short,
        cash: START_CASH,
        debt: 0,
        pos: 0,
        jail: 0,
        eliminated: false,
        color: m.color,
        dark: m.dark,
        cardA: m.cardA,
        cardB: m.cardB,
        digits: m.digits,
      };
    }

    this.owners = Array(BOARD_N).fill(null);
    this.levels = Array(BOARD_N).fill(0);
    this.mortgaged = Array(BOARD_N).fill(false);
    this.pot = 120;
    this.turnIdx = 0;
    this.turn = this.order[0];
    this.turnsPlayed = 0;
    this.bonusRoll = false;
    this.consecutiveSixes = 0;
    this.phase = 'roll'; // 'roll'|'rolling'|'moving'|'decide'|'event'|'jail'|'gameover'
    this.modal = null;   // null | 'bank' | 'trade' | 'trade_offer'
    this.dice = 1;
    this.diceDisplay = 1;
    this.diceTimer = 0;
    this.diceSpin = 0;
    this.stepsLeft = 0;
    this.hopStart = 0;
    this.hopEnd = 0;
    this.hopProgress = 0;
    this.eventTimer = 0;
    this.eventCard = null;
    this.cardAnim = null; // Metro Pay contactless swipe animation
    this.inspectIdx = -1;
    this.hoverIdx = -1;
    this.hoverBtn = null;
    this.buttons = [];
    this.logMsg = 'Tap ROLL DICE to begin!';
    this.aiTimer = 0;
    this.pendingCardIdx = 0;
    this.coinAnims = [];
    this.tradeDraft = { target: null, giveProp: null, wantProp: null, giveCashIdx: 0, wantCashIdx: 0 };
    this.activeOffer = null;
    this.bankPage = 0;
  },

  alivePlayers() {
    return this.order.filter((id) => !this.players[id].eliminated);
  },

  rivalsOf(id) {
    return this.alivePlayers().filter((x) => x !== id);
  },

  computeLayout(w, h) {
    this.w = w;
    this.h = h;
    this.portrait = h > w * 1.05;
    const reserveBot = this.portrait ? 152 : 34;
    const reserveTop = this.portrait ? 48 : 20;
    const availW = w - (this.portrait ? 10 : 36);
    const availH = h - reserveTop - reserveBot;
    const maxBoard = this.portrait ? 420 : 668;
    this.boardSize = Math.max(300, Math.min(availW, availH, maxBoard));
    this.tileSize = this.boardSize / 7;
    this.bx = (w - this.boardSize) / 2;
    this.by = this.portrait
      ? reserveTop + Math.max(0, (availH - this.boardSize) * 0.25)
      : (h - this.boardSize - 10) / 2;

    // Inner 5x5 courtyard
    this.ix = this.bx + this.tileSize;
    this.iy = this.by + this.tileSize;
    this.iw = this.tileSize * 5;
    this.ih = this.tileSize * 5;
  },

  tileRect(idx) {
    const { col, row } = tileGridPos(idx);
    return { x: this.bx + col * this.tileSize, y: this.by + row * this.tileSize, w: this.tileSize, h: this.tileSize };
  },

  tileCenter(idx) {
    const r = this.tileRect(idx);
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  },

  tileAt(x, y) {
    for (let i = 0; i < BOARD_N; i++) {
      const r = this.tileRect(i);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
    }
    return -1;
  },

  ownedBy(player) {
    const out = [];
    for (let i = 0; i < BOARD_N; i++) if (this.owners[i] === player) out.push(i);
    return out;
  },

  ownsMonopoly(player, group) {
    if (!group) return false;
    const members = TILES.filter((t) => t.group === group);
    return members.length >= 2 && members.every((t) => this.owners[t.id] === player && !this.mortgaged[t.id]);
  },

  calcRent(tileIdx) {
    const t = TILES[tileIdx];
    const owner = this.owners[tileIdx];
    if (!owner || !t.rent || this.mortgaged[tileIdx]) return 0;
    if (t.type === 'hub') {
      return this.ownsMonopoly(owner, 'hub') ? t.rent * 2 : t.rent;
    }
    const lv = this.levels[tileIdx];
    const mult = lv === 0 ? 1 : (lv === 1 ? 2.1 : (lv === 2 ? 3.5 : 5.2));
    const mono = lv === 0 && this.ownsMonopoly(owner, t.group) ? 2 : 1;
    return Math.round(t.rent * mult * mono);
  },

  assetValue(idx) {
    const t = TILES[idx];
    if (!t.price) return 0;
    const base = this.mortgaged[idx] ? Math.round(t.price * 0.4) : Math.round(t.price * 0.85);
    return base + this.levels[idx] * Math.round((t.build || 0) * 0.7);
  },

  netWorth(player) {
    const p = this.players[player];
    if (!p || p.eliminated) return -1;
    let total = p.cash - p.debt;
    for (let i = 0; i < BOARD_N; i++) {
      if (this.owners[i] === player) total += this.assetValue(i);
    }
    return total;
  },

  syncHUD() {
    const map = {};
    for (const id of this.order) {
      map[id] = this.players[id].eliminated ? 0 : this.netWorth(id);
    }
    if (this.ctx.setScores) this.ctx.setScores(map);
    else this.ctx.setScore(map.red ?? 0, map.blue ?? 0);
  },

  isMyTurnLocal() {
    if (!this.ctx.isActive()) return false;
    if (this.players[this.turn]?.eliminated) return false;
    if (this.ctx.mode === 'ai' && this.turn !== 'red') return false;
    if (this.ctx.online && this.turn !== this.ctx.online.role) return false;
    return true;
  },

  canRespondToOffer() {
    if (!this.activeOffer) return false;
    if (this.ctx.online) return this.ctx.online.role === this.activeOffer.to;
    return true;
  },

  // ========== METRO PAY ELECTRONIC CARD PAYMENT SYSTEM ==========
  triggerCardPay({ from, to, amount, label = 'PAYMENT', kind = 'pay' }) {
    const amt = Math.max(0, Math.round(amount));
    if (amt <= 0) return;
    this.cardAnim = {
      from,
      to,
      amount: amt,
      label,
      kind, // 'pay' | 'gain' | 'loan' | 'trade'
      t: 0,
      dur: 1.15,
    };
    this.ctx.sound('card');
    this.ctx.haptic(14);
  },

  spawnCoins(fx, fy, tx, ty, color = '#fbbf24', count = 8) {
    for (let i = 0; i < count; i++) {
      this.coinAnims.push({ x: fx + (Math.random() - 0.5) * 16, y: fy + (Math.random() - 0.5) * 16, tx, ty, t: -i * 0.04, color });
    }
  },

  handleKeyDown(code) {
    if (code === 'Escape') {
      if (this.modal === 'bank' || this.modal === 'trade') { this.modal = null; return; }
      if (this.inspectIdx >= 0) { this.inspectIdx = -1; return; }
    }
    if (!this.isMyTurnLocal() || this.modal) return;
    if (code === 'Space' || code === 'Enter') {
      if (this.phase === 'roll') this.doAction('roll');
      else if (this.phase === 'decide') {
        const b = this.buttons.find((x) => (x.id === 'buy' || x.id === 'upgrade') && !x.disabled);
        this.doAction(b ? b.id : 'skip');
      } else if (this.phase === 'jail') {
        this.doAction(this.players[this.turn].cash >= BAIL_COST ? 'bail' : 'wait_jail');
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
    this.hoverIdx = this.modal ? -1 : this.tileAt(x, y);
  },

  handlePointerDown(x, y) {
    for (const b of this.buttons) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        if (b.disabled) return;
        this.handleButton(b.id, b.data);
        return;
      }
    }
    if (this.modal) return;
    const ti = this.tileAt(x, y);
    if (ti >= 0) {
      this.inspectIdx = this.inspectIdx === ti ? -1 : ti;
      this.ctx.sound('click');
    } else if (this.inspectIdx >= 0) {
      this.inspectIdx = -1;
    }
  },

  handleButton(id, data) {
    this.ctx.sound('click');
    if (id === 'close_inspect') { this.inspectIdx = -1; return; }
    if (id === 'close_modal') { this.modal = null; return; }

    if (id === 'open_bank') {
      if (!this.isMyTurnLocal()) return;
      this.inspectIdx = -1;
      this.bankPage = 0;
      this.modal = 'bank';
      return;
    }
    if (id === 'open_trade') {
      if (!this.isMyTurnLocal()) return;
      const rivals = this.rivalsOf(this.turn);
      if (!rivals.length) return;
      this.inspectIdx = -1;
      const target = rivals[0];
      const myP = this.ownedBy(this.turn).filter((i) => this.levels[i] === 0);
      const opP = this.ownedBy(target).filter((i) => this.levels[i] === 0);
      this.tradeDraft = {
        target,
        giveProp: myP[0] ?? null,
        wantProp: opP[0] ?? null,
        giveCashIdx: 0,
        wantCashIdx: 0,
      };
      this.modal = 'trade';
      return;
    }

    // Bank actions
    if (id === 'borrow') { this.bankOp('borrow', data); return; }
    if (id === 'repay')  { this.bankOp('repay', data); return; }
    if (id === 'repay_all') { this.bankOp('repay', this.players[this.turn].debt); return; }
    if (id === 'toggle_mortgage') { this.bankOp('mortgage', data); return; }
    if (id === 'bank_prev') { this.bankPage = Math.max(0, this.bankPage - 1); return; }
    if (id === 'bank_next') { this.bankPage++; return; }

    // Trade draft controls
    if (id === 'tr_cycle_target') {
      const rivals = this.rivalsOf(this.turn);
      const ci = Math.max(0, rivals.indexOf(this.tradeDraft.target));
      const next = rivals[(ci + 1) % rivals.length];
      this.tradeDraft.target = next;
      const opP = this.ownedBy(next).filter((i) => this.levels[i] === 0);
      this.tradeDraft.wantProp = opP[0] ?? null;
      return;
    }
    if (id === 'tr_cycle_give_p') {
      const list = [null, ...this.ownedBy(this.turn).filter((i) => this.levels[i] === 0)];
      const ci = Math.max(0, list.indexOf(this.tradeDraft.giveProp));
      this.tradeDraft.giveProp = list[(ci + 1) % list.length];
      return;
    }
    if (id === 'tr_cycle_want_p') {
      const opp = this.tradeDraft.target;
      const list = [null, ...this.ownedBy(opp).filter((i) => this.levels[i] === 0)];
      const ci = Math.max(0, list.indexOf(this.tradeDraft.wantProp));
      this.tradeDraft.wantProp = list[(ci + 1) % list.length];
      return;
    }
    if (id === 'tr_cycle_give_c') {
      this.tradeDraft.giveCashIdx = (this.tradeDraft.giveCashIdx + 1) % CASH_STEPS.length;
      return;
    }
    if (id === 'tr_cycle_want_c') {
      this.tradeDraft.wantCashIdx = (this.tradeDraft.wantCashIdx + 1) % CASH_STEPS.length;
      return;
    }
    if (id === 'tr_send') {
      const opp = this.tradeDraft.target;
      if (!opp || !this.players[opp] || this.players[opp].eliminated) return;
      const offer = {
        from: this.turn,
        to: opp,
        giveProp: this.tradeDraft.giveProp,
        wantProp: this.tradeDraft.wantProp,
        giveCash: CASH_STEPS[this.tradeDraft.giveCashIdx],
        wantCash: CASH_STEPS[this.tradeDraft.wantCashIdx],
      };
      if (offer.giveProp === null && offer.wantProp === null && offer.giveCash === 0 && offer.wantCash === 0) return;
      if (this.players[this.turn].cash < offer.giveCash) return;
      this.modal = null;
      this.submitTradeOffer(offer, false);
      return;
    }
    if (id === 'tr_accept' && this.activeOffer && this.canRespondToOffer()) {
      this.executeTrade(this.activeOffer, false);
      return;
    }
    if (id === 'tr_decline' && this.activeOffer && this.canRespondToOffer()) {
      this.declineTrade(false);
      return;
    }

    // Standard turn actions
    if (this.isMyTurnLocal()) this.doAction(id);
  },

  bankOp(op, value, remoteActor = null) {
    const actor = remoteActor || this.turn;
    const p = this.players[actor];
    if (!p || p.eliminated) return;
    const fromRemote = remoteActor !== null;

    if (op === 'borrow') {
      const amt = Math.min(value, MAX_DEBT - p.debt);
      if (amt <= 0) return;
      p.cash += amt;
      p.debt += amt;
      this.syncHUD();
      this.triggerCardPay({ from: 'bank', to: actor, amount: amt, label: 'CREDIT ADVANCE', kind: 'loan' });
      this.logMsg = `${p.name} borrowed $${amt} (Debt $${p.debt})`;
    } else if (op === 'repay') {
      const amt = Math.min(value, p.debt, Math.max(0, p.cash));
      if (amt <= 0) return;
      p.cash -= amt;
      p.debt -= amt;
      this.syncHUD();
      this.triggerCardPay({ from: actor, to: 'bank', amount: amt, label: 'DEBT REPAID', kind: 'gain' });
      this.logMsg = `${p.name} repaid $${amt} (Debt $${p.debt})`;
    } else if (op === 'mortgage') {
      const idx = value;
      const t = TILES[idx];
      if (this.owners[idx] !== actor || !t.price || this.levels[idx] > 0) return;
      if (!this.mortgaged[idx]) {
        const cashVal = Math.round(t.price * 0.6);
        this.mortgaged[idx] = true;
        p.cash += cashVal;
        this.syncHUD();
        this.triggerCardPay({ from: 'bank', to: actor, amount: cashVal, label: `MORTGAGE ${t.short}`, kind: 'loan' });
        this.logMsg = `${p.name} mortgaged ${t.name} (+$${cashVal})`;
      } else {
        const redeem = Math.round(t.price * 0.65);
        if (p.cash < redeem) return;
        this.mortgaged[idx] = false;
        p.cash -= redeem;
        this.syncHUD();
        this.triggerCardPay({ from: actor, to: 'bank', amount: redeem, label: `REDEEM ${t.short}`, kind: 'pay' });
        this.logMsg = `${p.name} redeemed ${t.name} (-$${redeem})`;
      }
    }

    if (this.ctx.online && !fromRemote) {
      this.ctx.online.send('move', { action: 'bank', op, value });
    }
  },

  submitTradeOffer(offer, fromRemote) {
    if (this.ctx.online && !fromRemote) {
      this.ctx.online.send('move', { action: 'trade_offer', offer });
    }
    if (this.ctx.mode === 'ai' && offer.to !== 'red') {
      const targetP = this.players[offer.to];
      const aiGain = (offer.giveProp !== null ? this.assetValue(offer.giveProp) : 0) + offer.giveCash;
      const aiGive = (offer.wantProp !== null ? this.assetValue(offer.wantProp) : 0) + offer.wantCash;
      const bonus = offer.giveProp !== null && this.wouldCompleteGroup(offer.to, offer.giveProp) ? 95 : 0;
      const threshold = this.ctx.difficulty === 'easy' ? -30 : (this.ctx.difficulty === 'medium' ? 10 : 40);
      if (targetP.cash >= offer.wantCash && aiGain + bonus >= aiGive + threshold) {
        this.executeTrade(offer, true);
      } else {
        this.ctx.sound('foul');
        this.logMsg = `${targetP.name} declined the trade offer.`;
        this.ctx.vfx.text(this.bx + this.boardSize / 2, this.by + this.boardSize / 2, 'DECLINED', '#fca5a5', 22, 0.9);
      }
      return;
    }
    this.activeOffer = offer;
    this.modal = 'trade_offer';
  },

  wouldCompleteGroup(player, tileIdx) {
    const grp = TILES[tileIdx]?.group;
    if (!grp) return false;
    return TILES.filter((t) => t.group === grp && t.id !== tileIdx).every((t) => this.owners[t.id] === player);
  },

  executeTrade(offer, fromRemote) {
    const fromP = this.players[offer.from];
    const toP = this.players[offer.to];
    if (!fromP || !toP || fromP.cash < offer.giveCash || toP.cash < offer.wantCash) {
      this.declineTrade(fromRemote);
      return;
    }
    if (offer.giveProp !== null && this.owners[offer.giveProp] === offer.from) this.owners[offer.giveProp] = offer.to;
    if (offer.wantProp !== null && this.owners[offer.wantProp] === offer.to) this.owners[offer.wantProp] = offer.from;
    fromP.cash = fromP.cash - offer.giveCash + offer.wantCash;
    toP.cash = toP.cash + offer.giveCash - offer.wantCash;
    this.activeOffer = null;
    this.modal = null;
    this.syncHUD();
    const netCash = offer.giveCash - offer.wantCash;
    if (netCash > 0) this.triggerCardPay({ from: offer.from, to: offer.to, amount: netCash, label: 'TRADE WIRE', kind: 'trade' });
    else if (netCash < 0) this.triggerCardPay({ from: offer.to, to: offer.from, amount: -netCash, label: 'TRADE WIRE', kind: 'trade' });
    else this.ctx.sound('win');
    this.ctx.haptic(24);
    this.ctx.vfx.burst(this.bx + this.boardSize / 2, this.by + this.boardSize / 2, '#22c55e', 24, 210, 4);
    this.ctx.vfx.text(this.bx + this.boardSize / 2, this.by + this.boardSize / 2, 'DEAL CLOSED!', '#4ade80', 26, 1.0);
    this.logMsg = `${fromP.name} & ${toP.name} closed a deal!`;
    if (this.ctx.online && !fromRemote) {
      this.ctx.online.send('move', { action: 'trade_accept', offer });
    }
  },

  declineTrade(fromRemote) {
    this.activeOffer = null;
    this.modal = null;
    this.ctx.sound('foul');
    this.logMsg = 'Trade offer declined.';
    if (this.ctx.online && !fromRemote) {
      this.ctx.online.send('move', { action: 'trade_decline' });
    }
  },

  doAction(action, remoteData = null) {
    const p = this.players[this.turn];
    const fromRemote = remoteData !== null;
    this.inspectIdx = -1;
    this.modal = null;

    if (action === 'roll' && this.phase === 'roll') {
      const val = remoteData?.val ?? (1 + Math.floor(Math.random() * 6));
      const cardIdx = remoteData?.cardIdx ?? Math.floor(Math.random() * CHANCE_CARDS.length);
      this.dice = val;
      this.pendingCardIdx = cardIdx;
      this.bonusRoll = (val === 6 && this.consecutiveSixes < 2);
      this.consecutiveSixes = val === 6 ? (this.consecutiveSixes + 1) : 0;
      this.phase = 'rolling';
      this.diceTimer = 0.56;
      this.ctx.sound('dash');
      this.ctx.haptic(12);
      if (this.ctx.online && !fromRemote) this.ctx.online.send('move', { action: 'roll', val, cardIdx });
      return;
    }

    if (action === 'buy' && this.phase === 'decide') {
      const t = TILES[p.pos];
      if (!this.owners[p.pos] && p.cash >= t.price) {
        p.cash -= t.price;
        this.owners[p.pos] = p.id;
        this.syncHUD();
        const c = this.tileCenter(p.pos);
        this.triggerCardPay({ from: p.id, to: 'bank', amount: t.price, label: `BOUGHT ${t.short}`, kind: 'pay' });
        this.ctx.vfx.burst(c.x, c.y, p.color, 18, 170, 3.5);
        this.ctx.vfx.text(c.x, c.y - 12, `OWNED! -$${t.price}`, p.color, 15, 0.85);
        this.logMsg = `${p.name} bought ${t.name} ($${t.price})`;
        if (this.ctx.online && !fromRemote) this.ctx.online.send('move', { action: 'buy' });
        this.endTurn();
      }
      return;
    }

    if (action === 'upgrade' && this.phase === 'decide') {
      const t = TILES[p.pos];
      if (this.owners[p.pos] === p.id && !this.mortgaged[p.pos] && this.levels[p.pos] < 3 && t.build && p.cash >= t.build) {
        p.cash -= t.build;
        this.levels[p.pos]++;
        this.syncHUD();
        const c = this.tileCenter(p.pos);
        this.triggerCardPay({ from: p.id, to: 'bank', amount: t.build, label: this.levels[p.pos] === 3 ? `HOTEL ${t.short}` : `BUILD ${t.short}`, kind: 'pay' });
        this.ctx.vfx.burst(c.x, c.y, '#fbbf24', 22, 190, 4);
        this.ctx.vfx.text(c.x, c.y - 14, this.levels[p.pos] === 3 ? 'HOTEL!' : `+HOUSE Lv.${this.levels[p.pos]}`, '#fbbf24', 17, 0.9);
        this.logMsg = `${p.name} upgraded ${t.name} to Lv.${this.levels[p.pos]}`;
        if (this.ctx.online && !fromRemote) this.ctx.online.send('move', { action: 'upgrade' });
        this.endTurn();
      }
      return;
    }

    if (action === 'skip' && this.phase === 'decide') {
      this.ctx.sound('click');
      this.logMsg = `${p.name} passed.`;
      if (this.ctx.online && !fromRemote) this.ctx.online.send('move', { action: 'skip' });
      this.endTurn();
      return;
    }

    if (action === 'bail' && this.phase === 'jail') {
      if (p.cash >= BAIL_COST) {
        p.cash -= BAIL_COST;
        this.pot += BAIL_COST;
        p.jail = 0;
        this.syncHUD();
        this.triggerCardPay({ from: p.id, to: 'pot', amount: BAIL_COST, label: 'JAIL BAIL', kind: 'pay' });
        this.logMsg = `${p.name} paid $${BAIL_COST} bail — Roll!`;
        this.phase = 'roll';
        if (this.ctx.online && !fromRemote) this.ctx.online.send('move', { action: 'bail' });
        this.maybeTriggerAI(0.5);
      }
      return;
    }

    if (action === 'wait_jail' && this.phase === 'jail') {
      p.jail = 0;
      this.bonusRoll = false;
      this.ctx.sound('foul');
      this.logMsg = `${p.name} skipped 1 turn in Jail.`;
      if (this.ctx.online && !fromRemote) this.ctx.online.send('move', { action: 'wait_jail' });
      this.endTurn();
    }
  },

  applyRemoteAction(msg) {
    if (msg.action === 'bank') this.bankOp(msg.op, msg.value, msg.from);
    else if (msg.action === 'trade_offer') this.submitTradeOffer(msg.offer, true);
    else if (msg.action === 'trade_accept') this.executeTrade(msg.offer, true);
    else if (msg.action === 'trade_decline') this.declineTrade(true);
    else this.doAction(msg.action, msg);
  },

  chargePlayer(victim, amount, recipient = null, label = 'CHARGE') {
    victim.cash -= amount;
    if (recipient) recipient.cash += amount;
    else this.pot += amount;

    this.triggerCardPay({
      from: victim.id,
      to: recipient ? recipient.id : 'pot',
      amount,
      label,
      kind: 'pay',
    });

    // Auto-borrow rescue from Bank if player hits negative cash & has credit limit left!
    if (victim.cash < 0) {
      const needed = -victim.cash;
      const room = MAX_DEBT - victim.debt;
      if (room >= needed) {
        const loan = Math.min(room, Math.ceil(needed / 50) * 50);
        victim.cash += loan;
        victim.debt += loan;
        this.logMsg = `${victim.name} auto-borrowed $${loan} (Debt $${victim.debt})`;
        this.ctx.vfx.text(this.bx + this.boardSize / 2, this.by + this.boardSize / 2 - 28, `AUTO-LOAN +$${loan}`, '#fbbf24', 17, 1.0);
      }
    }
    this.syncHUD();

    if (victim.cash < 0) {
      victim.eliminated = true;
      victim.cash = 0;
      for (let i = 0; i < BOARD_N; i++) {
        if (this.owners[i] === victim.id) {
          this.owners[i] = recipient ? recipient.id : null;
          if (!recipient) { this.levels[i] = 0; this.mortgaged[i] = false; }
        }
      }
      this.logMsg = `${victim.name} went bankrupt & is OUT!`;
      this.ctx.vfx.shake(10, 0.25);
      this.syncHUD();
      const alive = this.alivePlayers();
      if (alive.length <= 1) {
        this.phase = 'gameover';
        this.ctx.finish(alive[0] || 'tie');
        return true;
      }
    }
    return false;
  },

  resolveLanding() {
    const p = this.players[this.turn];
    const t = TILES[p.pos];
    const c = this.tileCenter(p.pos);

    if (t.type === 'start' || t.type === 'jail') {
      this.logMsg = t.type === 'start' ? `${p.name} landed on START!` : `${p.name} is visiting Jail.`;
      this.eventTimer = 0.65;
      this.phase = 'event';
      return;
    }

    if (t.type === 'gotojail') {
      p.pos = 6; p.jail = 1;
      this.bonusRoll = false;
      const jc = this.tileCenter(6);
      this.ctx.sound('foul'); this.ctx.haptic(28); this.ctx.vfx.shake(8, 0.2);
      this.ctx.vfx.text(jc.x, jc.y - 16, 'JAILED!', '#fca5a5', 22, 0.9);
      this.eventCard = { title: 'Busted!', desc: 'Sent straight to Jail', kind: 'tax' };
      this.eventTimer = 1.1; this.phase = 'event';
      return;
    }

    if (t.type === 'tax') {
      const amt = t.amount || 100;
      this.spawnCoins(c.x, c.y, this.bx + this.boardSize / 2, this.by + this.boardSize / 2, '#f97316', 8);
      this.ctx.vfx.text(c.x, c.y - 14, `-$${amt}`, '#fb923c', 18, 0.9);
      this.logMsg = `${p.name} tapped $${amt} ${t.name}!`;
      if (this.chargePlayer(p, amt, null, t.name.toUpperCase())) return;
      this.eventTimer = 1.1; this.phase = 'event';
      return;
    }

    if (t.type === 'lounge') {
      if (this.pot > 0) {
        const won = this.pot;
        p.cash += won; this.pot = 0; this.syncHUD();
        this.spawnCoins(this.bx + this.boardSize / 2, this.by + this.boardSize / 2, c.x, c.y, '#fbbf24', 12);
        this.triggerCardPay({ from: 'pot', to: p.id, amount: won, label: 'JACKPOT PAYOUT', kind: 'gain' });
        this.ctx.vfx.burst(c.x, c.y, '#fbbf24', 22, 200, 4);
        this.eventCard = { title: 'Jackpot Pot!', desc: `Claimed +$${won}!`, kind: 'gain' };
      } else {
        this.logMsg = `${p.name} relaxed at the Lounge.`;
      }
      this.eventTimer = 1.15; this.phase = 'event';
      return;
    }

    if (t.type === 'chance') {
      const card = CHANCE_CARDS[this.pendingCardIdx % CHANCE_CARDS.length];
      this.eventCard = card;
      this.ctx.sound('signal');
      if (card.kind === 'gain') {
        p.cash += card.delta; this.syncHUD();
        this.triggerCardPay({ from: 'bank', to: p.id, amount: card.delta, label: card.title.toUpperCase(), kind: 'gain' });
        this.ctx.vfx.text(c.x, c.y - 16, `+$${card.delta}`, '#4ade80', 20, 0.95);
      } else if (card.kind === 'tax') {
        this.ctx.vfx.text(c.x, c.y - 16, `-$${Math.abs(card.delta)}`, '#f87171', 20, 0.95);
        if (this.chargePlayer(p, Math.abs(card.delta), null, card.title.toUpperCase())) return;
      } else if (card.kind === 'go_start') {
        p.pos = 0; p.cash += PASS_GO_BONUS; this.syncHUD();
        this.triggerCardPay({ from: 'bank', to: p.id, amount: PASS_GO_BONUS, label: 'VIP START BONUS', kind: 'gain' });
        const sc = this.tileCenter(0);
        this.ctx.vfx.burst(sc.x, sc.y, '#fbbf24', 20, 180, 4);
      } else if (card.kind === 'steal') {
        for (const rid of this.rivalsOf(p.id)) {
          const opp = this.players[rid];
          const oc = this.tileCenter(opp.pos);
          this.spawnCoins(oc.x, oc.y, c.x, c.y, '#fbbf24', 6);
          if (this.chargePlayer(opp, card.amount, p, 'ROYALTY FEE')) return;
        }
      } else if (card.kind === 'debt_cut') {
        if (p.debt > 0) p.debt = Math.max(0, p.debt - card.amount);
        else {
          p.cash += 80;
          this.triggerCardPay({ from: 'bank', to: p.id, amount: 80, label: 'CREDIT REWARD', kind: 'gain' });
        }
        this.syncHUD();
      }
      this.eventTimer = 1.3; this.phase = 'event';
      return;
    }

    const owner = this.owners[p.pos];
    if (!owner) {
      this.phase = 'decide';
      this.logMsg = `${t.name} for sale ($${t.price}) — Tap card or buy!`;
      this.maybeTriggerAI(0.65);
    } else if (owner === p.id) {
      if (t.type === 'prop' && !this.mortgaged[p.pos] && this.levels[p.pos] < 3) {
        this.phase = 'decide';
        this.logMsg = `Upgrade ${t.name} for $${t.build}?`;
        this.maybeTriggerAI(0.65);
      } else {
        this.logMsg = `${p.name} visited ${t.name}.`;
        this.eventTimer = 0.55; this.phase = 'event';
      }
    } else {
      const opp = this.players[owner];
      const rent = this.calcRent(p.pos);
      if (rent === 0) {
        this.logMsg = `${t.name} is mortgaged — $0 rent!`;
        this.eventTimer = 0.7; this.phase = 'event';
        return;
      }
      const oc = this.tileCenter(opp.pos);
      this.spawnCoins(c.x, c.y, oc.x, oc.y, opp.color, 10);
      this.ctx.vfx.shake(6, 0.16);
      this.ctx.vfx.text(c.x, c.y - 16, `RENT -$${rent}`, '#ff8fa3', 18, 0.95);
      this.logMsg = `${p.name} paid $${rent} rent to ${opp.name}!`;
      if (this.chargePlayer(p, rent, opp, `RENT · ${t.short}`)) return;
      this.eventTimer = 1.15; this.phase = 'event';
    }
  },

  endTurn() {
    this.eventCard = null;
    const alive = this.alivePlayers();
    if (alive.length <= 1) {
      this.phase = 'gameover';
      this.ctx.finish(alive[0] || 'tie');
      return;
    }

    // Bonus roll on rolling a 6 (unless jailed or eliminated)!
    if (this.bonusRoll && !this.players[this.turn].eliminated && this.players[this.turn].jail === 0) {
      this.bonusRoll = false;
      this.phase = 'roll';
      this.logMsg = `${this.players[this.turn].name} rolled 6! BONUS ROLL!`;
      this.ctx.vfx.text(this.bx + this.boardSize / 2, this.by + this.boardSize / 2, 'ROLLED 6! AGAIN!', '#fbbf24', 22, 0.95);
      this.maybeTriggerAI(0.65);
      return;
    }

    this.bonusRoll = false;
    this.consecutiveSixes = 0;
    this.turnsPlayed++;
    if (this.turnsPlayed >= this.maxTurns) {
      let bestId = alive[0];
      let bestW = this.netWorth(alive[0]);
      let tied = false;
      for (let i = 1; i < alive.length; i++) {
        const w = this.netWorth(alive[i]);
        if (w > bestW) { bestW = w; bestId = alive[i]; tied = false; }
        else if (w === bestW) tied = true;
      }
      this.phase = 'gameover';
      this.syncHUD();
      this.ctx.finish(tied ? 'tie' : bestId);
      return;
    }

    // Advance to next non-eliminated player
    for (let step = 1; step <= this.order.length; step++) {
      const ni = (this.turnIdx + step) % this.order.length;
      if (!this.players[this.order[ni]].eliminated) {
        this.turnIdx = ni;
        this.turn = this.order[ni];
        break;
      }
    }
    this.ctx.setTurn(this.turn);
    const next = this.players[this.turn];
    if (next.jail > 0) {
      this.phase = 'jail';
      this.logMsg = `${next.name} is in Jail! Bail ($${BAIL_COST}) or skip.`;
    } else {
      this.phase = 'roll';
      this.logMsg = `${next.name}'s turn — Roll or tap Metro Pay!`;
    }
    this.maybeTriggerAI(0.68);
  },

  maybeTriggerAI(delay = 0.65) {
    if (this.ctx.mode === 'ai' && this.turn !== 'red' && !this.players[this.turn]?.eliminated && this.phase !== 'gameover') {
      this.aiTimer = delay;
    }
  },

  aiAct() {
    if (this.ctx.mode !== 'ai' || this.turn === 'red') return;
    const p = this.players[this.turn];
    if (!p || p.eliminated) return;
    const diff = this.ctx.difficulty;
    if (p.debt > 0 && p.cash > 420) {
      this.bankOp('repay', Math.min(p.debt, 200));
    }
    if (this.phase === 'roll') {
      this.doAction('roll');
    } else if (this.phase === 'jail') {
      this.doAction(p.cash >= 240 ? 'bail' : 'wait_jail');
    } else if (this.phase === 'decide') {
      const t = TILES[p.pos];
      if (!this.owners[p.pos]) {
        const wouldMono = this.wouldCompleteGroup(p.id, p.pos);
        if (p.cash < t.price && wouldMono && diff !== 'easy' && p.debt + 100 <= MAX_DEBT) {
          this.bankOp('borrow', 100);
        }
        const reserve = diff === 'easy' ? 260 : (diff === 'medium' ? 140 : 60);
        const buy = p.cash >= t.price && (wouldMono || p.cash - t.price >= reserve || diff === 'hard');
        this.doAction(buy ? 'buy' : 'skip');
      } else {
        const upg = t.build && this.levels[p.pos] < 3 && p.cash - t.build >= 150;
        this.doAction(upg ? 'upgrade' : 'skip');
      }
    }
  },

  update(dt, active) {
    if (this.cardAnim) {
      this.cardAnim.t += dt;
      if (this.cardAnim.t >= this.cardAnim.dur) this.cardAnim = null;
    }
    for (let i = this.coinAnims.length - 1; i >= 0; i--) {
      this.coinAnims[i].t += dt * 2.2;
      if (this.coinAnims[i].t >= 1) this.coinAnims.splice(i, 1);
    }
    if (!active || this.phase === 'gameover') return;
    if (this.aiTimer > 0) {
      this.aiTimer -= dt;
      if (this.aiTimer <= 0) this.aiAct();
    }
    if (this.phase === 'rolling') {
      this.diceTimer -= dt;
      this.diceSpin += dt * 22;
      this.diceDisplay = 1 + (Math.floor(this.diceSpin * 1.4) % 6);
      if (this.diceTimer <= 0) {
        this.diceDisplay = this.dice;
        this.stepsLeft = this.dice;
        this.phase = 'moving';
        this.startNextHop();
      }
      return;
    }
    if (this.phase === 'moving') {
      const p = this.players[this.turn];
      this.hopProgress = Math.min(1, this.hopProgress + dt * 5.6);
      if (this.hopProgress >= 1) {
        p.pos = this.hopEnd;
        this.ctx.sound('tap');
        if (p.pos === 0 && this.stepsLeft > 0) {
          p.cash += PASS_GO_BONUS;
          this.triggerCardPay({ from: 'bank', to: p.id, amount: PASS_GO_BONUS, label: 'SALARY · START', kind: 'gain' });
          if (p.debt > 0) {
            const interest = Math.max(10, Math.round(p.debt * LOAN_INTEREST));
            p.cash -= interest;
            this.pot += interest;
            this.ctx.vfx.text(this.tileCenter(0).x, this.tileCenter(0).y - 32, `INT -$${interest}`, '#fb923c', 13, 1.0);
          }
          this.syncHUD();
          this.ctx.vfx.text(this.tileCenter(0).x, this.tileCenter(0).y - 16, `+$${PASS_GO_BONUS}`, '#4ade80', 16, 0.9);
        }
        this.stepsLeft--;
        if (this.stepsLeft > 0) this.startNextHop();
        else this.resolveLanding();
      }
      return;
    }
    if (this.phase === 'event') {
      this.eventTimer -= dt;
      if (this.eventTimer <= 0) this.endTurn();
    }
  },

  startNextHop() {
    this.hopStart = this.players[this.turn].pos;
    this.hopEnd = (this.hopStart + 1) % BOARD_N;
    this.hopProgress = 0;
  },

  render(g, w, h) {
    const bg = g.createRadialGradient(w / 2, h / 2, this.boardSize * 0.14, w / 2, h / 2, Math.max(w, h) * 0.78);
    bg.addColorStop(0, '#162847');
    bg.addColorStop(1, '#070d1b');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 2.5D elevated slab
    g.save();
    g.fillStyle = 'rgba(0,0,0,0.52)';
    g.beginPath(); g.roundRect(this.bx + 4, this.by + 15, this.boardSize, this.boardSize, 16); g.fill();
    g.fillStyle = '#0f172a';
    g.beginPath(); g.roundRect(this.bx, this.by + 8, this.boardSize, this.boardSize, 15); g.fill();
    g.fillStyle = '#1e2d4a';
    g.beginPath(); g.roundRect(this.bx, this.by, this.boardSize, this.boardSize, 15); g.fill();
    g.restore();

    // Inner felt courtyard
    const felt = g.createRadialGradient(this.ix + this.iw / 2, this.iy + this.ih / 2, 18, this.ix + this.iw / 2, this.iy + this.ih / 2, this.iw * 0.75);
    felt.addColorStop(0, '#164e3e');
    felt.addColorStop(1, '#0c2b24');
    g.fillStyle = felt;
    g.fillRect(this.ix, this.iy, this.iw, this.ih);

    for (let i = 0; i < BOARD_N; i++) this.drawTile(g, i);

    this.buttons = [];
    if (!this.modal && !(this.eventCard && this.phase === 'event') && this.inspectIdx < 0) {
      this.drawCenterPanel(g);
    } else {
      this.drawCenterHUDOnly(g);
    }

    // Tokens (4-corner parking so labels stay crisp!)
    this.order.forEach((id, idx) => {
      const p = this.players[id];
      if (!p.eliminated) this.drawToken(g, p, idx);
    });

    // Flying coin VFX
    for (const cn of this.coinAnims) {
      if (cn.t < 0) continue;
      const e = 1 - Math.pow(1 - cn.t, 3);
      const cx = cn.x + (cn.tx - cn.x) * e;
      const cy = cn.y + (cn.ty - cn.y) * e - Math.sin(cn.t * Math.PI) * 34;
      g.save();
      g.fillStyle = cn.color; g.strokeStyle = '#ffffff'; g.lineWidth = 1.5;
      g.beginPath(); g.arc(cx, cy, 5.5, 0, Math.PI * 2); g.fill(); g.stroke();
      g.restore();
    }

    if (this.portrait && !this.modal) {
      this.drawPortraitActionDock(g, w);
    }

    if (this.eventCard && this.phase === 'event') this.drawEventCard(g);
    else if (this.modal === 'bank') this.drawBankModal(g);
    else if (this.modal === 'trade') this.drawTradeModal(g);
    else if (this.modal === 'trade_offer' && this.activeOffer) this.drawTradeOfferModal(g);
    else if (this.inspectIdx >= 0) this.drawInspector(g, this.inspectIdx);

    // Metro Pay contactless card swipe overlay (rendered crisp on top!)
    if (this.cardAnim) this.drawCardPaymentOverlay(g);
  },

  drawTile(g, idx) {
    const t = TILES[idx];
    const r = this.tileRect(idx);
    const owner = this.owners[idx];
    const om = owner ? PLAYER_META[owner] : null;
    const mort = this.mortgaged[idx];
    const isHov = this.hoverIdx === idx || this.inspectIdx === idx;
    const isMono = owner && t.group && this.ownsMonopoly(owner, t.group);

    g.save();
    const pad = 1.5;
    const ownedBg = owner === 'red' ? '#3a1728' : (owner === 'blue' ? '#122952' : (owner === 'green' ? '#113825' : '#3a2d10'));
    g.fillStyle = mort ? '#1e2433' : (owner ? ownedBg : (t.type === 'start' ? '#17382c' : (t.type === 'lounge' ? '#312b17' : '#18243d')));
    g.strokeStyle = isHov ? '#fbbf24' : (owner ? (mort ? '#64748b' : om.color) : 'rgba(255,255,255,0.11)');
    g.lineWidth = isHov ? 2.5 : (owner ? 2 : 1.2);
    g.beginPath(); g.roundRect(r.x + pad, r.y + pad, r.w - pad * 2, r.h - pad * 2, 5); g.fill(); g.stroke();

    const grp = t.group ? GROUP_COLORS[t.group] : null;
    if (grp) {
      const bandH = Math.max(9, r.h * 0.21);
      g.fillStyle = mort ? '#475569' : grp.main;
      g.beginPath(); g.roundRect(r.x + pad + 0.5, r.y + pad + 0.5, r.w - (pad + 0.5) * 2, bandH, [4, 4, 0, 0]); g.fill();

      const lv = this.levels[idx];
      if (lv > 0) {
        const hw = Math.max(5, r.w * 0.14);
        const sx = r.x + r.w / 2 - ((lv === 3 ? 1 : lv) * (hw + 2)) / 2;
        for (let k = 0; k < (lv === 3 ? 1 : lv); k++) {
          g.fillStyle = lv === 3 ? '#fef08a' : '#4ade80';
          g.strokeStyle = '#0f172a'; g.lineWidth = 1;
          g.fillRect(sx + k * (hw + 2), r.y + pad + 2, lv === 3 ? hw * 1.9 : hw, bandH - 4);
          g.strokeRect(sx + k * (hw + 2), r.y + pad + 2, lv === 3 ? hw * 1.9 : hw, bandH - 4);
        }
      }
      if (isMono && lv === 0 && r.w >= 58) {
        g.fillStyle = '#fef08a';
        g.font = `900 ${Math.max(7, Math.floor(r.w * 0.11))}px system-ui, sans-serif`;
        g.textAlign = 'right'; g.textBaseline = 'top';
        g.fillText('×2', r.x + r.w - 4, r.y + bandH + 2);
      }
    }

    const cx = r.x + r.w / 2;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (t.icon && !t.price) {
      g.font = `${Math.floor(r.w * 0.28)}px system-ui, sans-serif`;
      g.fillText(t.icon, cx, r.y + r.h * 0.34);
      g.fillStyle = '#f8fafc';
      g.font = `900 ${Math.max(7, Math.floor(r.w * 0.14))}px system-ui, sans-serif`;
      g.fillText(t.short, cx, r.y + r.h * 0.62, r.w - 6);
      if (t.sub && r.w >= 48) {
        g.fillStyle = '#fbbf24';
        g.font = `800 ${Math.max(6, Math.floor(r.w * 0.11))}px system-ui, sans-serif`;
        g.fillText(t.sub, cx, r.y + r.h * 0.82, r.w - 6);
      }
    } else {
      g.fillStyle = mort ? '#94a3b8' : '#f8fafc';
      g.font = `900 ${Math.max(7, Math.floor(r.w * 0.14))}px system-ui, sans-serif`;
      g.fillText(t.short, cx, r.y + r.h * 0.44, r.w - 6);
      const sub = mort ? 'MORTG' : (owner ? `$${this.calcRent(idx)}` : `$${t.price}`);
      g.fillStyle = mort ? '#f97316' : (owner ? om.color : '#fde047');
      g.font = `800 ${Math.max(7, Math.floor(r.w * 0.13))}px system-ui, sans-serif`;
      g.fillText(sub, cx, r.y + r.h * 0.66, r.w - 6);
    }
    g.restore();
  },

  drawCenterHUDOnly(g) {
    const cx = this.ix + this.iw / 2;
    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const roundNum = Math.min(this.maxRounds, Math.floor(this.turnsPlayed / this.playerCount) + 1);
    g.fillStyle = 'rgba(255,255,255,0.68)';
    g.font = `800 ${Math.max(8, Math.floor(this.iw * 0.032))}px system-ui, sans-serif`;
    g.fillText(`R${roundNum}/${this.maxRounds}  ·  POT $${this.pot}  ·  METRO PAY`, cx, this.iy + 16, this.iw - 14);
    g.restore();
  },

  // Stylized contactless debit card widget! (Aspect-aware: Bank banner / 2P / compact 4P)
  drawDebitCard(g, x, y, w, h, p, active, isMini = false) {
    g.save();
    const grad = g.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, p.cardA);
    grad.addColorStop(1, p.cardB);
    g.fillStyle = p.eliminated ? '#1e293b' : grad;
    g.strokeStyle = active ? '#fbbf24' : 'rgba(255,255,255,0.22)';
    g.lineWidth = active ? 2.4 : 1.2;
    if (active) { g.shadowColor = p.color; g.shadowBlur = 12; }
    g.beginPath(); g.roundRect(x, y, w, h, isMini ? 8 : 11); g.fill(); g.stroke();
    g.shadowBlur = 0;

    // Wide horizontal banner mode (e.g., Bank Modal header)
    if (!isMini && w / h >= 3.2) {
      const chipW = Math.min(26, Math.max(16, h * 0.44));
      const chipH = chipW * 0.72;
      g.fillStyle = p.eliminated ? '#475569' : '#facc15';
      g.beginPath(); g.roundRect(x + 12, y + (h - chipH) / 2, chipW, chipH, 3); g.fill();

      g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillStyle = '#ffffff';
      g.font = `900 ${Math.max(11, Math.floor(h * 0.28))}px system-ui, sans-serif`;
      g.fillText(`${p.name}${p.jail ? ' 🔒' : ''}`, x + 20 + chipW, y + h * 0.36, w * 0.45);
      g.font = `700 ${Math.max(9, Math.floor(h * 0.19))}px system-ui, sans-serif`;
      g.fillStyle = p.debt > 0 ? '#fdba74' : 'rgba(255,255,255,0.68)';
      g.fillText(p.debt > 0 ? `DEBT -$${p.debt} · •••• ${p.digits}` : `METRO PAY •••• ${p.digits}`, x + 20 + chipW, y + h * 0.68, w * 0.5);

      g.textAlign = 'right';
      g.fillStyle = p.eliminated ? '#94a3b8' : '#ffffff';
      g.font = `900 ${Math.max(15, Math.floor(h * 0.42))}px system-ui, sans-serif`;
      g.fillText(p.eliminated ? 'OUT' : `$${p.cash}`, x + w - 14, y + h / 2, w * 0.35);
      g.restore();
      return;
    }

    // Standard (2P) or Compact Mini (4P 2x2 grid) card
    const chipW = Math.min(isMini ? 14 : 22, Math.max(8, h * 0.24));
    const chipH = chipW * 0.72;
    const padX = isMini ? 6 : 8;
    const padY = isMini ? 5 : 7;
    g.fillStyle = p.eliminated ? '#475569' : '#facc15';
    g.beginPath(); g.roundRect(x + padX, y + padY, chipW, chipH, 2); g.fill();

    // Contactless wave arcs (top-right)
    const wx = x + w - 10, wy = y + padY + chipH * 0.5;
    g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.2;
    for (let k = 1; k <= 2; k++) {
      g.beginPath(); g.arc(wx, wy, k * (isMini ? 2.6 : 3.4), -0.65, 0.65); g.stroke();
    }

    // Top row: Player Name
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(255,255,255,0.92)';
    const nameFs = Math.max(6.5, Math.floor(h * (isMini ? 0.21 : 0.19)));
    g.font = `900 ${nameFs}px system-ui, sans-serif`;
    g.fillText(`${p.name}${p.jail ? ' 🔒' : ''}`, x + padX + chipW + 4, y + padY + chipH * 0.5, w - chipW - padX - 24);

    // Bottom section: tight safe vertical fit for mobile 4P cards
    if (isMini && h < 42) {
      g.fillStyle = p.eliminated ? '#94a3b8' : '#ffffff';
      g.font = `900 ${Math.max(9.5, Math.floor(h * 0.34))}px system-ui, sans-serif`;
      g.fillText(p.eliminated ? 'OUT' : `$${p.cash}`, x + padX, y + h - 8, w * 0.58);

      g.textAlign = 'right';
      g.font = `700 ${Math.max(6, Math.floor(h * 0.19))}px system-ui, sans-serif`;
      g.fillStyle = p.debt > 0 && !p.eliminated ? '#fdba74' : 'rgba(255,255,255,0.58)';
      g.fillText(p.debt > 0 && !p.eliminated ? `-$${p.debt}` : `••${p.digits.slice(-2)}`, x + w - padX, y + h - 7.5, w * 0.38);
    } else {
      g.fillStyle = p.eliminated ? '#94a3b8' : '#ffffff';
      g.font = `900 ${Math.max(10, Math.floor(h * (isMini ? 0.32 : 0.31)))}px system-ui, sans-serif`;
      g.fillText(p.eliminated ? 'BANKRUPT' : `$${p.cash}`, x + padX, y + h * 0.56, w - padX * 2);

      g.font = `700 ${Math.max(6.5, Math.floor(h * (isMini ? 0.18 : 0.16)))}px system-ui, sans-serif`;
      if (p.debt > 0 && !p.eliminated) {
        g.fillStyle = '#fdba74';
        g.fillText(`DEBT -$${p.debt}`, x + padX, y + h - 8, w - padX * 2);
      } else {
        g.fillStyle = 'rgba(255,255,255,0.68)';
        g.fillText(`•••• ${p.digits}`, x + padX, y + h - 8, w - padX * 2);
      }
    }
    g.restore();
  },

  drawCenterPanel(g) {
    const cx = this.ix + this.iw / 2;
    const cy = this.iy + this.ih / 2;

    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const roundNum = Math.min(this.maxRounds, Math.floor(this.turnsPlayed / this.playerCount) + 1);
    g.fillStyle = 'rgba(255,255,255,0.78)';
    g.font = `800 ${Math.max(8, Math.floor(this.iw * 0.028))}px system-ui, sans-serif`;
    g.fillText(`ROUND ${roundNum}/${this.maxRounds}  ·  POT $${this.pot}  ·  💳 METRO PAY`, cx, this.iy + this.ih * 0.065, this.iw - 14);

    // Player Debit Cards (2P side-by-side, 3-4P compact 2x2 grid)
    if (this.playerCount === 2) {
      const cw = this.iw * 0.44;
      const ch = Math.max(48, this.ih * 0.18);
      const y0 = this.iy + this.ih * 0.11;
      this.drawDebitCard(g, this.ix + this.iw * 0.04, y0, cw, ch, this.players.red, this.turn === 'red', false);
      this.drawDebitCard(g, this.ix + this.iw * 0.52, y0, cw, ch, this.players.blue, this.turn === 'blue', false);
      // Tapping active card opens Bank & Debt
      const ax = this.turn === 'red' ? this.ix + this.iw * 0.04 : this.ix + this.iw * 0.52;
      if (this.isMyTurnLocal()) this.buttons.push({ id: 'open_bank', x: ax, y: y0, w: cw, h: ch, disabled: false });
    } else {
      const gap = 5;
      const cw = (this.iw * 0.92 - gap) / 2;
      const ch = Math.max(40, this.ih * 0.135);
      const startX = this.ix + this.iw * 0.04;
      const startY = this.iy + this.ih * 0.105;
      this.order.forEach((id, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const cx0 = startX + col * (cw + gap);
        const cy0 = startY + row * (ch + gap);
        const isTurn = this.turn === id;
        this.drawDebitCard(g, cx0, cy0, cw, ch, this.players[id], isTurn, true);
        if (isTurn && this.isMyTurnLocal()) this.buttons.push({ id: 'open_bank', x: cx0, y: cy0, w: cw, h: ch, disabled: false });
      });
    }

    // 3D Die
    const dieSize = Math.max(34, Math.min(68, this.iw * (this.playerCount > 2 ? 0.145 : 0.18)));
    const dieY = this.playerCount > 2
      ? (this.portrait ? cy + this.ih * 0.15 : cy + this.ih * 0.05)
      : (this.portrait ? cy + this.ih * 0.06 : cy + this.ih * 0.01);
    this.drawDie(g, cx, dieY, dieSize, this.diceDisplay, this.phase === 'rolling');

    // Status message
    g.fillStyle = '#e2e8f0';
    g.font = `700 ${Math.max(8, Math.floor(this.iw * 0.028))}px system-ui, sans-serif`;
    g.fillText(this.logMsg, cx, dieY + dieSize * 0.72, this.iw - 16);

    // Desktop action + Bank/Trade buttons inside courtyard
    if (!this.portrait) {
      const bx = this.ix + this.iw * 0.06;
      const bw = this.iw * 0.88;
      this.placeActionButtons(g, bx, this.iy + this.ih * 0.72, bw, Math.min(44, this.ih * 0.12));
      this.placeUtilityButtons(g, bx, this.iy + this.ih * 0.86, bw, Math.min(34, this.ih * 0.095));
    }
    g.restore();
  },

  drawCardPaymentOverlay(g) {
    const ca = this.cardAnim;
    const u = ca.t / ca.dur;
    const slide = u < 0.18 ? (u / 0.18) : (u > 0.82 ? (1 - u) / 0.18 : 1);
    const ease = 1 - Math.pow(1 - Math.max(0, Math.min(1, slide)), 3);

    const fromMeta = PLAYER_META[ca.from] || PLAYER_META.bank;
    const toMeta = PLAYER_META[ca.to] || PLAYER_META.bank;
    const cw = Math.min(this.portrait ? this.w - 30 : this.iw * 0.94, 300);
    const ch = 122;
    const x = (this.portrait ? this.w / 2 : this.ix + this.iw / 2) - cw / 2;
    const baseY = (this.portrait ? this.h / 2 : this.iy + this.ih / 2) - ch / 2;
    const y = baseY + (1 - ease) * 28;

    const accent = ca.kind === 'gain' ? '#22c55e' : (ca.kind === 'loan' ? '#fbbf24' : (ca.kind === 'trade' ? '#38bdf8' : '#ff4d6d'));

    g.save();
    g.globalAlpha = Math.max(0, Math.min(1, ease));
    g.fillStyle = 'rgba(10, 18, 34, 0.95)';
    g.strokeStyle = accent;
    g.lineWidth = 3;
    g.shadowColor = accent;
    g.shadowBlur = 22;
    g.beginPath(); g.roundRect(x, y, cw, ch, 18); g.fill(); g.stroke();
    g.shadowBlur = 0;

    // Header
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#94a3b8';
    g.font = '900 10px system-ui, sans-serif';
    g.fillText(`METRO PAY  ·  ${ca.label}`, x + cw / 2, y + 18, cw - 20);

    // Animated mini debit card tapping terminal
    const cardW = 72, cardH = 44;
    const tapShift = Math.sin(Math.min(1, u * 1.6) * Math.PI) * 14;
    const cxL = x + 16 + tapShift;
    const cyM = y + 36;
    const grad = g.createLinearGradient(cxL, cyM, cxL + cardW, cyM + cardH);
    grad.addColorStop(0, fromMeta.cardA); grad.addColorStop(1, fromMeta.cardB);
    g.fillStyle = grad; g.strokeStyle = '#ffffff'; g.lineWidth = 1.5;
    g.beginPath(); g.roundRect(cxL, cyM, cardW, cardH, 7); g.fill(); g.stroke();
    g.fillStyle = '#facc15';
    g.beginPath(); g.roundRect(cxL + 7, cyM + 9, 13, 9, 2); g.fill();
    g.fillStyle = '#ffffff';
    g.font = '900 9px system-ui, sans-serif';
    g.textAlign = 'left';
    g.fillText(fromMeta.label, cxL + 7, cyM + 32, cardW - 12);

    // Pulsing contactless wave rings in center
    const waveX = x + cw / 2 - 4, waveY = cyM + cardH / 2;
    for (let k = 0; k < 3; k++) {
      const rp = ((u * 2.4 + k * 0.33) % 1);
      g.strokeStyle = accent;
      g.globalAlpha = ease * (1 - rp) * 0.85;
      g.lineWidth = 2;
      g.beginPath(); g.arc(waveX, waveY, 8 + rp * 20, -0.75, 0.75); g.stroke();
    }
    g.globalAlpha = Math.max(0, Math.min(1, ease));

    // Receiver pill on right
    const rx = x + cw - 88;
    g.fillStyle = toMeta.cardA; g.strokeStyle = toMeta.color; g.lineWidth = 1.6;
    g.beginPath(); g.roundRect(rx, cyM + 6, 72, 32, 8); g.fill(); g.stroke();
    g.fillStyle = '#ffffff'; g.textAlign = 'center';
    g.font = '900 10px system-ui, sans-serif';
    g.fillText(toMeta.label, rx + 36, cyM + 22, 62);

    // Amount + Approved stamp
    g.fillStyle = accent;
    g.font = '900 22px system-ui, sans-serif';
    g.textAlign = 'center';
    const prefix = ca.kind === 'gain' || ca.kind === 'loan' ? '+' : '';
    g.fillText(`${prefix}$${ca.amount}`, x + cw / 2, y + 99);

    if (u > 0.28) {
      g.fillStyle = '#4ade80';
      g.font = '900 10px system-ui, sans-serif';
      g.textAlign = 'right';
      g.fillText('APPROVED ✓', x + cw - 14, y + 100);
    }
    g.restore();
  },

  drawPortraitActionDock(g, w) {
    const dockW = Math.min(w - 20, 390);
    const dockX = (w - dockW) / 2;
    const dockY = this.by + this.boardSize + 14;
    this.placeActionButtons(g, dockX, dockY, dockW, 48);
    this.placeUtilityButtons(g, dockX, dockY + 56, dockW, 38);
  },

  placeActionButtons(g, x, y, totalW, bh) {
    const p = this.players[this.turn];
    const t = TILES[p.pos];
    const canAct = this.isMyTurnLocal();
    let specs = [];
    if (this.phase === 'roll') {
      specs = [{ id: 'roll', label: canAct ? '🎲 ROLL DICE' : `${p.name} ROLLING...`, bg: canAct ? '#fbbf24' : '#334155', fg: canAct ? '#111827' : '#cbd5e1', disabled: !canAct }];
    } else if (this.phase === 'decide') {
      if (!this.owners[p.pos]) {
        const afford = p.cash >= t.price;
        specs = [
          { id: 'buy', label: `💳 PAY $${t.price}`, bg: afford ? '#22c55e' : '#334155', fg: afford ? '#052e16' : '#94a3b8', disabled: !canAct || !afford },
          { id: 'skip', label: 'SKIP', bg: '#334155', fg: '#f8fafc', disabled: !canAct },
        ];
      } else {
        const afford = p.cash >= t.build;
        specs = [
          { id: 'upgrade', label: `💳 BUILD $${t.build}`, bg: afford ? '#fbbf24' : '#334155', fg: afford ? '#111827' : '#94a3b8', disabled: !canAct || !afford },
          { id: 'skip', label: 'SKIP', bg: '#334155', fg: '#f8fafc', disabled: !canAct },
        ];
      }
    } else if (this.phase === 'jail') {
      const afford = p.cash >= BAIL_COST;
      specs = [
        { id: 'bail', label: `💳 BAIL $${BAIL_COST}`, bg: afford ? '#fbbf24' : '#334155', fg: afford ? '#111827' : '#94a3b8', disabled: !canAct || !afford },
        { id: 'wait_jail', label: 'SKIP TURN', bg: '#475569', fg: '#f8fafc', disabled: !canAct },
      ];
    }
    this.drawButtonRow(g, specs, x, y, totalW, bh, 10, 14);
  },

  placeUtilityButtons(g, x, y, totalW, bh) {
    const canAct = this.isMyTurnLocal() && ['roll', 'decide', 'jail'].includes(this.phase);
    const hasRival = this.rivalsOf(this.turn).length > 0;
    const specs = [
      { id: 'open_bank',  label: '💳 BANK & DEBT', bg: '#1e293b', fg: '#fde047', stroke: 'rgba(251,191,36,0.45)', disabled: !canAct },
      { id: 'open_trade', label: '🤝 TRADE',       bg: '#1e293b', fg: '#7dd3fc', stroke: 'rgba(56,189,248,0.45)', disabled: !canAct || !hasRival },
    ];
    this.drawButtonRow(g, specs, x, y, totalW, bh, 8, 11);
  },

  drawButtonRow(g, specs, x, y, totalW, bh, gap = 8, radius = 12) {
    if (!specs.length) return;
    const bw = (totalW - gap * (specs.length - 1)) / specs.length;
    specs.forEach((sp, i) => {
      const bx = x + i * (bw + gap);
      this.buttons.push({ id: sp.id, data: sp.data, x: bx, y, w: bw, h: bh, disabled: sp.disabled });
      const hov = this.hoverBtn === sp.id;
      g.save();
      g.fillStyle = sp.bg;
      g.globalAlpha = sp.disabled ? 0.52 : 1;
      g.beginPath(); g.roundRect(bx, y - (hov ? 1.5 : 0), bw, bh, radius); g.fill();
      g.lineWidth = hov ? 2.5 : 1.8;
      g.strokeStyle = hov ? '#ffffff' : (sp.stroke || 'rgba(255,255,255,0.2)');
      g.stroke();
      g.fillStyle = sp.fg;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `900 ${Math.max(10, Math.floor(bh * 0.34))}px system-ui, sans-serif`;
      g.fillText(sp.label, bx + bw / 2, y + bh / 2 - (hov ? 1.5 : 0), bw - 10);
      g.restore();
    });
  },

  drawBankModal(g) {
    const p = this.players[this.turn];
    const cw = this.portrait ? Math.min(this.w - 24, 360) : Math.min(this.iw * 0.96, 360);
    const ch = this.portrait ? Math.min(this.h - 140, 380) : Math.min(this.ih * 0.95, 360);
    const x = (this.portrait ? 0 : this.ix) + ((this.portrait ? this.w : this.iw) - cw) / 2;
    const y = (this.portrait ? 0 : this.iy) + ((this.portrait ? this.h : this.ih) - ch) / 2;

    g.save();
    g.fillStyle = '#0f172a';
    g.strokeStyle = '#fbbf24';
    g.lineWidth = 3;
    g.beginPath(); g.roundRect(x, y, cw, ch, 18); g.fill(); g.stroke();

    // Mini Metro Pay debit card header inside Bank
    this.drawDebitCard(g, x + 12, y + 12, cw - 24, 54, p, true, false);

    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#94a3b8';
    g.font = '800 10px system-ui, sans-serif';
    g.fillText(`CREDIT LIMIT $${p.debt}/$${MAX_DEBT} (10% INTEREST ON START)`, x + cw / 2, y + 78, cw - 18);

    const canBorrow100 = p.debt + 100 <= MAX_DEBT;
    const canBorrow200 = p.debt + 200 <= MAX_DEBT;
    this.drawButtonRow(g, [
      { id: 'borrow', data: 100, label: '+$100 LOAN', bg: canBorrow100 ? '#ca8a04' : '#334155', fg: '#fff', disabled: !canBorrow100 },
      { id: 'borrow', data: 200, label: '+$200 LOAN', bg: canBorrow200 ? '#b45309' : '#334155', fg: '#fff', disabled: !canBorrow200 },
    ], x + 12, y + 90, cw - 24, 34, 8, 10);

    const canRepay = p.debt > 0 && p.cash > 0;
    this.drawButtonRow(g, [
      { id: 'repay', data: 100, label: 'REPAY $100', bg: canRepay ? '#15803d' : '#334155', fg: '#fff', disabled: !canRepay },
      { id: 'repay_all', label: 'REPAY ALL', bg: canRepay ? '#166534' : '#334155', fg: '#fff', disabled: !canRepay },
    ], x + 12, y + 130, cw - 24, 34, 8, 10);

    g.fillStyle = '#94a3b8';
    g.font = '800 10px system-ui, sans-serif';
    g.fillText('MORTGAGE / REDEEM (60% CASH / 65% UNLOCK)', x + cw / 2, y + 178, cw - 14);

    const owned = this.ownedBy(this.turn).filter((i) => this.levels[i] === 0);
    const perPage = Math.max(2, Math.floor((ch - 240) / 36));
    const maxPage = Math.max(0, Math.ceil(owned.length / perPage) - 1);
    this.bankPage = Math.min(this.bankPage, maxPage);
    const slice = owned.slice(this.bankPage * perPage, (this.bankPage + 1) * perPage);

    if (!owned.length) {
      g.fillStyle = '#64748b';
      g.font = '700 12px system-ui, sans-serif';
      g.fillText('No un-upgraded properties', x + cw / 2, y + 216);
    } else {
      slice.forEach((ti, k) => {
        const t = TILES[ti];
        const m = this.mortgaged[ti];
        const amt = m ? Math.round(t.price * 0.65) : Math.round(t.price * 0.6);
        const canDo = !m || p.cash >= amt;
        this.drawButtonRow(g, [{
          id: 'toggle_mortgage', data: ti,
          label: `${t.short} · ${m ? `REDEEM -$${amt}` : `MORTGAGE +$${amt}`}`,
          bg: m ? '#334155' : '#1e293b',
          fg: m ? '#fbbf24' : '#cbd5e1',
          stroke: m ? '#f97316' : 'rgba(255,255,255,0.2)',
          disabled: !canDo,
        }], x + 12, y + 192 + k * 36, cw - 24, 30, 6, 8);
      });
    }

    const botSpecs = [];
    if (maxPage > 0) {
      botSpecs.push({ id: 'bank_prev', label: '◀', bg: '#1e293b', fg: '#fff', disabled: this.bankPage === 0 });
      botSpecs.push({ id: 'close_modal', label: 'CLOSE', bg: '#334155', fg: '#fff', disabled: false });
      botSpecs.push({ id: 'bank_next', label: '▶', bg: '#1e293b', fg: '#fff', disabled: this.bankPage >= maxPage });
    } else {
      botSpecs.push({ id: 'close_modal', label: 'CLOSE BANK', bg: '#334155', fg: '#fff', disabled: false });
    }
    this.drawButtonRow(g, botSpecs, x + 12, y + ch - 42, cw - 24, 32, 8, 10);
    g.restore();
  },

  drawTradeModal(g) {
    const p = this.players[this.turn];
    const rivals = this.rivalsOf(this.turn);
    if (!this.tradeDraft.target || !rivals.includes(this.tradeDraft.target)) {
      this.tradeDraft.target = rivals[0];
    }
    const opp = this.players[this.tradeDraft.target];
    const multiRivals = rivals.length > 1;
    const cw = this.portrait ? Math.min(this.w - 24, 360) : Math.min(this.iw * 0.96, 360);
    const ch = multiRivals ? 320 : 288;
    const x = (this.portrait ? 0 : this.ix) + ((this.portrait ? this.w : this.iw) - cw) / 2;
    const y = (this.portrait ? 0 : this.iy) + ((this.portrait ? this.h : this.ih) - ch) / 2;

    g.save();
    g.fillStyle = '#0f172a';
    g.strokeStyle = '#38bdf8';
    g.lineWidth = 3;
    g.beginPath(); g.roundRect(x, y, cw, ch, 18); g.fill(); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#7dd3fc';
    g.font = '900 15px system-ui, sans-serif';
    g.fillText(`🤝 TRADE WITH ${opp.name}`, x + cw / 2, y + 22);

    let yOff = y + 48;
    if (multiRivals) {
      this.drawButtonRow(g, [{
        id: 'tr_cycle_target',
        label: `RIVAL: ${opp.name} ⇄`,
        bg: '#1e293b',
        fg: opp.color,
        stroke: opp.color,
        disabled: false,
      }], x + 14, y + 40, cw - 28, 30, 8, 9);
      yOff = y + 84;
    }

    const gProp = this.tradeDraft.giveProp;
    const wProp = this.tradeDraft.wantProp;
    const gCash = CASH_STEPS[this.tradeDraft.giveCashIdx];
    const wCash = CASH_STEPS[this.tradeDraft.wantCashIdx];

    g.fillStyle = p.color; g.font = '800 11px system-ui, sans-serif';
    g.fillText('YOU OFFER (TAP TO CYCLE)', x + cw / 2, yOff);
    this.drawButtonRow(g, [
      { id: 'tr_cycle_give_p', label: gProp !== null ? TILES[gProp].short : 'NO CITY', bg: '#1e293b', fg: '#f8fafc', stroke: p.color, disabled: false },
      { id: 'tr_cycle_give_c', label: `+$${gCash}`, bg: '#1e293b', fg: '#4ade80', stroke: p.color, disabled: false },
    ], x + 14, yOff + 14, cw - 28, 38, 8, 10);

    g.fillStyle = opp.color; g.font = '800 11px system-ui, sans-serif';
    g.fillText(`YOU WANT FROM ${opp.name}`, x + cw / 2, yOff + 72);
    this.drawButtonRow(g, [
      { id: 'tr_cycle_want_p', label: wProp !== null ? TILES[wProp].short : 'NO CITY', bg: '#1e293b', fg: '#f8fafc', stroke: opp.color, disabled: false },
      { id: 'tr_cycle_want_c', label: `+$${wCash}`, bg: '#1e293b', fg: '#fbbf24', stroke: opp.color, disabled: false },
    ], x + 14, yOff + 86, cw - 28, 38, 8, 10);

    const valid = (gProp !== null || wProp !== null || gCash > 0 || wCash > 0) && p.cash >= gCash;
    this.drawButtonRow(g, [
      { id: 'tr_send', label: 'SEND OFFER', bg: valid ? '#22c55e' : '#334155', fg: valid ? '#052e16' : '#94a3b8', disabled: !valid },
      { id: 'close_modal', label: 'CANCEL', bg: '#334155', fg: '#f8fafc', disabled: false },
    ], x + 14, y + ch - 48, cw - 28, 36, 8, 10);
    g.restore();
  },

  drawTradeOfferModal(g) {
    const o = this.activeOffer;
    const cw = this.portrait ? Math.min(this.w - 24, 340) : Math.min(this.iw * 0.96, 340);
    const ch = 178;
    const x = (this.portrait ? 0 : this.ix) + ((this.portrait ? this.w : this.iw) - cw) / 2;
    const y = (this.portrait ? 0 : this.iy) + ((this.portrait ? this.h : this.ih) - ch) / 2;
    const canReply = this.canRespondToOffer();

    g.save();
    g.fillStyle = '#0f172a';
    g.strokeStyle = '#38bdf8';
    g.lineWidth = 3;
    g.beginPath(); g.roundRect(x, y, cw, ch, 18); g.fill(); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#7dd3fc'; g.font = '900 15px system-ui, sans-serif';
    g.fillText(`${o.from.toUpperCase()} → ${o.to.toUpperCase()} OFFER`, x + cw / 2, y + 26);

    const gives = [o.giveProp !== null ? TILES[o.giveProp].name : null, o.giveCash > 0 ? `$${o.giveCash}` : null].filter(Boolean).join(' + ') || 'Nothing';
    const wants = [o.wantProp !== null ? TILES[o.wantProp].name : null, o.wantCash > 0 ? `$${o.wantCash}` : null].filter(Boolean).join(' + ') || 'Nothing';
    g.fillStyle = '#4ade80'; g.font = '800 12px system-ui, sans-serif';
    g.fillText(`Gives: ${gives}`, x + cw / 2, y + 66, cw - 20);
    g.fillStyle = '#fbbf24'; g.font = '800 12px system-ui, sans-serif';
    g.fillText(`For: ${wants}`, x + cw / 2, y + 92, cw - 20);

    if (canReply) {
      this.drawButtonRow(g, [
        { id: 'tr_accept', label: 'ACCEPT', bg: '#22c55e', fg: '#052e16', disabled: false },
        { id: 'tr_decline', label: 'DECLINE', bg: '#ef4444', fg: '#ffffff', disabled: false },
      ], x + 14, y + ch - 48, cw - 28, 36, 8, 10);
    } else {
      g.fillStyle = '#94a3b8'; g.font = '700 12px system-ui, sans-serif';
      g.fillText('Waiting for opponent...', x + cw / 2, y + ch - 28);
    }
    g.restore();
  },

  drawDie(g, cx, cy, sz, val, spinning) {
    g.save();
    g.translate(cx, cy);
    if (spinning) g.rotate(Math.sin(this.diceSpin) * 0.35);
    const hs = sz / 2;
    g.fillStyle = '#cbd5e1';
    g.beginPath(); g.roundRect(-hs, -hs + 5, sz, sz, sz * 0.22); g.fill();
    g.fillStyle = '#f8fafc'; g.strokeStyle = val === 6 ? '#f59e0b' : '#94a3b8'; g.lineWidth = val === 6 ? 2.5 : 2;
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

  drawToken(g, p, slotIdx) {
    let tx, ty, lift = 0, rad;
    const isHopping = this.phase === 'moving' && this.turn === p.id;
    if (isHopping) {
      const a = this.tileCenter(this.hopStart);
      const b = this.tileCenter(this.hopEnd);
      tx = a.x + (b.x - a.x) * this.hopProgress;
      ty = a.y + (b.y - a.y) * this.hopProgress;
      lift = Math.sin(this.hopProgress * Math.PI) * 18;
      rad = Math.max(9, this.tileSize * 0.17);
    } else {
      const r = this.tileRect(p.pos);
      if (this.playerCount <= 2) {
        rad = Math.max(7.5, this.tileSize * 0.13);
        tx = slotIdx === 0 ? r.x + rad + 4 : r.x + r.w - rad - 4;
        ty = r.y + r.h - rad - 3;
      } else {
        // 4 clean corner dots (TL under band, TR under band, BL, BR)
        rad = Math.max(6, this.tileSize * 0.11);
        const topOff = Math.max(12, r.h * 0.25) + rad * 0.5;
        const corners = [
          [r.x + rad + 3, r.y + r.h - rad - 3],
          [r.x + r.w - rad - 3, r.y + r.h - rad - 3],
          [r.x + rad + 3, r.y + topOff],
          [r.x + r.w - rad - 3, r.y + topOff],
        ];
        [tx, ty] = corners[slotIdx % 4];
      }
    }
    g.save();
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.beginPath(); g.ellipse(tx, ty + rad * 0.55, rad * 0.82, rad * 0.3, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = p.dark;
    g.beginPath(); g.arc(tx, ty - lift + 2, rad, 0, Math.PI * 2); g.fill();
    g.fillStyle = p.color; g.strokeStyle = '#ffffff'; g.lineWidth = 1.6;
    g.beginPath(); g.arc(tx, ty - lift, rad, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = p.id === 'yellow' ? '#111827' : '#ffffff';
    g.font = `900 ${Math.max(6.5, Math.floor(rad * 1.15))}px system-ui, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(p.short, tx, ty - lift + 0.5);
    g.restore();
  },

  drawEventCard(g) {
    const c = this.eventCard;
    const cw = Math.min(this.iw * 0.9, 250);
    const ch = 104;
    const x = this.ix + (this.iw - cw) / 2;
    const y = this.iy + (this.ih - ch) / 2;
    const col = c.kind === 'gain' ? '#22c55e' : (c.kind === 'tax' ? '#ef4444' : '#fbbf24');
    g.save();
    g.fillStyle = '#0f172a'; g.strokeStyle = col; g.lineWidth = 3.5;
    g.shadowColor = col; g.shadowBlur = 20;
    g.beginPath(); g.roundRect(x, y, cw, ch, 18); g.fill(); g.stroke();
    g.shadowBlur = 0;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = col; g.font = '900 18px system-ui, sans-serif';
    g.fillText(c.title, x + cw / 2, y + 36, cw - 20);
    g.fillStyle = '#e2e8f0'; g.font = '700 14px system-ui, sans-serif';
    g.fillText(c.desc, x + cw / 2, y + 70, cw - 20);
    g.restore();
  },

  drawInspector(g, idx) {
    const t = TILES[idx];
    const cw = Math.min(this.iw * 0.9, 240);
    const ch = t.type === 'prop' ? 136 : 96;
    const x = this.ix + (this.iw - cw) / 2;
    const y = this.iy + (this.ih - ch) / 2;
    const col = t.group ? GROUP_COLORS[t.group].main : '#fbbf24';
    g.save();
    g.fillStyle = '#0f172a'; g.strokeStyle = col; g.lineWidth = 3;
    g.beginPath(); g.roundRect(x, y, cw, ch, 16); g.fill(); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = col; g.font = '900 16px system-ui, sans-serif';
    g.fillText(t.name.toUpperCase(), x + cw / 2, y + 26, cw - 16);
    g.fillStyle = '#e2e8f0'; g.font = '700 12px system-ui, sans-serif';
    if (t.type === 'prop') {
      g.fillText(`Price $${t.price} · Build $${t.build}`, x + cw / 2, y + 54);
      g.fillText(`Rent $${t.rent} · Set ×2: $${t.rent * 2}`, x + cw / 2, y + 76);
      g.fillStyle = '#fbbf24';
      const st = this.mortgaged[idx] ? 'MORTGAGED' : `Lv.${this.levels[idx]}`;
      g.fillText(`Owner: ${this.owners[idx] ? this.owners[idx].toUpperCase() : 'BANK'} · ${st}`, x + cw / 2, y + 98, cw - 16);
    } else if (t.type === 'hub') {
      g.fillText(`Price $${t.price} · Rent $${t.rent} (×2 set)`, x + cw / 2, y + 54, cw - 16);
    } else {
      g.fillText(t.sub || 'Special Board Space', x + cw / 2, y + 54);
    }
    g.fillStyle = 'rgba(148,163,184,0.75)'; g.font = '700 10px system-ui, sans-serif';
    g.fillText('TAP TO CLOSE', x + cw / 2, y + ch - 13);
    this.buttons.push({ id: 'close_inspect', x, y, w: cw, h: ch, disabled: false });
    g.restore();
  },

  destroy() {},
};
