/**
 * Pure Byte-Pair Encoding (BPE) over a corpus: starts with single characters
 * and repeatedly merges the most frequent adjacent pair.
 */
export interface MergeRule {
  pair: [string, string];
  merged: string;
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

export function trainBpe(text: string, maxMerges = 16): BpeTrace {
  const history: string[][] = [Array.from(text)];
  const merges: MergeRule[] = [];
  let cur = history[0];

  for (let m = 0; m < maxMerges; m++) {
    const counts = new Map<string, { pair: [string, string]; count: number }>();
    for (let i = 0; i < cur.length - 1; i++) {
      if (cur[i] === " " || cur[i + 1] === " ") continue;
      const key = `${cur[i]}\0${cur[i + 1]}`;
      const prev = counts.get(key);
      if (prev) prev.count++;
      else counts.set(key, { pair: [cur[i], cur[i + 1]], count: 1 });
    }
    let best: { pair: [string, string]; count: number } | null = null;
    for (const entry of counts.values()) {
      if (entry.count >= 2 && (!best || entry.count > best.count)) best = entry;
    }
    if (!best) break;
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
