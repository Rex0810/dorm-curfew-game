import { KEYS, NODE_BY_ID, WISHES } from '/shared/mapData.js';
import {
  findShortestPath,
  getAdjacentDoors,
  getReachableNodes,
  getSpeedForSteps
} from '/shared/rules.js';
import { MapRenderer } from './mapRenderer.js';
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
  queuedToggleDoorId: null,
  selectedCardId: null,
  selectedFakeCoinNodeId: null,

  // Local guard selection
  activeGuardId: null,

  // Sound / logs tracking
  lastLogCount: 0,
  chatList: [],
  dismissedGameOver: false
};

const renderer = new MapRenderer($('map-svg-wrapper'), {
  onNodeClick: handleNodeClick,
  onDoorClick: handleDoorClick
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
  }, 2800);
}

function showScreen(name) {
  for (const id of ['screen-home', 'screen-lobby', 'screen-game']) {
    $(id).classList.toggle('active', id === `screen-${name}`);
  }
}

function saveSession() {
  if (client.roomCode && client.reconnectToken) {
    sessionStorage.setItem(
      'dorm_curfew_session',
      JSON.stringify({
        roomCode: client.roomCode,
        reconnectToken: client.reconnectToken,
        name: $('input-name').value.trim()
      })
    );
  }
}

function clearSession() {
  sessionStorage.removeItem('dorm_curfew_session');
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
      showToast('⏳ 免費雲端伺服器喚醒中，約需 15–30 秒請稍候…', 'alert');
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
      showToast(msg.message, 'error');
      return;
    }

    if (msg.type === 'joined') {
      client.roomCode = msg.roomCode;
      client.playerId = msg.playerId;
      client.reconnectToken = msg.reconnectToken;
      saveSession();
      const newUrl = `${location.pathname}?room=${encodeURIComponent(msg.roomCode)}`;
      history.replaceState(null, '', newUrl);
      return;
    }

    if (msg.type === 'chat') {
      client.chatList.push(msg);
      renderChat();
      if ($('side-drawer').classList.contains('hidden')) {
        showToast(`💬 ${msg.from}：${msg.text}`);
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

  // Sound cues on new logs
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

  // Reset local planning when entering a new student turn/subturn
  const turnChanged =
    !prevState ||
    prevState.phase !== nextState.phase ||
    prevState.round !== nextState.round ||
    prevState.studentSubTurn !== nextState.studentSubTurn;

  if (nextState.phase === 'lobby') {
    client.dismissedGameOver = false;
    showScreen('lobby');
    renderLobby();
    return;
  }

  showScreen('game');

  const selfStudent = nextState.students?.find((s) => s.id === nextState.selfId);
  if (nextState.phase === 'student_turn' && selfStudent) {
    if (turnChanged || client.plannedPath.length === 0 || client.plannedPath[0] !== selfStudent.nodeId) {
      client.plannedPath = [selfStudent.nodeId];
      client.queuedToggleDoorId = null;
      client.selectedCardId = null;
      client.selectedFakeCoinNodeId = null;
    }
  } else {
    client.plannedPath = [];
    client.queuedToggleDoorId = null;
    client.selectedCardId = null;
    client.selectedFakeCoinNodeId = null;
  }

  // Pick default active guard for guard controller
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

  // Role preference buttons
  document.querySelectorAll('#role-selector .role-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.role === (me?.preferredRole || 'auto'));
  });

  // Player list
  const roleNames = { auto: '隨機', student: '想當學生 🌙', guard: '想當宿管 🔦' };
  const listEl = $('lobby-player-list');
  listEl.innerHTML = '';
  for (const p of s.players) {
    const li = document.createElement('li');
    li.className = 'player-item';
    li.innerHTML = `
      <div class="player-item-left">
        <span>${escapeHtml(p.name)}${p.id === s.selfId ? ' (你)' : ''}</span>
        ${p.isHost ? '<span class="tag tag-host">房主</span>' : ''}
        ${p.isBot ? '<span class="tag tag-bot">電腦</span>' : ''}
      </div>
      <div style="display:flex;align-items:center;gap:6px;">
        <span class="tag tag-role">${roleNames[p.preferredRole] || '隨機'}</span>
        ${isHost && p.isBot ? `<button class="btn btn-ghost btn-xs" data-remove-bot="${p.id}">✕</button>` : ''}
      </div>
    `;
    listEl.appendChild(li);
  }

  listEl.querySelectorAll('[data-remove-bot]').forEach((btn) => {
    btn.addEventListener('click', () => send({ type: 'remove_bot', botId: btn.dataset.removeBot }));
  });

  $('host-bot-controls').classList.toggle('hidden', !isHost || s.players.length >= 8);
  $('btn-start-game').classList.toggle('hidden', !isHost);
  $('lobby-wait-msg').classList.toggle('hidden', isHost);
  $('btn-start-game').disabled = s.players.length < 2;
}

