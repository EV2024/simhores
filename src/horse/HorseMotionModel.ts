import { ArenaBounds, HorseGait, ObstacleData } from '../core/Types';
import { RiderAidState } from '../rider/RiderInputState';
import { GaitStateMachine } from './GaitStateMachine';
import { DEFAULT_ARENA_BOUNDS, GAIT_PROFILES, JUMP_CONFIG } from './HorseConfig';
import { createInitialHorseMotionState, HorseMotionState } from './HorseMotionState';
import { JumpStateMachine } from './JumpStateMachine';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export interface MotionStepEvents {
  gaitChanged?: { from: HorseGait; to: HorseGait };
  jumpPhaseChanged?: { phase: string; obstacleId?: string };
  obstacleCleared?: { obstacleId: string; clean: boolean };
  hoofbeats: Array<'FL' | 'FR' | 'BL' | 'BR'>;
}

/**
 * Independent biomechanical horse motion model.
 * Sole source of truth for gait, speed, heading, phase, vertical heave, pitch, roll, and jump physics.
 */
export class HorseMotionModel {
  private state: HorseMotionState;
  private readonly gaitMachine = new GaitStateMachine();
  private readonly jumpMachine = new JumpStateMachine();
  private readonly bounds: ArenaBounds;
  private prevGaitPhase = 0;
  private clearedCooldown = new Map<string, number>();

  constructor(bounds: ArenaBounds = DEFAULT_ARENA_BOUNDS) {
    this.bounds = { ...bounds };
    this.state = createInitialHorseMotionState(0, 16, 0);
  }

  getState(): HorseMotionState {
    return this.state;
  }

  reset(x = 0, z = 16, heading = 0): void {
    this.state = createInitialHorseMotionState(x, z, heading);
    this.gaitMachine.reset('HALT');
    this.jumpMachine.reset();
    this.prevGaitPhase = 0;
    this.clearedCooldown.clear();
  }

  setLeadLeg(lead: 'LEFT' | 'RIGHT'): void {
    this.state.leadLeg = lead;
  }

