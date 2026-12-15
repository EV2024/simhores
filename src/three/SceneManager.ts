import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { HorseAnimationController } from '../animation/HorseAnimationController';
import { HorseModelLoader, LoadedHorseAsset } from '../animation/HorseModelLoader';
import { RiderCameraController } from '../camera/RiderCameraController';
import { CheckpointGate, ObstacleData } from '../core/Types';
import { ArenaBuilderResult, buildArenaWithObstacles } from './SceneHelpers';
import { HorseMotionState } from '../horse/HorseMotionState';
import { ObstacleManager } from '../environment/ObstacleManager';
import { RiderInputState } from '../rider/RiderInputState';
import { LightingManager } from './LightingManager';
import { RendererManager } from './RendererManager';

export class SceneManager {
  readonly scene = new THREE.Scene();
  readonly rendererManager: RendererManager;
  readonly lightingManager = new LightingManager();
  readonly cameraController: RiderCameraController;
  readonly obstacleManager = new ObstacleManager();
  readonly modelLoader = new HorseModelLoader();

  private arenaHandle: ArenaBuilderResult | null = null;
  private horseAsset: LoadedHorseAsset | null = null;
  private horseAnimController: HorseAnimationController | null = null;
  private debugOrbitControls: OrbitControls | null = null;
  private debugOrbitActive = false;

  constructor(container: HTMLElement) {
    const aspect =
      (container.clientWidth || window.innerWidth) /
      Math.max(1, container.clientHeight || window.innerHeight);

    this.cameraController = new RiderCameraController(aspect);
    this.rendererManager = new RendererManager(container, (w, h) => {
      this.cameraController.setAspect(w / Math.max(1, h));
    });

    this.rendererManager.initEnvironment(this.scene);
    this.lightingManager.setup(this.scene, !this.rendererManager.isSoftwareGl);

    this.arenaHandle = buildArenaWithObstacles(
      this.rendererManager.getMaxAnisotropy(),
      this.obstacleManager
    );
    this.scene.add(this.arenaHandle.group);
    this.scene.add(this.obstacleManager.group);
  }

  async initHorse(externalModelUrl?: string): Promise<void> {
    if (this.horseAsset) {
      this.scene.remove(this.horseAsset.root);
      this.horseAsset.dispose();
    }
    this.horseAsset = await this.modelLoader.load(externalModelUrl);
    this.scene.add(this.horseAsset.root);
    this.horseAnimController = new HorseAnimationController(this.horseAsset);
    this.rendererManager.compile(this.scene, this.cameraController.camera);
  }

  setCourseObjects(obstacles: ObstacleData[], gates: CheckpointGate[]): void {
    this.obstacleManager.setObstacles(obstacles);
    this.obstacleManager.setGates(gates);
  }

  updateGates(gates: CheckpointGate[]): void {
    this.obstacleManager.updateGates(gates);
  }

  markObstacleResult(obstacleId: string, clean: boolean): void {
    this.obstacleManager.markObstacleResult(obstacleId, clean);
  }

  setDebugOrbitCamera(enabled: boolean, horsePos?: { x: number; z: number }): void {
    this.debugOrbitActive = enabled;
    if (enabled) {
      if (!this.debugOrbitControls) {
        this.debugOrbitControls = new OrbitControls(
          this.cameraController.camera,
          this.rendererManager.renderer.domElement
        );
        this.debugOrbitControls.enableDamping = !this.rendererManager.isSoftwareGl;
        this.debugOrbitControls.maxPolarAngle = Math.PI * 0.48;
        this.debugOrbitControls.minDistance = 2.5;
        this.debugOrbitControls.maxDistance = 16;
      }
      this.debugOrbitControls.enabled = true;
      const hx = horsePos?.x ?? 0;
      const hz = horsePos?.z ?? 14;
      this.cameraController.camera.position.set(hx + 3.4, 2.5, hz + 2.8);
      this.debugOrbitControls.target.set(hx, 1.35, hz);
      this.debugOrbitControls.update();
    } else if (this.debugOrbitControls) {
      this.debugOrbitControls.enabled = false;
    }
  }

  updateFrame(
    motion: HorseMotionState,
    riderInput: RiderInputState,
    dt: number,
    isTitleScreen: boolean
  ): void {
    if (this.horseAnimController) {
      this.horseAnimController.update(motion, riderInput, dt);
    }

    if (this.debugOrbitActive && this.debugOrbitControls) {
      this.debugOrbitControls.target.set(
        motion.position.x,
        1.35 + motion.verticalMotion,
        motion.position.z
      );
      this.debugOrbitControls.update();
    } else if (isTitleScreen) {
      this.cameraController.updateTitleTour(dt, motion.position);
    } else {
      this.cameraController.updateFirstPerson(motion, riderInput, dt);
    }

    this.rendererManager.render(this.scene, this.cameraController.camera);
  }

  dispose(): void {
    this.debugOrbitControls?.dispose();
    this.horseAsset?.dispose();
    this.obstacleManager.dispose();
    this.arenaHandle?.dispose();
    this.lightingManager.dispose(this.scene);
    this.rendererManager.dispose();
  }
}