// ========================
// Game Rendering
// ========================
function renderGame() {
  const s = client.state;
  const selfStudent = s.students?.find((st) => st.id === s.selfId);

  // Top HUD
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

  // Status Banner
  renderStatusBanner(s, selfStudent);

  // Compute interactive map overlays
  const interaction = computeMapInteraction(s, selfStudent);
  renderer.render(s, interaction);

  // Bottom Action Dock
  renderActionDock(s, selfStudent);

  // Drawer contents
  renderLogs(s);
  renderPlayerStatus(s);

  // Game Over Modal
  const showOver = s.phase === 'finished' && !client.dismissedGameOver;
  $('gameover-modal').classList.toggle('hidden', !showOver);
  if (s.phase === 'finished' && s.winner) {
    $('gameover-badge').textContent = s.winner.team === 'student' ? '🎉' : '🔦';
    $('gameover-title').textContent = s.winner.team === 'student' ? '偷溜學生大獲全勝！' : '宿管陣營成功守住宵禁！';
    $('gameover-reason').textContent = s.winner.reason;
    $('btn-back-lobby').classList.toggle('hidden', s.hostPlayerId !== s.selfId);

    const sum = $('gameover-summary');
    sum.innerHTML = s.students
      .map((st) => {
        const w = WISHES.find((x) => x.id === st.wishId);
        const pos = NODE_BY_ID[st.nodeId]?.label || '?';
        return `<div>
          <strong style="color:${st.color}">${escapeHtml(st.name)}</strong>
          （終點：${pos}）｜鑰匙 ${st.hasKey ? '✅' : '❌'}｜${w?.name || '目標'} ${st.hasWish ? '✅' : '❌'}｜被抓 ${st.timesCaught} 次
        </div>`;
      })
      .join('');
  }
}

function renderStatusBanner(s, selfStudent) {
  const banner = $('status-banner');
  if (s.selfTeam === 'student' && selfStudent) {
    const keyObj = KEYS.find((k) => k.id === selfStudent.keyId);
    const wishObj = WISHES.find((w) => w.id === selfStudent.wishId);
    const dormLabel = NODE_BY_ID[selfStudent.dormNodeId]?.label || '寢室';

    const step1Cls = selfStudent.hasKey ? 'done' : 'current';
    const step2Cls = selfStudent.hasWish ? 'done' : selfStudent.hasKey ? 'current' : '';
    const step3Cls = selfStudent.hasKey && selfStudent.hasWish ? 'current' : '';

    banner.innerHTML = `
      <div class="mission-steps">
        <span class="m-step ${step1Cls}">🔑 ${keyObj?.name.split('・')[0] || '鑰匙'}</span>
        <span>→</span>
        <span class="m-step ${step2Cls}">${wishObj?.icon || '★'} ${wishObj?.name.split('・')[0] || '目標'}</span>
        <span>→</span>
        <span class="m-step ${step3Cls}">🏠 回${dormLabel}</span>
      </div>
      ${selfStudent.visible ? '<span style="color:#fda4af;font-weight:800;">🚨 現形中</span>' : ''}
    `;
  } else if (s.selfTeam === 'guard') {
    const submittedCount = s.students.filter((st) => st.submitted).length;
    const msg =
      s.phase === 'student_turn'
        ? `⏳ 等待偷溜學生行動（已鎖定 ${submittedCount}/${s.students.length}）`
        : '🔦 輪到宿管巡邏！點格子移動、點門開關、追捕違規學生！';
    banner.innerHTML = `<span>${msg}</span><span>🎯 目標 ${s.guardCaptureTarget} 次抓捕</span>`;
  } else {
    banner.innerHTML = `<span>🌙 午夜宵禁大作戰</span>`;
  }
}

