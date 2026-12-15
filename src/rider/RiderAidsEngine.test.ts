import test from 'node:test';
import assert from 'node:assert/strict';
import { RiderAidsEngine } from './RiderAidsEngine';
import { createNeutralRiderInput } from './RiderInputState';

test('bilateral leg pressure produces forwardAid when reins are light', () => {
  const engine = new RiderAidsEngine();
  const input = {
    ...createNeutralRiderInput(),
    leftRein: 0.1,
    rightRein: 0.1,
    leftLeg: 0.75,
    rightLeg: 0.75,
  };
  const aids = engine.evaluate(input, 1 / 60);
  assert.ok(aids.forwardAid > 0.65, `expected forwardAid > 0.65, got ${aids.forwardAid}`);
  assert.equal(aids.slowAid, 0);
});

test('sustained bilateral rein pull produces slowAid and haltAid', () => {
  const engine = new RiderAidsEngine();
  const input = {
    ...createNeutralRiderInput(),
    leftRein: 0.85,
    rightRein: 0.85,
    leftLeg: 0,
    rightLeg: 0,
  };
  let aids = engine.evaluate(input, 0.1);
  for (let i = 0; i < 6; i++) {
    aids = engine.evaluate(input, 0.1);
  }
  assert.ok(aids.slowAid > 0.75);
  assert.ok(aids.haltAid > 0.85);
  assert.ok(aids.forwardAid < 0.05);
});

test('differential rein pull produces turn aid while stirrup differential alone only provides balance', () => {
  const engine = new RiderAidsEngine();
  // Pure stirrup shift without rein/leg turn aid
  const stirrupOnly = {
    ...createNeutralRiderInput(),
    leftRein: 0.15,
    rightRein: 0.15,
    leftStirrup: 0.85,
    rightStirrup: 0.25,
  };
  const balanceAids = engine.evaluate(stirrupOnly, 1 / 60);
  assert.ok(balanceAids.lateralBalance < -0.5);
  assert.equal(balanceAids.leftTurnAid, 0);
  assert.equal(balanceAids.rightTurnAid, 0);

  // Left rein pull + outside (right) leg aid -> left turn
  const leftTurn = {
    ...createNeutralRiderInput(),
    leftRein: 0.65,
    rightRein: 0.15,
    leftLeg: 0.2,
    rightLeg: 0.55,
  };
  const turnAids = engine.evaluate(leftTurn, 1 / 60);
  assert.ok(turnAids.leftTurnAid > 0.45);
  assert.equal(turnAids.rightTurnAid, 0);
});

test('two-point forward lean with firm stirrups and giving hands creates jumpPreparationAid', () => {
  const engine = new RiderAidsEngine();
  const jumpReady = {
    ...createNeutralRiderInput(),
    leftRein: 0.08,
    rightRein: 0.08,
    leftStirrup: 0.82,
    rightStirrup: 0.82,
    leftLeg: 0.7,
    rightLeg: 0.7,
    forwardLean: 0.85,
  };
  const aids = engine.evaluate(jumpReady, 1 / 60);
  assert.ok(
    aids.jumpPreparationAid > 0.7,
    `expected jumpPreparationAid > 0.7, got ${aids.jumpPreparationAid}`
  );
});
