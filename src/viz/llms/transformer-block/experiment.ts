import { causalAllowed } from "./model";

export const inputs = [[1,0,-1,0],[0,1,0,-1],[0,0,1,-1]];
export function normalise(x: number[]) {
  const mean = x.reduce((a,b)=>a+b)/x.length;
  const sd = Math.sqrt(x.reduce((sum,v)=>sum+(v-mean)**2,0)/x.length + 1e-5);
  return x.map(v=>(v-mean)/sd);
}
export function block(token: number, delta: number, causal: boolean, attention: boolean, mlp: boolean) {
  const x = inputs.map((row,i)=>row.map((v,j)=>v+(i===token && j===0 ? delta : 0)));
  const z = x.map(normalise);
  return x.map((row,i) => {
    const weights = [0,2].map(k => {
      const raw = z.map((r,j) => causalAllowed(j,i,causal)
        ? Math.exp((z[i][k]*r[k]+z[i][k+1]*r[k+1])/Math.SQRT2) : 0);
      const denom = raw.reduce((a,b)=>a+b);
      return raw.map(v=>v/denom);
    });
    const update = row.map((_,j)=>attention ? z.reduce((total,r,t)=>total+r[j]*weights[Math.floor(j/2)][t],0) : 0);
    const u = row.map((v,j)=>v+update[j]);
    const norm = normalise(u);
    const [a,b,c,d] = norm;
    const h = [Math.max(0,a-b),Math.max(0,c-d)];
    const correction = mlp ? [h[1]/2,h[0]/2,-h[0]/2,-h[1]/2] : [0,0,0,0];
    const y = u.map((v,j)=>v+correction[j]);
    return { x:row, z:z[i], weights, update, u, norm, h, correction, y };
  });
}
