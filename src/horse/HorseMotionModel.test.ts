import test from 'node:test';
import assert from 'node:assert/strict';
import { ObstacleData } from '../core/Types';
import { RiderAidState } from '../rider/RiderInputState';
import { HorseMotionModel } from './HorseMotionModel';

const DT = 1 / 60;

function makeAid(patch: Partial<RiderAidState> = {}): RiderAidState {
  return {
    forwardAid: 0,
    slowAid: 0,
    haltAid: 0,
    leftTurnAid: 0,
    rightTurnAid: 0,
    lateralBalance: 0,
    foreAftBalance: 0,
    jumpPreparationAid: 0,
    ...patch,
  };
}

test('HorseMotionModel transitions cleanly through HALT -> WALK -> TROT -> CANTER -> HALT', () => {
  const model = new HorseMotionModel();
  model.reset(0, 16, 0);
  assert.equal(model.getState().gait, 'HALT');

  // Walk aid
  for (let i = 0; i < 60; i++) {
    model.step(makeAid({ forwardAid: 0.35 }), DT);
  }
  assert.equal(model.getState().gait, 'WALK');
  assert.ok(model.getState().speed > 0.8);

  // Trot aid
  for (let i = 0; i < 120; i++) {
    model.step(makeAid({ forwardAid: 0.62 }), DT);
  }
  assert.equal(model.getState().gait, 'TROT');
  assert.ok(model.getState().speed > 2.5);

  // Canter aid
  for (let i = 0; i < 140; i++) {
    model.step(makeAid({ forwardAid: 0.9 }), DT);
  }
  assert.equal(model.getState().gait, 'CANTER');
  assert.ok(model.getState().speed > 5.0);

  // Halt aid
  for (let i = 0; i < 200; i++) {
    model.step(makeAid({ slowAid: 0.9, haltAid: 0.9 }), DT);
  }
  assert.equal(model.getState().gait, 'HALT');
  assert.equal(model.getState().speed, 0);
});

test('HorseMotionModel executes 6-phase jump sequence over obstacle and returns to CANTER', () => {
  const model = new HorseMotionModel();
  model.reset(0, 14, 0);

  const obstacle: ObstacleData = {
    id: 'test-fence',
    name: 'Test Fence',
    position: { x: 0, y: 0, z: -2 },
    rotationY: 0,
    width: 3.4,
    height: 0.9,
    approachRadius: 5.5,
    clearanceHeight: 1.15,
  };

  // Build up to canter before approaching obstacle
  for (let i = 0; i < 240; i++) {
    model.step(makeAid({ forwardAid: 0.9 }), DT);
  }
  assert.equal(model.getState().gait, 'CANTER');

  // Reposition 4.5m in front of fence heading straight (-Z)
  model.getState().position = { x: 0, y: 0, z: 2.5 };
  model.getState().heading = 0;

  const seenPhases = new Set<string>();
  let cleared = false;

  for (let i = 0; i < 180; i++) {
    const ev = model.step(
      makeAid({ forwardAid: 0.85, jumpPreparationAid: 0.8 }),
      DT,
      [obstacle]
    );
    seenPhases.add(model.getState().jumpPhase);
    if (ev.obstacleCleared) cleared = true;
  }

  for (const required of [
    'APPROACH',
    'PREPARATION',
    'TAKEOFF',
    'FLIGHT',
    'LANDING',
    'RECOVERY',
  ]) {
    assert.ok(seenPhases.has(required), `missing jump phase ${required}`);
  }
  assert.equal(cleared, true);
  assert.equal(model.getState().gait, 'CANTER');
  assert.equal(model.getState().jumpPhase, 'NONE');
});

test('HorseMotionModel stays bounded inside indoor arena perimeter', () => {
  const model = new HorseMotionModel();
  model.reset(0, -22, 0);
  for (let i = 0; i < 120; i++) {
    model.step(makeAid({ forwardAid: 0.85 }), DT);
  }
  const pos = model.getState().position;
  assert.ok(pos.z >= -24 && pos.z <= 24);
  assert.ok(pos.x >= -14 && pos.x <= 14);
});
