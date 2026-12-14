"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { lossAt, predictLoss } from "./experiment";

const spec = { x: [1, -2, 2, 0.05], h: [0.5, -2, 2, 0.05], quadratic: [0, 0, 1, 1], pin: [0, -2, 2, 0.05], hasPin: [0, 0, 1, 1] } as const;
const f = (value: number) => Number(value.toFixed(4));

export default function Explorer() {
  const { state, set, reset } = useExperiment(spec, [{}, { h: -0.5 }, { x: 0, h: 2 }, { quadratic: 1 }, { h: 1, pin: 0.5, hasPin: 1 }]);
  const x = state.x;
  const h = state.h;
  const quadratic = !!state.quadratic;
  const prediction = predictLoss(x, h, quadratic);
  const pin = predictLoss(x, state.pin, quadratic);
  const values = [prediction.linear, prediction.second, prediction.actual, ...(state.hasPin ? [pin.linear, pin.second, pin.actual] : [])];
  const domain = Math.max(Math.abs(h), state.hasPin ? Math.abs(state.pin) : 0, 0.75);
  const samples = Array.from({ length: 81 }, (_, i) => (i / 40 - 1) * domain);
  const extent = samples.flatMap((step) => {
    const p = predictLoss(x, step, quadratic);
    return [lossAt(x + step, quadratic), p.linear, p.second];
  });
  const lo = Math.min(...extent) - 0.2;
  const hi = Math.max(...extent) + 0.2;
  const px = (v: number) => 206 + 171 * v / domain;
  const py = (v: number) => 221 - 176 * (v - lo) / (hi - lo);
  const poly = (fn: (step: number) => number) => samples.map((step) => `${px(step)},${py(fn(step))}`).join(" ");
  const lower = Math.min(...values) - Math.max(0.08, (Math.max(...values) - Math.min(...values)) * 0.1);
  const upper = Math.max(...values) + Math.max(0.08, (Math.max(...values) - Math.min(...values)) * 0.1);
  const ladderX = (v: number) => 36 + 335 * (v - lower) / (upper - lower);
  const endpoints = [
    { value: prediction.linear, color: "#5f584f", dy: 0 }, { value: prediction.second, color: "#355e5a", dy: 8 },
    { value: prediction.actual, color: "#9f3e2b", dy: 16 },
  ];

  return (
    <Notebook question="How far can you move the endpoint before the local prediction fails?" reset={reset}
      controls={<>
        <Range label="Move the endpoint · signed step h" value={h} min={-2} max={2} step={0.05} onChange={(step) => set({ h: step })} />
        <Choices label="Loss" options={["Cubic x³ − 3x", "Quadratic x²"]} value={state.quadratic} onChange={(next) => set({ quadratic: next, hasPin: 0 })} />
        <Range label="Expansion centre" value={x} min={-2} max={2} step={0.05} onChange={(centre) => set({ x: centre, hasPin: 0 })} />
        <div className="nb-row">
          <button onClick={() => set(state.hasPin ? { hasPin: 0 } : { hasPin: 1, pin: h })}>{state.hasPin ? "Clear pinned endpoint" : "Pin endpoint"}</button>
          <button disabled={x + h < -2 || x + h > 2} onClick={() => set({ x: x + h, h: 0, hasPin: 0 })}>Re-centre here</button>
        </div>
      </>}
      reading={<p>At x + h = {f(x+h)}, the linear prediction is {f(prediction.linear)}, curvature adds {f(prediction.curvature)}, and the remaining signed error is {f(prediction.residual)}. The true value is {f(prediction.actual)}. {prediction.linear === prediction.second && "The two predictions share a tick. "}{!!state.hasPin && `Pinned comparison at h = ${state.pin}.`}</p>}
      working={<p>Expand about x: f(x+h) ≈ f(x) + h f′(x) + h² f″(x)/2. The cubic example has exactly one omitted term, h³. For the quadratic every higher derivative vanishes. The endpoint detail uses a magnified vertical-value scale turned horizontally, so nearly coincident predictions remain visible.</p>}>
      <svg viewBox="0 0 410 347" role="img" aria-label="Loss curve and local predictions joined at the expansion centre, with matching endpoint marks and a magnified value ruler.">
        <text x="18" y="21" fontSize="16">Expansion at x = {x}</text>
        <path d={`M36 221H376 M206 40V221 M${px(h)} 40V221`} stroke="#baaa98" strokeDasharray="3 4" />
        <polyline points={poly((step) => predictLoss(x, step, quadratic).linear)} fill="none" stroke="#5f584f" strokeDasharray="3 5" strokeWidth="2" />
        <polyline points={poly((step) => lossAt(x+step, quadratic))} fill="none" stroke="#9f3e2b" strokeWidth="3" />
        <polyline points={poly((step) => predictLoss(x, step, quadratic).second)} fill="none" stroke="#355e5a" strokeDasharray="8 5" strokeWidth="2.5" />
        {!!state.hasPin && <path d={`M${px(state.pin)} 40V221`} stroke="#8d7964" strokeDasharray="8 4" />}
        {endpoints.map(({ value, color, dy }) => <line key={dy} x1={px(h)-5} x2={px(h)+5} y1={py(value)} y2={py(value)} stroke={color} strokeWidth="3" />)}
        <circle cx="206" cy={py(prediction.start)} r="5" fill="#382e27" />
        <text x="18" y="249" fontSize="16">Endpoint detail · f(x + h)</text>
        <path d="M36 291H371" stroke="#aa9886" />
        {state.hasPin === 1 && [pin.linear, pin.second, pin.actual].map((v, i) => <circle key={i} cx={ladderX(v)} cy="291" r="5" fill="#f3eadb" stroke={endpoints[i].color} />)}
        {endpoints.map(({ value, color, dy }) => <path key={dy} d={`M${ladderX(value)} ${268 + dy}V306`} stroke={color} strokeWidth="3" strokeDasharray={dy === 0 ? "3 4" : dy === 8 ? "7 4" : undefined} />)}
        <text x="18" y="332" fontSize="16" fill="#5f584f">·· Linear</text>
        <text x="125" y="332" fontSize="16" fill="#355e5a">– – Quadratic</text>
        <text x="281" y="332" fontSize="16" fill="#9f3e2b">━ True loss</text>
      </svg>
    </Notebook>
  );
}
