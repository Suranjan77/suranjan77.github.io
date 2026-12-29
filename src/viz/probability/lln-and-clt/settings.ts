import { readExperiment } from "@/viz/kit/experimentState";
import { maxRows } from "./experiment";

export const sizes = [1, 4, 16, 32, 64];
const spec = {
  size: [2, 0, 4, 1],
  rows: [64, 16, maxRows, 16],
  row: [0, 0, maxRows - 1, 1],
  law: [0, 0, 1, 1],
  standard: [0, 0, 1, 1],
} as const;
const presets = [{ size: 0 }, {}, { size: 4 }, { standard: 1 }, { law: 1 }, { rows: 128 }];
type Settings = Record<keyof typeof spec, number>;
export const settingNames = Object.keys(spec) as (keyof Settings)[];

export function readSettings(params: URLSearchParams): Settings {
  const existing = params.has("step") || settingNames.some(name => params.has("v." + name));
  const state = readExperiment(spec, presets, params);
  // Existing shared views can omit the old 16-reading default.
  return existing ? state : { ...state, size: 1 };
}

type View = { [Key in keyof Settings as `v.${Key}`]: Settings[Key] };

export function encodeSettings(state: Settings): View {
  return {
    "v.size": state.size,
    "v.rows": state.rows,
    "v.row": state.row,
    "v.law": state.law,
    "v.standard": state.standard,
  };
}

export const readView = (params: URLSearchParams) => encodeSettings(readSettings(params));
