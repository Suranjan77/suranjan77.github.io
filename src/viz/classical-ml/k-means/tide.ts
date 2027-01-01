import { choose, error, oneRound, photo, settled, type Colour } from "./model";

export type Before = { colours: Colour[]; error: number; rounds: number };
export const initial = [[70,225],[150,225],[235,30],[120,60],[235,235],[20,200]] as const;
const mix = ([r,b]: readonly number[]) => ({r,b});
export const positions = (colours: readonly Colour[]) => Object.fromEntries(colours.flatMap((c,i)=>[[`r${i}`,c.r],[`b${i}`,c.b]]));
export function warp(i:number,replay:number) {
  const j = replay%3;
  if(i===0) return initial.slice(0,3+j).map(mix);
  if(i===1) return [[36.1,61.2],[115,145.6],[207.6,113.5],[[0,255],[255,0],[0,220]][j]].map(mix);
  return [[[235,200],[240,80],[35,70]],[[252,208],[220,90],[38,67]],[[235,188],[200,70],[35,80]]][j].map(mix);
}
export function woven(i:number,colours:Colour[],ran:boolean) {
  if(!ran) return false;
  const loss=error(photo,colours);
  if(i===0) return loss<4000;
  if(!settled(photo,colours)) return false;
  const pick=choose(photo,colours);
  return i===1 ? loss<1100 && pick[146]!==pick[153] : loss<1500;
}
const pairs = (list:readonly Colour[])=>list.flatMap(c=>[c.r,c.b]);
export function passes(colours:Colour[],before:Before|null) {
  const path = [before?.colours??colours];
  for(let i=0;i<(before?.rounds??0);i++) path.push(oneRound(photo,path[i]));
  const end=path[path.length-1];
  if(end.length!==colours.length || end.some((p,j)=>p.r!==colours[j].r || p.b!==colours[j].b)) return [colours];
  return path;
}
export function loom(path: Colour[][], narrow:boolean, won:boolean, original:boolean) {
  const data = path.flatMap(c=>[...pairs(c),...choose(photo,c)]);
  const start = pairs(path[0]);
  const key = start.reduce((sum,v)=> (31*sum+Math.round(v*10))>>>0,0);
  return [+narrow,path[0].length,+won,+original,path.length-1,key,...pairs(photo),...data];
}
