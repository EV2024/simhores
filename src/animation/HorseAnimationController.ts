import * as THREE from 'three';
import { HorseGait } from '../core/Types';
import { HorseMotionState } from '../horse/HorseMotionState';
import { RiderInputState } from '../rider/RiderInputState';
import { LoadedHorseAsset } from './HorseModelLoader';
import { LimbRig, ProceduralHorseRig } from './ProceduralHorse';

// Pre-allocated scratch vectors to keep 0 GC allocations per frame
const _leftBitWorld = new THREE.Vector3();
const _rightBitWorld = new THREE.Vector3();
const _leftHandWorld = new THREE.Vector3();
const _rightHandWorld = new THREE.Vector3();
const _leftMid = new THREE.Vector3();
const _rightMid = new THREE.Vector3();
const _leftQuarter = new THREE.Vector3();
const _rightQuarter = new THREE.Vector3();
const _leftThreeQ = new THREE.Vector3();
const _rightThreeQ = new THREE.Vector3();
const _sideX = new THREE.Vector3();

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Reads HorseMotionState and RiderInputState (never modifies HorseMotionState!)
 * and animates either an external GLTF AnimationMixer or ProceduralHorseRig.
 */
export class HorseAnimationController {
  private readonly asset: LoadedHorseAsset;
  private elapsedSec = 0;
  private activeGaitAction: THREE.AnimationAction | null = null;
  private lastReinUpdateTime = -1;

  // Smoothed limb blend state
  private gaitBlend = { walk: 0, trot: 0, canter: 0 };

  constructor(asset: LoadedHorseAsset) {
    this.asset = asset;
    if (asset.kind === 'gltf' && asset.actions?.idle) {
      asset.actions.idle.play();
      this.activeGaitAction = asset.actions.idle;
    }
  }

  update(
    motion: HorseMotionState,
    riderInput: RiderInputState,
    dt: number
  ): void {
    this.elapsedSec += dt;

    // Position and orientation of horse root in world space
    const root = this.asset.root;
    root.position.set(motion.position.x, 0, motion.position.z);
    root.rotation.set(0, motion.heading, 0);

    if (this.asset.kind === 'gltf' && this.asset.mixer) {
      this.updateGltfModel(motion, dt);
      return;
    }

    if (this.asset.proceduralRig) {
      this.updateProceduralHorse(this.asset.proceduralRig, motion, riderInput, dt);
    }
  }

  private updateGltfModel(motion: HorseMotionState, dt: number): void {
    const { mixer, actions, headBone, neckBone } = this.asset;
    if (!mixer || !actions) return;

    const targetAction =
      motion.gait === 'JUMP'
        ? actions.jump ?? actions.canter
        : motion.gait === 'CANTER'
        ? actions.canter
        : motion.gait === 'TROT'
        ? actions.trot
        : motion.gait === 'WALK'
        ? actions.walk
        : actions.idle;

    if (targetAction && targetAction !== this.activeGaitAction) {
      targetAction.reset().fadeIn(0.24).play();
      this.activeGltfFadeOut(this.activeGaitAction, 0.24);
      this.activeGaitAction = targetAction;
    }

    if (this.activeGaitAction) {
      this.activeGaitAction.timeScale =
        motion.gait === 'HALT' ? 1 : Math.max(0.65, motion.gaitFrequency);
    }
    mixer.update(dt);

    if (neckBone) {
      neckBone.rotation.y = THREE.MathUtils.damp(
        neckBone.rotation.y,
        -motion.neckFlexion * 0.22,
        7,
        dt
      );
    }
    if (headBone) {
      headBone.rotation.y = THREE.MathUtils.damp(
        headBone.rotation.y,
        -motion.neckFlexion * 0.16,
        7,
        dt
      );
    }
  }

  private activeGltfFadeOut(action: THREE.AnimationAction | null, duration: number): void {
    if (action) action.fadeOut(duration);
  }

