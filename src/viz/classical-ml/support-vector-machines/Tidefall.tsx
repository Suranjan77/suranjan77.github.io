"use client";

import { useState } from "react";
import { Choices, Handle, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { fixtureHardFit } from "./model";
import { delivery, fits, metres, pegs, survey, type State } from "./tide";

const tips = [
  {title:"Stand well back",prompt:"Slide the pink tree E left by one notch.",observe:"C and D still touch the right kerb. The road stays 20 m wide."},
  {title:"The new stop",prompt:"Slide E along the rail.",observe:"E now sets the right edge. White notches show where the edge used to be."},
  {title:"Pay for intrusions",prompt:"Change the fine in More to change.",observe:"Gold rings now mark points with a pull in the fitted model. E can pull even while it stands inside the road."},
  {title:"Right side, too close",prompt:"Find E between the centre stripe and the kerb.",observe:"It is on the tree side with margin 0.6. The shortfall is 0.4, even though its class is right."},
  {title:"Crossed kerbs",prompt:"Turn the road back towards upright.",observe:"The projections overlap at this angle. A better direction still separates the pegs."},
];
const fmt = (v:number) => v.toFixed(3).replace("-","−");
export default function Tidefall({state,set,reset}:{state:State;set:(p:Partial<State>)=>void;reset:()=>void}) {
  const narrow = useNarrow(), [stake,place] = useState(4), [planted,plant] = useState(false);
  const {extra,mode,angle,offset,penalty,reference} = state;
  const {gap,mid,normal,rows,open,soft} = survey(state), best = fixtureHardFit(extra);
  const contacts = rows.filter(p=>p.held).map(p=>p.name).join(", ");
  const inside = rows.filter(p=>p.slack>1e-3).map(p=>p.name).join(", ");
  const game = useGame("support-vector-machines",replay=>["Fit","Turn","Plant"].map((name,i)=>{
    const d = delivery(i,replay), size = metres(d.target);
    return { name, start:()=>{plant(false);place(4);set({extra:d.extra,angle:d.angle,mode:0,offset:0,reference:4,penalty:1});},
      goal:[<>Slide E towards the houses. Bring both kerbs snug against the {size} lantern float.</>,
        <>The kerbs have crossed. Turn the road until the {size} float can pass between the pegs.</>,
        <>Leave exactly {size} for the float. Each notch is 5 m. Mark E’s new spot, then plant once.</>][i],
      won:!mode && !offset && fits(i,replay,extra,angle,planted),
      lost:i===2 && planted && <>You left {open?metres(gap):"no gap"}. The float needs {size}. Count from the house pegs at −10 m.</>,
      why:i===1 ? <>Upright, the pegs leave all {metres(gap)} clear. Tilting brings opposite corners closer across the road.</> :
        <>E now touches the kerb at {metres(extra)}. From the houses at −10 m that leaves {metres(gap)}, just enough.</> };
  }));
  const free=game.at===null, marking=game.at===2 && !planted, point=marking?stake:extra;
  const locked=game.won || game.lost || (game.at===2 && planted);
  const change = (v:number) => marking ? place(Math.min(4,Math.max(-3,Math.round(v*20)/20))) : set({extra:v});
  const width = open ? metres(gap) : "Closed";
  const status = !open ? (best ? `Projections overlap at this angle. Upright there is room for ${metres(best.gap)}.` : "E has reached or crossed the houses. No straight road separates these pegs.") :
    soft ? `Gold rings mark solver pulls at ${contacts||"no pegs"}. ${inside?"Short of clearance at "+inside+".":"All clear."}` :
    inside ? `The shifted road cuts into ${inside}. E’s margin is ${fmt(rows[4].margin)}, short by ${fmt(rows[4].slack)}.` :
    angle ? `At ${angle}° the perpendicular width is ${width}. Upright gives ${metres(best?.gap??0)}.` :
    extra>2 ? "C and D set the right kerb. E can move up to it without changing the width." :
    extra===2 ? "C, D and E all touch. Move E further in and the right kerb follows." :
    "E now holds the kerb. C and D stand clear. " + (reference !== extra ? "The white notches mark the old edge." : "");
  const unit = narrow?40:106, centre = narrow?160:447;
  const turn = <Range label="Turn the road" value={angle} min={-90} max={90} step={1} format={v=>v+"°"} onChange={angle=>set({angle,mode:0})}/>;
  return <Lesson reset={reset} game={game} tips={tips}
    ask="Drag the pink tree E left. The road widens until its kerbs touch survey pegs. Which pegs stop it?"
    working={<>
      <p>Measure between the centres of the survey pegs, perpendicular to the kerbs. One coordinate unit is 5 m. For a chosen direction, subtract the furthest house projection from the nearest tree projection. {best ? `The best hard fit here is upright, ${metres(best.gap)} wide.` : "The two groups overlap."}</p>
      <p>The centre stripe is w · x + b = 0. The kerbs are at −1 and +1, giving width 2 / ‖w‖. Moving the whole road sideways keeps its width but can break clearance. A positive signed margin gives the right side. Slack is max(0, 1 − margin).</p>
      <p>Hard mode rings the pegs touching their own kerb. The forgiving fit minimises ½‖w‖² + C × total slack. Here the rings mean a coefficient above 10⁻⁷ in the solver (tolerance 10⁻⁴). Red pegs have slack above 0.001.</p>
      {open && <table><thead><tr><th>Peg</th><th>Margin</th><th>Slack</th><th>Class</th>{soft && <th>Pull</th>}</tr></thead><tbody>{rows.map((p,i)=><tr key={p.name}><td>{p.name}</td><td>{fmt(p.margin)}</td><td>{fmt(p.slack)}</td><td>{p.prediction===+(i>1)?"right":"wrong"}</td>{soft && <td>{fmt(p.alpha)}</td>}</tr>)}</tbody></table>}
    </>}>
    <Scene lesson="support-vector-machines" onRest={game.rest} size={narrow?[360,500]:[1000,500]} label={`${width}. ${status}`}
      input={[+narrow,extra,normal,offset,mode,gap,mid,reference,+game.won,point,free || game.at===1 && !game.won ? 0 : delivery(game.at??0,game.replay).target,...rows.map(p=>p.alpha)]}>
      {([,,road,...pins])=>{
        const grip = pins[marking?5:4];
        return <g textAnchor="middle" className="is-strong ls-halo" style={{fontSize:narrow?15:20}}>
          <text x={narrow?180:500} y="37" style={{fontSize:narrow?19:25}}>{soft?"Forgiving":angle||offset?"Trial":"Road"} · {road.v>1e-9?metres(road.v):"closed"}</text>
          {pins.slice(0,4).map((p,i)=><text key={i} x={p.x+(i<2?1:-1)*(narrow?20:32)} y={p.y+(narrow&&i%2===0?11:6)}>{pegs[i]}</text>)}
          {(!locked && game.at!==1) ? <Handle x={grip.x} y={grip.y} label="Tree E" now={point} min={-3} max={4} text={`${metres(point)}. ${width}`} hit={narrow?25:36} axis="x"
            onDrag={to=>change((to.x-centre)/unit)} onStep={dx=>change(point+dx*.1)}>
            <text y={narrow?21:40} x={narrow?Math.max(37-grip.x,Math.min(323-grip.x,0)):0}>↔ E</text>
          </Handle> : <text x={grip.x} y={grip.y+20}>E</text>}
          <text x={narrow?180:500} y="470">{marking?"Mark":"E"} {metres((grip.x-centre)/unit)} · 5 m per notch</text>
        </g>;
      }}
    </Scene>
    <div className="ls-below"><div className="ls-row">
      {!locked && (game.at===1 ? turn : <>
        <button type="button" disabled={point<=-3} onClick={()=>change(point-1)}>5 m left</button>
        <button type="button" disabled={point>=4} onClick={()=>change(point+1)}>5 m right</button>
        {marking && <button type="button" className="is-main" onClick={()=>{plant(true);set({extra:stake});}}>Plant E</button>}
      </>)}
    </div><Says><p>{marking?"Move the red ring from E. The kerbs move only after planting.":status}</p></Says></div>
    {free && <More>{turn}
      <Range label="Move the road sideways" value={offset} min={-1.5} max={1.5} step={.05} format={metres} onChange={offset=>set({offset,mode:0})}/>
      <Choices label="Kind of road" options={["Hard clearance","Forgiving"]} value={mode} onChange={mode=>set({mode})}/>
      {soft && <Range label="Fine for standing in the road (C)" value={penalty} min={.05} max={2} step={.05} onChange={penalty=>set({penalty})}/>}
      <button type="button" onClick={()=>set({reference:extra})}>Mark the current kerb</button>
      <button type="button" onClick={()=>set({extra:4,angle:0,offset:0,mode:0,reference:4})}>Put everything back</button>
    </More>}
  </Lesson>;
}
