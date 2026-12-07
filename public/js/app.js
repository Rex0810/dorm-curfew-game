import { ADJACENCY, KEY_BY_ID, NODE_BY_ID, WISH_BY_ID } from '/shared/mapData.js';
import {
  findShortestPath,
  getReachableNodes,
  getSpeedForSteps
} from '/shared/rules.js';
import { buildRouteMiniMapSvg, MapRenderer } from './mapRenderer.js';
import { sfx } from './sound.js';

const $ = (id) => document.getElementById(id);

const client = {
  ws: null,
  roomCode: null,
  playerId: null,
  reconnectToken: null,
  state: null,

  // Local student planning state
  plannedPath: [],
  useBlessing: false,
  selectedFakeGuardId: null,
  selectedFakeNodeId: null,

  // Local guard selection
  activeGuardId: null,
  routePanelCollapsed: false,
  previewPathCard: null,

  // UI state
  lastLogCount: 0,
  chatList: [],
  activeChatChannel: 'all', // 'all' | 'team'
  unreadChat: { all: 0, team: 0 },
  showSoundAuras: true,
  dismissedGameOver: false,
  shownIntroMissionRound: false,
  autoReconnecting: false,

  // Replay animation state
  lastPlayedReplayId: null,
  replayCancelFn: null,
  replayOverlay: null,
  fullReplay: {
    active: false,
    playing: false,
    frameIdx: 0,
    speed: 1,
    showAllTrails: true
  }
};

const renderer = new MapRenderer($('map-svg-wrapper'), {
  onNodeClick: handleNodeClick
});

// ========================
// Toast & Helpers
// ========================
function showToast(text, kind = 'info') {
  const box = $('toast-container');
  const div = document.createElement('div');
  div.className = `toast ${kind}`;
  div.textContent = text;
  box.appendChild(div);
  setTimeout(() => {
    div.style.opacity = '0';
    setTimeout(() => div.remove(), 220);
  }, 3000);
}

function showScreen(name) {
  for (const id of ['screen-home', 'screen-lobby', 'screen-game']) {
    $(id).classList.toggle('active', id === `screen-${name}`);
  }
}

