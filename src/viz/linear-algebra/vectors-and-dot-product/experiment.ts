import { analysePair, polar as modelPolar, type PairAnalysis } from "./model";

export type Experiment = {
  angle: number;
  length: number;
  base: number;
  mode: "projection" | "search";
};

export const examples: readonly Experiment[] = [
  { angle: 30, length: 1.8, base: 2, mode: "projection" },
  { angle: 90, length: 1.8, base: 2, mode: "projection" },
  { angle: 130, length: 1.8, base: 2, mode: "projection" },
  { angle: 30, length: 1, base: 2, mode: "projection" },
  { angle: 120, length: 1.5, base: 2, mode: "search" },
  { angle: 100, length: 1.5, base: 2, mode: "search" },
];

const validNumber = (value: string | null, min: number, max: number): number | undefined => {
  if (value === null || value.trim() === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= min && parsed <= max ? parsed : undefined;
};

function params(search: string): URLSearchParams {
  return new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
}

export function readExperiment(search: string): Experiment {
  const query = params(search);
  const stepValue = validNumber(query.get("step"), 1, examples.length);
  const step = stepValue !== undefined && Number.isInteger(stepValue) ? stepValue : 1;
  const fallback = examples[step - 1];
  const requestedMode = query.get("mode");
  return {
    angle: validNumber(query.get("angle"), 0, 180) ?? fallback.angle,
    length: validNumber(query.get("length"), 0, 2.5) ?? fallback.length,
    base: validNumber(query.get("base"), 0.5, 2.5) ?? fallback.base,
    mode: requestedMode === "search" || requestedMode === "projection" ? requestedMode : fallback.mode,
  };
}

export function writeExperiment(state: Experiment, search: string): string {
  const query = params(search);
  query.set("angle", String(state.angle));
  query.set("length", String(state.length));
  query.set("base", String(state.base));
  query.set("mode", state.mode);
  const serialized = query.toString();
  return serialized ? `?${serialized}` : "";
}

/** Analyze the vector against a horizontal base, keeping cardinal coordinates exact. */
export function projection(state: Experiment): PairAnalysis {
  const [x, y] = modelPolar(state.angle, state.length);
  const pair = analysePair(
    [state.angle === 90 || !state.length ? 0 : x, state.angle === 0 || state.angle === 180 ? 0 : y],
    [state.base, 0],
  );
  // On the horizontal reference axis the perpendicular component is always +0.
  return { ...pair, projection: [pair.shadow, 0] };
}
