import { MockRiderInputDevice, MockInputChannel } from '../hardware/MockRiderInputDevice';
import { IRiderInputDevice } from '../hardware/IRiderInputDevice';
import { WebSerialRiderInputDevice } from '../hardware/WebSerialRiderInputDevice';
import { WebSocketRiderInputDevice } from '../hardware/WebSocketRiderInputDevice';
import { HorseController } from '../horse/HorseController';
import { createNeutralRiderInput, RiderInputState } from '../rider/RiderInputState';
import { CalibrationChannel, CalibrationManager } from '../sensors/CalibrationManager';
import { SensorProcessor } from '../sensors/SensorProcessor';
import { useSimulatorStore } from '../state/useSimulatorStore';
import { AudioManager } from '../three/AudioManager';
import { SceneManager } from '../three/SceneManager';
import { TrainingManager } from '../training/TrainingManager';
import { globalEventBus } from './EventBus';
import { GameLoop } from './GameLoop';
import { CalibrationProfile, DeviceType, RiderSettings, TrainingLessonId } from './Types';

/**
 * Central non-React runtime orchestrator for the 3D Equestrian Simulator.
 * Owns the Three.js SceneManager, fixed-timestep GameLoop, sensor pipeline,
 * horse motion model, audio synth, and training curriculum runner.
 */
export class SimulatorRuntime {
  readonly mockDevice = new MockRiderInputDevice();
  readonly webSerialDevice: WebSerialRiderInputDevice;
  readonly webSocketDevice = new WebSocketRiderInputDevice();
  private activeDevice: IRiderInputDevice;

  readonly calibrationManager: CalibrationManager;
  readonly sensorProcessor: SensorProcessor;
  readonly horseController = new HorseController();
  readonly trainingManager = new TrainingManager();
  readonly audioManager = new AudioManager();

  private sceneManager: SceneManager | null = null;
  private gameLoop: GameLoop | null = null;

  private latestRawInput: RiderInputState = createNeutralRiderInput();
  private latestProcessedInput: RiderInputState = createNeutralRiderInput();
  private elapsedSec = 0;
  private uiSyncAccum = 0;
  private autoFinishTimer = 0;
  private eventUnsubscribes: Array<() => void> = [];

  // Optional developer debug key states (only adjust MockRiderInputDevice sensor channels)
  private debugKeys = new Set<string>();

  constructor() {
    this.calibrationManager = new CalibrationManager(useSimulatorStore.getState().calibration);
    this.sensorProcessor = new SensorProcessor(this.calibrationManager);
    this.activeDevice = this.mockDevice;
    this.webSerialDevice = new WebSerialRiderInputDevice(115200, () => {
      useSimulatorStore.getState().setDeviceState({
        deviceStatus: 'disconnected',
        deviceError: this.webSerialDevice.getLastError(),
      });
    });
  }

  async mount(container: HTMLElement): Promise<void> {
    if (this.sceneManager) return;

    this.sceneManager = new SceneManager(container);
    await this.sceneManager.initHorse();
    await this.horseController.initSimulator();

    const settings = useSimulatorStore.getState().settings;
    this.applySettings(settings);

    // Load initial lesson setup so arena has obstacles/gates visible even during title tour
    const initialLesson = useSimulatorStore.getState().activeLessonId;
    const setup = this.trainingManager.startLesson(initialLesson);
    this.horseController.reset(setup.spawnX, setup.spawnZ, setup.spawnHeading);
    this.sceneManager.setCourseObjects(setup.obstacles, setup.gates);

    this.setupEvents();
    this.setupDebugKeyListeners();

    this.gameLoop = new GameLoop(
      this.onFixedUpdate,
      this.onRender,
      this.sceneManager.rendererManager.isSoftwareGl,
      () => this.sceneManager!.rendererManager.renderer.getContext()
    );
    this.gameLoop.start();
  }

  private setupEvents(): void {
    this.eventUnsubscribes.push(
      globalEventBus.on('horse:hoofbeat', ({ intensity }) => {
        if (useSimulatorStore.getState().simState === 'playing') {
          this.audioManager.playHoofbeat(intensity);
        }
      }),
      globalEventBus.on('horse:jumpPhaseChanged', ({ phase }) => {
        if (useSimulatorStore.getState().simState !== 'playing') return;
        if (phase === 'TAKEOFF') this.audioManager.playJumpSound('takeoff');
        if (phase === 'LANDING') this.audioManager.playJumpSound('land');
      }),
      globalEventBus.on('horse:obstacleCleared', ({ obstacleId, clean }) => {
        this.trainingManager.onObstacleCleared(obstacleId, clean);
        this.sceneManager?.markObstacleResult(obstacleId, clean);
        this.audioManager.playChime(clean);
      }),
      globalEventBus.on('training:objectiveCompleted', () => {
        this.audioManager.playChime(true);
      })
    );
  }

