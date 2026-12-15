import { RiderAidState, RiderInputState } from './RiderInputState';

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function clampSigned(v: number): number {
  return Math.max(-1, Math.min(1, v));
}

export interface RiderAidsConfig {
  reinSensitivity: number;
  haltHoldDurationSec: number;
}

const DEFAULT_CONFIG: RiderAidsConfig = {
  reinSensitivity: 1.0,
  haltHoldDurationSec: 0.45,
};

/**
 * Converts normalized RiderInputState (reins, stirrups, legs, rider lean)
 * into equestrian RiderAidState signals.
 *
 * Rules:
 * - Bilateral rein pull produces slowAid; sustained firm bilateral rein pull produces haltAid.
 * - Differential rein pull combined with inside/outside leg aid produces turning aids.
 * - Bilateral leg squeeze + forward seat produces forwardAid (reduced when reins restrict).
 * - Stirrup pressure differential provides lateralBalance (-1 left .. +1 right), NOT raw steering.
 * - Two-point forward lean + firm stirrup brace + leg support produces jumpPreparationAid.
 */
export class RiderAidsEngine {
  private config: RiderAidsConfig;
  private sustainedFirmReinSec = 0;

  constructor(config: Partial<RiderAidsConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  setReinSensitivity(sensitivity: number): void {
    this.config.reinSensitivity = Math.max(0.4, Math.min(1.8, sensitivity));
  }

  reset(): void {
    this.sustainedFirmReinSec = 0;
  }

  evaluate(input: RiderInputState, dt: number): RiderAidState {
    if (!input.isValid) {
      return {
        forwardAid: 0,
        slowAid: 0.4,
        haltAid: 0,
        leftTurnAid: 0,
        rightTurnAid: 0,
        lateralBalance: 0,
        foreAftBalance: 0,
        jumpPreparationAid: 0,
      };
    }

    const leftRein = clamp01(input.leftRein);
    const rightRein = clamp01(input.rightRein);
    const leftStirrup = clamp01(input.leftStirrup);
    const rightStirrup = clamp01(input.rightStirrup);
    const leftLeg = clamp01(input.leftLeg);
    const rightLeg = clamp01(input.rightLeg);
    const forwardLean = clamp01(input.forwardLean);

    // 1. Bilateral rein contact & braking
    const bilateralRein = Math.min(leftRein, rightRein);
    const avgRein = (leftRein + rightRein) * 0.5;
    const reinDiff = leftRein - rightRein; // > 0 means stronger left rein

    // Gentle contact (~0..0.22) is normal riding connection, not braking
    const contactBaseline = 0.22;
    const effectiveBrakeRein = clamp01((bilateralRein - contactBaseline) / (1 - contactBaseline));
    const slowAid = clamp01(effectiveBrakeRein * this.config.reinSensitivity);

    if (bilateralRein > 0.58) {
      this.sustainedFirmReinSec += Math.max(0, dt);
    } else {
      this.sustainedFirmReinSec = Math.max(0, this.sustainedFirmReinSec - dt * 2.5);
    }
    const haltProgress = clamp01(this.sustainedFirmReinSec / this.config.haltHoldDurationSec);
    const haltAid = bilateralRein > 0.72 ? clamp01(0.45 + haltProgress * 0.55) : clamp01(haltProgress * 0.75);

    // 2. Balance signals from stirrups & torso lean
    // Stirrups measure weight distribution (-1 left weighted .. +1 right weighted)
    const stirrupTotal = leftStirrup + rightStirrup;
    const lateralBalance = clampSigned((rightStirrup - leftStirrup) * 1.4);
    const avgStirrup = stirrupTotal * 0.5;

    // Fore-aft balance: 0.35 neutral upright seat; >0.55 forward two-point; <0.25 deep driving seat
    const foreAftBalance = clampSigned((forwardLean - 0.35) / 0.65);

    // 3. Forward aid: bilateral leg squeeze + slight seat engagement, modulated by rein release
    const bilateralLeg = Math.min(leftLeg, rightLeg);
    const avgLeg = (leftLeg + rightLeg) * 0.5;
    const legDrive = bilateralLeg * 0.72 + avgLeg * 0.28;
    // Slight rein release helps forward transition; heavy bilateral pull suppresses forward
    const reinRestriction = clamp01((avgRein - 0.32) / 0.68);
    const leanBonus = clamp01((forwardLean - 0.35) * 0.4);
    const forwardAid = clamp01((legDrive + leanBonus * Math.min(1, avgLeg * 2 + 0.15)) * (1 - reinRestriction * 0.85));

    // 4. Steering aids: rein differential + coordinated inside/outside leg + subtle stirrup weight aid
    // Classical equestrian turn:
    // Left turn = left opening/direct rein + left leg at girth + outside (right) leg behind girth + slight left stirrup weight
    const reinTurnThreshold = 0.05;
    const rawLeftReinTurn = reinDiff > reinTurnThreshold ? (reinDiff - reinTurnThreshold) / (1 - reinTurnThreshold) : 0;
    const rawRightReinTurn = reinDiff < -reinTurnThreshold ? (-reinDiff - reinTurnThreshold) / (1 - reinTurnThreshold) : 0;

    // Outside leg pushes hindquarters/supports turn: right leg supports left turn, left leg supports right turn
    const legDiff = rightLeg - leftLeg; // > 0 supports left turn
    const leftLegSupport = clamp01(legDiff * 0.45 + leftLeg * 0.15);
    const rightLegSupport = clamp01(-legDiff * 0.45 + rightLeg * 0.15);

    // Stirrup weight only refines turn slightly, never acts as sole steering
    const leftWeightSupport = clamp01(-lateralBalance * 0.12);
    const rightWeightSupport = clamp01(lateralBalance * 0.12);

    const leftTurnAid = clamp01(
      rawLeftReinTurn * this.config.reinSensitivity * 0.88 +
      (rawLeftReinTurn > 0.05 ? leftLegSupport + leftWeightSupport : legDiff > 0.25 ? legDiff * 0.3 : 0)
    );
    const rightTurnAid = clamp01(
      rawRightReinTurn * this.config.reinSensitivity * 0.88 +
      (rawRightReinTurn > 0.05 ? rightLegSupport + rightWeightSupport : legDiff < -0.25 ? -legDiff * 0.3 : 0)
    );

    // 5. Jump preparation aid: forward two-point position + firm stirrup support + light/giving hands + leg support
    const twoPointReady = clamp01((forwardLean - 0.52) / 0.38);
    const stirrupBrace = clamp01((avgStirrup - 0.48) / 0.42);
    const givingHands = clamp01(1 - Math.max(0, avgRein - 0.45) * 1.8);
    const legSupport = clamp01(avgLeg * 1.1 + 0.25);
    const jumpPreparationAid = clamp01(twoPointReady * (0.45 + stirrupBrace * 0.35 + legSupport * 0.2) * givingHands);

    return {
      forwardAid,
      slowAid,
      haltAid,
      leftTurnAid,
      rightTurnAid,
      lateralBalance,
      foreAftBalance,
      jumpPreparationAid,
    };
  }
}
