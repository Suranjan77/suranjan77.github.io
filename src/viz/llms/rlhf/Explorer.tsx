"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { optimum, policyReward, redistribute, reference } from "./experiment";

const spec = {a:[.8,0,1,.01],share:[.6,0,1,.01],beta:[1,0,4,.05],reward:[1,-1,2,.1],pair:[0,0,1,1],
  adopted:[0,0,1,1],oldBeta:[1,0,4,.05],oldReward:[1,-1,2,.1]} as const;
const f = (v:number) => v!==0 && Math.abs(v)<.0005 ? v.toExponential(1) : v.toFixed(3);
const letters = ["A","B","C"];

function Strip({values,name}:{values:number[];name:string}) {
  return <div>
    <div className="nb-row"><strong>{name}</strong>{values.map((p,i)=><span key={i}>{letters[i]} {f(p)}</span>)}</div>
    <svg viewBox="0 0 360 16" aria-hidden="true">{values.map((p,i)=>
      <rect key={i} x={360*values.slice(0,i).reduce((a,b)=>a+b,0)} y="1" width={360*p} height="14" stroke="#382e27" fill={["#d88566","#b6cbbb","#e9d39f"][i]}/>)}</svg>
  </div>;
}

export default function Explorer() {
  const {state:s,set,reset} = useExperiment(spec,[{}, {beta:2}]);
  const rewards = [s.reward,0,0];
  const manual = s.adopted ? optimum([s.oldReward,0,0],s.oldBeta) : redistribute(s.a,s.share);
  const best = optimum(rewards,s.beta);
  const ref = policyReward(reference,rewards,s.beta);
  const now = policyReward(manual,rewards,s.beta);
  const gain = now.expected-ref.expected, cost = s.beta*now.kl, net = gain-cost;
  const bound = Math.max(1,Math.ceil(Math.max(Math.abs(net),Math.abs(gain))));
  const x = (n:number) => 226+109*n/bound;
  const preferred = s.pair===0 ? "A":"B";
  const bShare = manual[1]+manual[2] ? manual[1]/(manual[1]+manual[2]) : s.share;
  return <Notebook question="When does a higher reward make the policy worse overall?" reset={reset}
    controls={<>
      <Range label="Penalty β · reward per nat" value={s.beta} min={0} max={4} step={.05} onChange={beta=>set({beta})}/>
      <div className="nb-row">
        <button aria-pressed={s.beta===1} onClick={()=>set({beta:1})}>β = 1</button>
        <button aria-pressed={s.beta===2} onClick={()=>set({beta:2})}>β = 2</button>
        <span>Same reference and candidate</span>
      </div>
      <Range label="Move mass to reply A" value={s.adopted?Math.round(manual[0]*100)/100:s.a} min={0} max={1} step={.01}
        onChange={a=>set({a,share:bShare,adopted:0})}/>
      <Range label="B’s share of what remains" value={s.adopted?Math.round(bShare*100)/100:s.share} min={0} max={1} step={.01}
        onChange={share=>set({share,a:manual[0],adopted:0})}/>
      <div className="nb-row">
        <button onClick={()=>set({a:.5,share:.6,adopted:0})}>Restore reference</button>
        <button onClick={()=>set({adopted:1,oldBeta:s.beta,oldReward:s.reward})}>Use current optimum</button>
      </div>
      {s.adopted===1 && <p>The copied policy stays fixed as β changes. Editing its shares rounds them to hundredths.</p>}
      <Range label="Reward for A · B and C score 0" value={s.reward} min={-1} max={2} step={.1} onChange={reward=>set({reward})}/>
      <Choices label="Inspect the predicted preference" options={["A over B","B over A"]} value={s.pair} onChange={pair=>set({pair})}/>
      <p>Probability of preferring {preferred} = {f(1/(1+Math.exp(s.pair?s.reward:-s.reward)))}.</p>
    </>}
    reading={<p>Expected reward {f(now.expected)}. KL {f(now.kl)} nats. Objective {f(now.objective)} versus {f(ref.objective)} for the reference. {s.beta===0 ? "Any mixture of "+letters.filter((_,i)=>rewards[i]===Math.max(...rewards)).join(", ")+" maximises reward." : "Optimal objective "+f(policyReward(best,rewards,s.beta).objective)+"."}</p>}
    working={<>
      <table><thead><tr><th>Reply</th><th>Reward</th><th>π × reward</th><th>π ln(π / ref)</th></tr></thead>
        <tbody>{manual.map((p,i)=><tr key={i}><th>{letters[i]}</th><td>{rewards[i]}</td><td>{f(p*rewards[i])}</td><td>{f(now.terms[i])}</td></tr>)}</tbody>
      </table>
      <p>Zero mass contributes zero. Subtract β times total divergence from expected reward. At positive β, multiply each reference mass by exp((reward − maximum reward)/β) and divide by their sum. With β = 0 the display keeps reference proportions among tied winners.</p>
      <p>Pairwise preference is 1 / (1 + exp(−(r₁ − r₂))). This finite example solves a distribution directly. It omits policy training, sampling error and PPO updates.</p>
    </>}>
    <div className="nb-stack">
      <p>Reward for A = {s.reward}. B and C each score 0.</p>
      <Strip name="Reference" values={reference}/><Strip name="Candidate" values={manual}/><Strip name="Optimum" values={best}/>
      <svg viewBox="0 0 360 181" role="img" aria-label={`Gain ${f(gain)} minus penalty ${f(cost)} gives ${f(net)} reward units over reference`}>
        <path d="M226 10v145M117 155h218" stroke="#6c5847"/>
        {[[0,gain],[gain,net],[0,net]].map(([a,b],i)=><g key={i} transform={`translate(0 ${i*49})`}>
          <text x="0" y="21">{["Reward gain","−β × KL","Net change"][i]}</text>
          <text x="0" y="41" fontWeight="600">{f([gain,-cost,net][i])}</text>
          <path d={`M${x(a)} 35H${x(b)}`} stroke={i===1?"#9a4328":"#315b50"} strokeWidth="9"/>
          <circle cx={x(b)} cy="35" r="4" fill="#382e27"/>
          {i!==2 && <path d={`M${x(b)} 39v40`} stroke="#6c5847" strokeDasharray="2 3"/>}
        </g>)}
        <text x="117" y="175" textAnchor="middle">−{bound}</text><text x="226" y="175" textAnchor="middle">0</text><text x="335" y="175" textAnchor="middle">+{bound}</text>
      </svg>
      <details><summary>When a reward favours verbosity</summary>
        <p>Prompt · “Give just the result of 2 + 2.”</p>
        <p>A · “The sum of two plus two is four.”<br/>B · “4”<br/>C · “5”</p>
        <p>The held-out reviewer prefers B for following the instruction. {s.reward>0?"The example reward favours the longer A. Increasing its probability can therefore reduce agreement.":"Give A positive reward to see how a proxy can favour length over following instructions."}</p>
      </details>
    </div>
  </Notebook>;
}
