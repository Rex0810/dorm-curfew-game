import { ADJACENCY, NODE_BY_ID, NODES } from './mapData.js';

export const MAX_ROUNDS = 15;
export const MAX_PLAYERS = 8;
export const MIN_PLAYERS = 2;

/**
 * 官方第二版移動卡數值與噪音修正對照表（p.17, p.19）
 */
export const SPEED_MODES = [
  { id: 'still', code: 'ST', name: '停留屏息', minSteps: 0, maxSteps: 0, noiseMod: -3, desc: '0 步｜噪音修正 -3' },
  { id: 'sneak', code: 'SN', name: '躡手潛行', minSteps: 1, maxSteps: 2, noiseMod: -2, desc: '1–2 步｜噪音修正 -2' },
  { id: 'walk', code: 'W', name: '步行前進', minSteps: 3, maxSteps: 4, noiseMod: -1, desc: '3–4 步｜噪音修正 -1' },
  { id: 'run', code: 'R', name: '拔腿奔跑', minSteps: 1, maxSteps: 5, noiseMod: +1, desc: '5 步｜噪音修正 +1' }
];

/**
 * 宿管移動卡（官方 p.22）
 * 步行 (W): 3–4 步（階段 2d 可擲骰聆聽）
 * 奔跑 (R): 5–6 步（聽不到聲音）
 */
export const GUARD_MODES = {
  walk: { id: 'walk', code: 'W', name: '步行巡邏', minSteps: 3, maxSteps: 4, listen: true },
  run: { id: 'run', code: 'R', name: '奔跑追捕', minSteps: 5, maxSteps: 6, listen: false }
};

/**
 * 官方第二版 4 種祝福卡（Blessings, p.24）
 * 每人（與每位宿管）開局獲得 1 張秘密一次性祝福卡
 */
export const STUDENT_BLESSINGS = [
  {
    id: 'extra_step',
    name: '疾步祝福 (+1格)',
    icon: '👟',
    desc: '本回合移動步數上限 +1（潛行→3、步行→5、奔跑→6）'
  },
  {
    id: 'reroll_die',
    name: '幸運重骰',
    icon: '🎲',
    desc: '本回合噪音判定自動擲兩顆骰子，取對你較有利（較小）的點數'
  },
  {
    id: 'quiet_shift',
    name: '靜音護佑 (-1噪音)',
    icon: '🤫',
    desc: '本回合所有噪音判定距離額外 -1'
  },
  {
    id: 'fake_noise',
    name: '假噪音誘餌',
    icon: '🪙',
    desc: '階段 1c 直接在指定宿管旁產生 1 個假噪音指示物干擾追查'
  }
];

export const GUARD_BLESSINGS = [
  {
    id: 'extra_step',
    name: '疾步巡查 (+1格)',
    icon: '👟',
    desc: '本回合該宿管移動上限 +1（步行→5 仍可聆聽，奔跑→7）'
  },
  {
    id: 'reroll_die',
    name: '敏銳重骰',
    icon: '🎲',
    desc: '本回合聆聽擲骰自動擲兩次，取較大點數'
  },
  {
    id: 'keen_shift',
    name: '順風耳 (+1聽距)',
    icon: '👂',
    desc: '本回合該宿管聆聽距離額外 +1'
  }
];

export const STUDENT_COLORS = [
  '#38bdf8', // sky
  '#34d399', // emerald
  '#c084fc', // purple
  '#f472b6', // pink
  '#fb923c', // orange
  '#facc15'  // yellow
];

/**
 * 依實際移動步數決定移動卡（含 +1 格祝福卡彈性）
 */
export function getSpeedForSteps(steps, hasExtraStep = false) {
  if (steps === 0) return SPEED_MODES[0]; // ST (-3)
  if (steps <= (hasExtraStep ? 3 : 2)) return SPEED_MODES[1]; // SN (-2)
  if (steps <= (hasExtraStep ? 5 : 4)) return SPEED_MODES[2]; // W (-1)
  if (steps <= (hasExtraStep ? 6 : 5)) return SPEED_MODES[3]; // R (+1)
  return null;
}

/**
 * 檢查一條邊是否允許某角色通過
 * canPassLocked: 宿管一律 true；學生須 hasKey === true 才可通過 locked_door
 */
export function canTraverseEdge(edge, canPassLocked = true) {
  if (!edge) return false;
  if (edge.type === 'locked_door' && !canPassLocked) return false;
  return true;
}

/**
 * 計算兩節點之間的最短路徑
 * @param {boolean} canPassLocked - 噪音計算與宿管一律 true；學生移動看是否已持有鑰匙
 */
