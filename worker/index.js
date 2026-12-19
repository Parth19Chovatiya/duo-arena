// Cloudflare Worker + Durable Object WebSocket Relay for DUO ARENA
// Supports 2-player rooms AND 3-4 player party rooms (Metro Tycoon, Ludo, etc.)
// Deploy with: cd worker && npx wrangler deploy

const ROLES = ['red', 'blue', 'green', 'yellow'];

export class GameRoom {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.sessions = new Map(); // ws -> { role, joinedAt }
    this.roomMeta = { gameId: 'tictactoe', maxPlayers: 2 };
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response(
        JSON.stringify({ ok: true, players: this.sessions.size, maxPlayers: this.roomMeta.maxPlayers }),
        { headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' } }
      );
    }

    const reqMax = Number(url.searchParams.get('max') || 0);
    if (this.sessions.size === 0 && (reqMax === 2 || reqMax === 3 || reqMax === 4)) {
      this.roomMeta.maxPlayers = reqMax;
    }

    const active = this.state.getWebSockets();
    if (active.length >= this.roomMeta.maxPlayers) {
      return new Response('Room is full', { status: 409 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    const taken = new Set();
    for (const ws of active) {
      const m = this.sessions.get(ws) || this.recoverSession(ws);
      taken.add(m.role);
    }
    const role = ROLES.find((r) => !taken.has(r)) || ROLES[active.length % 4];

    this.state.acceptWebSocket(server, [role]);
    this.sessions.set(server, { role, joinedAt: Date.now() });

    const playersList = this.getActiveRoles();
    const roomCode = (url.searchParams.get('room') || '').toUpperCase();
    server.send(JSON.stringify({
      type: 'welcome',
      role,
      room: roomCode,
      players: playersList.length,
      playerRoles: playersList,
      maxPlayers: this.roomMeta.maxPlayers,
      gameId: this.roomMeta.gameId,
    }));

    if (playersList.length >= 2) {
      this.broadcast({
        type: 'peer_joined',
        role,
        players: playersList.length,
        playerRoles: playersList,
        maxPlayers: this.roomMeta.maxPlayers,
      }, null);
    }

    return new Response(null, { status: 101, webSocket: client });
  }

  getActiveRoles() {
    const out = [];
    for (const ws of this.state.getWebSockets()) {
      const m = this.sessions.get(ws) || this.recoverSession(ws);
      if (!out.includes(m.role)) out.push(m.role);
    }
    return ROLES.filter((r) => out.includes(r));
  }

  webSocketMessage(ws, raw) {
    let msg;
    try { msg = typeof raw === 'string' ? JSON.parse(raw) : null; } catch { return; }
    if (!msg || typeof msg.type !== 'string') return;

    if (msg.type === 'ping') {
      try { ws.send(JSON.stringify({ type: 'pong', t: msg.t })); } catch {}
      return;
    }

    const meta = this.sessions.get(ws) || this.recoverSession(ws);
    if (msg.type === 'select_game' && typeof msg.gameId === 'string') {
      this.roomMeta.gameId = msg.gameId;
      if (msg.maxPlayers === 2 || msg.maxPlayers === 3 || msg.maxPlayers === 4) {
        this.roomMeta.maxPlayers = msg.maxPlayers;
      }
    }

    const outbound = JSON.stringify({ ...msg, from: meta.role });
    this.broadcast(outbound, ws, true);
  }

  webSocketClose(ws) {
    const meta = this.sessions.get(ws) || this.recoverSession(ws);
    this.sessions.delete(ws);
    const list = this.getActiveRoles();
    this.broadcast({ type: 'peer_left', role: meta.role, players: list.length, playerRoles: list }, ws);
  }

  webSocketError(ws) {
    this.webSocketClose(ws);
  }

  recoverSession(ws) {
    const tags = this.state.getTags?.(ws) || [];
    const role = ROLES.find((r) => tags.includes(r)) || 'blue';
    const meta = { role, joinedAt: Date.now() };
    this.sessions.set(ws, meta);
    return meta;
  }

  broadcast(payload, excludeWs = null, alreadyString = false) {
    const text = alreadyString ? payload : JSON.stringify(payload);
    for (const ws of this.state.getWebSockets()) {
      if (ws === excludeWs) continue;
      try { ws.send(text); } catch { this.sessions.delete(ws); }
    }
  }
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, OPTIONS',
  'access-control-allow-headers': '*',
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (url.pathname === '/health') {
      return new Response(JSON.stringify({ ok: true, service: 'duo-arena-relay', maxRoomPlayers: 4 }), {
        headers: { 'content-type': 'application/json', ...CORS },
      });
    }
    if (url.pathname === '/ws') {
      const room = (url.searchParams.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      if (room.length < 4) return new Response('Invalid room code', { status: 400, headers: CORS });
      const id = env.GAME_ROOM.idFromName(room);
      return env.GAME_ROOM.get(id).fetch(request);
    }
    return new Response('DUO ARENA Relay — connect via /ws?room=ABCD&max=4', { headers: CORS });
  },
};
