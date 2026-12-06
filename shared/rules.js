import { ADJACENCY, EDGE_BY_ID, EDGES, NODE_BY_ID, NODES } from './mapData.js';

export const MAX_ROUNDS = 15;
export const MAX_PLAYERS = 8;
export const MIN_PLAYERS = 2;

export const SPEED_MODES = [
  { id: 'still', name: '原地屏息', minSteps: 0, maxSteps: 0, noiseMod: -3, desc: '0 步｜噪音修正 -3' },
  { id: 'sneak', name: '躡手躡腳', minSteps: 1, maxSteps: 2, noiseMod: -2, desc: '1–2 步｜噪音修正 -2' },
  { id: 'walk', name: '快步前行', minSteps: 3, maxSteps: 4, noiseMod: -1, desc: '3–4 步｜噪音修正 -1' },
  { id: 'run', name: '拔腿狂奔', minSteps: 5, maxSteps: 5, noiseMod: 0, desc: '5 步｜噪音修正 0' }
];

export const GUARD_MODES = {
  patrol: { id: 'patrol', name: '巡邏聆聽', maxSteps: 4, listen: true, desc: '最多 4 步，並開啟下回合聽聲辨位' },
  sprint: { id: 'sprint', name: '全力追捕', maxSteps: 6, listen: false, desc: '最多 6 步，但移動太吵無法聽見腳步聲' }
};

export const STUDENT_CARDS = [
  {
    id: 'quiet_socks',
    name: '厚襪消音',
    icon: '🧦',
    desc: '本回合移動噪音額外 -3（幾乎無聲）',
    timing: 'student_move'
  },
  {
    id: 'sprint_boost',
    name: '百米衝刺',
    icon: '⚡',
    desc: '本回合最多可移動 6 步（噪音仍以奔跑計算）',
    timing: 'student_move'
  },
  {
    id: 'fake_coin',
    name: '丟硬幣引開',
    icon: '🪙',
    desc: '在指定相鄰或 2 步內地點製造假噪音干擾巡邏',
    timing: 'student_move'
  },
  {
    id: 'locker_hide',
    name: '躲進置物櫃',
    icon: '🚪',
    desc: '本回合結束至下輪巡邏前，免受區域視線偵測（除非被走上同一格）',
    timing: 'student_move'
  }
];

export const GUARD_CARDS = [
  {
    id: 'keen_hearing',
    name: '屏氣凝神',
    icon: '👂',
    desc: '本回合巡邏聆聽距離 +2（即使較遠也能聽見細微聲響）',
    timing: 'guard_move'
  },
  {
    id: 'flashlight_rush',
    name: '快步抄截',
    icon: '🔦',
    desc: '指定一名宿管本回合額外 +2 步移動力，且不失去聆聽能力',
    timing: 'guard_move'
  },
  {
    id: 'slam_doors',
    name: '緊急關門',
    icon: '🔒',
    desc: '立刻關閉兩名宿管目前所在區域連接的所有房門',
    timing: 'guard_move'
  }
];

export const STUDENT_COLORS = [
  '#38bdf8', // sky
  '#34d399', // emerald
  '#a78bfa', // violet
  '#f472b6', // pink
  '#fb923c', // orange
  '#facc15'  // yellow
];

export function getSpeedForSteps(steps, hasSprintCard = false) {
  if (steps === 0) return SPEED_MODES[0];
  if (steps <= 2) return SPEED_MODES[1];
  if (steps <= 4) return SPEED_MODES[2];
  if (steps === 5 || (hasSprintCard && steps === 6)) return SPEED_MODES[3];
  return null;
}

/**
 * 計算兩節點之間的最短路徑（節點 ID 陣列，含起點與終點）
 */
export function findShortestPath(startId, targetId) {
  if (startId === targetId) return [startId];
  const visited = new Set([startId]);
  const queue = [[startId]];
  while (queue.length > 0) {
    const path = queue.shift();
    const curr = path[path.length - 1];
    for (const edge of ADJACENCY[curr] || []) {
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
export function getReachableNodes(startId, maxSteps) {
  const dist = { [startId]: 0 };
  const queue = [startId];
  while (queue.length > 0) {
    const curr = queue.shift();
    const d = dist[curr];
    if (d >= maxSteps) continue;
    for (const edge of ADJACENCY[curr] || []) {
      if (dist[edge.to] === undefined) {
        dist[edge.to] = d + 1;
        queue.push(edge.to);
      }
    }
  }
  return dist;
}

/**
 * 驗證一條路徑是否合法（連續相鄰、步數不超過上限）
 */
export function validatePath(startId, pathNodes, maxSteps) {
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
    const neighbors = ADJACENCY[a] || [];
    if (!neighbors.some((n) => n.to === b)) {
      return { ok: false, error: `無法從 ${a} 直接移動至 ${b}` };
    }
  }
  return { ok: true, steps };
}

/**
 * 第二版簡化區域視線（Second Edition Simplified Zone Vision）：
 * 1. 巡邏者可見自己所在 zone 的所有節點
 * 2. 若該 zone 有「開啟中的房門（door === true）」，視線可穿透看到相鄰區域的所有節點
 * 3. 牆壁、關閉的門（door === false）與布簾／樹叢（curtain）一律阻擋視線
 */
export function computeGuardVision(guardNodeId, doors) {
  const startNode = NODE_BY_ID[guardNodeId];
  if (!startNode) return { visibleZones: new Set(), visibleNodes: new Set() };

  const baseZone = startNode.zone;
  const visibleZones = new Set([baseZone]);

  for (const edge of EDGES) {
    const aZone = NODE_BY_ID[edge.from].zone;
    const bZone = NODE_BY_ID[edge.to].zone;

    if (edge.type === 'door' && doors[edge.id]) {
      if (aZone === baseZone && bZone !== baseZone) {
        visibleZones.add(bZone);
      } else if (bZone === baseZone && aZone !== baseZone) {
        visibleZones.add(aZone);
      }
    }
  }

  const visibleNodes = new Set();
  for (const node of NODES) {
    if (visibleZones.has(node.zone)) {
      visibleNodes.add(node.id);
    }
  }

  return { visibleZones, visibleNodes };
}

/**
 * 合併所有巡邏者的視線範圍
 */
export function computeAllGuardsVision(guards, doors) {
  const visibleZones = new Set();
  const visibleNodes = new Set();
  for (const g of guards) {
    const res = computeGuardVision(g.nodeId, doors);
    for (const z of res.visibleZones) visibleZones.add(z);
    for (const n of res.visibleNodes) visibleNodes.add(n);
  }
  return { visibleZones, visibleNodes };
}

/**
 * 取得某個節點鄰接的所有門（方便玩家免費開關門）
 */
export function getAdjacentDoors(nodeId) {
  return (ADJACENCY[nodeId] || [])
    .filter((a) => a.type === 'door')
    .map((a) => ({
      edgeId: a.edgeId,
      to: a.to,
      edge: EDGE_BY_ID[a.edgeId]
    }));
}
