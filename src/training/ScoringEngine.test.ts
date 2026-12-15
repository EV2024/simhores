import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialHorseMotionState } from '../horse/HorseMotionState';
import { createNeutralRiderAid, createNeutralRiderInput } from '../rider/RiderInputState';
import { ScoringEngine } from './ScoringEngine';

test('ScoringEngine computes high score for smooth balanced ride with completed objectives', () => {
  const engine = new ScoringEngine();
  engine.reset(2);

  const input = createNeutralRiderInput();
  const aids = createNeutralRiderAid();
  const motion = createInitialHorseMotionState();
  motion.gait = 'CANTER';
  motion.speed = 6.5;

  for (let i = 0; i < 120; i++) {
    engine.sample(input, aids, motion, 1 / 60);
  }
  engine.recordObstacleResult(true);
  engine.recordObstacleResult(true);

  const res = engine.computeResult(3, 3);
  assert.equal(res.objectiveScore, 100);
  assert.equal(res.obstaclesCleared, 2);
  assert.ok(res.overallScore >= 95);
});
