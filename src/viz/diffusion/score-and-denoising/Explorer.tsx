"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { twoPointPosterior } from "./posterior";

const spec = { y: [0.3, -3, 3, 0.01], sigma: [0.6, 0.25, 2, 0.05], log: [1, 0, 1, 1] } as const;
const fmt = (n: number) => Number(n.toFixed(4)).toString();
const percent = (p: number) => p > 0 && p < 0.000001 ? "<0.0001%" : `${fmt(p * 100)}%`;

export default function Explorer() {
  const {state, set, reset} = useExperiment(spec, [{}, {y: 0}, {y: 0, sigma: 2}, {y: 2.5}, {log: 0}]);
  const {y, sigma, log} = state;
  const p = twoPointPosterior(y, sigma);
  const values = Array.from({length: 121}, (_, i) => {
    const l = twoPointPosterior(-3 + i * 0.05, sigma).logDensity;
    return log ? l : Math.exp(l);
  });
  const low = Math.min(...values), high = Math.max(...values);
  const x = (v: number) => 180 + 49 * v;
  const dy = (v: number) => 207 - 70 * (v - low) / (high - low);
  const observedDensity = log ? p.logDensity : Math.exp(p.logDensity);
  const slope = log ? p.score : p.score * observedDensity;
  const r0 = Math.max(-3 - y, -0.35), r1 = Math.min(3 - y, 0.35);
  return <Notebook question="Can the denoised mean sit where there was no clean point?" reset={reset}
    controls={<div className="nb-stack">
      <Range label="Move the observation y" min={-3} max={3} step={0.01} value={y} onChange={(y) => set({y})} />
      <Range label="Additive noise scale σ" min={0.25} max={2} step={0.05} value={sigma} onChange={(sigma) => set({sigma})} />
      <Choices label="Density scale" options={["Density", "Log density"]} value={log} onChange={(log) => set({log})} />
      <button onClick={() => set({y: 0})}>Compare at the midpoint</button>
    </div>}
    reading={<p>Posterior weights: left {percent(p.left)}, right {percent(p.right)}. The mean is {fmt(p.mean)}. The shift from y is {fmt(p.mean - y)}, equal to σ² × score ({fmt(p.score)}).</p>}
    working={<p>Noise is additive: y = x + σε. A source weight is its prior ½ times its Gaussian likelihood. Log weights are {fmt(p.logLeft)} and {fmt(p.logRight)}. Normalise them with log-sum-exp. With clean support −1 and +1, E[x|y] is right weight minus left weight. E[x|y] = y + σ²∂ᵧ log p(y). The score uses log density in both views.</p>}>
    <svg viewBox="0 0 360 245" role="img" aria-label={`Clean points minus one and plus one, observed y ${y}, posterior mean ${fmt(p.mean)}.`}>
      <path d="M33 75H327M33 207H327" stroke="#a8998a" />
      <path d={`M${x(y)} 70V207`} stroke="#867568" strokeDasharray="4 4" />
      {([-1, 1] as const).map((v) => {
        const w = v < 0 ? p.left : p.right;
        return <g key={v}><rect x={x(v) - 13} y={75 - 49 * w} width="26" height={49 * w} fill="#48676b" opacity="0.72" />
          <circle cx={x(v)} cy="75" r="5" fill="#382e27" /><text x={x(v)} y="20" textAnchor="middle" fontSize="13">{percent(w)}</text>
          <text x={x(v)} y="98" textAnchor="middle" fontSize="14">{v}</text></g>;
      })}
      <path d={`M${x(p.mean)} 61l-5 8h10z`} fill="#a74733" /><circle cx={x(y)} cy="75" r="6" fill="none" stroke="#a74733" strokeWidth="2" />
      <path d={`M${x(y)} 112H${x(p.mean)}m0 -5v10`} stroke="#a74733" strokeWidth="2.5" />
      <text x="38" y="128" fontSize="14">{log ? "Log density" : "Density"} and tangent at y</text>
      <polyline points={values.map((v, i) => `${x(-3 + i * 0.05)},${dy(v)}`).join(" ")} stroke="#382e27" strokeWidth="2" fill="none" />
      <path d={`M${x(y + r0)} ${dy(observedDensity + r0 * slope)}L${x(y + r1)} ${dy(observedDensity + r1 * slope)}`} stroke="#a74733" strokeWidth="2" />
      <text x="34" y="235" fontSize="14">● Clean support · △ Mean · ○ Drag observation</text>
      <rect x="10" y="52" width="340" height="46" fill="transparent" style={{cursor: "ew-resize", touchAction: "pan-y"}}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          const box = event.currentTarget.ownerSVGElement!.getBoundingClientRect();
          set({y: ((event.clientX - box.left) * 360 / box.width - 180) / 49});
        }}
        onPointerMove={(event) => {
          if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
          const box = event.currentTarget.ownerSVGElement!.getBoundingClientRect();
          set({y: ((event.clientX - box.left) * 360 / box.width - 180) / 49});
        }} />
    </svg>
    <p>Log(prior × likelihood): left {fmt(p.logLeft)} · right {fmt(p.logRight)}.</p>
  </Notebook>;
}
