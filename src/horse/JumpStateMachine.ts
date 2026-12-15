import { JumpPhase } from '../core/Types';
import { JUMP_CONFIG } from './HorseConfig';

export interface JumpTickResult {
  phase: JumpPhase;
  phaseProgress: number; // 0..1
  heightOffsetM: number;
  pitchRad: number;
  isGrounded: boolean;
  finished: boolean;
  justEnteredFlight: boolean;
  justLanded: boolean;
}

/**
 * 6-phase equestrian jump state machine:
 * NONE -> APPROACH -> PREPARATION -> TAKEOFF -> FLIGHT -> LANDING -> RECOVERY -> NONE
 */
export class JumpStateMachine {
  private phase: JumpPhase = 'NONE';
  private phaseTimer = 0;
  private apexHeight = JUMP_CONFIG.baseApexHeightM;
  private obstacleId: string | null = null;

  getPhase(): JumpPhase {
    return this.phase;
  }

  getObstacleId(): string | null {
    return this.obstacleId;
  }

  isActive(): boolean {
    return this.phase !== 'NONE';
  }

  isAirborneSequence(): boolean {
    return (
      this.phase === 'PREPARATION' ||
      this.phase === 'TAKEOFF' ||
      this.phase === 'FLIGHT' ||
      this.phase === 'LANDING' ||
      this.phase === 'RECOVERY'
    );
  }

  reset(): void {
    this.phase = 'NONE';
    this.phaseTimer = 0;
    this.obstacleId = null;
  }

  beginApproach(obstacleId: string, obstacleHeightM: number): void {
    if (this.phase === 'NONE') {
      this.phase = 'APPROACH';
      this.phaseTimer = 0;
      this.obstacleId = obstacleId;
      this.apexHeight = Math.max(0.95, obstacleHeightM + 0.36);
    }
  }

  cancelApproach(): void {
    if (this.phase === 'APPROACH') {
      this.phase = 'NONE';
      this.phaseTimer = 0;
      this.obstacleId = null;
    }
  }

  triggerTakeoffSequence(obstacleId: string, obstacleHeightM: number, preparationQuality: number): void {
    this.obstacleId = obstacleId;
    // Better jump preparation yields cleaner clearance margin
    this.apexHeight = Math.max(0.9, obstacleHeightM + 0.24 + preparationQuality * 0.22);
    this.phase = 'PREPARATION';
    this.phaseTimer = 0;
  }

  update(dt: number, currentDistanceToFenceM: number, jumpPrepAid: number): JumpTickResult {
    if (this.phase === 'NONE') {
      return {
        phase: 'NONE',
        phaseProgress: 0,
        heightOffsetM: 0,
        pitchRad: 0,
        isGrounded: true,
        finished: false,
        justEnteredFlight: false,
        justLanded: false,
      };
    }

    this.phaseTimer += dt;
    let justEnteredFlight = false;
    let justLanded = false;
    let finished = false;

    if (this.phase === 'APPROACH') {
      const progress = Math.max(0, Math.min(1, 1 - currentDistanceToFenceM / JUMP_CONFIG.approachDistanceM));
      // Transition to PREPARATION when entering takeoff zone
      if (currentDistanceToFenceM <= JUMP_CONFIG.takeoffDistanceM) {
        this.phase = 'PREPARATION';
        this.phaseTimer = 0;
        this.apexHeight = Math.max(this.apexHeight, 1.05 + jumpPrepAid * 0.25);
      }
      return {
        phase: this.phase,
        phaseProgress: progress,
        heightOffsetM: -0.02 * progress,
        pitchRad: 0.02 * progress,
        isGrounded: true,
        finished: false,
        justEnteredFlight: false,
        justLanded: false,
      };
    }

    if (this.phase === 'PREPARATION') {
      const p = Math.min(1, this.phaseTimer / JUMP_CONFIG.preparationDurationSec);
      // Horse coils hindquarters slightly downward before spring
      const heightOffsetM = -0.08 * Math.sin(p * Math.PI * 0.5);
      const pitchRad = 0.09 * p; // slight nose up as haunches engage
      if (p >= 1) {
        this.phase = 'TAKEOFF';
        this.phaseTimer = 0;
      }
      return {
        phase: this.phase,
        phaseProgress: p,
        heightOffsetM,
        pitchRad,
        isGrounded: true,
        finished: false,
        justEnteredFlight: false,
        justLanded: false,
      };
    }

    if (this.phase === 'TAKEOFF') {
      const p = Math.min(1, this.phaseTimer / JUMP_CONFIG.takeoffDurationSec);
      const heightOffsetM = this.apexHeight * 0.32 * p;
      const pitchRad = 0.26 * p; // Strong upward pitch at takeoff
      if (p >= 1) {
        this.phase = 'FLIGHT';
        this.phaseTimer = 0;
        justEnteredFlight = true;
      }
      return {
        phase: this.phase,
        phaseProgress: p,
        heightOffsetM,
        pitchRad,
        isGrounded: p < 0.35,
        finished: false,
        justEnteredFlight,
        justLanded: false,
      };
    }

    if (this.phase === 'FLIGHT') {
      const p = Math.min(1, this.phaseTimer / JUMP_CONFIG.flightDurationSec);
      // Parabolic bascule arc from 0.32*apex -> 1.0*apex -> 0.22*apex
      const arc = Math.sin(p * Math.PI);
      const heightOffsetM = (0.28 + 0.72 * arc) * this.apexHeight;
      // Pitch rotates smoothly from nose-up (+0.24) over apex (0) to nose-down (-0.22)
      const pitchRad = 0.24 * (1 - 2 * p);
      if (p >= 1) {
        this.phase = 'LANDING';
        this.phaseTimer = 0;
        justLanded = true;
      }
      return {
        phase: this.phase,
        phaseProgress: p,
        heightOffsetM,
        pitchRad,
        isGrounded: false,
        finished: false,
        justEnteredFlight,
        justLanded,
      };
    }

    if (this.phase === 'LANDING') {
      const p = Math.min(1, this.phaseTimer / JUMP_CONFIG.landingDurationSec);
      // Absorb landing impact smoothly
      const heightOffsetM = Math.max(-0.07, 0.22 * this.apexHeight * (1 - p) - 0.07 * Math.sin(p * Math.PI));
      const pitchRad = -0.22 * (1 - p) - 0.04 * Math.sin(p * Math.PI);
      if (p >= 1) {
        this.phase = 'RECOVERY';
        this.phaseTimer = 0;
      }
      return {
        phase: this.phase,
        phaseProgress: p,
        heightOffsetM,
        pitchRad,
        isGrounded: p > 0.25,
        finished: false,
        justEnteredFlight: false,
        justLanded,
      };
    }

    // RECOVERY
    const p = Math.min(1, this.phaseTimer / JUMP_CONFIG.recoveryDurationSec);
    const heightOffsetM = -0.04 * (1 - p);
    const pitchRad = -0.04 * (1 - p);
    if (p >= 1) {
      this.phase = 'NONE';
      this.phaseTimer = 0;
      this.obstacleId = null;
      finished = true;
    }

    return {
      phase: this.phase,
      phaseProgress: p,
      heightOffsetM,
      pitchRad,
      isGrounded: true,
      finished,
      justEnteredFlight: false,
      justLanded: false,
    };
  }
}
