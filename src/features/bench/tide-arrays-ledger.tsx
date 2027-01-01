"use client";

import { useState } from "react";
import { useTidefall } from "@/viz/kit/Tide";
import { growth, type GrowthRule } from "./array-growth";
import { series } from "./arrays";
import { letters } from "./array-blocks";
import { number } from "./parts";
import { watch } from "./watch";

const strip = {display:"flex",border:"1px solid #695131",background:"#f9edd1",borderRadius:4,overflow:"hidden"} as const;
function Capacity({n,max,value}:{n:number;max:number;value:number}) {
  return <span aria-hidden="true" style={{...strip,width:100*value/max+"%",height:14,marginBlock:6}}>
    <span style={{width:100*n/value+"%",background:"#226553"}} />
  </span>;
}

export function useWatch() {
  const tide = useTidefall();
  return !tide ? watch : {...watch, note:watch.note+" Each strip shows the whole row at the same scale. Green places hold readings.",
    ways:watch.ways.map((way,i) => ({...way,facts:(n:number) => {
      const capacities = (["+100","×2","×3"] as const).map(rule => growth(n,rule).capacity);
      return [...way.facts(n),<Capacity key={i} n={n} value={capacities[i]} max={Math.max(...capacities)}/>,number(capacities[i])+" slots"];
    }}))};
}

export function Expected({lookup,step}:{lookup:boolean;step:number}) {
  if (!useTidefall()) return null;
  const n = lookup ? series.length : step < 2 ? 2 : step < 4 ? 4 : 8;
  return <div>Expected row after {lookup ? "reading minute "+(step+1) : "adding "+letters[step]}
    <div style={{...strip,marginBlock:8}}>
      {Array.from({length:n},(_,i) => <span key={i} style={{flex:1,textAlign:"center",borderRight:i===n-1 ? "" : "1px solid #695131",background:step===i ? "#f5bd4a" : "",color:"#302713"}}>
        <b>{lookup ? series[i] : i<=step ? letters[i] : "·"}</b><br/><small>{i}</small>
      </span>)}
    </div>
  </div>;
}

export function Carry({rule,max,at,onChange}:{rule:GrowthRule;max:number;at?:number;onChange?:(n:number)=>void}) {
  const [local,change] = useState(max);
  const n = at ?? local;
  const now = growth(n,rule), old = growth(n-1,rule);
  const cost = now.copies-old.copies;
  return <div>
    <label>Inspect append <b>{number(n)}</b>
      <input style={{display:"block",width:"100%",minHeight:44,accentColor:"#256457"}} type="range" min={1} max={max} value={n} onChange={e => (onChange ?? change)(e.target.valueAsNumber)} />
    </label>
    <Capacity n={n} value={now.capacity} max={now.capacity}/>
    <div className="bn-controls">
      <button type="button" className="bk-btn is-small" disabled={n===1} onClick={() => (onChange ?? change)(n-1)}>−1</button>
      <button type="button" className="bk-btn is-small" disabled={n===max} onClick={() => (onChange ?? change)(n+1)}>+1</button>
      <button type="button" className="bk-btn is-small" disabled={now.capacity>=max} onClick={() => (onChange ?? change)(now.capacity+1)}>Next resize</button>
    </div>
    <p role="status">{number(n)} of {number(now.capacity)} slots full. {cost ? number(cost)+" copied into a longer row" : "No copy needed"}. Total {number(now.copies)} copies.</p>
  </div>;
}
