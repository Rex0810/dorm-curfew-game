import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADJACENCY,
  createInitialDoors,
  EDGES,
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

test('Map graph is fully connected and symmetric', () => {
  for (const n of NODES) {
    const path = findShortestPath('OFFICE_W', n.id);
    assert.ok(path && path.length >= 1, `Node ${n.id} should be reachable from OFFICE_W`);
  }
  for (const e of EDGES) {
    assert.ok(ADJACENCY[e.from].some((x) => x.to === e.to), `Edge ${e.id} forward missing`);
    assert.ok(ADJACENCY[e.to].some((x) => x.to === e.from), `Edge ${e.id} reverse missing`);
  }
});

test('Second Edition simplified zone vision: walls, closed doors, and curtains block sight; open doors expose adjacent zone', () => {
  const doors = createInitialDoors();

  // Guard in North Hall West (NH2): sees hall_nw (NH1, NH2, NH3)
  // Office door e_off_nh3 is open by default -> sees office too
  // Dorm doors are closed -> does NOT see D1/D2/D3
  // Curtain NH3-NH4 -> does NOT see hall_ne (NH4..NH6)
  // Curtain NH2-WH1 -> does NOT see hall_w (WH1..WH3)
  // Curtain NH2-KEY_W -> does NOT see KEY_W
  const v1 = computeGuardVision('NH2', doors);
  assert.ok(v1.visibleNodes.has('NH1'));
  assert.ok(v1.visibleNodes.has('NH3'));
  assert.ok(v1.visibleNodes.has('OFFICE_W'));
  assert.equal(v1.visibleNodes.has('D2'), false, 'Closed dorm door must block vision');
  assert.equal(v1.visibleNodes.has('NH4'), false, 'Curtain between NH3-NH4 must block vision');
  assert.equal(v1.visibleNodes.has('WH1'), false, 'Curtain between NH2-WH1 must block vision');
  assert.equal(v1.visibleNodes.has('KEY_W'), false, 'Curtain between NH2-KEY_W must block vision');

  // Open D2 door -> now guard in NH2 immediately sees D2!
  doors.e_d2 = true;
  const v2 = computeGuardVision('NH2', doors);
  assert.ok(v2.visibleNodes.has('D2'), 'Open dorm door must allow vision into dorm');

  // Guard in Central Courtyard (YARD_C) sees all yard nodes, NOT bush or rack behind curtains!
  const vYard = computeGuardVision('YARD_C', doors);
  assert.ok(vYard.visibleNodes.has('YARD_W'));
  assert.ok(vYard.visibleNodes.has('YARD_E'));
  assert.ok(vYard.visibleNodes.has('YARD_S'));
  assert.equal(vYard.visibleNodes.has('YARD_BUSH'), false, 'Bush curtain must shield hidden student');
  assert.equal(vYard.visibleNodes.has('YARD_RACK'), false, 'Laundry rack curtain must shield hidden student');
});

test('Round 1 grants students 2 consecutive movement sub-turns and enforces Fog of War', () => {
  const game = new DormCurfewGame('TEST', { rng: fixedRng([0.1, 0.2, 0.3, 0.4, 0.5, 0.6]) });
  game.addPlayer({ id: 'g1', name: '教官', preferredRole: 'guard' });
  game.addPlayer({ id: 's1', name: '小明', preferredRole: 'student' });
  game.addPlayer({ id: 's2', name: '小美', preferredRole: 'student' });

  const startRes = game.startGame('g1');
  assert.equal(startRes.ok, true);
  assert.equal(game.phase, 'student_turn');
  assert.equal(game.round, 1);
  assert.equal(game.studentSubTurn, 1);

  // Verify Fog-of-War: guard MUST NOT see hidden students' nodeId, key, or wish!
  const guardView = game.getStateForPlayer('g1');
  for (const st of guardView.students) {
    assert.equal(st.nodeId, null, 'Guard must not receive hidden student nodeId');
    assert.equal(st.keyNodeId, undefined, 'Guard must not receive student keyNodeId');
    assert.equal(st.wishNodeId, undefined, 'Guard must not receive student wishNodeId');
  }

  // Student sees own mission, NOT other student's position/mission
  const s1View = game.getStateForPlayer('s1');
  const s1Self = s1View.students.find((x) => x.id === 's1');
  const s2FromS1 = s1View.students.find((x) => x.id === 's2');
  assert.ok(s1Self.nodeId, 'Student sees own nodeId');
  assert.ok(s1Self.keyNodeId, 'Student sees own keyNodeId');
  assert.equal(s2FromS1.nodeId, null, 'Student must not see another hidden student');

  // Sub-turn 1: both students stay still -> transitions to sub-turn 2 (still round 1, student_turn)
  assert.equal(game.submitStudentMove('s1', { path: [s1Self.nodeId] }).ok, true);
  assert.equal(game.submitStudentMove('s2', { path: [game.players.get('s2').nodeId] }).ok, true);
  assert.equal(game.phase, 'student_turn');
  assert.equal(game.round, 1);
  assert.equal(game.studentSubTurn, 2);

  // Sub-turn 2: both students stay still -> transitions to guard_turn
  assert.equal(game.submitStudentMove('s1', { path: [s1Self.nodeId] }).ok, true);
  assert.equal(game.submitStudentMove('s2', { path: [game.players.get('s2').nodeId] }).ok, true);
  assert.equal(game.phase, 'guard_turn');
});