const SESSION_STORAGE_KEY = 'dorm_curfew_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function loadSavedSession() {
  const raw = localStorage.getItem(SESSION_STORAGE_KEY) || sessionStorage.getItem(SESSION_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed?.roomCode || !parsed?.reconnectToken) return null;
    if (parsed.savedAt && Date.now() - parsed.savedAt > SESSION_TTL_MS) {
      clearSession();
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveSession() {
  if (client.roomCode && client.reconnectToken) {
    const payload = JSON.stringify({
      roomCode: client.roomCode,
      reconnectToken: client.reconnectToken,
      name: $('input-name').value.trim(),
      savedAt: Date.now()
    });
    localStorage.setItem(SESSION_STORAGE_KEY, payload);
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  }
}

function clearSession() {
  localStorage.removeItem(SESSION_STORAGE_KEY);
  sessionStorage.removeItem(SESSION_STORAGE_KEY);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ========================
// WebSocket Connection
// ========================
function connectAndSend(firstMessage) {
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const url = `${proto}//${location.host}`;

  if (client.ws && client.ws.readyState === 1) {
    client.ws.send(JSON.stringify(firstMessage));
    return;
  }

  if (client.ws) {
    try {
      client.ws.close();
    } catch {}
  }

  const ws = new WebSocket(url);
  client.ws = ws;
  let heartbeatTimer = null;
  let opened = false;
  const slowWakeTimer = setTimeout(() => {
    if (!opened) {
      showToast('⏳ 伺服器連線中，請稍候…', 'alert');
    }
  }, 2500);

  ws.addEventListener('open', () => {
    opened = true;
    clearTimeout(slowWakeTimer);
    ws.send(JSON.stringify(firstMessage));
    heartbeatTimer = setInterval(() => {
      if (ws.readyState === 1) {
        ws.send(JSON.stringify({ type: 'ping' }));
      }
    }, 20000);
  });

  ws.addEventListener('error', () => {
    clearTimeout(slowWakeTimer);
    if (!opened) {
      showToast('連線暫時失敗，請稍候再試或重整頁面', 'error');
    }
  });

  ws.addEventListener('message', (ev) => {
    let msg;
    try {
      msg = JSON.parse(ev.data);
    } catch {
      return;
    }

    if (msg.type === 'pong') return;

    if (msg.type === 'error') {
      if (client.autoReconnecting) {
        client.autoReconnecting = false;
        clearSession();
        showToast('上次的房間已結束，請重新建立或加入房間', 'info');
        return;
      }
      showToast(msg.message, 'error');
      return;
    }

    if (msg.type === 'joined') {
      client.autoReconnecting = false;
      client.roomCode = msg.roomCode;
      client.playerId = msg.playerId;
      client.reconnectToken = msg.reconnectToken;
      saveSession();
      const newUrl = `${location.pathname}?room=${encodeURIComponent(msg.roomCode)}`;
      history.replaceState(null, '', newUrl);
      return;
    }

    if (msg.type === 'chat') {
      const ch = msg.channel === 'team' ? 'team' : 'all';
      client.chatList.push({ ...msg, channel: ch });
      const drawerClosed = $('side-drawer').classList.contains('hidden');
      const chatTabHidden = $('drawer-content-chat').classList.contains('hidden');
      const viewingThisChannel = !drawerClosed && !chatTabHidden && client.activeChatChannel === ch;
      if (!viewingThisChannel && msg.fromId !== client.playerId) {
        client.unreadChat[ch] = (client.unreadChat[ch] || 0) + 1;
      }
      renderChat();
      if (drawerClosed && msg.fromId !== client.playerId) {
        const teamTag = ch === 'team' ? (msg.team === 'guard' ? '🔒[宿管密頻]' : '🔒[學生密頻]') : '💬[全體]';
        showToast(`${teamTag} ${msg.from}：${msg.text}`);
      }
      return;
    }

    if (msg.type === 'state') {
      handleStateUpdate(msg.state);
    }
  });

  ws.addEventListener('close', () => {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    if (client.roomCode && client.state && client.state.phase !== 'lobby') {
      showToast('連線中斷，嘗試自動重連中…', 'alert');
      setTimeout(() => {
        if (client.roomCode && client.reconnectToken) {
          connectAndSend({
            type: 'join_room',
            roomCode: client.roomCode,
            reconnectToken: client.reconnectToken
          });
        }
      }, 1500);
    }
  });
}

function send(msg) {
  if (!client.ws || client.ws.readyState !== 1) {
    showToast('尚未連線至伺服器', 'error');
    return;
  }
  client.ws.send(JSON.stringify(msg));
}

// ========================
// State Updates
// ========================
function handleStateUpdate(nextState) {
  const prevState = client.state;
  client.state = nextState;

  const logs = nextState.logs || [];
  if (logs.length > client.lastLogCount && prevState) {
    const recent = logs.slice(client.lastLogCount);
    for (const l of recent) {
      if (l.type === 'win') sfx.win();
      else if (l.type === 'capture' || l.type === 'alert') {
        sfx.alert();
        showToast(l.text, 'alert');
      } else if (l.type === 'warn') {
        sfx.noise();
      }
    }
  }
  client.lastLogCount = logs.length;

  const turnChanged =
    !prevState ||
    prevState.phase !== nextState.phase ||
    prevState.round !== nextState.round ||
    prevState.studentSubTurn !== nextState.studentSubTurn;

  if (nextState.phase === 'lobby') {
    stopReplayAnimation();
    client.lastPlayedReplayId = null;
    client.dismissedGameOver = false;
    client.shownIntroMissionRound = false;
    client.activeChatChannel = 'all';
    client.unreadChat = { all: 0, team: 0 };
    client.chatList = client.chatList.filter((m) => m.channel !== 'team');
    $('mission-modal').classList.add('hidden');
    showScreen('lobby');
    renderLobby();
    return;
  }

  showScreen('game');

  const selfStudent = nextState.students?.find((s) => s.id === nextState.selfId);
  if (nextState.phase === 'student_turn' && selfStudent) {
    if (turnChanged || client.plannedPath.length === 0 || client.plannedPath[0] !== selfStudent.nodeId) {
      // Auto-suggest shortest path if caught & visible!
      if (selfStudent.caught && selfStudent.visible) {
        const sp = findShortestPath(selfStudent.nodeId, selfStudent.dormNodeId, selfStudent.hasKey) || [selfStudent.nodeId];
        const autoSteps = Math.min(4, sp.length - 1);
        client.plannedPath = sp.slice(0, autoSteps + 1);
      } else {
        client.plannedPath = [selfStudent.nodeId];
      }
      client.useBlessing = false;
      client.selectedFakeGuardId = null;
      client.selectedFakeNodeId = null;
    }

    // Show Secret Mission Card popup once on fresh game start so student immediately knows their Key & Contraband!
    if (!client.shownIntroMissionRound && nextState.round === 1 && nextState.studentSubTurn === 1) {
      client.shownIntroMissionRound = true;
      if (window.innerWidth < 820 && selfStudent.nodeId) {
        renderer.focusOnNode(selfStudent.nodeId, 1080);
      }
      openMissionModal(selfStudent);
    }
  } else {
    client.plannedPath = [];
    client.useBlessing = false;
    client.selectedFakeGuardId = null;
    client.selectedFakeNodeId = null;
  }

  if (nextState.phase === 'guard_turn' && nextState.selfTeam === 'guard') {
    const myGuards = nextState.guards.filter((g) => g.controllerId === nextState.selfId);
    const current = myGuards.find((g) => g.id === client.activeGuardId && !g.finishedTurn);
    if (!current) {
      const nextActive = myGuards.find((g) => !g.finishedTurn) || myGuards[0];
      client.activeGuardId = nextActive ? nextActive.id : null;
    }
  }

  if (nextState.phase === 'finished' && prevState?.phase !== 'finished') {
    client.dismissedGameOver = false;
  }

  renderGame();

  // Trigger smooth Guard Movement & Hearing Wave Replay Animation at the end of every Guard turn (mid-game only; post-game uses Full-Match Replay!)
  if (
    nextState.lastGuardReplay &&
    nextState.lastGuardReplay.id !== client.lastPlayedReplayId &&
    nextState.phase === 'student_turn'
  ) {
    client.lastPlayedReplayId = nextState.lastGuardReplay.id;
    playGuardReplay(nextState.lastGuardReplay);
  }
}

// ========================
// Animated Guard Turn & Full-Match All-Player Replay
// ========================
function stopReplayAnimation() {
  if (client.replayCancelFn) {
    client.replayCancelFn();
    client.replayCancelFn = null;
  }
  client.replayOverlay = null;
  client.fullReplay.active = false;
  client.fullReplay.playing = false;
  $('replay-banner').classList.add('hidden');
  $('full-replay-bar').classList.add('hidden');
}

function playGuardReplay(replay) {
  stopReplayAnimation();
  if (!replay || !Array.isArray(replay.guards) || replay.guards.length === 0) return;

  let cancelled = false;
  let rafId = null;
  const timers = [];

  client.replayCancelFn = () => {
    cancelled = true;
    if (rafId) cancelAnimationFrame(rafId);
    for (const t of timers) clearTimeout(t);
  };

  const sleep = (ms) =>
    new Promise((resolve) => {
      const id = setTimeout(() => resolve(), ms);
      timers.push(id);
    });

  const animateFrame = (durationMs, onProgress) =>
    new Promise((resolve) => {
      const start = performance.now();
      const tick = (now) => {
        if (cancelled) return resolve();
        const t = Math.min(1, (now - start) / durationMs);
        onProgress(t);
        if (t < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          resolve();
        }
      };
      rafId = requestAnimationFrame(tick);
    });

  const run = async () => {
    $('replay-banner').classList.remove('hidden');

    // Initialize both guards at their STARTING position for this round
    const guardPos = {};
    const trails = [];
    const revealedNoiseTokens = [];

    for (const g of replay.guards) {
      const startId = g.path[0];
      const nd = NODE_BY_ID[startId];
      if (!nd) continue;
      let initAngle = 90;
      if (g.path.length >= 2) {
        const nd2 = NODE_BY_ID[g.path[1]];
        if (nd2) initAngle = Math.round((Math.atan2(nd2.y - nd.y, nd2.x - nd.x) * 180) / Math.PI);
      }
      guardPos[g.id] = { x: nd.x, y: nd.y, angle: initAngle, nodeId: startId };
    }

    const redraw = (extra = {}) => {
      if (cancelled || !client.state) return;
      client.replayOverlay = {
        guardPos: { ...guardPos },
        trails: trails.map((tr) => ({ ...tr, points: [...tr.points] })),
        revealedNoiseTokens: [...revealedNoiseTokens],
        ...extra
      };
      const selfStudent = client.state.students?.find((st) => st.id === client.state.selfId);
      const interaction = computeMapInteraction(client.state, selfStudent);
      renderer.render(client.state, interaction, client.replayOverlay);
    };

    for (const g of replay.guards) {
      if (cancelled) return;
      const trail = { color: g.color, points: [] };
      const p0 = NODE_BY_ID[g.path[0]];
      if (p0) trail.points.push({ x: p0.x, y: p0.y });
      trails.push(trail);

      $('replay-banner-text').textContent = `🎬 第 ${replay.round} 回合重播：${g.name} 正在移動（${g.path.length - 1} 步）…`;
      redraw({ activeGuardId: g.id });

      for (let i = 0; i < g.path.length - 1; i++) {
        if (cancelled) return;
        const a = NODE_BY_ID[g.path[i]];
        const b = NODE_BY_ID[g.path[i + 1]];
        if (!a || !b) continue;
        const angle = Math.round((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI);

        sfx.step();
        await animateFrame(330, (t) => {
          const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          const x = a.x + (b.x - a.x) * ease;
          const y = a.y + (b.y - a.y) * ease;
          guardPos[g.id] = { x, y, angle, nodeId: t >= 0.5 ? b.id : a.id };
          trail.points[i + 1] = { x, y };
          redraw({ activeGuardId: g.id });
        });

        // Show spot/capture event banner if triggered on this step
        const stepEv = (g.events || []).find((ev) => ev.stepIndex === i + 1);
        if (stepEv && !cancelled) {
          sfx.alert();
          redraw({
            activeGuardId: g.id,
            eventBanner: { x: b.x, y: b.y, text: stepEv.text, type: stepEv.type }
          });
          await sleep(550);
        }
      }

      if (cancelled) return;

      // Hearing Sonar Wave Phase for this guard!
      const endPos = guardPos[g.id];
      if (!g.ranThisTurn && g.listenRoll && endPos) {
        const heardCount = (g.heardTokens || []).length;
        const label =
          heardCount > 0
            ? `👂 聆聽骰 ${g.listenRoll.total} 格 → 聽到 ${heardCount} 處聲響！`
            : `👂 聆聽骰 ${g.listenRoll.total} 格（周圍安靜）`;
        $('replay-banner-text').textContent = `🎬 ${g.name}：${label}`;

        let tokensAdded = false;
        await animateFrame(950, (t) => {
          if (t >= 0.4 && !tokensAdded && heardCount > 0) {
            tokensAdded = true;
            for (const tk of g.heardTokens) revealedNoiseTokens.push(tk);
            sfx.noise();
          }
          redraw({
            activeGuardId: g.id,
            hearingPulse: {
              x: endPos.x,
              y: endPos.y,
              radius: 40 + t * 250,
              progress: t,
              label,
              heardCount
            }
          });
        });
        await sleep(320);
      } else if (endPos) {
        const label = `🏃 ${g.name} 奔跑追捕（本回合未聆聽）`;
        $('replay-banner-text').textContent = `🎬 ${label}`;
        redraw({
          activeGuardId: g.id,
          eventBanner: { x: endPos.x, y: endPos.y, text: '🏃 奔跑中（無法聽聲）', type: 'spotted' }
        });
        await sleep(620);
      }
    }

    if (!cancelled) {
      stopReplayAnimation();
      renderGame();
    }
  };

  run();
}

// ========================
// Post-Game Full-Match All-Player Replay (Students + Guards)
// ========================
function buildCumulativeReplayState(matchReplay, uptoFrameCount) {
  const studentPos = {};
  const studentTrails = {};
  for (const st of matchReplay.initialStudents || []) {
    const nd = NODE_BY_ID[st.dormNodeId];
    if (!nd) continue;
    studentPos[st.id] = {
      x: nd.x,
      y: nd.y,
      nodeId: st.dormNodeId,
      hasKey: false,
      hasWish: false,
      caught: false,
      visible: false,
      escaped: false
    };
    studentTrails[st.id] = { color: st.color, points: [{ x: nd.x, y: nd.y }] };
  }

  const guardPos = {};
  const guardTrails = {};
  for (const g of matchReplay.initialGuards || []) {
    const nd = NODE_BY_ID[g.nodeId];
    if (!nd) continue;
    guardPos[g.id] = {
      x: nd.x,
      y: nd.y,
      angle: typeof g.facingAngle === 'number' ? g.facingAngle : 90,
      nodeId: g.nodeId
    };
    guardTrails[g.id] = { color: g.color, points: [{ x: nd.x, y: nd.y }] };
  }

  let revealedNoiseTokens = [];
  const frames = matchReplay.frames || [];
  const limit = Math.max(0, Math.min(uptoFrameCount, frames.length));

  for (let fi = 0; fi < limit; fi++) {
    const fr = frames[fi];
    if (fr.type === 'student_turn') {
      for (const mv of fr.moves || []) {
        const path = mv.path || [];
        for (let i = 1; i < path.length; i++) {
          const nd = NODE_BY_ID[path[i]];
          if (nd && studentTrails[mv.id]) {
            studentTrails[mv.id].points.push({ x: nd.x, y: nd.y });
          }
        }
        const endId = path[path.length - 1];
        const endNd = NODE_BY_ID[endId];
        if (endNd && studentPos[mv.id]) {
          studentPos[mv.id] = {
            x: endNd.x,
            y: endNd.y,
            nodeId: endId,
            hasKey: mv.hasKey,
            hasWish: mv.hasWish,
            caught: mv.caught,
            visible: mv.visible,
            escaped: mv.escaped
          };
        }
      }
      revealedNoiseTokens = [...(fr.noiseTokens || [])];
    } else if (fr.type === 'guard_turn') {
      const nextNoise = [];
      for (const g of fr.guards || []) {
        const path = g.path || [];
        let lastAngle = guardPos[g.id]?.angle ?? 90;
        for (let i = 1; i < path.length; i++) {
          const a = NODE_BY_ID[path[i - 1]];
          const b = NODE_BY_ID[path[i]];
          if (a && b) {
            lastAngle = Math.round((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI);
            if (guardTrails[g.id]) guardTrails[g.id].points.push({ x: b.x, y: b.y });
          }
        }
        const endId = path[path.length - 1];
        const endNd = NODE_BY_ID[endId];
        if (endNd && guardPos[g.id]) {
          guardPos[g.id] = { x: endNd.x, y: endNd.y, angle: lastAngle, nodeId: endId };
        }
        for (const tk of g.heardTokens || []) nextNoise.push(tk);
      }
      for (const snap of fr.studentSnapshots || []) {
        if (studentPos[snap.id]) {
          studentPos[snap.id].hasKey = snap.hasKey;
          studentPos[snap.id].hasWish = snap.hasWish;
          studentPos[snap.id].caught = snap.caught;
          studentPos[snap.id].visible = snap.visible;
        }
      }
      revealedNoiseTokens = nextNoise;
    }
  }

  return { studentPos, studentTrails, guardPos, guardTrails, revealedNoiseTokens };
}

function buildTrailsOverlayList(base, activeTrails = []) {
  const list = [];
  if (client.fullReplay.showAllTrails) {
    for (const tr of Object.values(base.studentTrails)) {
      if (tr.points.length >= 2) {
        list.push({ color: tr.color, points: [...tr.points], width: 6, opacity: 0.36, dashed: true });
      }
    }
    for (const tr of Object.values(base.guardTrails)) {
      if (tr.points.length >= 2) {
        list.push({ color: tr.color, points: [...tr.points], width: 7, opacity: 0.34, dashed: false });
      }
    }
  }
  for (const tr of activeTrails) {
    if (tr.points.length >= 2) {
      list.push({ ...tr, points: [...tr.points] });
    }
  }
  return list;
}

function updateFullReplayUi(labelText = null) {
  const mr = client.state?.matchReplay;
  const total = mr?.frames?.length || 0;
  const fr = client.fullReplay;
  $('full-replay-bar').classList.toggle('hidden', !fr.active);
  if (!fr.active) return;

  const scrub = $('full-replay-scrubber');
  scrub.max = String(total);
  scrub.value = String(fr.frameIdx);
  $('full-replay-step').textContent = `${fr.frameIdx}/${total}`;
  $('btn-fr-toggle').textContent = fr.playing ? '⏸ 暫停' : '▶ 播放';
  $('btn-fr-speed').textContent = `⚡ ${fr.speed}x`;
  $('btn-fr-trails').textContent = fr.showAllTrails ? '🗺️ 累積軌跡:開' : '🗺️ 僅當回軌跡';
  if (labelText !== null) {
    $('full-replay-label').textContent = labelText;
  }
}

function renderFullReplayStaticAt(frameCount) {
  const mr = client.state?.matchReplay;
  if (!mr) return;
  const frames = mr.frames || [];
  const clamped = Math.max(0, Math.min(frameCount, frames.length));
  client.fullReplay.frameIdx = clamped;

  const base = buildCumulativeReplayState(mr, clamped);
  const label =
    clamped === 0
      ? '🎬 開局初始站位（準備開始）'
      : clamped === frames.length
        ? `🏆 回放結尾：${client.state.winner?.reason || frames[clamped - 1].label}`
        : `🎬 ${frames[clamped - 1].label}`;

  client.replayOverlay = {
    studentPos: base.studentPos,
    guardPos: base.guardPos,
    trails: buildTrailsOverlayList(base),
    revealedNoiseTokens: base.revealedNoiseTokens
  };
  updateFullReplayUi(label);

  const selfStudent = client.state.students?.find((st) => st.id === client.state.selfId);
  renderer.render(client.state, computeMapInteraction(client.state, selfStudent), client.replayOverlay);
}

function cancelCurrentFullReplayStep() {
  if (client.replayCancelFn) {
    client.replayCancelFn();
    client.replayCancelFn = null;
  }
}

function playFullReplayFrom(startFrameIdx) {
  const mr = client.state?.matchReplay;
  if (!mr || !mr.frames?.length) return;

  cancelCurrentFullReplayStep();
  client.fullReplay.active = true;
  client.fullReplay.playing = true;

  let cancelled = false;
  let rafId = null;
  const timers = [];

  client.replayCancelFn = () => {
    cancelled = true;
    if (rafId) cancelAnimationFrame(rafId);
    for (const t of timers) clearTimeout(t);
  };

  const sleep = (ms) =>
    new Promise((resolve) => {
      const id = setTimeout(() => resolve(), Math.max(40, Math.round(ms / client.fullReplay.speed)));
      timers.push(id);
    });

  const animateFrame = (baseDurationMs, onProgress) =>
    new Promise((resolve) => {
      const durationMs = Math.max(60, Math.round(baseDurationMs / client.fullReplay.speed));
      const start = performance.now();
      const tick = (now) => {
        if (cancelled) return resolve();
        const t = Math.min(1, (now - start) / durationMs);
        onProgress(t);
        if (t < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          resolve();
        }
      };
      rafId = requestAnimationFrame(tick);
    });

  const run = async () => {
    const frames = mr.frames;
    const fromIdx = startFrameIdx >= frames.length ? 0 : Math.max(0, startFrameIdx);

    for (let fi = fromIdx; fi < frames.length; fi++) {
      if (cancelled || !client.fullReplay.active || !client.fullReplay.playing) return;
      const frame = frames[fi];
      const base = buildCumulativeReplayState(mr, fi);
      client.fullReplay.frameIdx = fi + 1;
      updateFullReplayUi(`🎬 ${frame.label}`);

      const redraw = (extra = {}) => {
        if (cancelled || !client.state) return;
        client.replayOverlay = {
          studentPos: { ...base.studentPos },
          guardPos: { ...base.guardPos },
          trails: buildTrailsOverlayList(base, extra.activeTrails || []),
          revealedNoiseTokens: extra.revealedNoiseTokens ?? base.revealedNoiseTokens,
          activeGuardId: extra.activeGuardId || null,
          hearingPulse: extra.hearingPulse || null,
          eventBanners: extra.eventBanners || []
        };
        const selfStudent = client.state.students?.find((st) => st.id === client.state.selfId);
        renderer.render(client.state, computeMapInteraction(client.state, selfStudent), client.replayOverlay);
      };

      if (frame.type === 'student_turn') {
        const moves = frame.moves || [];
        const maxSteps = Math.max(0, ...moves.map((m) => (m.path?.length || 1) - 1));
        const activeTrails = moves.map((m) => {
          const p0 = NODE_BY_ID[m.path?.[0]];
          return { id: m.id, color: m.color, points: p0 ? [{ x: p0.x, y: p0.y }] : [], width: 9, opacity: 0.92 };
        });

        redraw({ activeTrails, revealedNoiseTokens: [] });

        for (let step = 0; step < maxSteps; step++) {
          if (cancelled) return;
          const movingAny = moves.some((m) => step < (m.path?.length || 1) - 1);
          if (movingAny) sfx.step();

          await animateFrame(360, (t) => {
            const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            moves.forEach((m, idx) => {
              const p = m.path || [];
              if (step < p.length - 1) {
                const a = NODE_BY_ID[p[step]];
                const b = NODE_BY_ID[p[step + 1]];
                if (a && b) {
                  const x = a.x + (b.x - a.x) * ease;
                  const y = a.y + (b.y - a.y) * ease;
                  base.studentPos[m.id] = {
                    ...base.studentPos[m.id],
                    x,
                    y,
                    nodeId: t >= 0.5 ? b.id : a.id
                  };
                  activeTrails[idx].points[step + 1] = { x, y };
                }
              }
            });
            redraw({ activeTrails, revealedNoiseTokens: [] });
          });

          // Show events triggered on this exact step (e.g., mid-path guard bump)
          const stepBanners = [];
          for (const m of moves) {
            for (const ev of m.events || []) {
              if (ev.stepIndex === step + 1 && step + 1 < (m.path?.length || 1) - 1) {
                const nd = NODE_BY_ID[m.path[ev.stepIndex]];
                if (nd) stepBanners.push({ x: nd.x, y: nd.y, text: ev.text, type: ev.type });
              }
            }
          }
          if (stepBanners.length > 0 && !cancelled) {
            sfx.alert();
            redraw({ activeTrails, revealedNoiseTokens: [], eventBanners: stepBanners });
            await sleep(500);
          }
        }

        if (cancelled) return;

        // End of student turn: apply final flags (key/wish/caught/escaped) & show milestone banners + noise tokens!
        const endBanners = [];
        let hasWinBanner = false;
        let hasAlertBanner = false;
        for (const m of moves) {
          const endId = m.path?.[m.path.length - 1];
          const endNd = NODE_BY_ID[endId];
          if (endNd && base.studentPos[m.id]) {
            base.studentPos[m.id] = {
              x: endNd.x,
              y: endNd.y,
              nodeId: endId,
              hasKey: m.hasKey,
              hasWish: m.hasWish,
              caught: m.caught,
              visible: m.visible,
              escaped: m.escaped
            };
          }
          for (const ev of m.events || []) {
            if (ev.stepIndex === (m.path?.length || 1) - 1) {
              const nd = NODE_BY_ID[endId];
              if (nd) {
                endBanners.push({ x: nd.x, y: nd.y, text: ev.text, type: ev.type });
                if (ev.type === 'win') hasWinBanner = true;
                else if (ev.type === 'captured' || ev.type === 'spotted') hasAlertBanner = true;
              }
            }
          }
        }
        if (hasWinBanner) sfx.win();
        else if (hasAlertBanner) sfx.alert();
        else if (frame.noiseTokens?.length) sfx.noise();

        redraw({
          activeTrails,
          revealedNoiseTokens: frame.noiseTokens || [],
          eventBanners: endBanners
        });
        await sleep(endBanners.length > 0 ? 900 : 420);
      } else if (frame.type === 'guard_turn') {
        const activeTrails = [];
        const revealedNoise = [];
        for (const g of frame.guards || []) {
          if (cancelled) return;
          const p0 = NODE_BY_ID[g.path?.[0]];
          const tr = { color: g.color, points: p0 ? [{ x: p0.x, y: p0.y }] : [], width: 10, opacity: 0.92 };
          activeTrails.push(tr);

          updateFullReplayUi(`🎬 ${frame.label}：${g.name} 移動中…`);
          redraw({ activeTrails, activeGuardId: g.id, revealedNoiseTokens: revealedNoise });

          for (let i = 0; i < (g.path?.length || 1) - 1; i++) {
            if (cancelled) return;
            const a = NODE_BY_ID[g.path[i]];
            const b = NODE_BY_ID[g.path[i + 1]];
            if (!a || !b) continue;
            const angle = Math.round((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI);
            sfx.step();
            await animateFrame(300, (t) => {
              const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
              const x = a.x + (b.x - a.x) * ease;
              const y = a.y + (b.y - a.y) * ease;
              base.guardPos[g.id] = { x, y, angle, nodeId: t >= 0.5 ? b.id : a.id };
              tr.points[i + 1] = { x, y };
              redraw({ activeTrails, activeGuardId: g.id, revealedNoiseTokens: revealedNoise });
            });

            const stepEv = (g.events || []).find((ev) => ev.stepIndex === i + 1);
            if (stepEv && !cancelled) {
              sfx.alert();
              redraw({
                activeTrails,
                activeGuardId: g.id,
                revealedNoiseTokens: revealedNoise,
                eventBanners: [{ x: b.x, y: b.y, text: stepEv.text, type: stepEv.type }]
              });
              await sleep(540);
            }
          }

          if (cancelled) return;
          const endPos = base.guardPos[g.id];
          if (!g.ranThisTurn && g.listenRoll && endPos) {
            const heardCount = (g.heardTokens || []).length;
            const label =
              heardCount > 0
                ? `👂 聆聽骰 ${g.listenRoll.total} 格 → 聽到 ${heardCount} 聲！`
                : `👂 聆聽骰 ${g.listenRoll.total} 格（無聲）`;
            let tokensAdded = false;
            await animateFrame(700, (t) => {
              if (t >= 0.4 && !tokensAdded && heardCount > 0) {
                tokensAdded = true;
                for (const tk of g.heardTokens) revealedNoise.push(tk);
                sfx.noise();
              }
              redraw({
                activeTrails,
                activeGuardId: g.id,
                revealedNoiseTokens: revealedNoise,
                hearingPulse: {
                  x: endPos.x,
                  y: endPos.y,
                  radius: 40 + t * 220,
                  progress: t,
                  label,
                  heardCount
                }
              });
            });
          }
        }
        // Apply updated student snapshots after guard turn
        for (const snap of frame.studentSnapshots || []) {
          if (base.studentPos[snap.id]) {
            base.studentPos[snap.id].hasKey = snap.hasKey;
            base.studentPos[snap.id].hasWish = snap.hasWish;
            base.studentPos[snap.id].caught = snap.caught;
            base.studentPos[snap.id].visible = snap.visible;
          }
        }
        redraw({ activeTrails, revealedNoiseTokens: revealedNoise });
        await sleep(280);
      }
    }

    if (!cancelled) {
      client.fullReplay.playing = false;
      renderFullReplayStaticAt(frames.length);
    }
  };

  run();
}

function startFullMatchReplay() {
  const mr = client.state?.matchReplay;
  if (!mr || !mr.frames?.length) {
    showToast('目前沒有可播放的全場回放紀錄', 'info');
    return;
  }
  stopReplayAnimation();
  client.dismissedGameOver = true;
  $('gameover-modal').classList.add('hidden');
  renderer.resetZoom();
  client.fullReplay.active = true;
  client.fullReplay.frameIdx = 0;
  playFullReplayFrom(0);
}

// ========================
// Lobby Rendering
// ========================
function renderLobby() {
  const s = client.state;
  $('lobby-room-code').textContent = s.roomCode;
  $('lobby-player-count').textContent = `(${s.players.length}/8)`;

  const me = s.players.find((p) => p.id === s.selfId);
  const isHost = s.hostPlayerId === s.selfId;

  // Patrol mode toggle (Free vs Official Path Cards)
  document.querySelectorAll('#patrol-mode-selector .mode-btn').forEach((btn) => {
    const active = btn.dataset.patrolMode === (s.guardPatrolMode || 'free');
    btn.classList.toggle('active', active);
    btn.disabled = !isHost;
  });
  $('patrol-mode-hint').textContent = isHost ? '點擊切換本局規則' : '由房主決定本局規則';

  document.querySelectorAll('#role-selector .role-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.role === (me?.preferredRole || 'auto'));
  });

  const roleNames = { auto: '隨機', student: '學生 🌙', guard: '宿管 🔦' };
  const listEl = $('lobby-player-list');
  listEl.innerHTML = '';
  for (const p of s.players) {
    const li = document.createElement('li');
    li.className = 'player-item';
    const hostControlsHtml = isHost
      ? `<div class="host-role-pills">
          <button class="mini-role-btn ${p.preferredRole === 'auto' ? 'active' : ''}" data-assign-id="${p.id}" data-assign-role="auto" title="隨機">🎲</button>
          <button class="mini-role-btn ${p.preferredRole === 'student' ? 'active-student' : ''}" data-assign-id="${p.id}" data-assign-role="student">🌙學生</button>
          <button class="mini-role-btn ${p.preferredRole === 'guard' ? 'active-guard' : ''}" data-assign-id="${p.id}" data-assign-role="guard">🔦宿管</button>
          ${p.isBot ? `<button class="btn btn-ghost btn-xs" data-remove-bot="${p.id}">✕</button>` : ''}
        </div>`
      : `<div style="display:flex;align-items:center;gap:6px;">
          <span class="tag tag-role">${roleNames[p.preferredRole] || '隨機'}</span>
        </div>`;

    li.innerHTML = `
      <div class="player-item-left">
        <span>${escapeHtml(p.name)}${p.id === s.selfId ? ' (你)' : ''}</span>
        ${p.isHost ? '<span class="tag tag-host">房主</span>' : ''}
        ${p.isBot ? '<span class="tag tag-bot">電腦</span>' : ''}
      </div>
      ${hostControlsHtml}
    `;
    listEl.appendChild(li);
  }

  listEl.querySelectorAll('[data-assign-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      send({
        type: 'host_assign_role',
        targetPlayerId: btn.dataset.assignId,
        role: btn.dataset.assignRole
      });
    });
  });

  listEl.querySelectorAll('[data-remove-bot]').forEach((btn) => {
    btn.addEventListener('click', () => send({ type: 'remove_bot', botId: btn.dataset.removeBot }));
  });

  const remainingSlots = Math.max(0, 8 - s.players.length);
  $('btn-host-randomize').classList.toggle('hidden', !isHost || s.players.length < 2);
  $('host-assign-hint').classList.toggle('hidden', !isHost);
  $('host-bot-controls').classList.toggle('hidden', !isHost || remainingSlots === 0);
  $('btn-fill-bots').textContent = `🤖 一鍵補滿電腦 (+${remainingSlots})`;
  $('btn-start-game').classList.toggle('hidden', !isHost);
  $('lobby-wait-msg').classList.toggle('hidden', isHost);
  $('btn-start-game').disabled = s.players.length < 2;
}

