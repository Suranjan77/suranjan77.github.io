"use client";

import { useState } from "react";
import { Handle, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { Scene, type Mark } from "@/viz/kit/scene/Scene";
import { useGame } from "@/viz/kit/scene/Game";
import { choose, error, oneRound, photo, settle, settled, type Colour } from "./model";
import { loom, passes, positions, warp, woven, type Before } from "./tide";

const tips = [
  {title:"Loose threads",prompt:"Press One round and watch the dye reels.",observe:"Each pin pulls on its nearest reel. Once the reels balance, the tapestry takes their new colours."},
  {title:"Balanced",prompt:"Look at the pins round each reel.",observe:"The reels are already at the averages of their groups. The error has stopped at 1,391."},
  {title:"One reel for the sun",prompt:"Press Until nothing moves.",observe:"The few pale pins keep a reel for themselves. The sky loses a shade and the error stops at 2,296."},
  {title:"A single dye",prompt:"Press One round, then add a colour.",observe:"One reel has to balance every thread. A second lets light and dark pull separately."},
  {title:"Six dyes",prompt:"Press Until nothing moves and look at the coast.",observe:"The hill and sea now have separate colours. The error falls to 334."},
];
const number = (v:number) => Math.round(v).toLocaleString("en-GB");
type Props = {colours: Colour[]; before:Before|null; reset:()=>void;
  edit:(p:Partial<Record<"k"|`r${number}`|`b${number}`,number>>)=>void;
  go:(c:Colour[],rounds:number)=>void};

// Coincident reels are legal. Move only their numbered grips, keeping leaders on the hubs.
function handles(reels: readonly Mark[],small:boolean) {
  const result: {x:number;y:number}[]=[];
  for(const p of reels) {
    const base = {x:p.x,y:p.y-6};
    for(let i=0;i<160;i++) {
      const r=i===0?0:Math.ceil(i/12)*49, a=i*Math.PI/6;
      const x=base.x+r*Math.cos(a),y=base.y+r*Math.sin(a);
      if(x<23 || x>(small?337:977) || y<207 || y>(small?530:465)) continue;
      if(result.some(q=>Math.hypot(q.x-x,q.y-y)<47)) continue;
      result.push({x,y});break;
    }
  }
  return result;
}

export default function Tidefall({colours,before,reset,edit,go}:Props) {
  const narrow=useNarrow(), [source,original]=useState(false), [selected,select]=useState(0);
  const k=colours.length, path=passes(colours,before), ran=path.length>1;
  const pick=choose(photo,colours), counts=colours.map((_,i)=>pick.filter(j=>i===j).length);
  const now=error(photo,colours), still=settled(photo,colours), unused=counts.indexOf(0);
  const game=useGame("k-means",replay=>["Pull","Coast","Sky"].map((name,i)=>{
    const start=warp(i,replay);
    return {name,start:()=>{select(i===1?3:0);original(false);edit({k:start.length,...positions(start)});},
      goal:[<>Weave the sunset with {start.length} reels. Release the threads to bring the error below 4,000.</>,
        <>Give hill and sea different colours. Drag idle reel 4 into the dark pins, then weave below 1,100 error.</>,
        <>Save a shade for the sky. Place reel 1 before weaving once. Finish below 1,500 error.</>][i],
      won:woven(i,colours,ran),
      lost:i===2 && ran && <>Error {number(now)}. Reel 1 took {counts[0]} pins. Try the blue sky pins between the dark sea and pale sun.</>,
      why:i===0 ? <>The threads pulled each reel to its group average. Error fell from {number(before?.error??0)} to {number(now)}.</> :
        i===1 ? <>The unused reel now serves {counts[3]} pixels. Hill and sea no longer share a dye, bringing error to {number(now)}.</> :
        <>The start decided which pins shared a reel. Three reels now give error {number(now)} instead of 2,296.</>};
  }));
  const free=game.at===null, fixed=game.won||game.lost||(game.at===2&&ran);
  const current=game.at===1?3:game.at===2?0:Math.min(selected,k-1);
  const span=narrow?288:798, mid=narrow?180:500, floor=narrow?376:345;
  const change=(j:number,r:number,b:number)=>{select(j);original(false);edit({[`r${j}`]:r,[`b${j}`]:b});};
  const weave=()=>{original(false);const end=settle(photo,colours);go(end.colours,end.rounds);};
  const movable=(j:number)=>free||(!fixed && game.at!==0 && j===current);
  const focus=colours[current], owned=photo.filter((_,i)=>pick[i]===current);
  const avg=(axis:"r"|"b")=>(owned.reduce((sum,p)=>sum+p[axis],0)/owned.length).toFixed(1);
  const arrows = <div className="ls-row">{(["Left","Right","Up","Down"] as const).map((dir,i)=>
    <button key={dir} type="button" aria-label={`Reel ${current+1} ${dir.toLowerCase()}`}
      onClick={()=>change(current,focus.r+[-32,32,0,0][i],focus.b+[0,0,32,-32][i])}>{["←","→","↑","↓"][i]}</button>)}</div>;
  return <Lesson game={game} tips={tips} reset={()=>{original(false);select(0);reset();}}
    ask="Each pin is a pixel of the sunset. Press One round. The threads pull the dye reels into balance and the loom weaves the new colours."
    working={<>
      <p>The loom is seen at an angle. Right adds red and up adds blue, each from 0 to 255. Green is halfway between. The pins never move. Each takes the nearest reel by squared red difference plus squared blue difference. Lower numbers win ties.</p>
      <p>During a move the threads stay attached. A thread pulls in proportion to its length. The pulls cancel at the average of the pin positions. Round each coordinate to the nearest tenth, then let the pixels choose again.</p>
      <p>{owned.length ? `Reel ${current+1} has ${owned.length} pins. Their mean is red ${avg("r")}, blue ${avg("b")}.` : `Reel ${current+1} has no threads so stays put.`} The average squared distance is {now.toFixed(2)}. Both steps can reduce it, but different starts can stop at different answers.</p>
      <table><thead><tr><th>Reel</th><th>Red</th><th>Blue</th><th>Pins</th></tr></thead><tbody>{colours.map((c,j)=><tr key={j}><td>{j+1}</td><td>{c.r.toFixed(1)}</td><td>{c.b.toFixed(1)}</td><td>{counts[j]}</td></tr>)}</tbody></table>
    </>}>
    <Scene lesson="k-means" size={narrow?[360,574]:[1000,510]} input={loom(path,narrow,game.won,source)} onRest={game.rest}
      label={`${source?"Original sunset":"Woven sunset"}. ${k} dye reels with ${counts.join(", ")} pins. Error ${number(now)}.`}>
      {(marks,moving)=>{
        const reels=marks.slice(0,k), tags=handles(reels,narrow), step=marks.at(-1)!;
        return <g textAnchor="middle" className="is-strong" style={{fontSize:narrow?14:19}}>
          <text x={mid} y={narrow?553:496} className="ls-halo">{source?"Original":moving && step.v<path.length-1?`Weaving round ${step.v+1}`:`${k} ${k===1?"dye":"dyes"} · error ${number(now)}`} · blue ↑　red →</text>
          {reels.map((p,j)=>{
            const tag=tags[j], c=colours[j], dx=tag.x-p.x,dy=tag.y-p.y;
            const digit=<text y={5} className="ls-halo">{j+1}</text>;
            return <g key={j}>
              {Math.hypot(dx,dy)>12 && <line x1={p.x} y1={p.y} x2={tag.x} y2={tag.y} stroke="#2f251c" strokeWidth={1.6}/>}
              {movable(j)?<Handle x={tag.x} y={tag.y} label={`Colour ${j+1}`} text={`Red ${c.r}, blue ${c.b}, ${counts[j]} pins`} hit={23}
                onDrag={to=>change(j,255*((to.x-dx-mid)/span+.5),255*(.5-(to.y-dy-floor+9)/(narrow?span:span*.306)))}
                onPress={()=>select(j)} onStep={(a,b)=>change(j,c.r+4*a,c.b+4*b)}>{digit}</Handle>:
                <g transform={`translate(${tag.x} ${tag.y})`}>{digit}</g>}
            </g>;
          })}
        </g>;
      }}
    </Scene>
    <div className="ls-below"><div className="ls-row">
      {!fixed && (free || game.at===0) && <button type="button" className="is-main" disabled={still} onClick={()=>{original(false);go(oneRound(photo,colours),1);}}>One round</button>}
      {!fixed && game.at!==0 && <button type="button" className={free?"":"is-main"} disabled={still} onClick={weave}>{free?"Until nothing moves":"Weave"}</button>}
      {free && <><button type="button" disabled={k===1} onClick={()=>edit({k:k-1})}>One colour fewer</button>
        <button type="button" disabled={k===6} onClick={()=>edit({k:k+1})}>One more colour</button></>}
      {!free && !fixed && game.at!==0 && arrows}
    </div><Says><p>{ran && before && <>{before.rounds} {before.rounds===1?"round":"rounds"} took error from {number(before.error)} to {number(now)}. </>}
      {game.at===1 && still && ran && !game.won ? "The coast still shares a dye. Pull reel 4 towards the dark pins and weave again." : unused>=0?`No pins chose reel ${unused+1}. It cannot move on its own.`:still?"The pulls balance. Another start can give a different sunset.":`Reel ${current+1} has ${counts[current]} pins. Each one pulls towards its own colour.`}</p></Says></div>
    {free && <More>
      <button type="button" aria-pressed={source} onClick={()=>original(!source)}>{source?"Show the weave":"Show the original photo"}</button>
      <label>Move reel <select value={current} onChange={e=>select(Number(e.target.value))}>{counts.map((n,i)=><option key={i} value={i}>{i+1} · {n} pins</option>)}</select></label>
      {arrows}
      <Range label="Red" value={focus.r} min={0} max={255} step={.1} onChange={v=>change(current,v,focus.b)}/>
      <Range label="Blue" value={focus.b} min={0} max={255} step={.1} onChange={v=>change(current,focus.r,v)}/>
    </More>}
  </Lesson>;
}
