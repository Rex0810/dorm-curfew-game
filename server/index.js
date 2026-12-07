import http from 'http';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import { WebSocketServer } from 'ws';
import { DormCurfewGame } from './gameEngine.js';
import { runBotActionsForRoom } from './botAI.js';
import { MAX_PLAYERS } from '../shared/rules.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

const app = express();
app.use(express.json());
app.use('/shared', express.static(path.join(ROOT_DIR, 'shared')));
app.use(express.static(path.join(ROOT_DIR, 'public')));

app.get('/health', (_req, res) => {
  res.json({ ok: true, rooms: rooms.size, uptime: Math.round(process.uptime()) });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// roomCode -> { game, sockets: Map<playerId, ws>, botTimer }
const rooms = new Map();

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return Math.random().toString(36).slice(2, 6).toUpperCase();
}

function generatePlayerId() {
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function sendJson(ws, data) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(data));
  }
}

function broadcastRoomState(roomCode) {
  const room = rooms.get(roomCode);
  if (!room) return;
  for (const [playerId, ws] of room.sockets.entries()) {
    sendJson(ws, {
      type: 'state',
      state: room.game.getStateForPlayer(playerId)
    });
  }
  scheduleBotStep(roomCode);
}

function broadcastEvent(roomCode, event) {
  const room = rooms.get(roomCode);
  if (!room) return;
  for (const ws of room.sockets.values()) {
    sendJson(ws, event);
  }
}