function computeMapInteraction(s, selfStudent) {
  const interaction = {
    plannedPath: [],
    reachablePatrol: {},
    reachableSprint: {},
    toggleableDoorIds: new Set(),
    queuedToggleDoorId: client.queuedToggleDoorId,
    fakeCoinTargets: new Set(),
    selectedFakeCoinNodeId: client.selectedFakeCoinNodeId,
    activeGuardId: client.activeGuardId
  };

  if (s.phase === 'student_turn' && selfStudent && !selfStudent.submitted) {
    const hasSprint = client.selectedCardId === 'sprint_boost';
    const maxSteps = hasSprint ? 6 : 5;
    const currentPath = client.plannedPath.length > 0 ? client.plannedPath : [selfStudent.nodeId];
    const endNode = currentPath[currentPath.length - 1];
    const remSteps = maxSteps - (currentPath.length - 1);

    interaction.plannedPath = currentPath;

    if (client.selectedCardId === 'fake_coin') {
      const targets = getReachableNodes(endNode, 2);
      interaction.fakeCoinTargets = new Set(Object.keys(targets));
    } else if (remSteps > 0) {
      interaction.reachablePatrol = getReachableNodes(endNode, remSteps);
    }

    for (const d of getAdjacentDoors(endNode)) {
      interaction.toggleableDoorIds.add(d.edgeId);
    }
  } else if (s.phase === 'guard_turn' && s.selfTeam === 'guard') {
    const activeGuard = s.guards.find(
      (g) => g.id === client.activeGuardId && g.controllerId === s.selfId && !g.finishedTurn
    );
    if (activeGuard) {
      const remPatrol = Math.max(0, activeGuard.patrolLimit - activeGuard.stepsUsed);
      const remSprint = Math.max(0, activeGuard.sprintLimit - activeGuard.stepsUsed);
      if (remPatrol > 0) {
        interaction.reachablePatrol = getReachableNodes(activeGuard.nodeId, remPatrol);
      }
      if (remSprint > 0) {
        interaction.reachableSprint = getReachableNodes(activeGuard.nodeId, remSprint);
      }
      for (const d of getAdjacentDoors(activeGuard.nodeId)) {
        interaction.toggleableDoorIds.add(d.edgeId);
      }
    }
  }

  return interaction;
}

