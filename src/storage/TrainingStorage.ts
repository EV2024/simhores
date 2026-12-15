import { CalibrationProfile, RiderSettings, TrainingRecord } from '../core/Types';
import { createDefaultCalibrationProfile } from '../sensors/CalibrationManager';

const KEYS = {
  calibration: 'equisim_calibration_v1',
  settings: 'equisim_settings_v1',
  records: 'equisim_records_v1',
};

export function getDefaultRiderSettings(): RiderSettings {
  return {
    cameraShakeIntensity: 0.65,
    reinSensitivity: 1.0,
    audioMuted: false,
    showDebugKeyboardHint: false,
    debugOrbitCamera: false,
  };
}

export class TrainingStorage {
  static loadCalibration(): CalibrationProfile {
    try {
      const raw = localStorage.getItem(KEYS.calibration);
      if (!raw) return createDefaultCalibrationProfile();
      const parsed = JSON.parse(raw) as Partial<CalibrationProfile>;
      return { ...createDefaultCalibrationProfile(), ...parsed };
    } catch {
      return createDefaultCalibrationProfile();
    }
  }

  static saveCalibration(profile: CalibrationProfile): void {
    try {
      localStorage.setItem(KEYS.calibration, JSON.stringify(profile));
    } catch {
      // ignore storage quota errors
    }
  }

  static loadSettings(): RiderSettings {
    try {
      const raw = localStorage.getItem(KEYS.settings);
      if (!raw) return getDefaultRiderSettings();
      return { ...getDefaultRiderSettings(), ...(JSON.parse(raw) as Partial<RiderSettings>) };
    } catch {
      return getDefaultRiderSettings();
    }
  }

  static saveSettings(settings: RiderSettings): void {
    try {
      localStorage.setItem(KEYS.settings, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }

  static loadRecords(): TrainingRecord[] {
    try {
      const raw = localStorage.getItem(KEYS.records);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as TrainingRecord[]) : [];
    } catch {
      return [];
    }
  }

  static appendRecord(record: TrainingRecord): TrainingRecord[] {
    const existing = this.loadRecords();
    const updated = [record, ...existing].slice(0, 50);
    try {
      localStorage.setItem(KEYS.records, JSON.stringify(updated));
    } catch {
      // ignore
    }
    return updated;
  }

  static clearRecords(): void {
    try {
      localStorage.removeItem(KEYS.records);
    } catch {
      // ignore
    }
  }
}
