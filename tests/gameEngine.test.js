import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADJACENCY,
  EDGES,
  KEYS,
  MAP_WIDTH,
  NODE_BY_ID,
  NODES,
  ZONES
} from '../shared/mapData.js';
import {
  computeGuardVision,
  findShortestPath,
  MAX_ROUNDS
} from '../shared/rules.js';
import { DormCurfewGame } from '../server/gameEngine.js';
import { runBotActionsForRoom } from '../server/botAI.js';

function fixedRng(values) {
  let i = 0;
  return () => {
    const v = values[i % values.length];
    i++;
    return v;
  };
}

test('Grand 146-node Campus Map is fully connected and all 6 colored keys are reachable without locked doors', () => {
  assert.ok(NODES.length >= 140, `Expected >= 140 nodes, got ${NODES.length}`);
  assert.ok(Object.keys(ZONES).length >= 36, 'Expected rich multi-zone asymmetric layout');
  for (const n of NODES) {
    const path = findShortestPath('OFFICE_W', n.id, true);
    assert.ok(path && path.length >= 1, `Node ${n.id} reachable for guard`);
  }
  for (const k of KEYS) {
    const p = findShortestPath('D1', k.nodeId, false);
    assert.ok(p && p.length >= 2, `Key ${k.id} (${k.nodeId}) must be reachable without locked doors`);
  }
  for (const e of EDGES) {
    assert.ok(ADJACENCY[e.from].some((x) => x.to === e.to));
    assert.ok(ADJACENCY[e.to].some((x) => x.to === e.from));
  }
});

test('Balanced mission pairing guarantees cross-half Key<->Wish separation (>=9 steps & >=half map width) and long round trips', () => {
  const game = new DormCurfewGame('BAL148', { rng: fixedRng([0.11, 0.37, 0.73, 0.19, 0.89, 0.53, 0.27, 0.63]) });
  game.addPlayer({ id: 'g1', name: '教官', preferredRole: 'guard' });
  for (let i = 1; i <= 6; i++) {
    game.addPlayer({ id: `s${i}`, name: `學生${i}`, preferredRole: 'student' });
  }
  assert.equal(game.startGame('g1').ok, true);

  for (const s of game.getStudents()) {
    const p1 = findShortestPath(s.dormNodeId, s.keyNodeId, false);
    const p2 = findShortestPath(s.keyNodeId, s.wishNodeId, true);
    const p3 = findShortestPath(s.wishNodeId, s.dormNodeId, true);
    const d2 = p2.length - 1;
    const total = (p1.length - 1) + d2 + (p3.length - 1);
    const kn = NODE_BY_ID[s.keyNodeId];
    const wn = NODE_BY_ID[s.wishNodeId];
    const px = Math.hypot(kn.x - wn.x, kn.y - wn.y);
    assert.ok(d2 >= 9, `Student ${s.name} Key->Wish too close (${d2} steps)`);
    assert.ok(px >= MAP_WIDTH / 2, `Student ${s.name} Key->Wish pixel span too close (${px.toFixed(0)}px)`);
    assert.ok(total >= 28, `Student ${s.name} route too short (${total} steps)`);
  }
});

test('Host can manually assign any player role or one-click randomize roles in lobby', () => {
  const game = new DormCurfewGame('HOST1', { rng: fixedRng([0.2, 0.7, 0.4, 0.9]) });
  game.addPlayer({ id: 'h1', name: '房主' });
  game.addPlayer({ id: 'p2', name: '阿明' });
  game.addPlayer({ id: 'p3', name: '小芸' });

  assert.equal(game.hostAssignRole('p2', 'p3', 'guard').ok, false);
  assert.equal(game.hostAssignRole('h1', 'p2', 'guard').ok, true);
  assert.equal(game.hostAssignRole('h1', 'p3', 'student').ok, true);
  assert.equal(game.players.get('p2').preferredRole, 'guard');
  assert.equal(game.players.get('p3').preferredRole, 'student');

  assert.equal(game.hostRandomizeRoles('h1').ok, true);
  const guards = [...game.players.values()].filter((p) => p.preferredRole === 'guard');
  const students = [...game.players.values()].filter((p) => p.preferredRole === 'student');
  assert.equal(guards.length, 1);
  assert.equal(students.length, 2);
});

