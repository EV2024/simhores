export type DeviceStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'error';

export type DeviceType = 'mock' | 'webserial' | 'websocket';

export type AppPage =
  | 'menu'
  | 'devices'
  | 'calibration'
  | 'lessons'
  | 'training'
  | 'report';

export type SimulationState = 'title' | 'playing' | 'paused' | 'gameover';

export type HorseGait =
  | 'HALT'
  | 'WALK'
  | 'TROT'
  | 'CANTER'
  | 'GALLOP'
  | 'PIAFFE'
  | 'PASSAGE'
  | 'JUMP';

export type JumpPhase =
  | 'NONE'
  | 'APPROACH'
  | 'PREPARATION'
  | 'TAKEOFF'
  | 'FLIGHT'
  | 'LANDING'
  | 'RECOVERY';

export type LeadLeg = 'LEFT' | 'RIGHT';

export type TrainingLessonId =
  | 'lesson-01'
  | 'lesson-02'
  | 'lesson-03'
  | 'lesson-04'
  | 'lesson-05'
  | 'lesson-06';

export interface ChannelCalibration {
  zeroOffset: number;
  maxValue: number;
  deadzone: number;
  inverted: boolean;
}

export interface CalibrationProfile {
  leftRein: ChannelCalibration;
  rightRein: ChannelCalibration;
  leftStirrup: ChannelCalibration;
  rightStirrup: ChannelCalibration;
  leftLeg: ChannelCalibration;
  rightLeg: ChannelCalibration;
  forwardLean: ChannelCalibration;
  updatedAt: number;
}

export interface RiderSettings {
  cameraShakeIntensity: number; // 0 to 1
  reinSensitivity: number; // 0.5 to 1.5
  audioMuted: boolean;
  showDebugKeyboardHint: boolean;
  debugOrbitCamera: boolean;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface ObstacleData {
  id: string;
  name: string;
  position: Vec3;
  rotationY: number;
  width: number;
  height: number;
  approachRadius: number;
  clearanceHeight: number;
  cleared?: boolean;
  knocked?: boolean;
}

export interface ArenaBounds {
  halfWidth: number; // X extent (-halfWidth .. +halfWidth)
  halfLength: number; // Z extent (-halfLength .. +halfLength)
  wallMargin: number;
}

export interface CheckpointGate {
  id: string;
  label: string;
  position: Vec3;
  radius: number;
  requiredGait?: HorseGait;
  reached: boolean;
}

export interface TrainingRecord {
  id: string;
  lessonId: TrainingLessonId;
  lessonTitle: string;
  completedAt: number;
  durationSec: number;
  overallScore: number;
  gaitStabilityScore: number;
  reinSymmetryScore: number;
  balanceScore: number;
  objectiveScore: number;
  passed: boolean;
  summary: string;
  obstaclesCleared: number;
  obstaclesTotal: number;
}
