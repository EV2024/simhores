import { create } from 'zustand';
import {
  AppPage,
  CalibrationProfile,
  DeviceStatus,
  DeviceType,
  RiderSettings,
  SimulationState,
  TrainingLessonId,
  TrainingRecord,
} from '../core/Types';
import { createInitialHorseMotionState, HorseMotionState } from '../horse/HorseMotionState';
import {
  createNeutralRiderAid,
  createNeutralRiderInput,
  RiderAidState,
  RiderInputState,
} from '../rider/RiderInputState';
import { HorseMotionCommand, SimulatorStatus } from '../simulator/IHorseSimulatorDevice';
import { TrainingStorage } from '../storage/TrainingStorage';
import { LessonObjective } from '../training/Lessons';

interface SimulatorStoreState {
  page: AppPage;
  simState: SimulationState;
  activeLessonId: TrainingLessonId;

  // Hardware & Calibration
  deviceType: DeviceType;
  deviceStatus: DeviceStatus;
  deviceError: string | null;
  serialSupported: boolean;
  wsUrl: string;
  calibration: CalibrationProfile;
  settings: RiderSettings;

  // Live Telemetry (updated smoothly at ~15Hz for React HUD)
  rawInput: RiderInputState;
  processedInput: RiderInputState;
  riderAids: RiderAidState;
  motionState: HorseMotionState;
  simulatorStatus: SimulatorStatus;
  lastSimulatorCmd: HorseMotionCommand | null;

  // Training progress
  elapsedSec: number;
  objectives: LessonObjective[];
  coachingHint: string;
  lessonRecords: TrainingRecord[];
  latestReport: TrainingRecord | null;

  // UI Drawers
  hardwarePanelOpen: boolean;
  simulatorMonitorOpen: boolean;
  settingsModalOpen: boolean;

  // Actions
  setPage: (page: AppPage) => void;
  setSimState: (state: SimulationState) => void;
  setActiveLessonId: (id: TrainingLessonId) => void;
  setDeviceState: (patch: {
    deviceType?: DeviceType;
    deviceStatus?: DeviceStatus;
    deviceError?: string | null;
    wsUrl?: string;
  }) => void;
  setCalibration: (profile: CalibrationProfile) => void;
  updateSettings: (patch: Partial<RiderSettings>) => void;
  setHardwarePanelOpen: (open: boolean) => void;
  setSimulatorMonitorOpen: (open: boolean) => void;
  setSettingsModalOpen: (open: boolean) => void;
  pushTelemetry: (payload: {
    rawInput: RiderInputState;
    processedInput: RiderInputState;
    riderAids: RiderAidState;
    motionState: HorseMotionState;
    simulatorStatus: SimulatorStatus;
    lastSimulatorCmd: HorseMotionCommand | null;
    elapsedSec: number;
    objectives: LessonObjective[];
    coachingHint: string;
  }) => void;
  setLatestReport: (record: TrainingRecord | null) => void;
  refreshRecords: () => void;
}

export const useSimulatorStore = create<SimulatorStoreState>((set) => ({
  page: 'menu',
  simState: 'title',
  activeLessonId: 'lesson-02',

  deviceType: 'mock',
  deviceStatus: 'connected',
  deviceError: null,
  serialSupported: typeof navigator !== 'undefined' && 'serial' in navigator,
  wsUrl: 'ws://localhost:8765/sensors',
  calibration: TrainingStorage.loadCalibration(),
  settings: TrainingStorage.loadSettings(),

  rawInput: createNeutralRiderInput(),
  processedInput: createNeutralRiderInput(),
  riderAids: createNeutralRiderAid(),
  motionState: createInitialHorseMotionState(),
  simulatorStatus: 'ready',
  lastSimulatorCmd: null,

  elapsedSec: 0,
  objectives: [],
  coachingHint: '',
  lessonRecords: TrainingStorage.loadRecords(),
  latestReport: null,

  hardwarePanelOpen:
    typeof window !== 'undefined'
      ? window.innerWidth >= 768 && window.innerHeight >= 560
      : true,
  simulatorMonitorOpen: false,
  settingsModalOpen: false,

  setPage: (page) => set({ page }),
  setSimState: (simState) => {
    if (typeof document !== 'undefined') {
      document.body.dataset.state = simState;
    }
    set({ simState });
  },
  setActiveLessonId: (activeLessonId) => set({ activeLessonId }),
  setDeviceState: (patch) => set((s) => ({ ...s, ...patch })),
  setCalibration: (calibration) => {
    TrainingStorage.saveCalibration(calibration);
    set({ calibration });
  },
  updateSettings: (patch) =>
    set((s) => {
      const next = { ...s.settings, ...patch };
      TrainingStorage.saveSettings(next);
      return { settings: next };
    }),
  setHardwarePanelOpen: (hardwarePanelOpen) => set({ hardwarePanelOpen }),
  setSimulatorMonitorOpen: (simulatorMonitorOpen) => set({ simulatorMonitorOpen }),
  setSettingsModalOpen: (settingsModalOpen) => set({ settingsModalOpen }),
  pushTelemetry: (payload) => set(payload),
  setLatestReport: (latestReport) => set({ latestReport }),
  refreshRecords: () => set({ lessonRecords: TrainingStorage.loadRecords() }),
}));
