import { DeviceStatus } from '../core/Types';
import { RiderInputState } from '../rider/RiderInputState';

export interface IRiderInputDevice {
  readonly id: string;
  readonly name: string;

  connect(): Promise<void>;
  disconnect(): Promise<void>;

  getLatestInput(): RiderInputState;
  getConnectionStatus(): DeviceStatus;
  getLastError(): string | null;
}