  private updateProceduralHorse(
    rig: ProceduralHorseRig,
    motion: HorseMotionState,
    riderInput: RiderInputState,
    dt: number
  ): void {
    const tau = Math.PI * 2;
    const phi = motion.gaitPhase * tau;
    const smoothRate = 1 - Math.exp(-10 * dt);

    // Blend weights for smooth gait transitions
    this.gaitBlend.walk = lerp(this.gaitBlend.walk, motion.gait === 'WALK' ? 1 : 0, smoothRate);
    this.gaitBlend.trot = lerp(this.gaitBlend.trot, motion.gait === 'TROT' ? 1 : 0, smoothRate);
    this.gaitBlend.canter = lerp(
      this.gaitBlend.canter,
      motion.gait === 'CANTER' || motion.gait === 'JUMP' ? 1 : 0,
      smoothRate
    );

    // 1. Body elevation, pitch, and roll from HorseMotionState
    rig.bodyPivot.position.y = 1.32 + motion.verticalMotion;
    rig.bodyPivot.rotation.set(motion.pitch, 0, motion.roll);

    // Keep contact shadow anchored on arena ground and shrink/fade slightly during jump flight
    const altitude = Math.max(0, motion.verticalMotion);
    const shadowScale = clamp(1 - altitude * 0.22, 0.55, 1.05);
    rig.contactShadow.scale.set(shadowScale, shadowScale, 1);
    (rig.contactShadow.material as THREE.MeshBasicMaterial).opacity = clamp(
      0.72 - altitude * 0.38,
      0.18,
      0.72
    );

    // 2. Neck & Head motion (natural bobbing per gait + rein flexion + jump bascule)
    const reinTensionAvg = (riderInput.leftRein + riderInput.rightRein) * 0.5;
    let neckPitch = 0;
    let headPitch = 0;

    if (motion.jumpPhase !== 'NONE' && motion.jumpPhase !== 'APPROACH') {
      // Jump bascule: horse stretches neck & drops head over the fence
      if (motion.jumpPhase === 'PREPARATION') {
        neckPitch = -0.18;
        headPitch = -0.12;
      } else if (motion.jumpPhase === 'TAKEOFF') {
        neckPitch = 0.08;
        headPitch = 0.14;
      } else if (motion.jumpPhase === 'FLIGHT') {
        neckPitch = 0.34; // Reach forward over obstacle
        headPitch = 0.18;
      } else if (motion.jumpPhase === 'LANDING') {
        neckPitch = 0.18;
        headPitch = -0.08;
      } else {
        neckPitch = 0.05;
        headPitch = 0;
      }
    } else if (motion.gait === 'HALT') {
      // Subtle calm breathing & relaxed poll
      neckPitch = Math.sin(this.elapsedSec * 1.4) * 0.025 + reinTensionAvg * 0.08;
      headPitch = Math.cos(this.elapsedSec * 1.4) * 0.03 - reinTensionAvg * 0.16;
    } else if (motion.gait === 'WALK') {
      // Pronounced rhythmic walk nod
      neckPitch = Math.sin(phi * 2 - 0.4) * 0.095 + reinTensionAvg * 0.06;
      headPitch = Math.sin(phi * 2 - 0.1) * 0.08 - reinTensionAvg * 0.14;
    } else if (motion.gait === 'TROT') {
      // Steady self-carriage frame with crisp suspension nod
      neckPitch = Math.sin(phi * 2) * 0.045 + reinTensionAvg * 0.08;
      headPitch = Math.sin(phi * 2 + 0.3) * 0.04 - reinTensionAvg * 0.18;
    } else {
      // CANTER: sweeping 3-beat neck balance
      neckPitch = Math.sin(phi - 0.5) * 0.14 + reinTensionAvg * 0.06;
      headPitch = Math.cos(phi - 0.2) * 0.09 - reinTensionAvg * 0.15;
    }

    // Neck lateral bend when turning (left turn = neck bends left = +Y rotation in right-hand coords)
    const neckYaw = -motion.neckFlexion * 0.26;
    const headYaw = -motion.neckFlexion * 0.18;

    rig.neckBasePivot.rotation.set(
      lerp(rig.neckBasePivot.rotation.x, neckPitch * 0.65, smoothRate),
      lerp(rig.neckBasePivot.rotation.y, neckYaw * 0.6, smoothRate),
      lerp(rig.neckBasePivot.rotation.z, motion.neckFlexion * 0.08, smoothRate)
    );
    rig.neckMidPivot.rotation.set(
      lerp(rig.neckMidPivot.rotation.x, neckPitch * 0.45, smoothRate),
      lerp(rig.neckMidPivot.rotation.y, neckYaw * 0.5, smoothRate),
      0
    );
    rig.headPivot.rotation.set(
      lerp(rig.headPivot.rotation.x, headPitch, smoothRate),
      lerp(rig.headPivot.rotation.y, headYaw, smoothRate),
      lerp(rig.headPivot.rotation.z, motion.neckFlexion * 0.06, smoothRate)
    );

    // 3. Independent Ears (alert forward when approaching jump, flick slightly on turns/sounds)
    const earAlert = motion.jumpPhase !== 'NONE' ? 0.2 : 0;
    const leftEarFlick = Math.sin(this.elapsedSec * 2.1 + 0.5) * 0.08 + (motion.neckFlexion < -0.15 ? -0.18 : 0);
    const rightEarFlick = Math.sin(this.elapsedSec * 1.7 + 2.1) * 0.08 + (motion.neckFlexion > 0.15 ? -0.18 : 0);

    rig.leftEarPivot.rotation.set(0.28 + earAlert + leftEarFlick * 0.5, 0.15 + leftEarFlick, 0.14);
    rig.rightEarPivot.rotation.set(0.28 + earAlert + rightEarFlick * 0.5, -0.15 - rightEarFlick, -0.14);

    // 4. Flowing Mane & Tail Motion (centered along dorsal neck crest)
    for (let i = 0; i < rig.maneSegments.length; i++) {
      const seg = rig.maneSegments[i];
      const sway = Math.sin(phi * 2 - i * 0.45) * (0.02 + motion.speed * 0.015);
      seg.rotation.z = sway;
    }

    const tailLift = motion.gait === 'CANTER' ? 0.35 : motion.gait === 'TROT' ? 0.2 : 0.05;
    rig.tailPivot.rotation.set(
      tailLift + Math.sin(phi) * 0.06,
      Math.sin(this.elapsedSec * 1.9) * 0.09,
      0
    );
    rig.tailTipPivot.rotation.set(
      Math.sin(phi - 0.8) * (0.06 + motion.speed * 0.025),
      Math.sin(this.elapsedSec * 2.4 + 0.8) * 0.12,
      0
    );

    // 5. Four-Limb Biomechanics (strict gait-phase offsets!)
    if (motion.jumpPhase !== 'NONE' && motion.jumpPhase !== 'APPROACH') {
      this.animateJumpLimbs(rig, motion.jumpPhase, motion.jumpProgress, smoothRate);
    } else {
      this.animateGaitLimbs(rig, motion, phi, smoothRate);
    }

    // 6. Dynamic Rider Hand Anchors + Curved Reins (Bit -> Hand)
    const leftHandPullBack = riderInput.leftRein * 0.11;
    const rightHandPullBack = riderInput.rightRein * 0.11;
    rig.leftHandAnchor.position.set(
      -0.24 - riderInput.leftRein * 0.02,
      0.56 + riderInput.leftRein * 0.06 - riderInput.forwardLean * 0.04,
      -0.62 + leftHandPullBack
    );
    rig.rightHandAnchor.position.set(
      0.24 + riderInput.rightRein * 0.02,
      0.56 + riderInput.rightRein * 0.06 - riderInput.forwardLean * 0.04,
      -0.62 + rightHandPullBack
    );

    this.updateDynamicReins(rig, riderInput);
  }

