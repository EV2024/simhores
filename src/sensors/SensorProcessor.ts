import { RiderInputState } from '../rider/RiderInputState';
import { CalibrationManager } from './CalibrationManager';
import { LowPassFilter } from './Filter';

export class SensorProcessor {
  private readonly calibration: CalibrationManager;
  private readonly filters: {
    leftRein: LowPassFilter;
    rightRein: LowPassFilter;
    leftStirrup: LowPassFilter;
    rightStirrup: LowPassFilter;
    leftLeg: LowPassFilter;
    rightLeg: LowPassFilter;
    forwardLean: LowPassFilter;
  };

  constructor(calibration: CalibrationManager) {
    this.calibration = calibration;
    this.filters = {
      leftRein: new LowPassFilter(14, 0.12),
      rightRein: new LowPassFilter(14, 0.12),
      leftStirrup: new LowPassFilter(12, 0.5),
      rightStirrup: new LowPassFilter(12, 0.5),
      leftLeg: new LowPassFilter(14, 0),
      rightLeg: new LowPassFilter(14, 0),
      forwardLean: new LowPassFilter(10, 0.35),
    };
  }

  reset(initial?: RiderInputState): void {
    this.filters.leftRein.reset(initial?.leftRein ?? 0.12);
    this.filters.rightRein.reset(initial?.rightRein ?? 0.12);
    this.filters.leftStirrup.reset(initial?.leftStirrup ?? 0.5);
    this.filters.rightStirrup.reset(initial?.rightStirrup ?? 0.5);
    this.filters.leftLeg.reset(initial?.leftLeg ?? 0);
    this.filters.rightLeg.reset(initial?.rightLeg ?? 0);
    this.filters.forwardLean.reset(initial?.forwardLean ?? 0.35);
  }

  process(raw: RiderInputState, dt: number): RiderInputState {
    if (!raw.isValid) {
      return {
        ...raw,
        leftRein: this.filters.leftRein.current,
        rightRein: this.filters.rightRein.current,
        leftStirrup: this.filters.leftStirrup.current,
        rightStirrup: this.filters.rightStirrup.current,
        leftLeg: 0,
        rightLeg: 0,
        forwardLean: this.filters.forwardLean.current,
        isValid: false,
      };
    }

    const cLeftRein = this.calibration.applyChannel('leftRein', raw.leftRein);
    const cRightRein = this.calibration.applyChannel('rightRein', raw.rightRein);
    const cLeftStirrup = this.calibration.applyChannel('leftStirrup', raw.leftStirrup);
    const cRightStirrup = this.calibration.applyChannel('rightStirrup', raw.rightStirrup);
    const cLeftLeg = this.calibration.applyChannel('leftLeg', raw.leftLeg);
    const cRightLeg = this.calibration.applyChannel('rightLeg', raw.rightLeg);
    const cForwardLean = this.calibration.applyChannel('forwardLean', raw.forwardLean);

    return {
      leftRein: this.filters.leftRein.update(cLeftRein, dt),
      rightRein: this.filters.rightRein.update(cRightRein, dt),
      leftStirrup: this.filters.leftStirrup.update(cLeftStirrup, dt),
      rightStirrup: this.filters.rightStirrup.update(cRightStirrup, dt),
      leftLeg: this.filters.leftLeg.update(cLeftLeg, dt),
      rightLeg: this.filters.rightLeg.update(cRightLeg, dt),
      forwardLean: this.filters.forwardLean.update(cForwardLean, dt),
      isValid: true,
      timestamp: raw.timestamp,
    };
  }
}
