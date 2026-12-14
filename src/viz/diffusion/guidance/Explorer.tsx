"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { bins, guidedFlow, scoreTips, spread, starts } from "./scores";

const spec = { y: [0, -3, 3, 0.05], sep: [2, 0, 2, 0.05], cls: [1, 0, 1, 1], g: [1, 0, 4, 0.05], sample: [0, 0, 47, 1] } as const;
const fmt = (n: number) => Number(n.toFixed(3)).toString();

export default function Explorer() {
  const {state, set, reset} = useExperiment(spec, [{g: 0}, {}, {g: 2}, {sep: 0, g: 2}, {g: 4}]);
  const {y, sep, cls, g, sample} = state;
  const v = scoreTips(y, sep, 1, cls, g);
  const equal = v.unconditional === v.conditional;
  const width = Math.max(2, Math.ceil(Math.abs(v.unconditional)), Math.ceil(Math.abs(v.conditional)), Math.ceil(Math.abs(v.combined)));
  const x = (n: number) => 180 + 150 * n / width;
  const base = guidedFlow(sep, cls, 0), guided = guidedFlow(sep, cls, g);
  const baseline = bins(base), result = bins(guided);
  const batchX = (n: number) => 180 + n * 150 / Math.max(3, ...base.map(Math.abs), ...guided.map(Math.abs));
  return <Notebook question="How far does the guided score go beyond the condition?" reset={reset}
    controls={<div className="nb-stack">
      <Range label="Extend the guidance scale g" value={g} min={0} max={4} step={0.05} onChange={(g) => set({g})} />
      <div className="nb-row">{[0, 1, 2].map((n) => <button key={n} aria-pressed={g === n} onClick={() => set({g: n})}>g = {n}</button>)}</div>
      <Choices label="Condition class" options={["Left", "Right"]} value={cls} onChange={(cls) => set({cls})} />
      <Range label="Noisy point y" value={y} min={-3} max={3} step={0.05} onChange={(y) => set({y})} />
      <Range label="Class separation from zero" value={sep} min={0} max={2} step={0.05} onChange={(sep) => set({sep})} />
      <Range label="Follow one fixed starting draw" value={sample + 1} min={1} max={48} step={1} onChange={(i) => set({sample: i - 1})} />
    </div>}
    reading={<p>{equal ? `Both score tips coincide at ${fmt(v.unconditional)}. Changing g leaves the score fixed.` : `${fmt(v.unconditional)} + ${g} × (${fmt(v.conditional)} − ${fmt(v.unconditional)}) = ${fmt(v.combined)}.`} A step of size .15 moves by {fmt(0.15 * v.combined)} at this point. Draw {sample + 1}: start {fmt(starts[sample])}, baseline end {fmt(base[sample])}, guided end {fmt(guided[sample])}.</p>}
    working={<p>The score is d/dy log density. The unconditional score averages the two equal-prior Gaussian class scores by their posterior weights. The ruler uses variance 1. The batch is a toy deterministic Euler score flow with 12 steps of size .15 and variances 1.8, 1.7, …, .7. It compares fixed starts and reports observed coverage. s = sᵤ + g(s꜀−sᵤ); extra strength w = g−1.</p>}>
    <svg viewBox="0 0 360 224" role="img" aria-label={`Unconditional score ${fmt(v.unconditional)}, conditional score ${fmt(v.conditional)}, guided score ${fmt(v.combined)}.`}>
      <path d="M30 49H330M180 41v16" stroke="#a8998a" />
      <path d={`M${x(v.unconditional)} 32H${x(v.conditional)}M${x(v.unconditional)} 71H${x(v.combined)}`} stroke="#48676b" strokeWidth="2.5" />
      <rect x={x(v.unconditional) - 4} y="45" width="8" height="8" fill="#382e27" />
      <path d={`M${x(v.conditional)} 40l-5 8h10z`} stroke="#382e27" fill="#f3eadb" />
      <circle cx={x(v.combined)} cy="71" r="5" fill={equal ? "none" : "#a74733"} stroke="#a74733" />
      <text x="30" y="66" fontSize="13">−{width}</text><text x="330" y="66" fontSize="13" textAnchor="end">{width}</text>
      <text x="180" y="98" fontSize="14" textAnchor="middle">{equal ? "Coincident tips" : "■ Unconditional · △ Conditional · ● Guided"}</text>
      <text x="27" y="131" fontSize="14">Same starting draws, two outcomes</text>
      <path d="M24 155H336M24 192H336" stroke="#a8998a" />
      {base.map((v, i) => <g key={i}><circle cx={batchX(v)} cy={153 + i % 3 * 3} r="2" fill="#48676b" /><circle cx={batchX(guided[i])} cy={190 + i % 3 * 3} r="2" fill="#a74733" /></g>)}
      <path d={`M${batchX(base[sample])} 155L${batchX(guided[sample])} 192`} stroke="#382e27" strokeWidth="2" />
      <circle cx={batchX(base[sample])} cy="155" r="5" fill="none" stroke="#382e27" /><circle cx={batchX(guided[sample])} cy="192" r="5" fill="none" stroke="#382e27" />
      <text x="26" y="179" fontSize="13">Unguided above · guided below</text>
    </svg>
    <table><caption>Fixed-bin counts for 48 paired starts</caption><thead><tr><th>Run</th><th>&lt; −.5</th><th>Centre</th><th>&gt; .5</th><th>Std. dev.</th></tr></thead><tbody>
      <tr><th>Unguided</th>{baseline.map((v, i) => <td key={i}>{v}</td>)}<td>{fmt(spread(base))}</td></tr><tr><th>Guided</th>{result.map((v, i) => <td key={i}>{v}</td>)}<td>{fmt(spread(guided))}</td></tr>
    </tbody></table>
  </Notebook>;
}
