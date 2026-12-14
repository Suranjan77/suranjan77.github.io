"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import type { Vec2 } from "@/viz/kit/math/vec";
import { bounded, clearHistory, lossAt, replay, suggest, type Method } from "./experiment";

const methods: Method[] = ["gradient", "momentum", "adam"];
const labels = ["Descent", "Momentum", "Adam"];
const colors = ["#65594a", "#9f3e2b", "#355e5a"];
const spec = { selected: [1, 0, 2, 1], count: [1, 0, 24, 1], a: [0.05, 0.01, 0.2, 0.005], b: [0.05, 0.01, 0.2, 0.005], c: [0.05, 0.01, 0.2, 0.005], clear: [1, 0, 1, 1] } as const;
const fmt = (n: number) => Number(n.toFixed(4));
const pair = (p: Vec2) => `(${fmt(p[0])}, ${fmt(p[1])})`;

export default function Explorer() {
  const { state, set, reset } = useExperiment(spec, [{ count: 0 }, {}, { selected: 0, a: 0.1 }, { selected: 2, count: 0 }, { selected: 0, a: 0.2, count: 3 }]);
  const rates = [state.a, state.b, state.c];
  const trails = methods.map((method, i) => replay(method, state.count, rates[i]));
  const current = trails.map((trail) => trail[trail.length - 1]);
  const selected = state.selected;
  const snapshot = current[selected];
  const kept = suggest(methods[selected], snapshot, rates[selected]);
  const cleared = suggest(methods[selected], clearHistory(snapshot.point), rates[selected]);
  const extent = Math.max(1.15, ...current.flatMap(({ point }) => point.map(Math.abs)), ...trails.flatMap((trail) => trail.flatMap(({ point }) => point.map(Math.abs))));
  const n = Math.max(extent, ...[kept.next.point, cleared.next.point].filter(bounded).flatMap((p) => p.map(Math.abs)));
  const xx = (v: number) => 195 + v * 161 / n;
  const yy = (v: number) => 153 - v * 101 / n;
  const points = ([x, y]: Vec2) => `${xx(x)},${yy(y)}`;
  const arrow = (p: Vec2) => `M${points(snapshot.point)} L${points(p)}`;
  const rateKey = ["a", "b", "c"][selected];

  return (
    <Notebook question="At the same point and gradient, what does clearing memory change?" reset={reset}
      controls={<>
        <Choices label="Inspect an optimiser" options={labels} value={selected} onChange={(index) => set({ selected: index })} />
        <div className="nb-row">
          <button disabled={!state.count} onClick={() => set({ count: state.count - 1 })}>Previous</button>
          <button disabled={state.count >= 24} onClick={() => set({ count: state.count + 1 })}>Advance once</button>
          <button disabled={state.count >= 24} onClick={() => set({ count: Math.min(24, state.count + 4) })}>Advance four</button>
        </div>
        <button onClick={() => set({ clear: state.clear ? 0 : 1 })}>{state.clear ? "Hide cleared copy" : "Clear history on one copy"}</button>
        <Range label={`${labels[selected]} learning rate`} value={rates[selected]} min={0.01} max={0.2} step={0.005} onChange={(rate) => set({ [rateKey]: rate })} />
      </>}
      reading={<>
        <p>{labels[selected]} · update {snapshot.time} · loss {fmt(lossAt(snapshot.point))}. At {pair(snapshot.point)} the gradient is {pair(kept.gradient)}. The kept history proposes {pair(kept.displacement)}. {!!state.clear && `Clearing it proposes ${pair(cleared.displacement)}.`} {!bounded(kept.next.point) && "The next step would leave the ±5 domain. The trail stops here."}</p>
        <p>Stored first moment {pair(snapshot.first)}{selected === 2 && <> · second moment {pair(snapshot.second)}</>}.</p>
      </>}
      working={<p>Gradient g = (x, 20y). Momentum stores v ← 0.9v + g and subtracts ηv. Adam stores m ← 0.9m + 0.1g and s ← 0.999s + 0.001g². At update t use m/(1−0.9ᵗ) divided by √[s/(1−0.999ᵗ)] + 10⁻⁸ per coordinate. Clearing the copy resets both accumulators and the clock.</p>}>
      <svg viewBox="0 0 390 306" role="img" aria-label="Three optimiser trails in the same quadratic valley. Solid and dashed arrows from one shared point show the kept and cleared next updates.">
        <defs>
          <clipPath id="optimiser-domain"><rect x="19" y="31" width="352" height="242" /></clipPath>
          <marker id="kept-step" orient="auto" markerWidth="5" markerHeight="5" refX="4" refY="2.5"><path d="M0 0L5 2.5L0 5Z" fill="#9f3e2b" /></marker>
          <marker id="cleared-step" orient="auto" markerWidth="5" markerHeight="5" refX="4" refY="2.5"><path d="M0 0L5 2.5L0 5Z" fill="#382e27" /></marker>
        </defs>
        <text x="18" y="20" fontSize="16">f = (x² + 20y²)/2</text>
        <text x="370" y="20" fontSize="16" textAnchor="end">Axes ±{fmt(n)}</text>
        <g clipPath="url(#optimiser-domain)">
          <path d="M18 153H372 M195 32V273" stroke="#bbaa98" />
          {[0.25, 0.5, 1, 2].map((r) => <ellipse key={r} cx="195" cy="153" rx={161*r} ry={101*r/Math.sqrt(20)} fill="none" stroke="#a99887" />)}
          {trails.map((trail, i) => <g key={i} stroke={colors[i]} strokeWidth={selected === i ? 3 : 1.5}>
            <polyline points={trail.map(({ point }) => points(point)).join(" ")} fill="none" strokeDasharray={i === 0 ? "3 4" : i === 2 ? "7 3" : undefined} />
            <circle cx={xx(current[i].point[0])} cy={yy(current[i].point[1])} r={selected === i ? 7 : 4} fill="#f3eadb" />
          </g>)}
          {bounded(kept.next.point) && <path d={arrow(kept.next.point)} stroke="#9f3e2b" strokeWidth="3.5" markerEnd="url(#kept-step)" />}
          {!!state.clear && bounded(cleared.next.point) && <path d={arrow(cleared.next.point)} stroke="#382e27" strokeWidth="3" strokeDasharray="4 3" markerEnd="url(#cleared-step)" />}
        </g>
        <text x="18" y="295" fontSize="16" fill="#9f3e2b">━ Kept history</text>
        {!!state.clear && <text x="191" y="295" fontSize="16">– – Cleared history</text>}
      </svg>
    </Notebook>
  );
}
