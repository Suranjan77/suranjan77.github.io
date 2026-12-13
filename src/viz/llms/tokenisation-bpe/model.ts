/**
 * Pure Byte-Pair Encoding (BPE) over a corpus: starts with single characters
 * and repeatedly merges the most frequent adjacent pair. Whitespace acts as
 * the word boundary so merges never cross a space.
 */
export interface MergeRule {
  pair: [string, string];
  merged: string;
  count: number;
}

export interface PairCount {
  pair: [string, string];
  count: number;
}

export interface BpeTrace {
  merges: MergeRule[];
  tokensAt(step: number): string[];
}

export const SAMPLE_TEXTS = {
  observatory: "low lower lowest newer newest wider widest",
  neural: "transformer attention tokeniser tokenisation",
  numbers: "1024 + 2048 = 3072 and 999999",
} as const;

export type SampleId = keyof typeof SAMPLE_TEXTS;

export const MAX_MERGES = 16;

/**
 * Count every adjacent pair within words (never spanning a space), ordered
 * from most frequent to least frequent while preserving first-appearance order
 * on ties. The first entry with count >= 2 is the exact pair `trainBpe` merges next.
 */
export function pairCounts(tokens: readonly string[]): PairCount[] {
  const counts = new Map<string, PairCount>();
  for (let i = 0; i < tokens.length - 1; i++) {
    if (tokens[i] === " " || tokens[i + 1] === " ") continue;
    const key = `${tokens[i]}\0${tokens[i + 1]}`;
    const prev = counts.get(key);
    if (prev) prev.count++;
    else counts.set(key, { pair: [tokens[i], tokens[i + 1]], count: 1 });
  }
  return [...counts.values()].sort((a, b) => b.count - a.count);
}

function applyPair(tokens: readonly string[], a: string, b: string, merged: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (i < tokens.length - 1 && tokens[i] === a && tokens[i + 1] === b) {
      out.push(merged);
      i++;
    } else {
      out.push(tokens[i]);
    }
  }
  return out;
}

export function trainBpe(text: string, maxMerges = MAX_MERGES): BpeTrace {
  const history: string[][] = [Array.from(text)];
  const merges: MergeRule[] = [];
  let cur = history[0];

  for (let m = 0; m < maxMerges; m++) {
    const ranked = pairCounts(cur);
    const best = ranked[0];
    if (!best || best.count < 2) break;
    const merged = best.pair[0] + best.pair[1];
    merges.push({ pair: best.pair, merged, count: best.count });
    cur = applyPair(cur, best.pair[0], best.pair[1], merged);
    history.push(cur);
  }

  return {
    merges,
    tokensAt(step: number): string[] {
      const idx = Math.max(0, Math.min(history.length - 1, Math.round(step)));
      return history[idx];
    },
  };
}