// ========================
// Mission Card Modal (Student)
// ========================
function openMissionModal(selfStudent) {
  if (!selfStudent) return;
  const keyObj = KEY_BY_ID[selfStudent.keyId];
  const wishObj = WISH_BY_ID[selfStudent.wishId];
  const dormLabel = NODE_BY_ID[selfStudent.dormNodeId]?.label || '寢室';

  $('mission-modal-body').innerHTML = `
    <div class="mission-card-hero">
      <div class="mission-step-box ${selfStudent.hasKey ? 'completed' : 'active'}">
        <div class="mission-step-num">①</div>
        <div class="mission-step-content">
          <div class="mission-step-title">
            <span class="key-swatch" style="background:${keyObj?.color || '#eab308'}">🔑</span>
            取得你的專屬「${keyObj?.name || '鑰匙'}」
          </div>
          <div class="mission-step-desc">
            地點：<strong>${keyObj?.locationName || ''}</strong>（須剛好停在該格結束移動）<br/>
            ${selfStudent.hasKey ? '<span style="color:#34d399;font-weight:800;">✅ 已取得！你現在可自由通行所有上鎖門 🔒</span>' : '⚠️ 取得前不可通行上鎖門 🔒，也不可拾取別人的顏色鑰匙'}
          </div>
        </div>
      </div>

      <div class="mission-step-box ${selfStudent.hasWish ? 'completed' : selfStudent.hasKey ? 'active' : ''}">
        <div class="mission-step-num">②</div>
        <div class="mission-step-content">
          <div class="mission-step-title">
            <span class="wish-emoji">${wishObj?.icon || '★'}</span>
            取得違禁品「${wishObj?.itemName || ''}」
          </div>
          <div class="mission-step-desc">
            地點：<strong>${wishObj?.roomName || ''}</strong>（須先有鑰匙並停在該格結束移動）<br/>
            ${selfStudent.hasWish ? '<span style="color:#34d399;font-weight:800;">✅ 違禁品到手！趕快溜回寢室！</span>' : '若拿完後被宿管抓到，違禁品會被沒收須重新來拿'}
          </div>
        </div>
      </div>

      <div class="mission-step-box ${selfStudent.hasKey && selfStudent.hasWish ? 'active' : ''}">
        <div class="mission-step-num">③</div>
        <div class="mission-step-content">
          <div class="mission-step-title">🏠 安全返回「${dormLabel}」</div>
          <div class="mission-step-desc">帶著鑰匙與違禁品停回自己的寢室即立刻獲勝！（在自己寢室內不會被抓）</div>
        </div>
      </div>
    </div>
    <button id="btn-mission-ok" class="btn btn-primary btn-lg" style="margin-top:12px;">明白了，開始潛行！</button>
  `;
  $('mission-modal').classList.remove('hidden');
  $('btn-mission-ok')?.addEventListener('click', () => $('mission-modal').classList.add('hidden'));
}