test('Asymmetric Zone Vision: 7-dot East Glass Hall & 13-dot offset Courtyard vs student curtain pockets', () => {
  // Guard in East Grand Glass Hall sees all 7 vertical dots EG1..EG7, NOT NE2 past curtain, NOT EV1 past curtain, NOT PC1 past door
  const vHall = computeGuardVision('EG2');
  assert.equal(vHall.visibleNodes.size, 7);
  assert.ok(vHall.visibleNodes.has('EG1'));
  assert.ok(vHall.visibleNodes.has('EG7'));
  assert.equal(vHall.visibleNodes.has('NE2'), false, 'North curtain blocks sight');
  assert.equal(vHall.visibleNodes.has('EV1'), false, 'South vestibule curtain blocks sight');
  assert.equal(vHall.visibleNodes.has('PC1'), false, 'Computer lab door blocks sight');

  // Guard in Central Offset Courtyard sees all 13 yard nodes, NOT horizontal greenhouse bush or vertical drying rack!
  const vYard = computeGuardVision('YARD_C');
  assert.equal(vYard.visibleNodes.size, 13);
  assert.ok(vYard.visibleNodes.has('Y_N1'));
  assert.ok(vYard.visibleNodes.has('Y_S2'));
  assert.equal(vYard.visibleNodes.has('BUSH1'), false, 'Greenhouse bush curtain island shields student');
  assert.equal(vYard.visibleNodes.has('RACK1'), false, 'Drying rack curtain island shields student');

  // Guard in Snack main hall does NOT see students hiding behind curtain in snack_back!
  const vSnack = computeGuardVision('SNK2');
  assert.ok(vSnack.visibleNodes.has('SNK4'));
  assert.equal(vSnack.visibleNodes.has('SNK_B1'), false, 'Snack backroom curtain shields student');

  // Interior curtains inside large rooms: Guard in Cafeteria Dining (CAFE2) does NOT see Kitchen (CAFE5) in the SAME zone!
  const vCafeDining = computeGuardVision('CAFE2');
  assert.ok(vCafeDining.visibleNodes.has('CAFE1'));
  assert.ok(vCafeDining.visibleNodes.has('CAFE3'));
  assert.equal(vCafeDining.visibleNodes.has('CAFE4'), false, 'Interior cafeteria curtain blocks sight to kitchen');
  assert.equal(vCafeDining.visibleNodes.has('CAFE5'), false, 'Interior cafeteria curtain blocks sight to kitchen');

  // Interior curtain in Gym: GYM2 sees main court (GYM2,3,5,6) but NOT west bleachers (GYM1,4)!
  const vGymCourt = computeGuardVision('GYM2');
  assert.ok(vGymCourt.visibleNodes.has('GYM6'));
  assert.equal(vGymCourt.visibleNodes.has('GYM1'), false, 'Interior gym curtain shields west bleachers');

  // Interior curtain in Library & PC Lab:
  assert.equal(computeGuardVision('LIB1').visibleNodes.has('LIB5'), false, 'Interior library curtain blocks south hall');
  assert.equal(computeGuardVision('PC1').visibleNodes.has('PC4'), false, 'Interior PC lab curtain blocks gaming corner');

  // Single-entrance dead-end rooms MUST have exactly 1 exit to outside their zone!
  for (const deadEndZone of ['key_e', 'roof_tank', 'inf_curt', 'club_nook', 'cafe_pantry', 'lib_stack']) {
    const exits = EDGES.filter((e) => {
      const za = NODE_BY_ID[e.from].zone;
      const zb = NODE_BY_ID[e.to].zone;
      return (za === deadEndZone) !== (zb === deadEndZone);
    });
    assert.equal(exits.length, 1, `Dead-end zone ${deadEndZone} should have exactly 1 exit, got ${exits.length}`);
  }
});

test('Unique colored keys & locked door restriction on 148-node asymmetric map', () => {
  const game = new DormCurfewGame('KEY148', { rng: fixedRng([0.1, 0.2, 0.3, 0.4, 0.5, 0.6]) });
  game.addPlayer({ id: 'g1', name: '教官', preferredRole: 'guard' });
  game.addPlayer({ id: 's1', name: '小明', preferredRole: 'student' });
  game.addPlayer({ id: 's2', name: '小美', preferredRole: 'student' });
  game.startGame('g1');

  const s1 = game.players.get('s1');
  const s2 = game.players.get('s2');
  assert.notEqual(s1.keyId, s2.keyId);
  assert.notEqual(s1.wishId, s2.wishId);

  // WN3 -> SNK4 is a locked_door
  s1.nodeId = 'WN3';
  s1.hasKey = false;
  s1.keyId = 'key_red';
  s1.keyNodeId = 'KW2';

  assert.equal(game.submitStudentMove('s1', { path: ['WN3', 'SNK4'] }).ok, false);

  // Move to own red key KW2 via WN1 -> KW1 -> KW2 (2 steps, Sneak noiseMod -2)
  s1.nodeId = 'WN1';
  assert.equal(game.submitStudentMove('s1', { path: ['WN1', 'KW1', 'KW2'] }).ok, true);
  assert.equal(game.submitStudentMove('s2', { path: [s2.nodeId] }).ok, true);
  assert.equal(s1.hasKey, true);

  // Guard view must see each student's lastSteps and lastNoiseMod (for deduction!)
  const guardView = game.getStateForPlayer('g1');
  const gViewS1 = guardView.students.find((st) => st.id === 's1');
  const gViewS2 = guardView.students.find((st) => st.id === 's2');
  assert.equal(gViewS1.lastSteps, 2);
  assert.equal(gViewS1.lastNoiseMod, -2);
  assert.equal(gViewS2.lastSteps, 0);
  assert.equal(gViewS2.lastNoiseMod, -3);

  // Now student can traverse locked_door WN3 -> SNK4
  game.phase = 'student_turn';
  s1.nodeId = 'WN3';
  assert.equal(game.submitStudentMove('s1', { path: ['WN3', 'SNK4'] }).ok, true);
});