function renderActionDock(s, selfStudent) {
  const dock = $('action-dock');

  if (s.phase === 'finished') {
    dock.innerHTML = `
      <div class="dock-row">
        <div class="dock-info">🏆 遊戲結束：${escapeHtml(s.winner?.reason || '')}</div>
      </div>
      <div class="dock-actions">
        <button id="dock-show-result" class="btn btn-secondary btn-grow">查看結算</button>
        ${s.hostPlayerId === s.selfId ? '<button id="dock-reset-lobby" class="btn btn-primary btn-grow">回到大廳再玩一局</button>' : ''}
      </div>
    `;
    $('dock-show-result')?.addEventListener('click', () => {
      client.dismissedGameOver = false;
      renderGame();
    });
    $('dock-reset-lobby')?.addEventListener('click', () => send({ type: 'reset_lobby' }));
    return;
  }

  // Student Dock
  if (s.selfTeam === 'student' && selfStudent) {
    if (s.phase === 'guard_turn') {
      const noiseInfo = selfStudent.lastNoiseRoll
        ? `🎲 上輪噪音：擲出 ${selfStudent.lastNoiseRoll.die} + (${selfStudent.lastNoiseRoll.mod}) = ${selfStudent.lastNoiseRoll.total}${selfStudent.lastNoiseRoll.heard ? '（⚠️ 被聽見！）' : '（安全無聲）'}`
        : '🤫 保持低調，觀察教官與舍監動向…';
      dock.innerHTML = `
        <div class="dock-row">
          <div class="dock-info">🔦 宿管正在巡邏中…</div>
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
        <div class="dock-sub">所有人鎖定後會同步移動並結算噪音與視線。</div>
      `;
      return;
    }

    const hasSprint = client.selectedCardId === 'sprint_boost';
    const maxSteps = hasSprint ? 6 : 5;
    const steps = Math.max(0, client.plannedPath.length - 1);
    const speed = getSpeedForSteps(steps, hasSprint);
    const extraSilent = client.selectedCardId === 'quiet_socks' ? -3 : 0;
    const finalNoiseMod = (speed?.noiseMod ?? 0) + extraSilent;
    const endLabel = NODE_BY_ID[client.plannedPath[client.plannedPath.length - 1]]?.label || '';

    const cardsHtml = (selfStudent.cards || [])
      .map((c) => {
        const sel = client.selectedCardId === c.id ? 'selected' : '';
        const used = c.used ? 'used' : '';
        return `<button class="item-chip ${sel} ${used}" data-student-card="${c.id}" ${c.used ? 'disabled' : ''} title="${escapeHtml(c.desc)}">${c.icon} ${escapeHtml(c.name)}</button>`;
      })
      .join('');

    const coinHint =
      client.selectedCardId === 'fake_coin'
        ? `<div class="dock-sub" style="color:#fde047;">🪙 請點擊地圖上黃色圈選的格子作為假噪音落點${client.selectedFakeCoinNodeId ? `（已選：${NODE_BY_ID[client.selectedFakeCoinNodeId]?.label}）` : ''}</div>`
        : '';

    const doorHint = client.queuedToggleDoorId
      ? `<span style="color:#38bdf8;">｜🚪 將順手開關相鄰房門</span>`
      : '';

    dock.innerHTML = `
      <div class="dock-row">
        <div class="dock-info">📍 ${endLabel}｜${speed?.name || ''}（${steps}/${maxSteps} 步｜噪音 ${finalNoiseMod}）${doorHint}</div>
      </div>
      ${coinHint}
      ${cardsHtml ? `<div class="card-strip">${cardsHtml}</div>` : ''}
      <div class="dock-actions">
        <button id="btn-undo-step" class="btn btn-secondary btn-sm" ${steps === 0 ? 'disabled' : ''}>↩ 退一步</button>
        <button id="btn-clear-path" class="btn btn-secondary btn-sm" ${steps === 0 && !client.queuedToggleDoorId ? 'disabled' : ''}>重選</button>
        <button id="btn-confirm-student" class="btn btn-emerald btn-grow">✓ 鎖定移動</button>
      </div>
    `;

    dock.querySelectorAll('[data-student-card]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cid = btn.dataset.studentCard;
        if (client.selectedCardId === cid) {
          client.selectedCardId = null;
          client.selectedFakeCoinNodeId = null;
        } else {
          client.selectedCardId = cid;
          client.selectedFakeCoinNodeId = null;
          const cardObj = selfStudent.cards.find((x) => x.id === cid);
          if (cardObj) showToast(`${cardObj.icon} ${cardObj.name}：${cardObj.desc}`);
        }
        // Trim path if unselecting sprint while at 6 steps
        if (client.selectedCardId !== 'sprint_boost' && client.plannedPath.length > 6) {
          client.plannedPath = client.plannedPath.slice(0, 6);
        }
        renderGame();
      });
    });

    $('btn-undo-step')?.addEventListener('click', () => {
      if (client.plannedPath.length > 1) {
        client.plannedPath.pop();
        client.queuedToggleDoorId = null;
        client.selectedFakeCoinNodeId = null;
        sfx.step();
        renderGame();
      }
    });

    $('btn-clear-path')?.addEventListener('click', () => {
      client.plannedPath = [selfStudent.nodeId];
      client.queuedToggleDoorId = null;
      client.selectedFakeCoinNodeId = null;
      renderGame();
    });

    $('btn-confirm-student')?.addEventListener('click', () => {
      if (client.selectedCardId === 'fake_coin' && !client.selectedFakeCoinNodeId) {
        showToast('請先在地圖上點選要丟硬幣的目標格！', 'error');
        return;
      }
      send({
        type: 'student_move',
        payload: {
          path: client.plannedPath,
          toggleDoorId: client.queuedToggleDoorId,
          cardId: client.selectedCardId,
          fakeNoiseNodeId: client.selectedFakeCoinNodeId
        }
      });
      sfx.step();
    });
    return;
  }

  // Guard Dock
  if (s.selfTeam === 'guard') {
    if (s.phase === 'student_turn') {
      const doneCount = s.students.filter((st) => st.submitted).length;
      dock.innerHTML = `
        <div class="dock-row">
          <div class="dock-info">🌙 偷溜學生正在規劃潛行路線（${doneCount}/${s.students.length} 已鎖定）</div>
        </div>
        <div class="dock-sub">輪到宿管時，點擊藍色範圍可巡邏聆聽（≤4步），紅色虛線範圍為全力追捕（5–6步，不聽聲）。</div>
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
          : g.sprintUsed
            ? `追捕 ${g.stepsUsed}/${g.sprintLimit} 🏃`
            : `巡邏 ${g.stepsUsed}/${g.patrolLimit} 👂`;
        return `<button class="guard-tab-btn ${isAct} ${isDone}" data-select-guard="${g.id}">
          <div>${g.name}</div>
          <div style="font-size:11px;color:#94a3b8;">${statusTxt}</div>
        </button>`;
      })
      .join('');

    const guardCardsHtml = (s.guardCards || [])
      .map((c) => {
        const used = c.used ? 'used' : '';
        return `<button class="item-chip ${used}" data-guard-card="${c.id}" ${c.used ? 'disabled' : ''} title="${escapeHtml(c.desc)}">${c.icon} ${escapeHtml(c.name)}</button>`;
      })
      .join('');

    const allMyFinished = myGuards.every((g) => g.finishedTurn);
    const remPatrol = activeGuard ? Math.max(0, activeGuard.patrolLimit - activeGuard.stepsUsed) : 0;
    const remSprint = activeGuard ? Math.max(0, activeGuard.sprintLimit - activeGuard.stepsUsed) : 0;

    dock.innerHTML = `
      <div class="guard-tabs">${tabsHtml}</div>
      <div class="dock-sub">
        ${
          allMyFinished
            ? '✅ 你負責的宿管均已完成巡邏，等待隊友…'
            : activeGuard.finishedTurn
              ? `${activeGuard.name} 已結束本輪，請切換另一位或完成巡邏。`
              : `操作 <strong>${activeGuard.name}</strong>：藍圈剩 ${remPatrol} 步（保聽覺 👂）｜紅圈最多共剩 ${remSprint} 步（衝刺 🏃）｜點門可開關`
        }
      </div>
      ${guardCardsHtml ? `<div class="card-strip">${guardCardsHtml}</div>` : ''}
      <div class="dock-actions">
        ${
          !allMyFinished
            ? `<button id="btn-end-all-guards" class="btn btn-amber btn-grow">✓ 結束本輪巡邏</button>`
            : ''
        }
      </div>
    `;

    dock.querySelectorAll('[data-select-guard]').forEach((btn) => {
      btn.addEventListener('click', () => {
        client.activeGuardId = btn.dataset.selectGuard;
        renderGame();
      });
    });

    dock.querySelectorAll('[data-guard-card]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cid = btn.dataset.guardCard;
        send({ type: 'guard_use_card', cardId: cid, targetGuardId: activeGuard?.id });
        sfx.alert();
      });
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

  // Student Path Planning
  if (s.phase === 'student_turn' && s.selfTeam === 'student') {
    const selfStudent = s.students.find((st) => st.id === s.selfId);
    if (!selfStudent || selfStudent.submitted) return;

    const currentPath = client.plannedPath.length > 0 ? client.plannedPath : [selfStudent.nodeId];
    const endNode = currentPath[currentPath.length - 1];

    // If placing Fake Coin target
    if (client.selectedCardId === 'fake_coin') {
      const targets = getReachableNodes(endNode, 2);
      if (targets[nodeId] !== undefined) {
        client.selectedFakeCoinNodeId = nodeId;
        sfx.noise();
        renderGame();
      } else {
        showToast('硬幣只能丟在目前終點 2 步以內的格子', 'error');
      }
      return;
    }

    // Tap own last node -> ignore
    if (nodeId === endNode) return;

    // Tap previous node -> undo 1 step
    if (currentPath.length >= 2 && nodeId === currentPath[currentPath.length - 2]) {
      client.plannedPath.pop();
      client.queuedToggleDoorId = null;
      sfx.step();
      renderGame();
      return;
    }

    const hasSprint = client.selectedCardId === 'sprint_boost';
    const maxSteps = hasSprint ? 6 : 5;
    const remSteps = maxSteps - (currentPath.length - 1);
    if (remSteps <= 0) {
      showToast(`已達本回合步數上限（${maxSteps} 步），可按「退一步」調整`, 'alert');
      return;
    }

    const spath = findShortestPath(endNode, nodeId);
    if (!spath || spath.length - 1 > remSteps) {
      showToast(`超出剩餘步數（還可走 ${remSteps} 步）`, 'error');
      return;
    }

    client.plannedPath = [...currentPath, ...spath.slice(1)];
    client.queuedToggleDoorId = null;
    sfx.step();
    renderGame();
    return;
  }

  // Guard Immediate Step Movement
  if (s.phase === 'guard_turn' && s.selfTeam === 'guard') {
    const guard = s.guards.find(
      (g) => g.id === client.activeGuardId && g.controllerId === s.selfId && !g.finishedTurn
    );
    if (!guard) return;
    if (nodeId === guard.nodeId) return;

    send({
      type: 'guard_step',
      guardId: guard.id,
      targetNodeId: nodeId
    });
    sfx.step();
  }
}

function handleDoorClick(edgeId) {
  const s = client.state;
  if (!s) return;

  if (s.phase === 'student_turn' && s.selfTeam === 'student') {
    const selfStudent = s.students.find((st) => st.id === s.selfId);
    if (!selfStudent || selfStudent.submitted) return;
    client.queuedToggleDoorId = client.queuedToggleDoorId === edgeId ? null : edgeId;
    sfx.door();
    renderGame();
    return;
  }

  if (s.phase === 'guard_turn' && s.selfTeam === 'guard') {
    const guard = s.guards.find(
      (g) => g.id === client.activeGuardId && g.controllerId === s.selfId && !g.finishedTurn
    );
    if (!guard) return;
    send({ type: 'guard_toggle_door', guardId: guard.id, edgeId });
    sfx.door();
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
        <strong>🔦 ${g.name}</strong>（${NODE_BY_ID[g.nodeId]?.label || ''}）｜${g.listening ? '👂 聆聽開啟' : '🏃 全力衝刺'}
      </div>`
    )
    .join('');

  const studentCards = s.students
    .map(
      (st) => `
      <div class="log-entry" style="border-left-color:${st.color}">
        <strong>${escapeHtml(st.name)}</strong>${st.id === s.selfId ? ' (你)' : ''}
        ｜${st.visible ? '🚨 現形中' : '🌙 隱藏中'}
        ｜上回：${st.lastSpeedName || '尚未移動'}
        ｜被抓 ${st.timesCaught} 次
      </div>`
    )
    .join('');

  elBox.innerHTML = guardCards + studentCards;
}

