export type ReferenceFrame = "positives" | "affected";

export type BayesInputs = {
  prevalence: number;
  sensitivity: number;
  falsePositiveRate: number;
  round: 1 | 2;
};

export type BayesCounts = {
  affected: number;
  unaffected: number;
  truePositive: number;
  falsePositive: number;
  falseNegative: number;
  trueNegative: number;
  positive: number;
  total: number;
  firstPositive: number;
  detailScale: number;
  posterior: number | null;
  affectedRatio: number | null;
};

export const defaultInputs: BayesInputs = {
  prevalence: 1,
  sensitivity: 90,
  falsePositiveRate: 5,
  round: 1,
};

function percentage(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value * 10) / 10));
}

function summarise(
  affected: number,
  unaffected: number,
  sensitivity: number,
  falsePositiveRate: number,
  firstPositive?: number,
): BayesCounts {
  const truePositive = (affected * sensitivity) / 100;
  const falseNegative = affected - truePositive;
  const falsePositive = (unaffected * falsePositiveRate) / 100;
  const trueNegative = unaffected - falsePositive;
  const positive = truePositive + falsePositive;
  const total = affected + unaffected;
  return {
    affected,
    unaffected,
    truePositive,
    falsePositive,
    falseNegative,
    trueNegative,
    positive,
    total,
    firstPositive: firstPositive ?? positive,
    detailScale: Math.max(positive, affected),
    posterior: positive === 0 ? null : truePositive / positive,
    affectedRatio: affected === 0 ? null : truePositive / affected,
  };
}

/** Expected counts for the fixed 1,000-observation population (or first positives on repeat). */
export function counts(inputs: BayesInputs): BayesCounts {
  const affected = Math.round(percentage(inputs.prevalence) * 10);
  const sensitivity = percentage(inputs.sensitivity);
  const falsePositiveRate = percentage(inputs.falsePositiveRate);
  const first = summarise(affected, 1000 - affected, sensitivity, falsePositiveRate);
  if (inputs.round === 1) return first;
  return summarise(first.truePositive, first.falsePositive, sensitivity, falsePositiveRate, first.positive);
}

const standardNumber = new Intl.NumberFormat("en", { maximumFractionDigits: 3 });
const preciseNumber = new Intl.NumberFormat("en", { maximumFractionDigits: 6 });
const standardPercent = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 2 });
const precisePercent = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 4 });

/** Format an expected count without rounding away small nonzero contributions. */
export function formatCount(value: number): string {
  if (Math.abs(value) < 1e-12) return "0";
  if (Math.abs(value) < 0.001) {
    const out = preciseNumber.format(value);
    return out === "0" ? value.toExponential(1) : out;
  }
  return standardNumber.format(value);
}

/** Format a probability in [0, 1] without rounding away small nonzero values. */
export function formatPercent(ratio: number | null): string {
  if (ratio === null) return "Undefined";
  if (ratio > 0 && ratio < 0.0001) {
    const out = precisePercent.format(ratio);
    return out === "0%" ? `${(ratio * 100).toExponential(1)}%` : out;
  }
  return standardPercent.format(ratio);
}

/** Plain-language reading generated directly from the current counts and selected reference group. */
export function describeComparison(inputs: BayesInputs, tally: BayesCounts, frame: ReferenceFrame): string {
  const s = formatCount(percentage(inputs.sensitivity));
  const f = formatCount(percentage(inputs.falsePositiveRate));
  const aff = formatCount(tally.affected);
  const unaff = formatCount(tally.unaffected);
  const tp = formatCount(tally.truePositive);
  const fp = formatCount(tally.falsePositive);
  const fn = formatCount(tally.falseNegative);

  if (frame === "affected") {
    if (tally.affected === 0) {
      return `No affected observations are expected, so the fraction among affected is undefined even though sensitivity is set to ${s}%.`;
    }
    if (tally.falseNegative === 0) {
      return `All ${aff} affected observations test positive, with 0 missed.`;
    }
    if (tally.truePositive === 0) {
      return `None of the ${aff} affected observations test positive; all ${fn} are missed.`;
    }
    return `Of the ${aff} affected observations, ${tp} test positive and ${fn} ${tally.falseNegative === 1 ? "is" : "are"} missed.`;
  }

  if (tally.positive === 0) {
    return "No positive results are expected, so there is no positive group to condition on.";
  }
  if (Math.abs(tally.falsePositive - tally.truePositive) < 1e-9) {
    return `Both groups contribute equally: ${tp} positives from ${aff} affected and ${fp} from ${unaff} unaffected.`;
  }
  if (tally.falsePositive === 0) {
    return `All ${tp} positives come from the ${aff} affected observations, with 0 false positives.`;
  }
  if (tally.truePositive === 0) {
    return `All ${fp} positives come from the ${unaff} unaffected observations; none are affected.`;
  }
  if (tally.falsePositive > tally.truePositive) {
    return `Even ${f}% of ${unaff} contributes more positives (${fp}) than ${s}% of ${aff} (${tp}).`;
  }
  return `Here ${s}% of ${aff} contributes more positives (${tp}) than ${f}% of ${unaff} (${fp}).`;
}

function validNumber(value: string | null, min: number, max: number): number | undefined {
  if (value === null || value.trim() === "") return undefined;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return undefined;
  return percentage(parsed);
}

export function readInputs(search: string): BayesInputs {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const prevalence = validNumber(params.get("prevalence"), 0, 100);
  const sensitivity = validNumber(params.get("sensitivity"), 0, 100);
  const falsePositiveRate = validNumber(params.get("falsePositiveRate"), 0, 100);
  const rawRound = params.get("round");
  const round: 1 | 2 = rawRound === "2" || (rawRound === null && params.get("step") === "6") ? 2 : 1;
  const step = params.get("step");
  const legacyPrevalence = step === "5" ? 20 : step === "3" ? 5 : defaultInputs.prevalence;
  return {
    prevalence: prevalence ?? legacyPrevalence,
    sensitivity: sensitivity ?? defaultInputs.sensitivity,
    falsePositiveRate: falsePositiveRate ?? (step === "4" ? 1 : defaultInputs.falsePositiveRate),
    round,
  };
}

export function readFrame(search: string): ReferenceFrame {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  return (params.get("frame") ?? (params.get("step") === "2" ? "affected" : "")) === "affected" ? "affected" : "positives";
}

/** Update the shareable experiment state while preserving unrelated query settings. */
export function writeInputs(params: URLSearchParams, inputs: BayesInputs): void {
  params.delete("step");
  params.delete("positives");
  params.set("prevalence", String(percentage(inputs.prevalence)));
  params.set("sensitivity", String(percentage(inputs.sensitivity)));
  params.set("falsePositiveRate", String(percentage(inputs.falsePositiveRate)));
  params.set("round", String(inputs.round));
}
