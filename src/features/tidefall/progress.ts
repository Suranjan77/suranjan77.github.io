import { useSyncExternalStore } from "react";

/** Which rounds have been won, for each lesson, as a set of bits. It stays in this browser. */
export type Won = Readonly<Record<string, number>>;
const key = "tidefall.won", none: Won = {};
let text: string | null = null, won: Won = none;

export function readWon(): Won {
  let now: string | null = null;
  try { now = localStorage.getItem(key); } catch { return won; }
  if (now === text) return won;
  text = now;
  try {
    const kept: unknown = JSON.parse(now ?? "{}");
    won = kept && typeof kept === "object" ? Object.fromEntries(Object.entries(kept).filter(([, bits]) => Number.isInteger(bits) && bits > 0)) : none;
  } catch { won = none; }
  return won;
}

export function keepWin(lesson: string, round: number) {
  const now = readWon();
  if ((now[lesson] ?? 0) >> round & 1) return;
  won = { ...now, [lesson]: (now[lesson] ?? 0) | 1 << round };
  try { text = JSON.stringify(won); localStorage.setItem(key, text); } catch { /* without storage it lasts as long as the page */ }
  window.dispatchEvent(new Event("tidefall-won"));
}

function subscribe(refresh: () => void) {
  window.addEventListener("tidefall-won", refresh);
  window.addEventListener("storage", refresh);
  return () => { window.removeEventListener("tidefall-won", refresh); window.removeEventListener("storage", refresh); };
}
export const useWon = () => useSyncExternalStore(subscribe, readWon, () => none);
export const roundsWon = (bits = 0) => { let n = 0; for (; bits; bits &= bits - 1) n++; return n; };
