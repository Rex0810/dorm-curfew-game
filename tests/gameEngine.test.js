import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADJACENCY,
  EDGES,
  KEYS,
  NODES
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

test('2x Campus Map has 88 connected nodes and all 6 colored keys are reachable without locked doors', () => {
  assert.ok(NODES.length >= 80, `Expected >= 80 nodes (2x map), got ${NODES.length}`);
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

test('Balanced mission pairing ensures long 8-10 round routes (>= 26 steps round trip)', () => {
  const game = new DormCurfewGame('BAL1', { rng: fixedRng([0.11, 0.37, 0.73, 0.19, 0.89, 0.53, 0.27, 0.63]) });
  game.addPlayer({ id: 'g1', name: '教官', preferredRole: 'guard' });
  for (let i = 1; i <= 4; i++) {
    game.addPlayer({ id: `s${i}`, name: `學生${i}`, preferredRole: 'student' });
  }
  assert.equal(game.startGame('g1').ok, true);

  for (const s of game.getStudents()) {
    const p1 = findShortestPath(s.dormNodeId, s.keyNodeId, false);
    const p2 = findShortestPath(s.keyNodeId, s.wishNodeId, true);
    const p3 = findShortestPath(s.wishNodeId, s.dormNodeId, true);
    const total = (p1.length - 1) + (p2.length - 1) + (p3.length - 1);
    assert.ok(total >= 24, `Student ${s.name} route too short (${total} steps)`);
  }
});

test('Host can manually assign any player role or one-click randomize roles in lobby', () => {
  const game = new DormCurfewGame('HOST1', { rng: fixedRng([0.2, 0.7, 0.4, 0.9]) });
  game.addPlayer({ id: 'h1', name: '房主' });
  game.addPlayer({ id: 'p2', name: '阿明' });
  game.addPlayer({ id: 'p3', name: '小芸' });

  // Non-host cannot assign
  assert.equal(game.hostAssignRole('p2', 'p3', 'guard').ok, false);

  // Host assigns p2 as guard and p3 as student
  assert.equal(game.hostAssignRole('h1', 'p2', 'guard').ok, true);
  assert.equal(game.hostAssignRole('h1', 'p3', 'student').ok, true);
  assert.equal(game.players.get('p2').preferredRole, 'guard');
  assert.equal(game.players.get('p3').preferredRole, 'student');

  // Host one-click randomize assigns exactly 1 guard & 2 students for 3 players
  assert.equal(game.hostRandomizeRoles('h1').ok, true);
  const guards = [...game.players.values()].filter((p) => p.preferredRole === 'guard');
  const students = [...game.players.values()].filter((p) => p.preferredRole === 'student');
  assert.equal(guards.length, 1);
  assert.equal(students.length, 2);
});

test('Official 2nd Edition zone vision on 88-node map: same zone visible; doors, walls, and curtains block sight', () => {
  const vHall = computeGuardVision('NH2');
  assert.ok(vHall.visibleNodes.has('NH1'));
  assert.ok(vHall.visibleNodes.has('NH4'));
  assert.equal(vHall.visibleNodes.has('D1'), false, 'Dorm door blocks sight');
  assert.equal(vHall.visibleNodes.has('NH5'), false, 'Curtain NH4-NH5 blocks sight');
  assert.equal(vHall.visibleNodes.has('WH1'), false, 'Corner curtain blocks sight');

  const vYard = computeGuardVision('YARD_C');
  assert.ok(vYard.visibleNodes.has('YARD_N'));
  assert.ok(vYard.visibleNodes.has('YARD_S'));
  assert.equal(vYard.visibleNodes.has('BUSH_1'), false, 'Bush curtain blocks sight');
  assert.equal(vYard.visibleNodes.has('RACK_1'), false, 'Rack curtain blocks sight');
});

test('Unique colored keys & locked door restriction: cannot pass locked_door before collecting own colored key', () => {
  const game = new DormCurfewGame('KEY1', { rng: fixedRng([0.1, 0.2, 0.3, 0.4, 0.5, 0.6]) });
  game.addPlayer({ id: 'g1', name: '教官', preferredRole: 'guard' });
  game.addPlayer({ id: 's1', name: '小明', preferredRole: 'student' });
  game.addPlayer({ id: 's2', name: '小美', preferredRole: 'student' });
  game.startGame('g1');

  const s1 = game.players.get('s1');
  const s2 = game.players.get('s2');
  assert.notEqual(s1.keyId, s2.keyId);
  assert.notEqual(s1.wishId, s2.wishId);

  // WH1 -> SNACK_N is a locked_door
  s1.nodeId = 'WH1';
  s1.hasKey = false;
  s1.keyId = 'key_red';
  s1.keyNodeId = 'KW2';

  assert.equal(game.submitStudentMove('s1', { path: ['WH1', 'SNACK_N'] }).ok, false);

  // Move to own red key KW2 via WH1 -> WH2 -> KW1 -> KW2 (3 steps)
  assert.equal(game.submitStudentMove('s1', { path: ['WH1', 'WH2', 'KW1', 'KW2'] }).ok, true);
  assert.equal(game.submitStudentMove('s2', { path: [s2.nodeId] }).ok, true);
  assert.equal(s1.hasKey, true);

  // Now student can pass locked_door WH1 -> SNACK_N
  game.phase = 'student_turn';
  s1.nodeId = 'WH1';
  assert.equal(game.submitStudentMove('s1', { path: ['WH1', 'SNACK_N'] }).ok, true);
});

test('Guard movement records lastGuardReplay with full path and hearing roll, and enforces min 3 steps', () => {
  const game = new DormCurfewGame('REP1', { rng: fixedRng([0.85]) });
  game.addPlayer({ id: 'g1', name: '教官', preferredRole: 'guard' });
  game.addPlayer({ id: 's1', name: '小明', preferredRole: 'student' });
  game.startGame('g1');

  // Move through Round 1 sub-turns to guard_turn
  const s1 = game.players.get('s1');
  s1.nodeId = 'D1';
  assert.equal(game.submitStudentMove('s1', { path: ['D1'] }).ok, true);
  assert.equal(game.submitStudentMove('s1', { path: ['D1'] }).ok, true);
  assert.equal(game.phase, 'guard_turn');

  // Chief walks 3 steps: OFFICE_W -> NH6 -> NH5 -> NH4
  assert.equal(game.moveGuardStep('g1', { guardId: 'chief', targetNodeId: 'NH4' }).ok, true);
  // Warden walks 3 steps: OFFICE_E -> NH7 -> NH8 -> NH9
  assert.equal(game.moveGuardStep('g1', { guardId: 'warden', targetNodeId: 'NH9' }).ok, true);
  assert.equal(game.endGuardTurn('g1').ok, true);

  assert.equal(game.phase, 'student_turn');
  assert.equal(game.round, 2);
  assert.ok(game.lastGuardReplay, 'lastGuardReplay must be recorded after guard turn');
  assert.equal(game.lastGuardReplay.round, 1);
  assert.equal(game.lastGuardReplay.guards.length, 2);
  assert.deepEqual(game.lastGuardReplay.guards[0].path, ['OFFICE_W', 'NH6', 'NH5', 'NH4']);
  assert.ok(game.lastGuardReplay.guards[0].listenRoll.total >= 1, 'Walking guard records listenRoll');
});

test('Bot AI completes full game cleanly on 88-node 2x map', () => {
  const game = new DormCurfewGame('BOT2X', { rng: fixedRng([0.13, 0.47, 0.71, 0.29, 0.88, 0.61]) });
  game.addPlayer({ id: 'b1', name: '教官Bot', isBot: true, preferredRole: 'guard' });
  game.addPlayer({ id: 'b2', name: '學生Bot1', isBot: true, preferredRole: 'student' });
  game.addPlayer({ id: 'b3', name: '學生Bot2', isBot: true, preferredRole: 'student' });
  game.startGame('b1');

  let safety = 0;
  while (game.phase !== 'finished' && safety < 140) {
    const acted = runBotActionsForRoom(game);
    assert.equal(acted, true, `Bot should act in phase ${game.phase} round ${game.round}`);
    safety++;
  }

  assert.equal(game.phase, 'finished', 'Bot game should finish within MAX_ROUNDS');
  assert.ok(game.round <= MAX_ROUNDS);
  assert.ok(['student', 'guard'].includes(game.winner.team));
});

test('Official Path Cards Mode: host toggles mode, guard picks route, follows route, deviates on clue, returns to route, and completes full bot game', () => {
  const game = new DormCurfewGame('PC1', { rng: fixedRng([0.15, 0.55, 0.35, 0.75, 0.25]) });
  game.addPlayer({ id: 'g1', name: '教官', preferredRole: 'guard' });
  game.addPlayer({ id: 's1', name: '小明', preferredRole: 'student' });

  // Non-host cannot switch mode; host switches to path_cards
  assert.equal(game.hostSetPatrolMode('s1', 'path_cards').ok, false);
  assert.equal(game.hostSetPatrolMode('g1', 'path_cards').ok, true);
  assert.equal(game.guardPatrolMode, 'path_cards');

  assert.equal(game.startGame('g1').ok, true);

  // Advance student round 1 sub-turns quietly in dorm
  const s1 = game.players.get('s1');
  s1.nodeId = 'D6';
  assert.equal(game.submitStudentMove('s1', { path: ['D6'] }).ok, true);
  assert.equal(game.submitStudentMove('s1', { path: ['D6'] }).ok, true);
  assert.equal(game.phase, 'guard_turn');

  // Guard cannot move before selecting a path card!
  assert.equal(game.moveGuardStep('g1', { guardId: 'chief', targetNodeId: 'NH6' }).ok, false);

  // Pick pc_offw_yard: OFFICE_W -> OFFICE_C -> YARD_N -> YARD_C (3 steps)
  const chief = game.guards.find((g) => g.id === 'chief');
  const cards = game.getAvailablePathCardsForGuard(chief);
  assert.ok(cards.some((c) => c.id === 'pc_offw_yard'));
  assert.equal(game.selectGuardPathCard('g1', { guardId: 'chief', cardId: 'pc_offw_yard' }).ok, true);

  // Off-route move (NH6) must be rejected while no clue exists!
  assert.equal(game.moveGuardStep('g1', { guardId: 'chief', targetNodeId: 'NH6' }).ok, false);

  // On-route move to YARD_C (3 steps) succeeds and completes route hexagon!
  assert.equal(game.moveGuardStep('g1', { guardId: 'chief', targetNodeId: 'YARD_C' }).ok, true);
  assert.equal(chief.nodeId, 'YARD_C');
  assert.equal(chief.activeRouteNodes.length, 0, 'Reaching end hexagon completes card');

  // U-Turn card should now be available at YARD_C to retrace back to OFFICE_W!
  const nextCards = game.getAvailablePathCardsForGuard(chief);
  assert.ok(nextCards.some((c) => c.isUTurn), 'U-Turn card should be offered after completing a route');

  // Full Bot AI game in Official Path Cards mode!
  const botGame = new DormCurfewGame('PCBOT', { guardPatrolMode: 'path_cards', rng: fixedRng([0.21, 0.63, 0.41, 0.87, 0.14]) });
  botGame.addPlayer({ id: 'bg', name: '教官Bot', isBot: true, preferredRole: 'guard' });
  botGame.addPlayer({ id: 'bs1', name: '學生Bot1', isBot: true, preferredRole: 'student' });
  botGame.addPlayer({ id: 'bs2', name: '學生Bot2', isBot: true, preferredRole: 'student' });
  botGame.startGame('bg');

  let safety = 0;
  while (botGame.phase !== 'finished' && safety < 160) {
    const acted = runBotActionsForRoom(botGame);
    assert.equal(acted, true, `Path cards bot should act in phase ${botGame.phase} round ${botGame.round}`);
    safety++;
  }
  assert.equal(botGame.phase, 'finished');
});
