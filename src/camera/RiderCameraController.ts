import * as THREE from 'three';
import { HorseMotionState } from '../horse/HorseMotionState';
import { RiderInputState } from '../rider/RiderInputState';

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();

/**
 * Independent First-Person Rider Camera Controller.
 * Never directly parented to horse head bone.
 * Computes rider eye height above the saddle with stabilized gait heave compensation,
 * slight turn banking, forward two-point lean during jump prep/flight, and user-adjustable shake intensity.
 */
export class RiderCameraController {
  readonly camera: THREE.PerspectiveCamera;
  private shakeIntensity = 0.65; // 0 .. 1
  private currentPos = new THREE.Vector3(0, 2.26, 16.10);
  private currentLook = new THREE.Vector3(0, 1.36, 6.5);
  private currentRoll = 0;
  private currentFov = 68;
  private initialized = false;

  // Title-screen cinematic tour state (starts at 3/4 front-side angle)
  private tourAngle = Math.PI * 0.36;

  constructor(aspect = 16 / 9) {
    this.camera = new THREE.PerspectiveCamera(68, aspect, 0.08, 180);
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLook);
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  setShakeIntensity(intensity: number): void {
    this.shakeIntensity = Math.max(0, Math.min(1, intensity));
  }

  reset(motion: HorseMotionState): void {
    this.initialized = false;
    this.updateFirstPerson(motion, {
      leftRein: 0.12,
      rightRein: 0.12,
      leftStirrup: 0.5,
      rightStirrup: 0.5,
      leftLeg: 0,
      rightLeg: 0,
      forwardLean: 0.35,
      isValid: true,
      timestamp: Date.now(),
    }, 1 / 60);
  }

  /**
   * Smooth live arena tour camera used while on the Title / Menu screen.
   */
  updateTitleTour(dt: number, horsePos: { x: number; z: number }): void {
    this.tourAngle += dt * 0.18;
    const isPortrait = this.camera.aspect < 0.9;
    const radius = isPortrait
      ? 5.4 + Math.min(2.2, (0.9 - this.camera.aspect) * 4.2)
      : 5.4;
    const camX = horsePos.x + Math.sin(this.tourAngle) * radius;
    const camZ = horsePos.z - Math.cos(this.tourAngle) * radius;
    const camY = (isPortrait ? 2.15 : 2.25) + Math.sin(this.tourAngle * 1.2) * 0.12;

    this.camera.up.set(0, 1, 0);
    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(horsePos.x, isPortrait ? 1.05 : 1.32, horsePos.z - 0.25);
    const targetTourFov = isPortrait
      ? 52 + Math.min(18, (0.9 - this.camera.aspect) * 34)
      : 52;
    if (Math.abs(this.camera.fov - targetTourFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetTourFov, 5, dt);
      this.camera.updateProjectionMatrix();
    }
  }