  private animateGaitLimbs(
    rig: ProceduralHorseRig,
    motion: HorseMotionState,
    phi: number,
    smoothRate: number
  ): void {
    const gait: HorseGait = motion.gait;

    // Phase offsets per gait:
    // WALK (4-beat): BL=0.00, FL=0.25, BR=0.50, FR=0.75
    // TROT (2-beat diagonal): (FL=0.00, BR=0.00), (FR=0.50, BL=0.50)
    // CANTER (3-beat left lead): BR=0.00, (BL=0.28, FR=0.28), FL=0.56
    const tau = Math.PI * 2;
    let pFL = 0;
    let pFR = 0;
    let pBL = 0;
    let pBR = 0;
    let ampUpper = 0;
    let ampLower = 0;

    if (gait === 'HALT') {
      ampUpper = 0;
      ampLower = 0;
    } else if (gait === 'WALK') {
      pBL = phi;
      pFL = phi + tau * 0.25;
      pBR = phi + tau * 0.5;
      pFR = phi + tau * 0.75;
      ampUpper = 0.34;
      ampLower = 0.42;
    } else if (gait === 'TROT') {
      pFL = phi;
      pBR = phi;
      pFR = phi + Math.PI;
      pBL = phi + Math.PI;
      ampUpper = 0.48;
      ampLower = 0.58;
    } else {
      // CANTER
      if (motion.leadLeg === 'LEFT') {
        pBR = phi;
        pBL = phi + tau * 0.26;
        pFR = phi + tau * 0.26;
        pFL = phi + tau * 0.52;
      } else {
        pBL = phi;
        pBR = phi + tau * 0.26;
        pFL = phi + tau * 0.26;
        pFR = phi + tau * 0.52;
      }
      ampUpper = 0.62;
      ampLower = 0.72;
    }

    this.applyLimbCycle(rig.limbs.FL, pFL, ampUpper, ampLower, true, smoothRate);
    this.applyLimbCycle(rig.limbs.FR, pFR, ampUpper, ampLower, true, smoothRate);
    this.applyLimbCycle(rig.limbs.BL, pBL, ampUpper, ampLower, false, smoothRate);
    this.applyLimbCycle(rig.limbs.BR, pBR, ampUpper, ampLower, false, smoothRate);
  }

