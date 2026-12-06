import {
  ADJACENCY,
  createInitialDoors,
  EDGE_BY_ID,
  getEdgeBetween,
  KEYS,
  NODE_BY_ID,
  NODES,
  PATROL_HINTS,
  WISHES,
  ZONES
} from '../shared/mapData.js';
import {
  computeAllGuardsVision,
  computeGuardVision,
  findShortestPath,
  getAdjacentDoors,
  getReachableNodes,
  getSpeedForSteps,
  GUARD_CARDS,
  GUARD_MODES,
  MAX_PLAYERS,
  MAX_ROUNDS,
  MIN_PLAYERS,
  STUDENT_CARDS,
  STUDENT_COLORS,
  validatePath
} from '../shared/rules.js';

function shuffle(arr, rng) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function createId(prefix, rng) {
  return `${prefix}_${Math.floor(rng() * 1e9).toString(36)}`;
}

export class DormCurfewGame {
  constructor(roomCode, options = {}) {
    this.roomCode = roomCode;
    this.rng = options.rng || Math.random;
    this.phase = 'lobby'; // 'lobby' | 'student_turn' | 'guard_turn' | 'finished'
    this.round = 1;
    this.studentSubTurn = 1; // Round 1 has 2 consecutive student sub-turns (1, 2)
    this.hostPlayerId = null;

    this.players = new Map(); // playerId -> player obj
    this.guards = []; // [{ id: 'chief'|'warden', name, controllerId, nodeId, stepsUsed, maxSteps, ... }]
    this.doors = createInitialDoors();

    this.noiseTokens = []; // [{ id, nodeId, guardId, intensity, directionLabel, round }]
    this.vanishedTokens = []; // [{ id, studentId, studentName, color, nodeId, nextNodeId, round }]
    this.guardCards = []; // shared guard team hand
    this.guardCaptureScore = 0;
    this.guardCaptureTarget = 4;

    this.logs = []; // public event feed
    this.winner = null; // { team: 'student'|'guard', reason, winners: [...] }
    this.createdAt = Date.now();
    this.updatedAt = Date.now();
  }

  rollD6() {
    return Math.floor(this.rng() * 6) + 1;
  }

  addLog(text, type = 'info') {
    this.logs.push({
      id: createId('log', this.rng),
      round: this.round,
      phase: this.phase,
      text,
      type,
      ts: Date.now()
    });
    if (this.logs.length > 60) {
      this.logs = this.logs.slice(-60);
    }
  }

  addPlayer({ id, name, isBot = false, preferredRole = 'auto', reconnectToken = null }) {
    if (this.phase !== 'lobby') {
      return { ok: false, error: '遊戲已經開始，無法中途加入' };
    }
    if (this.players.size >= MAX_PLAYERS) {
      return { ok: false, error: `房間已滿（最多 ${MAX_PLAYERS} 人）` };
    }
    const cleanName = String(name || '').trim().slice(0, 14) || `玩家${this.players.size + 1}`;
    const player = {
      id,
      name: cleanName,
      isBot,
      connected: true,
      reconnectToken: reconnectToken || createId('tok', this.rng),
      preferredRole, // 'auto' | 'guard' | 'student'
      team: null, // 'guard' | 'student'
      // Student fields
      dormNodeId: null,
      nodeId: null,
      color: null,
      keyId: null,
      keyNodeId: null,
      hasKey: false,
      wishId: null,
      wishNodeId: null,
      hasWish: false,
      visible: false,
      hiddenByLocker: false,
      timesCaught: 0,
      cards: [],
      pendingMove: null,
      lastNoiseRoll: null,
      lastSpeedName: null,
      history: [] // full path log for own screen & post-game reveal
    };
    this.players.set(id, player);
    if (!this.hostPlayerId && !isBot) {
      this.hostPlayerId = id;
    }
    this.updatedAt = Date.now();
    this.addLog(`${cleanName}${isBot ? '（電腦）' : ''} 加入了房間`);
    return { ok: true, player };
  }

  removePlayer(playerId) {
    const p = this.players.get(playerId);
    if (!p) return { ok: false, error: '找不到玩家' };
    if (this.phase === 'lobby') {
      this.players.delete(playerId);
      if (this.hostPlayerId === playerId) {
        const nextHuman = [...this.players.values()].find((x) => !x.isBot);
        this.hostPlayerId = nextHuman ? nextHuman.id : null;
      }
      this.addLog(`${p.name} 離開了房間`);
      return { ok: true };
    }
    p.connected = false;
    this.addLog(`${p.name} 暫時斷線`);
    return { ok: true };
  }

