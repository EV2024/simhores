import { DeviceStatus } from '../core/Types';
import { createNeutralRiderInput, RiderInputState } from '../rider/RiderInputState';
import { IRiderInputDevice } from './IRiderInputDevice';

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export type MockInputChannel =
  | 'leftRein'
  | 'rightRein'
  | 'leftStirrup'
  | 'rightStirrup'
  | 'leftLeg'
  | 'rightLeg'
  | 'forwardLean';

/**
 * Software hardware emulator that produces RiderInputState samples.
 * Driven by UI Hardware Simulation sliders or optional dev-debug keyboard assist.
 */
export class MockRiderInputDevice implements IRiderInputDevice {
  readonly id = 'mock-equisim-sensors';
  readonly name = 'Mock 硬件传感器仿真器';

  private status: DeviceStatus = 'connected';
  private state: RiderInputState = createNeutralRiderInput();
  private lastError: string | null = null;

  async connect(): Promise<void> {
    this.status = 'connected';
    this.lastError = null;
    this.state.isValid = true;
    this.state.timestamp = Date.now();
  }

  async disconnect(): Promise<void> {
    this.status = 'disconnected';
    this.state.isValid = false;
  }

  setChannel(channel: MockInputChannel, value: number): void {
    this.state[channel] = clamp01(value);
    this.state.timestamp = Date.now();
  }

  setPartial(patch: Partial<Omit<RiderInputState, 'isValid' | 'timestamp'>>): void {
    if (patch.leftRein !== undefined) this.state.leftRein = clamp01(patch.leftRein);
    if (patch.rightRein !== undefined) this.state.rightRein = clamp01(patch.rightRein);
    if (patch.leftStirrup !== undefined) this.state.leftStirrup = clamp01(patch.leftStirrup);
    if (patch.rightStirrup !== undefined) this.state.rightStirrup = clamp01(patch.rightStirrup);
    if (patch.leftLeg !== undefined) this.state.leftLeg = clamp01(patch.leftLeg);
    if (patch.rightLeg !== undefined) this.state.rightLeg = clamp01(patch.rightLeg);
    if (patch.forwardLean !== undefined) this.state.forwardLean = clamp01(patch.forwardLean);
    this.state.timestamp = Date.now();
  }

  resetNeutral(): void {
    const neutral = createNeutralRiderInput();
    this.state = {
      ...neutral,
      isValid: this.status === 'connected',
    };
  }

  getLatestInput(): RiderInputState {
    return {
      ...this.state,
      isValid: this.status === 'connected',
      timestamp: Date.now(),
    };
  }

  getConnectionStatus(): DeviceStatus {
    return this.status;
  }

  getLastError(): string | null {
    return this.lastError;
  }
}
