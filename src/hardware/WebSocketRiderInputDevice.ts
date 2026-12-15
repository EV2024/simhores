import { DeviceStatus } from '../core/Types';
import { createNeutralRiderInput, RiderInputState } from '../rider/RiderInputState';
import { IRiderInputDevice } from './IRiderInputDevice';

function clamp01(v: number): number {
  return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;
}

export class WebSocketRiderInputDevice implements IRiderInputDevice {
  readonly id = 'websocket-rig';
  readonly name = 'WebSocket 远程传感器桥接';

  private url: string;
  private status: DeviceStatus = 'disconnected';
  private lastError: string | null = null;
  private socket: WebSocket | null = null;
  private latestInput: RiderInputState = { ...createNeutralRiderInput(), isValid: false };

  constructor(url = 'ws://localhost:8765/sensors') {
    this.url = url;
  }

  setUrl(url: string): void {
    this.url = url;
  }

  getUrl(): string {
    return this.url;
  }

  async connect(): Promise<void> {
    if (typeof WebSocket === 'undefined') {
      this.status = 'error';
      this.lastError = '当前环境不支持 WebSocket';
      throw new Error(this.lastError);
    }

    await this.disconnect();
    this.status = 'connecting';
    this.lastError = null;

    return new Promise((resolve, reject) => {
      try {
        const ws = new WebSocket(this.url);
        this.socket = ws;

        const timeout = window.setTimeout(() => {
          if (this.status === 'connecting') {
            ws.close();
            this.status = 'error';
            this.lastError = `连接超时: ${this.url}`;
            reject(new Error(this.lastError));
          }
        }, 4000);

        ws.onopen = () => {
          window.clearTimeout(timeout);
          this.status = 'connected';
          this.latestInput.isValid = true;
          this.latestInput.timestamp = Date.now();
          resolve();
        };

        ws.onmessage = (event) => {
          this.handleMessage(String(event.data));
        };

        ws.onerror = () => {
          window.clearTimeout(timeout);
          this.status = 'error';
          this.latestInput.isValid = false;
          this.lastError = `无法连接到 WebSocket 服务 (${this.url})`;
          reject(new Error(this.lastError));
        };

        ws.onclose = () => {
          window.clearTimeout(timeout);
          if (this.status === 'connected') {
            this.status = 'disconnected';
            this.latestInput.isValid = false;
            this.lastError = 'WebSocket 连接已断开';
          }
        };
      } catch (err) {
        this.status = 'error';
        this.lastError = err instanceof Error ? err.message : 'WebSocket 初始化失败';
        reject(err);
      }
    });
  }

  private handleMessage(payload: string): void {
    try {
      const obj = JSON.parse(payload) as Record<string, unknown>;
      this.latestInput = {
        leftRein: clamp01(Number(obj.leftRein ?? obj.lr ?? this.latestInput.leftRein)),
        rightRein: clamp01(Number(obj.rightRein ?? obj.rr ?? this.latestInput.rightRein)),
        leftStirrup: clamp01(Number(obj.leftStirrup ?? obj.ls ?? this.latestInput.leftStirrup)),
        rightStirrup: clamp01(Number(obj.rightStirrup ?? obj.rs ?? this.latestInput.rightStirrup)),
        leftLeg: clamp01(Number(obj.leftLeg ?? obj.ll ?? this.latestInput.leftLeg)),
        rightLeg: clamp01(Number(obj.rightLeg ?? obj.rl ?? this.latestInput.rightLeg)),
        forwardLean: clamp01(Number(obj.forwardLean ?? obj.lean ?? this.latestInput.forwardLean)),
        isValid: true,
        timestamp: Date.now(),
      };
    } catch {
      // ignore invalid frames
    }
  }

  async disconnect(): Promise<void> {
    if (this.socket) {
      try {
        this.socket.close();
      } catch {
        // ignore
      }
      this.socket = null;
    }
    this.status = 'disconnected';
    this.latestInput.isValid = false;
  }

  getLatestInput(): RiderInputState {
    return { ...this.latestInput };
  }

  getConnectionStatus(): DeviceStatus {
    return this.status;
  }

  getLastError(): string | null {
    return this.lastError;
  }
}
