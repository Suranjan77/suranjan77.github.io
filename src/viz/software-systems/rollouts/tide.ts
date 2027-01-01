import { rollout } from "./model";

export function shifts(replay: number) {
  const i = replay % 3;
  return [
    { start:{first:10, wait:5, fault:[12,18,30][i]}, save:90, latest:60 },
    { start:{first:100, wait:60, fault:[40,45,55][i]}, save:[80,90,95][i], latest:60 },
    { start:{first:25, wait:10, fault:[35,50,20][i]}, save:[95,90,85][i], latest:[35,50,20][i] },
  ];
}

export function protects({first,wait,fault}: {first:number;wait:number;fault:number}, shift: ReturnType<typeof shifts>[number]) {
  return fault === shift.start.fault && wait <= shift.latest && rollout(first,wait,fault).protected >= shift.save;
}