  private applyLimbCycle(
    limb: LimbRig,
    phaseRad: number,
    ampUpper: number,
    ampLower: number,
    isFront: boolean,
    smoothRate: number
  ): void {
    if (ampUpper < 0.01) {
      limb.upperPivot.rotation.x = lerp(limb.upperPivot.rotation.x, 0, smoothRate);
      limb.lowerPivot.rotation.x = lerp(limb.lowerPivot.rotation.x, 0, smoothRate);
      limb.hoofPivot.rotation.x = lerp(limb.hoofPivot.rotation.x, 0, smoothRate);
      return;
    }

    // Swing forward (+) / push back (-)
    const upperTarget = Math.sin(phaseRad) * ampUpper;
    // Knee bends backward (-) on front legs during swing-forward phase, hock flexes (+) on hind legs
    const swingLift = Math.max(0, Math.cos(phaseRad));
    const lowerTarget = isFront ? -swingLift * ampLower : swingLift * ampLower * 0.75;
    const hoofTarget = -upperTarget * 0.35;

    limb.upperPivot.rotation.x = lerp(limb.upperPivot.rotation.x, upperTarget, smoothRate);
    limb.lowerPivot.rotation.x = lerp(limb.lowerPivot.rotation.x, lowerTarget, smoothRate);
    limb.hoofPivot.rotation.x = lerp(limb.hoofPivot.rotation.x, hoofTarget, smoothRate);
  }

  private animateJumpLimbs(
    rig: ProceduralHorseRig,
    phase: string,
    progress: number,
    smoothRate: number
  ): void {
    let flU = 0, flL = 0, frU = 0, frL = 0;
    let blU = 0, blL = 0, brU = 0, brL = 0;

    if (phase === 'PREPARATION') {
      // Hindquarters crouch & coil, forehand lightens
      flU = 0.25 * progress;
      flL = -0.35 * progress;
      frU = 0.2 * progress;
      frL = -0.3 * progress;
      blU = 0.38 * progress;
      blL = -0.45 * progress;
      brU = 0.38 * progress;
      brL = -0.45 * progress;
    } else if (phase === 'TAKEOFF') {
      // Forelegs tuck sharply up; hind legs drive back
      flU = 0.95;
      flL = -1.35;
      frU = 0.9;
      frL = -1.3;
      blU = -0.55;
      blL = 0.35;
      brU = -0.55;
      brL = 0.35;
    } else if (phase === 'FLIGHT') {
      // Bascule tuck: forelegs folded cleanly, hind legs sweep back and tuck over apex
      const tuck = Math.sin(progress * Math.PI);
      flU = 0.85 * (1 - progress * 0.45);
      flL = -1.3 * (1 - progress * 0.4);
      frU = 0.8 * (1 - progress * 0.45);
      frL = -1.25 * (1 - progress * 0.4);
      blU = -0.7 + tuck * 0.65;
      blL = -0.55 * tuck;
      brU = -0.7 + tuck * 0.65;
      brL = -0.55 * tuck;
    } else if (phase === 'LANDING') {
      // Forelegs reach forward to meet ground, hind legs follow through
      flU = 0.45 * (1 - progress);
      flL = -0.15;
      frU = 0.35 * (1 - progress);
      frL = -0.12;
      blU = 0.3 * progress;
      blL = 0.2 * (1 - progress);
      brU = 0.25 * progress;
      brL = 0.2 * (1 - progress);
    }

    const apply = (l: LimbRig, u: number, low: number) => {
      l.upperPivot.rotation.x = lerp(l.upperPivot.rotation.x, u, smoothRate);
      l.lowerPivot.rotation.x = lerp(l.lowerPivot.rotation.x, low, smoothRate);
      l.hoofPivot.rotation.x = lerp(l.hoofPivot.rotation.x, 0, smoothRate);
    };

    apply(rig.limbs.FL, flU, flL);
    apply(rig.limbs.FR, frU, frL);
    apply(rig.limbs.BL, blU, blL);
    apply(rig.limbs.BR, brU, brL);
  }

