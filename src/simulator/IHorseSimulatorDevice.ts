import { HorseGait, JumpPhase } from '../core/Types';

export type SimulatorStatus = 'disconnected' | 'ready' | 'active' | 'safe_stopped' | 'error';

/**
 * Hardware-independent actuator command derived exclusively from HorseMotionState
 * (never directly from Three.js mesh transforms).
 */
export interface HorseMotionCommand {
  timestamp: number;
  gait: HorseGait;
  jumpPhase: JumpPhase;
  heaveMm: number; // Vertical saddle actuator displacement (-140..+180 mm)
  pitchDeg: number; // Fore-aft pitch (-18..+18 deg)
  rollDeg: number; // Lateral roll (-14..+14 deg)
  surgeAccelMps2: number; // Longitudinal acceleration cue
  yawRateDegPerSec: number; // Turning cue
  gaitFrequencyHz: number;
  gaitPhase: number;
  emergencyStop: boolean;
}

export interface IHorseSimulatorDevice {
  connect(): Promise<void>;
  disconnect(): Promise<void>;

  sendMotionCommand(command: HorseMotionCommand): Promise<void>;

  getStatus(): SimulatorStatus;

  requestSafeStop(): void;
}
