"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { editExperiment, readExperiment, writeExperiment, type Limits, type Values } from "./experimentState";
import { cancelPendingUrl, replaceUrl, useHydrated } from "./urlStore";

export function useExperiment<K extends string>(
  spec: Limits<K>, presets: readonly Partial<Values<NoInfer<K>>>[] = [],
) {
  // Capture the initial specification once, including the legacy examples.
  const [config] = useState(() => ({ spec, presets }));
  const hydrated = useHydrated();
  const [local, update] = useState<Values<K> | null>(null);
  const initial = useMemo(
    () => readExperiment(config.spec, config.presets, new URLSearchParams(hydrated ? location.search : "")),
    [config, hydrated],
  );
  const state = local ?? initial;
  const latest = useRef<Values<K> | null>(null);

  useEffect(() => {
    function restore() {
      cancelPendingUrl();
      const restored = readExperiment(config.spec, config.presets, new URLSearchParams(location.search));
      latest.current = restored;
      update(restored);
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [config]);

  function apply(next: Values<K>) {
    latest.current = next;
    update(next);
    replaceUrl((url) => writeExperiment(config.spec, next, url.searchParams));
  }
  return {
    state,
    set: (patch: Partial<Values<K>>) => apply(editExperiment(config.spec, latest.current ?? state, patch)),
    reset: () => apply(readExperiment(config.spec, [], new URLSearchParams())),
  };
}

export function Range({ label, value, min, max, step, onChange, format = String }: {
  label: string; value: number; min: number; max: number; step: number;
  onChange: (value: number) => void; format?: (value: number) => string;
}) {
  return (
    <label className="nb-range">
      <span>{label}</span><strong>{format(value)}</strong>
      <input type="range" min={min} max={max} step={step} value={value} aria-label={label}
        aria-valuetext={format(value)} onChange={e => onChange(e.currentTarget.valueAsNumber)} />
    </label>
  );
}

export function Choices({ label, options, value, onChange }: {
  label: string; options: readonly string[]; value: number; onChange: (index: number) => void;
}) {
  return (
    <fieldset className="nb-options">
      <legend>{label}</legend>
      <div className="nb-row">
        {options.map((option, i) => (
          <button type="button" key={option} aria-pressed={i === value} onClick={() => onChange(i)}>{option}</button>
        ))}
      </div>
    </fieldset>
  );
}
