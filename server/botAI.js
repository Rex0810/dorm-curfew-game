import { ADJACENCY } from '../shared/mapData.js';
import { computeAllGuardsVision, findShortestPath, getReachableNodes, GUARD_MODES } from '../shared/rules.js';

/**
 * 電腦玩家（AI Bot）決策模組 — 支援官方第二版規則（上鎖門、被抓回房、宿管最少 3 步）
 */
export function runBotActionsForRoom(game) {
  let didAction = false;

  if (game.phase === 'student_turn') {
    const vision = computeAllGuardsVision(game.guards);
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
  // If caught & visible, MUST walk 3-4 steps along shortest path toward own dorm
  if (student.caught && student.visible) {
    const full = findShortestPath(student.nodeId, student.dormNodeId, student.hasKey) || [student.nodeId];
    const dist = full.length - 1;
    const steps = Math.min(4, dist);
    return { path: full.slice(0, steps + 1) };
  }

  const goalNodeId = !student.hasKey
    ? student.keyNodeId
    : !student.hasWish
      ? student.wishNodeId
      : student.dormNodeId;

  const spath = findShortestPath(student.nodeId, goalNodeId, student.hasKey) || [student.nodeId];

  let nearestGuardDist = 99;
  for (const g of game.guards) {
    const p = findShortestPath(g.nodeId, student.nodeId, true);
    if (p) nearestGuardDist = Math.min(nearestGuardDist, p.length - 1);
  }

  let desiredMax = 4;
  if (game.round === 1 || nearestGuardDist >= 6) desiredMax = 5;
  else if (nearestGuardDist <= 3) desiredMax = 2;

  const distToGoal = spath.length - 1;
  if (distToGoal <= 5 && !vision.visibleNodes.has(goalNodeId)) {
    return { path: spath };
  }

  let bestLen = Math.min(spath.length, desiredMax + 1);
  while (bestLen > 1 && vision.visibleNodes.has(spath[bestLen - 1])) {
    bestLen--;
  }

  let chosenPath = spath.slice(0, bestLen);

  // If stuck in guard vision, flee to any reachable safe node
  if (vision.visibleNodes.has(chosenPath[chosenPath.length - 1])) {
    const reachable = getReachableNodes(student.nodeId, 4, student.hasKey);
    const safeNodes = Object.keys(reachable).filter((nid) => !vision.visibleNodes.has(nid));
    if (safeNodes.length > 0) {
      safeNodes.sort((a, b) => {
        const pa = findShortestPath(a, goalNodeId, student.hasKey)?.length ?? 99;
        const pb = findShortestPath(b, goalNodeId, student.hasKey)?.length ?? 99;
        return pa - pb;
      });
      chosenPath = findShortestPath(student.nodeId, safeNodes[0], student.hasKey) || [student.nodeId];
    }
  }

  return { path: chosenPath };
}

function decideAndRunGuardBotTurn(game, guard, botPlayerId) {
  const walkMax = GUARD_MODES.walk.maxSteps + (guard.extraStepActive ? 1 : 0);
  const runMax = GUARD_MODES.run.maxSteps + (guard.extraStepActive ? 1 : 0);
  const minSteps = GUARD_MODES.walk.minSteps;

  // Path Cards Mode handling for Bot Guard!
  if (game.guardPatrolMode === 'path_cards' && !guard.chaseUnlocked) {
    let safety = 0;
    while (game.phase === 'guard_turn' && !guard.finishedTurn && guard.stepsUsed < walkMax && safety < 10) {
      safety++;
      if (!guard.chaseUnlocked && guard.activeRouteNodes.length === 0) {
        const cards = game.getAvailablePathCardsForGuard(guard);
        if (cards.length > 0) {
          const nonUTurn = cards.filter((c) => !c.isUTurn);
          const pick = (nonUTurn.length > 0 ? nonUTurn : cards)[Math.floor(game.rng() * (nonUTurn.length > 0 ? nonUTurn.length : cards.length))];
          game.selectGuardPathCard(botPlayerId, { guardId: guard.id, cardId: pick.id });
        }
      }
      if (guard.chaseUnlocked) break; // Spotted someone mid-route -> switch to chase logic below!

      const legal = game._computeGuardLegalMoves(guard);
      const walkEntries = Object.entries(legal.walk);
      if (walkEntries.length === 0) break;
      // Pick the furthest legal walk step (keeps hearing ON!)
      walkEntries.sort((a, b) => b[1] - a[1]);
      const [dest] = walkEntries[0];
      const res = game.moveGuardStep(botPlayerId, { guardId: guard.id, targetNodeId: dest });
      if (res.gameOver || game.phase !== 'guard_turn') return;
    }

    if (game.phase === 'guard_turn' && !guard.finishedTurn && !guard.chaseUnlocked) {
      if (guard.stepsUsed >= minSteps) {
        game.endGuardTurn(botPlayerId, { guardId: guard.id });
        return;
      }
    }
  }

  const visibleStudents = game.getStudents().filter((s) => s.visible && !s.caught);
  let targetNode = null;
  let allowRun = false;

  if (visibleStudents.length > 0) {
    visibleStudents.sort((a, b) => {
      const da = findShortestPath(guard.nodeId, a.nodeId, true)?.length ?? 99;
      const db = findShortestPath(guard.nodeId, b.nodeId, true)?.length ?? 99;
      return da - db;
    });
    targetNode = visibleStudents[0].nodeId;
    const dist = (findShortestPath(guard.nodeId, targetNode, true)?.length ?? 99) - 1;
    allowRun = dist <= runMax && dist > walkMax;
  } else if (game.vanishedTokens.length > 0) {
    const v = game.vanishedTokens[0];
    targetNode = v.nextNodeId || v.nodeId;
  } else if (game.noiseTokens.length > 0) {
    const mine = game.noiseTokens.find((n) => n.guardId === guard.id) || game.noiseTokens[0];
    targetNode = mine.nodeId;
  } else {
    const loop = guard.patrolHint || [];
    const idx = loop.indexOf(guard.nodeId);
    const nextIdx = idx >= 0 ? (idx + 4) % loop.length : 0;
    targetNode = loop[nextIdx] || ADJACENCY[guard.nodeId][0]?.to;
  }

  const budget = allowRun ? runMax : walkMax;
  if (targetNode && targetNode !== guard.nodeId) {
    const spath = findShortestPath(guard.nodeId, targetNode, true);
    if (spath && spath.length > 1) {
      const dest = spath[Math.min(spath.length - 1, budget)];
      const res = game.moveGuardStep(botPlayerId, { guardId: guard.id, targetNodeId: dest });
      if (res.gameOver || game.phase !== 'guard_turn') return;

      if (res.spottedEvents && res.spottedEvents.length > 0) {
        const spotted = game.getStudents().find((s) => s.visible && !s.caught);
        if (spotted) {
          const chasePath = findShortestPath(guard.nodeId, spotted.nodeId, true);
          const rem = runMax - guard.stepsUsed;
          if (chasePath && chasePath.length > 1 && rem > 0) {
            const chaseDest = chasePath[Math.min(chasePath.length - 1, rem)];
            game.moveGuardStep(botPlayerId, { guardId: guard.id, targetNodeId: chaseDest });
          }
        }
      }
    }
  }

  // Ensure minimum 3 steps rule (official p.22)
  let safety = 0;
  while (game.phase === 'guard_turn' && guard.stepsUsed < minSteps && safety < 6) {
    safety++;
    const neighbors = ADJACENCY[guard.nodeId] || [];
    if (neighbors.length === 0) break;
    const pick = neighbors[safety % neighbors.length].to;
    const res = game.moveGuardStep(botPlayerId, { guardId: guard.id, targetNodeId: pick });
    if (res.gameOver || game.phase !== 'guard_turn') return;
  }

  if (game.phase === 'guard_turn' && !guard.finishedTurn) {
    game.endGuardTurn(botPlayerId, { guardId: guard.id });
  }
}
