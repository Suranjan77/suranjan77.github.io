"use client";

import { useCallback, useEffect, useState } from "react";
import type { Run } from "./boxes";
import type { Pair, Put } from "./model";
import { PAIRS_START, TRAYS_START } from "./programs";

/** What a student writes about a case, in every topic. */
export type Argued = { size?: number; choice: string; why: string; cost: string; scenario?: string; decisions?: Record<string, string>; /** Answers to the objections. */ answers: Record<string, string> };
export const nothingArgued: Argued = { choice: "", why: "", cost: "", answers: {} };

/** A student's work on counting comparisons. */
export type Work = Argued & {
  pairs: Record<string, Pair[]>;
  enough: Record<string, true>;
  guess: string;
  checked: boolean;
  pairsCode: string;
  puts: Record<string, Put[]>;
  traysCode: string;
  beaten: string[];
  doubled: { name: string; rows: { n: number; steps: number }[] }[];
  word: "" | "same" | "less";
  boxRuns: Record<string, Run[]>;
  opened: string[];
};
export const fresh = (): Work => ({
  pairs: {}, enough: {}, guess: "", checked: false, pairsCode: PAIRS_START, puts: {}, traysCode: TRAYS_START, beaten: [], doubled: [], word: "", boxRuns: {}, opened: [], ...nothingArgued,
});

export type ChangeOf<W> = (change: Partial<W> | ((work: W) => Partial<W>)) => void;
export type Change = ChangeOf<Work>;

/** A student's work on one page. It stays in this tab, and goes when the tab is closed. */
export function useWork<W extends object>(where: string, start: () => W, previousKey?: string) {
  const [work, setWork] = useState<W>(start);
  useEffect(() => {
    try {
      let saved = sessionStorage.getItem(where);
      if (!saved && previousKey) {
        saved = sessionStorage.getItem(previousKey);
        if (saved) {
          sessionStorage.setItem(where, saved);
          sessionStorage.removeItem(previousKey);
        }
      }
      if (saved) setWork({ ...start(), ...JSON.parse(saved) });
    } catch { /* A browser that keeps nothing still has the page. */ }
  }, [where, start, previousKey]);
  const change: ChangeOf<W> = useCallback((next) => setWork((old) => {
    const now = { ...old, ...(typeof next === "function" ? next(old) : next) };
    try { sessionStorage.setItem(where, JSON.stringify(now)); } catch { /* as above */ }
    return now;
  }), [where]);
  const clear = useCallback(() => {
    try { sessionStorage.removeItem(where); } catch { /* as above */ }
    setWork(start());
  }, [where, start]);
  return { work, change, clear };
}
