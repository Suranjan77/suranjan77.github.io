"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { evaluate, maxError, sampleXs } from "./model";
import { curve, interpolation, removeRectifiers, traceHinge } from "./hinges";

const spec = { pieces: [3, 3, 6, 1], hinge: [0, 0, 4, 1], offset: [0, -1, 1, 0.25], jump: [0, -6, 4, 0.25], probe: [-0.5, -3, 3, 0.25], linear: [0, 0, 1, 1], error: [0, 0, 2, 1] } as const;
const xs = sampleXs();
const fmt = (n: number) => Number(n.toFixed(3)).toString();

export default function Explorer() {
  const { state, set, reset } = useExperiment(spec, [{}, { jump: 1 }, { jump: 1, linear: 1 }, { pieces: 5 }, { error: 1 }]);
  const { pieces, offset, jump, probe, linear, error } = state;
  const hinge = Math.min(state.hinge, pieces - 2);
  const knots = Array.from({length: pieces + 1}, (_, i) => -3 + 6 * i / pieces);
  const fitted = interpolation(knots);
  const t = fitted.kinks[hinge] + offset;
  const custom = traceHinge(fitted, hinge, t, jump);
  const net = linear ? removeRectifiers(custom) : custom;
  const reference = linear ? removeRectifiers(fitted) : fitted;
  const y = evaluate(net, probe), previous = evaluate(reference, probe);
  const ramp = (x: number) => custom.weights[hinge] * (linear ? x - t : Math.max(0, x - t));
  const tracing = ramp(probe);
  const comparison = error === 2 ? y - tracing : error === 1 ? curve(probe) : previous;
  const knotsShown = [-3, ...custom.kinks.toSorted((a, b) => a - b), 3];
  const bounds = Math.max(2, ...knotsShown.flatMap((x) => [Math.abs(evaluate(net, x)), Math.abs(evaluate(reference, x)), error === 2 ? Math.abs(evaluate(net, x) - ramp(x)) : 0]));
  const px = (x: number) => 27 + (x + 3) * 51;
  const py = (y: number) => 115 - y * 87 / bounds;
  const line = (points: readonly number[], f: (x: number) => number) => points.map((x) => `${px(x)},${py(f(x))}`).join(" ");
  function moveHinge(clientX: number, svg: SVGSVGElement) {
    const box = svg.getBoundingClientRect();
    const x = ((clientX - box.left) * 360 / box.width - 27) / 51 - 3;
    set({offset: x - fitted.kinks[hinge]});
  }
  return <Notebook question="Where does a hinge begin changing the fit?" reset={reset}
    controls={<div className="nb-stack">
      <Range label="Change the hinge slope jump" value={jump} min={-6} max={4} step={0.25} onChange={(jump) => set({ jump })} />
      <Choices label="View the local difference" options={["Against fitted baseline", "Against target curve", "Remove this unit"]} value={error} onChange={(error) => set({ error })} />
      <Range label="Probe x" value={probe} min={-3} max={3} step={0.25} onChange={(probe) => set({probe})} />
      <Range label="Move selected hinge" value={offset} min={-1} max={1} step={0.25} onChange={(offset) => set({offset})} />
      <Range label="Fitted pieces" value={pieces} min={3} max={6} step={1} onChange={(pieces) => set({pieces})} />
      <Choices label="Hinge number" options={fitted.kinks.map((_, i) => String(i + 1))} value={hinge} onChange={(hinge) => set({hinge})} />
      <Choices label="Hidden units" options={["ReLU", "Identity"]} value={linear} onChange={(linear) => set({linear})} />
    </div>}
    reading={<p>At x = {probe}, hinge {hinge + 1} contributes {fmt(tracing)}. The change from the fitted baseline is {fmt(y - previous)}. The target error here is {fmt(y - curve(probe))}. Maximum absolute target error on 121 samples is {fmt(maxError(net, curve, xs))}.</p>}
    working={<p>f(x) = b + mx + Σcᵢ max(0, x − tᵢ). Fit the target x²/4 − ¾ by joining its values at equally spaced knots. Each cᵢ is the change between neighbouring slopes. Identity units replace every max(0, x − tᵢ) with x − tᵢ. The graph uses exact fitted vertices and draws the target at sample points.</p>}>
    <svg viewBox="0 0 360 251" role="img" aria-label={`At x ${probe}, fitted value ${fmt(y)}, baseline ${fmt(previous)}, target ${fmt(curve(probe))}.`}>
      <path d="M27 115H333M180 22V208" stroke="#a8998a" fill="none" />
      <polyline points={line(xs, curve)} stroke="#557073" strokeDasharray="2 4" strokeWidth="2" fill="none" />
      <polyline points={line(knots, (x) => evaluate(reference, x))} stroke="#867568" strokeDasharray="7 3" strokeWidth="2" fill="none" />
      <polyline points={line(knotsShown, (x) => evaluate(net, x))} stroke="#382e27" strokeWidth="2.5" fill="none" />
      {error === 2 && <polyline points={line(knotsShown, (x) => evaluate(net, x) - ramp(x))} stroke="#a74733" strokeDasharray="3 3" strokeWidth="2" fill="none" />}
      <path d={`M${px(probe)},${py(y)}V${py(comparison)}`} stroke="#a74733" strokeWidth="5" />
      <path d={`M${px(t)},205v10 l-5 5h10l-5 -5`} fill="#a74733" stroke="#a74733" />
      <circle cx={px(probe)} cy={py(y)} r="4" fill="#a74733" />
      <text x="27" y="205" fontSize="14">−3</text><text x="322" y="205" fontSize="14">3</text>
      <text x="180" y="241" textAnchor="middle" fontSize="14">Drag ▲ hinge at {fmt(t)} · probe at {probe}</text>
      <rect x={px(t) - 23} y="191" width="46" height="46" fill="transparent" style={{cursor: "ew-resize", touchAction: "pan-y"}}
        onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) moveHinge(event.clientX, event.currentTarget.ownerSVGElement!);
        }} />
    </svg>
    <p>Solid fit · dashed original fit · dotted target<br />Probe gap {fmt(y - comparison)} {error === 2 ? "from the fit with this unit removed" : error === 1 ? "from target" : "from original fit"}</p>
  </Notebook>;
}
