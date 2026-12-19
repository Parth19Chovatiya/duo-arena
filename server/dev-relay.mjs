// Zero-dependency local Node.js RFC 6455 WebSocket relay supporting 2-4 player rooms.
// Usage: node server/dev-relay.mjs

import http from 'node:http';
import crypto from 'node:crypto';

const PORT = Number(process.env.PORT || 8787);
const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const ROLES = ['red', 'blue', 'green', 'yellow'];

const rooms = new Map(); // code -> { clients: Set<conn>, gameId, maxPlayers }

function getRoom(code) {
  let r = rooms.get(code);
  if (!r) {
    r = { clients: new Set(), gameId: 'tictactoe', maxPlayers: 2 };
    rooms.set(code, r);
  }
  return r;
}

function activeRoles(room) {
  const taken = new Set([...room.clients].map((c) => c.role));
  return ROLES.filter((r) => taken.has(r));
}

function encodeFrame(text, opcode = 0x1) {
  const payload = Buffer.from(text, 'utf8');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2); header[0] = 0x80 | opcode; header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4); header[0] = 0x80 | opcode; header[1] = 126; header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10); header[0] = 0x80 | opcode; header[1] = 127; header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

function sendJSON(conn, obj) {
  if (conn.closed) return;
  try { conn.socket.write(encodeFrame(JSON.stringify(obj), 0x1)); } catch { cleanup(conn); }
}

function broadcast(room, obj, exclude = null) {
  for (const c of room.clients) if (c !== exclude) sendJSON(c, obj);
}

function cleanup(conn) {
  if (conn.closed) return;
  conn.closed = true;
  const room = rooms.get(conn.room);
  if (room) {
    room.clients.delete(conn);
    const list = activeRoles(room);
    broadcast(room, { type: 'peer_left', role: conn.role, players: list.length, playerRoles: list });
    if (room.clients.size === 0) rooms.delete(conn.room);
  }
  try { conn.socket.destroy(); } catch {}
}

function parseFrames(conn, chunk) {
  conn.buffer = Buffer.concat([conn.buffer, chunk]);
  while (conn.buffer.length >= 2) {
    const b0 = conn.buffer[0], b1 = conn.buffer[1];
    const opcode = b0 & 0x0f;
    const masked = (b1 & 0x80) !== 0;
    let len = b1 & 0x7f, off = 2;
    if (len === 126) { if (conn.buffer.length < 4) return; len = conn.buffer.readUInt16BE(2); off = 4; }
    else if (len === 127) { if (conn.buffer.length < 10) return; len = Number(conn.buffer.readBigUInt64BE(2)); off = 10; }
    const maskLen = masked ? 4 : 0;
    if (conn.buffer.length < off + maskLen + len) return;
    let payload = conn.buffer.subarray(off + maskLen, off + maskLen + len);
    if (masked) {
      const mask = conn.buffer.subarray(off, off + 4);
      const out = Buffer.alloc(len);
      for (let i = 0; i < len; i++) out[i] = payload[i] ^ mask[i % 4];
      payload = out;
    }
    conn.buffer = conn.buffer.subarray(off + maskLen + len);
    if (opcode === 0x8) { cleanup(conn); return; }
    if (opcode === 0x9) { try { conn.socket.write(encodeFrame(payload.toString('utf8'), 0xA)); } catch {} continue; }
    if (opcode === 0x1) handleMessage(conn, payload.toString('utf8'));
  }
}

function handleMessage(conn, raw) {
  let msg;
  try { msg = JSON.parse(raw); } catch { return; }
  if (!msg || typeof msg.type !== 'string') return;
  if (msg.type === 'ping') { sendJSON(conn, { type: 'pong', t: msg.t }); return; }
  const room = rooms.get(conn.room);
  if (!room) return;
  if (msg.type === 'select_game' && typeof msg.gameId === 'string') {
    room.gameId = msg.gameId;
    if (msg.maxPlayers === 2 || msg.maxPlayers === 3 || msg.maxPlayers === 4) room.maxPlayers = msg.maxPlayers;
  }
  broadcast(room, { ...msg, from: conn.role }, conn);
}

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*' });
  res.end(JSON.stringify({ ok: true, service: 'duo-arena-dev-relay', rooms: rooms.size, maxRoomPlayers: 4 }));
});

server.on('upgrade', (req, socket) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  if (url.pathname !== '/ws') { socket.write('HTTP/1.1 404 Not Found\r\n\r\n'); socket.destroy(); return; }
  const code = (url.searchParams.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  if (code.length < 4) { socket.write('HTTP/1.1 400 Bad Request\r\n\r\n'); socket.destroy(); return; }

  const room = getRoom(code);
  const isJoin = url.searchParams.get('join') === '1';
  const reqMax = Number(url.searchParams.get('max') || 0);
  const key = req.headers['sec-websocket-key'];
  const accept = crypto.createHash('sha1').update(key + GUID).digest('base64');

  if (isJoin && room.clients.size === 0) {
    socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n' + `Sec-WebSocket-Accept: ${accept}\r\n\r\n`);
    socket.write(encodeFrame(JSON.stringify({ type: 'error', code: 'NOT_FOUND', message: `Room ${code} not found. Ask the host to create it first.` }), 0x1));
    rooms.delete(code);
    socket.end();
    return;
  }

  if (room.clients.size === 0 && (reqMax === 2 || reqMax === 3 || reqMax === 4)) {
    room.maxPlayers = reqMax;
  }
  if (room.clients.size >= room.maxPlayers) {
    socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n' + `Sec-WebSocket-Accept: ${accept}\r\n\r\n`);
    socket.write(encodeFrame(JSON.stringify({ type: 'error', code: 'ROOM_FULL', message: `Room ${code} is full (${room.maxPlayers}/${room.maxPlayers} players).` }), 0x1));
    socket.end();
    return;
  }

  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n' + `Sec-WebSocket-Accept: ${accept}\r\n\r\n`);

  const taken = new Set([...room.clients].map((c) => c.role));
  const role = ROLES.find((r) => !taken.has(r)) || 'blue';
  const conn = { socket, room: code, role, buffer: Buffer.alloc(0), closed: false };
  room.clients.add(conn);

  const list = activeRoles(room);
  sendJSON(conn, { type: 'welcome', role, room: code, players: list.length, playerRoles: list, maxPlayers: room.maxPlayers, gameId: room.gameId });
  if (list.length >= 2) {
    broadcast(room, { type: 'peer_joined', role, players: list.length, playerRoles: list, maxPlayers: room.maxPlayers });
  }

  socket.on('data', (chunk) => parseFrames(conn, chunk));
  socket.on('close', () => cleanup(conn));
  socket.on('error', () => cleanup(conn));
});

server.listen(PORT, () => console.log(`[duo-arena-dev-relay] listening on ws://localhost:${PORT}/ws (2-4P)`));