function renderChat() {
  const box = $('chat-messages');
  box.innerHTML = client.chatList
    .map(
      (m) => `
      <div class="chat-bubble">
        <span class="chat-sender">${escapeHtml(m.from)}</span>
        <span>${escapeHtml(m.text)}</span>
      </div>`
    )
    .join('');
  box.scrollTop = box.scrollHeight;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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
  connectAndSend({ type: 'join_room', name, roomCode });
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

document.querySelectorAll('#role-selector .role-btn').forEach((btn) => {
  btn.addEventListener('click', () => send({ type: 'set_role', preferredRole: btn.dataset.role }));
});

$('btn-add-bot-student').addEventListener('click', () => send({ type: 'add_bot', preferredRole: 'student' }));
$('btn-add-bot-guard').addEventListener('click', () => send({ type: 'add_bot', preferredRole: 'guard' }));
$('btn-start-game').addEventListener('click', () => send({ type: 'start_game' }));

// Map Zoom Controls
$('btn-zoom-in').addEventListener('click', () => renderer.zoom(0.8));
$('btn-zoom-out').addEventListener('click', () => renderer.zoom(1.25));
$('btn-zoom-reset').addEventListener('click', () => renderer.resetZoom());

// Sound Toggle
$('btn-toggle-sound').addEventListener('click', () => {
  sfx.enabled = !sfx.enabled;
  $('btn-toggle-sound').textContent = sfx.enabled ? '🔊' : '🔇';
  showToast(sfx.enabled ? '音效已開啟' : '音效已靜音');
});

// Rules Modal
const openRules = () => $('rules-modal').classList.remove('hidden');
const closeRules = () => $('rules-modal').classList.add('hidden');
$('btn-open-rules-home').addEventListener('click', openRules);
$('btn-open-rules-lobby').addEventListener('click', openRules);
$('btn-open-rules-game').addEventListener('click', openRules);
$('btn-close-rules').addEventListener('click', closeRules);
$('rules-modal').addEventListener('click', (e) => {
  if (e.target === $('rules-modal')) closeRules();
});

// Drawer Toggle & Tabs
const toggleDrawer = (open) => {
  $('side-drawer').classList.toggle('hidden', !open);
  $('drawer-backdrop').classList.toggle('hidden', !open);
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
  });
});

