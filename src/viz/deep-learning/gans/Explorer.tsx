"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { judge, locations, optimalJudge, playerSnapshot, realPoints, uniformDensity } from "./players";

const spec = { a: [-2, -3, 3, 0.01], b: [-2, -3, 3, 0.01], d0: [0, -6, 6, 0.001], d1: [0, -6, 6, 0.001], d2: [0, -6, 6, 0.001], player: [0, 0, 1, 1], optimal: [0, 0, 1, 1] } as const;
const clamp = (n: number, max: number) => Math.max(-max, Math.min(max, n));
const fmt = (n: number) => Number(n.toFixed(4)).toString();
const left = (points: readonly number[]) => points.filter((x) => x >= -2.6 && x <= -1.4).length;
const right = (points: readonly number[]) => points.filter((x) => x >= 1.4 && x <= 2.6).length;

export default function Explorer() {
  const {state, set, reset} = useExperiment(spec, [{}, {b: 2}]);
  const {a, b, d0, d1, d2, player, optimal} = state;
  const coeff = [d0, d1, d2] as const;
  const run = playerSnapshot([a, b], coeff);
  const newCentres = [clamp(a - run.gGrad[0], 3), clamp(b - run.gGrad[1], 3)] as const;
  const newCoeff = coeff.map((v, i) => clamp(v - run.dGrad[i], 6)) as unknown as typeof coeff;
  const [ad, bd] = newCentres;
  const x = (v: number) => 180 + 47 * v;
  const y = (p: number) => 143 - 117 * p;
  const curve = (p: typeof coeff) => Array.from({length: 69}, (_, i) => {
    const v = -3.4 + i / 10;
    return `${x(v)},${y(judge(v, p).probability)}`;
  }).join(" ");
  const densityEdges = [...new Set([-2, 2, a, b].flatMap((v) => [v - 0.3, v + 0.3]))].sort((a, b) => a - b);
  const idealSegments = densityEdges.slice(1).flatMap((end, i) => {
    const start = densityEdges[i], mid = (start + end) / 2;
    const real = uniformDensity(mid, [-2, 2]), fake = uniformDensity(mid, [a, b]);
    if (!(real + fake)) return [];
    return [{start, end, value: optimalJudge(real, fake)}];
  });
  return <Notebook question="Can every generated point look plausible while an entire mode is missing?" reset={reset}
    controls={<div className="nb-stack">
      <Choices label="Select player" options={["Discriminator", "Generator"]} value={player} onChange={(player) => set({player})} />
      <button onClick={() => {
        const next = player ? {a: ad, b: bd} : {d0: newCoeff[0], d1: newCoeff[1], d2: newCoeff[2]};
        if (Object.values(next).every(Number.isFinite)) set(next);
      }}>{player ? "Update the generator" : "Update the discriminator"}</button>
      <Range label="Generated centre A" value={a} min={-3} max={3} step={0.01} onChange={(a) => set({a})} />
      <Range label="Generated centre B" value={b} min={-3} max={3} step={0.01} onChange={(b) => set({b})} />
      <div className="nb-row">
        <button onClick={() => set({a: -2, b: 2})}>Compare balanced centres</button>
        <button aria-pressed={!!optimal} onClick={() => set({optimal: 1 - optimal})}>{optimal ? "Hide optimal discriminator" : "Overlay optimal discriminator"}</button>
      </div>
    </div>}
    reading={<p>{player ? `Discriminator frozen. At centre B the curve has slope ${fmt(judge(b, coeff).slope)}. Its preview centre is ${fmt(bd)}.` : "Generator frozen. The dashed curve previews a discriminator-only update."} Discriminator loss {fmt(run.dLoss)}. Generator loss {fmt(run.gLoss)}.</p>}
    working={<p>Generated points are centre plus fixed jitter. D(x) = sigmoid(d₀ + d₁x/3 + d₂(x/3)²). The discriminator uses binary cross-entropy and the generator minimises −mean log D(G(z)). Updates freeze the other player, use rate 1 and stay inside the control bounds. For comparison, the optimal discriminator with equal real and fake class priors would be p_data/(p_data + p_gen) wherever the denominator is positive. The overlay uses the continuous uniform-jitter densities behind the fixed batch. Gaps mean neither density has mass there.</p>}>
    <svg viewBox="0 0 360 241" role="img" aria-label={`Generated coverage left ${left(run.fake)}, right ${right(run.fake)}, out of ${run.fake.length} points.`}>
      <rect x={x(-2.6)} y="26" width={x(1.2)-x(0)} height="164" fill="#ead6bd" /><rect x={x(1.4)} y="26" width={x(1.2)-x(0)} height="164" fill="#ead6bd" />
      <path d="M20 143H340M20 26V143M20 84.5H340" fill="none" stroke="#a8998a" />
      <polyline points={curve(coeff)} fill="none" stroke="#382e27" strokeWidth="2" />
      {!player && <polyline points={curve(newCoeff)} fill="none" stroke="#a74733" strokeDasharray="5 4" strokeWidth="2" />}
      {!!optimal && idealSegments.map(({start, end, value}) => <path key={start} d={`M${x(start)} ${y(value)}H${x(end)}`} stroke="#28584e" strokeDasharray="2 3" strokeWidth="3" />)}
      {!!player && [b, bd].map((v, i) => <circle key={i} cx={x(v)} cy={y(judge(v, coeff).probability)} r={i ? 6 : 3} fill={i ? "none" : "#a74733"} stroke="#a74733" />)}
      {realPoints.map((v, i) => <circle key={i} cx={x(v)} cy={157 + i % 3 * 5} r="2.8" fill="#48696d" />)}
      {run.fake.map((v, i) => <rect key={i} x={x(v)-2} y={181 + i % 5 * 4} width="4" height="4" fill="#a74733" />)}
      <text x="22" y="19" fontSize="14">D(x): probability of real</text><text x="8" y="90" fontSize="12">½</text>
      <text x="25" y="218" fontSize="14">● Real · ■ Generated</text>
      <text x="25" y="238" fontSize="14">Fixed bins around −2 and +2</text>
    </svg>
    {!!optimal && <p>Dotted steps show the optimal discriminator under the two continuous densities.</p>}
    <table><caption>Coverage of the two real modes</caption><thead><tr><th>Batch</th><th>Left</th><th>Right</th><th>Outside</th></tr></thead><tbody>
      <tr><th>Real</th><td>{left(realPoints)}</td><td>{right(realPoints)}</td><td>0</td></tr>
      <tr><th>Generated</th><td>{left(run.fake)}</td><td>{right(run.fake)}</td><td>{run.fake.length - left(run.fake) - right(run.fake)}</td></tr>
      <tr><th>Balanced reference</th><td>{left(locations([-2, 2]))}</td><td>{right(locations([-2, 2]))}</td><td>0</td></tr>
    </tbody></table>
  </Notebook>;
}
