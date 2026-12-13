/**
 * Step starting states and completion checks for `universal-approximation`.
 * Five steps, one per lesson step; every check is false at START and true
 * once the reader performs the intended action and controls settle.
 */
import { fitOutputLayer, maxError, targets, type TargetId } from "./model";

export interface StepStart {
  readonly target: TargetId;
  readonly kinks: readonly number[];
}

export const START: readonly StepStart[] = [
  // 1. One unit is a hinge — single kink parked near the left edge
  { target: "wave", kinks: [-2.4] },
  // 2. A layer is a sum of hinges — one hinge fitted near the main turn
  { target: "wave", kinks: [0.9] },
  // 3. Bends belong where the curve bends — five hinges bunched off the trough (-1.39)
  { target: "wave", kinks: [-2.6, -2.25, 0.0, 2.25, 2.6] },
  // 4. Gradient descent places the kinks — a rough hand-fit of five hinges
  { target: "wave", kinks: [-2.4, -0.4, 0.3, 1.9, 2.5] },
  // 5. Enough hinges approximate anything — the steep step with four outer hinges
  { target: "step", kinks: [-2.0, -1.0, 1.0, 2.0] },
];

export interface SeenState {
  cranks: number;
  dragged: boolean;
  leverPulls: number;
  maxGapBeforeLever: number;
  maxGapAfterLever: number;
}

export function freshSeen(): SeenState {
  return {
    cranks: 0,
    dragged: false,
    leverPulls: 0,
    maxGapBeforeLever: Infinity,
    maxGapAfterLever: Infinity,
  };
}

export interface CheckInputs {
  step: number;
  controls: {
    target: TargetId;
    kinks: readonly number[];
  };
  settled: boolean;
  seen: SeenState;
}

/** Wave trough window around x ≈ -1.39 where sin(1.3x) + 0.3x bottoms out. */
export const WAVE_TROUGH_RANGE: readonly [number, number] = [-1.75, -1.05];

export function checkMet({ step, controls, settled, seen }: CheckInputs): boolean {
  if (!settled) return false;
  const { target, kinks } = controls;
  const f = targets[target].f;

  switch (step) {
    case 0:
      // One kink dragged into the curve's main turn
      return kinks.length === 1 && kinks[0] > -1.75 && kinks[0] < 1.75;
    case 1:
      // Add-a-hinge crank pressed a few times
      return seen.cranks >= 3 && kinks.length >= 4;
    case 2:
      // Reader places at least one kink under the wave's trough by hand
      return seen.dragged && kinks.some((c) => c >= WAVE_TROUGH_RANGE[0] && c <= WAVE_TROUGH_RANGE[1]);
    case 3:
      // 200-steps lever pulled and largest gap falls across the run
      return seen.leverPulls >= 1 && seen.maxGapAfterLever < seen.maxGapBeforeLever - 1e-3;
    case 4: {
      // On the steepest rise (step), crank hinges and pull lever until residual sinks low
      if (target !== "step" || kinks.length < 6 || seen.leverPulls < 1) return false;
      const gap = maxError(fitOutputLayer(kinks, f), f);
      return gap < 0.12;
    }
    default:
      return false;
  }
}
