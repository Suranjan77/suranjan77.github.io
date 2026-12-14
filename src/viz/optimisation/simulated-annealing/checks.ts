import { SA_COOLING, SA_SEED, SA_STEPS, runAnnealingDetailed } from "./model";

export interface StepStart {
  readonly tStart: number;
  readonly strikes: number;
  readonly dripRunning: boolean;
}

/** Starting control values per lesson step (0-indexed). Both begin cold in the shallow left hollow. */
export const START: readonly StepStart[] = [
  { tStart: 0.1, strikes: 0, dripRunning: false },
  { tStart: 0.1, strikes: 0, dripRunning: false },
  { tStart: 1.6, strikes: 0, dripRunning: false },
  { tStart: 0.8, strikes: 10, dripRunning: false },
];

export const COLD_T_MAX = 0.15;
export const COLD_STRIKES_MIN = 20;
export const HOT_T_MIN = 1.4;
export const DEEP_SETTLE_X = 0.8;

export interface Seen {
  /** Reader struck the hammer by hand at least once. */
  hammered: boolean;
  /** Reader raised the furnace dial. */
  heated: boolean;
  /** Reader started the cooling drip schedule. */
  dripped: boolean;
}

export interface CheckInputs {
  step: number;
  controls: { tStart: number; strikes: number; dripRunning: boolean };
  settled: boolean;
  seen: Seen;
}

export function checkMet(i: CheckInputs): boolean {
  const strikes = Math.max(0, Math.min(SA_STEPS, Math.round(i.controls.strikes)));
  switch (i.step) {
    case 0: {
      // Step 1: at T0 ≈ 0.1, 20 hammer strikes with no ridge crossing.
      if (!i.settled || !i.seen.hammered) return false;
      if (i.controls.tStart > COLD_T_MAX || strikes < COLD_STRIKES_MIN) return false;
      const trace = runAnnealingDetailed(strikes, i.controls.tStart, SA_COOLING, SA_SEED);
      return trace.ridgeCrossings === 0 && trace.xs[strikes] < 0;
    }
    case 1: {
      // Step 2: raised dial near 1.6, ran cooling drip to the end, vaulted ridge while hot,
      // and settled in the deep right hollow with no late cold crossings.
      if (!i.settled || !i.seen.heated || !i.seen.dripped) return false;
      if (i.controls.tStart < HOT_T_MIN || strikes < SA_STEPS) return false;
      const trace = runAnnealingDetailed(SA_STEPS, i.controls.tStart, SA_COOLING, SA_SEED);
      const hotCrossings = trace.proposals.filter((p) => p.crossedRidge && p.temp > 0.5).length;
      const coldCrossings = trace.proposals.filter((p) => p.crossedRidge && p.temp <= 0.3).length;
      return hotCrossings >= 2 && coldCrossings === 0 && trace.xs[SA_STEPS] >= DEEP_SETTLE_X;
    }
    case 2: {
      return i.settled && i.seen.hammered && i.controls.tStart >= 1.2 && strikes >= 10;
    }
    case 3: {
      return i.settled && strikes >= 10;
    }
    default:
      return false;
  }
}