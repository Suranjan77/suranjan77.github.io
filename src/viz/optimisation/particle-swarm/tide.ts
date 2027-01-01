import { snapshotCase, snapshotGeneration, type SnapshotParticle, type SwarmVec } from "./model";

export function delivery(round: number, replay: number) {
  const target = [[1,.5],[1.6,.8],[2.5,1,2,.5]][round];
  const goal = target[replay % target.length];
  const start = { point: 0, caseId: round === 1 ? 2 : 1, generation: 0, muted: round === 1 ? 7 : 0 };
  return { goal, start, hit: (p: SwarmVec, step: number) => (round < 2 || step === 1) && Math.abs(p[0]-goal)<1e-8 && p[1] === 0 };
}

export function rink(swarm: SnapshotParticle[], id: number, turn: number, point: number, muted: number) {
  const { global, moves } = snapshotGeneration(swarm,id,turn,muted);
  const all = snapshotGeneration(swarm,id,turn,0).moves[point];
  const move = moves[point];
  const natural = [all.inertia, all.personal, all.social];
  const drill = turn === 0 && (id === 1 || id === 2) && point === 0;
  const values = (phone: boolean, target: number, won: boolean, hide: boolean, shot: boolean) =>
    [+phone,point,target,+won,+hide,+shot,...[1,2,4].map(n => +(!!(muted & n))),...swarm.flatMap(s => s.position),
      ...swarm[point].best,...global.best,...natural.flat(),+drill];
  return { global, natural, move, drill, values };
}

export const firstThrow = (caseId: number, muted: number) => rink(snapshotCase(caseId),caseId,0,0,muted);