  setPreferredRole(playerId, preferredRole) {
    if (this.phase !== 'lobby') return { ok: false, error: '僅能在大廳切換志願陣營' };
    if (!['auto', 'guard', 'student'].includes(preferredRole)) {
      return { ok: false, error: '無效的陣營選項' };
    }
    const p = this.players.get(playerId);
    if (!p) return { ok: false, error: '找不到玩家' };
    p.preferredRole = preferredRole;
    this.updatedAt = Date.now();
    return { ok: true };
  }

  startGame(requesterId) {
    if (this.phase !== 'lobby') return { ok: false, error: '遊戲已開始' };
    if (requesterId && this.hostPlayerId && requesterId !== this.hostPlayerId) {
      return { ok: false, error: '只有房主可以開始遊戲' };
    }
    const allPlayers = [...this.players.values()];
    if (allPlayers.length < MIN_PLAYERS) {
      return { ok: false, error: `至少需要 ${MIN_PLAYERS} 位玩家（可先新增電腦補位）` };
    }

    // Assign Guard team (1 or 2 players; ensure at least 1 student and max 6 students)
    const wantGuard = shuffle(allPlayers.filter((p) => p.preferredRole === 'guard'), this.rng);
    const wantAuto = shuffle(allPlayers.filter((p) => p.preferredRole === 'auto'), this.rng);
    const wantStudent = shuffle(allPlayers.filter((p) => p.preferredRole === 'student'), this.rng);

    const guardPlayers = [];
    const maxGuards = allPlayers.length >= 4 ? 2 : 1;
    const minGuards = allPlayers.length >= 7 ? 2 : 1; // 7-8 players require 2 guards so students <= 6

    for (const p of wantGuard) {
      if (guardPlayers.length < maxGuards && allPlayers.length - guardPlayers.length > 1) {
        guardPlayers.push(p);
      }
    }
    // If 7-8 players and fewer than 2 guards, or 0 guards so far, pull from auto then student
    for (const pool of [wantAuto, wantStudent]) {
      for (const p of pool) {
        if (guardPlayers.length >= minGuards) break;
        if (!guardPlayers.includes(p)) guardPlayers.push(p);
      }
    }

    const guardIdSet = new Set(guardPlayers.map((p) => p.id));
    const studentPlayers = allPlayers.filter((p) => !guardIdSet.has(p.id));
    if (studentPlayers.length === 0 || studentPlayers.length > 6) {
      return { ok: false, error: '陣營分配人數超出範圍（學生須為 1–6 人）' };
    }

    // Setup Guards (always 2 units: 總教官 & 值班舍監)
    for (const gp of guardPlayers) {
      gp.team = 'guard';
    }
    const chiefController = guardPlayers[0].id;
    const wardenController = guardPlayers.length >= 2 ? guardPlayers[1].id : guardPlayers[0].id;

    this.guards = [
      {
        id: 'chief',
        name: '總教官',
        badge: '教',
        color: '#f59e0b',
        controllerId: chiefController,
        nodeId: 'OFFICE_W',
        stepsUsed: 0,
        bonusSteps: 0,
        sprintUsed: false,
        listening: true, // ready to listen after guard moves
        hearingBonus: 0,
        finishedTurn: false,
        patrolHint: PATROL_HINTS.chief
      },
      {
        id: 'warden',
        name: '值班舍監',
        badge: '監',
        color: '#ef4444',
        controllerId: wardenController,
        nodeId: 'OFFICE_E',
        stepsUsed: 0,
        bonusSteps: 0,
        sprintUsed: false,
        listening: true,
        hearingBonus: 0,
        finishedTurn: false,
        patrolHint: PATROL_HINTS.warden
      }
    ];

    // Setup Students
    const dormNodes = shuffle(NODES.filter((n) => n.role === 'dorm'), this.rng);
    const wishes = shuffle(WISHES, this.rng);
    const keys = shuffle(KEYS, this.rng);

    studentPlayers.forEach((sp, idx) => {
      const dorm = dormNodes[idx];
      const wish = wishes[idx % wishes.length];
      const key = keys[idx % keys.length];
      const dealtCards = shuffle(STUDENT_CARDS, this.rng).slice(0, 2).map((c) => ({ ...c, used: false }));

      sp.team = 'student';
      sp.dormNodeId = dorm.id;
      sp.nodeId = dorm.id;
      sp.color = STUDENT_COLORS[idx % STUDENT_COLORS.length];
      sp.keyId = key.id;
      sp.keyNodeId = key.nodeId;
      sp.hasKey = false;
      sp.wishId = wish.id;
      sp.wishNodeId = wish.nodeId;
      sp.hasWish = false;
      sp.visible = false;
      sp.hiddenByLocker = false;
      sp.timesCaught = 0;
      sp.cards = dealtCards;
      sp.pendingMove = null;
      sp.lastNoiseRoll = null;
      sp.lastSpeedName = null;
      sp.history = [{ round: 0, nodeId: dorm.id, event: '起始寢室' }];
    });

    this.doors = createInitialDoors();
    this.noiseTokens = [];
    this.vanishedTokens = [];
    this.guardCards = shuffle(GUARD_CARDS, this.rng).slice(0, 2).map((c) => ({ ...c, used: false }));
    this.guardCaptureScore = 0;
    this.guardCaptureTarget = Math.max(3, allPlayers.length);
    this.round = 1;
    this.studentSubTurn = 1;
    this.phase = 'student_turn';
    this.winner = null;
    this.updatedAt = Date.now();

    const guardNames = guardPlayers.map((p) => p.name).join('、');
    this.addLog(
      `🌙 午夜熄燈！宿管陣營：${guardNames}（目標抓捕 ${this.guardCaptureTarget} 次）。第 1 回合學生可連續行動 2 次！`,
      'phase'
    );
    return { ok: true };
  }