// ========================
// Game Rendering
// ========================
function renderGame() {
  const s = client.state;
  const selfStudent = s.students?.find((st) => st.id === s.selfId);

  $('hud-round').textContent = `R${s.round}/${s.maxRounds}`;
  const phaseEl = $('hud-phase');
  if (s.phase === 'student_turn') {
    const sub = s.round === 1 ? ` (${s.studentSubTurn}/2)` : '';
    phaseEl.textContent = `🌙 學生潛行${sub}`;
    phaseEl.classList.remove('guard-phase');
  } else if (s.phase === 'guard_turn') {
    phaseEl.textContent = '🔦 宿管巡邏';
    phaseEl.classList.add('guard-phase');
  } else {
    phaseEl.textContent = '🏆 戰局結束';
    phaseEl.classList.remove('guard-phase');
  }
  $('hud-score').textContent = `🚨 ${s.guardCaptureScore}/${s.guardCaptureTarget}`;

  renderStatusBanner(s, selfStudent);

  const hasAnyReplay = (s.phase === 'finished' && s.matchReplay?.frames?.length > 0) || Boolean(s.lastGuardReplay);
  $('btn-replay-guard').classList.toggle('hidden', !hasAnyReplay);
  $('btn-replay-guard').title = s.phase === 'finished' ? '全場全員軌跡回放' : '重播上輪宿管巡邏';

  const auraBtn = $('btn-toggle-auras');
  if (auraBtn) {
    const showAuraCtrl = s.selfTeam === 'student' && s.phase !== 'finished';
    auraBtn.classList.toggle('hidden', !showAuraCtrl);
    auraBtn.classList.toggle('active', client.showSoundAuras);
  }

  const interaction = computeMapInteraction(s, selfStudent);
  renderer.render(s, interaction, client.replayOverlay);

  renderGuardRoutePanel(s);
  renderActionDock(s, selfStudent);
  renderLogs(s);
  renderPlayerStatus(s);
  renderChat();

  const showOver = s.phase === 'finished' && !client.dismissedGameOver;
  $('gameover-modal').classList.toggle('hidden', !showOver);
  if (s.phase === 'finished' && s.winner) {
    $('gameover-badge').textContent = s.winner.team === 'student' ? '🎉' : '🔦';
    $('gameover-title').textContent = s.winner.team === 'student' ? '偷溜學生大獲全勝！' : '宿管陣營成功守住宵禁！';
    $('gameover-reason').textContent = s.winner.reason;
    $('btn-back-lobby').classList.toggle('hidden', s.hostPlayerId !== s.selfId);

    $('gameover-summary').innerHTML = renderGameOverSummary(s);
  }
}

function getGuardPerformanceTag(stats, isMvp) {
  if (isMvp) return { label: '👑 本場MVP', cls: 'mvp' };
  if (stats.captures >= 2) return { label: '🚨 頭號捕手', cls: 'capture' };
  if (stats.spots >= 2) return { label: '👁️ 鷹眼哨兵', cls: 'spot' };
  if (stats.noisesHeard >= 2) return { label: '👂 順風耳', cls: 'hear' };
  if (stats.runTurns > stats.walkTurns) return { label: '🏃 疾風追擊', cls: 'run' };
  return { label: '🛡️ 穩健巡邏', cls: 'steady' };
}

function renderGameOverSummary(s) {
  const guards = s.guards || [];
  const scores = guards.map((g) => {
    const st = g.stats || {};
    return (st.captures || 0) * 10 + (st.spots || 0) * 4 + (st.noisesHeard || 0) * 2 + (st.routesCompleted || 0) * 2;
  });
  const maxScore = Math.max(0, ...scores);
  const topCount = maxScore > 0 ? scores.filter((v) => v === maxScore).length : 0;

  const guardCardsHtml = guards
    .map((g, idx) => {
      const st = g.stats || {
        captures: 0,
        spots: 0,
        noisesHeard: 0,
        totalSteps: 0,
        walkTurns: 0,
        runTurns: 0,
        listenRolls: 0,
        listenSum: 0,
        routesCompleted: 0
      };
      const isMvp = maxScore > 0 && topCount === 1 && scores[idx] === maxScore;
      const tag = getGuardPerformanceTag(st, isMvp);
      const ctrlName = g.controllerName || s.players?.find((p) => p.id === g.controllerId)?.name || '未知';
      const avgListen = st.listenRolls > 0 ? `均骰 ${(st.listenSum / st.listenRolls).toFixed(1)}` : '未聽聲';
      const turnSummary = `步${st.walkTurns}/跑${st.runTurns}回`;
      const blessText = g.blessing
        ? `${g.blessing.icon} ${escapeHtml(g.blessing.name)}（${g.blessing.used ? '已用' : '未用'}）`
        : '無祝福卡';
      const routeText = s.guardPatrolMode === 'path_cards' ? `｜🗺️ 完成 ${st.routesCompleted} 路線` : '';

      return `
        <div class="guard-report-card${isMvp ? ' is-mvp' : ''}" style="--guard-accent:${g.color}">
          <div class="guard-report-head">
            <img class="guard-report-avatar" src="${g.avatar}" alt="${escapeHtml(g.name)}" />
            <div class="guard-report-identity">
              <div class="guard-report-name">${escapeHtml(g.name)}</div>
              <div class="guard-report-ctrl">操控：${escapeHtml(ctrlName)}</div>
            </div>
            <span class="guard-report-tag tag-${tag.cls}">${tag.label}</span>
          </div>
          <div class="guard-report-stats">
            <div class="stat-cell">
              <span class="stat-label">🚨 抓捕</span>
              <strong class="stat-val">${st.captures} 次</strong>
            </div>
            <div class="stat-cell">
              <span class="stat-label">🔦 發現</span>
              <strong class="stat-val">${st.spots} 次</strong>
            </div>
            <div class="stat-cell">
              <span class="stat-label">👂 聽聲</span>
              <strong class="stat-val">${st.noisesHeard} 聲</strong>
              <span class="stat-sub">${avgListen}</span>
            </div>
            <div class="stat-cell">
              <span class="stat-label">👣 移動</span>
              <strong class="stat-val">${st.totalSteps} 步</strong>
              <span class="stat-sub">${turnSummary}</span>
            </div>
          </div>
          <div class="guard-report-foot">${blessText}${routeText}</div>
        </div>
      `;
    })
    .join('');

  const winnerIds = new Set((s.winner?.winners || []).map((w) => w.id));
  const studentRowsHtml = (s.students || [])
    .map((st) => {
      const k = KEY_BY_ID[st.keyId];
      const w = WISH_BY_ID[st.wishId];
      const pos = NODE_BY_ID[st.nodeId]?.label || '?';
      const isWinner = s.winner?.team === 'student' && winnerIds.has(st.id);
      return `<div class="student-report-row${isWinner ? ' is-winner' : ''}">
        <div>
          ${isWinner ? '🏆 ' : ''}<strong style="color:${st.color}">${escapeHtml(st.name)}</strong>（${pos}）
        </div>
        <div class="student-report-meta">
          <span style="color:${k?.color || '#fff'}">${k?.name || '鑰匙'}</span> ${st.hasKey ? '✅' : '❌'}
          ｜${w?.icon || ''}${w?.itemName || '違禁品'} ${st.hasWish ? '✅' : '❌'}
          ｜被抓 ${st.timesCaught} 次
        </div>
      </div>`;
    })
    .join('');

  return `
    <div class="gameover-section">
      <div class="gameover-section-title">🔦 宿管雙人成果表（總教官 vs 值班舍監）</div>
      <div class="guard-report-grid">${guardCardsHtml}</div>
    </div>
    <div class="gameover-section">
      <div class="gameover-section-title">🌙 偷溜學生任務結算</div>
      <div class="student-report-list">${studentRowsHtml}</div>
    </div>
  `;
}

