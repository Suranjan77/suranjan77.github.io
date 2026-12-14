export type Pair = [number, number];
export const words = ["Rain", "taps", "the", "glass"];
export const queries: Pair[] = [[1,0],[1,1],[0,1],[-1,1]];
export const keys: Pair[] = [[1,0],[0,1],[-1,0],[0,-1]];
export const values: Pair[] = [[2,0],[0,2],[-2,1],[1,-2]];

export function attention(query: number, causal: boolean, k: Pair[], v: Pair[]) {
  const [x,y] = queries[query];
  const logits = k.map(([a,b],j)=>causal && j>query ? -Infinity : (a*x+b*y)/Math.SQRT2);
  const max = Math.max(...logits);
  const scores = logits.map(z=>Math.exp(z-max));
  const total = scores.reduce((a,b)=>a+b,0);
  const weights = scores.map(n=>n/total);
  const path: Pair[] = [[0,0]];
  weights.forEach((w,j)=>path.push([path[j][0]+w*v[j][0],path[j][1]+w*v[j][1]]));
  return {logits,weights,path,output:path[path.length-1]};
}

export function decode(raw: string | null, fallback: Pair[]): Pair[] {
  const numbers = raw?.split(",").map(Number);
  if(!numbers || numbers.length!==8 || !numbers.every(n=>Number.isFinite(n) && Math.abs(n)<=4)) return fallback;
  return fallback.map((_,i)=>[numbers[2*i],numbers[2*i+1]]);
}