  private setupDebugKeyListeners(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const store = useSimulatorStore.getState();

    // Pause / Resume shortcuts
    if ((e.code === 'Escape' || e.code === 'KeyP') && store.page === 'training') {
      if (store.simState === 'playing') {
        this.pauseTraining();
      } else if (store.simState === 'paused') {
        this.resumeTraining();
      }
      return;
    }

    // Start shortcut from title screen
    if ((e.code === 'Enter' || e.code === 'Space') && store.page === 'menu' && store.simState === 'title') {
      e.preventDefault();
      this.startLesson(store.activeLessonId);
      return;
    }

    this.debugKeys.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.debugKeys.delete(e.code);
  };

  private handleWindowBlur = (): void => {
    this.debugKeys.clear();
  };

  /**
   * Optional developer keyboard assist: translates debug keys ONLY into MockRiderInputDevice
   * sensor values so everything still runs through SensorProcessor + RiderAidsEngine + HorseMotionModel.
   */
  private applyDebugKeyboardToMockIfActive(): void {
    if (this.activeDevice !== this.mockDevice) return;
    if (useSimulatorStore.getState().simState !== 'playing') return;
    if (this.debugKeys.size === 0) return;

    const cur = this.mockDevice.getLatestInput();
    const step = 0.04;

    if (this.debugKeys.has('KeyW') || this.debugKeys.has('ArrowUp')) {
      this.mockDevice.setPartial({
        leftLeg: Math.min(1, cur.leftLeg + step),
        rightLeg: Math.min(1, cur.rightLeg + step),
        leftRein: Math.max(0.08, cur.leftRein - step * 0.8),
        rightRein: Math.max(0.08, cur.rightRein - step * 0.8),
      });
    }
    if (this.debugKeys.has('KeyS') || this.debugKeys.has('ArrowDown')) {
      this.mockDevice.setPartial({
        leftRein: Math.min(1, cur.leftRein + step * 1.2),
        rightRein: Math.min(1, cur.rightRein + step * 1.2),
        leftLeg: Math.max(0, cur.leftLeg - step * 1.5),
        rightLeg: Math.max(0, cur.rightLeg - step * 1.5),
      });
    }
    if (this.debugKeys.has('KeyA') || this.debugKeys.has('ArrowLeft')) {
      this.mockDevice.setPartial({
        leftRein: Math.min(1, cur.leftRein + step),
        rightRein: Math.max(0.08, cur.rightRein - step * 0.5),
        rightLeg: Math.min(1, cur.rightLeg + step * 0.6),
      });
    }
    if (this.debugKeys.has('KeyD') || this.debugKeys.has('ArrowRight')) {
      this.mockDevice.setPartial({
        rightRein: Math.min(1, cur.rightRein + step),
        leftRein: Math.max(0.08, cur.leftRein - step * 0.5),
        leftLeg: Math.min(1, cur.leftLeg + step * 0.6),
      });
    }
    if (this.debugKeys.has('Space')) {
      this.mockDevice.setPartial({
        forwardLean: Math.min(1, cur.forwardLean + step * 1.4),
        leftStirrup: Math.min(1, cur.leftStirrup + step),
        rightStirrup: Math.min(1, cur.rightStirrup + step),
      });
    }
  }