function scheduleBotStep(roomCode) {
  const room = rooms.get(roomCode);
  if (!room) return;
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }

  const game = room.game;
  if (game.phase !== 'student_turn' && game.phase !== 'guard_turn') return;

  const hasPendingBot =
    (game.phase === 'student_turn' && game.getStudents().some((s) => s.isBot && !s.pendingMove)) ||
    (game.phase === 'guard_turn' && game.guards.some((g) => !g.finishedTurn && game.players.get(g.controllerId)?.isBot));

  if (!hasPendingBot) return;

  room.botTimer = setTimeout(() => {
    room.botTimer = null;
    if (!rooms.has(roomCode)) return;
    const acted = runBotActionsForRoom(room.game);
    if (acted) {
      broadcastRoomState(roomCode);
    }
  }, 650);
}

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.roomCode = null;
  ws.playerId = null;

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      return sendJson(ws, { type: 'error', message: '無法解析訊息格式' });
    }

    const { type } = msg;

    if (type === 'ping') {
      ws.isAlive = true;
      return sendJson(ws, { type: 'pong', ts: Date.now() });
    }

    if (type === 'create_room') {
      const code = generateRoomCode();
      const game = new DormCurfewGame(code);
      const playerId = generatePlayerId();
      const res = game.addPlayer({
        id: playerId,
        name: msg.name || '房主',
        preferredRole: msg.preferredRole || 'auto'
      });
      if (!res.ok) return sendJson(ws, { type: 'error', message: res.error });

      const room = { game, sockets: new Map([[playerId, ws]]), botTimer: null };
      rooms.set(code, room);
      ws.roomCode = code;
      ws.playerId = playerId;

      sendJson(ws, {
        type: 'joined',
        roomCode: code,
        playerId,
        reconnectToken: res.player.reconnectToken
      });
      broadcastRoomState(code);
      return;
    }

    if (type === 'join_room') {
      const code = String(msg.roomCode || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        return sendJson(ws, { type: 'error', message: `找不到房號「${code}」，請確認房號是否正確` });
      }

      // 1. Check reconnect token first
      let reconnectedPlayer = null;
      let reconnectReason = '重新連線回到遊戲';
      if (msg.reconnectToken) {
        reconnectedPlayer = [...room.game.players.values()].find(
          (p) => p.reconnectToken === msg.reconnectToken
        );
      }

      // 2. Fallback: if game already started, allow reclaiming a disconnected human slot by exact trimmed name
      if (!reconnectedPlayer && room.game.phase !== 'lobby' && msg.name) {
        const cleanName = String(msg.name).trim().toLowerCase();
        if (cleanName) {
          reconnectedPlayer = [...room.game.players.values()].find(
            (p) => !p.isBot && !p.connected && p.name.trim().toLowerCase() === cleanName
          );
          if (reconnectedPlayer) {
            reconnectReason = '透過暱稱重新連線回到遊戲';
          }
        }
      }

      if (reconnectedPlayer) {
        reconnectedPlayer.connected = true;
        room.sockets.set(reconnectedPlayer.id, ws);
        ws.roomCode = code;
        ws.playerId = reconnectedPlayer.id;
        room.game.addLog(`${reconnectedPlayer.name} ${reconnectReason}`);
        sendJson(ws, {
          type: 'joined',
          roomCode: code,
          playerId: reconnectedPlayer.id,
          reconnectToken: reconnectedPlayer.reconnectToken
        });
        broadcastRoomState(code);
        return;
      }

      const playerId = generatePlayerId();
      const res = room.game.addPlayer({
        id: playerId,
        name: msg.name || '新同學',
        preferredRole: msg.preferredRole || 'auto'
      });
      if (!res.ok) return sendJson(ws, { type: 'error', message: res.error });

      room.sockets.set(playerId, ws);
      ws.roomCode = code;
      ws.playerId = playerId;

      sendJson(ws, {
        type: 'joined',
        roomCode: code,
        playerId,
        reconnectToken: res.player.reconnectToken
      });
      broadcastRoomState(code);
      return;
    }

    // All subsequent actions require being inside a room
    const room = ws.roomCode ? rooms.get(ws.roomCode) : null;
    if (!room || !ws.playerId) {
      return sendJson(ws, { type: 'error', message: '尚未加入房間' });
    }
    const { game } = room;

    if (type === 'set_role') {
      const res = game.setPreferredRole(ws.playerId, msg.preferredRole);
      if (!res.ok) return sendJson(ws, { type: 'error', message: res.error });
      broadcastRoomState(ws.roomCode);
      return;
    }

    if (type === 'host_assign_role') {
      const res = game.hostAssignRole(ws.playerId, msg.targetPlayerId, msg.role);
      if (!res.ok) return sendJson(ws, { type: 'error', message: res.error });
      broadcastRoomState(ws.roomCode);
      return;
    }

    if (type === 'host_randomize_roles') {
      const res = game.hostRandomizeRoles(ws.playerId);
      if (!res.ok) return sendJson(ws, { type: 'error', message: res.error });
      broadcastRoomState(ws.roomCode);
      return;
    }

    if (type === 'host_set_patrol_mode') {
      const res = game.hostSetPatrolMode(ws.playerId, msg.mode);
      if (!res.ok) return sendJson(ws, { type: 'error', message: res.error });
      broadcastRoomState(ws.roomCode);
      return;
    }

    if (type === 'guard_select_path_card') {
      const res = game.selectGuardPathCard(ws.playerId, {
        guardId: msg.guardId,
        cardId: msg.cardId
      });
      if (!res.ok) return sendJson(ws, { type: 'error', message: res.error });
      broadcastRoomState(ws.roomCode);
      return;
    }

    const addSingleBot = (preferredRole = 'auto') => {
      const usedNames = new Set([...game.players.values()].map((p) => p.name));
      const botNames = ['阿明', '小華', '阿傑', '小芸', '大雄', '美美', '阿哲', '小琪'];
      const botNum = [...game.players.values()].filter((p) => p.isBot).length + 1;
      const pickedName = botNames.find((n) => !usedNames.has(n)) || `電腦${botNum}`;
      return game.addPlayer({
        id: `bot_${Date.now().toString(36)}_${botNum}_${Math.floor(Math.random() * 1000)}`,
        name: pickedName,
        isBot: true,
        preferredRole
      });
    };

    if (type === 'add_bot') {
      if (ws.playerId !== game.hostPlayerId) {
        return sendJson(ws, { type: 'error', message: '只有房主可以新增電腦玩家' });
      }
      const res = addSingleBot(msg.preferredRole || 'auto');
      if (!res.ok) return sendJson(ws, { type: 'error', message: res.error });
      broadcastRoomState(ws.roomCode);
      return;
    }

    if (type === 'fill_bots') {
      if (ws.playerId !== game.hostPlayerId) {
        return sendJson(ws, { type: 'error', message: '只有房主可以補滿電腦玩家' });
      }
      if (game.phase !== 'lobby') {
        return sendJson(ws, { type: 'error', message: '僅能在大廳補滿電腦玩家' });
      }
      let added = 0;
      while (game.players.size < MAX_PLAYERS) {
        const res = addSingleBot('auto');
        if (!res.ok) break;
        added++;
      }
      if (added === 0) {
        return sendJson(ws, { type: 'error', message: `房間已滿（${MAX_PLAYERS}/${MAX_PLAYERS} 人）` });
      }
      broadcastRoomState(ws.roomCode);
      return;
    }

    if (type === 'remove_bot') {
      if (ws.playerId !== game.hostPlayerId) {
        return sendJson(ws, { type: 'error', message: '只有房主可以移除電腦玩家' });
      }
      const target = game.players.get(msg.botId);
      if (!target || !target.isBot) {
        return sendJson(ws, { type: 'error', message: '找不到該電腦玩家' });
      }
      const res = game.removePlayer(msg.botId);
      if (!res.ok) return sendJson(ws, { type: 'error', message: res.error });
      broadcastRoomState(ws.roomCode);
      return;
    }

    if (type === 'start_game') {
      const res = game.startGame(ws.playerId);
      if (!res.ok) return sendJson(ws, { type: 'error', message: res.error });
      broadcastRoomState(ws.roomCode);
      return;
    }

    if (type === 'reset_lobby') {
      if (ws.playerId !== game.hostPlayerId) {
        return sendJson(ws, { type: 'error', message: '只有房主可以重新開局' });
      }
      game.resetToLobby();
      broadcastRoomState(ws.roomCode);
      return;
    }

    if (type === 'student_move') {
      const res = game.submitStudentMove(ws.playerId, msg.payload);
      if (!res.ok) return sendJson(ws, { type: 'error', message: res.error });
      broadcastRoomState(ws.roomCode);
      return;
    }

    if (type === 'guard_step') {
      const res = game.moveGuardStep(ws.playerId, {
        guardId: msg.guardId,
        targetNodeId: msg.targetNodeId
      });
      if (!res.ok) return sendJson(ws, { type: 'error', message: res.error });
      broadcastRoomState(ws.roomCode);
      return;
    }

    if (type === 'guard_use_blessing') {
      const res = game.useGuardBlessing(ws.playerId, {
        guardId: msg.guardId
      });
      if (!res.ok) return sendJson(ws, { type: 'error', message: res.error });
      broadcastRoomState(ws.roomCode);
      return;
    }

    if (type === 'guard_end_turn') {
      const res = game.endGuardTurn(ws.playerId, { guardId: msg.guardId || null });
      if (!res.ok) return sendJson(ws, { type: 'error', message: res.error });
      broadcastRoomState(ws.roomCode);
      return;
    }

    if (type === 'chat') {
      const player = game.players.get(ws.playerId);
      const text = String(msg.text || '').trim().slice(0, 80);
      if (!player || !text) return;

      const channel = msg.channel === 'team' ? 'team' : 'all';
      if (channel === 'team') {
        if (game.phase === 'lobby' || !player.team) {
          return sendJson(ws, { type: 'error', message: '開局分配陣營後才能使用陣營頻道' });
        }
        const payload = {
          type: 'chat',
          channel: 'team',
          from: player.name,
          fromId: player.id,
          team: player.team,
          text,
          ts: Date.now()
        };
        for (const [pid, sock] of room.sockets.entries()) {
          if (game.players.get(pid)?.team === player.team) {
            sendJson(sock, payload);
          }
        }
        return;
      }

      broadcastEvent(ws.roomCode, {
        type: 'chat',
        channel: 'all',
        from: player.name,
        fromId: player.id,
        team: game.phase === 'lobby' ? null : player.team,
        text,
        ts: Date.now()
      });
      return;
    }

    if (type === 'leave_room') {
      handleDisconnect(ws, true);
    }
  });

  ws.on('close', () => {
    handleDisconnect(ws, false);
  });
});

