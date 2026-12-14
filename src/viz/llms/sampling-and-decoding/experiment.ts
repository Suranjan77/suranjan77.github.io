import { createRng } from "@/viz/kit/math/rng";

export const words = ["wind", "sky", "rain", "sun", "mist"];
// Masses in vocabulary order for the opening and after each possible last token.
export const contexts = [[.1,.5,.06,.3,.04],[.1,.3,.4,.05,.15],[.3,.1,.1,.35,.15],
  [.2,.2,.1,.1,.4],[.1,.4,.05,.15,.3],[.2,.2,.4,.1,.1]];
export const spec = {temperature:[1,0,3,.05],mode:[1,0,2,1],p:[1,.01,1,.01],k:[2,1,5,1],
  draw:[.6,0,.999,.001],seed:[17,0,9999,1],focus:[1,0,4,1]} as const;
export type Settings = Record<keyof typeof spec,number>;
export function nextDraw(seed: number) {
  return Math.floor(createRng(seed).next()*1000)/1000;
}

export function sample(masses:number[], s:Settings) {
  const order = masses.map((_,i)=>i).sort((i,j)=>masses[j]-masses[i]);
  const greedy = s.temperature===0;
  const logits = order.map(i=>Math.log(masses[i]));
  const exp = logits.map(z=>Math.exp((z-logits[0])/(s.temperature||1)));
  const denom = exp.reduce((a,b)=>a+b);
  const raw = order.map((index,i)=>greedy ? Number(i===0) : s.temperature===1 ? masses[index] : exp[i]/denom);
  let kept = 0, end = 0;
  while (end < raw.length) {
    kept += raw[end++];
    if (greedy || (s.mode===1 && s.p < 1 && kept >= s.p) || (s.mode===2 && end>=s.k)) break;
  }
  if (end===raw.length) kept=1;
  let top=0, bottom=0;
  const rows = order.map((index,i)=>{
    const start = top, left=bottom;
    top = i===raw.length-1 ? 1 : Math.min(1,top+raw[i]);
    const allowed = i<end;
    const mass = allowed ? raw[i]/kept : 0;
    bottom = i>=end-1 ? 1 : Math.min(1,bottom+mass);
    return {index,logit:logits[i],raw:raw[i],mass,allowed,start,top,left,bottom};
  });
  const selected = rows.find(r=>r.allowed && s.draw<r.bottom)!;
  return {rows,selected,greedy,kept};
}
