import { HorseGait, JumpPhase, LeadLeg, Vec3 } from '../core/Types';

export interface HorseMotionState {
  gait: HorseGait;

  speed: number;
  targetSpeed: number;

  acceleration: number;

  heading: number;
  turnRate: number;

  gaitPhase: number;
  gaitFrequency: number;

  verticalMotion: number;
  pitch: number;
  roll: number;

  jumpPhase: JumpPhase;

  isGrounded: boolean;
  isMoving: boolean;

  // Spatial and biomechanical extensions
  position: Vec3;
  leadLeg: LeadLeg;
  jumpProgress: number; // 0..1 within current jump phase
  neckFlexion: number; // -1 (left bend) .. +1 (right bend)
  activeObstacleId: string | null;
}

export function createInitialHorseMotionState(
  x = 0,
  z = 16,
  heading = 0
): HorseMotionState {
  return {
    gait: 'HALT',
    speed: 0,
    targetSpeed: 0,
    acceleration: 0,
    heading,
    turnRate: 0,
    gaitPhase: 0,
    gaitFrequency: 0.35,
    verticalMotion: 0,
    pitch: 0,
    roll: 0,
    jumpPhase: 'NONE',
    isGrounded: true,
    isMoving: false,
    position: { x, y: 0, z },
    leadLeg: 'LEFT',
    jumpProgress: 0,
    neckFlexion: 0,
    activeObstacleId: null,
  };
}
