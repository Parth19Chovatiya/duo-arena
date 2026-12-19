// Real-time Room-Code Multiplayer Client (Cloudflare Durable Objects / Dev WebSocket Relay)

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // avoids ambiguous O/0/I/1

export function generateRoomCode() {
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export function getDefaultRelayUrl() {
  if (window.DUO_ARENA_RELAY_URL) return window.DUO_ARENA_RELAY_URL;
  try {
    const saved = localStorage.getItem('duo_arena_relay_url');
    if (saved) return saved;
  } catch {}
  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1') {
    return 'ws://localhost:8787';
  }
  // In production, replace with your deployed Cloudflare Worker URL:
  // e.g. wss://duo-arena-relay.<your-subdomain>.workers.dev
  return 'wss://duo-arena-relay.workers.dev';
}

export class OnlineClient {
  constructor() {
    this.ws = null;
    this.room = null;
    this.role = null;        // 'red' (host) | 'blue' | 'green' | 'yellow'
    this.players = 0;
    this.playerRoles = [];
    this.maxPlayers = 2;
    this.pingMs = null;
    this.connected = false;
    this.listeners = new Map();
    this.pingTimer = null;
  }

  on(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(fn);
    return () => this.listeners.get(type)?.delete(fn);
  }

  off(type, fn) {
    this.listeners.get(type)?.delete(fn);
  }

  clearGameListeners() {
    for (const type of ['move', 'sync', 'state']) {
      this.listeners.delete(type);
    }
  }

  emit(type, payload) {
    const set = this.listeners.get(type);
    if (!set) return;
    for (const fn of set) fn(payload);
  }

  connect(roomCode, relayBase = getDefaultRelayUrl(), maxPlayers = 2) {
    this.disconnect(true);
    const code = roomCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    if (code.length < 4) {
      this.emit('error', { message: 'Room code must be 4 characters.' });
      return Promise.reject(new Error('Invalid room code'));
    }

    const base = relayBase.replace(/\/+$/, '');
    const wsUrl = `${base}/ws?room=${encodeURIComponent(code)}&max=${encodeURIComponent(maxPlayers)}`;
    this.room = code;
    this.maxPlayers = maxPlayers;

    return new Promise((resolve, reject) => {
      let settled = false;
      let ws;
      try {
        ws = new WebSocket(wsUrl);
      } catch (err) {
        this.emit('error', { message: 'Invalid relay server URL.' });
        return reject(err);
      }
      this.ws = ws;

      const failOnce = (msg) => {
        if (!settled) {
          settled = true;
          this.emit('error', { message: msg });
          reject(new Error(msg));
        }
      };

      ws.addEventListener('open', () => {
        this.connected = true;
        this.startPing();
      });

      ws.addEventListener('message', (ev) => {
        let msg;
        try { msg = JSON.parse(ev.data); } catch { return; }
        if (!msg || !msg.type) return;

        if (msg.type === 'pong') {
          this.pingMs = Math.max(1, Math.round(performance.now() - msg.t));
          this.emit('ping', { ms: this.pingMs });
          return;
        }
        if (msg.type === 'welcome') {
          this.role = msg.role;
          this.players = msg.players;
          this.playerRoles = msg.playerRoles || [msg.role];
          this.maxPlayers = msg.maxPlayers || this.maxPlayers;
          this.room = msg.room || code;
          if (!settled) { settled = true; resolve(msg); }
          this.emit('welcome', msg);
          return;
        }
        if (msg.type === 'peer_joined') {
          this.players = msg.players || 2;
          if (msg.playerRoles) this.playerRoles = msg.playerRoles;
          if (msg.maxPlayers) this.maxPlayers = msg.maxPlayers;
          this.emit('peer_joined', msg);
          return;
        }
        if (msg.type === 'peer_left') {
          this.players = msg.players || 1;
          if (msg.playerRoles) this.playerRoles = msg.playerRoles;
          this.emit('peer_left', msg);
          return;
        }
        this.emit(msg.type, msg);
      });

      ws.addEventListener('error', () => {
        failOnce('Could not connect to relay server. Check that it is running.');
      });

      ws.addEventListener('close', (ev) => {
        this.connected = false;
        this.stopPing();
        if (!settled) {
          const reason = ev.code === 1006 ? 'Server unreachable or room full.' : 'Connection closed.';
          failOnce(reason);
        }
        this.emit('close', { code: ev.code });
      });
    });
  }

  send(type, payload = {}) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    try {
      this.ws.send(JSON.stringify({ type, ...payload }));
      return true;
    } catch {
      return false;
    }
  }

  startPing() {
    this.stopPing();
    const doPing = () => this.send('ping', { t: performance.now() });
    doPing();
    this.pingTimer = setInterval(doPing, 3500);
  }

  stopPing() {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  disconnect(silent = false) {
    this.stopPing();
    if (this.ws) {
      const w = this.ws;
      this.ws = null;
      try { w.close(); } catch {}
    }
    this.connected = false;
    this.players = 0;
    this.pingMs = null;
    if (!silent) {
      this.room = null;
      this.role = null;
    }
  }
}

export const online = new OnlineClient();
