"use client";

import { useState } from "react";
import { Handle, Lesson, More, pointIn, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import type { spec } from "./Explorer";
import { cleanFleet, fleet, moored, voyage } from "./tide";

type State = Record<keyof typeof spec,number>;
const fmt = (x: number) => String(Number(x.toFixed(2)) || 0).replace("-", "−");
const chance = (x: number) => x < .01 ? "<1%" : x > .99 ? ">99%" : Math.round(x*100)+"%";
const tips = [
  {title:"One start",prompt:"Follow the gold boat. Press Sail again to send all sixteen from the same start.",observe:"Each boat draws a gate, then a drift. The same start can lead to different places."},
  {title:"A different boat",prompt:"Follow boat 2 back along its pale wake.",observe:"Its gate sets the centre. Its drift carries it sideways from there."},
  {title:"Change the drift",prompt:"Press New drift and watch the two gate counts.",observe:"The gates stay put and each boat keeps its gate. Only the distances from the gates change."},
  {title:"The last crossing",prompt:"One step remains. Change gates under More to change.",observe:"No sideways drift remains. A boat can still draw either gate and finish at −1 or +1."},
  {title:"A start to the right",prompt:"Compare the chances at the two gates with eight steps left and a start of +1.",observe:"The right gate is more likely. Sixteen draws need not match the chances exactly."},
  {title:"Sail on",prompt:"Four steps remain. Press Sail on to take the gold boat another step back.",observe:"Its landing becomes the next start. The gates and drift are worked out again."},
];

export default function Tidefall({state,set,reset}: {state:State; set:(patch:Partial<State>)=>void; reset:()=>void}) {
  const narrow = useNarrow(), {t,xt,component,noise,branch} = state;
  const p = fleet(t,xt,component,noise), chosen = p.boats[branch], final = t===1;
  const [sent, sail] = useState(false);
  const game = useGame("reverse-sampling", replay => {
    const plan = voyage(replay);
    const start = (t: number, branch: number) => { sail(false); set({t,xt:0,component:7,noise:4,branch}); };
    return [
      { name:"Harbour",start:()=>start(5,0),won:moored(chosen.value,plan.first),
        goal:<>Pick a boat whose gold line reaches the dock at {fmt(plan.first)}. Follow it down to the quay.</>,
        why:<>Boat {branch+1} left {fmt(chosen.centre)} and drifted by {fmt(chosen.displacement)} to {fmt(chosen.value)}. The gate alone cannot tell you the landing.</> },
      { name:"Last gate",start:()=>start(4,plan.boat),won:cleanFleet(p,branch,plan.last),
        goal:<>Find the crossing where all sixteen boats land exactly at −1 or +1. Boat {plan.boat+1} must reach {fmt(plan.last)}.</>,
        why:<>At step 1 both gates still have a 50% chance. With zero drift, the gate puts boat {branch+1} exactly at {fmt(chosen.value)}.</> },
      { name:"One launch",start:()=>start(5,0),won:sent && moored(chosen.value,plan.crossing),
        lost:sent && <>Boat {branch+1} reached {fmt(chosen.value)}. The dock was at {fmt(plan.crossing)}. Add the signed drift {fmt(chosen.displacement)} to {fmt(chosen.centre)}.</>,
        goal:<>Add the drift to the gate position. Pick one boat for the gold dock at {fmt(plan.crossing)}, then launch.</>,
        why:<>Boat {branch+1} sailed from {fmt(chosen.centre)} to {fmt(chosen.value)}. Its drift of {fmt(chosen.displacement)} {chosen.centre * chosen.value < 0 ? "carried it across zero" : "kept it on the same side"}.</> },
    ];
  });
  const plan = voyage(game.replay), playing = game.at!==null, waiting = game.at===2 && !sent;
  const dock = game.at===1 ? plan.last : game.at===2 ? plan.crossing : plan.first;
  const select = !playing || (!game.won && (game.at===0 || waiting));
  const next = (n:number) => (n+1)%1000;
  const closest = (boats: {x:number;y:number}[], x:number, y:number) => {
    const distances = boats.map(b=>Math.hypot(b.x-x,b.y-y));
    set({branch:distances.indexOf(Math.min(...distances))});
  };
  const show = (side:number) => side ? "right" : "left";
  const land = waiting ? chosen.centre : chosen.value;
  const canSail = !final && Math.abs(chosen.value)<=8;
  const gates = <button type="button" disabled={game.won} onClick={()=>set({component:next(component)})}>Change gates</button>;
  return <Lesson game={game} tips={tips} reset={reset} ask={final ? "Only one crossing remains. Press Sail again. Both gates are possible, but how far can a boat drift?" : "Sixteen boats try one step back from the same noisy start. Choose a boat, then change the drift. Does it keep its gate?"}
    working={<>
      <p>Start at {fmt(xt)} with {t} noisy steps left. The left gate represents a clean origin of −1 and the right one +1. The left chance is {chance(p.left)}. The two counts are draws from these chances.</p>
      <p>Each step keeps 0.78 of the signal variance. For one step back, multiply the clean point by {fmt(p.c0)} and the noisy start by {fmt(p.ct)}. These give gate centres {fmt(p.centres[0])} and {fmt(p.centres[1])}. The middle of the quay follows the shared part {fmt(p.common)}.</p>
      <p>Add independent Gaussian drift with spread {fmt(Math.sqrt(p.variance))}. A boat’s distance down the canal just separates the sixteen tries. When there is drift, the fuller sail points along it. Read each position across the water. The view widens for long drifts. Readings are rounded after each landing is worked out. The purple marker is the average over all possible tries, {fmt(p.mean)}. Always using this average removes variety. Real models learn to approximate the step.</p>
      {!waiting && <table><thead><tr><th>Boat</th><th>Gate</th><th>Centre</th><th>Drift</th><th>Landing</th></tr></thead><tbody>{p.boats.map((b,i)=><tr key={i}><td>{i+1}</td><td>{show(b.component)}</td><td>{fmt(b.centre)}</td><td>{fmt(b.displacement)}</td><td>{fmt(b.value)}</td></tr>)}</tbody></table>}
    </>}>
    <Scene lesson="reverse-sampling" size={narrow?[360,502]:[1000,500]} onRest={game.rest}
      input={[+narrow,t,xt,p.common,p.c0,p.mean,branch,+waiting,dock,+game.won,game.at===null?0:game.at+1,component,noise,...p.draws]}
      label={`From ${fmt(xt)}, ${p.leftCount} boats drew the left gate and ${16-p.leftCount} the right. Boat ${branch+1} ${waiting?"waits":"lands"} at ${fmt(land)}.`}>
      {([left,right,line,mean,port,...boats])=><g textAnchor="middle">
        <text x={line.x} y="19" className="is-strong ls-halo">Start {fmt(xt)} · step {t} to {t-1}</text>
        {[left,right].map((gate,i)=>{
          const side = i?1:-1, inside = Math.abs(gate.x-line.x)>(narrow?77:239), x = line.x+side*(inside?(narrow?57:211):(narrow?125:360));
          return <g key={i} className="ls-halo">
            <path d={`M${x+(inside?side:-side)*(narrow?40:61)} 62 L${gate.x} ${gate.y-16}`} stroke="#463931" strokeWidth="1.2" fill="none"/>
            <text x={x} y="49" className="is-strong" style={{fill:i?"#1f5d49":"#9a321f"}}>{i?"Right":"Left"} {fmt(gate.v)}</text>
            <text x={x} y="72">{i?16-p.leftCount:p.leftCount}/16 · {chance(i?1-p.left:p.left)}</text>
          </g>;
        })}
        {[-2,-1,0,1,2].filter(n=>Math.abs(n*line.v)<(narrow?153:445)).map(n=><text key={n} x={line.x+n*line.v} y={line.y+32} className="ls-halo">{fmt(p.common+n)}</text>)}
        <text x={playing?port.x:mean.x} y={line.y+58} className="ls-halo is-strong">{playing?"Dock "+fmt(dock):"Mean "+fmt(mean.v)}</text>
        {select && <>
          <rect x="0" width={line.x*2} y="105" height="307" className="ls-pick" fill="transparent"
            onPointerDown={e => {
              const at = pointIn(e.currentTarget.ownerSVGElement!,e);
              if (!at) return;
              closest(boats,at.x,at.y+9);
            }}/>
          <Handle x={boats[branch].x} y={boats[branch].y} hit={26} label="Gold boat" axis="both" now={branch+1} min={1} max={16}
            text={`Boat ${branch+1}, ${show(chosen.component)} gate, drift ${fmt(chosen.displacement)}`}
            onDrag={to=>closest(boats,to.x,to.y)}
            onStep={(dx,dy)=>set({branch:branch+dx-dy})}/>
        </>}
        <text x={boats[branch].x} y={boats[branch].y+7} className="ls-halo is-strong" pointerEvents="none">{branch+1}</text>
      </g>}
    </Scene>
    <div className="ls-below">
      <div className="ls-row" style={{maxWidth:narrow?"100%":570}}>
        {select && <><button type="button" onClick={()=>set({branch:(branch+15)%16})}>Previous boat</button><button type="button" onClick={()=>set({branch:(branch+1)%16})}>Next boat</button></>}
        {(game.won || game.lost) && <button type="button" onClick={game.leave}>Look around</button>}
        {game.at===1 && !game.won && <>
          <button type="button" onClick={()=>set({t:t-1})} disabled={final}>Earlier crossing</button>
          <button type="button" onClick={()=>set({t:t+1})} disabled={t===8}>Later crossing</button>
          {!final && <button type="button" onClick={()=>set({noise:next(noise)})}>New drift</button>}
        </>}
        {waiting && <button type="button" className="is-main" onClick={()=>sail(true)}>Launch fleet</button>}
        {!playing && <>{!final && <button type="button" className="is-main" onClick={()=>set({noise:next(noise)})}>New drift</button>}
          <button type="button" onClick={()=>set({component:next(component),noise:next(noise)})}>Sail again</button>
          <button type="button" disabled={!canSail} onClick={()=>set({t:t-1,xt:chosen.value})}>Sail on</button></>}
      </div>
      <Says><p>Boat {branch+1} drew the {show(chosen.component)} gate at <strong>{fmt(chosen.centre)}</strong>. {final ? "No drift remains. The gate decides the clean point." : <>Drift {fmt(chosen.displacement)}{waiting ? ". Where will it land?" : <> brings it to <strong>{fmt(chosen.value)}</strong>.</>}</>} {game.at===1 && !final && <> Drift spread {fmt(Math.sqrt(p.variance))}.</>} {!final && !canSail && "This landing is outside the next start’s range. Choose another boat."}</p></Says>
    </div>
    {!playing && <More>{gates}
      <Range label="Noisy steps left" min={1} max={8} step={1} value={t} onChange={t=>set({t})}/>
      <Range label="Noisy start" min={-8} max={8} step={.05} value={xt} onChange={xt=>set({xt})} format={fmt}/>
    </More>}
  </Lesson>;
}
