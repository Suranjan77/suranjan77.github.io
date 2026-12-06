/**
 * Next-token sampling & decoding: temperature scaling, top-k, and top-p
 * (nucleus) truncation on a 10-candidate logit distribution.
 */
export interface Candidate {
  token: string;
  logit: number;
}

export const CANDIDATES: readonly Candidate[] = [
  { token: "night", logit: 4.2 },
  { token: "sky", logit: 3.7 },
  { token: "stars", logit: 3.1 },
  { token: "moon", logit: 2.6 },
  { token: "dark", logit: 2.0 },
  { token: "void", logit: 1.5 },
  { token: "dawn", logit: 1.0 },
  { token: "mist", logit: 0.6 },
  { token: "wind", logit: 0.2 },
  { token: "tea", logit: -0.5 },
];

export interface DecodeResult {
  probs: number[];
  kept: boolean[];
  entropyBits: number;
}

export function decodeDistribution(temperature: number, topK: number, topP: number): DecodeResult {
  const T = Math.max(0.05, temperature);
  const scaled = CANDIDATES.map((c) => c.logit / T);
  const maxS = Math.max(...scaled);
  const raw = scaled.map((s) => Math.exp(s - maxS));
  const sumRaw = raw.reduce((a, b) => a + b, 0) || 1;
  const base = raw.map((r) => r / sumRaw);

  // Candidates are sorted descending by logit
  const kept = new Array<boolean>(CANDIDATES.length).fill(false);
  let cum = 0;
  for (let i = 0; i < CANDIDATES.length; i++) {
    if (i < topK && (i === 0 || cum < topP)) {
      kept[i] = true;
      cum += base[i];
    }
  }
  const filteredSum = base.reduce((acc, p, i) => acc + (kept[i] ? p : 0), 0) || 1;
  const probs = base.map((p, i) => (kept[i] ? p / filteredSum : 0));
  const entropyBits = probs.reduce((acc, p) => (p > 0 ? acc - p * Math.log2(p) : acc), 0);
  return { probs, kept, entropyBits };
}