  getStudents() {
    return [...this.players.values()].filter((p) => p.team === 'student');
  }

  getGuardPlayers() {
    return [...this.players.values()].filter((p) => p.team === 'guard');
  }

  /**
   * 學生提交本回合行動計畫（全體學生鎖定後同時結算）
   */
  submitStudentMove(playerId, payload) {
    if (this.phase !== 'student_turn') {
      return { ok: false, error: '目前不是學生行動階段' };
    }
    const student = this.players.get(playerId);
    if (!student || student.team !== 'student') {
      return { ok: false, error: '只有偷溜學生可以提交潛行計畫' };
    }
    if (student.pendingMove) {
      return { ok: false, error: '你已鎖定本回合行動，請等待其他同學' };
    }

    const { path, toggleDoorId = null, cardId = null, fakeNoiseNodeId = null } = payload || {};
    let chosenCard = null;
    if (cardId) {
      chosenCard = student.cards.find((c) => c.id === cardId && !c.used);
      if (!chosenCard) return { ok: false, error: '道具卡不存在或已使用' };
    }

    const hasSprint = chosenCard?.id === 'sprint_boost';
    const maxSteps = hasSprint ? 6 : 5;
    const valid = validatePath(student.nodeId, path, maxSteps);
    if (!valid.ok) return valid;

    const speed = getSpeedForSteps(valid.steps, hasSprint);
    if (!speed) return { ok: false, error: '無效的移動步數' };

    const endNodeId = path[path.length - 1];
    if (toggleDoorId) {
      const adjDoors = getAdjacentDoors(endNodeId);
      if (!adjDoors.some((d) => d.edgeId === toggleDoorId)) {
        return { ok: false, error: '只能開關終點相鄰的房門' };
      }
    }

    if (chosenCard?.id === 'fake_coin') {
      if (!fakeNoiseNodeId || !NODE_BY_ID[fakeNoiseNodeId]) {
        return { ok: false, error: '使用「丟硬幣引開」須指定目標地點' };
      }
      const reachable = getReachableNodes(endNodeId, 2);
      if (reachable[fakeNoiseNodeId] === undefined) {
        return { ok: false, error: '硬幣只能丟在終點 2 步以內的地點' };
      }
    }

    student.pendingMove = {
      path,
      steps: valid.steps,
      speed,
      toggleDoorId,
      cardId: chosenCard ? chosenCard.id : null,
      fakeNoiseNodeId
    };
    this.updatedAt = Date.now();

    const allStudents = this.getStudents();
    const allSubmitted = allStudents.every((s) => Boolean(s.pendingMove));
    if (allSubmitted) {
      this._resolveStudentTurn();
    }

    return { ok: true, resolved: allSubmitted };
  }

