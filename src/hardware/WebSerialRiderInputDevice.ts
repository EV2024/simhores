import { DeviceStatus } from '../core/Types';
import { createNeutralRiderInput, RiderInputState } from '../rider/RiderInputState';
import { IRiderInputDevice } from './IRiderInputDevice';

interface SerialPortLike {
  readable: ReadableStream<Uint8Array> | null;
  open(options: { baudRate: number }): Promise<void>;
  close(): Promise<void>;
  addEventListener?(type: string, listener: EventListener): void;
  removeEventListener?(type: string, listener: EventListener): void;
}

interface NavigatorSerialLike {
  requestPort(): Promise<SerialPortLike>;
}

function clamp01(v: number): number {
  return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;
}

export class WebSerialRiderInputDevice implements IRiderInputDevice {
  readonly id = 'web-serial-rig';
  readonly name = 'Web Serial 实体马术传感器';

  private status: DeviceStatus = 'disconnected';
  private lastError: string | null = null;
  private latestInput: RiderInputState = { ...createNeutralRiderInput(), isValid: false };
  private port: SerialPortLike | null = null;
  private reader: ReadableStreamDefaultReader<string> | null = null;
  private reading = false;
  private baudRate = 115200;
  private lineBuffer = '';
  private onDisconnectCallback?: () => void;

  constructor(baudRate = 115200, onDisconnect?: () => void) {
    this.baudRate = baudRate;
    this.onDisconnectCallback = onDisconnect;
  }

  static isSupported(): boolean {
    return typeof navigator !== 'undefined' && 'serial' in navigator;
  }

  setBaudRate(baudRate: number): void {
    this.baudRate = baudRate;
  }

  async connect(): Promise<void> {
    if (!WebSerialRiderInputDevice.isSupported()) {
      this.status = 'error';
      this.lastError = '当前浏览器不支持 Web Serial API，请使用桌面版 Chrome 或 Edge，或切换为仿真输入。';
      throw new Error(this.lastError);
    }

    this.status = 'connecting';
    this.lastError = null;

    try {
      const serial = (navigator as unknown as { serial: NavigatorSerialLike }).serial;
      this.port = await serial.requestPort();
      await this.port.open({ baudRate: this.baudRate });

      this.port.addEventListener?.('disconnect', this.handlePortDisconnect);

      this.status = 'connected';
      this.latestInput.isValid = true;
      this.latestInput.timestamp = Date.now();
      this.startReadLoop();
    } catch (err) {
      this.status = 'error';
      this.lastError =
        err instanceof Error ? `串口连接失败: ${err.message}` : '串口连接被取消或发生未知错误';
      throw err;
    }
  }

  private handlePortDisconnect = (): void => {
    this.reading = false;
    this.status = 'disconnected';
    this.latestInput.isValid = false;
    this.lastError = '实体传感器串口已断开连接';
    this.onDisconnectCallback?.();
  };

  private async startReadLoop(): Promise<void> {
    if (!this.port?.readable) return;
    this.reading = true;

    const decoder = new TextDecoderStream();
    const pipeDone = this.port.readable.pipeTo(decoder.writable as unknown as WritableStream<Uint8Array>);
    this.reader = decoder.readable.getReader();

    try {
      while (this.reading) {
        const { value, done } = await this.reader.read();
        if (done) break;
        if (value) {
          this.lineBuffer += value;
          const lines = this.lineBuffer.split(/\r?\n/);
          this.lineBuffer = lines.pop() ?? '';
          for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed) this.parseLine(trimmed);
          }
        }
      }
    } catch (err) {
      if (this.reading) {
        this.status = 'error';
        this.latestInput.isValid = false;
        this.lastError = err instanceof Error ? `读取串口失败: ${err.message}` : '串口读取异常';
      }
    } finally {
      try {
        this.reader?.releaseLock();
      } catch {
        // ignore release lock error
      }
      await pipeDone.catch(() => undefined);
    }
  }

  /**
   * Accepts JSON lines: {"lr":0.2,"rr":0.2,"ls":0.5,"rs":0.5,"ll":0,"rl":0,"lean":0.35}
   * or CSV lines: lr,rr,ls,rs,ll,rl,lean
   */
  private parseLine(line: string): void {
    try {
      if (line.startsWith('{')) {
        const obj = JSON.parse(line) as Record<string, unknown>;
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
      } else {
        const parts = line.split(',').map((p) => Number(p.trim()));
        if (parts.length >= 4 && parts.every((n) => Number.isFinite(n))) {
          this.latestInput = {
            leftRein: clamp01(parts[0]),
            rightRein: clamp01(parts[1]),
            leftStirrup: clamp01(parts[2]),
            rightStirrup: clamp01(parts[3]),
            leftLeg: clamp01(parts[4] ?? 0),
            rightLeg: clamp01(parts[5] ?? 0),
            forwardLean: clamp01(parts[6] ?? 0.35),
            isValid: true,
            timestamp: Date.now(),
          };
        }
      }
    } catch {
      // Ignore malformed line frames
    }
  }

  async disconnect(): Promise<void> {
    this.reading = false;
    try {
      await this.reader?.cancel();
    } catch {
      // ignore
    }
    if (this.port) {
      this.port.removeEventListener?.('disconnect', this.handlePortDisconnect);
      try {
        await this.port.close();
      } catch {
        // ignore
      }
    }
    this.port = null;
    this.reader = null;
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
