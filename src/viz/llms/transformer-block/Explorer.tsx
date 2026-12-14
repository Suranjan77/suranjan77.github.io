"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { block, inputs } from "./experiment";

const f = (x:number) => Math.abs(x)<1e-12 ? "0" : Math.abs(x)<.005 ? x.toExponential(1) : String(Number(x.toFixed(3)));
const stages = [["x","Input X"],["update","+ Attention"],["u","First sum U"],["norm","MLP input"],["correction","+ MLP"],["y","Output Y"]] as const;
const names = ["A","B","C"];
export default function Explorer() {
  const {state:s,set,reset} = useExperiment({
    source:[2,0,2,1], row:[0,0,2,1], delta:[0,-2,2,.1], causal:[1,0,1,1], att:[1,0,1,1], mlp:[1,0,1,1],
  },[{}, {causal:0,delta:1}]);
  const trace = (d:number) => block(s.source,d,!!s.causal,!!s.att,!!s.mlp);
  const base = trace(0), live = trace(s.delta), row = live[s.row];
  function changed(i:number, key:"x"|"u"|"y") {
    return live[i][key].some((n,j)=>Math.abs(n-base[i][key][j])>1e-12);
  }
  const affected = names.filter((_,i)=>changed(i,"y"));
  return <Notebook question="Can a change to the last token reach the first one?" reset={reset}
    controls={<>
      <div className="nb-row"><button aria-pressed={!!s.att} onClick={()=>set({att:1-s.att})}>Attention {s.att?"on":"off"}</button>
        <button aria-pressed={!!s.mlp} onClick={()=>set({mlp:1-s.mlp})}>MLP {s.mlp?"on":"off"}</button></div>
      <Choices label="Edit token" options={names} value={s.source} onChange={source=>set({source})}/>
      <Choices label="Inspect row" options={names} value={s.row} onChange={row=>set({row})}/>
    </>}
    reading={<p>{affected.length ? "Output changed for "+affected.join(", ")+".":"All outputs match the original."} {s.att ? s.causal ? "Each row can read only itself and earlier tokens." : "Every row can read every token." : "With attention off, each row uses only its own features."} The MLP works on one row at a time.</p>}
    working={<>
      <p>For each four-feature row subtract its mean, then divide by √(variance + 0.00001), using population variance. The two heads use the first and last pair of normalised features respectively as query, key and value. Each uses softmax of allowed dot products divided by √2. Concatenation restores four features with identity output projection.</p>
      <table><caption>3 × 4 input matrix</caption><tbody>{inputs.map((_,i)=><tr key={i}><th>{names[i]}</th>{live[i].x.map((v,j)=><td key={j}>{f(v)}</td>)}</tr>)}</tbody></table>
      {s.att ? <table><caption>Attention weights for {names[s.row]}</caption><thead><tr><th>Head</th>{names.map(n=><th key={n}>{n}</th>)}</tr></thead>
        <tbody>{row.weights.map((weights,i)=><tr key={i}><th>{i+1}</th>{weights.map((v,j)=><td key={j}>{f(v)}</td>)}</tr>)}</tbody></table> : <p>The attention update is zero.</p>}
      <p>For normalised U = (a,b,c,d), use h = ReLU(a − b, c − d) = ({row.h.map(f).join(", ")}). The shared output map returns (h₂, h₁, −h₁, −h₂) / 2. A bypass sets its correction to zero. The weights are fixed, with no bias or dropout.</p>
    </>}>
    <div className="nb-stack">
      <table><caption>Change from original input · same branches and mask</caption>
        <thead><tr><th>Token</th><th>Input</th><th>First sum</th><th>Output</th></tr></thead>
        <tbody>{names.map((n,i)=><tr key={n}><th>{n}</th>{(["x","u","y"] as const).map(key=>
          <td key={key} style={{background:changed(i,key)?"#efd0a8":undefined}}>{changed(i,key)?"◆ changed":"—"}</td>)}</tr>)}</tbody>
      </table>
      <Range label={`Change ${names[s.source]}’s first feature`} value={s.delta} min={-2} max={2} step={.1} onChange={delta=>set({delta})}/>
      <div className="nb-row"><button onClick={()=>set({delta:1})}>Add one to the original</button>
        <button onClick={()=>set({delta:0})}>Restore input</button></div>
      <Choices label="Attention mask" options={["All tokens","Causal"]} value={s.causal} onChange={causal=>set({causal})}/>
      <strong>Row {names[s.row]} · signed features</strong>
      <table><thead><tr><th>Stage</th>{[1,2,3,4].map(n=><th key={n} style={{width:"17%"}}>{n}</th>)}</tr></thead>
        <tbody>{stages.map(([key,label])=><tr key={key} style={{background:key==="u"||key==="y"?"#fff9edaa":undefined}}><th>{label}</th>
          {row[key].map((v,j)=>{
            const old = base[s.row][key][j];
            return <td key={j}>
              <svg viewBox="0 0 80 20" aria-hidden="true">
                <path d="M40 0v20" stroke="#786554"/>
                <path d={`M40 10h${v*6}`} stroke={v<0?"#9a452e":"#335f55"} strokeWidth="8"/>
                <path d={`M${40+old*6} 1v18`} stroke="#382e27" strokeWidth="2"/>
              </svg>
              {f(v)}
            </td>;
          })}</tr>)}</tbody>
      </table>
      <p>Thin centre line = zero. Dark tick = original value. Each bar uses the same scale. The second correction adds to U.</p>
    </div>
  </Notebook>;
}