  _resolveStudentTurn() {
    const students = this.getStudents();
    const guardVision = computeAllGuardsVision(this.guards, this.doors);

    // Clear noise from prior student turn; keep vanished tokens until guards finish investigating
    this.noiseTokens = [];

    const listeningGuards = this.round > 1 ? this.guards.filter((g) => g.listening) : [];
    const winnersThisTurn = [];
    const speedSummaries = [];
    const fakeNoises = [];

    for (const s of students) {
      const move = s.pendingMove;
      s.pendingMove = null;
      s.hiddenByLocker = false;

      if (move.cardId) {
        const card = s.cards.find((c) => c.id === move.cardId);
        if (card) card.used = true;
      }

      const wasVisible = s.visible;
      let lastVisibleOnPath = wasVisible ? s.nodeId : null;
      let firstHiddenAfterVisible = null;

      // Walk step by step: opening closed doors passed through
      for (let i = 0; i < move.path.length - 1; i++) {
        const a = move.path[i];
        const b = move.path[i + 1];
        const edge = getEdgeBetween(a, b);
        if (edge && edge.type === 'door' && !this.doors[edge.id]) {
          this.doors[edge.id] = true;
        }
        // Track where a visible student broke sight
        if (wasVisible && firstHiddenAfterVisible === null) {
          const nextVision = computeAllGuardsVision(this.guards, this.doors);
          if (nextVision.visibleNodes.has(b)) {
            lastVisibleOnPath = b;
          } else {
            firstHiddenAfterVisible = b;
          }
        }
      }

      const endNode = move.path[move.path.length - 1];
      s.nodeId = endNode;
      s.lastSpeedName = move.speed.name;

      if (move.toggleDoorId && this.doors[move.toggleDoorId] !== undefined) {
        this.doors[move.toggleDoorId] = !this.doors[move.toggleDoorId];
      }

      if (move.cardId === 'locker_hide') {
        s.hiddenByLocker = true;
        this.addLog(`🚪 有學生悄悄藏進了置物櫃（本輪免疫區域視線）`, 'card');
      }
      if (move.cardId === 'sprint_boost') {
        this.addLog(`⚡ ${s.name} 使用了「百米衝刺」！`, 'card');
      }
      if (move.cardId === 'quiet_socks') {
        this.addLog(`🧦 有學生穿上了厚襪消音`, 'card');
      }
      if (move.cardId === 'fake_coin' && move.fakeNoiseNodeId) {
        fakeNoises.push({ nodeId: move.fakeNoiseNodeId });
      }

      // Check Key & Wish objective progress (must end turn on location)
      let eventLabel = move.speed.name;
      if (!s.hasKey && s.nodeId === s.keyNodeId) {
        s.hasKey = true;
        eventLabel = '取得門禁鑰匙';
      }
      if (s.hasKey && !s.hasWish && s.nodeId === s.wishNodeId) {
        s.hasWish = true;
        eventLabel = '完成秘密任務';
      }

      s.history.push({
        round: this.round,
        subTurn: this.round === 1 ? this.studentSubTurn : null,
        nodeId: s.nodeId,
        speed: move.speed.name,
        event: eventLabel
      });

      speedSummaries.push(`${s.name}：${move.speed.name}`);

      // Check victory (Key + Wish + back in own dorm)
      if (s.hasKey && s.hasWish && s.nodeId === s.dormNodeId) {
        winnersThisTurn.push(s);
        continue;
      }

      // Recompute vision after door changes
      const updatedVision = computeAllGuardsVision(this.guards, this.doors);

      // Check direct bump into guard
      const bumpedGuard = this.guards.find((g) => g.nodeId === s.nodeId);
      if (bumpedGuard) {
        this._captureStudent(bumpedGuard, s, '正面撞上');
        continue;
      }

      // Check Zone Vision
      if (!s.hiddenByLocker && updatedVision.visibleNodes.has(s.nodeId)) {
        s.visible = true;
        // Clear any older vanished token for this student
        this.vanishedTokens = this.vanishedTokens.filter((v) => v.studentId !== s.id);
        if (!wasVisible) {
          this.addLog(`🔦 ${s.name} 暴露在宿管視線內（${NODE_BY_ID[s.nodeId].label}）！`, 'alert');
        }
      } else {
        s.visible = false;
        if (wasVisible && lastVisibleOnPath && firstHiddenAfterVisible) {
          this.vanishedTokens = this.vanishedTokens.filter((v) => v.studentId !== s.id);
          this.vanishedTokens.push({
            id: createId('van', this.rng),
            studentId: s.id,
            studentName: s.name,
            color: s.color,
            nodeId: lastVisibleOnPath,
            nextNodeId: firstHiddenAfterVisible,
            round: this.round
          });
          this.addLog(`💨 ${s.name} 脫離了視線，在 ${NODE_BY_ID[lastVisibleOnPath].label} 留下消失方向！`, 'warn');
        }
      }

      // Noise Roll (Turn 2+, when hidden, and at least one guard is listening)
      if (listeningGuards.length > 0 && !s.visible) {
        const die = this.rollD6();
        const extraMod = move.cardId === 'quiet_socks' ? -3 : 0;
        const total = die + move.speed.noiseMod + extraMod;
        s.lastNoiseRoll = { die, mod: move.speed.noiseMod + extraMod, total, heard: false };

        if (total >= 1) {
          for (const g of listeningGuards) {
            const spath = findShortestPath(g.nodeId, s.nodeId);
            if (!spath) continue;
            const dist = spath.length - 1;
            const hearRange = total + 1 + (g.hearingBonus || 0);
            if (dist > 0 && dist <= hearRange) {
              s.lastNoiseRoll.heard = true;
              const markerIndex = Math.min(spath.length - 1, dist >= 4 ? 2 : 1);
              const markerNodeId = spath[markerIndex];
              const intensity = dist <= 2 ? '近處腳步聲' : dist <= 4 ? '中距聲響' : '遠處回音';
              this.noiseTokens.push({
                id: createId('noi', this.rng),
                nodeId: markerNodeId,
                guardId: g.id,
                guardName: g.name,
                intensity,
                round: this.round
              });
            }
          }
        }
      } else {
        s.lastNoiseRoll = null;
      }
    }

    // Fake coin noise tokens
    for (const fn of fakeNoises) {
      const targetGuards = this.guards.filter((g) => this.round === 1 || g.listening);
      const nearestGuard = targetGuards.length > 0 ? targetGuards[0] : this.guards[0];
      const spath = findShortestPath(nearestGuard.nodeId, fn.nodeId);
      const markerNodeId = spath && spath.length > 1 ? spath[Math.min(spath.length - 1, 2)] : fn.nodeId;
      this.noiseTokens.push({
        id: createId('noi', this.rng),
        nodeId: markerNodeId,
        guardId: nearestGuard.id,
        guardName: nearestGuard.name,
        intensity: '清脆碰撞聲',
        round: this.round
      });
    }

    this.addLog(`👣 學生行動完成（${speedSummaries.join('｜')}）`);
    if (this.noiseTokens.length > 0) {
      this.addLog(`🔊 宿管聽到了 ${this.noiseTokens.length} 處異常聲響！`, 'warn');
    }

    // Check if any student won this turn
    if (winnersThisTurn.length > 0) {
      winnersThisTurn.sort((a, b) => a.timesCaught - b.timesCaught);
      const bestCaught = winnersThisTurn[0].timesCaught;
      const finalWinners = winnersThisTurn.filter((w) => w.timesCaught === bestCaught);
      this.phase = 'finished';
      this.winner = {
        team: 'student',
        reason: `${finalWinners.map((w) => w.name).join('、')} 成功帶著違禁品溜回寢室！`,
        winners: finalWinners.map((w) => ({ id: w.id, name: w.name, timesCaught: w.timesCaught }))
      };
      this.addLog(`🎉 學生陣營獲勝！${this.winner.reason}`, 'win');
      return;
    }

    // Check if guard capture threshold already met (from bumping)
    if (this._checkGuardWin()) return;

    // Round 1 double student move!
    if (this.round === 1 && this.studentSubTurn === 1) {
      this.studentSubTurn = 2;
      this.addLog(`🌙 第 1 回合第 2 段潛行：同學們趁教官還沒出門，再移動一次！`, 'phase');
      return;
    }

    // Transition to Guard Turn
    this._startGuardTurn();
  }

