/* Placeholder — p61 replaces this file. Compiles without importing ./model. */
export interface CheckInputs {
  step: number;
  controls: { p: readonly number[]; q: readonly number[]; wheel: number | null; seen: Set<number> };
}

export function checkMet(_i: CheckInputs): boolean {
  return false;
}