test('Guard movement records lastGuardReplay with full path and hearing roll, and enforces min 3 steps', () => {
  const game = new DormCurfewGame('REP148', { rng: fixedRng([0.85]) });
  game.addPlayer({ id: 'g1', name: '教官', preferredRole: 'guard' });
  game.addPlayer({ id: 's1', name: '小明', preferredRole: 'student' });
  game.startGame('g1');

  const s1 = game.players.get('s1');
  s1.nodeId = 'D1';
  assert.equal(game.submitStudentMove('s1', { path: ['D1'] }).ok, true);
  assert.equal(game.submitStudentMove('s1', { path: ['D1'] }).ok, true);
  assert.equal(game.phase, 'guard_turn');

  // Chief walks 3 steps: OFFICE_W -> OFF_NW -> NW6 -> NW5
  assert.equal(game.moveGuardStep('g1', { guardId: 'chief', targetNodeId: 'NW5' }).ok, true);
  // Warden walks 3 steps: OFFICE_E -> BC3 -> BC2 -> EG1
  assert.equal(game.moveGuardStep('g1', { guardId: 'warden', targetNodeId: 'EG1' }).ok, true);
  assert.equal(game.endGuardTurn('g1').ok, true);

  assert.equal(game.phase, 'student_turn');
  assert.equal(game.round, 2);
  assert.ok(game.lastGuardReplay);
  assert.deepEqual(game.lastGuardReplay.guards[0].path, ['OFFICE_W', 'OFF_NW', 'NW6', 'NW5']);
  assert.ok(game.lastGuardReplay.guards[0].listenRoll.total >= 1);
});

test('Official Path Cards Mode works end-to-end on 148-node asymmetric campus', () => {
  const game = new DormCurfewGame('PC148', { rng: fixedRng([0.15, 0.55, 0.35, 0.75, 0.25]) });
  game.addPlayer({ id: 'g1', name: '教官', preferredRole: 'guard' });
  game.addPlayer({ id: 's1', name: '小明', preferredRole: 'student' });

  assert.equal(game.hostSetPatrolMode('g1', 'path_cards').ok, true);
  assert.equal(game.startGame('g1').ok, true);

  const s1 = game.players.get('s1');
  s1.nodeId = 'D6';
  assert.equal(game.submitStudentMove('s1', { path: ['D6'] }).ok, true);
  assert.equal(game.submitStudentMove('s1', { path: ['D6'] }).ok, true);

  const chief = game.guards.find((g) => g.id === 'chief');
  assert.equal(game.selectGuardPathCard('g1', { guardId: 'chief', cardId: 'pc_offw_yard' }).ok, true);
  // Off-route move rejected
  assert.equal(game.moveGuardStep('g1', { guardId: 'chief', targetNodeId: 'OFF_NW' }).ok, false);
  // On-route move to YARD_C (4 steps: OFFICE_W -> OFFICE_C -> Y_N1 -> Y_CL -> YARD_C) completes hexagon!
  assert.equal(game.moveGuardStep('g1', { guardId: 'chief', targetNodeId: 'YARD_C' }).ok, true);
  assert.equal(chief.activeRouteNodes.length, 0);
  assert.ok(game.getAvailablePathCardsForGuard(chief).some((c) => c.isUTurn));

  // Full Bot AI game in BOTH free & path_cards modes!
  for (const mode of ['free', 'path_cards']) {
    const botGame = new DormCurfewGame(`BOT_${mode}`, { guardPatrolMode: mode, rng: fixedRng([0.21, 0.63, 0.41, 0.87, 0.14]) });
    botGame.addPlayer({ id: 'bg', name: '教官Bot', isBot: true, preferredRole: 'guard' });
    botGame.addPlayer({ id: 'bs1', name: '學生Bot1', isBot: true, preferredRole: 'student' });
    botGame.addPlayer({ id: 'bs2', name: '學生Bot2', isBot: true, preferredRole: 'student' });
    botGame.startGame('bg');

    let safety = 0;
    while (botGame.phase !== 'finished' && safety < 180) {
      const acted = runBotActionsForRoom(botGame);
      assert.equal(acted, true, `${mode} bot should act`);
      safety++;
    }
    assert.equal(botGame.phase, 'finished');
    assert.ok(botGame.round <= MAX_ROUNDS);
  }
});