function renderStatusBanner(s, selfStudent) {
  const banner = $('status-banner');
  if (s.selfTeam === 'student' && selfStudent) {
    const keyObj = KEY_BY_ID[selfStudent.keyId];
    const wishObj = WISH_BY_ID[selfStudent.wishId];
    const dormLabel = NODE_BY_ID[selfStudent.dormNodeId]?.label || '寢室';

    const step1Cls = selfStudent.hasKey ? 'done' : 'current';
    const step2Cls = selfStudent.hasWish ? 'done' : selfStudent.hasKey ? 'current' : '';
    const step3Cls = selfStudent.hasKey && selfStudent.hasWish ? 'current' : '';

    banner.innerHTML = `
      <div class="mission-steps">
        <span class="m-step ${step1Cls}" style="${!selfStudent.hasKey ? `border-color:${keyObj?.color};` : ''}">
          <i class="key-dot" style="background:${keyObj?.color || '#eab308'}"></i>
          ${keyObj?.name || '鑰匙'}(${keyObj?.locationName || ''})
        </span>
        <span class="arrow-sep">→</span>
        <span class="m-step ${step2Cls}">${wishObj?.icon || '★'} ${wishObj?.roomName || ''}・${wishObj?.itemName || ''}</span>
        <span class="arrow-sep">→</span>
        <span class="m-step ${step3Cls}">🏠 回${dormLabel}</span>
      </div>
      <button id="btn-open-mission-card" class="btn btn-outline btn-xs">🃏 任務卡</button>
    `;
    $('btn-open-mission-card')?.addEventListener('click', () => openMissionModal(selfStudent));
  } else if (s.selfTeam === 'guard') {
    const submittedCount = s.students.filter((st) => st.submitted).length;
    const msg =
      s.phase === 'student_turn'
        ? `⏳ 等待偷溜學生潛行（已鎖定 ${submittedCount}/${s.students.length}）`
        : '🔦 輪到宿管巡邏！點擊格子移動，手電筒箭頭顯示面向方位！';

    const stepChips = (s.students || [])
      .map((st) => {
        let info = '尚未移動';
        let chipCls = '';
        if (st.lastSteps !== null && st.lastSteps !== undefined) {
          const mod = st.lastNoiseMod ?? 0;
          const modStr = mod >= 0 ? `+${mod}` : `${mod}`;
          info = `${st.lastSteps}步(噪音${modStr})`;
          if (st.caught) chipCls = ' chip-caught';
          else if (st.lastSteps >= 5) chipCls = ' chip-run';
          else if (st.lastSteps === 0) chipCls = ' chip-still';
        }
        return `<span class="step-chip${chipCls}"><i class="s-dot" style="background:${st.color}"></i><strong>${escapeHtml(st.name)}</strong> ${info}${st.caught ? '🚨' : ''}</span>`;
      })
      .join('');

    banner.innerHTML = `
      <div class="guard-banner-wrap">
        <div class="guard-banner-top">
          <span>${msg}</span>
          <span>🎯 抓捕目標 ${s.guardCaptureTarget} 次</span>
        </div>
        <div class="guard-step-intel">
          <span class="step-intel-label">👣 學生上回步數：</span>
          ${stepChips}
        </div>
      </div>
    `;
  } else {
    banner.innerHTML = `<span>🌙 午夜宵禁大作戰</span>`;
  }
}

function computeMapInteraction(s, selfStudent) {
  const interaction = {
    plannedPath: [],
    reachablePrimary: {},
    reachableSecondary: {},
    fakeNoiseTargets: new Set(),
    selectedFakeNoiseNodeId: client.selectedFakeNodeId,
    activeGuardId: client.activeGuardId,
    previewRoute: client.previewPathCard,
    studentNoiseAura: null,
    guardListenAuras: []
  };

  let auraOriginNodeId = null;
  let auraNoiseMod = -3;

  if (s.phase === 'student_turn' && selfStudent && !selfStudent.submitted) {
    const hasExtraStep = client.useBlessing && selfStudent.blessing?.id === 'extra_step';
    const maxSteps = hasExtraStep ? 6 : 5;
    const currentPath = client.plannedPath.length > 0 ? client.plannedPath : [selfStudent.nodeId];
    const endNode = currentPath[currentPath.length - 1];
    const remSteps = maxSteps - (currentPath.length - 1);

    interaction.plannedPath = currentPath;

    const plannedSteps = currentPath.length - 1;
    const plannedSpeed = getSpeedForSteps(plannedSteps, hasExtraStep);
    const extraQuiet = client.useBlessing && selfStudent.blessing?.id === 'quiet_shift' ? -1 : 0;
    auraOriginNodeId = endNode;
    auraNoiseMod = (plannedSpeed?.noiseMod ?? -3) + extraQuiet;

    if (client.useBlessing && selfStudent.blessing?.id === 'fake_noise') {
      const targets = new Set();
      for (const g of s.guards) {
        for (const adj of ADJACENCY[g.nodeId] || []) {
          targets.add(adj.to);
        }
      }
      interaction.fakeNoiseTargets = targets;
    } else if (remSteps > 0) {
      interaction.reachablePrimary = getReachableNodes(endNode, remSteps, selfStudent.hasKey);
    }
  } else if (selfStudent) {
    auraOriginNodeId = selfStudent.nodeId;
    auraNoiseMod = selfStudent.lastNoiseMod ?? -3;
  } else if (s.phase === 'guard_turn' && s.selfTeam === 'guard') {
    const activeGuard = s.guards.find(
      (g) => g.id === client.activeGuardId && g.controllerId === s.selfId && !g.finishedTurn
    );
    if (activeGuard && activeGuard.legalMoves) {
      interaction.reachablePrimary = activeGuard.legalMoves.walk || {};
      interaction.reachableSecondary = activeGuard.legalMoves.run || {};
    }
  }

  // Compute Student Noise Aura & Guard Listening Auras (visible to students when toggled ON!)
  if (selfStudent && client.showSoundAuras && s.phase !== 'finished' && auraOriginNodeId) {
    const maxNoiseDist = Math.max(0, 6 + auraNoiseMod);
    const minNoiseDist = Math.max(0, 1 + auraNoiseMod);
    const noiseNodes = maxNoiseDist > 0 ? getReachableNodes(auraOriginNodeId, maxNoiseDist, true) : {};

    const guardRisks = [];
    for (const g of s.guards || []) {
      const gDist = noiseNodes[g.nodeId];
      if (gDist > 0 && gDist <= maxNoiseDist) {
        const minDieNeeded = Math.max(1, gDist - auraNoiseMod);
        const chancePct = Math.min(100, Math.max(0, Math.round(((7 - minDieNeeded) / 6) * 100)));
        if (chancePct > 0) {
          guardRisks.push({
            guardId: g.id,
            guardName: g.name,
            guardNodeId: g.nodeId,
            dist: gDist,
            chancePct
          });
        }
      }
    }

    interaction.studentNoiseAura = {
      originNodeId: auraOriginNodeId,
      maxDist: maxNoiseDist,
      minDist: minNoiseDist,
      noiseMod: auraNoiseMod,
      nodes: noiseNodes,
      guardRisks
    };

    // Guard Listening Auras relative to this student's current/planned noise modifier!
    for (const g of s.guards || []) {
      const listenNodes = maxNoiseDist > 0 ? getReachableNodes(g.nodeId, maxNoiseDist, true) : {};
      const distToStudent = listenNodes[auraOriginNodeId];
      interaction.guardListenAuras.push({
        guardId: g.id,
        guardName: g.name,
        color: g.color,
        nodeId: g.nodeId,
        maxDist: maxNoiseDist,
        nodes: listenNodes,
        disabledByRun: s.phase === 'guard_turn' && Boolean(g.ranThisTurn),
        hitsStudent: Boolean(distToStudent && distToStudent > 0)
      });
    }
  }

  return interaction;
}

/**
 * 宿管左上角常駐「目前巡邏路線圖」參考小卡（官方路徑卡模式專用）
 */
