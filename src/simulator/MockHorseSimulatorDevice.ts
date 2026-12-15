import { HorseMotionState } from '../horse/HorseMotionState';
import {
  HorseMotionCommand,
  IHorseSimulatorDevice,
  SimulatorStatus,
} from './IHorseSimulatorDevice';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

const SAFETY_ENVELOPE = {
  maxHeaveMm: 180,
  minHeaveMm: -140,
  maxPitchDeg: 18,
  maxRollDeg: 14,
  maxPitchRateDegPerSec: 95,
  maxRollRateDegPerSec: 80,
};

/**
 * First-phase software actuator controller & safety limiter for future physical mechanical horse.
 * Converts HorseMotionState -> clamped HorseMotionCommand and maintains a live command history.
 */
export class MockHorseSimulatorDevice implements IHorseSimulatorDevice {
  private status: SimulatorStatus = 'ready';
  private lastCommand: HorseMotionCommand | null = null;
  private commandCount = 0;
  private recentHistory: HorseMotionCommand[] = [];
  private maxHistory = 30;

  async connect(): Promise<void> {
    this.status = 'active';
  }

  async disconnect(): Promise<void> {
    this.requestSafeStop();
    this.status = 'disconnected';
  }

  fromMotionState(state: HorseMotionState): HorseMotionCommand {
    const heaveMm = clamp(
      state.verticalMotion * 1000,
      SAFETY_ENVELOPE.minHeaveMm,
      SAFETY_ENVELOPE.maxHeaveMm
    );
    const pitchDeg = clamp(
      (state.pitch * 180) / Math.PI,
      -SAFETY_ENVELOPE.maxPitchDeg,
      SAFETY_ENVELOPE.maxPitchDeg
    );
    const rollDeg = clamp(
      (state.roll * 180) / Math.PI,
      -SAFETY_ENVELOPE.maxRollDeg,
      SAFETY_ENVELOPE.maxRollDeg
    );
    const yawRateDegPerSec = clamp((state.turnRate * 180) / Math.PI, -65, 65);

    return {
      timestamp: Date.now(),
      gait: state.gait,
      jumpPhase: state.jumpPhase,
      heaveMm,
      pitchDeg,
      rollDeg,
      surgeAccelMps2: clamp(state.acceleration, -6, 6),
      yawRateDegPerSec,
      gaitFrequencyHz: state.gaitFrequency,
      gaitPhase: state.gaitPhase,
      emergencyStop: this.status === 'safe_stopped',
    };
  }

  async sendMotionCommand(command: HorseMotionCommand): Promise<void> {
    if (this.status === 'disconnected') return;

    if (this.status === 'safe_stopped') {
      const zeroed: HorseMotionCommand = {
        ...command,
        heaveMm: 0,
        pitchDeg: 0,
        rollDeg: 0,
        surgeAccelMps2: 0,
        yawRateDegPerSec: 0,
        gaitFrequencyHz: 0,
        emergencyStop: true,
      };
      this.lastCommand = zeroed;
      return;
    }

    // Apply safety envelope rate limiting relative to previous command
    let safeCmd = { ...command };
    if (this.lastCommand) {
      const dt = Math.max(0.008, (command.timestamp - this.lastCommand.timestamp) / 1000);
      const maxPitchDelta = SAFETY_ENVELOPE.maxPitchRateDegPerSec * dt;
      const maxRollDelta = SAFETY_ENVELOPE.maxRollRateDegPerSec * dt;
      safeCmd.pitchDeg = clamp(
        safeCmd.pitchDeg,
        this.lastCommand.pitchDeg - maxPitchDelta,
        this.lastCommand.pitchDeg + maxPitchDelta
      );
      safeCmd.rollDeg = clamp(
        safeCmd.rollDeg,
        this.lastCommand.rollDeg - maxRollDelta,
        this.lastCommand.rollDeg + maxRollDelta
      );
    }

    safeCmd.heaveMm = clamp(safeCmd.heaveMm, SAFETY_ENVELOPE.minHeaveMm, SAFETY_ENVELOPE.maxHeaveMm);
    safeCmd.pitchDeg = clamp(safeCmd.pitchDeg, -SAFETY_ENVELOPE.maxPitchDeg, SAFETY_ENVELOPE.maxPitchDeg);
    safeCmd.rollDeg = clamp(safeCmd.rollDeg, -SAFETY_ENVELOPE.maxRollDeg, SAFETY_ENVELOPE.maxRollDeg);

    this.status = 'active';
    this.lastCommand = safeCmd;
    this.commandCount++;
    this.recentHistory.push(safeCmd);
    if (this.recentHistory.length > this.maxHistory) {
      this.recentHistory.shift();
    }
  }

  getStatus(): SimulatorStatus {
    return this.status;
  }

  requestSafeStop(): void {
    this.status = 'safe_stopped';
    if (this.lastCommand) {
      this.lastCommand = {
        ...this.lastCommand,
        heaveMm: 0,
        pitchDeg: 0,
        rollDeg: 0,
        surgeAccelMps2: 0,
        yawRateDegPerSec: 0,
        emergencyStop: true,
        timestamp: Date.now(),
      };
    }
  }

  resumeFromSafeStop(): void {
    if (this.status === 'safe_stopped') {
      this.status = 'active';
    }
  }

  getLastCommand(): HorseMotionCommand | null {
    return this.lastCommand;
  }

  getCommandCount(): number {
    return this.commandCount;
  }

  getRecentHistory(): HorseMotionCommand[] {
    return this.recentHistory;
  }
}
