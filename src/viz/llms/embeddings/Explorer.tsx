"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { compareRows, lookup, names, project } from "./experiment";

const f = (x: number | null) => x === null ? "undefined" : Number(x.toFixed(3)).toString();
const vector = (row: number[]) => "(" + row.map(f).join(", ") + ")";
export default function Explorer() {
  const {state:s, set, reset} = useExperiment({
    row:[0,0,5,1], other:[1,0,5,1], angle:[0,0,90,1], scale:[1,1,2,1], metric:[0,0,1,1],
  }, [{}, {angle:90}]);
  const rows = lookup(s.scale);
  const other = s.row === s.other ? (s.row+1)%rows.length : s.other;
  const a = rows[s.row], b = rows[other];
  const pair = compareRows(a,b,s.angle);
  const ranking = rows.map((row,i) => {
    const result = compareRows(a,row,s.angle);
    return {i, score:s.metric ? result.dot : result.cosine};
  }).filter(item => item.i !== s.row).sort((x,y) => (y.score ?? -Infinity) - (x.score ?? -Infinity));
  const points = rows.map(row => project(row,s.angle));
  const x = (i: number) => 166 + 50 * points[i][0];
  const y = (i: number) => 120 - 50 * points[i][1];
  return <Notebook question="Can two tokens share a point on screen and still be orthogonal?" reset={reset}
    controls={<>
      <Range label="Rotate the viewing plane" value={s.angle} min={0} max={90} step={1} onChange={angle=>set({angle})} format={n=>n+"°"}/>
      <div className="nb-row"><button onClick={()=>set({angle:0})}>xy plane</button><button onClick={()=>set({angle:90})}>xz plane</button>
        <button aria-pressed={s.scale===2} onClick={()=>set({scale:3-s.scale})}>Double elm</button></div>
      <Choices label="Rank by full coordinates" value={s.metric} options={["Cosine","Dot product"]} onChange={metric=>set({metric})}/>
      <table><caption>Hand-set rows · select either token</caption>
        <thead><tr><th>Look up</th><th>x, y, z</th><th>Compare</th><th>Score</th></tr></thead>
        <tbody>{[s.row,...ranking.map(item=>item.i)].map(i=><tr key={i}>
          <td><button aria-pressed={s.row===i} onClick={()=>set({row:i,other:i===other?s.row:other})}>{names[i]}</button></td>
          <td>{vector(rows[i])}</td>
          <td><button disabled={s.row===i} aria-label={"Compare "+names[i]} aria-pressed={other===i} onClick={()=>set({other:i})}>{s.row===i?"—":names[i]}</button></td>
          <td>{i===s.row?"—":f(ranking.find(item=>item.i===i)!.score)}</td>
        </tr>)}</tbody>
      </table>
    </>}
    reading={<p>Projected distance {f(pair.screen)}. Original distance {f(pair.distance)}. The full dot product is {f(pair.dot)} and cosine is {f(pair.cosine)}{pair.cosine===null?" because a row has length zero":""}.</p>}
    working={<>
      <p>A one-hot row with 1 in column {s.row+1} selects row {s.row+1} of the 6 × 3 table. Its entries are {vector(a)}. Divide the dot product by both lengths, {f(Math.hypot(...a))} and {f(Math.hypot(...b))}, to get cosine when both are nonzero.</p>
      <p>The horizontal coordinate stays x. Height is y cos θ + z sin θ. The omitted depth is z cos θ − y sin θ. Rotating the plane changes which component disappears. These synthetic input rows have no surrounding context yet.</p>
    </>}>
    <div className="nb-stack">
      <svg viewBox="0 0 360 252" role="img" aria-label={`Projection of ${names[s.row]} and ${names[other]} at ${s.angle} degrees. Screen distance ${f(pair.screen)}.`}>
        {[-2,-1,0,1,2].map(t=><g key={t} stroke={t?"#d1c2af":"#887462"}>
          <path d={`M${166+t*50} 12v216 M45 ${120+t*50}h242`}/></g>)}
        <text x="308" y="125">x</text><text x="6" y="22">{s.angle===0?"y":s.angle===90?"z":"tilt"}</text>
        <line x1={x(s.row)} x2={x(other)} y1={y(s.row)} y2={y(other)} stroke="#963f27" strokeDasharray="4 3" strokeWidth="2"/>
        {points.map((_,i)=><g key={i} transform={`translate(${x(i)},${y(i)})`}>
          {i===s.row ? <circle r="9" fill="none" stroke="#88391e" strokeWidth="3"/> :
            i===other ? <path d="M-6 0L0 -6L6 0L0 6Z" fill="#22564e"/> : <circle r="3" fill="#382e27"/>}
          <text textAnchor={i===5||i===3?"end":"start"} x={i===5||i===3?-12:12} y={i===4?-11:i===0?-8:i===1?16:5} fontSize="16">{names[i]}</text>
        </g>)}
      </svg>
      <table><thead><tr><th>Token</th><th>x</th><th>y</th><th>z</th><th>Hidden depth</th></tr></thead><tbody>
        {[s.row,other].map((i,k)=><tr key={k}><th>{k?"◆":"○"} {names[i]}</th>{rows[i].map((v,j)=><td key={j}>{v}</td>)}
          <td>{f(points[i][2])}<svg viewBox="0 0 100 10" style={{maxWidth:100,marginLeft:"auto"}} aria-hidden="true">
            <path d="M50 0v10" stroke="#382e27"/><path d={`M50 5h${points[i][2]*24}`} stroke={k?"#22564e":"#88391e"} strokeWidth="5"/>
          </svg></td></tr>)}
        <tr><th>Products</th>{pair.terms.map((v,i)=><td key={i}>{v}</td>)}<th>Sum {f(pair.dot)}</th></tr>
      </tbody></table>
      <p>On screen {f(pair.screen)} units apart · In 3D {f(pair.distance)} units apart. Cosine {f(pair.cosine)}.</p>
    </div>
  </Notebook>;
}