  /**
   * Advances simulation by fixed timestep dt (typically 1/60s).
   */
  step(
    aids: RiderAidState,
    dt: number,
    obstacles: ObstacleData[] = []
  ): MotionStepEvents {
    const events: MotionStepEvents = { hoofbeats: [] };
    if (dt <= 0) return events;

    // Update obstacle clearance cooldowns
    for (const [id, t] of this.clearedCooldown.entries()) {
      if (t <= dt) this.clearedCooldown.delete(id);
      else this.clearedCooldown.set(id, t - dt);
    }

    const prevGait = this.state.gait;
    const prevJumpPhase = this.jumpMachine.getPhase();

    // 1. Evaluate Gait State Machine
    this.gaitMachine.update(aids, this.state.speed, dt);
    const activeGait = this.gaitMachine.getHorseGait();

    // 2. Check obstacle approach / jump trigger when moving toward an obstacle
    let trackedObstacle: ObstacleData | undefined;
    let distToTracked = Infinity;
    if (obstacles.length > 0) {
      const forwardX = -Math.sin(this.state.heading);
      const forwardZ = -Math.cos(this.state.heading);

      for (const obs of obstacles) {
        if (this.clearedCooldown.has(obs.id)) continue;
        const dx = obs.position.x - this.state.position.x;
        const dz = obs.position.z - this.state.position.z;
        const forwardDist = dx * forwardX + dz * forwardZ;
        const lateralDist = Math.abs(dx * -forwardZ + dz * forwardX);

        // Must be in front of horse (or currently active obstacle) and aligned within jump width
        const aligned = lateralDist <= obs.width * 0.62;
        if (
          this.jumpMachine.getObstacleId() === obs.id ||
          (aligned && forwardDist > -0.6 && forwardDist <= JUMP_CONFIG.approachDistanceM)
        ) {
          if (forwardDist < distToTracked) {
            distToTracked = forwardDist;
            trackedObstacle = obs;
          }
        }
      }
    }

    if (!this.jumpMachine.isAirborneSequence()) {
      if (
        trackedObstacle &&
        (activeGait === 'CANTER' || (activeGait === 'TROT' && this.state.speed >= JUMP_CONFIG.minJumpSpeedMps))
      ) {
        if (this.jumpMachine.getPhase() === 'NONE') {
          this.jumpMachine.beginApproach(trackedObstacle.id, trackedObstacle.height);
        }
        // Trigger takeoff early if rider actively gives jump prep cue inside extended takeoff window
        if (
          distToTracked <= JUMP_CONFIG.takeoffDistanceM + 0.55 &&
          distToTracked > 0.25 &&
          aids.jumpPreparationAid > 0.52
        ) {
          this.jumpMachine.triggerTakeoffSequence(
            trackedObstacle.id,
            trackedObstacle.height,
            aids.jumpPreparationAid
          );
        }
      } else if (this.jumpMachine.getPhase() === 'APPROACH') {
        this.jumpMachine.cancelApproach();
      }
    }

    // 3. Step Jump State Machine
    const jumpResult = this.jumpMachine.update(
      dt,
      Math.max(0, distToTracked),
      aids.jumpPreparationAid
    );
    this.gaitMachine.syncJumpPhase(jumpResult.phase);
    this.state.jumpPhase = jumpResult.phase;
    this.state.jumpProgress = jumpResult.phaseProgress;
    this.state.activeObstacleId = this.jumpMachine.getObstacleId();

    if (jumpResult.phase !== prevJumpPhase) {
      events.jumpPhaseChanged = {
        phase: jumpResult.phase,
        obstacleId: this.state.activeObstacleId ?? undefined,
      };
    }

    if (jumpResult.justLanded && trackedObstacle) {
      const clean =
        aids.jumpPreparationAid >= 0.35 &&
        this.state.speed >= JUMP_CONFIG.minJumpSpeedMps;
      this.clearedCooldown.set(trackedObstacle.id, 3.0);
      events.obstacleCleared = { obstacleId: trackedObstacle.id, clean };
    }

    // 4. Target speed & acceleration based on current gait + rider aids
    const effectiveGait = this.gaitMachine.getHorseGait();
    this.state.gait = effectiveGait;

    if (effectiveGait !== prevGait) {
      events.gaitChanged = { from: prevGait, to: effectiveGait };
    }

    const profileKey: 'HALT' | 'WALK' | 'TROT' | 'CANTER' =
      effectiveGait === 'JUMP' ? 'CANTER' : (effectiveGait as 'HALT' | 'WALK' | 'TROT' | 'CANTER');
    const profile = GAIT_PROFILES[profileKey];

    let targetSpeed = 0;
    if (effectiveGait === 'HALT') {
      targetSpeed = 0;
    } else if (effectiveGait === 'JUMP') {
      // Maintain momentum over jump
      targetSpeed = Math.max(4.8, this.state.speed);
    } else {
      const driveSpan = profile.maxSpeed - profile.minSpeed;
      const forwardFactor = clamp(aids.forwardAid, 0, 1);
      const brakePenalty = aids.slowAid * 1.35 + aids.haltAid * 2.1;
      targetSpeed = profile.minSpeed + driveSpan * forwardFactor - brakePenalty;
      if (aids.haltAid > 0.65) {
        targetSpeed = 0;
      } else if (aids.slowAid > 0.45) {
        targetSpeed = Math.max(0, Math.min(targetSpeed, profile.minSpeed * 0.7));
      } else {
        targetSpeed = clamp(targetSpeed, profile.minSpeed * 0.85, profile.maxSpeed);
      }
    }

    this.state.targetSpeed = Math.max(0, targetSpeed);

    const accelRate =
      this.state.targetSpeed > this.state.speed
        ? effectiveGait === 'CANTER'
          ? 2.8
          : 2.2
        : aids.haltAid > 0.6
        ? 4.6
        : 2.9;

    const prevSpeed = this.state.speed;
    if (this.jumpMachine.isAirborneSequence()) {
      // Airborne momentum slows only gently from air/landing absorption
      this.state.speed = Math.max(3.6, this.state.speed - dt * 0.25);
    } else {
      const speedDiff = this.state.targetSpeed - this.state.speed;
      const maxDelta = accelRate * dt;
      if (Math.abs(speedDiff) <= maxDelta) {
        this.state.speed = this.state.targetSpeed;
      } else {
        this.state.speed += Math.sign(speedDiff) * maxDelta;
      }
    }
    if (this.state.speed < 0.02 && this.state.targetSpeed === 0) {
      this.state.speed = 0;
    }
    this.state.acceleration = (this.state.speed - prevSpeed) / dt;
    this.state.isMoving = this.state.speed > 0.06;

    // 5. Steering & Turn Dynamics
    // Turning is slower in flight/landing and scales smoothly with gait
    const rawTurnIntent = aids.leftTurnAid - aids.rightTurnAid; // + left (CCW), - right (CW)
    const airTurnFactor = this.jumpMachine.isAirborneSequence() ? 0.15 : 1.0;
    const speedTurnFactor =
      effectiveGait === 'HALT' ? 0.35 : clamp(0.45 + this.state.speed / 3.5, 0.45, 1.0);
    const targetTurnRate = rawTurnIntent * profile.maxTurnRateRad * airTurnFactor * speedTurnFactor;

    const turnResp = 6.5;
    this.state.turnRate += (targetTurnRate - this.state.turnRate) * (1 - Math.exp(-turnResp * dt));
    this.state.heading = normalizeAngle(this.state.heading + this.state.turnRate * dt);

    // Lead leg naturally updates when turning at canter/trot
    if (Math.abs(this.state.turnRate) > 0.15 && effectiveGait !== 'CANTER') {
      this.state.leadLeg = this.state.turnRate > 0 ? 'LEFT' : 'RIGHT';
    }

    // Neck flexion mirrors inside rein & turn rate (-1 left .. +1 right)
    const targetNeckFlex = clamp(-rawTurnIntent * 0.85, -1, 1);
    this.state.neckFlexion += (targetNeckFlex - this.state.neckFlexion) * (1 - Math.exp(-8 * dt));

    // 6. Position integration & Arena Wall Collision Avoidance / Containment
    const dirX = -Math.sin(this.state.heading);
    const dirZ = -Math.cos(this.state.heading);
    let nextX = this.state.position.x + dirX * this.state.speed * dt;
    let nextZ = this.state.position.z + dirZ * this.state.speed * dt;

    const limitX = this.bounds.halfWidth - this.bounds.wallMargin;
    const limitZ = this.bounds.halfLength - this.bounds.wallMargin;

    if (nextX > limitX) {
      nextX = limitX;
      this.state.speed *= 0.92;
    } else if (nextX < -limitX) {
      nextX = -limitX;
      this.state.speed *= 0.92;
    }

    if (nextZ > limitZ) {
      nextZ = limitZ;
      this.state.speed *= 0.92;
    } else if (nextZ < -limitZ) {
      nextZ = -limitZ;
      this.state.speed *= 0.92;
    }

    // 7. Gait Phase & Biomechanical Oscillation (Heave, Pitch, Roll)
    const speedRatio =
      profile.cruiseSpeed > 0.1
        ? clamp(this.state.speed / profile.cruiseSpeed, 0.55, 1.35)
        : 1.0;
    this.state.gaitFrequency =
      effectiveGait === 'HALT' ? profile.baseFrequencyHz : profile.baseFrequencyHz * speedRatio;

    this.prevGaitPhase = this.state.gaitPhase;
    this.state.gaitPhase = (this.state.gaitPhase + this.state.gaitFrequency * dt) % 1;

    // Detect gait-accurate hoofbeats for audio & telemetry
    this.detectHoofbeats(effectiveGait, this.prevGaitPhase, this.state.gaitPhase, events.hoofbeats);

    const tau = Math.PI * 2;
    const phi = this.state.gaitPhase * tau;

    if (this.jumpMachine.isAirborneSequence()) {
      this.state.verticalMotion = jumpResult.heightOffsetM;
      this.state.pitch = jumpResult.pitchRad;
      this.state.roll = -this.state.turnRate * 0.12 + aids.lateralBalance * 0.04;
      this.state.isGrounded = jumpResult.isGrounded;
    } else {
      this.state.isGrounded = true;
      let vert = 0;
      let pitch = 0;
      let roll = 0;

      if (effectiveGait === 'HALT') {
        vert = Math.sin(phi) * profile.verticalAmplitudeM;
        pitch = Math.cos(phi) * profile.pitchAmplitudeRad;
        roll = aids.lateralBalance * 0.015;
      } else if (effectiveGait === 'WALK') {
        // 4-beat double vertical oscillation per stride
        vert = Math.sin(phi * 2) * profile.verticalAmplitudeM;
        pitch = Math.sin(phi * 2 + 0.5) * profile.pitchAmplitudeRad;
        roll = Math.sin(phi) * profile.rollAmplitudeRad;
      } else if (effectiveGait === 'TROT') {
        // 2-beat crisp suspension bounce (2 peaks per cycle)
        vert = Math.abs(Math.sin(phi)) * profile.verticalAmplitudeM * 1.4 - profile.verticalAmplitudeM * 0.5;
        pitch = Math.sin(phi * 2) * profile.pitchAmplitudeRad;
        roll = Math.sin(phi) * profile.rollAmplitudeRad;
      } else {
        // 3-beat CANTER: pronounced suspension wave + rocking-horse pitch
        vert =
          Math.sin(phi) * profile.verticalAmplitudeM +
          Math.sin(phi * 2 - 0.6) * profile.verticalAmplitudeM * 0.25;
        pitch = Math.cos(phi) * profile.pitchAmplitudeRad;
        const leadSign = this.state.leadLeg === 'LEFT' ? -1 : 1;
        roll = Math.sin(phi) * profile.rollAmplitudeRad * leadSign;
      }

      // Add subtle inside lean when turning & rider weight shift
      const centrifugalLean = -this.state.turnRate * clamp(this.state.speed / 6, 0.1, 0.45) * 0.22;
      this.state.verticalMotion = vert + jumpResult.heightOffsetM;
      this.state.pitch = pitch + jumpResult.pitchRad;
      this.state.roll = roll + centrifugalLean + aids.lateralBalance * 0.03;
    }

    this.state.position = {
      x: nextX,
      y: Math.max(0, this.state.verticalMotion),
      z: nextZ,
    };

    return events;
  }

