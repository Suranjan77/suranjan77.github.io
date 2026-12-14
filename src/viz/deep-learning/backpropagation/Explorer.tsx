"use client";

import { Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { nudgeWeight } from "./trace";

const spec = { w: [1, -2, 2, 0.001], delta: [0.01, -0.1, 0.1, 0.001] } as const;
const fmt = (n: number) => Number(n.toPrecision(7)).toString();

export default function Explorer() {
  const { state, set, reset } = useExperiment(spec, [{}, { delta: 0.001 }, { w: -1 }, { w: -0.005 }, { w: 0 }]);
  const { w, delta } = state;
  const { start, end, predicted, measured, crossesKink } = nudgeWeight(w, delta);
  const scale = 105 / Math.max(1, ...start.returns.map(Math.abs), Math.abs(start.gradient));
  const gap = measured - predicted;
  const gapExtent = Math.max(0.00001, 10 ** Math.ceil(Math.log10(Math.abs(gap))));
  return <Notebook question="What reaches a weight when two outputs share it?" reset={reset}
    controls={<div className="nb-stack">
      <Range label="Nudge Δw" min={-0.1} max={0.1} step={0.001} value={delta} onChange={(delta) => set({ delta })} />
      <Range label="Weight w" min={-2} max={2} step={0.001} value={w} onChange={(w) => set({ w })} />
      <div className="nb-row"><button onClick={() => set({ w: -0.005, delta: 0.01 })}>Cross the ReLU kink</button>
        <button onClick={() => set({ w: w - 0.1 * start.gradient })}>Apply gradient update (rate 0.1)</button></div>
    </div>}
    reading={<p>Loss {fmt(start.loss)} → {fmt(end.loss)}. The tangent predicts ΔL = {fmt(predicted)}. The measured change is {fmt(measured)}. {crossesKink ? "The nudge switches the ReLU gate." : "Both evaluations use the same ReLU gate."}</p>}
    working={<p>h = max(0, wx), x = 1. The two outputs are h and 2h with zero targets. L = ½(h² + (2h)²). dL/dw = (h + 4h) · 1[wx &gt; 0] · x. At wx = 0 the reverse trace uses derivative zero. The update uses the unperturbed snapshot.</p>}>
    <svg viewBox="0 0 360 244" role="img" aria-label={`Reverse contributions ${start.returns.join(" and ")}; gradient ${fmt(start.gradient)}.`}>
      <g fill="none" stroke="#a8998a" strokeWidth="1.5"><path d="M55 45H155M200 45H229L245 22M229 45L245 69M145 124H313M145 156H313M145 188H313M177 110V202" /></g>
      <g fill="#382e27" fontSize="14">
        <text x="14" y="50">x = 1</text><text x="69" y="36">w = {w}</text>
        <text x="150" y="50">h = {fmt(start.h)}</text><text x="250" y="26">h = {fmt(start.outputs[0])}</text>
        <text x="250" y="74">2h = {fmt(start.outputs[1])}</text>
        <text x="14" y="99">Reverse trace from both readouts</text>
        <text x="14" y="129">h residual × 1</text><text x="14" y="161">2h residual × 2</text>
        <text x="14" y="193">Sum × local gate</text>
        <text x="14" y="230">wx {fmt(start.z)} → {fmt(end.z)} · gate {start.gate} → {end.gate}</text>
      </g>
      {[...start.returns, start.gradient].map((v, i) => <g key={i}>
        <path d={`M177 ${124 + 32 * i}h${v * scale}`} stroke={i === 2 ? "#a74733" : "#48676a"} strokeWidth="7" />
        <circle cx={177 + v * scale} cy={124 + 32 * i} r="3" fill="#382e27" />
        <text x="345" y={129 + 32 * i} textAnchor="end" fontSize="14">{fmt(v)}</text>
      </g>)}
    </svg>
    <div className="nb-row" aria-label="Loss changes on the same scale">
      {([["Tangent", predicted], ["Measured", measured]] as const).map(([label, value]) => {
        const length = 48 * value / Math.max(Math.abs(predicted), Math.abs(measured), Number.EPSILON);
        return <div key={label} style={{flex: "1 1 140px"}}><strong>{label} {fmt(value)}</strong>
          <svg viewBox="0 0 110 20" style={{maxWidth: 140}} aria-hidden="true">
            <path d="M4 10h102M55 3v14" stroke="#867568" />
            <path d={`M55 10h${length}`} stroke="#a74733" strokeWidth="5" />
            <circle cx={55 + length} cy="10" r="3" fill="#382e27" />
          </svg>
        </div>;
      })}
    </div>
    <p>Measured minus tangent <strong>{fmt(gap)}</strong></p>
    <svg viewBox="0 0 360 39" role="img" aria-label={`Magnified difference on a separate scale from minus ${fmt(gapExtent)} to plus ${fmt(gapExtent)}`}>
      <path d="M25 13H335M180 5v16" stroke="#867568" />
      <path d={`M180 13h${155 * gap / gapExtent}`} stroke="#a74733" strokeWidth="5" />
      <circle cx={180 + 155 * gap / gapExtent} cy="13" r="3" fill="#382e27" />
      <text x="25" y="36" fontSize="13">−{fmt(gapExtent)}</text><text x="180" y="36" fontSize="13" textAnchor="middle">Magnified difference</text>
      <text x="335" y="36" fontSize="13" textAnchor="end">+{fmt(gapExtent)}</text>
    </svg>
  </Notebook>;
}
