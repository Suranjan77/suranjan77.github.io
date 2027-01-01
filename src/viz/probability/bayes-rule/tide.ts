import { counts, defaultInputs, type BayesInputs, type ReferenceFrame } from "./experiment";

export type View = BayesInputs & { frame: ReferenceFrame };
export const initial: View = { ...defaultInputs, frame: "positives" };

export function trials(replay: number) {
  const r = replay % 3, low = 40 + 10 * r;
  return [
    { ...initial, frame: "affected" as const, prevalence: 1 + r },
    { ...initial, prevalence: 1 + r },
    { ...initial, falsePositiveRate: 5 + 2 * r },
  ].map((start, i) => {
    const min = [0, 90, low][i], max = [50, 100, low + 10][i];
    return { start, min, max, wins(view: View, released: boolean) {
      const p = counts(view).posterior;
      return view.frame === "positives" && p !== null && p * 100 >= min && p * 100 <= max && (i !== 2 || released) && (i !== 1 || view.round === 2);
    } };
  });
}
