/* Placeholder — P81 replaces this file. Compiles without importing ./model. */
export interface CheckInputs {
  step: number;
  controls: { mu: number; sigma: number; outlier: boolean };
  settled: boolean;
  seen: Record<string, boolean>;
}

export function checkMet(i: CheckInputs): boolean {
  return i.settled;
}