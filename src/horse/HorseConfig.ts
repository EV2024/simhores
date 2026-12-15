import { ArenaBounds, HorseGait } from '../core/Types';

export interface GaitProfile {
  minSpeed: number;
  cruiseSpeed: number;
  maxSpeed: number;
  baseFrequencyHz: number;
  verticalAmplitudeM: number;
  pitchAmplitudeRad: number;
  rollAmplitudeRad: number;
  maxTurnRateRad: number;
}

export const DEFAULT_ARENA_BOUNDS: ArenaBounds = {
  // Configurable prototype indoor arena dimensions (not claimed as official competition standard)
  halfWidth: 14, // 28 m wide
  halfLength: 24, // 48 m long
  wallMargin: 1.45,
};

export const GAIT_PROFILES: Record<'HALT' | 'WALK' | 'TROT' | 'CANTER', GaitProfile> = {
  HALT: {
    minSpeed: 0,
    cruiseSpeed: 0,
    maxSpeed: 0.2,
    baseFrequencyHz: 0.35, // Gentle breathing rhythm
    verticalAmplitudeM: 0.006,
    pitchAmplitudeRad: 0.005,
    rollAmplitudeRad: 0.004,
    maxTurnRateRad: 0.35, // Turn on the forehand / haunches slowly
  },
  WALK: {
    minSpeed: 0.5,
    cruiseSpeed: 1.65,
    maxSpeed: 2.25,
    baseFrequencyHz: 0.95, // 4-beat stride cycle ~0.95 Hz
    verticalAmplitudeM: 0.022,
    pitchAmplitudeRad: 0.016,
    rollAmplitudeRad: 0.018,
    maxTurnRateRad: 0.85,
  },
  TROT: {
    minSpeed: 2.3,
    cruiseSpeed: 3.7,
    maxSpeed: 4.7,
    baseFrequencyHz: 1.48, // 2-beat diagonal bounce ~1.48 Hz (2.96 steps/s)
    verticalAmplitudeM: 0.058,
    pitchAmplitudeRad: 0.026,
    rollAmplitudeRad: 0.022,
    maxTurnRateRad: 0.78,
  },
  CANTER: {
    minSpeed: 4.6,
    cruiseSpeed: 6.7,
    maxSpeed: 8.6,
    baseFrequencyHz: 1.78, // 3-beat canter ~1.78 strides/s
    verticalAmplitudeM: 0.088,
    pitchAmplitudeRad: 0.052,
    rollAmplitudeRad: 0.036,
    maxTurnRateRad: 0.68,
  },
};

export const JUMP_CONFIG = {
  approachDistanceM: 5.5,
  takeoffDistanceM: 1.85,
  preparationDurationSec: 0.28,
  takeoffDurationSec: 0.16,
  flightDurationSec: 0.58,
  landingDurationSec: 0.24,
  recoveryDurationSec: 0.38,
  baseApexHeightM: 1.25,
  minJumpSpeedMps: 3.4,
};

export function getGaitLabel(gait: HorseGait): string {
  switch (gait) {
    case 'HALT':
      return '立定 Halt';
    case 'WALK':
      return '慢步 Walk';
    case 'TROT':
      return '快步 Trot';
    case 'CANTER':
      return '跑步 Canter';
    case 'JUMP':
      return '跳跃 Jump';
    case 'GALLOP':
      return '袭步 Gallop';
    case 'PIAFFE':
      return '原地踏步 Piaffe';
    case 'PASSAGE':
      return '巴沙吉 Passage';
  }
}
