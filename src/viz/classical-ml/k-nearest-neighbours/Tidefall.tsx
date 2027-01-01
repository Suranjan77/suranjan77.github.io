"use client";

import { useMemo, useState } from "react";
import { Handle, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Painted } from "@/viz/kit/paint/Painted";
import { draw } from "./draw";
import type { spec } from "./Explorer";
import { neighbourFixture } from "./model";
import type { LabelledPoint } from "../shared/data";
import { fruit, labels, lands, letter, voyage, zones, type Vote } from "./tide";

type State = Record<keyof typeof spec, number>;
const tips = [
  {title:"Last sail",prompt:"Look where the ripple meets C and D.",observe:"Both are equally near. Only C gets the last sail because its letter comes first."},
  {title:"Change sides",prompt:"Move the gold float just left of centre, then back.",observe:"C and D swap the last sail. A and B keep theirs."},
  {title:"One more boat",prompt:"Take one vote away and add it back.",observe:"D lowers and raises its sail. The ripple reaches just as far both times."},
  {title:"Far from the splash",prompt:"Remove M in More to change, then bring it back.",observe:"M is beyond the third boat, so it cannot affect this vote."},
  {title:"Change the distance",prompt:"Increase the sideways cost in More to change.",observe:"Going sideways costs more of the ripple’s reach. Watch which boats lose their sails."},
];
const clean = Object.fromEntries(neighbourFixture.flatMap((p,i) => [[`p${i}x`,p.x],[`p${i}y`,p.y]]));
export default function Tidefall({state,set,reset,points,k,vote}: {
  state:State; set:(p:Partial<State>)=>void; reset:()=>void; points:LabelledPoint[]; k:number; vote:Vote;
}) {
  const [editIndex, choose] = useState(0);
  const narrow = useNarrow(), [cast,drop] = useState(false), [wave,ripple] = useState(0);
  const {x,y,scale,regions} = state, ids = vote.neighbours.map(letter).join(", ");
  const tally = vote.votes.map((count,i) => `${count} ${fruit[i]}${count===1?"":"s"}`).join(", ");
  const game = useGame("k-nearest-neighbours", replay => ["Swap","Share","Harvest"].map((name,i) => {
    const v = voyage(i,replay);
    return {name, start: () => {drop(false); ripple(w=>w+1); set({...clean,x:v.x,y:v.y,k:v.k,scale:1,regions:0,distant:0,edit:0});},
      goal:[<>Move the gold float until the three boats that raise sails give the harvest to the {fruit[v.target]}s.</>,
        <>Give both C and D a sail without sending the ripple any further. Change the number of votes.</>,
        <>The closest boat carries a {fruit[v.before.label]}. Choose how many sails to raise so the {fruit[v.target]}s win outright. Launch once.</>][i],
      won:lands(i,replay,vote,cast),
      lost:i===2 && cast && <>The first {k} gave {tally}. {vote.votes[0]===vote.votes[1] ? "A draw favours the nearest boat." : "Count outwards from the float."}</>,
      why:i===1 ? <>C and D both sit at distance {vote.radius.toFixed(3)}. The fourth sail fits on the same ripple.</> :
        <>{ids} gave {tally}. Each boat with a sail gets one vote, however close it is.</>};
  }));
  const free = game.at===null, waiting = game.at===2 && !cast, locked = game.won || game.lost || (game.at===2 && cast);
  const last = vote.neighbours[k-1], next = vote.ordered[k], tied = vote.distances[next]===vote.radius;
  const coordinates = JSON.stringify(points);
  const map = useMemo(()=>regions ? zones(JSON.parse(coordinates), k, scale) : [],[coordinates,k,scale,regions]);
  const start = (narrow ? 180 : 500), ux = narrow ? 53 : 138, uy = narrow ? 68 : 75;
  const move = (x:number,y:number) => set({x,y});
  const moveBoat = (i:number,x:number,y:number) => set({[`p${i}x`]:x,[`p${i}y`]:y});
  const change = (k:number) => set({k});
  const description = waiting ? `Ready to launch for ${k} votes.` : `Sails on ${ids}. ${tally}. The vote says ${fruit[vote.label]}.`;
  return <Lesson game={game} reset={reset} tips={tips} className="tf-paper" ask="Drag the gold float. The nearest boats raise a sail to vote. Round boats sell plums, long boats sell dates."
    working={<>
      <p>Across the lagoon means heavier. Further up means sweeter. The ripple reaches a boat at distance √((s × change across)² + (change up)²), where s = {scale}. The lagoon is seen at an angle. The first k boats each get one vote.</p>
      <p>Equal distances go in letter order. An equal vote goes to the nearest boat. A vote share describes this neighbourhood, not the probability of a correct answer. The optional colours sample a 32 by 32 grid.</p>
      {!waiting && <table><thead><tr><th>Rank</th><th>Boat</th><th>Distance</th><th>Sail</th></tr></thead><tbody>{vote.ordered.map((j,i)=><tr key={j}><td>{i+1}</td><td>{letter(j)} · {fruit[points[j].c]}</td><td>{vote.distances[j].toFixed(4)}</td><td>{i<k?"Up":"Down"}</td></tr>)}</tbody></table>}
    </>}>
    <Painted scene="knn" lesson="k-nearest-neighbours" draw={draw} cells={22600} size={narrow?[360,500]:[1000,500]} onRest={game.rest} label={description}
      input={[+narrow,x,y,scale,k,+game.won,+!waiting,points.length,regions,wave,vote.radius,...points.flatMap((p,i)=>[p.x,p.y,p.c,vote.ordered.indexOf(i)]),...map]}>
      {(marks,moving)=>{
        const [q,...boats]=marks.slice(0,1+points.length), names=labels(marks.slice(0,1+points.length),narrow);
        return <g textAnchor="middle" className="is-strong" style={{fontSize:narrow?14:19}}>
          <text x={start} y="21" className="paint-name">{waiting ? `${k} ${k===1?"sail":"sails"} ready` : `Reach ${q.v.toFixed(3)} · ${moving && !game.won ? "casting" : fruit[vote.label]}`}</text>
          <text x={start} y="489" className="paint-name">Sweeter ↑　 Heavier →</text>
          {boats.map((p,i)=>{
            const tag=names[i], body=points[i], name=letter(i);
            return <g key={i}>
              {Math.hypot(tag.x-p.x,tag.y-p.y)>31 && <line x1={p.x} y1={p.y} x2={tag.x} y2={tag.y} stroke="#fff6df" strokeOpacity=".7" />}
              <text x={tag.x} y={tag.y+5} className="paint-name" data-on={p.v?true:undefined}>{name}</text>
              {!!state.edit && free && i<12 && <Handle x={p.x} y={p.y} label={`${name}, a ${fruit[body.c]}`} text={`${body.x} across, ${body.y} up`}
                onDrag={to=>moveBoat(i,(to.x-start)/ux,(246-to.y)/uy)} onStep={(dx,dy)=>moveBoat(i,body.x+dx*.1,body.y+dy*.1)} />}
            </g>;
          })}
          {free || (game.at===0 && !locked) ? <Handle x={q.x} y={q.y} label="The unknown fruit" text={`${x} across, ${y} up. ${description}`} hit={26}
            onDrag={to=>move((to.x-start)/ux,(246-to.y)/uy)} onStep={(dx,dy)=>move(x+dx*.05,y+dy*.05)} onPress={()=>ripple(w=>w+1)}>
            <text y="6" className="paint-name">?</text>
          </Handle> : <text x={q.x} y={q.y+6} className="paint-name">?</text>}
        </g>;
      }}
    </Painted>
    <div className="ls-below"><div className="ls-row">
      {!locked && game.at!==0 && <>
        <button type="button" disabled={k===1} onClick={()=>change(k-1)}>One vote fewer</button>
        <strong>{k}</strong><button type="button" disabled={k===points.length} onClick={()=>change(k+1)}>One more vote</button>
      </>}
      {game.at===0 && !locked && <><button type="button" onClick={()=>move(x-.1,y)}>Move left</button><button type="button" onClick={()=>move(x+.1,y)}>Move right</button></>}
      {waiting && <button type="button" className="is-main" onClick={()=>{drop(true);ripple(w=>w+1);}}>Launch</button>}
    </div><Says><p>{waiting ? "Count boats from the float. Equal distances go in letter order. A draw will not win." :
      <>{ids} gave {tally}. <strong>The {fruit[vote.label]} wins.</strong> {tied ? `${letter(last)} ties with ${letter(next)} for distance and gets the sail by letter order.` :
        vote.votes[0]===vote.votes[1] ? `The closest boat, ${letter(vote.neighbours[0])}, breaks the draw.` : next!==undefined && `${letter(next)} is next.`}</>}</p></Says></div>
    {free && <More>
      <Range label="Across" value={x} min={-2.6} max={2.6} step={.01} onChange={x=>set({x})}/>
      <Range label="Up" value={y} min={-2.6} max={2.6} step={.01} onChange={y=>set({y})}/>
      <Range label="Sideways cost" value={scale} min={.35} max={2} step={.05} onChange={scale=>set({scale})}/>
      <button type="button" aria-pressed={!!regions} onClick={()=>set({regions:1-regions})}>Colour the lagoon by its vote</button>
      <button type="button" aria-pressed={!!state.edit} onClick={()=>set({edit:1-state.edit})}>Let me move the fruits</button>
      {!!state.edit && <>
        <label>Move boat <select value={editIndex} onChange={e=>choose(Number(e.target.value))}>{neighbourFixture.map((_,i)=><option key={i} value={i}>{letter(i)}</option>)}</select></label>
        {(["x","y"] as const).map(axis=><Range key={axis} label={axis==="x"?"Boat across":"Boat up"} value={points[editIndex][axis]} min={-2.6} max={2.6} step={.01} onChange={v=>set({[`p${editIndex}${axis}`]:v})}/>)}
      </>}
      <button type="button" aria-pressed={!!state.distant} onClick={()=>set({distant:1-state.distant})}>Add a date far away (M)</button>
    </More>}
  </Lesson>;
}
