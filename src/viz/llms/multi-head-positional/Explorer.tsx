"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { head } from "./experiment";

const settings = {shift:[0,0,8,1],gap:[0,0,6,1],rope:[1,0,1,1],projection:[0,0,1,1],
  pinned:[0,0,1,1],oldShift:[0,0,8,1],oldGap:[0,0,6,1],oldRope:[1,0,1,1],oldProjection:[0,0,1,1]} as const;
const f = (n: number) => n.toFixed(3);
type Head = ReturnType<typeof head>;

function Dial({current, previous, id}: {current: Head; previous: Head; id: number}) {
  const q = current.q, k = current.keys[1];
  const end = (p:number[], r:number) => [83+p[0]*r,83-p[1]*r];
  const [x,y] = end(q,56), [u,v] = end(k,42);
  const [a,b] = end(previous.keys[1],42);
  return <g transform={`translate(${id*180+7} 0)`}>
    <text x="83" y="17" textAnchor="middle" fontWeight="600">Head {id+1} · {id?"π":"π/2"} rad</text>
    <circle cx="83" cy="83" r="56" stroke="#927c68" fill="#fff9ed80"/>
    <path d="M27 83h112M83 27v112" stroke="#c9bba9"/>
    <path d={`M83 83L${a} ${b}`} stroke="#78695d" strokeWidth="6" strokeDasharray="3 4"/>
    <path d={`M83 83L${x} ${y}`} stroke="#335b51" strokeWidth="4"/>
    <circle cx={x} cy={y} r="5" fill="#335b51"/>
    <path d={`M83 83L${u} ${v}`} stroke="#a04328" strokeWidth="3"/>
    <path d={`M${u-6} ${v}l6 -6 6 6 -6 6Z`} fill="#a04328"/>
    <text x="83" y="162" textAnchor="middle">{current.turns*90}° · dot {current.dots[1]}</text>
  </g>;
}

export default function Explorer() {
  const {state:s,set,reset} = useExperiment(settings,[{}, {gap:1,projection:1}]);
  const heads = [0,1].map(i=>head(i,s.shift,s.gap,s.rope,s.projection));
  const before = [0,1].map(i=>head(i,s.oldShift,s.oldGap,s.oldRope,s.oldProjection));
  const [h1,h2] = heads;
  return <Notebook question="Does shifting every position change where either head looks?" reset={reset}
    controls={<>
      <Range label="Shift every position" value={s.shift} min={0} max={8} step={1} onChange={shift=>set({shift})}/>
      <Range label="Move only key B away from query A" value={s.gap} min={0} max={6} step={1} onChange={gap=>set({gap})}/>
      <div className="nb-row"><button onClick={()=>set({pinned:1,oldShift:s.shift,oldGap:s.gap,oldRope:s.rope,oldProjection:s.projection})}>Pin both heads</button>
        <button aria-pressed={!!s.rope} onClick={()=>set({rope:1-s.rope})}>Position rotation {s.rope?"on":"off"}</button></div>
      <Choices label="Key projection in head 2" options={["Identity","Quarter turn"]} value={s.projection} onChange={projection=>set({projection})}/>
      <p>Positions A, B, C, D = ({h1.positions.join(", ")}). B can share a position with another key. All four remain allowed.</p>
    </>}
    reading={<p>For B, the two weights are {f(h1.weights[1])} and {f(h2.weights[1])}. The heads return ({f(h1.output)}, {f(h2.output)}). Mixing them equally gives {f((h1.output+h2.output)/2)}.</p>}
    working={<>
      <p>Query A = (1,0). Keys before projection are (1,0), (1,0), (0,1), (−1,0). The optional second projection maps (x,y) to (−y,x). RoPE rotates a vector at position m by mω, with ω = π/2 or π radians per position. This is a rotation of the query and key, distinct from adding a position vector.</p>
      {heads.map((h,i)=><div key={i}>
        <strong>Head {i+1} · query ({h.q.join(", ")})</strong>
        <table><thead><tr><th>Key</th><th>Rotated</th><th>Dot</th><th>Dot / √2</th><th>Weight</th></tr></thead>
          <tbody>{h.keys.map((key,j)=><tr key={j}><th>{"ABCD"[j]}</th><td>({key.join(", ")})</td><td>{h.dots[j]}</td><td>{f(h.logits[j])}</td><td>{f(h.weights[j])}</td></tr>)}</tbody>
        </table>
      </div>)}
      <p>Exponentiate each scaled dot and divide by its head’s sum. Multiply the four weights by values (1, 2, −1, 0) and sum. Concatenate the two scalar results and multiply by the column (½, ½). All projections and values here are hand-set.</p>
    </>}>
    <div className="nb-stack">
      <svg viewBox="0 0 360 172" style={{maxWidth:490, marginInline:"auto"}} role="img" aria-label={`Angles from A to B in degrees: ${heads.map(h=>h.turns*90).join(" and ")}`}>
        {heads.map((h,i)=><Dial key={i} current={h} previous={before[i]} id={i}/>)}
      </svg>
      <div className="nb-row"><span>● Query A</span><span>◆ Key B</span><span>┄ {s.pinned?"Pinned":"Initial"} B</span></div>
      <table><thead><tr><th style={{width:"18%"}}>Key</th><th>Head 1</th><th>Head 2</th></tr></thead><tbody>
        {["A","B","C","D"].map((token,j)=><tr key={j}><th>{token}</th>
          {heads.map((h,i)=><td key={i} style={{background:j===1?"#f4dfba":undefined}}>
            <svg viewBox="0 0 120 13" aria-hidden="true">
              <path d="M0 7h120" stroke="#ad9e8b"/>
              <path d={`M0 7H${120*h.weights[j]}`} stroke={j===1?"#a04328":"#335b51"} strokeWidth="7"/>
              <path d={`M${120*before[i].weights[j]} 0v13`} stroke="#382e27" strokeWidth="2"/>
            </svg>
            <small>{f(before[i].weights[j])} → {f(h.weights[j])}</small>
          </td>)}</tr>)}
        <tr><th>Σ exp</th>{heads.map((h,i)=><td key={i}>{f(h.sum)}</td>)}</tr>
      </tbody></table>
    </div>
  </Notebook>;
}
