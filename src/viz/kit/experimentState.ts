/** Numeric controls are stored in their own namespace, independent of embed and legacy links. */
export type Bounds = readonly [initial: number, min: number, max: number, step: number];
export type Limits<K extends string> = Record<K, Bounds>;
export type Values<K extends string> = Record<K, number>;

function bounded(value: number, [initial, min, max, step]: Bounds) {
  if (!Number.isFinite(value)) return initial;
  const clamped = Math.min(max, Math.max(min, value));
  const snapped = min + Math.round((clamped - min) / step) * step;
  return Math.min(max, Math.max(min, Number(snapped.toFixed(12))));
}

export function readExperiment<K extends string>(
  spec: Limits<K>, presets: readonly Partial<Values<K>>[], params: URLSearchParams,
): Values<K> {
  const selected = Number(params.get("step"));
  const preset = Number.isInteger(selected) && selected > 0 ? presets[selected - 1] : undefined;
  const values = {} as Values<K>;
  for (const key of Object.keys(spec) as K[]) {
    const raw = params.get("v." + key)?.trim();
    const fallback = preset?.[key] ?? spec[key][0];
    values[key] = bounded(raw && Number.isFinite(Number(raw)) ? Number(raw) : fallback, spec[key]);
  }
  return values;
}

export function editExperiment<K extends string>(spec: Limits<K>, current: Values<K>, patch: Partial<Values<K>>) {
  const next = { ...current };
  for (const key of Object.keys(spec) as K[]) {
    const value = patch[key];
    if (value !== undefined && Number.isFinite(value)) next[key] = bounded(value, spec[key]);
  }
  return next;
}

export function writeExperiment<K extends string>(spec: Limits<K>, state: Values<K>, params: URLSearchParams) {
  // Materialise the entire example before dropping the old step, including unchanged fields.
  params.delete("step");
  for (const key of Object.keys(spec) as K[]) {
    if (state[key] === spec[key][0]) params.delete("v." + key);
    else params.set("v." + key, String(state[key]));
  }
}