  private updateDynamicReins(rig: ProceduralHorseRig, riderInput: RiderInputState): void {
    // Update world matrices on the horse rig so bit & hand positions reflect current head/neck flex,
    // then convert back into rig.root local space because leftReinLine/rightReinLine are parented to rig.root
    rig.root.updateMatrixWorld(true);
    rig.leftBitAnchor.getWorldPosition(_leftBitWorld);
    rig.rightBitAnchor.getWorldPosition(_rightBitWorld);
    rig.leftHandAnchor.getWorldPosition(_leftHandWorld);
    rig.rightHandAnchor.getWorldPosition(_rightHandWorld);

    rig.root.worldToLocal(_leftBitWorld);
    rig.root.worldToLocal(_rightBitWorld);
    rig.root.worldToLocal(_leftHandWorld);
    rig.root.worldToLocal(_rightHandWorld);

    // Sag diminishes as rein tension increases; add subtle outward bow around neck shoulders
    const leftSag = Math.max(0.012, (1 - riderInput.leftRein) * 0.13);
    const rightSag = Math.max(0.012, (1 - riderInput.rightRein) * 0.13);
    _sideX.subVectors(_rightHandWorld, _leftHandWorld).normalize();
    const sideX = _sideX;

    _leftMid.lerpVectors(_leftBitWorld, _leftHandWorld, 0.5);
    _leftMid.y -= leftSag;
    _leftMid.addScaledVector(sideX, -0.045);
    _leftQuarter.lerpVectors(_leftBitWorld, _leftHandWorld, 0.25);
    _leftQuarter.y -= leftSag * 0.68;
    _leftQuarter.addScaledVector(sideX, -0.032);
    _leftThreeQ.lerpVectors(_leftBitWorld, _leftHandWorld, 0.75);
    _leftThreeQ.y -= leftSag * 0.56;
    _leftThreeQ.addScaledVector(sideX, -0.025);

    _rightMid.lerpVectors(_rightBitWorld, _rightHandWorld, 0.5);
    _rightMid.y -= rightSag;
    _rightMid.addScaledVector(sideX, 0.045);
    _rightQuarter.lerpVectors(_rightBitWorld, _rightHandWorld, 0.25);
    _rightQuarter.y -= rightSag * 0.68;
    _rightQuarter.addScaledVector(sideX, 0.032);
    _rightThreeQ.lerpVectors(_rightBitWorld, _rightHandWorld, 0.75);
    _rightThreeQ.y -= rightSag * 0.56;
    _rightThreeQ.addScaledVector(sideX, 0.025);

    // Throttle geometry rebuilds slightly on low-rate or keep clean disposal
    const now = this.elapsedSec;
    if (now - this.lastReinUpdateTime < 0.014) return;
    this.lastReinUpdateTime = now;

    const leftCurve = new THREE.CatmullRomCurve3([
      _leftBitWorld.clone(),
      _leftQuarter.clone(),
      _leftMid.clone(),
      _leftThreeQ.clone(),
      _leftHandWorld.clone(),
    ]);
    const rightCurve = new THREE.CatmullRomCurve3([
      _rightBitWorld.clone(),
      _rightQuarter.clone(),
      _rightMid.clone(),
      _rightThreeQ.clone(),
      _rightHandWorld.clone(),
    ]);

    rig.leftReinLine.geometry.dispose();
    rig.leftReinLine.geometry = new THREE.TubeGeometry(leftCurve, 14, 0.014, 6, false);

    rig.rightReinLine.geometry.dispose();
    rig.rightReinLine.geometry = new THREE.TubeGeometry(rightCurve, 14, 0.014, 6, false);
  }
}
