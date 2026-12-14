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
  posterior: number | null;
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

function summarise(affected: number, unaffected: number, sensitivity: number, falsePositiveRate: number): BayesCounts {
  const truePositive = affected * sensitivity / 100;
  const falseNegative = affected - truePositive;
  const falsePositive = unaffected * falsePositiveRate / 100;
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
    posterior: positive === 0 ? null : truePositive / positive,
  };
}

/** Expected counts for the fixed 1,000-observation population. */
export function counts(inputs: BayesInputs): BayesCounts {
  const affected = Math.round(percentage(inputs.prevalence) * 10);
  const sensitivity = percentage(inputs.sensitivity);
  const falsePositiveRate = percentage(inputs.falsePositiveRate);
  const first = summarise(affected, 1000 - affected, sensitivity, falsePositiveRate);
  if (inputs.round === 1) return first;
  return summarise(first.truePositive, first.falsePositive, sensitivity, falsePositiveRate);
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
  const legacyPrevalence = params.get("step") === "5" ? 20 : defaultInputs.prevalence;
  return {
    prevalence: prevalence ?? legacyPrevalence,
    sensitivity: sensitivity ?? defaultInputs.sensitivity,
    falsePositiveRate: falsePositiveRate ?? defaultInputs.falsePositiveRate,
    round,
  };
}

/** Update the shareable experiment state while preserving unrelated query settings. */
export function writeInputs(params: URLSearchParams, inputs: BayesInputs): void {
  params.delete("step");
  params.set("prevalence", String(percentage(inputs.prevalence)));
  params.set("sensitivity", String(percentage(inputs.sensitivity)));
  params.set("falsePositiveRate", String(percentage(inputs.falsePositiveRate)));
  params.set("round", String(inputs.round));
}
