"use client";

import { useEffect, useState } from "react";
import { Choices, Handle, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { apparatus, challenge, lift } from "./tide";
import { useGame } from "@/viz/kit/scene/Game";
import { Painted } from "@/viz/kit/paint/Painted";
import { draw } from "./draw";
import type { spec } from "./Explorer";

type State = Record<keyof typeof spec, number>;
type Props = { state: State; set: (patch: Partial<State>) => void; reset: () => void };

const tips = [
  { title: "A cool flame", prompt: "Drag the heat, then bring it back to 2. Compare the ring of flags with the far ledge.", observe: "The draw stays at 0.4. At 2 the ring stops just below the ledge." },
  { title: "Up to go on", prompt: "Light the flame.", observe: "The balloon climbs to cost 2. The green lantern stays at 0, the best cost so far." },
  { title: "A smaller climb", prompt: "Try this lower peak at heat 2.", observe: "The same draw and heat now clear a rise of 1." },
  { title: "Where the paths split", prompt: "Step back, then press Next push. Compare the two balloons.", observe: "Both get the same draw and direction. One cools faster, so they can make different decisions." },
];

const fmt = (v: number, digits=3) => String(+v.toFixed(digits)).replace("-","−");
const height = (v: number) => Math.abs(v-Math.round(v))<.0005 && v!==Math.round(v) ? fmt(v,6) : fmt(v);

export default function Tidefall({state,set,reset}: Props) {
  const phone = useNarrow(), [attempt, retry] = useState(0);
  const {paired,fired,t,single,costs,slow,fast,a,b,fork,values} = apparatus(state);
  const { index } = state, reach = lift(t);
  const game = useGame("simulated-annealing", replay => [0,1,2].map(i => {
    const {start,won,rise,budget,limit} = challenge(i,replay);
    return { name: ["Launch","Save heat","One jump"][i], start: () => set(start), won: won(t,fired),
      goal: i === 0 ? <>Heat the air and set the balloon down on the ledge at {rise}.</> : i === 1 ?
        <>Reach the ledge at {rise} using at most {budget} heat. The draw is still 0.4.</> :
        <>Rise above {rise} but stay under the red line at {limit}. Each unit of heat gives about 0.916 of lift.</>,
      lost: i===2 && fired && <>Heat {fmt(t)} gave {height(reach)} of lift. {single.accepted ? `That passes the red line at ${limit}.` : `The ledge needs more than ${rise}.`}</>,
      why: <>At heat {fmt(t)}, the draw of 0.4 gave {height(reach)} of lift. That cleared {rise}{i===1 ? ` within the ${budget} budget` : i===2 ? ` below the line at ${limit}` : " while the best cost stayed at zero"}.</> };
  }));
  const limit = game.at === 2 ? challenge(2,game.replay).limit : 0;
  const hidden = !!limit && !fired, locked = game.won || (!!limit && fired);
  const temper = (temp: number) => set({temp,commit:0});
  const release = () => { retry(n => n+1); set({saved:state.temp,commit:1}); };
  const direction = a.offset>0 ? "right" : "left";
  const verdict = (p: typeof a) => `${p.outside ? "stays at the edge at" : p.delta < 0 ? "goes down to" : p.accepted ? "climbs to" : "stays at"} cost ${fmt(costs[p.next])}`;
  const says = paired ? `Push ${index} ${direction}, draw ${fmt(a.draw)}. Slow ${verdict(a)}. Fast ${verdict(b)}.` :
    hidden ? "The balloon waits for your flame. The green lantern marks the starting cost of zero." :
    fired ? single.accepted ? `The balloon climbed to ${costs[1]}. The green lantern keeps the best cost, 0.${game.at === 1 && !game.won && t > costs[1]+.5 ? " Use less heat." : ""}`
      : `It sank home. Lift ${height(reach)} must exceed ${costs[1]}. ${limit ? "Try again with more heat." : "Add heat and try again."}` :
    `The flags show a lift of ${height(reach)}. That ${single.accepted ? "clears" : "does not clear"} the ledge at ${costs[1]}. The draw stays at 0.4.`;
  const change = (patch: Partial<State>) => { game.leave(); set({...patch,commit:0}); };
  const { leave } = game;
  useEffect(() => {
    window.addEventListener("popstate", leave);
    return () => window.removeEventListener("popstate", leave);
  }, [leave]);

  return <Lesson game={game} reset={reset} tips={tips} className="tf-paper"
    ask={paired ? "The same pushes meet two cooling rates. Follow the balloons and their best lanterns." : "To find a better valley the balloon must first climb. Raise the heat until the flags clear the far ledge, then light the flame."}
    working={<>
      <p>Downhill and level moves always pass. For a rise ΔE above zero, the chance is exp(−ΔE / T) at temperature T &gt; 0. At zero every climb fails. A draw u must be strictly below the chance. Equality fails.</p>
      <p>Taking logs gives ΔE &lt; −T ln u. That makes the balloon’s rise the largest lift available. A flight reaches the proposed peak or returns to its start. More heat never changes which peak was proposed.</p>
      {paired ? <>
        <p>Slow retains 94% of its heat after each push and fast retains 65%. The two use the same directions and draws. An outward push at an edge stays put. {fork<0 ? "These paths never split." : `First split at push ${fork+1}.`}</p>
        <p>Slow now has heat {fmt(a.temperature,6)}, fast has {fmt(b.temperature,6)}. Their proposed changes cost {a.delta} and {b.delta}. The lanterns keep each lowest cost.</p>
        <table><thead><tr><th>Push</th><th>Draw</th><th>Slow, best</th><th>Fast, best</th></tr></thead><tbody>{slow.slice(0,index).map((p,i) => <tr key={i}><td>{i+1} {p.offset>0?"→":"←"}</td><td>{fmt(p.draw)}</td><td>{costs[p.next]}, {costs[p.best]}</td><td>{costs[fast[i].next]}, {costs[fast[i].best]}</td></tr>)}</tbody></table>
      </> : <p>Costs along the path are {costs.join(", ")}. This first climb of {single.delta} has chance {fmt(single.probability,5)} at heat {fmt(t)}. With draw 0.4, the lift is {height(reach)}. A temporary rise can open a path to −2.</p>}
    </>}>
    <Painted scene="balloon" lesson="simulated-annealing" draw={draw} size={[phone ? 360 : 1000,500]} input={values(phone,game.won,attempt,limit)} onRest={game.rest} label={`Temperature ${fmt(t)}. ${says}`}>
      {m => {
        if (m.length !== (paired ? 15 : 6)) return null;
        const [dial,scale,top,rim] = m;
        const together = paired && Math.abs(m[9].v-m[11].v)<.55;
        return <g textAnchor="middle">
          {locked ? <text x={dial.x} y={dial.y+5} className="paint-name">{fmt(t)}</text> :
            <Handle x={dial.x} y={dial.y} axis="y" label="Temperature" text={fmt(t)} now={t} min={0} max={5} hit={phone?24:33}
              onDrag={p => temper(Math.round((410-p.y)/67*20)/20)} onStep={(_,dy) => temper(t+dy*.1)}>
              <text y="6" className="paint-name" style={{fontSize:phone?15:20}}>↕</text>
            </Handle>}
          <text x={phone ? 47 : dial.x} y="491" className="paint-name" style={{fontSize:phone?13:18}}>{paired ? "Start" : "Heat"} {fmt(t)}</text>
          {paired ? <>
            {[m[9],m[11]].map((p,i) => together && i ? null :
              <text key={i} x={together ? (p.x+m[11].x)/2 : p.x} y={p.y-(phone?40:76)} className="paint-name" style={{fontSize:phone?13:18}}>{together?"Both":i?"Fast":"Slow"}</text>)}
            {costs.map((v,i) => <text key={i} x={m[2+i].x} y={m[2+i].y+(phone?20:37)} className="paint-name">{fmt(v)}</text>)}
            {["Slow","Fast"].map((name,i) => <text key={name} x={(phone?140:406)+i*(phone?145:369)} y="491" className="paint-name" style={{fontSize:phone?13:19}}>{name} · best {costs[i?b.best:a.best]}</text>)}
            <text x={phone?217:553} y="32" className="paint-name">Push {index} {direction} · draw {fmt(a.draw)}</text>
          </> : <>
            {!hidden && <>
              <line x1={top.x} x2={rim.x} y1={top.y} y2={top.y} stroke="#fff6df" strokeWidth="1.6" strokeDasharray="5 5" />
              <text x={phone ? top.x+48 : top.x-136} y={phone ? top.y-11 : top.y+7} className="paint-name">Lift {height(top.v)}</text>
            </>}
            <text x={rim.x} y={rim.y+(phone?22:31)} className="paint-name">Cost {rim.v}</text>
            <text x={top.x} y={scale.y+(phone?22:31)} className="paint-name">Best 0</text>
            <text x={phone?200:503} y="491" className="paint-name">Draw 0.4</text>
            {limit>0 && <text x={rim.x+(phone?64:118)} y={scale.y-limit*scale.v+5} className="paint-name">{limit}</text>}
          </>}
        </g>;
      }}
    </Painted>
    <div className="ls-below">
      <div className="ls-row">
        {paired ? <>
          <button type="button" className="is-main" disabled={index===30} onClick={() => set({index:index+1})}>Next push</button>
          <button type="button" disabled={index===1} onClick={() => set({index:index-1})}>Back</button>
          <button type="button" disabled={fork<0 || index===fork+1} onClick={() => set({index:fork+1})}>Where they part</button>
        </> : <>
          <button type="button" className="is-main" disabled={locked || fired && single.accepted} onClick={release}>Light the flame</button>
          <button type="button" disabled={locked || !fired} onClick={() => temper(t)}>Bring it home</button>
        </>}
        {[-1,1].map(d => <button key={d} type="button" disabled={locked || (d<0 ? t===0 : t===5)} onClick={() => temper(t+d*.1)}>{d<0?"−0.1":"+0.1"}</button>)}
      </div>
      <Says><p>{says}</p></Says>
    </div>
    <More>
      <Range label={paired?"Initial heat":"Fine heat"} min={0} max={5} step={.001} value={t} onChange={temp => change({temp})} />
      <Choices label="First step" options={["2 high","1 high"]} value={state.profile} onChange={profile => change({profile})} />
      <Choices label="Show" options={["One push","Slow and fast cooling"]} value={state.mode} onChange={mode => change({mode,index:1,temp:mode?3:2})} />
      {paired && <button type="button" onClick={() => set({seed:(state.seed+1)%100})}>Different pushes ({state.seed})</button>}
    </More>
  </Lesson>;
}
