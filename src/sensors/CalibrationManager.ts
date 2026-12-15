import { CalibrationProfile, ChannelCalibration } from '../core/Types';
import { RiderInputState } from '../rider/RiderInputState';
import { applyDeadzone, clamp01 } from './Filter';

export type CalibrationChannel = keyof Omit<CalibrationProfile, 'updatedAt'>;

export function createDefaultCalibrationProfile(): CalibrationProfile {
  const reinDefault: ChannelCalibration = {
    zeroOffset: 0,
    maxValue: 1,
    deadzone: 0.02,
    inverted: false,
  };
  const stirrupDefault: ChannelCalibration = {
    zeroOffset: 0,
    maxValue: 1,
    deadzone: 0,
    inverted: false,
  };
  const legDefault: ChannelCalibration = {
    zeroOffset: 0,
    maxValue: 1,
    deadzone: 0.02,
    inverted: false,
  };
  const leanDefault: ChannelCalibration = {
    zeroOffset: 0,
    maxValue: 1,
    deadzone: 0,
    inverted: false,
  };

  return {
    leftRein: { ...reinDefault },
    rightRein: { ...reinDefault },
    leftStirrup: { ...stirrupDefault },
    rightStirrup: { ...stirrupDefault },
    leftLeg: { ...legDefault },
    rightLeg: { ...legDefault },
    forwardLean: { ...leanDefault },
    updatedAt: Date.now(),
  };
}

export class CalibrationManager {
  private profile: CalibrationProfile;

  constructor(initialProfile?: CalibrationProfile) {
    this.profile = initialProfile
      ? { ...createDefaultCalibrationProfile(), ...initialProfile }
      : createDefaultCalibrationProfile();
  }

  getProfile(): CalibrationProfile {
    return this.profile;
  }

  setProfile(profile: CalibrationProfile): void {
    this.profile = { ...profile, updatedAt: Date.now() };
  }

  resetDefaults(): CalibrationProfile {
    this.profile = createDefaultCalibrationProfile();
    return this.profile;
  }

  captureZeroPoint(rawInput: RiderInputState): CalibrationProfile {
    this.profile.leftRein.zeroOffset = Math.min(0.4, Math.max(0, rawInput.leftRein));
    this.profile.rightRein.zeroOffset = Math.min(0.4, Math.max(0, rawInput.rightRein));
    this.profile.leftLeg.zeroOffset = Math.min(0.4, Math.max(0, rawInput.leftLeg));
    this.profile.rightLeg.zeroOffset = Math.min(0.4, Math.max(0, rawInput.rightLeg));
    this.profile.updatedAt = Date.now();
    return this.profile;
  }

  captureMaxChannel(channel: CalibrationChannel, rawValue: number): CalibrationProfile {
    const ch = this.profile[channel];
    ch.maxValue = Math.max(ch.zeroOffset + 0.15, Math.min(1, rawValue));
    this.profile.updatedAt = Date.now();
    return this.profile;
  }

  updateChannel(channel: CalibrationChannel, patch: Partial<ChannelCalibration>): CalibrationProfile {
    this.profile[channel] = { ...this.profile[channel], ...patch };
    this.profile.updatedAt = Date.now();
    return this.profile;
  }

  applyChannel(channel: CalibrationChannel, rawValue: number): number {
    const ch = this.profile[channel];
    let v = ch.inverted ? 1 - rawValue : rawValue;
    const span = Math.max(0.05, ch.maxValue - ch.zeroOffset);
    v = clamp01((v - ch.zeroOffset) / span);
    if (ch.deadzone > 0) {
      v = applyDeadzone(v, ch.deadzone);
    }
    return clamp01(v);
  }
}
