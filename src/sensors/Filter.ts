export class LowPassFilter {
  private value: number;
  private initialized = false;
  private readonly cutoffHz: number;

  constructor(cutoffHz = 10, initialValue = 0) {
    this.cutoffHz = Math.max(0.5, cutoffHz);
    this.value = initialValue;
  }

  reset(initialValue = 0): void {
    this.value = initialValue;
    this.initialized = false;
  }

  update(sample: number, dt: number): number {
    if (!Number.isFinite(sample)) return this.value;
    if (!this.initialized || dt <= 0) {
      this.value = sample;
      this.initialized = true;
      return this.value;
    }
    const rc = 1 / (2 * Math.PI * this.cutoffHz);
    const alpha = dt / (rc + dt);
    this.value = this.value + alpha * (sample - this.value);
    return this.value;
  }

  get current(): number {
    return this.value;
  }
}

export function applyDeadzone(value: number, deadzone: number): number {
  if (value <= deadzone) return 0;
  return (value - deadzone) / Math.max(0.0001, 1 - deadzone);
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}
