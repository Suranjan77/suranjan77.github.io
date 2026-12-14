"use client";

import { useMemo, type PointerEvent } from "react";
import { bounded, Embed, useHydrated, useView } from "@/viz/kit/Pilot";
import { decompose, inspect, motifs, size } from "./experiment";
import "./svd.css";

const modes = ["Compare", "Layer", "Residual"];
const fmt = (n: number) => Math.abs(n) < 1e-10 ? "0" : Number(n.toPrecision(4)).toString().replace("-", "−");
function parse(p: URLSearchParams) {
  const int = (key: string, fallback: number, max = size, min = 0) =>
    Math.round(bounded(p.get(key), fallback, min, max));
  const step = int("step", 0, 6);
  return { rank: int("rank", [3,1,2,3,1,6,16][step]), motif: int("motif",0,2),
    mode: int("mode",step === 4 ? 1 : 0,2), row: int("row",9,size,1),
    col: int("col",16,size,1), wipe: int("wipe", 10) };
}

// Quantise the ink only. Readouts always come from the floating-point arrays.
function pixels(values: Float64Array, signed: boolean) {
  const paths = new Map<number,string>();
  values.forEach((value,index) => {
    const tone = Math.round(Math.max(signed ? -1 : 0, Math.min(1,value))*64);
    if (!tone) return;
    paths.set(tone,(paths.get(tone) ?? "") + `M${index%size} ${Math.floor(index/size)}h1v1h-1z`);
  });
  return [...paths].map(([tone,d]) => <path d={d} key={tone} fill={tone < 0 ? "#b34123" : signed ? "#205c50" : "#302620"} opacity={Math.abs(tone)/64}/>);
}

