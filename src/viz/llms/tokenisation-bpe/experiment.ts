export type Pair = readonly [string, string];
export type Candidate = { pair: Pair; seams: number[]; consumed: number[] };

/** Offsets are Unicode code points throughout, independent of displayed line breaks. */
export function candidates(tokens: readonly string[]) {
  const pairs = new Map<string, Candidate>();
  let offset = 0;
  for (let i = 0; i + 1 < tokens.length; i++) {
    const pair: Pair = [tokens[i], tokens[i + 1]];
    const key = JSON.stringify(pair);
    const entry = pairs.get(key) ?? { pair, seams: [], consumed: [] } as Candidate;
    const start = offset;
    offset += Array.from(pair[0]).length;
    entry.seams.push(offset);
    // The previous merge used the left token exactly when it joined at its start.
    if (entry.consumed.at(-1) !== start) entry.consumed.push(offset);
    pairs.set(key, entry);
  }
  return [...pairs.values()].sort((a, b) => b.seams.length - a.seams.length);
}

function replace(tokens: string[], [a, b]: Pair) {
  const next = [];
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i] === a && tokens[i + 1] === b) {
      next.push(a + b);
      i++;
    } else next.push(tokens[i]);
  }
  return next;
}

export function train(text: string, passes: number) {
  const snapshots = [Array.from(text)];
  const rules: Candidate[] = [];
  while (rules.length < passes) {
    const current = snapshots[snapshots.length - 1];
    const winner = candidates(current)[0];
    if (!winner) break;
    rules.push(winner);
    snapshots.push(replace(current, winner.pair));
  }
  const tokens = snapshots[snapshots.length - 1];
  return { tokens, snapshots, rules, options: candidates(tokens) };
}

export function encode(text: string, rules: readonly Candidate[]) {
  return rules.reduce((tokens, rule) => replace(tokens, rule.pair), Array.from(text));
}
