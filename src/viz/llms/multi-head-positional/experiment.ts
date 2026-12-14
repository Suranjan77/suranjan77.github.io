// All frequencies are integer multiples of a quarter turn. Use exact cardinal coordinates.
const content = [[1,0], [1,0], [0,1], [-1,0]];
const values = [1, 2, -1, 0];
function turn([x,y]: number[], quarters: number) {
  return [[x,y],[-y,x],[-x,-y],[y,-x]][(quarters%4+4)%4];
}
export function head(id: number, shift: number, gap: number, rope: number, projection: number) {
  const rate = rope ? id + 1 : 0;
  const positions = [shift, shift + gap, shift + 2, shift + 3];
  const q = turn(content[0], shift * rate);
  const keys = content.map((k,i) => turn(k, positions[i]*rate + id*projection));
  const dots = keys.map(([x,y]) => x*q[0]+y*q[1]);
  const logits = dots.map(dot => dot / Math.SQRT2);
  const sum = logits.reduce((acc,z) => acc + Math.exp(z), 0);
  const weights = logits.map(z => Math.exp(z)/sum);
  const output = weights.reduce((total,w,i) => total + w * values[i], 0);
  return {positions, q, keys, dots, logits, sum, weights, output, turns:rate*gap + id*projection};
}
