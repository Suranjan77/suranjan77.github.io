/**
 * The two step gates for tokenisation-bpe. Pure: the scene feeds the crank's
 * merge count, the chosen sample peg, the settled flag, and what the reader has
 * done since the step began.
 */
import type { SampleId } from "./model";

export interface StepStart {
  merges: number;
  sample: SampleId;
}

export const START: readonly StepStart[] = [
  { merges: 0, sample: "observatory" }, // 1. Start from characters
  { merges: 0, sample: "observatory" }, // 2. Fuse frequent pairs
  { merges: 6, sample: "neural" },      // 3. Subwords generalise to new words
  { merges: 6, sample: "numbers" },     // 4. Digits and spelling fracture
];

export interface CheckInputs {
  step: number;
  controls: { merges: number; sample: SampleId };
  settled: boolean;
  seen: { touched: boolean; maxMerges: number };
}

export function checkMet(i: CheckInputs): boolean {
  switch (i.step) {
    case 0:
      // The galley rests at 0 merges (one sort per character) after the reader
      // has inspected it (e.g. pressing the return lever, flipping a peg, or
      // pulling the crank and returning to 0).
      return i.settled && i.controls.merges === 0 && i.seen.touched;
    case 1:
      // The reader has pulled the merge crank upward through frequent pairs.
      return i.settled && i.controls.merges >= 4;
    case 2:
      // Inspect how subwords compose on a different prose line.
      return i.settled && i.controls.sample === "neural" && i.controls.merges >= 4;
    case 3:
      // Inspect how multi-digit arithmetic splits unevenly.
      return i.settled && i.controls.sample === "numbers" && i.controls.merges >= 4;
    default:
      return false;
  }
}