test('Opening a door exposes hidden student inside; stepping onto student captures them and confiscates wish', () => {
  const game = new DormCurfewGame('CAP1', { rng: fixedRng([0.5]) });
  game.addPlayer({ id: 'g1', name: '教官', preferredRole: 'guard' });
  game.addPlayer({ id: 's1', name: '小明', preferredRole: 'student' });
  game.startGame('g1');

  // Force deterministic positions for clear assertion
  const s1 = game.players.get('s1');
  s1.dormNodeId = 'D1';
  s1.nodeId = 'R_SNACK';
  s1.hasKey = true;
  s1.hasWish = true;
  s1.visible = false;

  const chief = game.guards.find((g) => g.id === 'chief');
  chief.nodeId = 'WH1';
  game.doors.e_snack_door = false;
  game.phase = 'guard_turn';

  // Door closed: student in R_SNACK is hidden
  assert.equal(s1.visible, false);

  // Guard opens e_snack_door -> student immediately spotted!
  const tog = game.toggleGuardDoor('g1', { guardId: 'chief', edgeId: 'e_snack_door' });
  assert.equal(tog.ok, true);
  assert.equal(s1.visible, true, 'Opening door into R_SNACK should expose student');

  // Guard steps onto R_SNACK -> captures student!
  const step = game.moveGuardStep('g1', { guardId: 'chief', targetNodeId: 'R_SNACK' });
  assert.equal(step.ok, true);
  assert.equal(game.guardCaptureScore, 1);
  assert.equal(s1.nodeId, 'D1', 'Captured student returns to own dorm');
  assert.equal(s1.hasKey, true, 'Captured student keeps key');
  assert.equal(s1.hasWish, false, 'Captured student loses secret wish');
});

test('Student wins immediately upon collecting Key, Wish, and returning to own Dorm', () => {
  const game = new DormCurfewGame('WIN1', { rng: fixedRng([0.2]) });
  game.addPlayer({ id: 'g1', name: '教官', preferredRole: 'guard' });
  game.addPlayer({ id: 's1', name: '小華', preferredRole: 'student' });
  game.startGame('g1');

  const s1 = game.players.get('s1');
  s1.dormNodeId = 'D1';
  s1.keyNodeId = 'KEY_W';
  s1.wishNodeId = 'R_SNACK';
  s1.nodeId = 'NH1';
  s1.hasKey = true;
  s1.hasWish = true;

  const res = game.submitStudentMove('s1', { path: ['NH1', 'D1'] });
  assert.equal(res.ok, true);
  assert.equal(game.phase, 'finished');
  assert.equal(game.winner.team, 'student');
});

test('Noise check triggers noise token on Turn 2+ when running near listening guard', () => {
  // Die roll = 6 (rng = 0.99 -> floor(0.99*6)+1 = 6)
  const game = new DormCurfewGame('NOI1', { rng: fixedRng([0.99]) });
  game.addPlayer({ id: 'g1', name: '教官', preferredRole: 'guard' });
  game.addPlayer({ id: 's1', name: '阿傑', preferredRole: 'student' });
  game.startGame('g1');

  game.round = 2;
  game.phase = 'student_turn';
  const s1 = game.players.get('s1');
  s1.nodeId = 'SH1';
  s1.visible = false;

  const chief = game.guards.find((g) => g.id === 'chief');
  chief.nodeId = 'WH2';
  chief.listening = true;
  const warden = game.guards.find((g) => g.id === 'warden');
  warden.nodeId = 'OFFICE_E';
  warden.listening = false;

  // Run 5 steps ending at R_CAFE (SH1 -> SH2 -> SH3 -> R_CAFE is 3 steps; let's do 5 steps SH1->SH2->SH3->SH4->SH5->R_ROOF or SH1->R_CLUB->WH3->SH2->SH3->R_CAFE)
  const path = ['SH1', 'R_CLUB', 'WH3', 'SH2', 'SH3', 'R_CAFE'];
  const res = game.submitStudentMove('s1', { path });
  assert.equal(res.ok, true);
  assert.ok(game.noiseTokens.length >= 1, 'Running near listening guard should produce noise token');
  assert.equal(s1.lastNoiseRoll.heard, true);
});

test('Bot AI completes full game cleanly without errors or infinite loops', () => {
  const game = new DormCurfewGame('BOT1', { rng: fixedRng([0.13, 0.47, 0.71, 0.29, 0.88, 0.61]) });
  game.addPlayer({ id: 'b1', name: '教官Bot', isBot: true, preferredRole: 'guard' });
  game.addPlayer({ id: 'b2', name: '學生Bot1', isBot: true, preferredRole: 'student' });
  game.addPlayer({ id: 'b3', name: '學生Bot2', isBot: true, preferredRole: 'student' });
  game.startGame('b1');

  let safety = 0;
  while (game.phase !== 'finished' && safety < 100) {
    const acted = runBotActionsForRoom(game);
    assert.equal(acted, true, `Bot should act in phase ${game.phase} round ${game.round}`);
    safety++;
  }

  assert.equal(game.phase, 'finished', 'Game should finish within MAX_ROUNDS');
  assert.ok(game.round <= MAX_ROUNDS);
  assert.ok(['student', 'guard'].includes(game.winner.team));
});
