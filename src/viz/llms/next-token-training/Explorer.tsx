"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { tokenLoss, tokensForBudget } from "./experiment";

const f = (x:number|null) => x===null?"no target":x.toFixed(3);
const input = ["A","B","C","PAD","PAD"];
const targets = ["B","C","EOS","—","—"];
const settings = { b:[.5,.01,1,.01],c:[.5,.01,1,.01],end:[.25,.01,1,.01],selected:[1,0,2,1],
  pad:[0,0,1,1],masked:[0,0,1,1],shift:[1,0,1,1],size:[2,1,10,.5]} as const;

export default function Explorer() {
  const {state:s,set,reset} = useExperiment(settings,[{}, {c:.25,pad:1}]);
  const keys = ["b","c","end"] as const;
  const key = keys[s.selected];
  const labels = input.slice(0,4+s.pad);
  const mask = labels.map((_,i)=>!s.masked && i<3);
  const probabilities = [s.b,s.c,s.end,0,0];
  const live = tokenLoss(probabilities,mask);
  const base = tokenLoss([.5,.5,.25,0,0],mask);
  const change = live.sum-base.sum;
  return <Notebook question="How much does one less likely next token add to the mean loss?" reset={reset}
    controls={<>
      <Range label={`Change the chance of ${targets[s.selected]} after ${input.slice(0,s.selected+1).join("")}`} min={.01} max={1} step={.01}
        value={s[key]} format={p=>p.toFixed(2)} onChange={p=>set({[key]:p})}/>
      <div className="nb-row">
        <button onClick={()=>set({[key]:.25})}>Set to ¼</button>
        <button onClick={()=>set({[key]:.5})}>Set to ½</button>
      </div>
      <Choices label="Inspect a prediction" options={["A → B","AB → C","ABC → EOS"]} value={s.selected} onChange={selected=>set({selected})}/>
      <div className="nb-row">
        <button aria-pressed={!!s.pad} onClick={()=>set({pad:1-s.pad})}>Extra padding</button>
        <button aria-pressed={!!s.masked} onClick={()=>set({masked:1-s.masked})}>Ignore all targets</button>
      </div>
      <details><summary>Compare models at fixed compute</summary>
        <Range label="Parameters (billions)" value={s.size} min={1} max={10} step={.5} onChange={size=>set({size})}/>
        <p>At 120 × 10¹⁸ floating-point operations, C ≈ 6ND allows {f(tokensForBudget(s.size))} billion training tokens. This dense training estimate says how much data fits, without predicting quality or changing the example.</p>
      </details>
    </>}
    reading={live.mean===null?<p>No target. Neither mean loss nor perplexity is defined.</p>:<p>{f(live.sum)} ÷ {live.count} = {f(live.mean)} nats per target. Perplexity = {f(live.perplexity)}. The selected target gets {f(s[key])} probability and all other tokens share {f(1-s[key])}.</p>}
    working={<>
      <p>The supplied prefix stops at the input token. Teacher forcing gives each position its actual earlier tokens. Slide the label sequence one place left to align predictions. EOS ends the text and counts as a target. PAD only fills space.</p>
      <p>Sum −ln p for each active next token, divide by the number of active labels, then exponentiate that mean to get perplexity. Here the remaining probability is split equally across the other three symbols in A, B, C, EOS.</p>
      <p>For one halved probability, −ln(p/2) + ln(p) = ln 2. With three valid predictions the mean increases by ln 2 / 3 ≈ 0.231 nats.</p>
    </>}>
    <div className="nb-stack">
      <div className="nb-row"><strong>Input and target alignment</strong><button onClick={()=>set({shift:1-s.shift})}>{s.shift?"Show original sequence":"Shift labels left"}</button></div>
      <div style={{display:"grid",gridTemplateColumns:`repeat(${labels.length}, minmax(0,1fr))`,gap:4,textAlign:"center"}}>
        {labels.map((name,i)=><div key={i} style={{borderTop:"1px solid #806f5d",background:i===s.selected?"#efd5a5":undefined,paddingBlock:6}}>
          <strong>{name}</strong>
          <div>{s.shift?(mask[i]?"↓":"×"):"·"}</div>
          <div>{s.shift?targets[i]:[...input.slice(0,3),"EOS","PAD"][i]}</div>
          {!!s.shift && <div style={{borderTop:mask[i]?"3px solid #315b50":"3px dotted #a8998a",marginTop:6,paddingTop:6}}>{mask[i]?probabilities[i].toFixed(2):"skip"}</div>}
        </div>)}
      </div>
      <p>{s.shift?"Each arrow links a prefix to its next token. Solid lines count toward the mean.":"The lower row shows the unshifted text. The loss below always uses next-token alignment."}</p>
      <strong>Loss per prediction · nats</strong>
      {live.terms.slice(0,3).map((v,i)=><div key={i} style={{display:"grid",gridTemplateColumns:"4em 1fr 3em",alignItems:"center",gap:8}}>
        <span>{input[i]} → {targets[i]}</span>
        <svg viewBox="0 0 250 24" role="img" aria-label={`Original ${f(base.terms[i])}, now ${f(v)}`}>
          <path d="M0 12h250" stroke="#b7a694"/>
          {v!==null && <><path d={`M0 12h${v*53}`} stroke={i===s.selected?"#9a4328":"#335b51"} strokeWidth="12"/>
            <path d={`M${base.terms[i]!*53} 0v24`} stroke="#382e27" strokeWidth="3"/></>}
        </svg>
        <span>{v===null?"skip":f(v)}</span>
      </div>)}
      <p>Ticks show the original losses. {live.count>0 && <>Change in total {f(change)} ÷ {live.count} = <strong>{f(change/live.count)} nats per target</strong>.</>}</p>
    </div>
  </Notebook>;
}
