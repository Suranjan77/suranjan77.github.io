/** Hand-set rows. The first two match except for depth, so one view hides the difference. */
export const names = ["cat", "car", "kitten", "lorry", "dog", "blank"];
export function lookup(scale: number) {
  return [[1,0,1], [scale,0,-scale], [1.5,0.5,1], [0.5,0.5,-1.5], [0.5,-1,1], [0,0,0]];
}
export function project([x,y,z]: number[], degrees: number) {
  const angle = degrees * Math.PI / 180;
  const c = Math.cos(angle), s = Math.sin(angle);
  return [x, y * c + z * s, z * c - y * s];
}
export function compareRows(a: number[], b: number[], angle: number) {
  const terms = a.map((x,i) => x*b[i]);
  const dot = terms.reduce((x,y) => x+y);
  const length = Math.hypot(...a) * Math.hypot(...b);
  const delta = a.map((x,i) => x-b[i]);
  const [u,v] = project(delta,angle);
  return { terms, dot, cosine: length ? dot/length : null, screen: Math.hypot(u,v), distance: Math.hypot(...delta) };
}
