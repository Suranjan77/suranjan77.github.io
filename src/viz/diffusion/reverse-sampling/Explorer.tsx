"use client";

import { Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { fork, predecessor } from "./forks";

const spec = { t: [5, 1, 8, 1], xt: [0, -8, 8, 0.000000001], branch: [0, 0, 15, 1], component: [7, 0, 999, 1], noise: [4, 0, 999, 1] } as const;
const fmt = (n: number) => Number(n.toFixed(4)).toString();

export default function Explorer() {
  const {state, set, reset} = useExperiment(spec, [{}, {branch: 1}, {noise: 5}, {t: 1}, {t: 8, xt: 1}, {t: 4, xt: fork(5, 0, 0, 7, 4).value}]);
  const {t, xt, branch, component, noise} = state;
  const p = predecessor(t, xt);
  const forks = Array.from({length: 16}, (_, i) => fork(t, xt, i, component, noise));
  const chosen = forks[branch];
  const x = (v: number) => 180 + v * 148 / Math.max(2, Math.abs(xt), ...forks.map((f) => Math.abs(f.value)), ...p.centres.map(Math.abs));
  return <Notebook question="How can one noisy point lead to several earlier states?" reset={reset}
    controls={<div className="nb-stack">
      <button onClick={() => set({component: (component + 1) % 1000})}>Fork this point again</button>
      {t > 1 && <button onClick={() => set({noise: (noise + 1) % 1000})}>Replay Gaussian offsets only</button>}
      {t > 1 && <button onClick={() => set({t: t - 1, xt: chosen.value})}>Take the selected reverse step</button>}
      <Range label="Starting time t" value={t} min={1} max={8} step={1} onChange={(t) => set({t})} />
      <Range label="Noisy observation xₜ" value={xt} min={-8} max={8} step={0.05} format={fmt} onChange={(xt) => set({xt})} />
      <label>Select predecessor <select value={branch} onChange={(e) => set({branch: Number(e.target.value)})}>
        {forks.map((f, i) => <option key={i} value={i}>Branch {i + 1}: {fmt(f.value)}</option>)}
      </select></label>
    </div>}
    reading={<p>Branch {branch + 1} chose clean component {chosen.component === 0 ? "−1" : "+1"} (left chance {fmt(p.left * 100)}%). Centre {fmt(chosen.centre)} plus offset {fmt(chosen.displacement)} gives predecessor {fmt(chosen.value)}. Mixture mean {fmt(p.mean)}. Within-component variance {fmt(p.variance)}.</p>}
    working={<p>Eight transitions use α = .78, β = .22, Aₜ = αᵗ. Given a component x₀ and xₜ, the predecessor mean is {fmt(p.c0)}x₀ + {fmt(p.ct)}xₜ, with variance β(1−Aₜ₋₁)/(1−Aₜ). The component lottery uses the exact posterior under the discrete prior. A learned reverse kernel estimates a conditional distribution from examples. Component seed {component}; Gaussian seed {noise}.</p>}>
    <svg viewBox="0 0 360 240" role="img" aria-label={`All paths start at t ${t}, value ${fmt(xt)}. The selected path ends at t ${t - 1}, value ${fmt(chosen.value)}.`}>
      <path d="M26 49H334M26 145H334M26 190H334M180 34V201" stroke="#a8998a" strokeDasharray="4 3" fill="none" />
      {forks.map((v, i) => <path key={i} d={`M${x(xt)} 49L${x(v.centre)} 145L${x(v.value)} 190`} fill="none" stroke="#988575" strokeWidth="1" opacity="0.36" />)}
      <path d={`M${x(xt)} 49L${x(chosen.centre)} 145L${x(chosen.value)} 190`} fill="none" stroke="#a74733" strokeWidth="2.5" />
      <circle cx={x(xt)} cy="49" r="5" fill="#382e27" />
      {p.centres.map((v, i) => <rect key={i} x={x(v) - 4} y="141" width="8" height="8" fill="#48676b" />)}
      <path d={`M${x(p.mean)} 133l-5 8h10z`} fill="#382e27" />
      <circle cx={x(chosen.value)} cy="190" r="5" fill="#a74733" />
      <text x="24" y="27" fontSize="14">Observed xₜ at t = {t}</text>
      <text x="24" y="110" fontSize="14">□ Component centres · △ mixture mean</text>
      <text x="24" y="221" fontSize="14">Sampled xₜ₋₁ at t = {t - 1}</text>
    </svg>
  </Notebook>;
}
