"use client";

import { Scene } from "@/viz/kit/scene/Scene";
import { useTidefall } from "@/viz/kit/Tide";
import type { ThreadMove } from "./threads";

type Slot = {value:string|number;written:boolean};
export type YardProps = {
  memory:Record<string,Slot[]>; workers:number; moves:ThreadMove[]; waiting?:Set<number>; seller?:boolean;
};

export function Yard({memory,workers,moves,waiting,seller}:YardProps) {
  const last=moves.at(-1);
  const slots=Object.entries(memory).flatMap(([name,row])=>row.map((p,i)=>({...p,name:name+"["+i+"]"})));
  const focus=slots.findIndex(p=>p.name===last?.name+"["+last?.place+"]");
  const people=Array.from({length:workers},(_,i)=>{
    const mine=moves.findLast(m=>m.thread===i);
    return waiting?.has(i) ? "Waiting" : !mine ? "Ready" : mine.kind==="barrier" ? "Go on" :
      ({read:"Read ",write:"Set ",atomic:"Now "}[mine.kind])+mine.value;
  });
  const input=[1,2,0,slots.length,workers,last?.thread ?? -1,focus,...slots.map(p=>Number(p.value))];
  return <div className="nb-page" style={{padding:0,margin:"0 auto",maxWidth:435}}>
    <Scene lesson="shared-memory" size={[360,206]} input={input}
      label={slots.map(p=>p.name+" "+p.value+(p.written?"":" old")).join(", ")+". "+people.map((p,i)=>i+" "+p).join(", ")}>
      {marks=>marks.map(({x,y,v},j)=>{
        const p=slots[j], i=j-slots.length;
        return <g key={j} transform={`translate(${x} ${y})`} textAnchor="middle" style={{fontSize:13,fill:"#22291f"}}>
          <text y={p?-8:-2} style={{fontSize:12}}>{p ? p.name : (seller?"Seller ":"Worker ")+i}</text>
          <text className="is-strong" y={p?14:13} style={{fontSize:p?16:13}}>{p ? (p.written?"":"old ")+v : people[i]}</text>
        </g>;
      })}
    </Scene>
  </div>;
}

export function Queue({lines,block,types}:{lines:number;block:number;types:number}) {
  if (!useTidefall()) return null;
  const blocks=lines/block;
  return <span style={{display:"block",marginTop:8}}>
    One mark per {types} updates. Each group sends {block/types} marks if it writes once per line, just one if it sends subtotals.
    <span aria-hidden="true" style={{display:"grid",gridTemplateColumns:"repeat(25,1fr)",gap:2,marginBlock:8}}>
      {Array.from({length:block/types},(_,i)=><i key={i} style={{height:4,background:i===0?"#913419":"#246256"}}/>)}
    </span>
    {blocks.toLocaleString("en-GB")} groups × {types} subtotals = {(types*blocks).toLocaleString("en-GB")} updates.
  </span>;
}