  private onFixedUpdate = (dt: number): void => {
    const store = useSimulatorStore.getState();

    this.applyDebugKeyboardToMockIfActive();

    // Always sample the active device and run Calibration + Filter pipeline
    this.latestRawInput = this.activeDevice.getLatestInput();
    this.latestProcessedInput = this.sensorProcessor.process(this.latestRawInput, dt);

    if (store.simState === 'playing') {
      this.elapsedSec += dt;
      const obstacles = this.trainingManager.courseRunner.getObstacles();
      const { motion, aids } = this.horseController.updateFixed(
        this.latestProcessedInput,
        dt,
        obstacles
      );

      const courseOut = this.trainingManager.updateFixed(
        this.latestProcessedInput,
        aids,
        motion,
        dt
      );
      this.sceneManager?.updateGates(courseOut.gates);

      if (courseOut.allCompleted && store.page === 'training') {
        this.autoFinishTimer += dt;
        if (this.autoFinishTimer >= 1.2 && this.trainingManager.markAutoFinishOnce()) {
          this.completeTrainingSession();
        }
      } else {
        this.autoFinishTimer = 0;
      }

      // Throttle React store updates to ~15Hz
      this.uiSyncAccum += dt;
      if (this.uiSyncAccum >= 0.066) {
        this.uiSyncAccum = 0;
        store.pushTelemetry({
          rawInput: this.latestRawInput,
          processedInput: this.latestProcessedInput,
          riderAids: aids,
          motionState: { ...motion, position: { ...motion.position } },
          simulatorStatus: this.horseController.simulatorDevice.getStatus(),
          lastSimulatorCmd: this.horseController.simulatorDevice.getLastCommand(),
          elapsedSec: this.elapsedSec,
          objectives: courseOut.objectives,
          coachingHint: courseOut.coachingHint,
        });
      }
    } else {
      // Keep calibration/device telemetry flowing when on Devices or Calibration pages
      this.uiSyncAccum += dt;
      if (this.uiSyncAccum >= 0.08) {
        this.uiSyncAccum = 0;
        const aids = this.horseController.aidsEngine.evaluate(this.latestProcessedInput, dt);
        const motion = this.horseController.getMotionState();
        store.pushTelemetry({
          rawInput: this.latestRawInput,
          processedInput: this.latestProcessedInput,
          riderAids: aids,
          motionState: { ...motion, position: { ...motion.position } },
          simulatorStatus: this.horseController.simulatorDevice.getStatus(),
          lastSimulatorCmd: this.horseController.simulatorDevice.getLastCommand(),
          elapsedSec: this.elapsedSec,
          objectives: this.trainingManager.courseRunner.getObjectives(),
          coachingHint: store.coachingHint,
        });
      }
    }
  };

  private onRender = (dt: number): void => {
    if (!this.sceneManager) return;
    const store = useSimulatorStore.getState();
    const isTitleTour = store.page !== 'training';
    this.sceneManager.updateFrame(
      this.horseController.getMotionState(),
      this.latestProcessedInput,
      dt,
      isTitleTour
    );
  };

  async switchDevice(type: DeviceType, wsUrl?: string): Promise<void> {
    const store = useSimulatorStore.getState();
    await this.activeDevice.disconnect().catch(() => undefined);

    if (type === 'mock') {
      this.activeDevice = this.mockDevice;
      await this.mockDevice.connect();
      store.setDeviceState({
        deviceType: 'mock',
        deviceStatus: this.mockDevice.getConnectionStatus(),
        deviceError: null,
      });
    } else if (type === 'webserial') {
      this.activeDevice = this.webSerialDevice;
      store.setDeviceState({ deviceType: 'webserial', deviceStatus: 'connecting', deviceError: null });
      try {
        await this.webSerialDevice.connect();
        store.setDeviceState({
          deviceType: 'webserial',
          deviceStatus: this.webSerialDevice.getConnectionStatus(),
          deviceError: this.webSerialDevice.getLastError(),
        });
      } catch (err) {
        store.setDeviceState({
          deviceType: 'webserial',
          deviceStatus: 'error',
          deviceError: err instanceof Error ? err.message : '串口连接失败',
        });
      }
    } else if (type === 'websocket') {
      if (wsUrl) this.webSocketDevice.setUrl(wsUrl);
      this.activeDevice = this.webSocketDevice;
      store.setDeviceState({
        deviceType: 'websocket',
        deviceStatus: 'connecting',
        deviceError: null,
        wsUrl: this.webSocketDevice.getUrl(),
      });
      try {
        await this.webSocketDevice.connect();
        store.setDeviceState({
          deviceType: 'websocket',
          deviceStatus: this.webSocketDevice.getConnectionStatus(),
          deviceError: this.webSocketDevice.getLastError(),
        });
      } catch (err) {
        store.setDeviceState({
          deviceType: 'websocket',
          deviceStatus: 'error',
          deviceError: err instanceof Error ? err.message : 'WebSocket 连接失败',
        });
      }
    }
  }

  setMockChannel(channel: MockInputChannel, value: number): void {
    this.mockDevice.setChannel(channel, value);
  }

