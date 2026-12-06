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

test('Map graph is connected for guards AND every colored key is reachable without passing locked doors', () => {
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

test('Official 2nd Edition zone vision: same zone visible; doors, walls, and curtains all block sight', () => {
  const vHall = computeGuardVision('NH2');
  assert.ok(vHall.visibleNodes.has('NH1'));
  assert.ok(vHall.visibleNodes.has('NH3'));
  assert.equal(vHall.visibleNodes.has('D2'), false, 'Dorm door blocks sight');
  assert.equal(vHall.visibleNodes.has('OFFICE_W'), false, 'Office door blocks sight');
  assert.equal(vHall.visibleNodes.has('NH4'), false, 'Curtain blocks sight');
  assert.equal(vHall.visibleNodes.has('WH1'), false, 'Corner curtain blocks sight');

  const vYard = computeGuardVision('YARD_C');
  assert.ok(vYard.visibleNodes.has('YARD_W'));
  assert.ok(vYard.visibleNodes.has('YARD_E'));
  assert.ok(vYard.visibleNodes.has('YARD_S'));
  assert.equal(vYard.visibleNodes.has('YARD_BUSH'), false, 'Bush curtain blocks sight');
  assert.equal(vYard.visibleNodes.has('YARD_RACK'), false, 'Rack curtain blocks sight');
});

test('Unique colored keys & locked door restriction: cannot pass locked_door before collecting own colored key', () => {
  const game = new DormCurfewGame('KEY1', { rng: fixedRng([0.1, 0.2, 0.3, 0.4, 0.5, 0.6]) });
  game.addPlayer({ id: 'g1', name: '教官', preferredRole: 'guard' });
  game.addPlayer({ id: 's1', name: '小明', preferredRole: 'student' });
  game.addPlayer({ id: 's2', name: '小美', preferredRole: 'student' });
  game.startGame('g1');

  const s1 = game.players.get('s1');
  const s2 = game.players.get('s2');
  assert.notEqual(s1.keyId, s2.keyId, 'Students must get distinct colored keys');
  assert.notEqual(s1.wishId, s2.wishId, 'Students must get distinct contraband wishes');

  // Place s1 at WH1 without key; R_SNACK via WH1 is a locked_door!
  s1.nodeId = 'WH1';
  s1.hasKey = false;
  s1.keyId = 'key_red';
  s1.keyNodeId = 'KEY_W';

  const blocked = game.submitStudentMove('s1', { path: ['WH1', 'R_SNACK'] });
  assert.equal(blocked.ok, false, 'Student without key must be blocked by locked_door');

  // Ending on someone else's key (WH2 = green key) does NOT grant s1's red key!
  const wrongKeyMove = game.submitStudentMove('s1', { path: ['WH1', 'WH2'] });
  assert.equal(wrongKeyMove.ok, true);
  assert.equal(game.submitStudentMove('s2', { path: [s2.nodeId] }).ok, true);
  assert.equal(s1.hasKey, false, 'Picking up wrong color key must not count');

  // Now move s1 to KEY_W (own red key) -> unlocks hasKey and allows locked_door!
  s1.nodeId = 'WH1';
  assert.equal(game.submitStudentMove('s1', { path: ['WH1', 'KEY_W'] }).ok, true);
  assert.equal(game.submitStudentMove('s2', { path: [s2.nodeId] }).ok, true);
  assert.equal(s1.hasKey, true, 'Ending on own colored key grants key');

  // Advance back to student_turn and verify s1 can now cross locked_door WH1 -> R_SNACK!
  game.phase = 'student_turn';
  s1.nodeId = 'WH1';
  const passLocked = game.submitStudentMove('s1', { path: ['WH1', 'R_SNACK'] });
  assert.equal(passLocked.ok, true, 'Student with key can traverse locked_door');
});

test('Official Guard min 3 steps, facingAngle update, caught walk-back-to-dorm & release out of sight', () => {
  const game = new DormCurfewGame('CGT1', { rng: fixedRng([0.5]) });
  game.addPlayer({ id: 'g1', name: '教官', preferredRole: 'guard' });
  game.addPlayer({ id: 's1', name: '小明', preferredRole: 'student' });
  game.startGame('g1');

  game.phase = 'guard_turn';
  const chief = game.guards.find((g) => g.id === 'chief');
  const warden = game.guards.find((g) => g.id === 'warden');
  chief.nodeId = 'WH1';
  warden.nodeId = 'OFFICE_E';

  const s1 = game.players.get('s1');
  s1.dormNodeId = 'D1';
  s1.nodeId = 'WH3';
  s1.hasKey = true;
  s1.hasWish = true;
  s1.visible = true;

  // Chief moves south WH1 -> WH3 (2 steps): facingAngle should point South (90°), captures s1!
  const mv = game.moveGuardStep('g1', { guardId: 'chief', targetNodeId: 'WH3' });
  assert.equal(mv.ok, true);
  assert.equal(chief.facingAngle, 90, 'Moving straight south updates facingAngle to 90 deg');
  assert.equal(game.guardCaptureScore, 1);
  assert.equal(s1.caught, true, 'Student enters official caught state');
  assert.equal(s1.hasKey, true, 'Caught student keeps key');
  assert.equal(s1.hasWish, false, 'Caught student loses contraband');

  // Guard cannot end turn with < 3 steps!
  const earlyEnd = game.endGuardTurn('g1', { guardId: 'chief' });
  assert.equal(earlyEnd.ok, false, 'Guard must move at least 3 steps');

  // Complete 3rd step for chief & 3 steps for warden -> enters Round 2 student_turn
  assert.equal(game.moveGuardStep('g1', { guardId: 'chief', targetNodeId: 'WH2' }).ok, true);
  assert.equal(game.moveGuardStep('g1', { guardId: 'warden', targetNodeId: 'YARD_S' }).ok, true);
  // Ensure warden has at least 3 steps
  if (warden.stepsUsed < 3) {
    assert.equal(game.moveGuardStep('g1', { guardId: 'warden', targetNodeId: 'SH4' }).ok, true);
  }
  assert.equal(game.endGuardTurn('g1').ok, true);
  assert.equal(game.phase, 'student_turn');

  // Caught student at WH3 is in same zone as chief (WH2) -> must walk 3-4 steps shortest path toward D1!
  // Shortest path WH3 -> WH2 -> WH1 -> NH2 -> NH1 -> D1 (5 steps); walking 3 steps ends at NH2 (out of chief's zone hall_w!)
  const badCaughtMove = game.submitStudentMove('s1', { path: ['WH3', 'SH2'] });
  assert.equal(badCaughtMove.ok, false, 'Caught visible student cannot walk away from dorm');

  const goodCaughtMove = game.submitStudentMove('s1', { path: ['WH3', 'WH2', 'WH1', 'NH2'] });
  assert.equal(goodCaughtMove.ok, true, 'Caught student walking 3 steps toward dorm succeeds');
  assert.equal(s1.caught, false, 'Ending in unguarded zone hall_nw clears caught state!');
});

test('Phase 1c Run (+1) noise roll and Phase 2d Guard walk listening roll', () => {
  const game = new DormCurfewGame('NOI2', { rng: fixedRng([0.99]) }); // die = 6
  game.addPlayer({ id: 'g1', name: '教官', preferredRole: 'guard' });
  game.addPlayer({ id: 's1', name: '阿傑', preferredRole: 'student' });
  game.startGame('g1');

  game.round = 2;
  game.phase = 'student_turn';
  const s1 = game.players.get('s1');
  s1.nodeId = 'SH1';
  s1.hasKey = true;

  const chief = game.guards.find((g) => g.id === 'chief');
  chief.nodeId = 'WH1';

  // Run 5 steps -> noiseMod is +1! Die 6 + 1 = 7 -> hears across distance!
  const path = ['SH1', 'SH2', 'SH3', 'SH4', 'SH5', 'SH6'];
  assert.equal(game.submitStudentMove('s1', { path }).ok, true);
  assert.equal(s1.lastNoiseRoll.mod, 1, 'Official 2nd Ed Run noise modifier must be +1');
  assert.equal(s1.lastNoiseRoll.total, 7);
  assert.ok(game.noiseTokens.length >= 1, 'Phase 1c should place noise token next to guard');
});

test('Student cannot be caught inside own dorm and wins upon returning with Key + Wish', () => {
  const game = new DormCurfewGame('SAFE1', { rng: fixedRng([0.2]) });
  game.addPlayer({ id: 'g1', name: '教官', preferredRole: 'guard' });
  game.addPlayer({ id: 's1', name: '小華', preferredRole: 'student' });
  game.startGame('g1');

  const s1 = game.players.get('s1');
  s1.dormNodeId = 'D1';
  s1.nodeId = 'D1';
  s1.hasKey = true;
  s1.hasWish = false;

  game.phase = 'guard_turn';
  const chief = game.guards.find((g) => g.id === 'chief');
  chief.nodeId = 'NH1';
  assert.equal(game.moveGuardStep('g1', { guardId: 'chief', targetNodeId: 'D1' }).ok, true);
  assert.equal(game.guardCaptureScore, 0, 'Student inside own dorm cannot be caught');

  // Now test win upon returning with Key + Wish
  game.phase = 'student_turn';
  chief.nodeId = 'OFFICE_W';
  s1.nodeId = 'NH1';
  s1.hasWish = true;
  assert.equal(game.submitStudentMove('s1', { path: ['NH1', 'D1'] }).ok, true);
  assert.equal(game.phase, 'finished');
  assert.equal(game.winner.team, 'student');
});

test('Bot AI completes full game cleanly under official 2nd Edition rules', () => {
  const game = new DormCurfewGame('BOT2', { rng: fixedRng([0.13, 0.47, 0.71, 0.29, 0.88, 0.61]) });
  game.addPlayer({ id: 'b1', name: '教官Bot', isBot: true, preferredRole: 'guard' });
  game.addPlayer({ id: 'b2', name: '學生Bot1', isBot: true, preferredRole: 'student' });
  game.addPlayer({ id: 'b3', name: '學生Bot2', isBot: true, preferredRole: 'student' });
  game.startGame('b1');

  let safety = 0;
  while (game.phase !== 'finished' && safety < 120) {
    const acted = runBotActionsForRoom(game);
    assert.equal(acted, true, `Bot should act in phase ${game.phase} round ${game.round}`);
    safety++;
  }

  assert.equal(game.phase, 'finished', 'Bot game should reach finish within MAX_ROUNDS');
  assert.ok(game.round <= MAX_ROUNDS);
  assert.ok(['student', 'guard'].includes(game.winner.team));
});
