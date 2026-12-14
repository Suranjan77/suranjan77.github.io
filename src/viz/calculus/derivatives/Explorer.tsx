"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { derivative, profile, secant } from "./experiment";

const spec = { x: [2, -2, 2, 0.1], precision: [0, 0, 18, 1], corner: [0, 0, 1, 1], tangent: [0, 0, 1, 1] } as const;
const xPos = (x: number) => 206 + x * 69;
const yPos = (y: number) => 159 - y * 18;
const graph = (x: number, y: number) => `${xPos(x)},${yPos(y)}`;
const number = (n: number | null) => n === null ? "unavailable" : String(Number(n.toPrecision(5)));
const colors = ["#355e5a", "#9f3e2b"];

export default function Explorer() {
  const { state, set, reset } = useExperiment(spec, [{}, { precision: 2 }, { corner: 1, x: 0 }, { precision: 17, tangent: 1 }, { corner: 1, x: 1, precision: 2 }]);
  const corner = !!state.corner;
  const h = 0.5 * 10 ** -state.precision;
  const baseY = profile(state.x, corner);
  const slopes = [-h, h].map((step) => secant(state.x, step, corner));
  const analytic = derivative(state.x, corner);
  const path = Array.from({ length: 101 }, (_, i) => {
    const x = -2.5 + i * 0.05;
    return graph(x, profile(x, corner));
  }).join(" ");

  return (
    <Notebook question="As the two secants close in, do their slopes agree?" reset={reset}
      controls={<>
        <Range label="Bring the jaws closer · separation |h|" value={state.precision} min={0} max={18} step={1} onChange={(precision) => set({ precision })} format={(n) => String(0.5 * 10 ** -n)} />
        <Choices label="Curve" options={["Smooth x²", "Corner |x|"]} value={state.corner} onChange={(next) => set({ corner: next, x: next ? 0 : 2 })} />
        <Range label="Centre x" value={state.x} min={-2} max={2} step={0.1} onChange={(x) => set({ x })} />
        <button onClick={() => set({ tangent: state.tangent ? 0 : 1 })}>{state.tangent ? "Hide analytic tangent" : "Compare with analytic tangent"}</button>
      </>}
      reading={<p>At x = {state.x}, signed steps −{number(h)} and +{number(h)} give slopes {number(slopes[0])} and {number(slopes[1])}. {slopes.includes(null) && "At this precision x + h rounds back to x on at least one side."} {state.tangent === 1 && (analytic === null ? "The two one-sided slopes differ, so no derivative exists." : `The analytic derivative is ${analytic}.`)}</p>}
      working={<p>The measured slope is [f(x + h) − f(x)] / h. For x², its exact algebraic simplification is 2x + h. For |x| at x = 0 left and right produce −1 and 1. A symmetric difference would average these to zero and hide their disagreement. On a computer, subtraction of nearly equal function values can lose precision.</p>}>
      <svg viewBox="0 0 410 343" role="img" aria-label="Curve with left and right secants, and an equal-axis common-run comparison of their measured slopes below.">
        <path d="M32 159H380 M206 32V171" stroke="#a3998b" />
        <polyline points={path} fill="none" stroke="#382e27" strokeWidth="2.7" />
        {state.tangent === 1 && analytic !== null && <path d={`M${graph(state.x - 0.42, baseY - 0.42 * analytic)} L${graph(state.x + 0.42, baseY + 0.42 * analytic)}`} stroke="#786d62" strokeDasharray="3 4" strokeWidth="2" />}
        {[-h, h].map((step, i) => {
          const endpoint = state.x + step;
          const rise = profile(endpoint, corner);
          return slopes[i] !== null && <g key={i} stroke={colors[i]} strokeWidth="2">
            <path d={`M${graph(state.x, baseY)} L${graph(endpoint, baseY)} L${graph(endpoint, rise)} Z`} fill="none" />
            <circle cx={xPos(endpoint)} cy={yPos(rise)} r="4" fill="#f3eadb" />
          </g>;
        })}
        <circle cx={xPos(state.x)} cy={yPos(baseY)} r="5" fill="#382e27" />
        <text x="15" y="20" fontSize="17">Measuring jaws</text>
        <line x1="15" x2="395" y1="189" y2="189" stroke="#aa9886" />
        <text x="15" y="211" fontSize="17">Slopes on a common run</text>
        <path d="M195 278H207 M207 222V334" stroke="#aa9886" strokeWidth="1" />
        {slopes.map((slope, i) => slope !== null && <g key={i} stroke={colors[i]} strokeWidth="3" strokeDasharray={i === 0 ? "5 3" : ""}>
          <path d={`M195 278 L207 ${278 - slope * 12}`} />
          <circle cx="207" cy={278 - slope * 12} r="3" fill="#f3eadb" />
        </g>)}
        <text x="15" y="242" fontSize="16" fill={colors[0]}>Dashed · left</text>
        <text x="15" y="264" fontSize="16" fill={colors[1]}>Solid · right</text>
        <text x="227" y="283" fontSize="16">Run = 1 · equal scales</text>
      </svg>
    </Notebook>
  );
}
