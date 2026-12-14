"use client";

import { Choices, Notebook, Range } from "@/viz/kit/Notebook";
import { useView } from "@/viz/kit/useView";
import { editExperiment, readExperiment } from "@/viz/kit/experimentState";
import { sample, contexts, nextDraw, spec, words, type Settings } from "./experiment";

const keys = Object.keys(spec) as (keyof Settings)[];
const initial = readExperiment(spec, [], new URLSearchParams());
function read(params: URLSearchParams) {
  const values = new URLSearchParams();
  for (const key of keys) if (params.has(key)) values.set("v."+key,params.get(key)!);
  const past = (params.get("past")??"").split("|").slice(0,8).filter(chunk => {
    const nums = chunk.split(",");
    return nums.length===keys.length && nums.every(n=>n.length>0 && n.length<12 && Number.isFinite(Number(n)));
  }).join("|");
  if (params.has("step")) values.set("step",params.get("step")!);
  return {...readExperiment(spec,[{}, {p:.75}],values),past};
}
function unpack(chunk:string) {
  const values = chunk.split(",").map(Number);
  return editExperiment(spec,initial,Object.fromEntries(keys.map((key,i)=>[key,values[i]])));
}
const f = (v:number) => v>0 && v<.0005 ? "<0.001" : v.toFixed(3);
const palette = ["#e0b77d","#b8c8b6","#e09a81","#c8b7d0","#c3d2d7"];
export default function Explorer() {
  const [s,change] = useView(read);
  const history = s.past ? s.past.split("|") : [];
  const prefix:number[] = [];
  for (const chunk of history) prefix.push(sample(contexts[(prefix.at(-1)??-1)+1],unpack(chunk)).selected.index);
  const {rows,selected,kept,greedy} = sample(contexts[(prefix.at(-1)??-1)+1],s);
  const focus = rows.find(r=>r.index===s.focus)!;
  const resample = () => ({seed:(s.seed+1)%10000,draw:nextDraw((s.seed+1)%10000)});
  const X = (v:number) => 10+v*340;
  return <Notebook question="Can a cutoff change the next token without a new draw?" reset={()=>change({...initial,past:""})}
    controls={<>
      <Choices label="Cutoff rule" options={["Keep all","Top-p","Top-k"]} value={s.mode} onChange={mode=>change({mode})}/>
      {!greedy && s.mode===1 && <Range label="Move the cutoff p" value={s.p} min={.01} max={1} step={.01} onChange={p=>change({p})}/>}
      {!greedy && s.mode===2 && <Range label="Keep k tokens" value={s.k} min={1} max={5} step={1} onChange={k=>change({k})}/>}
      <Range label="Temperature" value={s.temperature} min={0} max={3} step={.05} onChange={temperature=>change({temperature})} format={v=>v===0?"Greedy":String(v)}/>
      {!greedy && <>
        <Range label="Move the draw" value={s.draw} min={0} max={.999} step={.001} onChange={draw=>change({draw})} format={f}/>
        <div className="nb-row">
          <label>Draw <input key={s.draw} style={{width:106}} type="number" min="0" max=".999" step=".001" defaultValue={s.draw}
            onKeyDown={e=>{if(e.key==="Enter") e.currentTarget.blur();}}
            onBlur={e=>{const n=e.currentTarget.valueAsNumber; if(e.currentTarget.validity.valid && Number.isFinite(n)) change({draw:n}); else e.currentTarget.value=String(s.draw);}}/></label>
          <button onClick={()=>change(resample())}>Resample</button>
        </div>
      </>}
      <div className="nb-row">
        <button disabled={history.length>=8} onClick={()=>change({...resample(),past:[...history,keys.map(key=>s[key]).join(",")].join("|")})}>Append {words[selected.index]}</button>
        <button disabled={!history.length} onClick={()=>change({...unpack(history.at(-1)!),past:history.slice(0,-1).join("|")})}>Undo append</button>
      </div>
      <p>Context · The {prefix.map(i=>words[i]).join(" ")} …</p>
      <small>A hand-written table uses only the last token. Append up to eight tokens. Undo restores the earlier settings and draw.</small>
    </>}
    reading={<p>{greedy?"Greedy selection takes the first maximum.":`Draw ${f(s.draw)} lands in [${f(selected.left)}, ${f(selected.bottom)}).`} Next token · <strong>{words[selected.index]}</strong>. {greedy?"":`Removed mass ${f(1-kept)}.`}</p>}
    working={<>
      <p>Scores are log probabilities from a small synthetic table. At T &gt; 0 subtract the largest score, divide by T, exponentiate and normalise. Rank by score, with ties in vocabulary order ({words.join(", ")}). At zero temperature choose the first maximum directly.</p>
      <p>Top-p keeps the shortest prefix whose mass reaches p. Top-k keeps a fixed count. Divide each survivor’s probability by the retained mass. A draw on a boundary belongs to the next interval. Draws use a reproducible grid of thousandths.</p>
      <p>Ranked logits · {rows.map(r=>words[r.index]+" "+r.logit.toFixed(4)).join(" · ")}</p>
    </>}>
    <div className="nb-stack">
      <svg viewBox="0 0 360 174" role="img" aria-label={greedy?"Greedy choice "+words[selected.index]:`Draw ${s.draw}. First interval ends at ${f(rows[0].top)} before filtering and ${f(rows[0].bottom)} after.`}>
        <text x="10" y="18">{greedy?"Greedy":"Before cutoff"}</text>
        {!greedy && <text x="350" y="18" textAnchor="end">Draw {f(s.draw)}</text>}
        {rows.map(r=><g key={r.index}>
          <rect x={X(r.start)} y="32" width={340*r.raw} height="34" fill={palette[r.index]} stroke="#493b31"/>
          {r.raw>.14 && <text x={X((r.start+r.top)/2)} y="54" textAnchor="middle">{words[r.index]}</text>}
          {!r.allowed && <path d={`M${X(r.start)} 65L${X(r.top)} 33`} stroke="#683525" strokeWidth="2"/>}
          {r.allowed && <>
            <path d={`M${X(r.top)} 66L${X(r.bottom)} 112`} stroke="#6e5946" strokeDasharray="4 2"/>
            <rect x={X(r.left)} y="112" width={340*r.mass} height="34" fill={palette[r.index]} stroke="#493b31" strokeWidth={selected===r?3:1}/>
            {r.mass>.14 && <text x={X((r.left+r.bottom)/2)} y="134" textAnchor="middle">{words[r.index]}</text>}
          </>}
        </g>)}
        {!greedy && <path d={`M${X(s.draw)} 23v131m-4 -131h8l-4 7Z`} stroke="#382e27" fill="#382e27" strokeWidth="2.4"/>}
        <text x="10" y="168">0</text><text x="180" y="168" textAnchor="middle">After cutoff</text><text x="350" y="168" textAnchor="end">1</text>
      </svg>
      <p>First boundary {f(rows[0].top)} → {f(rows[0].bottom)}. <strong>Next · {words[selected.index]}</strong></p>
      <details><summary>Inspect ranked tokens &amp; boundaries</summary>
      <table><thead><tr><th>Inspect</th><th>Before</th><th>After</th><th>Right edge</th></tr></thead><tbody>
        {rows.map(r=><tr key={r.index}><td><button aria-pressed={r===focus} onClick={()=>change({focus:r.index})}>{words[r.index]}</button></td>
          <td>{f(r.raw)}</td><td>{r.allowed?f(r.mass):"out"}</td><td>{r.allowed?f(r.bottom):"—"}</td></tr>)}
      </tbody></table>
      <p>{words[focus.index]} · {focus.allowed?`${f(focus.raw)} ÷ ${f(kept)} = ${f(focus.mass)}`:"excluded from the new distribution"}</p>
      </details>
    </div>
  </Notebook>;
}