  private detectHoofbeats(
    gait: HorseGait,
    prevPhase: number,
    currPhase: number,
    out: Array<'FL' | 'FR' | 'BL' | 'BR'>
  ): void {
    const crossed = (threshold: number): boolean => {
      if (currPhase >= prevPhase) {
        return prevPhase < threshold && currPhase >= threshold;
      }
      return prevPhase < threshold || currPhase >= threshold;
    };

    if (gait === 'WALK') {
      if (crossed(0.05)) out.push('BL');
      if (crossed(0.30)) out.push('FL');
      if (crossed(0.55)) out.push('BR');
      if (crossed(0.80)) out.push('FR');
    } else if (gait === 'TROT') {
      if (crossed(0.08)) {
        out.push('FL');
        out.push('BR');
      }
      if (crossed(0.58)) {
        out.push('FR');
        out.push('BL');
      }
    } else if (gait === 'CANTER') {
      if (this.state.leadLeg === 'LEFT') {
        if (crossed(0.10)) out.push('BR');
        if (crossed(0.34)) {
          out.push('BL');
          out.push('FR');
        }
        if (crossed(0.62)) out.push('FL');
      } else {
        if (crossed(0.10)) out.push('BL');
        if (crossed(0.34)) {
          out.push('BR');
          out.push('FL');
        }
        if (crossed(0.62)) out.push('FR');
      }
    }
  }
}