  _startGuardTurn() {
    this.phase = 'guard_turn';
    for (const g of this.guards) {
      g.stepsUsed = 0;
      g.bonusSteps = 0;
      g.sprintUsed = false;
      g.hearingBonus = 0;
      g.finishedTurn = false;
    }
    this.addLog(`🔦 第 ${this.round} 回合・宿管巡邏開始！`, 'phase');
  }

  /**
   * 巡邏者使用道具卡
   */
  useGuardCard(playerId, { cardId, targetGuardId = null }) {
    if (this.phase !== 'guard_turn') return { ok: false, error: '目前不是宿管巡邏階段' };
    const player = this.players.get(playerId);
    if (!player || player.team !== 'guard') return { ok: false, error: '只有宿管陣營可使用巡邏道具' };

    const card = this.guardCards.find((c) => c.id === cardId && !c.used);
    if (!card) return { ok: false, error: '道具卡不存在或已使用' };

    if (card.id === 'keen_hearing') {
      card.used = true;
      for (const g of this.guards) g.hearingBonus += 2;
      this.addLog(`👂 宿管使用「屏氣凝神」：本輪巡邏聽覺範圍 +2！`, 'card');
    } else if (card.id === 'flashlight_rush') {
      const target = this.guards.find((g) => g.id === targetGuardId && g.controllerId === playerId)
        || this.guards.find((g) => g.controllerId === playerId);
      if (!target) return { ok: false, error: '找不到目標巡邏者' };
      card.used = true;
      target.bonusSteps += 2;
      this.addLog(`🔦 ${target.name} 使用「快步抄截」：本輪巡邏額外 +2 步且保有聽覺！`, 'card');
    } else if (card.id === 'slam_doors') {
      card.used = true;
      let closedCount = 0;
      for (const g of this.guards) {
        const gZone = NODE_BY_ID[g.nodeId].zone;
        for (const edge of Object.values(EDGE_BY_ID)) {
          if (edge.type !== 'door' || !this.doors[edge.id]) continue;
          if (NODE_BY_ID[edge.from].zone === gZone || NODE_BY_ID[edge.to].zone === gZone) {
            this.doors[edge.id] = false;
            closedCount++;
          }
        }
      }
      this.addLog(`🔒 宿管使用「緊急關門」，關上了周邊 ${closedCount} 扇房門！`, 'card');
    }

    this.updatedAt = Date.now();
    return { ok: true };
  }

