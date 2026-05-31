import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialState,
  isValidBid,
  countMatchingDice,
  applyLoadedDie,
  buildDevPatch,
  peekCylinder,
  resolveShot,
} from '../public/assets/js/rules.js';

test('createInitialState returns player and dealer with starting health and dice count', () => {
  const state = createInitialState();

  assert.equal(state.player.hp, 5);
  assert.equal(state.dealer.hp, 5);
  assert.equal(state.player.diceCount, 5);
  assert.equal(state.dealer.diceCount, 5);
});

test('isValidBid requires higher quantity or higher face at same quantity', () => {
  const currentBid = { qty: 2, face: 4 };

  assert.equal(isValidBid(currentBid, 2, 4), false);
  assert.equal(isValidBid(currentBid, 2, 5), true);
  assert.equal(isValidBid(currentBid, 3, 1), true);
});

test('countMatchingDice counts face matches across both hands', () => {
  const total = countMatchingDice([2, 3, 5], [5, 1, 5], 5);
  assert.equal(total, 3);
});

test('applyLoadedDie changes selected die to 6 and keeps other dice untouched', () => {
  const state = createInitialState();
  state.player.dice = [2, 3, 4];

  const nextState = applyLoadedDie(state, 1);

  assert.deepEqual(nextState.player.dice, [2, 6, 4]);
  assert.deepEqual(state.player.dice, [2, 3, 4]);
});

test('peekCylinder returns current chamber shell', () => {
  assert.equal(peekCylinder(['LIVE', 'BLANK', 'LIVE'], 1), 'BLANK');
});

test('resolveShot applies double damage for sawed-off live round and advances chamber', () => {
  const state = createInitialState();
  state.player.hp = 5;
  state.player.diceCount = 5;
  state.dealer.hp = 5;
  state.dealer.diceCount = 5;
  state.sawedOff = true;

  const nextState = resolveShot(state, {
    target: 'DEALER',
    cylinder: ['LIVE'],
    chamberIndex: 0,
  });

  assert.equal(nextState.dealer.hp, 3);
  assert.equal(nextState.dealer.diceCount, 3);
  assert.equal(nextState.chamberIndex, 1);
  assert.equal(nextState.sawedOff, false);
});

test('buildDevPatch forces the current chamber shell without mutating state', () => {
  const state = createInitialState();
  state.cylinder = ['BLANK', 'LIVE'];
  state.chamberIndex = 0;

  const patch = buildDevPatch(state, 'force-live');

  assert.deepEqual(patch.cylinder, ['LIVE', 'LIVE']);
  assert.deepEqual(state.cylinder, ['BLANK', 'LIVE']);
});

test('buildDevPatch can give both fighters fast test items', () => {
  const state = createInitialState();

  const patch = buildDevPatch(state, 'give-items');

  assert.deepEqual(patch.player.items, ['BURNER_PHONE', 'BEER', 'HANDSAW', 'LOADED_DIE']);
  assert.deepEqual(patch.dealer.items, ['BURNER_PHONE', 'BEER']);
});