  /**
   * Primary First-Person Rider Eye Controller.
   * Frames horse ears, head, neck, flowing mane, dynamic curved reins, and the arena ahead.
   */
  updateFirstPerson(
    motion: HorseMotionState,
    riderInput: RiderInputState,
    dt: number
  ): void {
    const safeDt = Math.max(0.001, Math.min(0.12, dt));
    const tau = Math.PI * 2;
    const phi = motion.gaitPhase * tau;

    // Horse forward & right vectors on XZ plane
    _forward.set(-Math.sin(motion.heading), 0, -Math.cos(motion.heading));
    _right.set(Math.cos(motion.heading), 0, -Math.sin(motion.heading));

    // Rider stabilization: human pelvis/spine absorbs ~45% of raw saddle heave so view feels natural without motion sickness
    const stabilizationFactor = 0.25 + this.shakeIntensity * 0.45;
    const heave = motion.verticalMotion * stabilizationFactor;

    // Subtle posting rhythm at trot & rhythmic forward surge at canter
    let gaitBobY = 0;
    let gaitSwayX = 0;
    let gaitPitch = 0;

    if (motion.gait === 'WALK') {
      gaitBobY = Math.sin(phi * 2) * 0.016 * this.shakeIntensity;
      gaitSwayX = Math.sin(phi) * 0.018 * this.shakeIntensity;
    } else if (motion.gait === 'TROT') {
      gaitBobY = Math.sin(phi) * 0.036 * this.shakeIntensity;
      gaitSwayX = Math.cos(phi) * 0.015 * this.shakeIntensity;
    } else if (motion.gait === 'CANTER') {
      gaitBobY = Math.sin(phi) * 0.044 * this.shakeIntensity;
      gaitPitch = Math.cos(phi) * 0.025 * this.shakeIntensity;
    }

    // Rider lean (two-point crouch moves rider's head slightly forward & down)
    const leanOffset = (riderInput.forwardLean - 0.35) * 0.24;
    const jumpForwardSurge =
      motion.jumpPhase === 'TAKEOFF' || motion.jumpPhase === 'FLIGHT'
        ? 0.18
        : motion.jumpPhase === 'LANDING'
        ? 0.22
        : 0;

    // Base saddle-to-eye offset: slightly behind withers (+0.10m), eye height 2.26m
    // Frames horse ears, poll, forehead, arched neck, mane, and both curved reins while keeping jumps clear above ears
    const seatBackOffset = -0.10 + Math.max(-0.08, leanOffset) + jumpForwardSurge;
    const eyeHeight =
      2.26 +
      heave +
      gaitBobY -
      Math.max(0, leanOffset) * 0.18 +
      (motion.jumpPhase !== 'NONE' && motion.jumpPhase !== 'APPROACH'
        ? motion.verticalMotion * 0.65
        : 0);

    _targetPos
      .set(motion.position.x, eyeHeight, motion.position.z)
      .addScaledVector(_forward, seatBackOffset)
      .addScaledVector(_right, gaitSwayX);

    const lookPitchDrop =
      motion.pitch * 0.45 +
      gaitPitch +
      (motion.jumpPhase === 'LANDING' ? -0.06 : 0);
    _targetLook
      .set(motion.position.x, 1.36 + motion.verticalMotion * 0.55 + lookPitchDrop * 4.5, motion.position.z)
      .addScaledVector(_forward, 9.5)
      .addScaledVector(_right, -motion.neckFlexion * 0.45);

    if (!this.initialized) {
      this.currentPos.copy(_targetPos);
      this.currentLook.copy(_targetLook);
      this.initialized = true;
    } else {
      const posLambda = 16;
      const lookLambda = 13;
      this.currentPos.x = THREE.MathUtils.damp(this.currentPos.x, _targetPos.x, posLambda, safeDt);
      this.currentPos.y = THREE.MathUtils.damp(this.currentPos.y, _targetPos.y, posLambda, safeDt);
      this.currentPos.z = THREE.MathUtils.damp(this.currentPos.z, _targetPos.z, posLambda, safeDt);

      this.currentLook.x = THREE.MathUtils.damp(this.currentLook.x, _targetLook.x, lookLambda, safeDt);
      this.currentLook.y = THREE.MathUtils.damp(this.currentLook.y, _targetLook.y, lookLambda, safeDt);
      this.currentLook.z = THREE.MathUtils.damp(this.currentLook.z, _targetLook.z, lookLambda, safeDt);
    }

    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLook);

    // Apply subtle stabilized roll on turns & rider lateral balance
    const targetRoll =
      motion.roll * (0.35 + this.shakeIntensity * 0.35) -
      motion.turnRate * 0.045;
    this.currentRoll = THREE.MathUtils.damp(this.currentRoll, targetRoll, 10, safeDt);
    this.camera.rotateZ(this.currentRoll);

    // Subtle speed FOV expansion (68° halt -> 73° canter/jump), plus portrait aspect compensation
    const portraitBoost =
      this.camera.aspect < 1 ? Math.min(16, (1 - this.camera.aspect) * 28) : 0;
    const targetFov = 68 + portraitBoost + Math.min(5.0, motion.speed * 0.68);
    if (Math.abs(this.currentFov - targetFov) > 0.05) {
      this.currentFov = THREE.MathUtils.damp(this.currentFov, targetFov, 6, safeDt);
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }
  }
}