export default function Explorer() {
  const hydrated = useHydrated();
  const [view, set] = useView(parse);
  const {rank, motif, mode, row, col, wipe} = view;
  const data = useMemo(()=>decompose(motif),[motif]);
  const { factors: f, original } = data;
  const {before, delta, image, residual, cost, error} = useMemo(()=>inspect(data,rank),[data,rank]);
  const i = (row-1)*size + col-1;
  const last = rank-1;
  const u = f.u[last], v = f.v[last], sigma = f.sigma[last] ?? 0;
  const ink = useMemo(()=>pixels([image,delta,residual][mode],mode!==0),[image,delta,residual,mode]);
  const base = useMemo(()=>pixels(original.data,false),[original]);
  function pick(e: PointerEvent<SVGRectElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const cell = (x:number)=>Math.max(1,Math.min(size,1+Math.floor(size*x)));
    set({ col:cell((e.clientX-box.left)/box.width), row:cell((e.clientY-box.top)/box.height) });
  }
  return <div data-scene-ready={hydrated ? "true" : undefined} className="lab svd">
    <p className="grad-question">How much of a picture can you recover with two strips of numbers at a time?</p>
    <div className="lab-tools">
      {motifs.map((name,j)=><button key={name} aria-pressed={motif===j} onClick={()=>set({motif:j})}>{name}</button>)}
      <button onClick={()=>set(parse(new URLSearchParams()))}>Reset</button>
    </div>
    <div className="lab-grid">
      <figure>
        <div className="lab-row">{modes.map((name,j)=><button key={name} aria-pressed={mode===j} onClick={()=>set({mode:j})}>{name}</button>)}</div>
        <svg className="lab-diagram" viewBox="-6 -5 39 38" role="img" aria-label={`Row ${row}, column ${col}. Original ${fmt(original.data[i])}, reconstructed ${fmt(image[i])}, change ${fmt(delta[i])}.`}>
          <defs><clipPath id="svd-source"><rect width={wipe} height={size}/></clipPath></defs>
          <rect width={size} height={size} fill="#fff9ea"/>
          <g shapeRendering="crispEdges">{ink}{!mode && <g clipPath="url(#svd-source)">{base}</g>}</g>
          <g fill="none" stroke="#5f5043" strokeWidth=".07"><rect width={size} height={size}/><path d="M-3 0V32 M0 -2H32"/></g>
          {rank>0 && Array.from({length:size},(_,j)=><g key={j}>
            <rect x={-3+Math.min(0,2.8*u[j])} y={j+.05} height=".9" width={Math.abs(2.8*u[j])} fill={u[j]<0?"#ab462c":"#25594e"}/>
            <rect x={j+.05} y={-2-Math.max(0,2.8*v[j])} width=".9" height={Math.abs(2.8*v[j])} fill={v[j]<0?"#ab462c":"#25594e"}/>
          </g>)}
          {!mode && <path d={`M${wipe} 0v32`} stroke="#e6af37" strokeWidth=".22"/>}
          <path d={`M-5.8 ${row-.5} H32 M${col-.5} -4.8 V32`} fill="none" stroke="#df603c" strokeWidth=".13" strokeDasharray=".42 .23"/>
          <rect x={col-1} y={row-1} width="1" height="1" stroke="#fffaf0" strokeWidth=".3" fill="none"/>
          <rect x={col-1} y={row-1} width="1" height="1" stroke="#a33616" strokeWidth=".14" fill="none"/>
          <rect width={size} height={size} fill="transparent" style={{touchAction:"none",cursor:"crosshair"}}
            onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);pick(e)}}
            onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))pick(e)}}/>
        </svg>
        <figcaption>{!mode ? "Original left of gold line · reconstruction right" : mode===1 ? "Last layer only · green adds ink, rust removes it" : "Original minus reconstruction · green needs more ink, rust less"}. Pick a pixel. The left and top strips multiply at the crosshair.</figcaption>
        {!mode && <label className="lab-row">Reveal original<input aria-label="Reveal original" type="range" min="0" max={size} value={wipe} onChange={e=>set({wipe:+e.target.value})}/></label>}
      </figure>
      <section>
        <div className="lab-controls">
          <button disabled={!rank} onClick={()=>set({rank:rank-1})}>Remove</button>
          <button className="lab-primary" disabled={rank===size} onClick={()=>set({rank:rank+1})}>Add one layer</button>
          <b>{rank} / 32</b>
          <small>{cost.factored} of {cost.full} numbers</small>
        </div>
        <input type="range" aria-label="Layers kept" min="0" max={size} value={rank} onChange={e=>set({rank:+e.target.value})}/>
        <div className="lab-row">
          <label>Row <input type="number" min="1" max="32" value={row} onFocus={e=>e.target.select()} onChange={e=>set({row:Math.min(32, Math.max(1, Math.round(+e.target.value)))})}/></label>
          <label>Column <input type="number" min="1" max="32" value={col} onFocus={e=>e.target.select()} onChange={e=>set({col:Math.min(32, Math.max(1, Math.round(+e.target.value)))})}/></label>
        </div>
        <div className="lab-reading" role="status">
          <h2>{rank ? "What layer "+rank+" adds here" : "No layers yet"}</h2>
          {rank>0 && <p>Row × strength × column<br/>{fmt(u[row-1])} × {fmt(sigma)} × {fmt(v[col-1])} ≈ <strong>{fmt(delta[i])}</strong></p>}
          <p>Previous {fmt(before[i])} + ({fmt(delta[i])}) ≈ <b>{fmt(image[i])}</b> · original {fmt(original.data[i])}</p>
          <small>Squared error across all pixels · {fmt(error)}</small>
        </div>
        <h2>{cost.factored} numbers stored</h2>
        <div className="svd-meter" aria-hidden="true">
          <div style={{width:100*rank/32+"%"}}/><i style={{left:100*cost.full/(65*32)+"%"}}/>
        </div>
        <p>{rank} × (32 + 1 + 32) · red tick = {cost.full} original</p>
        <p>{Math.abs(cost.full-cost.factored)} {cost.full>=cost.factored?"fewer":"extra"} numbers at equal precision.</p>
        <label className="lab-row">Storage budget<input aria-label="Storage budget" type="range" min="0" max="2080" step="65" value={cost.factored} onChange={e=>set({rank:+e.target.value/65})}/></label>
      </section>
    </div>
    <details className="grad-reference"><summary>Singular values and remaining error</summary>
      <div className="grad-detail-grid"><div>Each layer is an outer product σᵢ uᵢ vᵢᵀ. Its two strips run down the left and across the top. Green is positive and rust negative. Layers are ordered by decreasing σ. Keeping k gives a best rank-at-most-k approximation in Frobenius norm. Tied strengths can give different equally good layers.</div>
      <div><p>‖A − Aₖ‖²_F = Σ σᵢ², summing only i &gt; k. Pixel shades clip to [0,1], signed differences to [−1,1]. The calculation uses unclipped values. Small weight errors in a compressed neural network do not guarantee unchanged predictions.</p></div></div>
      {Array.from(f.sigma,(s,j)=><button key={j} aria-pressed={rank===j+1} onClick={()=>set({rank:j+1})}>{j+1} · {fmt(s)}</button>)}
    </details>
    <Embed title="SVD and low rank"/>
  </div>;
}
