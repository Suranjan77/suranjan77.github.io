"use client";

import { useState } from "react";
import { Handle, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import type { spec } from "./Explorer";
import { rollout } from "./model";
import { protects, shifts } from "./tide";

const tips = [
  { title:"Too soon", prompt:"Look for the gold release catch and the red stop.", observe:"The fuse reaches the catch at 5 minutes. The fault shows at 12, after all 100 tills have opened." },
  { title:"Just in time", prompt:"The stop and catch meet at 12. Move the catch a minute earlier.", observe:"A tie stops the release. Even a minute earlier lets the other 90 tills open." },
  { title:"A bigger trial", prompt:"Count the rows of open lids. The blue knob sets the trial size.", observe:"The stop worked, but 50 tills had already received the update." },
  { title:"Everyone in the trial", prompt:"Look for a closed lid. Try waiting longer.", observe:"All 100 tills started with the update. The stop cannot take it back." },
  { title:"A slow fault", prompt:"The red stop is at 45 minutes. Drag the gold catch to protect the rest.", observe:"A 30 minute trial ends before the fault shows. The stop needs at least 45 minutes." },
];
const tills = (n: number) => n===1 ? "1 till" : `${n} tills`;

type State = Record<keyof typeof spec, number>;

export default function Tidefall({ state, set, reset }: { state: State; set: (patch: Partial<State>) => void; reset: () => void }) {
  const narrow = useNarrow(), { first,wait,fault } = state;
  const [fired, fire] = useState(false);
  const { later, affected, protected:safe } = rollout(first,wait,fault);
  const game = useGame("rollouts", replay => shifts(replay).map((shift,i) => ({
    name:["Stop it","Full shop","One fuse"][i],
    start: () => { fire(false); set(shift.start); },
    goal:[`Keep ${shift.save} tills closed. Drag the gold release catch along the fuse.`,
      `The stop worked but every till opened. Change the trial to protect at least ${shift.save}.`,
      `Keep at least ${shift.save} tills closed. Release by minute ${shift.latest} if clear. Set the trial and catch, then light the fuse.`][i],
    won: (i!==2 || fired) && protects(state,shift),
    lost: i===2 && fired && !protects(state,shift) && (wait<fault ?
      `The catch opened ${later} more tills at minute ${wait}. The fault showed ${fault-wait} minutes later.` :
      wait>shift.latest ? `The stop worked, but minute ${wait} misses the deadline by ${wait-shift.latest}. A tie is safe.` :
      `${first} started open, leaving only ${safe} to protect. Try at most ${100-shift.save} in the trial.`),
    why: `The fault at minute ${fault} ${wait===fault ? "won the tie with" : "came before"} the release at ${wait}. Only the first ${first} got the update, leaving ${safe} safe.`,
  })));
  const final = game.at===2, blind = final && !fired, locked = final && fired;
  const change = (patch: Partial<State>) => {
    if (locked) return;
    if (game.won) game.leave();
    set(patch);
  };
  const controls = [
    { key:"wait", label:"Minute when all the others get the update", name:"Release", min:0, max:60, fixed:locked || game.at===1 },
    { key:"fault", label:"Minute when the fault shows", name:"Fault", min:1, max:60, fixed:game.at!==null },
    { key:"first", label:"Tills in the trial", name:"Trial", min:1, max:100, fixed:locked || game.at===0 },
  ] as const;
  return <Lesson game={game} tips={tips} reset={reset} ask="Open tills have the faulty update. Drag the gold catch to the red stop to save the rest."
    working={<>
      <p>The trial updates {tills(first)} immediately. A fault appears at minute {fault}. The release is due at minute {wait}. The fault is checked first if they coincide.</p>
      <p>{wait<fault ? `${wait} < ${fault}, so the release reaches ${later} more tills.` : `${wait} ≥ ${fault}, so the release is stopped.`} In total {first} + {later} = {affected} have the fault and 100 − {affected} = {safe} stay on the old version.</p>
      <p>A longer trial gives a slow fault time to surface. It also delays a good update. A smaller trial limits the damage before the stop can act.</p>
    </>}>
    <Scene lesson="rollouts" size={narrow ? [360,548] : [1000,490]} input={[+narrow,first,wait,fault,+game.won,blind ? -1 : locked ? 1 : 0]} onRest={game.rest}
      label={`Trial of ${tills(first)}. Release at minute ${wait}, fault at ${fault}. ${blind ? "Ready to run." : affected+" affected, "+safe+" safe."}`}>
      {(marks,moving) => {
        const [release,stop,trial,start,,total]=marks.slice(100), scale=start.v;
        return <g className="is-strong">
          {[0,15,30,45,60].map(t => <text key={t} x={start.x+scale*t} y={start.y+45} textAnchor="middle" className="ls-halo">{t}</text>)}
          {controls.map(({key,label,name,min,max,fixed},i) => {
            const p = [release,stop,trial][i], right=p.x < (narrow ? 180 : 500);
            const value = state[key], words = i===2 ? tills(value) : `${value} min`;
            const content = <>
              <text y="5" textAnchor="middle" className={i!==0 ? "is-light" : undefined}>{i===1 ? "!" : fixed ? "•" : "↔"}</text>
              <text x={right ? 26 : -26} y="5" textAnchor={right ? "start" : "end"} className="ls-halo">{name} {words}</text>
            </>;
            return fixed ? <g key={key} transform={`translate(${p.x} ${p.y})`}>{content}</g> :
              <Handle key={key} x={p.x} y={p.y} label={label} text={words} min={min} max={max} now={value} axis="x"
                onStep={dx=>change({[key]:value+dx})} onDrag={to=>change({[key]:(to.x-start.x)/scale*max/60})}>{content}</Handle>;
          })}
          <text x={total.x} y={total.y+3} textAnchor="middle" className="is-light">{blind ? "Set the trial and release" : moving ? "Checking the fuse" : `${affected} open · ${safe} safe`}</text>
        </g>;
      }}
    </Scene>
    <div className="ls-below">
      {final && <button type="button" className="is-main" disabled={locked} onClick={() => fire(true)}>Light the fuse</button>}
      <Says><p>{blind ? "A fault reported at the release minute wins the tie. Trial tills are already open." :
        first===100 ? "The trial reached every till. Waiting cannot undo the update." :
        wait<fault ? `The catch opened ${later} more at minute ${wait}. The fault came ${fault-wait} min too late.` :
        `${wait===fault ? "The stop wins the tie." : "The stop caught the fuse."} Only the trial got the update. ${safe} stayed safe.`}</p></Says>
    </div>
    {!locked && <More label="Fine adjustment">{controls.map(({key,label,min,max,fixed})=>!fixed &&
      <div className="ls-row" key={key}>
        <Range label={label} min={min} max={max} step={1} value={state[key]} onChange={v=>change({[key]:v})} />
        {[-1,1].map(d=><button type="button" key={d} disabled={state[key]===(d<0 ? min : max)} aria-label={`${label} ${d<0 ? "minus" : "plus"} one`} onClick={()=>change({[key]:state[key]+d})}>{d<0 ? "−" : "+"}</button>)}
      </div>)}</More>}
  </Lesson>;
}