test('Game over exposes chief and warden performance stats regardless of which team wins', () => {
  // 1) Guard victory path
  const gWin = new DormCurfewGame('STAT_G', { rng: fixedRng([0.2, 0.7, 0.4, 0.8]) });
  gWin.addPlayer({ id: 'g1', name: '教官玩家', preferredRole: 'guard' });
  gWin.addPlayer({ id: 'g2', name: '舍監玩家', preferredRole: 'guard' });
  gWin.addPlayer({ id: 's1', name: '學生A', preferredRole: 'student' });
  gWin.addPlayer({ id: 's2', name: '學生B', preferredRole: 'student' });
  assert.equal(gWin.startGame('g1').ok, true);

  // Mid-game stats should not be exposed yet
  const midState = gWin.getStateForPlayer('s1');
  assert.equal(midState.guards[0].stats, null);

  // Force guard_turn and test chief spotting (pauses on NW6) -> capturing (reaches NW5)
  gWin.phase = 'guard_turn';
  gWin.guardCaptureTarget = 1;
  const chiefCtrl = gWin.guards.find((g) => g.id === 'chief').controllerId;
  const wardenCtrl = gWin.guards.find((g) => g.id === 'warden').controllerId;
  const s1 = gWin.players.get('s1');
  s1.nodeId = 'NW5'; // inside hall_nw_e
  const step1 = gWin.moveGuardStep(chiefCtrl, { guardId: 'chief', targetNodeId: 'NW5' });
  assert.equal(step1.ok, true);
  assert.equal(step1.spottedEvents.length, 1); // spotted on NW6, paused before capture
  const step2 = gWin.moveGuardStep(chiefCtrl, { guardId: 'chief', targetNodeId: 'NW5' });
  assert.equal(step2.ok, true);
  assert.equal(step2.gameOver, true);

  assert.equal(gWin.phase, 'finished');
  assert.equal(gWin.winner.team, 'guard');
  const finGuardState = gWin.getStateForPlayer('s1');
  const chief = finGuardState.guards.find((g) => g.id === 'chief');
  const warden = finGuardState.guards.find((g) => g.id === 'warden');
  assert.equal(chief.controllerName, gWin.players.get(chiefCtrl).name);
  assert.equal(warden.controllerName, gWin.players.get(wardenCtrl).name);
  assert.equal(chief.stats.captures, 1);
  assert.equal(chief.stats.spots, 1); // spotted s1 on NH6 before capturing on NH5
  assert.equal(chief.stats.totalSteps, 3);
  assert.equal(chief.stats.walkTurns, 1);

  // 2) Student victory path
  const sWin = new DormCurfewGame('STAT_S', { rng: fixedRng([0.9, 0.3, 0.6, 0.1]) });
  sWin.addPlayer({ id: 'g1', name: '單人宿管', preferredRole: 'guard' });
  sWin.addPlayer({ id: 's1', name: '飛毛腿', preferredRole: 'student' });
  assert.equal(sWin.startGame('g1').ok, true);

  const runner = sWin.players.get('s1');
  runner.hasKey = true;
  runner.hasWish = true;
  runner.nodeId = runner.dormNodeId;
  assert.equal(sWin.submitStudentMove('s1', { path: [runner.dormNodeId] }).ok, true);
  assert.equal(sWin.phase, 'finished');
  assert.equal(sWin.winner.team, 'student');

  const finStudentState = sWin.getStateForPlayer('g1');
  for (const g of finStudentState.guards) {
    assert.ok(g.stats && typeof g.stats.captures === 'number');
    assert.equal(g.controllerName, '單人宿管');
  }

  // Verify full-match all-player replay is hidden mid-game and exposed at game over with student & guard frames
  assert.equal(midState.matchReplay, null, 'matchReplay must stay hidden during active game');
  assert.ok(finGuardState.matchReplay, 'matchReplay exposed on guard win');
  assert.ok(finGuardState.matchReplay.frames.some((f) => f.type === 'guard_turn'));

  assert.ok(finStudentState.matchReplay, 'matchReplay exposed on student win');
  assert.equal(finStudentState.matchReplay.initialStudents.length, 1);
  assert.equal(finStudentState.matchReplay.initialGuards.length, 2);
  const lastStudentFrame = finStudentState.matchReplay.frames[finStudentState.matchReplay.frames.length - 1];
  assert.equal(lastStudentFrame.type, 'student_turn');
  assert.equal(lastStudentFrame.winnerTeam, 'student');
  assert.equal(lastStudentFrame.moves[0].escaped, true);
  assert.ok(lastStudentFrame.moves[0].events.some((e) => e.type === 'win'));
});