function renderGuardRoutePanel(s) {
  const panel = $('guard-route-panel');
  if (!panel) return;

  const show = s.guardPatrolMode === 'path_cards' && s.selfTeam === 'guard' && s.phase !== 'lobby' && s.phase !== 'finished';
  panel.classList.toggle('hidden', !show);
  if (!show) return;

  const myGuards = s.guards.filter((g) => g.controllerId === s.selfId);
  const g = myGuards.find((x) => x.id === client.activeGuardId) || myGuards[0] || s.guards[0];
  if (!g) return;

  const routeNodes = g.activeRouteNodes || [];
  const hasRoute = routeNodes.length >= 2;
  const currIdx = hasRoute ? routeNodes.indexOf(g.nodeId) : -1;
  const remStepsToEnd = hasRoute && currIdx >= 0 ? routeNodes.length - 1 - currIdx : hasRoute ? routeNodes.length - 1 : 0;

  if (client.routePanelCollapsed) {
    panel.classList.add('collapsed');
    panel.innerHTML = `
      <button id="btn-toggle-route-panel" class="route-panel-toggle-only">
        <span class="path-dot" style="background:${g.activeRouteColor || g.color};"></span>
        🗺️ ${g.name}路線圖 ▾
      </button>
    `;
    $('btn-toggle-route-panel')?.addEventListener('click', () => {
      client.routePanelCollapsed = false;
      renderGuardRoutePanel(s);
    });
    return;
  }

  panel.classList.remove('collapsed');

  const miniSvg = buildRouteMiniMapSvg({
    routeNodes,
    currentNodeId: g.nodeId,
    color: g.activeRouteColor || g.color,
    width: 164,
    height: 122
  });

  let statusLine = '';
  let breadcrumbHtml = '';
  if (!hasRoute) {
    statusLine = g.needsPathCard ? '請於下方選取新路線卡' : '尚未指定固定路線';
  } else if (g.chaseUnlocked) {
    statusLine = '🔓 已發現線索・可自由追捕';
  } else if (g.returningToRoute) {
    statusLine = '↩ 請沿最短路徑返回原路線';
  } else {
    const endLbl = NODE_BY_ID[routeNodes[routeNodes.length - 1]]?.label || '';
    statusLine = `剩 ${remStepsToEnd} 步 → ⬡ ${endLbl}`;
  }

  if (hasRoute) {
    const startSlice = currIdx >= 0 ? currIdx : 0;
    const upcoming = routeNodes.slice(startSlice, startSlice + 5);
    const tail = startSlice + 5 < routeNodes.length ? ' → …' : '';
    breadcrumbHtml = `<div class="route-breadcrumbs">${upcoming
      .map((nid, idx) => {
        const lbl = NODE_BY_ID[nid]?.label || nid;
        const isHere = nid === g.nodeId;
        const isEnd = nid === routeNodes[routeNodes.length - 1];
        return `<span class="rb-node ${isHere ? 'here' : isEnd ? 'end' : ''}">${isHere ? '📍' : isEnd ? '⬡' : ''}${escapeHtml(lbl)}</span>`;
      })
      .join('<span class="rb-arrow">›</span>')}${tail}</div>`;
  }

  const switchBtnHtml =
    myGuards.length > 1
      ? `<button id="btn-route-switch-guard" class="route-mini-btn" title="切換另一位宿管">⇄</button>`
      : '';

  panel.innerHTML = `
    <div class="route-panel-header">
      <div class="route-panel-title">
        <span class="path-dot" style="background:${g.activeRouteColor || g.color};"></span>
        <span>${g.name}｜${escapeHtml(g.activeRouteName || '待抽路徑卡')}</span>
      </div>
      <div style="display:flex;gap:4px;">
        ${switchBtnHtml}
        <button id="btn-toggle-route-panel" class="route-mini-btn" title="收合路線圖">▴</button>
      </div>
    </div>
    <div class="route-panel-map">${miniSvg}</div>
    <div class="route-panel-status">${statusLine}</div>
    ${breadcrumbHtml}
  `;

  $('btn-toggle-route-panel')?.addEventListener('click', () => {
    client.routePanelCollapsed = true;
    renderGuardRoutePanel(s);
  });
  $('btn-route-switch-guard')?.addEventListener('click', () => {
    const other = myGuards.find((x) => x.id !== g.id);
    if (other) {
      client.activeGuardId = other.id;
      client.previewPathCard = null;
      renderGame();
    }
  });
}

function renderActionDock(s, selfStudent) {
  const dock = $('action-dock');

  if (s.phase === 'finished') {
    dock.innerHTML = `
      <div class="dock-row">
        <div class="dock-info">🏆 遊戲結束：${escapeHtml(s.winner?.reason || '')}</div>
      </div>
      <div class="dock-actions">
        ${s.matchReplay?.frames?.length ? '<button id="dock-full-replay" class="btn btn-amber btn-grow">🎬 全場回放</button>' : ''}
        <button id="dock-show-result" class="btn btn-secondary btn-grow">查看結算</button>
        ${s.hostPlayerId === s.selfId ? '<button id="dock-reset-lobby" class="btn btn-primary btn-grow">回到大廳再玩一局</button>' : ''}
      </div>
    `;
    $('dock-full-replay')?.addEventListener('click', () => startFullMatchReplay());
    $('dock-show-result')?.addEventListener('click', () => {
      stopReplayAnimation();
      client.dismissedGameOver = false;
      renderGame();
    });
    $('dock-reset-lobby')?.addEventListener('click', () => send({ type: 'reset_lobby' }));
    return;
  }

  // Student Action Dock
  if (s.selfTeam === 'student' && selfStudent) {
    if (s.phase === 'guard_turn') {
      const noiseInfo = selfStudent.lastNoiseRoll
        ? `🎲 階段 1c 噪音：擲出 ${selfStudent.lastNoiseRoll.die} + (${selfStudent.lastNoiseRoll.mod >= 0 ? '+' : ''}${selfStudent.lastNoiseRoll.mod}) = ${selfStudent.lastNoiseRoll.total}${selfStudent.lastNoiseRoll.heard ? '（⚠️ 被宿管聽見！）' : '（安全無聲）'}`
        : '🤫 保持低調，觀察總教官與值班舍監的巡邏方向…';
      dock.innerHTML = `
        <div class="dock-row">
          <div class="dock-info">🔦 宿管正在巡邏中…${selfStudent.caught ? '（🚨 被抓回房中）' : ''}</div>
        </div>
        <div class="dock-sub">${noiseInfo}</div>
      `;
      return;
    }

    if (selfStudent.submitted) {
      const doneCount = s.students.filter((st) => st.submitted).length;
      dock.innerHTML = `
        <div class="dock-row">
          <div class="dock-info">✅ 已鎖定本回合行動！等待其他同學（${doneCount}/${s.students.length}）</div>
        </div>
        <div class="dock-sub">所有人鎖定後同步移動、翻開移動卡並進行階段 1c 噪音擲骰。</div>
      `;
      return;
    }

    const hasExtraStep = client.useBlessing && selfStudent.blessing?.id === 'extra_step';
    const maxSteps = hasExtraStep ? 6 : 5;
    const steps = Math.max(0, client.plannedPath.length - 1);
    const speed = getSpeedForSteps(steps, hasExtraStep);
    const extraQuiet = client.useBlessing && selfStudent.blessing?.id === 'quiet_shift' ? -1 : 0;
    const finalMod = (speed?.noiseMod ?? 0) + extraQuiet;
    const modStr = finalMod >= 0 ? `+${finalMod}` : `${finalMod}`;
    const endLabel = NODE_BY_ID[client.plannedPath[client.plannedPath.length - 1]]?.label || '';

    const caughtBanner =
      selfStudent.caught && selfStudent.visible
        ? `<div class="caught-alert">🚨 你在宿管視線內已被抓到！本回合須步行（3–4 格）沿最短路徑往自己寢室走（離開宿管視線就會解除！）。</div>`
        : '';

    const bless = selfStudent.blessing;
    const blessHtml =
      bless && !selfStudent.caught
        ? `<div class="card-strip">
            <button id="btn-student-blessing" class="item-chip ${client.useBlessing ? 'selected' : ''} ${bless.used ? 'used' : ''}" ${bless.used ? 'disabled' : ''}>
              ${bless.icon} 祝福卡：${escapeHtml(bless.name)}
            </button>
            <span class="dock-sub" style="align-self:center;">${escapeHtml(bless.desc)}</span>
          </div>`
        : '';

    const fakeHint =
      client.useBlessing && bless?.id === 'fake_noise'
        ? `<div class="dock-sub" style="color:#fde047;">🪙 請點擊地圖上「宿管身旁黃色圓圈」放置假噪音${client.selectedFakeNodeId ? `（已選：${NODE_BY_ID[client.selectedFakeNodeId]?.label}）` : ''}</div>`
        : '';

    dock.innerHTML = `
      ${caughtBanner}
      <div class="dock-row">
        <div class="dock-info">📍 ${endLabel}｜${speed?.name || ''}（${steps}/${maxSteps} 步｜噪音 ${modStr}）</div>
      </div>
      ${fakeHint}
      ${blessHtml}
      <div class="dock-actions">
        <button id="btn-undo-step" class="btn btn-secondary btn-sm" ${steps === 0 ? 'disabled' : ''}>↩ 退一步</button>
        <button id="btn-clear-path" class="btn btn-secondary btn-sm" ${steps === 0 ? 'disabled' : ''}>重選</button>
        <button id="btn-confirm-student" class="btn btn-emerald btn-grow">✓ 鎖定移動</button>
      </div>
    `;

    $('btn-student-blessing')?.addEventListener('click', () => {
      client.useBlessing = !client.useBlessing;
      client.selectedFakeGuardId = null;
      client.selectedFakeNodeId = null;
      if (!client.useBlessing && client.plannedPath.length > 6) {
        client.plannedPath = client.plannedPath.slice(0, 6);
      }
      renderGame();
    });

    $('btn-undo-step')?.addEventListener('click', () => {
      if (client.plannedPath.length > 1) {
        client.plannedPath.pop();
        sfx.step();
        renderGame();
      }
    });

    $('btn-clear-path')?.addEventListener('click', () => {
      client.plannedPath = [selfStudent.nodeId];
      renderGame();
    });

    $('btn-confirm-student')?.addEventListener('click', () => {
      if (client.useBlessing && selfStudent.blessing?.id === 'fake_noise' && !client.selectedFakeNodeId) {
        showToast('請先點選宿管身旁黃色圓圈放置假噪音！', 'error');
        return;
      }
      send({
        type: 'student_move',
        payload: {
          path: client.plannedPath,
          useBlessing: client.useBlessing,
          fakeNoiseGuardId: client.selectedFakeGuardId,
          fakeNoiseNodeId: client.selectedFakeNodeId
        }
      });
      sfx.step();
    });
    return;
  }

  // Guard Action Dock (with Character Portraits!)
  if (s.selfTeam === 'guard') {
    if (s.phase === 'student_turn') {
      const doneCount = s.students.filter((st) => st.submitted).length;
      dock.innerHTML = `
        <div class="dock-row">
          <div class="dock-info">🌙 偷溜學生正在規劃潛行路線（${doneCount}/${s.students.length} 已鎖定）</div>
        </div>
        <div class="dock-sub">輪到宿管時，每位須走 3–4 步（步行可擲骰聆聽 👂）或 5–6 步（奔跑追捕 🏃，聽不到聲音）。</div>
      `;
      return;
    }

    const myGuards = s.guards.filter((g) => g.controllerId === s.selfId);
    const activeGuard = myGuards.find((g) => g.id === client.activeGuardId) || myGuards[0];

    const tabsHtml = myGuards
      .map((g) => {
        const isAct = activeGuard?.id === g.id ? 'active' : '';
        const isDone = g.finishedTurn ? 'done' : '';
        const statusTxt = g.finishedTurn
          ? '已完成 ✓'
          : g.stepsUsed < g.minSteps
            ? `已走 ${g.stepsUsed} 步（最少 3 步）`
            : g.ranThisTurn
              ? `奔跑 ${g.stepsUsed}/${g.runLimit} 🏃`
              : `步行 ${g.stepsUsed}/${g.walkLimit} 👂`;
        return `<button class="guard-tab-btn ${isAct} ${isDone}" data-select-guard="${g.id}">
          <img class="guard-tab-avatar" src="${g.avatar}" alt="${g.name}" />
          <div>
            <div>${g.name}</div>
            <div style="font-size:11px;color:#94a3b8;">${statusTxt}</div>
          </div>
        </button>`;
      })
      .join('');

    const bless = activeGuard?.blessing;
    const blessHtml =
      bless && activeGuard && !activeGuard.finishedTurn
        ? `<div class="card-strip">
            <button id="btn-guard-blessing" class="item-chip ${bless.used ? 'used' : ''}" ${bless.used ? 'disabled' : ''}>
              ${bless.icon} ${activeGuard.name}祝福：${escapeHtml(bless.name)}
            </button>
            <span class="dock-sub" style="align-self:center;">${escapeHtml(bless.desc)}</span>
          </div>`
        : '';

    const allMyFinished = myGuards.every((g) => g.finishedTurn);
    const underMinGuards = myGuards.filter((g) => !g.finishedTurn && g.stepsUsed < g.minSteps);
    const canEndAll = !allMyFinished && underMinGuards.length === 0;
    const endBtnLabel = canEndAll
      ? '✓ 結束巡邏並進行階段 2d 聆聽'
      : `尚須移動：${underMinGuards.map((g) => `${g.name}(差${g.minSteps - g.stepsUsed}步)`).join('、')}`;

    const remWalk = activeGuard ? Math.max(0, activeGuard.walkLimit - activeGuard.stepsUsed) : 0;
    const remRun = activeGuard ? Math.max(0, activeGuard.runLimit - activeGuard.stepsUsed) : 0;

    // Official Path Cards picker (with Mini Route Map inside every card!) & route status banner
    let pathCardUiHtml = '';
    if (s.guardPatrolMode === 'path_cards' && activeGuard && !activeGuard.finishedTurn) {
      if (activeGuard.needsPathCard && activeGuard.availablePathCards?.length > 0) {
        const cardBtns = activeGuard.availablePathCards
          .map((c) => {
            const thumb = buildRouteMiniMapSvg({
              routeNodes: c.nodes,
              currentNodeId: activeGuard.nodeId,
              color: c.color,
              width: 108,
              height: 80
            });
            return `<button class="path-card-visual" data-pick-path-card="${c.id}" style="border-color:${c.color};">
              <div class="path-card-thumb">${thumb}</div>
              <div class="path-card-meta">
                <span class="path-dot" style="background:${c.color};"></span>
                <span class="path-card-name">${escapeHtml(c.name)}</span>
              </div>
              <div class="path-card-dest">終點 ⬡ ${escapeHtml(c.destLabel)}（${c.nodes.length - 1}步）</div>
            </button>`;
          })
          .join('');
        pathCardUiHtml = `
          <div class="path-card-picker">
            <div class="path-picker-title">🗺️ 請為 <strong>${activeGuard.name}</strong> 選擇巡邏路徑卡（每張卡片皆附路線縮圖）：</div>
            <div class="card-strip">${cardBtns}</div>
          </div>`;
      } else if (activeGuard.chaseUnlocked) {
        pathCardUiHtml = `<div class="path-status-pill chase">🔓 已發現線索！${activeGuard.name} 本回合可偏離路線自由追捕！</div>`;
      } else if (activeGuard.returningToRoute) {
        pathCardUiHtml = `<div class="path-status-pill returning">↩ 無線索：請沿最短路徑（亮圈）返回「${escapeHtml(activeGuard.activeRouteName || '原路線')}」</div>`;
      } else if (activeGuard.activeRouteName) {
        const endNd = activeGuard.activeRouteNodes?.[activeGuard.activeRouteNodes.length - 1];
        const endLbl = NODE_BY_ID[endNd]?.label || '';
        pathCardUiHtml = `<div class="path-status-pill onroute" style="border-color:${activeGuard.activeRouteColor || '#f59e0b'};">
          <span class="path-dot" style="background:${activeGuard.activeRouteColor || '#f59e0b'};"></span>
          沿「${escapeHtml(activeGuard.activeRouteName)}」巡邏 → 終點 ⬡ ${escapeHtml(endLbl)}
        </div>`;
      }
    }

    dock.innerHTML = `
      <div class="guard-tabs">${tabsHtml}</div>
      ${pathCardUiHtml}
      <div class="dock-sub">
        ${
          allMyFinished
            ? '✅ 你負責的宿管均已完成巡邏，等待隊友…'
            : activeGuard.needsPathCard
              ? '選取上方一張路徑卡後，地圖即會亮起該路線可前進的步數格！'
              : `操作 <strong>${activeGuard.name}</strong>：藍圈步行剩 ${remWalk} 步（結束可擲骰聆聽 👂）｜紅圈奔跑總剩 ${remRun} 步（不聽聲 🏃）`
        }
      </div>
      ${blessHtml}
      <div class="dock-actions">
        ${
          !allMyFinished
            ? `<button id="btn-end-all-guards" class="btn btn-amber btn-grow" ${canEndAll ? '' : 'disabled'}>${endBtnLabel}</button>`
            : ''
        }
      </div>
    `;

    dock.querySelectorAll('[data-pick-path-card]').forEach((btn) => {
      const cid = btn.dataset.pickPathCard;
      const cardObj = activeGuard?.availablePathCards?.find((c) => c.id === cid) || null;
      btn.addEventListener('mouseenter', () => {
        if (cardObj) {
          client.previewPathCard = cardObj;
          const interaction = computeMapInteraction(s, null);
          renderer.render(s, interaction, client.replayOverlay);
        }
      });
      btn.addEventListener('mouseleave', () => {
        if (client.previewPathCard) {
          client.previewPathCard = null;
          const interaction = computeMapInteraction(s, null);
          renderer.render(s, interaction, client.replayOverlay);
        }
      });
      btn.addEventListener('click', () => {
        client.previewPathCard = null;
        send({
          type: 'guard_select_path_card',
          guardId: activeGuard.id,
          cardId: cid
        });
        sfx.step();
      });
    });

    dock.querySelectorAll('[data-select-guard]').forEach((btn) => {
      btn.addEventListener('click', () => {
        client.activeGuardId = btn.dataset.selectGuard;
        renderGame();
      });
    });

    $('btn-guard-blessing')?.addEventListener('click', () => {
      send({ type: 'guard_use_blessing', guardId: activeGuard.id });
      sfx.alert();
    });

    $('btn-end-all-guards')?.addEventListener('click', () => {
      send({ type: 'guard_end_turn' });
      sfx.step();
    });
  }
}

