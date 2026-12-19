// Cloudflare Worker + Durable Object WebSocket Relay for DUO ARENA
// Deploy with: cd worker && npx wrangler deploy
// Free tier supports huge scale with WebSocket Hibernation!

export class GameRoom {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.sessions = new Map(); // ws -> { role: 'red' | 'blue', joinedAt }
    this.roomMeta = { gameId: 'tictactoe' };
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response(
        JSON.stringify({ ok: true, players: this.sessions.size }),
        { headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' } }
      );
    }

    if (this.sessions.size >= 2) {
      return new Response('Room is full', { status: 409 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    // Assign first open role
    const taken = new Set([...this.sessions.values()].map((s) => s.role));
    const role = !taken.has('red') ? 'red' : 'blue';

    this.state.acceptWebSocket(server, [role]);
    this.sessions.set(server, { role, joinedAt: Date.now() });

    const roomCode = (url.searchParams.get('room') || '').toUpperCase();
    server.send(JSON.stringify({
      type: 'welcome',
      role,
      room: roomCode,
      players: this.sessions.size,
      gameId: this.roomMeta.gameId,
    }));

    // Notify existing peer when second player joins
    if (this.sessions.size === 2) {
      this.broadcast({ type: 'peer_joined', role, players: 2 }, null);
    }

    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws, raw) {
    let msg;
    try {
      msg = typeof raw === 'string' ? JSON.parse(raw) : null;
    } catch {
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;

    if (msg.type === 'ping') {
      try { ws.send(JSON.stringify({ type: 'pong', t: msg.t })); } catch {}
      return;
    }

    const meta = this.sessions.get(ws) || this.recoverSession(ws);
    if (msg.type === 'select_game' && typeof msg.gameId === 'string') {
      this.roomMeta.gameId = msg.gameId;
    }

    // Relay message to the other player in the room
    const outbound = JSON.stringify({ ...msg, from: meta.role });
    this.broadcast(outbound, ws, true);
  }

  webSocketClose(ws) {
    const meta = this.sessions.get(ws) || this.recoverSession(ws);
    this.sessions.delete(ws);
    this.broadcast({ type: 'peer_left', role: meta.role, players: this.sessions.size }, ws);
  }

  webSocketError(ws) {
    this.webSocketClose(ws);
  }

  recoverSession(ws) {
    const tags = this.state.getTags?.(ws) || [];
    const role = tags.includes('red') ? 'red' : 'blue';
    const meta = { role, joinedAt: Date.now() };
    this.sessions.set(ws, meta);
    return meta;
  }

  broadcast(payload, excludeWs = null, alreadyString = false) {
    const text = alreadyString ? payload : JSON.stringify(payload);
    for (const ws of this.state.getWebSockets()) {
      if (ws === excludeWs) continue;
      try {
        ws.send(text);
      } catch {
        this.sessions.delete(ws);
      }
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
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS });
    }

    if (url.pathname === '/health') {
      return new Response(JSON.stringify({ ok: true, service: 'duo-arena-relay' }), {
        headers: { 'content-type': 'application/json', ...CORS },
      });
    }

    if (url.pathname === '/ws') {
      const room = (url.searchParams.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      if (room.length < 4) {
        return new Response('Invalid room code', { status: 400, headers: CORS });
      }
      const id = env.GAME_ROOM.idFromName(room);
      const stub = env.GAME_ROOM.get(id);
      return stub.fetch(request);
    }

    return new Response('DUO ARENA Relay — connect via /ws?room=ABCD', { headers: CORS });
  },
};
