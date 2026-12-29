/**
 * "cats chase the mice". The query is always the first word. Each reader (head) has its own hand-set keys.
 * Turns are quarter turns, so every coordinate is a whole number.
 */
export const words = ["cats", "chase", "the", "mice"];
type Key = readonly [length: number, quarters: number];
/** Set so that, in the ordinary sentence, reader 1 lines up with "chase" and reader 2 with "mice". */
const content: readonly (readonly Key[])[] = [
  [[1, 1], [2, -1], [1, -1], [1, -3]],
  [[1, 1], [1, 0], [1, 1], [2, 2]],
];
const query = 2;
const values = [1, 2, -1, 0];
function turn(length: number, quarters: number) {
  return [[length, 0], [0, length], [-length, 0], [0, -length]][(quarters % 4 + 4) % 4].map(v => v + 0);
}
export function head(id: number, shift: number, gap: number, rope: number, projection: number) {
  const rate = rope ? id + 1 : 0;
  const positions = [shift, shift + gap, shift + 2, shift + 3];
  const q = turn(query, shift * rate);
  const keys = content[id].map(([length, quarters], i) => turn(length, quarters + positions[i] * rate + 2 * id * projection));
  const dots = keys.map(([x, y]) => x * q[0] + y * q[1]);
  const logits = dots.map(dot => dot / Math.SQRT2);
  const sum = logits.reduce((acc, z) => acc + Math.exp(z), 0);
  const weights = logits.map(z => Math.exp(z) / sum);
  const output = weights.reduce((total, w, i) => total + w * values[i], 0);
  // The word this reader looks at most, or -1 when several share the top place.
  const top = Math.max(...weights), most = weights.filter(w => top - w < 1e-9).length === 1 ? weights.indexOf(top) : -1;
  return { positions, q, keys, dots, logits, sum, weights, output, most };
}
