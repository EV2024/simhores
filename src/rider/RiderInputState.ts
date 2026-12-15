export interface RiderInputState {
  leftRein: number;
  rightRein: number;

  leftStirrup: number;
  rightStirrup: number;

  leftLeg: number;
  rightLeg: number;

  forwardLean: number;

  isValid: boolean;
  timestamp: number;
}

export interface RiderAidState {
  forwardAid: number;
  slowAid: number;
  haltAid: number;

  leftTurnAid: number;
  rightTurnAid: number;

  lateralBalance: number;
  foreAftBalance: number;

  jumpPreparationAid: number;
}

export function createNeutralRiderInput(timestamp = Date.now()): RiderInputState {
  return {
    leftRein: 0.12,
    rightRein: 0.12,
    leftStirrup: 0.5,
    rightStirrup: 0.5,
    leftLeg: 0,
    rightLeg: 0,
    forwardLean: 0.35,
    isValid: true,
    timestamp,
  };
}

export function createNeutralRiderAid(): RiderAidState {
  return {
    forwardAid: 0,
    slowAid: 0,
    haltAid: 0,
    leftTurnAid: 0,
    rightTurnAid: 0,
    lateralBalance: 0,
    foreAftBalance: 0,
    jumpPreparationAid: 0,
  };
}
