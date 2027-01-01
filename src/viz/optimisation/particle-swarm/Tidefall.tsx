"use client";

import { useEffect } from "react";

import { Choices, Lesson, More, Press, Says, useNarrow } from "@/viz/kit/Lesson";
import type { SnapshotParticle, SwarmVec } from "./model";
import { delivery, firstThrow, rink } from "./tide";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import type { spec } from "./Explorer";

type State = Record<keyof typeof spec, number>;
type Props = { state: State; set: (patch: Partial<State>) => void; reset: () => void };

const tips = [
  { title: "Three lengths", prompt: "Tap a lever. Follow the joins from the gold stone.", observe: "The tape shortens or changes direction. A white ring keeps the landing with all pulls on." },
  { title: "Too much speed", prompt: "Turn off Speed. Compare the gold ring with the flag.", observe: "The two half steps now reach 1. Carrying speed as well took the stone to 3." },
  { title: "Past the flag", prompt: "Speed is already off. Try each of the two pulls alone.", observe: "Each covers 0.8 towards the flag at 1. Together they pass it by 0.6." },
  { title: "The fence", prompt: "Look past the fence for the end of the tape. Slide all four stones.", observe: "The stone stops at the fence. Its next speed across that fence is zero." },
];
const names = ["Speed","Own best","Team best"];
const letters = ["A","B","C","D"];
const fmt = (v: number) => String(+v.toFixed(2)).replace("-","−");
const pair = ([x,y]: SwarmVec) => `(${fmt(x)}, ${fmt(y)})`;

