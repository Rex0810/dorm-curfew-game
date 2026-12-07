import {
  ADJACENCY,
  KEY_BY_ID,
  KEYS,
  MAP_WIDTH,
  NODE_BY_ID,
  NODES,
  PATROL_CARD_BY_ID,
  PATROL_HINTS,
  PATROL_PATH_CARDS,
  WISH_BY_ID,
  WISHES
} from '../shared/mapData.js';
import {
  computeAllGuardsVision,
  computeFacingAngle,
  computeGuardVision,
  findShortestPath,
  getReachableNodes,
  getSpeedForSteps,
  GUARD_BLESSINGS,
  GUARD_MODES,
  MAX_PLAYERS,
  MAX_ROUNDS,
  MIN_PLAYERS,
  STUDENT_BLESSINGS,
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

// Precompute all valid 6-to-6 cross-half (Key <-> Wish) matchings once:
// Every pair MUST be >= 9 shortest steps AND >= half the map width (1100px) apart!
const MIN_KEY_WISH_STEPS = 9;
const MIN_KEY_WISH_PX = Math.round(MAP_WIDTH / 2);

const CROSS_HALF_MISSION_MATCHINGS = (() => {
  const n = KEYS.length;
  const distSteps = Array.from({ length: n }, (_, ki) =>
    WISHES.map((w) => {
      const p = findShortestPath(KEYS[ki].nodeId, w.nodeId, true);
      return p ? p.length - 1 : 0;
    })
  );
  const distPx = Array.from({ length: n }, (_, ki) => {
    const kn = NODE_BY_ID[KEYS[ki].nodeId];
    return WISHES.map((w) => {
      const wn = NODE_BY_ID[w.nodeId];
      return kn && wn ? Math.hypot(kn.x - wn.x, kn.y - wn.y) : 0;
    });
  });

  const validMatchings = [];
  const usedW = new Array(n).fill(false);
  const cur = new Array(n);

  const dfs = (ki) => {
    if (ki === n) {
      validMatchings.push(cur.map((wi, idx) => ({ key: KEYS[idx], wish: WISHES[wi] })));
      return;
    }
    for (let wi = 0; wi < n; wi++) {
      if (usedW[wi]) continue;
      if (distSteps[ki][wi] < MIN_KEY_WISH_STEPS || distPx[ki][wi] < MIN_KEY_WISH_PX) continue;
      usedW[wi] = true;
      cur[ki] = wi;
      dfs(ki + 1);
      usedW[wi] = false;
    }
  };
  dfs(0);
  return validMatchings;
})();

export class DormCurfewGame {
  constructor(roomCode, options = {}) {
    this.roomCode = roomCode;
    this.rng = options.rng || Math.random;
    this.phase = 'lobby'; // 'lobby' | 'student_turn' | 'guard_turn' | 'finished'
    this.round = 1;
    this.studentSubTurn = 1; // Round 1: students execute movement twice (1, 2)
    this.hostPlayerId = null;
    this.guardPatrolMode = options.guardPatrolMode || 'free'; // 'free' | 'path_cards'
    this.availablePathCardIds = [];

    this.players = new Map();
    this.guards = [];

    this.noiseTokens = []; // [{ id, nodeId, guardId, guardName, sourceLabel, round }]
    this.vanishedTokens = []; // [{ id, studentId, studentName, color, nodeId, nextNodeId, round }]
    this.lastGuardReplay = null; // Animation replay data for end-of-round guard movement & hearing
    this.matchReplay = null; // Full-match all-player timeline replay (exposed when phase === 'finished')
    this.guardCaptureScore = 0;
    this.guardCaptureTarget = 4;

    this.logs = [];
    this.winner = null;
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
    if (this.logs.length > 80) {
      this.logs = this.logs.slice(-80);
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
      preferredRole,
      team: null,
      avatarIndex: this.players.size % 6,
      // Student state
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
      caught: false, // Official 2nd Ed: caught student walks shortest path to dorm while visible
      timesCaught: 0,
      blessing: null, // 1 secret one-time blessing card
      activeQuietShift: false,
      pendingMove: null,
      lastNoiseRoll: null,
      lastNoiseMod: -3,
      lastSteps: null,
      lastSpeedCode: null,
      lastSpeedName: null,
      history: []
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

  /**
   * 房主直接指定任何玩家的陣營（宿管最多 2 位）
   */
  hostAssignRole(requesterId, targetPlayerId, role) {
    if (this.phase !== 'lobby') return { ok: false, error: '僅能在大廳指定陣營' };
    if (requesterId !== this.hostPlayerId) return { ok: false, error: '只有房主可以指定玩家陣營' };
    if (!['auto', 'guard', 'student'].includes(role)) return { ok: false, error: '無效的陣營選項' };

    const target = this.players.get(targetPlayerId);
    if (!target) return { ok: false, error: '找不到該玩家' };

    if (role === 'guard' && target.preferredRole !== 'guard') {
      const currentGuards = [...this.players.values()].filter((p) => p.preferredRole === 'guard').length;
      const maxGuards = this.players.size >= 4 ? 2 : 1;
      if (currentGuards >= maxGuards) {
        return { ok: false, error: `目前人數最多指定 ${maxGuards} 位宿管（4 人以上可設 2 位）` };
      }
    }

    target.preferredRole = role;
    const roleLabel = role === 'guard' ? '宿管 🔦' : role === 'student' ? '學生 🌙' : '隨機 🎲';
    this.addLog(`👑 房主將 ${target.name} 指定為「${roleLabel}」`);
    this.updatedAt = Date.now();
    return { ok: true };
  }

  /**
   * 房主一鍵隨機分配全體玩家的陣營（清楚顯示在廳內，開局前仍可微調）
   */
  hostRandomizeRoles(requesterId) {
    if (this.phase !== 'lobby') return { ok: false, error: '僅能在大廳隨機分配' };
    if (requesterId !== this.hostPlayerId) return { ok: false, error: '只有房主可以一鍵隨機分配' };
    const all = [...this.players.values()];
    if (all.length < MIN_PLAYERS) {
      return { ok: false, error: `至少需要 ${MIN_PLAYERS} 位玩家才能隨機分配` };
    }

    const shuffled = shuffle(all, this.rng);
    const guardCount = all.length >= 7 ? 2 : 1;
    shuffled.forEach((p, idx) => {
      p.preferredRole = idx < guardCount ? 'guard' : 'student';
    });

    const guardNames = shuffled.slice(0, guardCount).map((p) => p.name).join('、');
    this.addLog(`🎲 房主一鍵隨機分配完成！宿管：${guardNames}（其餘為偷溜學生）`, 'phase');
    this.updatedAt = Date.now();
    return { ok: true };
  }

  /**
   * 房主在大廳切換宿管移動規則：'free'（自由巡邏）或 'path_cards'（官方固定巡邏路徑卡）
   */
  hostSetPatrolMode(requesterId, mode) {
    if (this.phase !== 'lobby') return { ok: false, error: '僅能在大廳切換巡邏模式' };
    if (requesterId !== this.hostPlayerId) return { ok: false, error: '只有房主可以切換巡邏模式' };
    if (!['free', 'path_cards'].includes(mode)) return { ok: false, error: '無效的巡邏模式' };
    this.guardPatrolMode = mode;
    const label = mode === 'path_cards' ? '🗺️ 官方巡邏路徑卡模式' : '🧭 自由巡邏模式';
    this.addLog(`⚙️ 房主切換宿管規則為「${label}」`);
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

    const wantGuard = shuffle(allPlayers.filter((p) => p.preferredRole === 'guard'), this.rng);
    const wantAuto = shuffle(allPlayers.filter((p) => p.preferredRole === 'auto'), this.rng);
    const wantStudent = shuffle(allPlayers.filter((p) => p.preferredRole === 'student'), this.rng);

    const guardPlayers = [];
    const maxGuards = allPlayers.length >= 4 ? 2 : 1;
    const minGuards = allPlayers.length >= 7 ? 2 : 1;

    for (const p of wantGuard) {
      if (guardPlayers.length < maxGuards && allPlayers.length - guardPlayers.length > 1) {
        guardPlayers.push(p);
      }
    }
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

    for (const gp of guardPlayers) {
      gp.team = 'guard';
    }
    const chiefController = guardPlayers[0].id;
    const wardenController = guardPlayers.length >= 2 ? guardPlayers[1].id : guardPlayers[0].id;
    const guardBlessPool = shuffle(GUARD_BLESSINGS, this.rng);

    this.availablePathCardIds = PATROL_PATH_CARDS.map((c) => c.id);

    const createGuard = ({ id, name, badge, avatar, color, controllerId, nodeId, facingAngle, blessing, patrolHint }) => ({
      id,
      name,
      badge,
      avatar,
      color,
      controllerId,
      nodeId,
      facingAngle,
      stepsUsed: 0,
      extraStepActive: false,
      rerollActive: false,
      keenShiftActive: false,
      ranThisTurn: false,
      listening: true,
      lastListenRoll: null,
      finishedTurn: false,
      turnPath: [nodeId],
      turnEvents: [],
      activePathCardId: null,
      activeRouteName: null,
      activeRouteColor: null,
      activeRouteNodes: [],
      lastCompletedRouteNodes: null,
      chaseUnlocked: false,
      returningToRoute: false,
      blessing: { ...blessing, used: false },
      patrolHint,
      stats: {
        captures: 0,
        spots: 0,
        noisesHeard: 0,
        totalSteps: 0,
        walkTurns: 0,
        runTurns: 0,
        listenRolls: 0,
        listenSum: 0,
        routesCompleted: 0
      }
    });

    this.guards = [
      createGuard({
        id: 'chief',
        name: '總教官',
        badge: '教',
        avatar: '/assets/char_chief.jpg',
        color: '#f59e0b',
        controllerId: chiefController,
        nodeId: 'OFFICE_W',
        facingAngle: -90, // Facing North toward NH6 hallway
        blessing: guardBlessPool[0],
        patrolHint: PATROL_HINTS.chief
      }),
      createGuard({
        id: 'warden',
        name: '值班舍監',
        badge: '監',
        avatar: '/assets/char_warden.jpg',
        color: '#ef4444',
        controllerId: wardenController,
        nodeId: 'OFFICE_E',
        facingAngle: 90, // Facing South toward Courtyard
        blessing: guardBlessPool[1 % guardBlessPool.length],
        patrolHint: PATROL_HINTS.warden
      })
    ];

    // Smartly pair (Dorm, Colored Key, Contraband Wish) so EVERY student gets a fair 26–35 step cross-campus adventure (8–10 rounds!)
    const dormNodes = shuffle(NODES.filter((n) => n.role === 'dorm'), this.rng).slice(0, studentPlayers.length);
    const { keysPool, wishesPool } = this._selectBalancedMissions(dormNodes);
    const blessPool = shuffle(STUDENT_BLESSINGS, this.rng);

    studentPlayers.forEach((sp, idx) => {
      const dorm = dormNodes[idx];
      const key = keysPool[idx];
      const wish = wishesPool[idx];
      const bless = blessPool[idx % blessPool.length];

      sp.team = 'student';
      sp.avatarIndex = idx % 6;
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
      sp.caught = false;
      sp.timesCaught = 0;
      sp.blessing = { ...bless, used: false };
      sp.activeQuietShift = false;
      sp.pendingMove = null;
      sp.lastNoiseRoll = null;
      sp.lastNoiseMod = -3;
      sp.lastSteps = null;
      sp.lastSpeedCode = null;
      sp.lastSpeedName = null;
      sp.history = [{ round: 0, nodeId: dorm.id, event: '起始寢室' }];
    });

    this.noiseTokens = [];
    this.vanishedTokens = [];
    this.lastGuardReplay = null;
    this.matchReplay = {
      initialStudents: studentPlayers.map((sp) => ({
        id: sp.id,
        name: sp.name,
        color: sp.color,
        avatarIndex: sp.avatarIndex,
        dormNodeId: sp.dormNodeId,
        keyId: sp.keyId,
        keyNodeId: sp.keyNodeId,
        wishId: sp.wishId,
        wishNodeId: sp.wishNodeId
      })),
      initialGuards: this.guards.map((g) => ({
        id: g.id,
        name: g.name,
        badge: g.badge,
        avatar: g.avatar,
        color: g.color,
        nodeId: g.nodeId,
        facingAngle: g.facingAngle
      })),
      frames: []
    };
    this.guardCaptureScore = 0;
    this.guardCaptureTarget = Math.max(2, allPlayers.length);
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

  /**
   * 智慧跨半張地圖配對「寢室 ↔ 顏色鑰匙 ↔ 違禁品」：
   * 1. 先從預先計算的「全體跨半圖 6-to-6 完美配對池」隨機抽選，100% 保證每把鑰匙與對應違禁品
   *    距離至少 ≥ 9 步且直線跨距 ≥ 半張地圖（1100px），絕不會開在隔壁！
   * 2. 再為所有學生寢室指派任務，兼顧每位學生的總來回步數公平（≥ 30 步）與每局變化性！
   */
  _selectBalancedMissions(dormNodes) {
    const basePairs =
      CROSS_HALF_MISSION_MATCHINGS.length > 0
        ? shuffle(
            CROSS_HALF_MISSION_MATCHINGS[Math.floor(this.rng() * CROSS_HALF_MISSION_MATCHINGS.length)],
            this.rng
          )
        : KEYS.map((key, idx) => ({ key, wish: WISHES[idx] }));

    const count = dormNodes.length;
    const remPairs = [...basePairs];
    const keysPool = [];
    const wishesPool = [];

    for (const dorm of dormNodes) {
      let bestIdx = 0;
      let bestScore = -1;
      const goodIndices = [];

      for (let pi = 0; pi < remPairs.length; pi++) {
        const { key, wish } = remPairs[pi];
        const p1 = findShortestPath(dorm.id, key.nodeId, false);
        const p2 = findShortestPath(key.nodeId, wish.nodeId, true);
        const p3 = findShortestPath(wish.nodeId, dorm.id, true);
        if (!p1 || !p2 || !p3) continue;
        const d1 = p1.length - 1;
        const d2 = p2.length - 1;
        const d3 = p3.length - 1;
        const total = d1 + d2 + d3;
        if (total >= 30 && total <= 44 && d1 >= 5 && d3 >= 6) {
          goodIndices.push(pi);
        }
        if (total > bestScore) {
          bestScore = total;
          bestIdx = pi;
        }
      }

      const chosenIdx =
        goodIndices.length > 0
          ? goodIndices[Math.floor(this.rng() * goodIndices.length)]
          : bestIdx;
      const chosen = remPairs.splice(chosenIdx, 1)[0];
      keysPool.push(chosen.key);
      wishesPool.push(chosen.wish);
    }

    return { keysPool, wishesPool };
  }

  getStudents() {
    return [...this.players.values()].filter((p) => p.team === 'student');
  }

  getGuardPlayers() {
    return [...this.players.values()].filter((p) => p.team === 'guard');
  }

  /**
   * 計算「被抓學生」目前往自己寢室走的最短路徑合法選項
   */
  getCaughtReturnPath(student, steps = 4) {
    const spath = findShortestPath(student.nodeId, student.dormNodeId, student.hasKey);
    if (!spath) return [student.nodeId];
    const maxLen = Math.min(spath.length, steps + 1);
    return spath.slice(0, maxLen);
  }

  /**
   * 學生提交本回合移動計畫（所有學生鎖定後同步結算）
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

    const { path, useBlessing = false, fakeNoiseGuardId = null, fakeNoiseNodeId = null } = payload || {};

    // Check blessing usage
    let activeBlessingId = null;
    if (useBlessing) {
      if (!student.blessing || student.blessing.used) {
        return { ok: false, error: '你的祝福卡已使用過了' };
      }
      if (student.caught) {
        return { ok: false, error: '被抓回房途中不可使用祝福卡' };
      }
      activeBlessingId = student.blessing.id;
    }

    const hasExtraStep = activeBlessingId === 'extra_step';
    const maxSteps = hasExtraStep ? 6 : 5;
    const valid = validatePath(student.nodeId, path, maxSteps, student.hasKey);
    if (!valid.ok) return valid;

    // Official 2nd Ed Caught Rule (p.18):
    // While caught & visible, must WALK (3-4 steps, or reach dorm if closer) along shortest path to own dorm!
    if (student.caught && student.visible) {
      const fullShortest = findShortestPath(student.nodeId, student.dormNodeId, student.hasKey);
      const distToDorm = fullShortest ? fullShortest.length - 1 : 0;
      const endNode = path[path.length - 1];
      const newDist = (findShortestPath(endNode, student.dormNodeId, student.hasKey)?.length ?? 99) - 1;

      const minReq = Math.min(3, distToDorm);
      const maxReq = Math.min(4, distToDorm);
      if (valid.steps < minReq || valid.steps > maxReq) {
        return {
          ok: false,
          error: `被抓回房中！在宿管視線內必須步行 ${minReq === maxReq ? minReq : `${minReq}–${maxReq}`} 格沿最短路徑返回寢室`
        };
      }
      if (newDist > distToDorm - valid.steps) {
        return { ok: false, error: '被抓回房中，每一步都必須朝自己寢室的最短路徑前進！' };
      }
    }

    const speed = getSpeedForSteps(valid.steps, hasExtraStep);
    if (!speed) return { ok: false, error: '無效的移動步數' };

    if (activeBlessingId === 'fake_noise') {
      const targetG = this.guards.find((g) => g.id === fakeNoiseGuardId) || this.guards[0];
      const adj = ADJACENCY[targetG.nodeId] || [];
      if (!fakeNoiseNodeId || !adj.some((a) => a.to === fakeNoiseNodeId)) {
        return { ok: false, error: '「假噪音誘餌」須點選宿管身旁相鄰的一格放置噪音！' };
      }
    }

    student.pendingMove = {
      path,
      steps: valid.steps,
      speed,
      blessingId: activeBlessingId,
      fakeNoiseGuardId,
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
    const guardVision = computeAllGuardsVision(this.guards);

    const winnersThisTurn = [];
    const speedSummaries = [];
    const fakeNoises = [];
    const studentReplayMoves = [];
    const frameNoiseTokens = [];

    for (const s of students) {
      const move = s.pendingMove;
      s.pendingMove = null;
      s.activeQuietShift = false;

      if (move.blessingId && s.blessing) {
        s.blessing.used = true;
      }
      if (move.blessingId === 'quiet_shift') {
        s.activeQuietShift = true;
      }
      if (move.blessingId === 'fake_noise' && move.fakeNoiseNodeId) {
        fakeNoises.push({ guardId: move.fakeNoiseGuardId, nodeId: move.fakeNoiseNodeId });
      }

      const wasVisible = s.visible;
      const wasCaught = s.caught;
      let lastVisibleOnPath = wasVisible ? s.nodeId : null;
      let firstHiddenAfterVisible = null;
      let bumpedAndCaught = false;
      let bumpedStepIdx = -1;
      let bumpedGuardName = '';

      // Step-by-step path traversal (checks intermediate vision & bumping into guard!)
      for (let i = 1; i < move.path.length; i++) {
        const curr = move.path[i];
        const prev = move.path[i - 1];

        // Stepping onto a guard dot immediately catches a non-caught student (except in own dorm)
        if (!s.caught && curr !== s.dormNodeId) {
          const bumpedGuard = this.guards.find((g) => g.nodeId === curr);
          if (bumpedGuard) {
            s.nodeId = curr;
            this._captureStudent(bumpedGuard, s, '正面撞上');
            bumpedAndCaught = true;
            bumpedStepIdx = i;
            bumpedGuardName = bumpedGuard.name;
            break;
          }
        }

        const inSight = guardVision.visibleNodes.has(curr);
        if (inSight) {
          lastVisibleOnPath = curr;
          firstHiddenAfterVisible = null;
        } else if (lastVisibleOnPath && firstHiddenAfterVisible === null) {
          firstHiddenAfterVisible = curr;
        }
      }

      if (bumpedAndCaught) {
        s.lastSteps = bumpedStepIdx;
        s.lastSpeedCode = move.speed.code;
        s.lastSpeedName = `${move.speed.name}(被抓)`;
        s.lastNoiseMod = move.speed.noiseMod;
        speedSummaries.push(`${s.name}：${bumpedStepIdx}步・撞見宿管🚨`);
        studentReplayMoves.push({
          id: s.id,
          name: s.name,
          color: s.color,
          path: move.path.slice(0, bumpedStepIdx + 1),
          speedCode: move.speed.code,
          speedName: move.speed.name,
          hasKey: s.hasKey,
          hasWish: s.hasWish,
          caught: s.caught,
          visible: s.visible,
          escaped: false,
          events: [{ stepIndex: bumpedStepIdx, type: 'captured', text: `🚨 ${s.name} 撞上${bumpedGuardName}！` }]
        });
        continue;
      }

      const endNode = move.path[move.path.length - 1];
      const movedSteps = move.path.length - 1;
      s.nodeId = endNode;
      s.lastSteps = movedSteps;
      s.lastSpeedCode = move.speed.code;
      s.lastSpeedName = move.speed.name;
      s.lastNoiseMod = move.speed.noiseMod;

      const endInSight = guardVision.visibleNodes.has(endNode);
      const stepEvents = [];
      const lastStep = move.path.length - 1;

      // Official Caught release rule (p.18):
      // If caught student ends movement in a room/zone with NO guard present (or reaches own dorm),
      // they are no longer caught and return to normal sneaking next turn!
      if (wasCaught) {
        if (!endInSight || endNode === s.dormNodeId) {
          s.caught = false;
          s.visible = false;
          this.addLog(`😮‍💨 ${s.name} 離開宿管視線，解除「被抓回房」狀態！`, 'info');
        } else {
          s.visible = true;
        }
      } else {
        if (endInSight) {
          s.visible = true;
          this.vanishedTokens = this.vanishedTokens.filter((v) => v.studentId !== s.id);
          if (!wasVisible) {
            for (const g of this.guards) {
              if (computeGuardVision(g.nodeId).visibleNodes.has(endNode)) {
                g.stats.spots += 1;
              }
            }
            stepEvents.push({ stepIndex: lastStep, type: 'spotted', text: `🔦 ${s.name} 暴露在視線中！` });
            this.addLog(`🔦 ${s.name} 進入宿管視線（${NODE_BY_ID[endNode].label}）！`, 'alert');
          }
        } else {
          s.visible = false;
          // If was seen (before or mid-path) and left sight -> place Vanished Token!
          if (lastVisibleOnPath && firstHiddenAfterVisible) {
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
      }

      // Check Key & Secret Wish pickup (official p.19: must END movement on that dot; cannot pick up wish while caught)
      let eventLabel = move.speed.name;
      if (!s.hasKey && s.nodeId === s.keyNodeId) {
        s.hasKey = true;
        const k = KEY_BY_ID[s.keyId];
        eventLabel = `取得${k?.name || '鑰匙'}`;
        stepEvents.push({ stepIndex: lastStep, type: 'key', text: `🔑 ${s.name} 取得${k?.name || '鑰匙'}！` });
      }
      if (!s.caught && s.hasKey && !s.hasWish && s.nodeId === s.wishNodeId) {
        s.hasWish = true;
        const w = WISH_BY_ID[s.wishId];
        eventLabel = `取得${w?.itemName || '違禁品'}`;
        stepEvents.push({ stepIndex: lastStep, type: 'wish', text: `${w?.icon || '★'} ${s.name} 拿到${w?.itemName || '違禁品'}！` });
      }

      s.history.push({
        round: this.round,
        subTurn: this.round === 1 ? this.studentSubTurn : null,
        nodeId: s.nodeId,
        speed: move.speed.name,
        event: eventLabel
      });

      const dispMod = move.speed.noiseMod + (s.activeQuietShift ? -1 : 0);
      const dispModStr = dispMod >= 0 ? `+${dispMod}` : `${dispMod}`;
      speedSummaries.push(`${s.name}：${move.speed.name} ${movedSteps}步(噪音${dispModStr})`);

      // Victory check
      const escapedNow = !s.caught && s.hasKey && s.hasWish && s.nodeId === s.dormNodeId;
      if (escapedNow) {
        stepEvents.push({ stepIndex: lastStep, type: 'win', text: `🏆 ${s.name} 溜回寢室獲勝！` });
        winnersThisTurn.push(s);
      }

      studentReplayMoves.push({
        id: s.id,
        name: s.name,
        color: s.color,
        path: [...move.path],
        speedCode: move.speed.code,
        speedName: move.speed.name,
        hasKey: s.hasKey,
        hasWish: s.hasWish,
        caught: s.caught,
        visible: s.visible,
        escaped: escapedNow,
        events: stepEvents
      });

      if (escapedNow) continue;

      // Phase 1c: Roll for making noise (skip on Round 1 sub-turn 1; roll on sub-turn 2 and all subsequent rounds)
      const shouldRollNoiseNow = !(this.round === 1 && this.studentSubTurn === 1);
      if (shouldRollNoiseNow && !s.visible && !s.caught) {
        let die = this.rollD6();
        let rerolledFrom = null;
        if (move.blessingId === 'reroll_die') {
          const die2 = this.rollD6();
          if (die2 < die) {
            rerolledFrom = die;
            die = die2;
          }
        }
        const totalMod = move.speed.noiseMod + (s.activeQuietShift ? -1 : 0);
        const noiseDist = die + totalMod;
        s.lastNoiseRoll = { die, rerolledFrom, mod: totalMod, total: noiseDist, heard: false };

        if (noiseDist >= 1) {
          for (const g of this.guards) {
            const spath = findShortestPath(g.nodeId, s.nodeId, true);
            if (!spath) continue;
            const dist = spath.length - 1;
            if (dist > 0 && dist <= noiseDist) {
              s.lastNoiseRoll.heard = true;
              g.stats.noisesHeard += 1;
              const markerNodeId = spath[1]; // Official p.19: next to the guard along shortest route!
              const tk = {
                id: createId('noi', this.rng),
                nodeId: markerNodeId,
                guardId: g.id,
                guardName: g.name,
                sourceLabel: `${g.name}聽見聲響`,
                round: this.round
              };
              this.noiseTokens.push(tk);
              frameNoiseTokens.push({ id: tk.id, nodeId: tk.nodeId, guardId: tk.guardId, sourceLabel: tk.sourceLabel });
            }
          }
        }
      } else {
        s.lastNoiseRoll = null;
      }
    }

    // Apply fake noise blessing tokens
    for (const fn of fakeNoises) {
      const g = this.guards.find((x) => x.id === fn.guardId) || this.guards[0];
      const tk = {
        id: createId('noi', this.rng),
        nodeId: fn.nodeId,
        guardId: g.id,
        guardName: g.name,
        sourceLabel: `${g.name}聽見聲響`,
        round: this.round
      };
      this.noiseTokens.push(tk);
      frameNoiseTokens.push({ id: tk.id, nodeId: tk.nodeId, guardId: tk.guardId, sourceLabel: tk.sourceLabel });
    }

    const studentFrame = {
      type: 'student_turn',
      round: this.round,
      subTurn: this.round === 1 ? this.studentSubTurn : null,
      label: this.round === 1 ? `第 1 回合 (${this.studentSubTurn}/2)・學生潛行` : `第 ${this.round} 回合・學生潛行`,
      moves: studentReplayMoves,
      noiseTokens: frameNoiseTokens,
      winnerTeam: winnersThisTurn.length > 0 ? 'student' : null
    };
    if (this.matchReplay) {
      this.matchReplay.frames.push(studentFrame);
    }

    this.addLog(`👣 學生公開移動卡（${speedSummaries.join('｜')}）`);
    if (this.noiseTokens.length > 0 && !(this.round === 1 && this.studentSubTurn === 1)) {
      this.addLog(`🔊 階段 1c：宿管身旁出現了 ${this.noiseTokens.length} 個噪音指示物！`, 'warn');
    }

    // Check student victory
    if (winnersThisTurn.length > 0) {
      winnersThisTurn.sort((a, b) => a.timesCaught - b.timesCaught);
      const bestCaught = winnersThisTurn[0].timesCaught;
      const finalWinners = winnersThisTurn.filter((w) => w.timesCaught === bestCaught);
      this.phase = 'finished';
      this.winner = {
        team: 'student',
        reason: `${finalWinners.map((w) => w.name).join('、')} 成功拿齊鑰匙與違禁品並安全溜回寢室！`,
        winners: finalWinners.map((w) => ({ id: w.id, name: w.name, timesCaught: w.timesCaught }))
      };
      this.addLog(`🎉 學生陣營獲勝！${this.winner.reason}`, 'win');
      return;
    }

    if (this._checkGuardWin()) {
      studentFrame.winnerTeam = 'guard';
      return;
    }

    // Round 1 double movement rule (official p.17)
    if (this.round === 1 && this.studentSubTurn === 1) {
      this.studentSubTurn = 2;
      this.addLog(`🌙 第 1 回合第 2 次移動：同學們再連續移動一次，之後宿管才出發！`, 'phase');
      return;
    }

    this._startGuardTurn();
  }

  _startGuardTurn() {
    this.phase = 'guard_turn';
    for (const g of this.guards) {
      g.stepsUsed = 0;
      g.extraStepActive = false;
      g.rerollActive = false;
      g.keenShiftActive = false;
      g.ranThisTurn = false;
      g.lastListenRoll = null;
      g.finishedTurn = false;
      g.turnPath = [g.nodeId];
      g.turnEvents = [];
      this._evaluateGuardChaseState(g);
    }
    const modeNote =
      this.guardPatrolMode === 'path_cards'
        ? '【官方路徑卡模式】請依路線巡邏，發現線索可偏離追捕！'
        : '每位須走 3–4 步步行聆聽，或 5–6 步奔跑追捕';
    this.addLog(`🔦 第 ${this.round} 回合・宿管巡邏開始！（${modeNote}）`, 'phase');
  }

  /**
   * 判定某位宿管在官方路徑卡模式下是否觸發偏離條件（官方 p.21 三大條件）：
   * ① 親眼看見學生 ② 場上有消失指示物 ③ 自己身旁有噪音指示物
   */
  _hasClueForGuard(guard) {
    const vision = computeGuardVision(guard.nodeId);
    const seesStudent = this.getStudents().some((s) => s.visible && !s.caught && vision.visibleNodes.has(s.nodeId));
    const hasVanished = this.vanishedTokens.length > 0;
    const hasNoiseNearMe = this.noiseTokens.some((n) => n.guardId === guard.id);
    return seesStudent || hasVanished || hasNoiseNearMe;
  }

  _evaluateGuardChaseState(guard) {
    if (this.guardPatrolMode !== 'path_cards') {
      guard.chaseUnlocked = true;
      guard.returningToRoute = false;
      return;
    }

    if (this._hasClueForGuard(guard)) {
      guard.chaseUnlocked = true;
      guard.returningToRoute = false;
      return;
    }

    guard.chaseUnlocked = false;
    if (guard.activeRouteNodes && guard.activeRouteNodes.length > 0) {
      const endHexNode = guard.activeRouteNodes[guard.activeRouteNodes.length - 1];
      if (guard.nodeId === endHexNode) {
        // Already standing at the end hexagon (e.g. finished a chase on the hub): complete route so next card can be picked!
        guard.lastCompletedRouteNodes = [...guard.activeRouteNodes];
        guard.activePathCardId = null;
        guard.activeRouteName = null;
        guard.activeRouteColor = null;
        guard.activeRouteNodes = [];
        guard.returningToRoute = false;
      } else {
        guard.returningToRoute = !guard.activeRouteNodes.includes(guard.nodeId);
      }
    } else {
      guard.returningToRoute = false;
    }
  }

  /**
   * 取得目前起點與該宿管位置相符的所有可用巡邏路徑卡（無卡可抽時自動將已棄卡重洗）
   */
  getAvailablePathCardsForGuard(guard) {
    if (this.guardPatrolMode !== 'path_cards') return [];
    const collect = (idList) => {
      const results = [];
      for (const cid of idList) {
        const card = PATROL_CARD_BY_ID[cid];
        if (!card) continue;
        if (card.isUTurn) {
          const prev = guard.lastCompletedRouteNodes;
          if (prev && prev.length >= 2 && prev[prev.length - 1] === guard.nodeId) {
            const reversed = [...prev].reverse();
            results.push({
              id: card.id,
              name: `${card.name}（原路折返）`,
              color: card.color,
              isUTurn: true,
              nodes: reversed,
              destLabel: NODE_BY_ID[reversed[reversed.length - 1]]?.label || ''
            });
          }
          continue;
        }
        if (card.nodes[0] === guard.nodeId) {
          results.push({
            id: card.id,
            name: card.name,
            color: card.color,
            isUTurn: false,
            nodes: [...card.nodes],
            destLabel: NODE_BY_ID[card.nodes[card.nodes.length - 1]]?.label || ''
          });
        } else if (card.nodes[card.nodes.length - 1] === guard.nodeId) {
          const rev = [...card.nodes].reverse();
          results.push({
            id: card.id,
            name: `${card.name}（反向）`,
            color: card.color,
            isUTurn: false,
            nodes: rev,
            destLabel: NODE_BY_ID[rev[rev.length - 1]]?.label || ''
          });
        }
      }
      return results;
    };

    let options = collect(this.availablePathCardIds);
    // If deck has no matching cards starting at guard.nodeId, recycle discarded non-active route cards
    if (options.length === 0) {
      const activeIds = new Set(this.guards.map((g) => g.activePathCardId).filter(Boolean));
      const allIds = PATROL_PATH_CARDS.map((c) => c.id).filter((id) => !activeIds.has(id));
      const recycled = collect(allIds);
      if (recycled.length > 0) {
        this.availablePathCardIds = allIds;
        options = recycled;
      }
    }
    return options;
  }

  /**
   * 宿管選擇一張起點相符的巡邏路徑卡
   */
  selectGuardPathCard(playerId, { guardId, cardId }) {
    if (this.phase !== 'guard_turn') return { ok: false, error: '目前不是宿管巡邏階段' };
    if (this.guardPatrolMode !== 'path_cards') return { ok: false, error: '本局為自由巡邏模式，無需抽取路徑卡' };

    const guard = this.guards.find((g) => g.id === guardId);
    if (!guard || guard.controllerId !== playerId) return { ok: false, error: '無權操作該宿管' };
    if (guard.finishedTurn) return { ok: false, error: `${guard.name} 本回合已結束移動` };
    if (guard.activeRouteNodes && guard.activeRouteNodes.length > 0) {
      return { ok: false, error: `${guard.name} 目前已有進行中的巡邏路線` };
    }

    const options = this.getAvailablePathCardsForGuard(guard);
    const chosen = options.find((c) => c.id === cardId);
    if (!chosen) return { ok: false, error: '這張路徑卡無法從目前位置出發' };

    this.availablePathCardIds = this.availablePathCardIds.filter((id) => id !== cardId);
    guard.activePathCardId = chosen.id;
    guard.activeRouteName = chosen.name;
    guard.activeRouteColor = chosen.color;
    guard.activeRouteNodes = [...chosen.nodes];
    guard.returningToRoute = false;

    this.addLog(`🗺️ ${guard.name} 選取巡邏路徑「${chosen.name}」（終點：${chosen.destLabel}）`);
    this.updatedAt = Date.now();
    return { ok: true };
  }

  /**
   * 計算該宿管在目前規則與狀態下「完全合法的下一步目標集合」
   */
  _computeGuardLegalMoves(guard) {
    const empty = { walk: {}, run: {} };
    if (this.phase !== 'guard_turn' || guard.finishedTurn) return empty;

    const walkMax = GUARD_MODES.walk.maxSteps + (guard.extraStepActive ? 1 : 0);
    const runMax = GUARD_MODES.run.maxSteps + (guard.extraStepActive ? 1 : 0);
    const remWalk = Math.max(0, walkMax - guard.stepsUsed);
    const remRun = Math.max(0, runMax - guard.stepsUsed);
    if (remRun <= 0) return empty;

    // Free patrol OR unlocked chase: any reachable node!
    if (this.guardPatrolMode !== 'path_cards' || guard.chaseUnlocked) {
      return {
        walk: remWalk > 0 ? getReachableNodes(guard.nodeId, remWalk, true) : {},
        run: getReachableNodes(guard.nodeId, remRun, true)
      };
    }

    // Must select a path card first if none assigned!
    if (!guard.activeRouteNodes || guard.activeRouteNodes.length === 0) {
      // Edge case: if guard somehow ended chase off-hub without a route, allow moving toward nearest hub
      const hubOptions = this.getAvailablePathCardsForGuard(guard);
      if (hubOptions.length > 0) return empty;
      // Otherwise let them walk freely to nearest hub
      return {
        walk: remWalk > 0 ? getReachableNodes(guard.nodeId, remWalk, true) : {},
        run: getReachableNodes(guard.nodeId, remRun, true)
      };
    }

    // Returning to route via shortest path (official p.21)
    if (guard.returningToRoute) {
      const targetSet = new Set(guard.activeRouteNodes);
      // Find shortest distance from current node to any node on activeRouteNodes
      const bestPaths = [];
      let minD = 999;
      for (const rNode of targetSet) {
        const sp = findShortestPath(guard.nodeId, rNode, true);
        if (!sp) continue;
        const d = sp.length - 1;
        if (d < minD) {
          minD = d;
          bestPaths.length = 0;
          bestPaths.push(sp);
        } else if (d === minD) {
          bestPaths.push(sp);
        }
      }
      const walk = {};
      const run = {};
      for (const sp of bestPaths) {
        for (let step = 1; step < sp.length && step <= remRun; step++) {
          const nid = sp[step];
          if (step <= remWalk) walk[nid] = Math.min(walk[nid] ?? 99, step);
          run[nid] = Math.min(run[nid] ?? 99, step);
        }
      }
      return { walk, run };
    }

    // Normal on-route patrol: forward along activeRouteNodes up to end hexagon
    const idx = guard.activeRouteNodes.indexOf(guard.nodeId);
    if (idx < 0) return empty;
    const walk = {};
    const run = {};
    for (let step = 1; step <= remRun && idx + step < guard.activeRouteNodes.length; step++) {
      const nid = guard.activeRouteNodes[idx + step];
      if (step <= remWalk) walk[nid] = step;
      run[nid] = step;
    }
    return { walk, run };
  }

  /**
   * 宿管使用自己的 1 次性祝福卡
   */
  useGuardBlessing(playerId, { guardId }) {
    if (this.phase !== 'guard_turn') return { ok: false, error: '目前不是宿管巡邏階段' };
    const guard = this.guards.find((g) => g.id === guardId);
    if (!guard || guard.controllerId !== playerId) return { ok: false, error: '無權操作該宿管' };
    if (guard.finishedTurn) return { ok: false, error: `${guard.name} 本回合已完成移動` };
    if (!guard.blessing || guard.blessing.used) return { ok: false, error: `${guard.name} 的祝福卡已用完` };

    guard.blessing.used = true;
    const bid = guard.blessing.id;
    if (bid === 'extra_step') {
      guard.extraStepActive = true;
      this.addLog(`👟 ${guard.name} 使用「疾步巡查」：本回合步行可走 5 步、奔跑可走 7 步！`, 'card');
    } else if (bid === 'reroll_die') {
      guard.rerollActive = true;
      this.addLog(`🎲 ${guard.name} 使用「敏銳重骰」：本回合聆聽擲骰自動取較高點數！`, 'card');
    } else if (bid === 'keen_shift') {
      guard.keenShiftActive = true;
      this.addLog(`👂 ${guard.name} 使用「順風耳」：本回合聆聽距離額外 +1！`, 'card');
    }
    this.updatedAt = Date.now();
    return { ok: true };
  }

  /**
   * 宿管即時移動（每步自動更新面向角度、判定區域視線與當場抓人！）
   */
  moveGuardStep(playerId, { guardId, targetNodeId }) {
    if (this.phase !== 'guard_turn') return { ok: false, error: '目前不是宿管巡邏階段' };
    const guard = this.guards.find((g) => g.id === guardId);
    if (!guard) return { ok: false, error: '找不到巡邏角色' };
    if (guard.controllerId !== playerId) return { ok: false, error: '你無法操作這位宿管' };
    if (guard.finishedTurn) return { ok: false, error: `${guard.name} 本回合已完成移動` };

    const walkMax = GUARD_MODES.walk.maxSteps + (guard.extraStepActive ? 1 : 0);
    const runMax = GUARD_MODES.run.maxSteps + (guard.extraStepActive ? 1 : 0);

    // Path Cards Mode enforcement (official p.20-21)
    let spath = null;
    if (this.guardPatrolMode === 'path_cards' && !guard.chaseUnlocked) {
      const availCards = this.getAvailablePathCardsForGuard(guard);
      if ((!guard.activeRouteNodes || guard.activeRouteNodes.length === 0) && availCards.length > 0) {
        return { ok: false, error: `請先為 ${guard.name} 選擇一張巡邏路徑卡！` };
      }
      const legal = this._computeGuardLegalMoves(guard);
      if (legal.run[targetNodeId] === undefined) {
        return {
          ok: false,
          error: guard.returningToRoute
            ? '目前無線索，須沿最短路徑返回原本的巡邏路線！'
            : '官方路徑卡模式：目前無線索，請沿著彩色的巡邏路線前進！'
        };
      }
      if (!guard.returningToRoute && guard.activeRouteNodes.length > 0) {
        const currIdx = guard.activeRouteNodes.indexOf(guard.nodeId);
        const destIdx = guard.activeRouteNodes.indexOf(targetNodeId);
        if (currIdx >= 0 && destIdx > currIdx) {
          spath = guard.activeRouteNodes.slice(currIdx, destIdx + 1);
        }
      }
    }

    if (!spath) {
      spath = findShortestPath(guard.nodeId, targetNodeId, true);
    }
    if (!spath || spath.length < 2) {
      return { ok: false, error: '請點擊其他可抵達的格子移動' };
    }
    const neededSteps = spath.length - 1;
    if (guard.stepsUsed + neededSteps > runMax) {
      return { ok: false, error: `剩餘步數不足（最多還可走 ${runMax - guard.stepsUsed} 步）` };
    }

    const spottedEvents = [];
    const capturedEvents = [];

    for (let i = 0; i < spath.length - 1; i++) {
      const a = spath[i];
      const b = spath[i + 1];
      guard.facingAngle = computeFacingAngle(a, b, guard.facingAngle);
      guard.nodeId = b;
      guard.stepsUsed += 1;
      guard.stats.totalSteps += 1;
      if (!guard.turnPath) guard.turnPath = [a];
      guard.turnPath.push(b);
      if (guard.stepsUsed > walkMax) {
        guard.ranThisTurn = true;
      }

      // Check returning-to-route completion & route end hexagon completion (official p.20)
      let completedRouteHex = false;
      if (this.guardPatrolMode === 'path_cards' && guard.activeRouteNodes.length > 0) {
        if (guard.returningToRoute && guard.activeRouteNodes.includes(b)) {
          guard.returningToRoute = false;
          this.addLog(`🗺️ ${guard.name} 已返回原巡邏路線「${guard.activeRouteName}」`);
        }
        const endHexNode = guard.activeRouteNodes[guard.activeRouteNodes.length - 1];
        if (!guard.chaseUnlocked && b === endHexNode) {
          guard.lastCompletedRouteNodes = [...guard.activeRouteNodes];
          const finishedName = guard.activeRouteName;
          guard.activePathCardId = null;
          guard.activeRouteName = null;
          guard.activeRouteColor = null;
          guard.activeRouteNodes = [];
          guard.returningToRoute = false;
          completedRouteHex = true;
          guard.stats.routesCompleted += 1;
          this.addLog(`⬡ ${guard.name} 抵達「${finishedName}」終點！請選取下一張路徑卡繼續巡邏`);
        }
      }

      const vision = computeGuardVision(guard.nodeId);
      for (const s of this.getStudents()) {
        // Official p.22: A student in their own dorm cannot be caught; already-caught student cannot be caught again
        if (s.nodeId === guard.nodeId && s.nodeId !== s.dormNodeId && !s.caught) {
          this._captureStudent(guard, s, '當場抓獲');
          capturedEvents.push(s.name);
          guard.turnEvents.push({ stepIndex: guard.turnPath.length - 1, type: 'captured', text: `🚨 抓獲 ${s.name}！` });
        } else if (!s.visible && vision.visibleNodes.has(s.nodeId)) {
          s.visible = true;
          guard.stats.spots += 1;
          this.vanishedTokens = this.vanishedTokens.filter((v) => v.studentId !== s.id);
          spottedEvents.push({ name: s.name, nodeLabel: NODE_BY_ID[s.nodeId].label });
          guard.turnEvents.push({ stepIndex: guard.turnPath.length - 1, type: 'spotted', text: `🔦 發現 ${s.name}！` });
          this.addLog(`🔦 ${guard.name} 在 ${NODE_BY_ID[s.nodeId].label} 發現了 ${s.name}！`, 'alert');
          if (this.guardPatrolMode === 'path_cards' && !guard.chaseUnlocked) {
            guard.chaseUnlocked = true;
            guard.returningToRoute = false;
            this.addLog(`🔓 ${guard.name} 發現目標，本回合可偏離路線自由追捕！`, 'warn');
          }
        }
      }

      if (this._checkGuardWin()) {
        return { ok: true, spottedEvents, capturedEvents, gameOver: true };
      }
      // Pause multi-step walk if spotted, captured, or reached end hexagon (to pick next path card)!
      if (spottedEvents.length > 0 || capturedEvents.length > 0 || completedRouteHex) {
        break;
      }
    }

    this.updatedAt = Date.now();
    return { ok: true, spottedEvents, capturedEvents };
  }

  /**
   * 結束宿管移動（依官方 p.22：每位宿管至少須走 3 步！）
   */
  endGuardTurn(playerId, { guardId = null } = {}) {
    if (this.phase !== 'guard_turn') return { ok: false, error: '目前不是宿管巡邏階段' };
    const targets = guardId
      ? this.guards.filter((g) => g.id === guardId && g.controllerId === playerId)
      : this.guards.filter((g) => g.controllerId === playerId);

    if (targets.length === 0) return { ok: false, error: '沒有可結束行動的宿管' };

    for (const g of targets) {
      if (!g.finishedTurn && g.stepsUsed < GUARD_MODES.walk.minSteps) {
        return {
          ok: false,
          error: `${g.name} 至少須走 ${GUARD_MODES.walk.minSteps} 步（目前只走了 ${g.stepsUsed} 步）！`
        };
      }
    }

    for (const g of targets) {
      if (!g.finishedTurn) {
        if (g.ranThisTurn) g.stats.runTurns += 1;
        else g.stats.walkTurns += 1;
      }
      g.finishedTurn = true;
      g.listening = !g.ranThisTurn;
    }

    const allDone = this.guards.every((g) => g.finishedTurn);
    if (allDone) {
      this._finishGuardPhaseAndAdvance();
    }

    this.updatedAt = Date.now();
    return { ok: true, roundAdvanced: allDone };
  }

  _captureStudent(guard, student, reasonText) {
    this.guardCaptureScore += 1;
    guard.stats.captures += 1;
    student.timesCaught += 1;
    const lostWish = student.hasWish;
    student.hasWish = false; // Official p.18: loses secret wish, KEEPS key!
    student.caught = true;
    student.visible = true;
    this.vanishedTokens = this.vanishedTokens.filter((v) => v.studentId !== student.id);

    student.history.push({
      round: this.round,
      nodeId: student.nodeId,
      event: `被 ${guard.name} 抓到（須步行回寢室）`
    });

    const penaltyText = lostWish ? '，違禁品被沒收！' : '！';
    this.addLog(
      `🚨 ${guard.name}${reasonText}了 ${student.name}${penaltyText}須步行返回 ${NODE_BY_ID[student.dormNodeId].label}（抓捕 ${this.guardCaptureScore}/${this.guardCaptureTarget}）`,
      'capture'
    );
  }

  _recordGuardMatchFrame({ includeHearing = true, winnerTeam = null } = {}) {
    if (!this.matchReplay) return;
    const guardsSnap = this.guards.map((g) => ({
      id: g.id,
      name: g.name,
      avatar: g.avatar,
      color: g.color,
      path: g.turnPath && g.turnPath.length > 0 ? [...g.turnPath] : [g.nodeId],
      events: g.turnEvents ? [...g.turnEvents] : [],
      ranThisTurn: g.ranThisTurn,
      listenRoll: includeHearing ? g.lastListenRoll : null,
      heardTokens: includeHearing
        ? this.noiseTokens
            .filter((n) => n.guardId === g.id)
            .map((n) => ({ id: n.id, nodeId: n.nodeId, sourceLabel: n.sourceLabel }))
        : []
    }));

    this.matchReplay.frames.push({
      type: 'guard_turn',
      round: this.round,
      label: `第 ${this.round} 回合・宿管巡邏`,
      guards: guardsSnap,
      studentSnapshots: this.getStudents().map((s) => ({
        id: s.id,
        nodeId: s.nodeId,
        hasKey: s.hasKey,
        hasWish: s.hasWish,
        caught: s.caught,
        visible: s.visible
      })),
      winnerTeam
    });
    return guardsSnap;
  }

  _checkGuardWin() {
    if (this.guardCaptureScore >= this.guardCaptureTarget) {
      const endedDuringGuardTurn = this.phase === 'guard_turn';
      for (const g of this.guards) {
        if (!g.finishedTurn && g.stepsUsed > 0) {
          if (g.ranThisTurn) g.stats.runTurns += 1;
          else g.stats.walkTurns += 1;
          g.finishedTurn = true;
        }
      }
      if (endedDuringGuardTurn) {
        this._recordGuardMatchFrame({ includeHearing: false, winnerTeam: 'guard' });
      }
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

  /**
   * 階段 2c（清空舊標記）→ 階段 2d（步行宿管各自擲骰聆聽）→ 階段 3（推進回合）
   */
  _finishGuardPhaseAndAdvance() {
    if (this._checkGuardWin()) return;

    // 2c. Remove all old noise & vanished tokens from the board (official p.22)
    this.noiseTokens = [];
    this.vanishedTokens = [];

    // 2d. Roll for hearing noise for each guard who Walked (official p.22)
    const students = this.getStudents();
    const listenSummaries = [];
    for (const g of this.guards) {
      if (!g.listening) {
        g.lastListenRoll = null;
        listenSummaries.push(`${g.name}：奔跑(不聽聲)`);
        continue;
      }

      let die = this.rollD6();
      let rerolledFrom = null;
      if (g.rerollActive) {
        const die2 = this.rollD6();
        if (die2 > die) {
          rerolledFrom = die;
          die = die2;
        }
      }
      const guardHearing = die + (g.keenShiftActive ? 1 : 0);
      g.stats.listenRolls += 1;
      g.stats.listenSum += guardHearing;
      g.lastListenRoll = { die, rerolledFrom, bonus: g.keenShiftActive ? 1 : 0, total: guardHearing };

      let heardCount = 0;
      for (const s of students) {
        if (s.visible || s.caught) continue;
        const threshold = guardHearing + s.lastNoiseMod + (s.activeQuietShift ? -1 : 0);
        if (threshold < 1) continue;
        const spath = findShortestPath(g.nodeId, s.nodeId, true);
        if (!spath) continue;
        const dist = spath.length - 1;
        if (dist > 0 && dist <= threshold) {
          heardCount++;
          g.stats.noisesHeard += 1;
          this.noiseTokens.push({
            id: createId('noi', this.rng),
            nodeId: spath[1],
            guardId: g.id,
            guardName: g.name,
            sourceLabel: `${g.name}聆聽(${guardHearing})`,
            round: this.round
          });
        }
      }
      listenSummaries.push(`${g.name}：步行聆聽骰 ${guardHearing}${heardCount > 0 ? `(聽到${heardCount}聲🔊)` : ''}`);
    }

    this.addLog(`👂 階段 2d 巡邏聆聽：${listenSummaries.join('｜')}`, this.noiseTokens.length > 0 ? 'warn' : 'info');

    // Save end-of-round Guard Movement & Hearing Replay Snapshot for animated playback on every client!
    const guardsSnap = this._recordGuardMatchFrame({
      includeHearing: true,
      winnerTeam: this.round >= MAX_ROUNDS ? 'guard' : null
    });
    this.lastGuardReplay = {
      id: createId('rep', this.rng),
      round: this.round,
      guards: guardsSnap || []
    };

    // Phase 3: Advance round marker
    if (this.round >= MAX_ROUNDS) {
      this.phase = 'finished';
      this.winner = {
        team: 'guard',
        reason: `黎明破曉（第 ${MAX_ROUNDS} 回合結束）！沒有學生成功帶著違禁品溜回寢室。`,
        winners: this.getGuardPlayers().map((p) => ({ id: p.id, name: p.name }))
      };
      this.addLog(`🌅 天亮了！宿管陣營守住宵禁獲勝！`, 'win');
      return;
    }

    this.round += 1;
    this.studentSubTurn = 1;
    this.phase = 'student_turn';
    this.addLog(`🌙 第 ${this.round}/${MAX_ROUNDS} 回合・學生潛行階段！`, 'phase');
  }

  resetToLobby() {
    this.phase = 'lobby';
    this.round = 1;
    this.studentSubTurn = 1;
    this.guards = [];
    this.noiseTokens = [];
    this.vanishedTokens = [];
    this.lastGuardReplay = null;
    this.matchReplay = null;
    this.guardCaptureScore = 0;
    this.winner = null;
    for (const p of this.players.values()) {
      p.team = null;
      p.pendingMove = null;
      p.visible = false;
      p.caught = false;
      p.hasKey = false;
      p.hasWish = false;
      p.timesCaught = 0;
      p.lastSteps = null;
      p.lastSpeedCode = null;
      p.lastSpeedName = null;
      p.blessing = null;
      p.history = [];
    }
    this.addLog('🔄 房主重置了房間，準備開始下一局！', 'phase');
    this.updatedAt = Date.now();
  }

  /**
   * 伺服器防偷窺狀態投影（Fog-of-War）
   */
  getStateForPlayer(viewerId) {
    const viewer = this.players.get(viewerId) || null;
    const isFinished = this.phase === 'finished';
    const allGuardsVision = this.guards.length > 0
      ? computeAllGuardsVision(this.guards)
      : { visibleZones: new Set(), visibleNodes: new Set() };

    const studentsPublic = this.getStudents().map((s) => {
      const canSeeSecret = isFinished || s.id === viewerId;
      const canSeePosition = isFinished || s.id === viewerId || s.visible;
      return {
        id: s.id,
        name: s.name,
        isBot: s.isBot,
        connected: s.connected,
        avatarIndex: s.avatarIndex,
        color: s.color,
        dormNodeId: s.dormNodeId,
        visible: s.visible,
        caught: s.caught,
        submitted: Boolean(s.pendingMove),
        timesCaught: s.timesCaught,
        lastSteps: s.lastSteps,
        lastNoiseMod: s.lastSteps === null ? null : s.lastNoiseMod + (s.activeQuietShift ? -1 : 0),
        lastSpeedCode: s.lastSpeedCode,
        lastSpeedName: s.lastSpeedName,
        nodeId: canSeePosition ? s.nodeId : null,
        ...(canSeeSecret
          ? {
              keyId: s.keyId,
              keyNodeId: s.keyNodeId,
              hasKey: s.hasKey,
              wishId: s.wishId,
              wishNodeId: s.wishNodeId,
              hasWish: s.hasWish,
              blessing: s.blessing,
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
      guardPatrolMode: this.guardPatrolMode,
      selfId: viewerId,
      selfTeam: viewer?.team || null,
      players: playersLobby,
      students: studentsPublic,
      guards: this.guards.map((g) => {
        const isGuardViewer = viewer?.team === 'guard' || isFinished;
        const availCards =
          this.guardPatrolMode === 'path_cards' &&
          this.phase === 'guard_turn' &&
          !g.finishedTurn &&
          !g.chaseUnlocked &&
          g.activeRouteNodes.length === 0 &&
          g.controllerId === viewerId
            ? this.getAvailablePathCardsForGuard(g)
            : [];
        return {
          id: g.id,
          name: g.name,
          badge: g.badge,
          avatar: g.avatar,
          color: g.color,
          controllerId: g.controllerId,
          nodeId: g.nodeId,
          facingAngle: g.facingAngle,
          stepsUsed: g.stepsUsed,
          minSteps: GUARD_MODES.walk.minSteps,
          walkLimit: GUARD_MODES.walk.maxSteps + (g.extraStepActive ? 1 : 0),
          runLimit: GUARD_MODES.run.maxSteps + (g.extraStepActive ? 1 : 0),
          ranThisTurn: g.ranThisTurn,
          listening: g.listening,
          lastListenRoll: g.lastListenRoll,
          finishedTurn: g.finishedTurn,
          activePathCardId: g.activePathCardId,
          activeRouteName: g.activeRouteName,
          activeRouteColor: g.activeRouteColor,
          activeRouteNodes: g.activeRouteNodes,
          chaseUnlocked: g.chaseUnlocked,
          returningToRoute: g.returningToRoute,
          needsPathCard: availCards.length > 0,
          availablePathCards: availCards,
          legalMoves:
            this.phase === 'guard_turn' && g.controllerId === viewerId
              ? this._computeGuardLegalMoves(g)
              : { walk: {}, run: {} },
          blessing: isGuardViewer ? g.blessing : null,
          stats: isFinished ? { ...g.stats } : null,
          controllerName: this.players.get(g.controllerId)?.name || '',
          patrolHint: g.patrolHint
        };
      }),
      guardCaptureScore: this.guardCaptureScore,
      guardCaptureTarget: this.guardCaptureTarget,
      visibleZones: [...allGuardsVision.visibleZones],
      visibleNodes: [...allGuardsVision.visibleNodes],
      noiseTokens: this.noiseTokens,
      vanishedTokens: this.vanishedTokens,
      lastGuardReplay: this.lastGuardReplay,
      matchReplay: isFinished ? this.matchReplay : null,
      logs: this.logs,
      winner: this.winner
    };
  }
}