// ========================
// Map Click Handlers
// ========================
function handleNodeClick(nodeId) {
  const s = client.state;
  if (!s) return;

  if (s.phase === 'student_turn' && s.selfTeam === 'student') {
    const selfStudent = s.students.find((st) => st.id === s.selfId);
    if (!selfStudent || selfStudent.submitted) return;

    // Placing fake noise next to a guard
    if (client.useBlessing && selfStudent.blessing?.id === 'fake_noise') {
      const hitGuard = s.guards.find((g) => (ADJACENCY[g.nodeId] || []).some((a) => a.to === nodeId));
      if (hitGuard) {
        client.selectedFakeGuardId = hitGuard.id;
        client.selectedFakeNodeId = nodeId;
        sfx.noise();
        renderGame();
      } else {
        showToast('假噪音只能放在宿管身旁相鄰的黃色圓圈格！', 'error');
      }
      return;
    }

    const currentPath = client.plannedPath.length > 0 ? client.plannedPath : [selfStudent.nodeId];
    const endNode = currentPath[currentPath.length - 1];

    if (nodeId === endNode) return;

    // Allow stepping directly to an adjacent node (even backtracking, per official p.17!)
    // Or tap previous node to undo when not intentionally backtracking? Wait: clicking "退一步" undoes,
    // while tapping any reachable node extends along shortest path!
    const hasExtraStep = client.useBlessing && selfStudent.blessing?.id === 'extra_step';
    const maxSteps = hasExtraStep ? 6 : 5;
    const remSteps = maxSteps - (currentPath.length - 1);
    if (remSteps <= 0) {
      showToast(`已達本回合步數上限（${maxSteps} 步），可按「退一步」調整`, 'alert');
      return;
    }

    const spath = findShortestPath(endNode, nodeId, selfStudent.hasKey);
    if (!spath) {
      showToast('這條路有上鎖門 🔒，必須先取得你專屬顏色的鑰匙才能通過！', 'error');
      return;
    }
    if (spath.length - 1 > remSteps) {
      showToast(`超出剩餘步數（還可走 ${remSteps} 步）`, 'error');
      return;
    }

    client.plannedPath = [...currentPath, ...spath.slice(1)];
    sfx.step();
    renderGame();
    return;
  }

  if (s.phase === 'guard_turn' && s.selfTeam === 'guard') {
    const guard = s.guards.find(
      (g) => g.id === client.activeGuardId && g.controllerId === s.selfId && !g.finishedTurn
    );
    if (!guard || nodeId === guard.nodeId) return;

    send({
      type: 'guard_step',
      guardId: guard.id,
      targetNodeId: nodeId
    });
    sfx.step();
  }
}

// ========================
// Drawer (Logs, Players, Chat)
// ========================
function renderLogs(s) {
  const elBox = $('drawer-content-logs');
  const reversed = [...(s.logs || [])].reverse();
  elBox.innerHTML = reversed
    .map(
      (l) => `
      <div class="log-entry ${l.type || ''}">
        <div class="log-meta">第 ${l.round} 回合</div>
        <div>${escapeHtml(l.text)}</div>
      </div>`
    )
    .join('');
}

function renderPlayerStatus(s) {
  const elBox = $('drawer-content-players');
  const guardCards = s.guards
    .map(
      (g) => `
      <div class="log-entry warn">
        <strong>🔦 ${g.name}</strong>（${NODE_BY_ID[g.nodeId]?.label || ''}）｜${g.ranThisTurn ? '🏃 奔跑中' : '👂 步行聆聽'}
        ${g.lastListenRoll ? `｜上回聆聽骰：${g.lastListenRoll.total}` : ''}
      </div>`
    )
    .join('');

  const studentCards = s.students
    .map((st) => {
      let lastMoveTxt = '尚未移動';
      if (st.lastSteps !== null && st.lastSteps !== undefined) {
        const mod = st.lastNoiseMod ?? 0;
        const modStr = mod >= 0 ? `+${mod}` : `${mod}`;
        lastMoveTxt = `${st.lastSpeedName || ''} ${st.lastSteps}步（噪音${modStr}）`;
      }
      return `
      <div class="log-entry" style="border-left-color:${st.color}">
        <strong>${escapeHtml(st.name)}</strong>${st.id === s.selfId ? ' (你)' : ''}
        ｜${st.caught ? '🚨 被抓回房中' : st.visible ? '❗ 現形中' : '🌙 隱藏中'}
        ｜上回：${lastMoveTxt}
        ｜被抓 ${st.timesCaught} 次
      </div>`;
    })
    .join('');

  elBox.innerHTML = guardCards + studentCards;
}

