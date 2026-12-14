"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { memoryTrace, recurrentPulse } from "./intervention";

const spec = { t: [3, 1, 6, 1], f: [0.5, 0, 1, 0.05], mode: [0, 0, 3, 1] } as const;
const fmt = (n: number) => n === 0 ? "0" : n < 0.001 ? n.toExponential(1) : Number(n.toFixed(4)).toString();

export default function Explorer() {
  const { state, set, reset } = useExperiment(spec, [{}, {mode: 1}, {mode: 2}, {mode: 1, f: 0.85}, {t: 6, mode: 2}]);
  const {t, f, mode} = state;
  const trace = memoryTrace(f, t, mode);
  const baseline = memoryTrace(f, t, 0);
  const recurrent = recurrentPulse(f);
  const x = (i: number) => 82 + 36 * i;
  return <Notebook question="What survives when a gate makes the visible output zero?" reset={reset}
    controls={<div className="nb-stack">
      <Choices label="Intervene at one cell" options={["No intervention", "Close output", "Clear memory", "Keep memory"]} value={mode} onChange={(mode) => set({mode})} />
      <Range label="Intervention time t" min={1} max={6} step={1} value={t} onChange={(t) => set({t})} />
      <Range label="Ordinary forget factor f" min={0} max={1} step={0.05} value={f} onChange={(f) => set({f})} />
    </div>}
    reading={<p>At t = {t} the memory holds {fmt(trace[t].c)} and the visible output is {fmt(trace[t].h)}. At t = {t + 1} the output gate is open and the visible output is {fmt(trace[t + 1].h)}.</p>}
    working={<p>cₜ = fₜcₜ₋₁ + iₜgₜ and hₜ = oₜ tanh(cₜ). The impulse sets c₀ = 1. All later writes iₜgₜ are zero. Gates here are supplied interventions, including exact 0 and 1. Learned gates normally use fₜ = sigmoid(W_f [hₜ₋₁,xₜ]+b_f), with analogous input and output gates and a tanh candidate. A separate scalar RNN uses hₜ = tanh(fhₜ₋₁ + xₜ).</p>}>
    <svg viewBox="0 0 360 223" role="img" aria-label="Aligned sequences for stored memory, visible output and tanh recurrence. Outlined bars are the unaltered comparison.">
      <rect x={x(t) - 14} y="15" width="65" height="185" fill="#ead6bd" />
      {[["Memory", trace.map((v) => v.c), baseline.map((v) => v.c)], ["Output", trace.map((v) => v.h), baseline.map((v) => v.h)], ["tanh RNN", recurrent, recurrent]].map(([label, values, ref], row) => {
        const y = 68 + row * 63;
        return <g key={String(label)}>
          <text x="4" y={y - 10} fontSize="13">{label}</text><path d={`M68 ${y}H347`} stroke="#a8998a" />
          {(values as number[]).map((v, i) => <g key={i}>
            <rect x={x(i)-10} y={y - 38 * (ref as number[])[i]} width="20" height={38 * (ref as number[])[i]} fill="none" stroke="#867568" strokeDasharray="3 2" />
            <path d={`M${x(i)} ${y}v${-38 * v}`} stroke={row === 1 ? "#a74733" : "#49696d"} strokeWidth="7" />
            <circle cx={x(i)} cy={y - 38 * v} r="3" fill="#382e27" />
          </g>)}
        </g>;
      })}
      {trace.map((_, i) => <text key={i} x={x(i)} y="215" textAnchor="middle" fontSize="14">{i}</text>)}
    </svg>
    <table><caption>Intervention and next cell · dashed bars show no intervention</caption><thead><tr><th>Time</th><th>Forget</th><th>Output gate</th><th>Memory</th><th>Output</th></tr></thead><tbody>
      {[t, t + 1].map((i) => <tr key={i}><th>{i}</th><td>{trace[i].f}</td><td>{trace[i].o}</td><td>{fmt(trace[i].c)}</td><td>{fmt(trace[i].h)}</td></tr>)}
    </tbody></table>
  </Notebook>;
}