  /**
   * 巡邏者即時單步或沿最短路徑移動（每一步即時判定開門、視線現形與抓捕！）
   */
  moveGuardStep(playerId, { guardId, targetNodeId }) {
    if (this.phase !== 'guard_turn') return { ok: false, error: '目前不是宿管巡邏階段' };
    const guard = this.guards.find((g) => g.id === guardId);
    if (!guard) return { ok: false, error: '找不到巡邏角色' };
    if (guard.controllerId !== playerId) return { ok: false, error: '你無法操作這位巡邏者' };
    if (guard.finishedTurn) return { ok: false, error: `${guard.name} 本回合巡邏已結束` };

    const maxSprintSteps = GUARD_MODES.sprint.maxSteps + guard.bonusSteps;
    const maxPatrolSteps = GUARD_MODES.patrol.maxSteps + guard.bonusSteps;

    const spath = findShortestPath(guard.nodeId, targetNodeId);
    if (!spath || spath.length < 2) {
      return { ok: false, error: '請點擊相鄰或可抵達的格子移動' };
    }
    const neededSteps = spath.length - 1;
    if (guard.stepsUsed + neededSteps > maxSprintSteps) {
      return { ok: false, error: `剩餘步數不足（最多還可走 ${maxSprintSteps - guard.stepsUsed} 步）` };
    }

    const spottedEvents = [];
    const capturedEvents = [];

    for (let i = 0; i < spath.length - 1; i++) {
      const a = spath[i];
      const b = spath[i + 1];
      const edge = getEdgeBetween(a, b);
      if (edge && edge.type === 'door' && !this.doors[edge.id]) {
        this.doors[edge.id] = true;
      }

      guard.nodeId = b;
      guard.stepsUsed += 1;
      if (guard.stepsUsed > maxPatrolSteps) {
        guard.sprintUsed = true;
      }

      // Clear vanished / noise tokens stepped on
      this.vanishedTokens = this.vanishedTokens.filter((v) => v.nodeId !== b);
      this.noiseTokens = this.noiseTokens.filter((n) => n.nodeId !== b);

      // Check immediate capture & Zone Vision on each step
      const vision = computeGuardVision(guard.nodeId, this.doors);
      for (const s of this.getStudents()) {
        if (s.nodeId === guard.nodeId) {
          this._captureStudent(guard, s, '當場抓獲');
          capturedEvents.push(s.name);
        } else if (!s.visible && !s.hiddenByLocker && vision.visibleNodes.has(s.nodeId)) {
          s.visible = true;
          this.vanishedTokens = this.vanishedTokens.filter((v) => v.studentId !== s.id);
          spottedEvents.push({ name: s.name, nodeLabel: NODE_BY_ID[s.nodeId].label });
          this.addLog(`🔦 ${guard.name} 在 ${NODE_BY_ID[s.nodeId].label} 發現了 ${s.name}！`, 'alert');
        }
      }

      if (this._checkGuardWin()) {
        return { ok: true, spottedEvents, capturedEvents, gameOver: true };
      }
      // If spotted or captured mid-path, pause so guard can react tactically!
      if (spottedEvents.length > 0 || capturedEvents.length > 0) {
        break;
      }
    }

    this.updatedAt = Date.now();
    return { ok: true, spottedEvents, capturedEvents };
  }

