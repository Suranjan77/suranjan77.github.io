"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { compareBlocks } from "./block";

const spec = { gain: [0, -1, 1, 0.05], layout: [0, 0, 1, 1], channel: [1, 0, 2, 1], constant: [0, 0, 1, 1] } as const;
const fmt = (value: number) => Number(value.toFixed(4)).toString();

export default function Explorer() {
  const {state, set, reset} = useExperiment(spec, [{}, {layout: 1}, {gain: 1}, {gain: 1, layout: 1}, {constant: 1, layout: 1}]);
  const {gain, layout, channel, constant} = state;
  const x = constant ? [2, 2, 2] as const : [1, 2, 3] as const;
  const {pre, post} = compareBlocks(x, gain);
  const active = layout ? post : pre;
  return <Notebook question="What happens to the bypass when normalisation moves across the join?" reset={reset}
    controls={<div className="nb-stack">
      <Choices label="Move normalisation" options={["On branch first", "After the join"]} value={layout} onChange={(layout) => set({layout})} />
      <Range label="Branch multiplier" value={gain} min={-1} max={1} step={0.05} onChange={(gain) => set({gain})} />
      <Choices label="Feature to inspect" options={["1", "2", "3"]} value={channel} onChange={(channel) => set({channel})} />
      <Choices label="Input features" options={["1, 2, 3", "2, 2, 2"]} value={constant} onChange={(constant) => set({constant})} />
    </div>}
    reading={<p>Feature {channel + 1} on the bypass is {x[channel]}. Its branch adds {fmt(active.branch[channel])}, so the join gives {fmt(active.sum[channel])}. The final output is {fmt(active.output[channel])}. Layer normalisation sees all three bracketed values.</p>}
    working={<p>LN(v)ᵢ = (vᵢ − mean(v))/√(variance(v) + 10⁻⁵), using the population variance across features, γ = 1 and β = 0. F is a diagonal transform with entries (1, −½, ¾), scaled by the branch multiplier. Pre-norm is x + F(LN(x)). Post-norm is LN(x + F(x)). The plain branch output is F by itself.</p>}>
    <svg viewBox="0 0 360 88" role="img" aria-label={layout ? "Branch and bypass add first, then layer normalisation." : "Layer normalisation feeds the branch, which then adds to the bypass."}>
      <path d="M26 38H265M62 38V69H243V38M273 38H347" fill="none" stroke="#857064" strokeWidth="2" />
      <rect x={layout ? 286 : 87} y={layout ? 25 : 55} width="54" height="27" rx="4" fill="#e7ba95" stroke="#a74733" />
      <rect x="162" y="55" width="51" height="27" rx="4" fill="#f3eadb" stroke="#857064" />
      <circle cx="249" cy="38" r="11" fill="#f3eadb" stroke="#857064" />
      <text x="10" y="29" fontSize="14">Input</text><text x="95" y="27" fontSize="14">Bypass x</text>
      <text x="249" y="43" textAnchor="middle" fontSize="16">+</text><text x="188" y="73" textAnchor="middle" fontSize="14">F</text>
      <text x={layout ? 313 : 114} y={layout ? 43 : 74} textAnchor="middle" fontSize="14">LN</text>
      <text x="347" y="17" textAnchor="end" fontSize="14">Output</text>
    </svg>
    <table><caption>Each feature: skip (bypass), branch F, join and both outputs</caption>
      <thead><tr><th>Feature</th><th>Skip</th><th>F</th><th>Join</th><th>Pre LN</th><th>Post LN</th></tr></thead>
      <tbody>{x.map((v, i) => <tr key={i} style={{background: channel === i ? "#ebd6b6" : undefined}}>
        <th scope="row">{i + 1}</th><td>{v}</td><td>{fmt(active.branch[i])}</td><td>{fmt(active.sum[i])}</td><td>{fmt(pre.output[i])}</td><td>{fmt(post.output[i])}</td>
      </tr>)}</tbody>
    </table>
    <p>LN on {layout ? "join" : "branch input"} <span style={{borderBlock: "1px solid currentColor"}}>[{active.normInput.map(fmt).join(", ")}]</span><br />
    Mean {fmt(active.stats.mean)} · variance {fmt(active.stats.variance)}</p>
  </Notebook>;
}
