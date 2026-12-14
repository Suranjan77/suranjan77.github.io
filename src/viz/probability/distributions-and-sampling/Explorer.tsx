"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { batchBins, sampleLaws } from "./experiment";

const spec = { law: [0, 0, 2, 1], u: [0.75, 0, 1, 0.001], previous: [-1, -1, 1, 0.001], start: [0, 0, 1, 0.001], width: [0.25, 0.05, 1, 0.05], count: [0, 0, 512, 32] } as const;
const format = (n: number) => Number(n.toFixed(4));
const polyline = (lo: number, hi: number, map: (x: number) => string) => Array.from({ length: 49 }, (_, i) => map(lo + (hi - lo) * i / 48)).join(" ");

export default function Explorer() {
  const { state, set, reset } = useExperiment(spec, [{}, { u: 0.25 }, { start: 0.75 }, { law: 2, u: 0.5 }, { count: 128 }, { law: 1, start: 0.75 }]);
  const law = sampleLaws[state.law];
  const start = Math.min(state.start, 1 - state.width);
  const end = start + state.width;
  const xLo = law.inverse(start);
  const xHi = law.inverse(end);
  const x = law.inverse(state.u);
  const xPos = (v: number) => 51 + 330 * v / law.end;
  const cdfY = (v: number) => 139 - 100 * v;
  const { bins, width } = batchBins(law, state.count);
  const largestDensity = Math.max(state.law === 0 ? 2 : 1, ...(state.count ? bins.map((n) => n / state.count / width) : []));
  const densityY = (v: number) => 291 - 92 * v / largestDensity;
  const ticks = state.law === 2 ? [0, 1, 2, 3] : [0, 0.25, 0.5, 0.75, 1];
  return (
    <Notebook question="What x interval receives the same quarter of uniform draws?" reset={reset}
      controls={<>
        <Range label="Slide this probability band · lower u" value={start} min={0} max={1 - state.width} step={0.001} onChange={(next) => set({ start: next })} />
        <Range label="Band mass" value={state.width} min={0.05} max={1} step={0.05} onChange={(next) => set({ width: next, start: Math.min(start, 1 - next) })} />
        <Choices label="Distribution" options={["Triangular", "Uniform", "Two intervals"]} value={state.law} onChange={(next) => set({ law: next, previous: -1 })} />
        <Range label="Move the percentile thread" value={state.u} min={0} max={1} step={0.001} onChange={(u) => set({ u, previous: state.u })} />
        <button disabled={state.count >= 512} onClick={() => set({ count: state.count + 32 })}>Draw 32 seeded samples</button>
      </>}
      reading={<p>Percentile u = {state.u} maps to x = {format(x)}. The band from {format(start)} to {format(end)} maps to {format(xLo)}–{format(xHi)} and carries mass {format(state.width)}. {state.law === 2 && "The empty interval contributes zero probability. "}{state.count > 0 && `Histogram from ${state.count} shared seeded draws.`}</p>}
      working={<p>For an interior uniform draw u, use the first x where F(x) ≥ u. At the band extremes use the support endpoints. For F(x) = x² the inverse is √u. The model mass over the mapped interval is F(b) − F(a). Each sample histogram height is count divided by total sample count and bin width.</p>}>
      <svg viewBox="0 0 410 320" role="img" aria-label="CDF and density aligned by x. A percentile thread goes from the probability axis to the CDF and down. The same probability band is shaded under the density.">
        <text x="51" y="22" fontSize="16">Cumulative probability F(x)</text>
        <text x="51" y="183" fontSize="16">Density</text>
        {ticks.map((v) => <g key={v}><path d={`M${xPos(v)} 39V291`} stroke="#d8c6b4" strokeDasharray="2 5" /><text x={xPos(v)} y="312" textAnchor="middle" fontSize="15">{v}</text></g>)}
        <path d="M51 39V139H381 M51 198V291H381" stroke="#776558" fill="none" />
        <text x="32" y="45" fontSize="14">1</text><text x="32" y="143" fontSize="14">0</text>
        <rect x="51" width="13" y={cdfY(end)} height={100 * state.width} fill="#ddb078" />
        <polyline points={polyline(0, law.end, (t) => `${xPos(t)},${cdfY(law.cdf(t))}`)} fill="none" stroke="#382e27" strokeWidth="2.5" />
        {[xLo, xHi].map((v, i) => <path key={i} d={`M51 ${cdfY(i ? end : start)} H${xPos(v)} V291`} stroke="#977645" strokeDasharray="4 4" fill="none" />)}
        <path d={`M51 ${cdfY(state.u)} H${xPos(x)} V291`} stroke="#9f3e2b" strokeWidth="2.5" fill="none" />
        <circle cx={xPos(x)} cy={cdfY(state.u)} r="4" fill="#9f3e2b" />
        {state.previous >= 0 && <circle cx={xPos(law.inverse(state.previous))} cy="291" r="5" stroke="#9f3e2b" fill="#f3eadb" />}
        {state.count > 0 && bins.map((count, i) => <rect key={i} x={xPos(i * width)} y={densityY(count / state.count / width)} width={330 * width / law.end} height={291 - densityY(count / state.count / width)} fill="#406b6245" stroke="#355e5a66" />)}
        {law.support.map(([lo, hi], i) => {
          const left = Math.max(lo, xLo);
          const right = Math.min(hi, xHi);
          const curve = (v: number) => `${xPos(v)},${densityY(law.density(v))}`;
          return <g key={i}>{right > left && <polygon points={`${xPos(left)},291 ${polyline(left, right, curve)} ${xPos(right)},291`} fill="#d9a65c65" />}
            <polyline points={`${xPos(lo)},291 ${polyline(lo, hi, curve)} ${xPos(hi)},291`} fill="none" stroke="#382e27" strokeWidth="2" />
          </g>;
        })}
      </svg>
    </Notebook>
  );
}