function handleDisconnect(ws, explicitLeave) {
  const { roomCode, playerId } = ws;
  if (!roomCode || !playerId) return;
  const room = rooms.get(roomCode);
  if (!room) return;

  if (room.sockets.get(playerId) === ws) {
    room.sockets.delete(playerId);
    if (explicitLeave || room.game.phase === 'lobby') {
      room.game.removePlayer(playerId);
    } else {
      const p = room.game.players.get(playerId);
      if (p) {
        p.connected = false;
        room.game.addLog(`${p.name} 暫時斷線（重開網頁或以同暱稱加入即可重連）`);
      }
    }

    // If no human players left in lobby, clean up room
    const hasHuman = [...room.game.players.values()].some((p) => !p.isBot);
    if (!hasHuman) {
      if (room.botTimer) clearTimeout(room.botTimer);
      rooms.delete(roomCode);
      return;
    }

    broadcastRoomState(roomCode);
  }
}

// WebSocket heartbeat & stale room cleanup
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    ws.ping();
  }

  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    if (room.sockets.size === 0 && now - room.game.updatedAt > 4 * 60 * 60 * 1000) {
      if (room.botTimer) clearTimeout(room.botTimer);
      rooms.delete(code);
    }
  }
}, 30000);

function getLanUrls(port) {
  const urls = [];
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        urls.push(`http://${net.address}:${port}`);
      }
    }
  }
  return urls;
}

server.listen(PORT, HOST, () => {
  console.log(`\n🌙 午夜宵禁大作戰伺服器已啟動！`);
  console.log(`   本機網址：http://localhost:${PORT}`);
  const lans = getLanUrls(PORT);
  for (const u of lans) {
    console.log(`   手機同 Wi-Fi 連線：${u}`);
  }
  console.log('');
});
