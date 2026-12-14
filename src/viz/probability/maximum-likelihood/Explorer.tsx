"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { likelihoodComparison } from "./experiment";
import { logDensity } from "./model";

const dataset = [[-1, 0, 1], [-1, 0, 1, 5], [1, 1, 1]];
const spec = {
  mu: [0, -2, 5, 0.05], width: [1, 0.25, 3, 0.001],
  pinMu: [0, -2, 5, 0.05], pinWidth: [1, 0.25, 3, 0.001],
  data: [0, 0, 2, 1], selected: [0, 0, 3, 1], showOptimum: [0, 0, 1, 1],
} as const;
const fmt = (v: number) => Number(v.toFixed(4));
const toX = (v: number) => 40 + 339 * (v + 3) / 10;
const toY = (v: number) => 147 - 65 * v;
const deltaCenter = 207;
const range = Array.from({ length: 151 }, (_, i) => -3 + i / 15);

export default function Explorer() {
  const { state, set, reset } = useExperiment(spec, [{}, { width: 2 }, { width: 2, data: 1, selected: 3 }, { data: 2 }]);
  const data = dataset[state.data];
  const { rows, total, delta, optimum } = likelihoodComparison(data, [state.mu, state.width], [state.pinMu, state.pinWidth]);
  const selected = Math.min(state.selected, data.length - 1);
  const inspected = rows[selected];
  const maxDelta = Math.max(1, ...rows.map(({ delta }) => Math.abs(delta)));
  const deltaX = (v: number) => deltaCenter + 146 * v / maxDelta;
  const curve = (mu: number, width: number) => range.map((x) => `${toX(x)},${toY(Math.exp(logDensity(x, mu, width)))}`).join(" ");

  return (
    <Notebook question="When does widening the fitted curve improve the explanation of the same data?" reset={reset}
      controls={<>
        <Range label="Widen the curve · σ" value={state.width} min={0.25} max={3} step={0.001} onChange={(width) => set({ width })} />
        <Range label="Move the centre · μ" value={state.mu} min={-2} max={5} step={0.05} onChange={(mu) => set({ mu })} />
        <div className="nb-row">
          <button onClick={() => set({ pinMu: state.mu, pinWidth: state.width })}>Pin current curve</button>
          <button onClick={() => set({ width: 2 })}>Set σ to 2</button>
        </div>
        <Choices label="Fixed observations" options={["−1, 0, 1", "Add 5", "All at 1"]} value={state.data}
          onChange={(next) => set({ data: next, selected: next === 1 ? 3 : 0 })} />
        <Choices label="Read observation" options={data.map((x, i) => `${i + 1} · x = ${x}`)} value={selected} onChange={(next) => set({ selected: next })} />
        {optimum.sigma > 0 && <button onClick={() => set({ showOptimum: state.showOptimum ? 0 : 1 })}>{state.showOptimum ? "Hide optimum" : "Show analytic optimum"}</button>}
      </>}
      reading={<p>At x = {inspected.x}, log density goes from pinned {fmt(inspected.pinned)} to current {fmt(inspected.current)}, a change of {fmt(inspected.delta)} nats. The total change is {fmt(delta)} nats and the current sum is {fmt(total)}. {optimum.sigma ? `The analytic optimum is μ = ${fmt(optimum.mu)}, σ² = ${fmt(optimum.sigma ** 2)}.` : "All observations coincide. The likelihood increases without bound as σ tends to zero at μ = 1."}</p>}
      working={<>
        <p>For independent Gaussian observations, add log densities: ℓ = Σ[−log σ − ½log(2π) − (xᵢ−μ)²/(2σ²)]. The maximum has μ equal to the sample mean and σ² equal to the sample variance with divisor n. A density may exceed one. The log comparison sums changes across the same observations for both curves.</p>
        <table>
          <caption>Log-density contributions in nats</caption>
          <thead><tr><th scope="col">x</th><th scope="col">Pinned</th><th scope="col">Live</th><th scope="col">Change</th></tr></thead>
          <tbody>{rows.map(({ x, current, pinned, delta }, i) => <tr key={i}><th scope="row">{x}</th><td>{fmt(pinned)}</td><td>{fmt(current)}</td><td>{fmt(delta)}</td></tr>)}</tbody>
        </table>
      </>}>
      <svg viewBox="0 0 410 332" role="img" aria-label="Pinned and live Gaussian density at each fixed observation. Below, aligned signed bars give each observation’s change in log density.">
        <text x="18" y="20" fontSize="15">– – Pinned density</text>
        <text x="218" y="20" fontSize="15" fill="#9f3e2b">━ Live density</text>
        <path d="M40 147H379" stroke="#9b8977" />
        <path d={`M40 ${toY(1)}H379`} stroke="#ccbaaa" strokeDasharray="3 4" />
        <text x="32" y={toY(1) + 5} fontSize="15" textAnchor="end">1</text>
        {!!state.showOptimum && optimum.sigma > 0 && <>
          <polyline points={curve(optimum.mu, optimum.sigma)} stroke="#355e5a" strokeWidth="2" strokeDasharray="2 3" fill="none" />
          <text x="218" y="40" fontSize="15" fill="#355e5a">·· Analytic optimum</text>
        </>}
        <polyline points={curve(state.pinMu, state.pinWidth)} stroke="#65584a" strokeWidth="2.5" strokeDasharray="6 4" fill="none" />
        <polyline points={curve(state.mu, state.width)} stroke="#9f3e2b" strokeWidth="3" fill="none" />
        {rows.map(({ x, current, pinned }, i) => <g key={i} strokeWidth={i === selected ? 3 : 1.5}>
          <line x1={toX(x)-2} x2={toX(x)-2} y1="147" y2={toY(Math.exp(pinned))} stroke="#65584a" strokeDasharray="3 3" />
          <line x1={toX(x)+2} x2={toX(x)+2} y1="147" y2={toY(Math.exp(current))} stroke="#9f3e2b" />
          <circle cx={toX(x)} cy={147 + (state.data === 2 ? i*6 : 0)} r={i === selected ? 5 : 3} fill="#382e27" />
        </g>)}
        <text x="18" y="183" fontSize="16">Change in log density · nats</text>
        <path d={`M${deltaCenter} 195V307`} stroke="#776658" />
        {rows.map(({ x, delta }, i) => <g key={i}>
          {i === selected && <rect x="10" y={198+i*26} width="390" height="24" fill="#dec8a655" />}
          <text x="18" y={216+i*26} fontSize="15">{i+1} · {x}</text>
          <line x1={deltaCenter} x2={deltaX(delta)} y1={211+i*26} y2={211+i*26} stroke={delta < 0 ? "#65584a" : "#9f3e2b"} strokeWidth="6" />
          <circle cx={deltaX(delta)} cy={211+i*26} r="3.5" fill={delta < 0 ? "#65584a" : "#9f3e2b"} />
        </g>)}
        <g fontSize="15">
          <text x={deltaX(-maxDelta)} y="324" textAnchor="middle">−{fmt(maxDelta)}</text>
          <text x={deltaCenter} y="324" textAnchor="middle">0</text>
          <text x={deltaX(maxDelta)} y="324" textAnchor="middle">+{fmt(maxDelta)}</text>
        </g>
      </svg>
    </Notebook>
  );
}
