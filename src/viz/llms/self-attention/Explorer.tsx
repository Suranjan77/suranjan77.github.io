"use client";

import { useRef, type PointerEvent } from "react";
import { bounded, Embed, useHydrated, useView } from "@/viz/kit/Pilot";
import { attention, decode, keys, queries, values, words, type Pair } from "./experiment";
import "./attention.css";

const colors = ["#a34326","#206458","#685484","#836006"];
const fmt = (n:number) => (Math.abs(n)<1e-12 ? "0" : Math.abs(n)<0.001 ? n.toPrecision(2) : Number(n.toFixed(3)).toString()).replace("-","−");
const pair = (v:Pair) => "(" + v.map(fmt).join(", ") + ")";
const x = (num:number)=>210+42*num;
const y = (num:number)=>210-42*num;
function parse(p:URLSearchParams) {
  const index = (key:string,n:number)=>Math.round(bounded(p.get(key),n,0,3));
  return { query:index("query",1), token:index("token",0),
    causal:p.has("causal") ? p.get("causal")==="true" : p.get("step")!=="2",
    k:decode(p.get("k"),keys).flat().join(","), v:decode(p.get("v"),values).flat().join(","),
    pin:p.get("pin")?.split(",").length===6 ? p.get("pin")! : "" };
}
export default function Explorer(){
  const hydrated = useHydrated();
  const [view,set] = useView(parse);
  const {token,query,causal,pin} = view;
  const k=decode(view.k,keys), v=decode(view.v,values);
  const {weights,logits,path,output}=attention(query,causal,k,v);
  const saved=pin.split(",").map(Number);
  const pinned=!!pin && saved.every((n,i)=>Number.isFinite(n) && Math.abs(n)<=(i<2?4:1));
  const drag=useRef<number|null>(null);
  function update(which:"k"|"v",j:number,next:Pair){
    const rows = (which==="k"?k:v).slice();
    rows[j]=next;
    set({[which]:rows.flat().join(","),token:j});
  }
  function move(e:PointerEvent<SVGSVGElement>){
    if(drag.current===null)return;
    const svg=e.currentTarget;
    const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
    const snap=(n:number)=>Math.max(-4,Math.min(4,Math.round(n/4.2)/10));
    update("v",drag.current,[snap(pt.x-210),snap(210-pt.y)]);
  }
  function editor(which:"k"|"v",axis:0|1){
    const a=(which==="k"?k:v)[token];
    const label=(which==="k"?"Key":"Value")+(axis?" y":" x");
    return <label className="att-axis">{label}
      <input type="range" min="-4" max="4" step="0.1" aria-label={label} value={a[axis]}
        onChange={e=>{const b:Pair=[...a];b[axis]=+e.target.value;update(which,token,b)}}/>
      <b>{fmt(a[axis])}</b></label>;
  }
  return <div className="lab att" data-scene-ready={hydrated ? "true" : undefined}>
    <p className="grad-question">Can you move the output without changing which words get attention?</p>
    <div className="lab-tools" role="group" aria-label="Query token">Query
      {words.map((name,j)=><button key={name} aria-pressed={query===j} onClick={()=>set({query:j})}>{name}</button>)}
      <button aria-pressed={causal} onClick={()=>set({causal:!causal})}>Causal mask</button>
      <button onClick={()=>set(parse(new URLSearchParams()))}>Reset</button>
    </div>
    <div className="lab-grid">
      <figure>
        <div className="att-strip" aria-label={weights.map((w,i)=>words[i]+" "+fmt(w)).join(", ")} role="img">
          {weights.map((w,j)=><span key={j} style={{width:w*100+"%",background:colors[j]}}>{w>.22 ? words[j]+" "+fmt(100*w)+"%" : w>.12 ? j+1 : ""}</span>)}
        </div>
        <svg viewBox="0 0 420 420" className="lab-diagram" role="img" aria-label={`Drag a value. Output ${pair(output)}`}
          onPointerMove={move} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}>
          {[-4,-3,-2,-1,0,1,2,3,4].map(n=><g key={n}>
            <path d={`M42 ${y(n)}H378 M${x(n)} 42V378`} stroke={n?"#baa88f":"#775f47"} strokeWidth={n?.6:1.3}/>
            {n%2===0 && <><text x={x(n)} y={402} textAnchor="middle">{n}</text><text x={24} y={y(n)+5} textAnchor="end">{n}</text></>}
          </g>)}
          {v.map(([a,b],j)=><line key={j} x1={x(a)} y1={y(b)} x2={x(output[0])} y2={y(output[1])} stroke={colors[j]} strokeDasharray="5 4" opacity={weights[j]?1:0}/>)}
          {weights.map((w,j)=><g key={j}>
            <line strokeLinecap="round" x1={x(path[j][0])} y1={y(path[j][1])} x2={x(path[j+1][0])} y2={y(path[j+1][1])} stroke={colors[j]} strokeWidth={j===token ? 7 : 4}/>
            {w>0 && <circle cx={x(path[j][0])} cy={y(path[j][1])} r="3" fill="#382e27"/>}
          </g>)}
          {pinned && <circle cx={x(saved[0])} cy={y(saved[1])} r="13" fill="none" stroke="#382e27" strokeDasharray="3 3" strokeWidth="2"/>}
          {v.map(([a,b],j)=><g key={j} transform={`translate(${x(a)} ${y(b)})`} className="att-handle"
            onPointerDown={e=>{drag.current=j;e.currentTarget.setPointerCapture(e.pointerId);set({token:j})}}>
            <circle r="23" fill="transparent"/>
            <circle r={j===token?16:12} fill={weights[j]?colors[j]:"#fff9ea"} stroke={colors[j]} strokeWidth="2"/>
            <text textAnchor="middle" y="5" fill={weights[j]?"white":colors[j]}>{j+1}</text>
          </g>)}
          <g transform={`translate(${x(output[0])} ${y(output[1])})`} pointerEvents="none">
            <path d="M0 -8L8 0L0 8L-8 0Z" fill="#302620" stroke="#fff9ea" strokeWidth="2"/>
          </g>
        </svg>
        <figcaption>Drag a numbered value. Solid steps add weighted values from the origin to ◆. Hollow points are masked.</figcaption>
      </figure>
      <section>
        <div className="lab-controls" role="group" aria-label="Edit a source">
          {words.map((word,j)=><button key={j} style={{borderBottom:"4px solid "+colors[j]}} aria-pressed={token===j} onClick={()=>set({token:j})}>{j+1} {word}</button>)}
        </div>
        <div role="status" className="lab-reading">
          <h2>◆ Output {pair(output)}</h2>
          {weights[token]===0 ? <p>{words[token]} is masked. Its key and value have no effect on this query.</p> :
          <p><b>{words[token]}</b> contributes {fmt(weights[token])} × {pair(v[token])} ≈ <strong>{pair([weights[token]*v[token][0],weights[token]*v[token][1]])}</strong></p>}
          {pinned && <p>Dashed copy · {pair([saved[0],saved[1]])} · weight {fmt(saved[token+2])}</p>}
        </div>
        <div className="att-value">
          <h2>Move this value</h2>
          <small>Moving {words[token]} by 1 moves ◆ by {fmt(weights[token])} on the same axis.</small>
          {editor("v",0)}{editor("v",1)}
        </div>
        <h2>Change its weight</h2>
        <small>Query {pair(queries[query])} · key {pair(k[token])} · score {weights[token] ? "≈ "+fmt(logits[token]) : "masked"}</small>
        {editor("k",0)}{editor("k",1)}
        <div className="lab-row">
          <button onClick={()=>set({pin:pinned?"":[...output,...weights].join(",")})}>{pinned?"Remove copy":"Pin output"}</button>
          <button onClick={()=>set({...parse(new URLSearchParams()),pin,k:[1+Math.SQRT2*Math.log(3),0,...keys.slice(1).flat()].join(",")})}>Try 3 : 1</button>
        </div>
      </section>
    </div>
    <p className="att-note">The 3 : 1 preset starts from equal shares and raises Rain’s score by ln 3. Its weight becomes ¾ while the values stay at their starting positions.</p>
    <details className="grad-reference"><summary>Trace the weighted sum</summary>
      <p>For each allowed key, z = q · k / √2. Divide exp(z) by the sum of all allowed exponentials. These weights sum to one. The output is Σ αⱼvⱼ. Values and keys are edited independently in this toy example. Changing an embedding in a model can affect all three arrays.</p>
      <div className="lab-scroll"><table><thead><tr>{["Token","Query","Key","Score","Weight","Value","Weighted step"].map(s=><th key={s}>{s}</th>)}</tr></thead>
      <tbody>{words.map((word,j)=><tr key={word}><th>{word}</th><td>{pair(queries[j])}</td><td>{pair(k[j])}</td><td>{weights[j]?fmt(logits[j]):"masked"}</td><td>{fmt(weights[j])}</td><td>{pair(v[j])}</td><td>{pair([weights[j]*v[j][0],weights[j]*v[j][1]])}</td></tr>)}</tbody></table></div>
    </details>
    <details className="grad-reference"><summary>All queries and their weights</summary>
      <p>Each row is normalised separately. A causal mask excludes future tokens. These synthetic weights illustrate routing within one head.</p>
      <div className="lab-scroll"><table><thead><tr><th>Query</th>{words.map(w=><th key={w}>{w}</th>)}</tr></thead>
      <tbody>{words.map((word,i)=><tr key={word}><th>{word}</th>{attention(i,causal,k,v).weights.map((a,j)=><td key={j}>{fmt(a)}</td>)}</tr>)}</tbody></table></div>
    </details>
    <Embed title="Self-attention"/>
  </div>;
}
