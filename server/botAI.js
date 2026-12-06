import { ADJACENCY } from '../shared/mapData.js';
import { computeAllGuardsVision, findShortestPath, getAdjacentDoors, getReachableNodes } from '../shared/rules.js';

/**
 * 電腦玩家（AI Bot）決策模組：讓單人測試或人數不足時也能輕鬆開局
 */
export function runBotActionsForRoom(game) {
  let didAction = false;

  if (game.phase === 'student_turn') {
    const vision = computeAllGuardsVision(game.guards, game.doors);
    for (const s of game.getStudents()) {
      if (!s.isBot || s.pendingMove) continue;
      const move = decideStudentBotMove(game, s, vision);
      const res = game.submitStudentMove(s.id, move);
      if (res.ok) didAction = true;
    }
  } else if (game.phase === 'guard_turn') {
    for (const g of game.guards) {
      const controller = game.players.get(g.controllerId);
      if (!controller?.isBot || g.finishedTurn) continue;
      decideAndRunGuardBotTurn(game, g, controller.id);
      didAction = true;
      if (game.phase !== 'guard_turn') break;
    }
  }

  return didAction;
}

function decideStudentBotMove(game, student, vision) {
  const goalNodeId = !student.hasKey
    ? student.keyNodeId
    : !student.hasWish
      ? student.wishNodeId
      : student.dormNodeId;

  const spath = findShortestPath(student.nodeId, goalNodeId) || [student.nodeId];

  // Distance to nearest guard
  let nearestGuardDist = 99;
  for (const g of game.guards) {
    const p = findShortestPath(g.nodeId, student.nodeId);
    if (p) nearestGuardDist = Math.min(nearestGuardDist, p.length - 1);
  }

  // Pick step budget: faster on Turn 1 or when far from guards, sneakier when close
  let desiredMax = 4;
  if (game.round === 1 || nearestGuardDist >= 6) desiredMax = 5;
  else if (nearestGuardDist <= 3) desiredMax = 2;

  // Try stopping directly on goal if reachable within 5 steps
  const distToGoal = spath.length - 1;
  if (distToGoal <= 5 && !vision.visibleNodes.has(goalNodeId)) {
    return buildSafeToggle(game, spath);
  }

  // Follow shortest path while avoiding ending inside guard vision
  let bestLen = Math.min(spath.length, desiredMax + 1);
  while (bestLen > 1 && vision.visibleNodes.has(spath[bestLen - 1])) {
    bestLen--;
  }

  let chosenPath = spath.slice(0, bestLen);

  // If currently spotted or stuck in vision, pick any reachable node out of vision
  if (vision.visibleNodes.has(chosenPath[chosenPath.length - 1])) {
    const reachable = getReachableNodes(student.nodeId, 4);
    const safeNodes = Object.keys(reachable).filter((nid) => !vision.visibleNodes.has(nid));
    if (safeNodes.length > 0) {
      safeNodes.sort((a, b) => {
        const pa = findShortestPath(a, goalNodeId)?.length ?? 99;
        const pb = findShortestPath(b, goalNodeId)?.length ?? 99;
        return pa - pb;
      });
      chosenPath = findShortestPath(student.nodeId, safeNodes[0]) || [student.nodeId];
    }
  }

  return buildSafeToggle(game, chosenPath);
}

function buildSafeToggle(game, path) {
  const endNode = path[path.length - 1];
  let toggleDoorId = null;
  // Close an open door right behind us if we just left a room/dorm
  if (path.length >= 2) {
    const prevNode = path[path.length - 2];
    const adj = getAdjacentDoors(endNode);
    const backDoor = adj.find((d) => d.to === prevNode);
    if (backDoor && !game.doors[backDoor.edgeId]) {
      // It will be opened as we walk through; toggle closes it back!
      toggleDoorId = backDoor.edgeId;
    }
  }
  return { path, toggleDoorId };
}

function decideAndRunGuardBotTurn(game, guard, botPlayerId) {
  const maxPatrol = 4 + guard.bonusSteps;
  const maxSprint = 6 + guard.bonusSteps;

  // 1. Visible student target
  const visibleStudents = game.getStudents().filter((s) => s.visible);
  let targetNode = null;
  let allowSprint = false;

  if (visibleStudents.length > 0) {
    visibleStudents.sort((a, b) => {
      const da = findShortestPath(guard.nodeId, a.nodeId)?.length ?? 99;
      const db = findShortestPath(guard.nodeId, b.nodeId)?.length ?? 99;
      return da - db;
    });
    targetNode = visibleStudents[0].nodeId;
    const dist = (findShortestPath(guard.nodeId, targetNode)?.length ?? 99) - 1;
    allowSprint = dist <= maxSprint && dist > maxPatrol;
  } else if (game.vanishedTokens.length > 0) {
    const v = game.vanishedTokens[0];
    targetNode = v.nextNodeId || v.nodeId;
  } else if (game.noiseTokens.length > 0) {
    const mine = game.noiseTokens.find((n) => n.guardId === guard.id) || game.noiseTokens[0];
    targetNode = mine.nodeId;
  } else {
    // Patrol hint loop
    const loop = guard.patrolHint || [];
    const idx = loop.indexOf(guard.nodeId);
    const nextIdx = idx >= 0 ? (idx + 3) % loop.length : 0;
    targetNode = loop[nextIdx] || ADJACENCY[guard.nodeId][0]?.to;
  }

  const budget = allowSprint ? maxSprint : maxPatrol;
  if (targetNode && targetNode !== guard.nodeId) {
    const spath = findShortestPath(guard.nodeId, targetNode);
    if (spath && spath.length > 1) {
      const dest = spath[Math.min(spath.length - 1, budget)];
      const res = game.moveGuardStep(botPlayerId, { guardId: guard.id, targetNodeId: dest });
      if (res.gameOver || game.phase !== 'guard_turn') return;

      // If someone got spotted mid-walk, try chasing them with remaining steps
      if (res.spottedEvents && res.spottedEvents.length > 0) {
        const spotted = game.getStudents().find((s) => s.visible);
        if (spotted) {
          const chasePath = findShortestPath(guard.nodeId, spotted.nodeId);
          const rem = maxSprint - guard.stepsUsed;
          if (chasePath && chasePath.length > 1 && rem > 0) {
            const chaseDest = chasePath[Math.min(chasePath.length - 1, rem)];
            game.moveGuardStep(botPlayerId, { guardId: guard.id, targetNodeId: chaseDest });
          }
        }
      }
    }
  }

  if (game.phase === 'guard_turn' && !guard.finishedTurn) {
    game.endGuardTurn(botPlayerId, { guardId: guard.id });
  }
}