export default function Tidefall({state,set,reset,swarm,keys}: Props & {swarm: SnapshotParticle[]; keys: readonly (keyof State)[]}) {
  const phone = useNarrow(), { generation, caseId, point, muted } = state;
  const clear = Object.fromEntries(keys.map(k => [k,0]));
  const live = rink(swarm,caseId,generation,point,muted);
  const game = useGame("particle-swarm", replay => [0,1,2].map(i => {
    const { start, hit, goal } = delivery(i,replay);
    const end = i === 2 ? swarm[0].position : live.move.accepted;
    return { name: ["Brake","Stretch","Final stone"][i], start: () => set({...clear,...start}),
      won: hit(end,generation),
      goal: i === 0 ? <>Tap the levers to bring the gold ring back to the red target at {goal}.</>
        : i === 1 ? <>The stone starts still. Use the two pulls to reach the target at {goal}, {goal > 1 ? "past" : "short of"} the flag.</>
        : <>Choose the pulls to hit {goal} from zero. The tape stays wound until you slide.</>,
      why: i === 1 ? <>Each pull covers 0.8 towards 1. You used {goal > 1 ? "both, so the sum overshoots by 0.6" : "one, stopping 0.2 short"}.</>
        : <>From zero, {[2,.5,.5].map((x,j) => muted & 1 << j ? 0 : x).join(" + ")} put the stone at {fmt(end[0])}.</>,
      lost: i === 2 && generation > 0 && <>The stone reached {fmt(end[0])}, {fmt(Math.abs(end[0]-goal))} {end[0] > goal ? "past" : "short of"} the target. Speed adds 2 and each pull adds half.</> };
  }));
  const playing = game.at !== null, final = game.at === 2, blind = final && !generation;
  const shot = final ? generation > 0 : game.won;
  const { global, move, natural, drill, values } = final ? firstThrow(caseId,muted) : live;
  const target = game.at === null ? -5 : delivery(game.at,game.replay).goal;
  const toggle = (j: number) => set({muted:muted ^ 1 << j});
  const advance = () => set({generation:generation+1,[keys[generation]]:muted});
  const clipped = move.proposed.some((v,i) => v !== move.accepted[i]);
  const start = shot && final ? "(0, 0)" : pair(swarm[point].position);
  const pulls = [move.inertia,move.personal,move.social];
  const change = (patch: Partial<State>) => { game.leave(); set(patch); };
  const report = blind ? "Speed gives 2. Each of the other pulls gives 0.5." : clipped ? `Tape end ${pair(move.proposed)}. The fence stops the stone at ${pair(move.accepted)}. Next speed ${pair(move.carried)}.`
    : drill ? `${pulls.map(p => fmt(p[0])).join(" + ")} = ${fmt(move.accepted[0])}. The flag is at 1.`
    : `Stone ${letters[point]} at ${start} moves by ${pair(move.total)} to ${pair(move.accepted)}.`;
  const { leave } = game;
  useEffect(() => {
    window.addEventListener("popstate", leave);
    return () => window.removeEventListener("popstate", leave);
  }, [leave]);

  return <Lesson game={game} tips={tips} reset={reset}
    ask="Four curling stones search for low cost. Tap a lever to change the gold stone’s pull. The gold ring shows where it would stop."
    working={<>
      <p>The tape joins three moves end to end. Count one stripe for speed, two for the personal pull and three for the team pull. Speed uses the last velocity. The red pull aims towards the stone’s own best (red rim), the green towards the team’s best (flag) at {pair(global.best)}, cost {fmt(global.bestCost)}. These are search moves, so stones can share a spot.</p>
      <p>v′ = v + r₁(p − x) + r₂(g − x). Each coordinate gets its own draw. Each contribution has a multiplier of 1 unless switched off. Changing a switch keeps the draws fixed.</p>
      <table><thead><tr><th>Pull</th><th>Across, up</th><th>Draws</th></tr></thead><tbody>{pulls.map((v,i) => <tr key={i}><td>{names[i]}</td><td>{pair(v)}</td><td>{i ? pair(i===1 ? move.r1 : move.r2) : "none"}</td></tr>)}</tbody></table>
      {!blind && <p>From {start} the tape reaches {pair(move.proposed)}. Each coordinate stops at −3 or 3 if it crosses a fence. The stone lands at {pair(move.accepted)} and carries {pair(move.carried)}. Only a clipped component loses its speed.</p>}
      <p>All four move before anyone updates a record. The white ring keeps the landing with every pull. {drill ? "This close view shows the horizontal throw. Stones B, C and D share the flag at 1." : "The view fits every switch combination for this throw."}</p>
    </>}>
    <Scene lesson="particle-swarm" size={phone ? [360,510] : [1000,510]} input={values(phone,target,game.won,blind,shot)} onRest={game.rest}
      label={report+" Team best "+pair(global.best)+". "+swarm.map((s,i) => letters[i]+" "+pair(s.position)).join(", ")}>
      {m => <g textAnchor="middle">
        {drill && <>
          <text className="ls-halo is-strong" x={m[4].x+m[3].v} y={phone ? 103 : 80}>B, C, D · best</text>
          {[0,1,2,3].map(n => <text key={n} x={m[4].x+n*m[3].v} y={m[4].y+129} className="ls-halo is-strong">{n}</text>)}
        </>}
        {!playing && !drill && letters.map((letter,i) => {
          const p = m[5+i];
          if (i === point || m.slice(5,9).some((q,j) => (j < i || j===point) && Math.hypot(q.x-p.x,q.y-p.y)<48)) return null;
          return <Press key={i} x={p.x} y={p.y-9} label={"Follow stone "+letter} onPress={() => set({point:i})}>
            <circle r="24" fill="transparent" /><text y="5" className="ls-halo is-strong">{letter}</text>
          </Press>;
        })}
        <text x={m[5+point].x} y={m[5+point].y+(phone?27:28)} className="ls-halo is-strong">{letters[point]}</text>
        {names.map((name,i) => {
          const off = !!(muted & 1 << i), handle = m[9+i], y = phone ? 432 : 450;
          const label = <><rect x={phone?-55:-117} width={phone?110:234} y="-48" height="94" fill="transparent" />
            <text y="22" className="ls-halo is-strong">{i+1} · {name} {off ? "off" : "on"}</text>
            <text y="42" className="ls-halo is-number">{off ? "0" : drill ? "+"+fmt(natural[i][0]) : pair(natural[i])}</text></>;
          return shot ? <g key={i} transform={`translate(${handle.x} ${y})`}>{label}</g> :
            <Press key={i} x={handle.x} y={y} label={name+" "+(off ? "off" : "on")} pressed={!off} onPress={() => toggle(i)}>{label}</Press>;
        })}
      </g>}
    </Scene>
    <div className="ls-below">
      <div className="ls-row">
        {(!playing || blind) && <button type="button" className="is-main" disabled={generation>=8} onClick={advance}>{blind ? "Slide" : "Slide all four"}</button>}
        {!playing && <button type="button" disabled={!generation} onClick={() => set({generation:generation-1, muted:state[keys[generation-1]]})}>Back one move</button>}
      </div>
      <Says><p>{report} {!playing && !!muted && "White marks the previous stop if it changed."}</p></Says>
    </div>
    <More>
      <Choices label="Start from" options={["Four stones","Too much speed","Two strong pulls","At the fence"]} value={caseId} onChange={id => change({...clear,caseId:id,generation:id?0:5,point:id?0:1,muted:0})} />
      <Choices label="Follow" options={letters} value={point} onChange={next => change({point:next})} />
      {names.map((name,i) => <button type="button" key={name} aria-pressed={!(muted & 1 << i)} onClick={() => change({muted:muted ^ 1 << i})}>{name}</button>)}
    </More>
  </Lesson>;
}
