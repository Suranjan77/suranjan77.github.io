import { fork, predecessor } from "./forks";

export function fleet(t: number, xt: number, component: number, noise: number) {
  const p = predecessor(t,xt);
  const boats = Array.from({length:16},(_,i)=>fork(t,xt,i,component,noise));
  return { ...p, common:p.ct*xt, boats, leftCount:boats.filter(f=>!f.component).length,
    draws:boats.flatMap(f=>[f.component,f.displacement]) };
}

export const moored = (x: number, dock: number) => Math.abs(x-dock) <= .1;
export function cleanFleet(p: ReturnType<typeof fleet>, branch: number, dock: number) {
  return p.boats[branch].value === dock && p.boats.every(b => b.displacement === 0 && Math.abs(b.value) === 1);
}

export function voyage(replay: number) {
  const i = replay%4;
  const target = (branch: number) => Math.round(fork(5,0,branch,7,4).value*20)/20;
  const boat = [0,1,2,4][i];
  return { first:target([12,5,4,15][i]), boat, last:fork(1,0,boat,7,4).value,
    crossing:target([5,4,11,14][i]) };
}
