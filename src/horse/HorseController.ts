import { globalEventBus } from '../core/EventBus';
import { ObstacleData } from '../core/Types';
import { RiderAidsEngine } from '../rider/RiderAidsEngine';
import { RiderAidState, RiderInputState } from '../rider/RiderInputState';
import { MockHorseSimulatorDevice } from '../simulator/MockHorseSimulatorDevice';
import { HorseMotionModel } from './HorseMotionModel';
import { HorseMotionState } from './HorseMotionState';

/**
 * Coordinates RiderAidsEngine -> HorseMotionModel -> MockHorseSimulatorDevice.
 * Emits domain events on gait shifts, jump phase shifts, obstacle clears, and hoofbeats.
 */
export class HorseController {
  readonly motionModel = new HorseMotionModel();
  readonly aidsEngine = new RiderAidsEngine();
  readonly simulatorDevice = new MockHorseSimulatorDevice();

  private latestAidState: RiderAidState = {
    forwardAid: 0,
    slowAid: 0,
    haltAid: 0,
    leftTurnAid: 0,
    rightTurnAid: 0,
    lateralBalance: 0,
    foreAftBalance: 0,
    jumpPreparationAid: 0,
  };

  async initSimulator(): Promise<void> {
    await this.simulatorDevice.connect();
  }

  reset(x = 0, z = 16, heading = 0): void {
    this.motionModel.reset(x, z, heading);
    this.aidsEngine.reset();
    this.simulatorDevice.resumeFromSafeStop();
  }

  setReinSensitivity(sensitivity: number): void {
    this.aidsEngine.setReinSensitivity(sensitivity);
  }

  updateFixed(
    processedInput: RiderInputState,
    dt: number,
    obstacles: ObstacleData[]
  ): { motion: HorseMotionState; aids: RiderAidState } {
    this.latestAidState = this.aidsEngine.evaluate(processedInput, dt);
    const events = this.motionModel.step(this.latestAidState, dt, obstacles);
    const motion = this.motionModel.getState();

    // Translate HorseMotionState -> mechanical simulator actuator command
    const cmd = this.simulatorDevice.fromMotionState(motion);
    void this.simulatorDevice.sendMotionCommand(cmd);

    if (events.gaitChanged) {
      globalEventBus.emit('horse:gaitChanged', events.gaitChanged);
    }
    if (events.jumpPhaseChanged) {
      globalEventBus.emit('horse:jumpPhaseChanged', events.jumpPhaseChanged);
    }
    if (events.obstacleCleared) {
      globalEventBus.emit('horse:obstacleCleared', events.obstacleCleared);
    }
    for (const leg of events.hoofbeats) {
      const intensity =
        motion.gait === 'CANTER' ? 0.9 : motion.gait === 'TROT' ? 0.65 : 0.4;
      globalEventBus.emit('horse:hoofbeat', { leg, intensity });
    }

    return { motion, aids: this.latestAidState };
  }

  getLatestAids(): RiderAidState {
    return this.latestAidState;
  }

  getMotionState(): HorseMotionState {
    return this.motionModel.getState();
  }
}