  /**
   * 巡邏者免費開關身旁的房門（開門後立刻重新判定視線！）
   */
  toggleGuardDoor(playerId, { guardId, edgeId }) {
    if (this.phase !== 'guard_turn') return { ok: false, error: '目前不是宿管巡邏階段' };
    const guard = this.guards.find((g) => g.id === guardId);
    if (!guard || guard.controllerId !== playerId) return { ok: false, error: '無權操作此巡邏者' };
    if (guard.finishedTurn) return { ok: false, error: `${guard.name} 本回合已結束` };

    const adjDoors = getAdjacentDoors(guard.nodeId);
    if (!adjDoors.some((d) => d.edgeId === edgeId)) {
      return { ok: false, error: '只能開關身旁相鄰的房門' };
    }
    this.doors[edgeId] = !this.doors[edgeId];
    const actionText = this.doors[edgeId] ? '推開了' : '關上了';
    this.addLog(`🚪 ${guard.name}${actionText}身旁的房門`);

    // Opening a door might immediately expose a hidden student inside!
    if (this.doors[edgeId]) {
      const vision = computeGuardVision(guard.nodeId, this.doors);
      for (const s of this.getStudents()) {
        if (!s.visible && !s.hiddenByLocker && vision.visibleNodes.has(s.nodeId)) {
          s.visible = true;
          this.vanishedTokens = this.vanishedTokens.filter((v) => v.studentId !== s.id);
          this.addLog(`🔦 ${guard.name} 開門撞見了躲在 ${NODE_BY_ID[s.nodeId].label} 的 ${s.name}！`, 'alert');
        }
      }
    }

    this.updatedAt = Date.now();
    return { ok: true, isOpen: this.doors[edgeId] };
  }

  /**
   * 結束單一或全部我方巡邏者的本回合行動
   */
  endGuardTurn(playerId, { guardId = null } = {}) {
    if (this.phase !== 'guard_turn') return { ok: false, error: '目前不是宿管巡邏階段' };
    const targets = guardId
      ? this.guards.filter((g) => g.id === guardId && g.controllerId === playerId)
      : this.guards.filter((g) => g.controllerId === playerId);

    if (targets.length === 0) return { ok: false, error: '沒有可結束行動的巡邏者' };

    for (const g of targets) {
      g.finishedTurn = true;
      g.listening = !g.sprintUsed;
    }

    const allDone = this.guards.every((g) => g.finishedTurn);
    if (allDone) {
      this._finishRoundAndAdvance();
    }

    this.updatedAt = Date.now();
    return { ok: true, roundAdvanced: allDone };
  }

  _captureStudent(guard, student, reasonText) {
    this.guardCaptureScore += 1;
    student.timesCaught += 1;
    const lostWish = student.hasWish;
    student.hasWish = false;
    student.visible = false;
    student.hiddenByLocker = false;
    student.nodeId = student.dormNodeId;
    this.vanishedTokens = this.vanishedTokens.filter((v) => v.studentId !== student.id);

    student.history.push({
      round: this.round,
      nodeId: student.dormNodeId,
      event: `被 ${guard.name} 抓回寢室`
    });

    const penaltyText = lostWish ? '（違禁品已被沒收，須重新取得！）' : '';
    this.addLog(
      `🚨 ${guard.name}${reasonText}了 ${student.name}！押回 ${NODE_BY_ID[student.dormNodeId].label}${penaltyText}（抓捕進度 ${this.guardCaptureScore}/${this.guardCaptureTarget}）`,
      'capture'
    );
  }

  _checkGuardWin() {
    if (this.guardCaptureScore >= this.guardCaptureTarget) {
      this.phase = 'finished';
      this.winner = {
        team: 'guard',
        reason: `宿管陣營累積抓捕 ${this.guardCaptureScore} 次，徹底壓制午夜違規行動！`,
        winners: this.getGuardPlayers().map((p) => ({ id: p.id, name: p.name }))
      };
      this.addLog(`🏆 宿管陣營獲勝！${this.winner.reason}`, 'win');
      return true;
    }
    return false;
  }

  _finishRoundAndAdvance() {
    if (this._checkGuardWin()) return;

    if (this.round >= MAX_ROUNDS) {
      this.phase = 'finished';
      this.winner = {
        team: 'guard',
        reason: `黎明破曉（第 ${MAX_ROUNDS} 回合結束）！沒有學生成功帶著違禁品逃回寢室。`,
        winners: this.getGuardPlayers().map((p) => ({ id: p.id, name: p.name }))
      };
      this.addLog(`🌅 天亮了！宿管陣營守住宵禁獲勝！`, 'win');
      return;
    }

    this.round += 1;
    this.studentSubTurn = 1;
    this.phase = 'student_turn';
    // Clear locker hiding from last round
    for (const s of this.getStudents()) {
      s.hiddenByLocker = false;
    }

    const listeningNames = this.guards.filter((g) => g.listening).map((g) => g.name);
    const listenInfo = listeningNames.length > 0
      ? `（${listeningNames.join('、')} 正在仔細聆聽腳步聲）`
      : '（宿管剛才全力奔跑，本回合無法聽聲）';
    this.addLog(`🌙 第 ${this.round}/${MAX_ROUNDS} 回合・學生潛行階段 ${listenInfo}`, 'phase');
  }

