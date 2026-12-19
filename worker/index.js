// Cloudflare Worker + Durable Object WebSocket Relay for DUO ARENA
// Supports 2-player rooms AND 3-4 player party rooms (Metro Tycoon, Ludo, etc.)
// Survives Durable Object hibernation by persisting roomMeta in storage.

const ROLES = ['red', 'blue', 'green', 'yellow'];

export class GameRoom {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.roomMeta = null;
  }

  async loadMeta() {
    if (this.roomMeta) return this.roomMeta;
    const saved = await this.state.storage.get('roomMeta');
    this.roomMeta = saved && typeof saved === 'object'
      ? { gameId: saved.gameId || 'tictactoe', maxPlayers: saved.maxPlayers || 2 }
      : { gameId: 'tictactoe', maxPlayers: 2 };
    return this.roomMeta;
  }

  async saveMeta(meta) {
    this.roomMeta = meta;
    await this.state.storage.put('roomMeta', meta);
  }

  async fetch(request) {
    const url = new URL(request.url);
    const meta = await this.loadMeta();
    const active = this.state.getWebSockets().filter((ws) => ws.readyState === undefined || ws.readyState === 1 || ws.readyState === 0);

    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response(
        JSON.stringify({ ok: true, players: active.length, maxPlayers: meta.maxPlayers, gameId: meta.gameId }),
        { headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' } }
      );
    }

    const roomCode = (url.searchParams.get('room') || '').toUpperCase();
    const isJoin = url.searchParams.get('join') === '1';
    const reqMax = Number(url.searchParams.get('max') || 0);

    // Prevent typoed join codes from silently creating empty ghost rooms
    if (isJoin && active.length === 0) {
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      server.accept();
      server.send(JSON.stringify({
        type: 'error',
        code: 'NOT_FOUND',
        message: `Room ${roomCode} not found. Ask the host to create it first.`,
      }));
      server.close(1000, 'Room not found');
      return new Response(null, { status: 101, webSocket: client });
    }

    // If room is empty and host is creating it, persist requested room size
    if (active.length === 0 && (reqMax === 2 || reqMax === 3 || reqMax === 4)) {
      meta.maxPlayers = reqMax;
      await this.saveMeta(meta);
    }

    // Enforce room capacity with clear error message over WS
    if (active.length >= meta.maxPlayers) {
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      server.accept();
      server.send(JSON.stringify({
        type: 'error',
        code: 'ROOM_FULL',
        message: `Room ${roomCode} is full (${meta.maxPlayers}/${meta.maxPlayers} players).`,
      }));
      server.close(1000, 'Room full');
      return new Response(null, { status: 101, webSocket: client });
    }

    const taken = new Set();
    for (const ws of active) {
      const r = this.roleOf(ws);
      if (r) taken.add(r);
    }
    const role = ROLES.find((r) => !taken.has(r)) || ROLES[active.length % 4];

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.state.acceptWebSocket(server, [role]);

    const playersList = this.getActiveRoles();
    if (!playersList.includes(role)) playersList.push(role);
    const orderedRoles = ROLES.filter((r) => playersList.includes(r));

    server.send(JSON.stringify({
      type: 'welcome',
      role,
      room: roomCode,
      players: orderedRoles.length,
      playerRoles: orderedRoles,
      maxPlayers: meta.maxPlayers,
      gameId: meta.gameId,
    }));

    if (orderedRoles.length >= 2) {
      this.broadcast({
        type: 'peer_joined',
        role,
        players: orderedRoles.length,
        playerRoles: orderedRoles,
        maxPlayers: meta.maxPlayers,
        gameId: meta.gameId,
      }, null);
    }

    return new Response(null, { status: 101, webSocket: client });
  }

  roleOf(ws) {
    const tags = this.state.getTags?.(ws) || [];
    return ROLES.find((r) => tags.includes(r)) || null;
  }

  getActiveRoles() {
    const out = new Set();
    for (const ws of this.state.getWebSockets()) {
      if (ws.readyState !== undefined && ws.readyState !== 1 && ws.readyState !== 0) continue;
      const r = this.roleOf(ws);
      if (r) out.add(r);
    }
    return ROLES.filter((r) => out.has(r));
  }

  async webSocketMessage(ws, raw) {
    let msg;
    try { msg = typeof raw === 'string' ? JSON.parse(raw) : null; } catch { return; }
    if (!msg || typeof msg.type !== 'string') return;

    if (msg.type === 'ping') {
      try { ws.send(JSON.stringify({ type: 'pong', t: msg.t })); } catch {}
      return;
    }

    const role = this.roleOf(ws) || 'blue';
    if (msg.type === 'select_game' && typeof msg.gameId === 'string') {
      const meta = await this.loadMeta();
      meta.gameId = msg.gameId;
      if (msg.maxPlayers === 2 || msg.maxPlayers === 3 || msg.maxPlayers === 4) {
        meta.maxPlayers = msg.maxPlayers;
      }
      await this.saveMeta(meta);
    }

    const outbound = JSON.stringify({ ...msg, from: role });
    this.broadcast(outbound, ws, true);
  }

  webSocketClose(ws) {
    const role = this.roleOf(ws) || 'blue';
    try { ws.close(1000, 'Closed'); } catch {}
    const list = this.getActiveRoles().filter((r) => r !== role);
    this.broadcast({ type: 'peer_left', role, players: list.length, playerRoles: list }, ws);
  }

  webSocketError(ws) {
    this.webSocketClose(ws);
  }

  broadcast(payload, excludeWs = null, alreadyString = false) {
    const text = alreadyString ? payload : JSON.stringify(payload);
    for (const ws of this.state.getWebSockets()) {
      if (ws === excludeWs) continue;
      try { ws.send(text); } catch {}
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