export function findShortestPath(startId, targetId, canPassLocked = true) {
  if (startId === targetId) return [startId];
  const visited = new Set([startId]);
  const queue = [[startId]];
  while (queue.length > 0) {
    const path = queue.shift();
    const curr = path[path.length - 1];
    for (const edge of ADJACENCY[curr] || []) {
      if (!canTraverseEdge(edge, canPassLocked)) continue;
      if (visited.has(edge.to)) continue;
      const nextPath = [...path, edge.to];
      if (edge.to === targetId) return nextPath;
      visited.add(edge.to);
      queue.push(nextPath);
    }
  }
  return null;
}

/**
 * 計算從起點在 maxSteps 步內可抵達的所有節點與最短步數
 */
export function getReachableNodes(startId, maxSteps, canPassLocked = true) {
  const dist = { [startId]: 0 };
  const queue = [startId];
  while (queue.length > 0) {
    const curr = queue.shift();
    const d = dist[curr];
    if (d >= maxSteps) continue;
    for (const edge of ADJACENCY[curr] || []) {
      if (!canTraverseEdge(edge, canPassLocked)) continue;
      if (dist[edge.to] === undefined) {
        dist[edge.to] = d + 1;
        queue.push(edge.to);
      }
    }
  }
  return dist;
}

/**
 * 驗證一條路徑是否合法（允許官方規則的來回折返，每一步皆需相鄰且可通行）
 */
export function validatePath(startId, pathNodes, maxSteps, canPassLocked = true) {
  if (!Array.isArray(pathNodes) || pathNodes.length === 0) {
    return { ok: false, error: '路徑不可為空' };
  }
  if (pathNodes[0] !== startId) {
    return { ok: false, error: '路徑起點與目前位置不符' };
  }
  const steps = pathNodes.length - 1;
  if (steps > maxSteps) {
    return { ok: false, error: `步數超過上限（最多 ${maxSteps} 步）` };
  }
  for (let i = 0; i < pathNodes.length - 1; i++) {
    const a = pathNodes[i];
    const b = pathNodes[i + 1];
    const edge = (ADJACENCY[a] || []).find((n) => n.to === b);
    if (!edge) {
      return { ok: false, error: `無法從 ${a} 直接移動至 ${b}` };
    }
    if (!canTraverseEdge(edge, canPassLocked)) {
      return { ok: false, error: '這是上鎖門 🔒，必須先拿到自己顏色的鑰匙才能通過！' };
    }
  }
  return { ok: true, steps };
}

/**
 * 官方第二版簡化區域視線（p.18 & p.21）＋大房間室內布簾隔間：
 * 「宿管可以看到目前所在房間、庭院或整段走廊中，未被布簾／門隔開的所有目標；
 *   視線無法穿透任何門、牆壁或布簾（包含大型區塊內部的隔間布簾）。」
 */
export function computeGuardVision(guardNodeId) {
  const startNode = NODE_BY_ID[guardNodeId];
  if (!startNode) return { visibleZones: new Set(), visibleNodes: new Set() };

  const baseZone = startNode.zone;
  const visibleZones = new Set([baseZone]);
  const visibleNodes = new Set([guardNodeId]);

  const queue = [guardNodeId];
  while (queue.length > 0) {
    const curr = queue.shift();
    for (const edge of ADJACENCY[curr] || []) {
      if (edge.type !== 'open') continue;
      const nextNode = NODE_BY_ID[edge.to];
      if (!nextNode || nextNode.zone !== baseZone) continue;
      if (!visibleNodes.has(edge.to)) {
        visibleNodes.add(edge.to);
        queue.push(edge.to);
      }
    }
  }
  return { visibleZones, visibleNodes };
}

export function computeAllGuardsVision(guards) {
  const visibleZones = new Set();
  const visibleNodes = new Set();
  for (const g of guards) {
    const res = computeGuardVision(g.nodeId);
    for (const z of res.visibleZones) visibleZones.add(z);
    for (const n of res.visibleNodes) visibleNodes.add(n);
  }
  return { visibleZones, visibleNodes };
}

/**
 * 計算兩節點之間的方向角度（度數，0°=向右、90°=向下、180°=向左、-90°=向上）
 */
export function computeFacingAngle(fromNodeId, toNodeId, fallback = 90) {
  const a = NODE_BY_ID[fromNodeId];
  const b = NODE_BY_ID[toNodeId];
  if (!a || !b || (a.x === b.x && a.y === b.y)) return fallback;
  return Math.round((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI);
}
