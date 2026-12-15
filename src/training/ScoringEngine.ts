import { HorseMotionState } from '../horse/HorseMotionState';
import { RiderAidState, RiderInputState } from '../rider/RiderInputState';

export interface ScoringSnapshot {
  durationSec: number;
  gaitStabilityScore: number;
  reinSymmetryScore: number;
  balanceScore: number;
  objectiveScore: number;
  overallScore: number;
  obstaclesCleared: number;
  obstaclesTotal: number;
}

/**
 * Evaluates equestrian ride quality from continuous telemetry samples.
 * Pure TypeScript so it can be unit-tested deterministically.
 */
export class ScoringEngine {
  private elapsedSec = 0;
  private sampleCount = 0;
  private balanceSum = 0;
  private reinSmoothSum = 0;
  private gaitConsistencySum = 0;
  private prevLeftRein = 0.12;
  private prevRightRein = 0.12;
  private prevSpeed = 0;
  private obstaclesCleared = 0;
  private obstaclesTotal = 0;

  reset(obstaclesTotal = 0): void {
    this.elapsedSec = 0;
    this.sampleCount = 0;
    this.balanceSum = 0;
    this.reinSmoothSum = 0;
    this.gaitConsistencySum = 0;
    this.prevLeftRein = 0.12;
    this.prevRightRein = 0.12;
    this.prevSpeed = 0;
    this.obstaclesCleared = 0;
    this.obstaclesTotal = obstaclesTotal;
  }

  recordObstacleResult(clean: boolean): void {
    if (clean) {
      this.obstaclesCleared++;
    }
  }

  sample(
    input: RiderInputState,
    aids: RiderAidState,
    motion: HorseMotionState,
    dt: number
  ): void {
    if (dt <= 0) return;
    this.elapsedSec += dt;
    this.sampleCount++;

    // 1. Stirrup lateral balance score (closer to neutral centered or harmonious turn lean is better)
    const expectedLean = -motion.turnRate * 0.25;
    const balanceError = Math.abs(aids.lateralBalance - expectedLean);
    const instantBalance = Math.max(0, 1 - balanceError * 0.85);
    this.balanceSum += instantBalance;

    // 2. Rein smoothness & avoidance of jerky yanking
    const leftJerk = Math.abs(input.leftRein - this.prevLeftRein) / Math.max(0.01, dt);
    const rightJerk = Math.abs(input.rightRein - this.prevRightRein) / Math.max(0.01, dt);
    const avgJerk = (leftJerk + rightJerk) * 0.5;
    const instantRein = Math.max(0, 1 - Math.max(0, avgJerk - 0.6) * 0.25);
    this.reinSmoothSum += instantRein;
    this.prevLeftRein = input.leftRein;
    this.prevRightRein = input.rightRein;

    // 3. Gait speed stability (smooth acceleration/steady rhythm)
    const speedAccel = Math.abs(motion.speed - this.prevSpeed) / Math.max(0.01, dt);
    const instantGait = Math.max(0, 1 - Math.max(0, speedAccel - 2.5) * 0.18);
    this.gaitConsistencySum += instantGait;
    this.prevSpeed = motion.speed;
  }

  computeResult(completedObjectives: number, totalObjectives: number): ScoringSnapshot {
    const n = Math.max(1, this.sampleCount);
    const gaitStabilityScore = Math.round((this.gaitConsistencySum / n) * 100);
    const reinSymmetryScore = Math.round((this.reinSmoothSum / n) * 100);
    const balanceScore = Math.round((this.balanceSum / n) * 100);
    const objectiveScore =
      totalObjectives > 0 ? Math.round((completedObjectives / totalObjectives) * 100) : 100;

    const overallScore = Math.round(
      objectiveScore * 0.45 +
        gaitStabilityScore * 0.2 +
        reinSymmetryScore * 0.2 +
        balanceScore * 0.15
    );

    return {
      durationSec: Math.round(this.elapsedSec),
      gaitStabilityScore,
      reinSymmetryScore,
      balanceScore,
      objectiveScore,
      overallScore,
      obstaclesCleared: this.obstaclesCleared,
      obstaclesTotal: this.obstaclesTotal,
    };
  }
}
