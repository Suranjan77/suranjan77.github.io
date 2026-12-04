"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Shareable scene state in the query string. Each key has a parser and a
 * serialiser; the URL is read once after mount (static export: no server
 * search params) and written back with replaceState, debounced, so sliders
 * never flood the history.
 */
export interface Param<T> {
  parse(raw: string): T | undefined;
  serialize(value: T): string;
  default: T;
}

export const numberParam = (fallback: number, min = -Infinity, max = Infinity, digits = 3): Param<number> => ({
  default: fallback,
  parse: (raw) => {
    const value = Number(raw);
    return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : undefined;
  },
  serialize: (value) => String(Number(value.toFixed(digits))),
});

export const intParam = (fallback: number, min = -Infinity, max = Infinity): Param<number> => ({
  default: fallback,
  parse: (raw) => {
    const value = Number.parseInt(raw, 10);
    return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : undefined;
  },
  serialize: (value) => String(Math.round(value)),
});

export const enumParam = <T extends string>(fallback: T, values: readonly T[]): Param<T> => ({
  default: fallback,
  parse: (raw) => (values.includes(raw as T) ? (raw as T) : undefined),
  serialize: (value) => value,
});

export const boolParam = (fallback: boolean): Param<boolean> => ({
  default: fallback,
  parse: (raw) => (raw === "1" ? true : raw === "0" ? false : undefined),
  serialize: (value) => (value ? "1" : "0"),
});

/** A list of numbers, e.g. "1.2_-0.4". */
export const vectorParam = (fallback: readonly number[], digits = 2): Param<number[]> => ({
  default: [...fallback],
  parse: (raw) => {
    const values = raw.split("_").map(Number);
    return values.length === fallback.length && values.every(Number.isFinite) ? values : undefined;
  },
  serialize: (value) => value.map((v) => String(Number(v.toFixed(digits)))).join("_"),
});

type Schema = Record<string, Param<unknown>>;
type Values<S extends Schema> = { [K in keyof S]: S[K] extends Param<infer T> ? T : never };

/** Keys reserved by the lesson shell. */
const reserved = new Set(["step", "embed"]);

export function useUrlState<S extends Schema>(schema: S) {
  const schemaRef = useRef(schema);
  const defaults = Object.fromEntries(Object.entries(schema).map(([k, p]) => [k, p.default])) as Values<S>;
  const [values, setValues] = useState<Values<S>>(defaults);
  const timer = useRef<number | undefined>(undefined);

  // Read the URL once, after mount.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const next = { ...defaults };
    let changed = false;
    for (const [key, param] of Object.entries(schemaRef.current)) {
      if (reserved.has(key)) continue;
      const raw = params.get(key);
      if (raw === null) continue;
      const parsed = param.parse(raw);
      if (parsed !== undefined) {
        (next as Record<string, unknown>)[key] = parsed;
        changed = true;
      }
    }
    if (changed) setValues(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const write = useCallback((next: Values<S>) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const url = new URL(window.location.href);
      for (const [key, param] of Object.entries(schemaRef.current)) {
        const value = (next as Record<string, unknown>)[key];
        const serialised = param.serialize(value);
        if (serialised === param.serialize(param.default)) url.searchParams.delete(key);
        else url.searchParams.set(key, serialised);
      }
      window.history.replaceState(window.history.state, "", url);
    }, 250);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const set = useCallback(
    <K extends keyof S>(key: K, value: Values<S>[K]) => {
      setValues((previous) => {
        const next = { ...previous, [key]: value };
        write(next);
        return next;
      });
    },
    [write],
  );

  const reset = useCallback(() => {
    const fresh = Object.fromEntries(Object.entries(schemaRef.current).map(([k, p]) => [k, p.default])) as Values<S>;
    setValues(fresh);
    write(fresh);
  }, [write]);

  return [values, set, reset] as const;
}