  setMockPreset(patch: Partial<Omit<RiderInputState, 'isValid' | 'timestamp'>>): void {
    this.mockDevice.setPartial(patch);
  }

  resetMockNeutral(): void {
    this.mockDevice.resetNeutral();
  }

  captureCalibrationZero(): CalibrationProfile {
    const profile = this.calibrationManager.captureZeroPoint(this.latestRawInput);
    useSimulatorStore.getState().setCalibration({ ...profile });
    return profile;
  }

  captureCalibrationMax(channel: CalibrationChannel): CalibrationProfile {
    const rawVal = this.latestRawInput[channel];
    const profile = this.calibrationManager.captureMaxChannel(channel, rawVal);
    useSimulatorStore.getState().setCalibration({ ...profile });
    return profile;
  }

  resetCalibration(): CalibrationProfile {
    const profile = this.calibrationManager.resetDefaults();
    useSimulatorStore.getState().setCalibration({ ...profile });
    return profile;
  }

  toggleCalibrationInvert(channel: CalibrationChannel): CalibrationProfile {
    const current = this.calibrationManager.getProfile()[channel];
    const profile = this.calibrationManager.updateChannel(channel, {
      inverted: !current.inverted,
    });
    useSimulatorStore.getState().setCalibration({ ...profile });
    return profile;
  }

  applySettings(patch: Partial<RiderSettings>): void {
    const store = useSimulatorStore.getState();
    store.updateSettings(patch);
    const updated = useSimulatorStore.getState().settings;
    this.sceneManager?.cameraController.setShakeIntensity(updated.cameraShakeIntensity);
    this.horseController.setReinSensitivity(updated.reinSensitivity);
    this.audioManager.setMuted(updated.audioMuted);
    this.sceneManager?.setDebugOrbitCamera(
      updated.debugOrbitCamera,
      this.horseController.getMotionState().position
    );
  }

  startLesson(lessonId: TrainingLessonId): void {
    const store = useSimulatorStore.getState();
    const setup = this.trainingManager.startLesson(lessonId);
    this.horseController.reset(setup.spawnX, setup.spawnZ, setup.spawnHeading);
    this.mockDevice.resetNeutral();
    this.sensorProcessor.reset(this.mockDevice.getLatestInput());
    this.sceneManager?.setCourseObjects(setup.obstacles, setup.gates);
    this.sceneManager?.cameraController.reset(this.horseController.getMotionState());
    this.elapsedSec = 0;
    this.autoFinishTimer = 0;

    // Ensure debug orbit camera is off when entering formal first-person training
    if (store.settings.debugOrbitCamera) {
      this.applySettings({ debugOrbitCamera: false });
    }

    store.setActiveLessonId(lessonId);
    store.setLatestReport(null);
    store.pushTelemetry({
      rawInput: this.mockDevice.getLatestInput(),
      processedInput: this.mockDevice.getLatestInput(),
      riderAids: this.horseController.getLatestAids(),
      motionState: { ...this.horseController.getMotionState() },
      simulatorStatus: this.horseController.simulatorDevice.getStatus(),
      lastSimulatorCmd: this.horseController.simulatorDevice.getLastCommand(),
      elapsedSec: 0,
      objectives: this.trainingManager.courseRunner.getObjectives(),
      coachingHint: setup.lesson.instructions[0] ?? '',
    });
    store.setPage('training');
    store.setSimState('playing');
  }

  pauseTraining(): void {
    const store = useSimulatorStore.getState();
    if (store.simState === 'playing') {
      store.setSimState('paused');
    }
  }

  resumeTraining(): void {
    const store = useSimulatorStore.getState();
    if (store.simState === 'paused') {
      store.setSimState('playing');
    }
  }

  completeTrainingSession(): void {
    const store = useSimulatorStore.getState();
    const record = this.trainingManager.finalizeReport();
    store.refreshRecords();
    store.setLatestReport(record);
    store.setSimState('gameover');
    store.setPage('report');
  }

  exitToMenu(): void {
    const store = useSimulatorStore.getState();
    this.horseController.simulatorDevice.requestSafeStop();
    store.setSimState('title');
    store.setPage('menu');
  }

  dispose(): void {
    this.gameLoop?.stop();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    for (const unsub of this.eventUnsubscribes) unsub();
    this.eventUnsubscribes = [];
    this.sceneManager?.dispose();
    this.audioManager.dispose();
  }
}
