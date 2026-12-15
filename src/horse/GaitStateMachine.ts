import { HorseGait, JumpPhase } from '../core/Types';
import { RiderAidState } from '../rider/RiderInputState';

export type GaitMachineStage =
  | 'HALT'
  | 'WALK'
  | 'TROT'
  | 'CANTER'
  | 'JUMP_PREPARE'
  | 'JUMP_FLIGHT'
  | 'LANDING';

/**
 * Equestrian Gait State Machine:
 * HALT <-> WALK <-> TROT <-> CANTER -> JUMP_PREPARE -> JUMP_FLIGHT -> LANDING -> CANTER
 *
 * Prevents instant teleportation across gaits by requiring sustained forward/slow aids
 * and speed envelope alignment.
 */
export class GaitStateMachine {
  private stage: GaitMachineStage = 'HALT';
  private transitionTimer = 0;
  private cooldownTimer = 0;

  getStage(): GaitMachineStage {
    return this.stage;
  }

  getHorseGait(): HorseGait {
    if (
      this.stage === 'JUMP_PREPARE' ||
      this.stage === 'JUMP_FLIGHT' ||
      this.stage === 'LANDING'
    ) {
      return 'JUMP';
    }
    return this.stage;
  }

  reset(initial: GaitMachineStage = 'HALT'): void {
    this.stage = initial;
    this.transitionTimer = 0;
    this.cooldownTimer = 0;
  }

  syncJumpPhase(jumpPhase: JumpPhase): void {
    if (jumpPhase === 'PREPARATION' || jumpPhase === 'TAKEOFF') {
      this.stage = 'JUMP_PREPARE';
    } else if (jumpPhase === 'FLIGHT') {
      this.stage = 'JUMP_FLIGHT';
    } else if (jumpPhase === 'LANDING' || jumpPhase === 'RECOVERY') {
      this.stage = 'LANDING';
    } else if (
      this.stage === 'JUMP_PREPARE' ||
      this.stage === 'JUMP_FLIGHT' ||
      this.stage === 'LANDING'
    ) {
      this.stage = 'CANTER';
      this.cooldownTimer = 0.25;
    }
  }

  update(aids: RiderAidState, currentSpeed: number, dt: number): {
    stage: GaitMachineStage;
    changed: boolean;
    previous: GaitMachineStage;
  } {
    const previous = this.stage;
    if (this.cooldownTimer > 0) {
      this.cooldownTimer = Math.max(0, this.cooldownTimer - dt);
    }

    // During jump phases, JumpStateMachine governs transitions until recovery finishes
    if (
      this.stage === 'JUMP_PREPARE' ||
      this.stage === 'JUMP_FLIGHT' ||
      this.stage === 'LANDING'
    ) {
      return { stage: this.stage, changed: false, previous };
    }

    // Immediate emergency halt if sustained firm bilateral rein pull & speed dropped
    if (aids.haltAid > 0.78 && currentSpeed < 0.45 && this.stage !== 'HALT') {
      this.stage = 'HALT';
      this.transitionTimer = 0;
      this.cooldownTimer = 0.25;
      return { stage: this.stage, changed: true, previous };
    }

    if (this.cooldownTimer > 0) {
      return { stage: this.stage, changed: false, previous };
    }

    // Upward transitions
    if (this.stage === 'HALT') {
      if (aids.forwardAid > 0.18 && aids.slowAid < 0.45) {
        this.transitionTimer += dt;
        if (this.transitionTimer >= 0.14) {
          this.stage = 'WALK';
          this.transitionTimer = 0;
          this.cooldownTimer = 0.25;
        }
      } else {
        this.transitionTimer = 0;
      }
    } else if (this.stage === 'WALK') {
      if (aids.slowAid > 0.55 || aids.haltAid > 0.55) {
        if (currentSpeed < 0.55) {
          this.stage = 'HALT';
          this.transitionTimer = 0;
          this.cooldownTimer = 0.25;
        }
      } else if (aids.forwardAid > 0.48 && aids.slowAid < 0.25 && currentSpeed > 1.35) {
        this.transitionTimer += dt;
        if (this.transitionTimer >= 0.28) {
          this.stage = 'TROT';
          this.transitionTimer = 0;
          this.cooldownTimer = 0.35;
        }
      } else {
        this.transitionTimer = 0;
      }
    } else if (this.stage === 'TROT') {
      if (aids.slowAid > 0.45 || aids.haltAid > 0.45 || aids.forwardAid < 0.12) {
        if (currentSpeed < 2.2) {
          this.stage = 'WALK';
          this.transitionTimer = 0;
          this.cooldownTimer = 0.3;
        }
      } else if (aids.forwardAid > 0.74 && aids.slowAid < 0.2 && currentSpeed > 3.65) {
        this.transitionTimer += dt;
        if (this.transitionTimer >= 0.32) {
          this.stage = 'CANTER';
          this.transitionTimer = 0;
          this.cooldownTimer = 0.4;
        }
      } else {
        this.transitionTimer = 0;
      }
    } else if (this.stage === 'CANTER') {
      if (aids.slowAid > 0.42 || aids.haltAid > 0.42 || aids.forwardAid < 0.25) {
        if (currentSpeed < 4.55) {
          this.stage = 'TROT';
          this.transitionTimer = 0;
          this.cooldownTimer = 0.35;
        }
      }
    }

    return {
      stage: this.stage,
      changed: this.stage !== previous,
      previous,
    };
  }
}