function renderChat() {
  const s = client.state;
  const selfTeam = s?.selfTeam || null;
  const canTeamChat = Boolean(selfTeam && s?.phase !== 'lobby');

  if (!canTeamChat && client.activeChatChannel === 'team') {
    client.activeChatChannel = 'all';
  }

  const chAllBtn = $('btn-chat-ch-all');
  const chTeamBtn = $('btn-chat-ch-team');
  const unreadDot = $('chat-unread-dot');
  const chatInput = $('chat-input');

  const teamLabel = selfTeam === 'guard' ? '🔦 宿管密頻' : selfTeam === 'student' ? '🌙 學生密頻' : '🔒 陣營密頻';
  const allUnread = client.unreadChat.all || 0;
  const teamUnread = client.unreadChat.team || 0;

  if (chAllBtn) {
    chAllBtn.textContent = `🌐 全體頻道${allUnread > 0 ? ` (${allUnread})` : ''}`;
    chAllBtn.classList.toggle('active', client.activeChatChannel === 'all');
  }
  if (chTeamBtn) {
    chTeamBtn.disabled = !canTeamChat;
    chTeamBtn.textContent = `${teamLabel}${teamUnread > 0 ? ` (${teamUnread})` : ''}`;
    chTeamBtn.classList.toggle('active', client.activeChatChannel === 'team');
    chTeamBtn.classList.toggle('team-channel-guard', selfTeam === 'guard');
    chTeamBtn.classList.toggle('team-channel-student', selfTeam === 'student');
  }
  if (unreadDot) {
    unreadDot.classList.toggle('hidden', allUnread + teamUnread === 0);
  }
  if (chatInput) {
    chatInput.placeholder =
      client.activeChatChannel === 'team'
        ? `傳送至「${teamLabel}」（僅同陣營可見）…`
        : '傳送至「🌐 全體頻道」（所有人可見）…';
  }

  const box = $('chat-messages');
  const filtered = client.chatList.filter((m) => (m.channel || 'all') === client.activeChatChannel);
  if (filtered.length === 0) {
    box.innerHTML =
      client.activeChatChannel === 'team'
        ? `<div class="chat-empty">🔒 目前「${teamLabel}」尚無訊息<br/>在這裡溝通戰術，敵對陣營絕對看不到！</div>`
        : `<div class="chat-empty">🌐 目前全體頻道尚無訊息<br/>可在此與所有玩家互動喊話！</div>`;
    return;
  }

  box.innerHTML = filtered
    .map((m) => {
      const isTeam = m.channel === 'team';
      const cls = isTeam ? `chat-bubble team-msg${m.team === 'guard' ? ' guard-msg' : ''}` : 'chat-bubble';
      const badge = isTeam
        ? `<span class="chat-ch-badge">${m.team === 'guard' ? '🔦宿管' : '🌙學生'}</span>`
        : '';
      return `
      <div class="${cls}">
        ${badge}<span class="chat-sender">${escapeHtml(m.from)}</span>
        <span>${escapeHtml(m.text)}</span>
      </div>`;
    })
    .join('');
  box.scrollTop = box.scrollHeight;
}

// ========================
// Bind DOM Events
// ========================
$('btn-create-room').addEventListener('click', () => {
  const name = $('input-name').value.trim() || '房主';
  localStorage.setItem('dorm_curfew_name', name);
  connectAndSend({ type: 'create_room', name });
});

$('btn-join-room').addEventListener('click', () => {
  const name = $('input-name').value.trim() || '同學';
  const roomCode = $('input-room-code').value.trim().toUpperCase();
  if (!roomCode) {
    showToast('請輸入 4 碼房號', 'error');
    return;
  }
  localStorage.setItem('dorm_curfew_name', name);
  const saved = loadSavedSession();
  const payload = { type: 'join_room', name, roomCode };
  if (saved && saved.roomCode === roomCode && saved.reconnectToken) {
    payload.reconnectToken = saved.reconnectToken;
  }
  connectAndSend(payload);
});

$('btn-copy-link').addEventListener('click', async () => {
  const inviteUrl = `${location.origin}${location.pathname}?room=${encodeURIComponent(client.roomCode)}`;
  try {
    await navigator.clipboard.writeText(inviteUrl);
    showToast('🔗 邀請連結已複製！快傳給朋友一起玩！');
  } catch {
    showToast(`請分享房號：${client.roomCode}`);
  }
});

$('btn-leave-lobby').addEventListener('click', () => {
  send({ type: 'leave_room' });
  clearSession();
  client.roomCode = null;
  client.state = null;
  history.replaceState(null, '', location.pathname);
  showScreen('home');
});

document.querySelectorAll('#patrol-mode-selector .mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => send({ type: 'host_set_patrol_mode', mode: btn.dataset.patrolMode }));
});

document.querySelectorAll('#role-selector .role-btn').forEach((btn) => {
  btn.addEventListener('click', () => send({ type: 'set_role', preferredRole: btn.dataset.role }));
});

$('btn-host-randomize').addEventListener('click', () => {
  send({ type: 'host_randomize_roles' });
  sfx.step();
});
$('btn-add-bot').addEventListener('click', () => send({ type: 'add_bot' }));
$('btn-fill-bots').addEventListener('click', () => send({ type: 'fill_bots' }));
$('btn-start-game').addEventListener('click', () => send({ type: 'start_game' }));

// Replay Controls
$('btn-skip-replay').addEventListener('click', () => {
  stopReplayAnimation();
  renderGame();
});
$('btn-replay-guard').addEventListener('click', () => {
  if (client.state?.phase === 'finished' && client.state?.matchReplay?.frames?.length) {
    startFullMatchReplay();
  } else if (client.state?.lastGuardReplay) {
    playGuardReplay(client.state.lastGuardReplay);
  }
});

// Full-Match All-Player Replay Controls
$('btn-full-replay').addEventListener('click', () => startFullMatchReplay());
$('btn-fr-close').addEventListener('click', () => {
  stopReplayAnimation();
  renderGame();
});
$('btn-fr-toggle').addEventListener('click', () => {
  const mr = client.state?.matchReplay;
  if (!mr) return;
  if (client.fullReplay.playing) {
    cancelCurrentFullReplayStep();
    client.fullReplay.playing = false;
    renderFullReplayStaticAt(client.fullReplay.frameIdx);
  } else {
    const startIdx = client.fullReplay.frameIdx >= mr.frames.length ? 0 : client.fullReplay.frameIdx;
    playFullReplayFrom(startIdx);
  }
});
$('btn-fr-prev').addEventListener('click', () => {
  cancelCurrentFullReplayStep();
  client.fullReplay.playing = false;
  renderFullReplayStaticAt(Math.max(0, client.fullReplay.frameIdx - 1));
});
$('btn-fr-next').addEventListener('click', () => {
  const total = client.state?.matchReplay?.frames?.length || 0;
  cancelCurrentFullReplayStep();
  client.fullReplay.playing = false;
  renderFullReplayStaticAt(Math.min(total, client.fullReplay.frameIdx + 1));
});
$('full-replay-scrubber').addEventListener('input', (e) => {
  cancelCurrentFullReplayStep();
  client.fullReplay.playing = false;
  renderFullReplayStaticAt(Number(e.target.value));
});
$('btn-fr-speed').addEventListener('click', () => {
  const order = [1, 2, 3];
  const next = order[(order.indexOf(client.fullReplay.speed) + 1) % order.length];
  client.fullReplay.speed = next;
  updateFullReplayUi();
});
$('btn-fr-trails').addEventListener('click', () => {
  client.fullReplay.showAllTrails = !client.fullReplay.showAllTrails;
  if (!client.fullReplay.playing) {
    renderFullReplayStaticAt(client.fullReplay.frameIdx);
  } else {
    updateFullReplayUi();
  }
});

// Map Zoom & Focus Controls
$('btn-focus-me').addEventListener('click', () => {
  const s = client.state;
  if (!s) return;
  if (s.selfTeam === 'student') {
    const me = s.students.find((st) => st.id === s.selfId);
    if (me?.nodeId) renderer.focusOnNode(me.nodeId, 1080);
  } else if (s.selfTeam === 'guard') {
    const g = s.guards.find((x) => x.id === client.activeGuardId) || s.guards[0];
    if (g?.nodeId) renderer.focusOnNode(g.nodeId, 1140);
  }
});
$('btn-toggle-auras')?.addEventListener('click', () => {
  client.showSoundAuras = !client.showSoundAuras;
  showToast(client.showSoundAuras ? '📡 已開啟噪音與宿管監聽光環' : '📡 已隱藏噪音與監聽光環');
  renderGame();
});
$('btn-zoom-in').addEventListener('click', () => renderer.zoom(0.8));
$('btn-zoom-out').addEventListener('click', () => renderer.zoom(1.25));
$('btn-zoom-reset').addEventListener('click', () => renderer.resetZoom());

// Sound Toggle
$('btn-toggle-sound').addEventListener('click', () => {
  sfx.enabled = !sfx.enabled;
  $('btn-toggle-sound').textContent = sfx.enabled ? '🔊' : '🔇';
  showToast(sfx.enabled ? '音效已開啟' : '音效已靜音');
});

// Rules & Mission Modals
const openRules = () => $('rules-modal').classList.remove('hidden');
const closeRules = () => $('rules-modal').classList.add('hidden');
$('btn-open-rules-home').addEventListener('click', openRules);
$('btn-open-rules-lobby').addEventListener('click', openRules);
$('btn-open-rules-game').addEventListener('click', openRules);
$('btn-close-rules').addEventListener('click', closeRules);
$('rules-modal').addEventListener('click', (e) => {
  if (e.target === $('rules-modal')) closeRules();
});

$('btn-close-mission').addEventListener('click', () => $('mission-modal').classList.add('hidden'));
$('mission-modal').addEventListener('click', (e) => {
  if (e.target === $('mission-modal')) $('mission-modal').classList.add('hidden');
});

// Drawer Toggle & Tabs
const clearCurrentChatUnread = () => {
  if (!$('side-drawer').classList.contains('hidden') && !$('drawer-content-chat').classList.contains('hidden')) {
    client.unreadChat[client.activeChatChannel] = 0;
    renderChat();
  }
};
const toggleDrawer = (open) => {
  $('side-drawer').classList.toggle('hidden', !open);
  $('drawer-backdrop').classList.toggle('hidden', !open);
  if (open) clearCurrentChatUnread();
};
$('btn-toggle-drawer').addEventListener('click', () => toggleDrawer(true));
$('btn-close-drawer').addEventListener('click', () => toggleDrawer(false));
$('drawer-backdrop').addEventListener('click', () => toggleDrawer(false));

document.querySelectorAll('.drawer-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    const key = tab.dataset.tab;
    document.querySelectorAll('.drawer-tab').forEach((t) => t.classList.toggle('active', t === tab));
    for (const k of ['logs', 'players', 'chat']) {
      $(`drawer-content-${k}`).classList.toggle('hidden', k !== key);
    }
    if (key === 'chat') clearCurrentChatUnread();
  });
});

document.querySelectorAll('.chat-channel-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (btn.disabled) return;
    client.activeChatChannel = btn.dataset.channel === 'team' ? 'team' : 'all';
    client.unreadChat[client.activeChatChannel] = 0;
    renderChat();
  });
});

document.querySelectorAll('.emote-btn').forEach((btn) => {
  btn.addEventListener('click', () =>
    send({ type: 'chat', channel: client.activeChatChannel, text: btn.dataset.text })
  );
});

$('chat-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const txt = $('chat-input').value.trim();
  if (!txt) return;
  send({ type: 'chat', channel: client.activeChatChannel, text: txt });
  $('chat-input').value = '';
});

$('btn-inspect-map').addEventListener('click', () => {
  client.dismissedGameOver = true;
  $('gameover-modal').classList.add('hidden');
});
$('btn-back-lobby').addEventListener('click', () => send({ type: 'reset_lobby' }));

// Init
const savedName = localStorage.getItem('dorm_curfew_name');
if (savedName) $('input-name').value = savedName;

const params = new URLSearchParams(location.search);
const urlRoom = params.get('room');
if (urlRoom) {
  $('input-room-code').value = urlRoom.toUpperCase();
}

const savedSession = loadSavedSession();
if (savedSession && (!urlRoom || urlRoom.toUpperCase() === savedSession.roomCode)) {
  client.autoReconnecting = true;
  connectAndSend({
    type: 'join_room',
    roomCode: savedSession.roomCode,
    reconnectToken: savedSession.reconnectToken,
    name: savedSession.name || savedName || undefined
  });
}