document.querySelectorAll('.emote-btn').forEach((btn) => {
  btn.addEventListener('click', () => send({ type: 'chat', text: btn.dataset.text }));
});

$('chat-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const txt = $('chat-input').value.trim();
  if (!txt) return;
  send({ type: 'chat', text: txt });
  $('chat-input').value = '';
});

// Game Over Modal buttons
$('btn-inspect-map').addEventListener('click', () => {
  client.dismissedGameOver = true;
  $('gameover-modal').classList.add('hidden');
});
$('btn-back-lobby').addEventListener('click', () => send({ type: 'reset_lobby' }));

// ========================
// Init: Pre-fill Name, URL Room Code, or Auto-Reconnect
// ========================
const savedName = localStorage.getItem('dorm_curfew_name');
if (savedName) $('input-name').value = savedName;

const params = new URLSearchParams(location.search);
const urlRoom = params.get('room');
if (urlRoom) {
  $('input-room-code').value = urlRoom.toUpperCase();
}

const savedSession = sessionStorage.getItem('dorm_curfew_session');
if (savedSession) {
  try {
    const parsed = JSON.parse(savedSession);
    if (parsed.roomCode && parsed.reconnectToken && (!urlRoom || urlRoom.toUpperCase() === parsed.roomCode)) {
      connectAndSend({
        type: 'join_room',
        roomCode: parsed.roomCode,
        reconnectToken: parsed.reconnectToken
      });
    }
  } catch {}
}