  resetToLobby() {
    this.phase = 'lobby';
    this.round = 1;
    this.studentSubTurn = 1;
    this.guards = [];
    this.doors = createInitialDoors();
    this.noiseTokens = [];
    this.vanishedTokens = [];
    this.guardCards = [];
    this.guardCaptureScore = 0;
    this.winner = null;
    for (const p of this.players.values()) {
      p.team = null;
      p.pendingMove = null;
      p.visible = false;
      p.hasKey = false;
      p.hasWish = false;
      p.timesCaught = 0;
      p.cards = [];
      p.history = [];
    }
    this.addLog('🔄 房主重置了房間，準備開始下一局！', 'phase');
    this.updatedAt = Date.now();
  }

  /**
   * 伺服器防偷窺狀態投影（Fog-of-War Projection）
   * 絕對不會將隱藏學生的座標、鑰匙、目標傳給宿管或其他學生！
   */
  getStateForPlayer(viewerId) {
    const viewer = this.players.get(viewerId) || null;
    const isFinished = this.phase === 'finished';
    const allGuardsVision = this.guards.length > 0
      ? computeAllGuardsVision(this.guards, this.doors)
      : { visibleZones: new Set(), visibleNodes: new Set() };

    const studentsPublic = this.getStudents().map((s) => {
      const canSeeSecret = isFinished || s.id === viewerId;
      const canSeePosition = isFinished || s.id === viewerId || s.visible;
      return {
        id: s.id,
        name: s.name,
        isBot: s.isBot,
        connected: s.connected,
        color: s.color,
        dormNodeId: s.dormNodeId,
        visible: s.visible,
        submitted: Boolean(s.pendingMove),
        timesCaught: s.timesCaught,
        lastSpeedName: s.lastSpeedName,
        // Position ONLY if visible, self, or game finished!
        nodeId: canSeePosition ? s.nodeId : null,
        // Private mission info ONLY for self or game finished!
        ...(canSeeSecret
          ? {
              keyId: s.keyId,
              keyNodeId: s.keyNodeId,
              hasKey: s.hasKey,
              wishId: s.wishId,
              wishNodeId: s.wishNodeId,
              hasWish: s.hasWish,
              cards: s.cards,
              hiddenByLocker: s.hiddenByLocker,
              lastNoiseRoll: s.lastNoiseRoll,
              pendingMove: s.pendingMove,
              history: s.history
            }
          : {})
      };
    });

    const playersLobby = [...this.players.values()].map((p) => ({
      id: p.id,
      name: p.name,
      isBot: p.isBot,
      connected: p.connected,
      preferredRole: p.preferredRole,
      team: p.team,
      isHost: p.id === this.hostPlayerId
    }));

    return {
      roomCode: this.roomCode,
      phase: this.phase,
      round: this.round,
      maxRounds: MAX_ROUNDS,
      studentSubTurn: this.studentSubTurn,
      hostPlayerId: this.hostPlayerId,
      selfId: viewerId,
      selfTeam: viewer?.team || null,
      players: playersLobby,
      students: studentsPublic,
      guards: this.guards.map((g) => ({
        id: g.id,
        name: g.name,
        badge: g.badge,
        color: g.color,
        controllerId: g.controllerId,
        nodeId: g.nodeId,
        stepsUsed: g.stepsUsed,
        patrolLimit: GUARD_MODES.patrol.maxSteps + g.bonusSteps,
        sprintLimit: GUARD_MODES.sprint.maxSteps + g.bonusSteps,
        sprintUsed: g.sprintUsed,
        listening: g.listening,
        hearingBonus: g.hearingBonus,
        finishedTurn: g.finishedTurn,
        patrolHint: g.patrolHint
      })),
      guardCards: viewer?.team === 'guard' || isFinished ? this.guardCards : [],
      guardCaptureScore: this.guardCaptureScore,
      guardCaptureTarget: this.guardCaptureTarget,
      doors: { ...this.doors },
      visibleZones: [...allGuardsVision.visibleZones],
      visibleNodes: [...allGuardsVision.visibleNodes],
      noiseTokens: this.noiseTokens,
      vanishedTokens: this.vanishedTokens,
      logs: this.logs,
      winner: this.winner
    };
  }
}
