import { marginFixture, projectContacts, signedMargin, trainSvm, weights } from "./model";
import type { spec } from "./Explorer";

export type State = Record<keyof typeof spec,number>;
export const metres = (d:number) => `${Number((5*d).toFixed(2))} m`;
export const pegs = "ABCDE";
export function survey(state: State) {
  const {extra,angle,mode,offset,penalty} = state;
  const points = marginFixture(extra), trial = projectContacts(points,angle);
  const soft = mode ? trainSvm(points,{id:"linear",gamma:1,degree:1},penalty) : null;
  const [wx,wy] = soft ? weights(soft) : trial.normal, length = Math.hypot(wx,wy);
  const gap = soft ? (length>1e-7?2/length:0) : trial.gap;
  const mid = soft ? -soft.b/(length||1) : trial.center+offset;
  const rows = points.map((p,i)=>{
    const distance = (wx*p.x+wy*p.y)/(length||1)-mid;
    const result = signedMargin(p.c,gap>1e-9?2*distance/gap:0);
    const held = soft ? soft.alpha[i]>1e-7 : gap>1e-9 && Math.abs(result.margin-1)<1e-8;
    return {...result, held, name:pegs[i], alpha:soft?.alpha[i]??0};
  });
  return { gap, mid, normal:Math.atan2(wy,wx), rows, open:gap>1e-9, soft };
}
export function delivery(i:number,replay:number) {
  const target = [[3,2,1],[3,4,2],[2,1,3]][i][replay%3];
  return {target,extra:i===1?target-2:4,angle:i===1?75:0};
}
export function fits(i:number,replay:number,extra:number,angle:number,planted:boolean) {
  const {gap} = projectContacts(marginFixture(extra),angle);
  return (i!==2 || planted) && Math.abs(gap-delivery(i,replay).target)<1e-8;
}
