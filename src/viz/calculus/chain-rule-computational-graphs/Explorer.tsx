"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { branchTrace } from "./experiment";

const spec = { x: [-1.5, -3, 1, 0.05], h: [0.1, -0.3, 0.3, 0.01], reverse: [0, 0, 1, 1], cover: [0, 0, 2, 1] } as const;
const format = (n: number) => Number(n.toFixed(4)).toString();

export default function Explorer() {
  const { state, set, reset } = useExperiment(spec, [{}, { x: -0.5 }, { reverse: 1 }, { h: -0.2 }, { cover: 2 }]);
  const trace = branchTrace(state.x, state.h);
  const terms = state.reverse ? trace.path : trace.firstOrder;
  const sum = terms[0] + terms[1];
  const shown = terms.map((term, i) => state.cover === i + 1 ? 0 : term);
  const origin = 196;
  const scale = 130 / Math.max(state.reverse ? 3 : 0.5, Math.abs(terms[0]), Math.abs(terms[1]), Math.abs(sum));
  const armA = origin + shown[0] * scale;
  const armB = armA + shown[1] * scale;

  return (
    <Notebook question="How can two active branches add up to zero sensitivity?" reset={reset}
      controls={<>
        <Range label="Nudge x · Δx" value={state.h} min={-0.3} max={0.3} step={0.01} onChange={(h) => set({ h })} />
        <Range label="Input x" value={state.x} min={-3} max={1} step={0.05} onChange={(x) => set({ x })} />
        <Choices label="Trace" options={["Forward change", "Reverse sensitivity"]} value={state.reverse} onChange={(reverse) => set({ reverse })} />
        <Choices label="Visible contribution" options={["Both paths", "Triple only", "Square only"]} value={state.cover} onChange={(cover) => set({ cover })} />
      </>}
      reading={<p>The square path gives {format(terms[0])}, the triple path gives {format(terms[1])}, and the complete {state.reverse ? "derivative" : "first-order change"} is {format(sum)}. {!!state.cover && <>The visible partial sum is {format(shown[0] + shown[1])}. </>}The exact finite change is {format(trace.derivative * state.h + trace.remainder)}, including a square remainder of {format(trace.remainder)}.</p>}
      working={<p>At the addition node both incoming derivatives are 1. Multiply along each branch to get 1 · 2x and 1 · 3. Reverse-mode autodiff adds both contributions at the shared input x. For finite h, the exact square branch changes by 2xh + h² and the triple branch by 3h.</p>}>
      <svg viewBox="0 0 410 318" role="img" aria-label="Two labelled branches from one x to one sum, followed by a signed addition diagram and a separate square remainder ruler.">
        <defs>
          <marker id="chain-path-arrow" viewBox="0 0 6 6" orient="auto-start-reverse" markerWidth="5" markerHeight="5" refX="5" refY="3"><path d="M0 0L6 3L0 6Z" fill="#382e27" /></marker>
          <marker id="chain-a" orient="auto" markerWidth="4" markerHeight="4" refX="3" refY="2"><path d="M0 0L4 2L0 4Z" fill="#9f3e2b" /></marker>
          <marker id="chain-b" orient="auto" markerWidth="4" markerHeight="4" refX="3" refY="2"><path d="M0 0L4 2L0 4Z" fill="#355e5a" /></marker>
        </defs>
        <path d="M67 80L149 37 M244 37L337 79 M67 84L149 122 M244 122L337 88" stroke="#382e27" fill="none"
          markerEnd={state.reverse ? undefined : "url(#chain-path-arrow)"} markerStart={state.reverse ? "url(#chain-path-arrow)" : undefined} />
        <rect x="14" y="62" width="53" height="40" rx="8" fill="#ebd6b9" stroke="#382e27" />
        <rect x="337" y="62" width="59" height="40" rx="8" fill="#ebd6b9" stroke="#382e27" />
        <rect x="149" y="22" width="95" height="30" rx="5" fill="#ead0c2" stroke="#9f3e2b" opacity={state.cover === 1 ? 0.35 : 1} />
        <rect x="149" y="107" width="95" height="30" rx="5" fill="#cddcd1" stroke="#355e5a" opacity={state.cover === 2 ? 0.35 : 1} />
        <g fontSize="17" textAnchor="middle">
          <text x="40" y="87">x</text>
          <text x="367" y="87">sum</text>
          <text x="197" y="42">x² · {format(trace.values[1])}</text>
          <text x="197" y="127">3x · {format(trace.values[2])}</text>
        </g>
        <text x="15" y="174" fontSize="16">{state.reverse ? "Add sensitivities" : "Add first-order changes"}</text>
        <path d="M16 242H394" stroke="#aa9886" />
        <path d={`M${origin} 186V248 M${origin + sum * scale} 231V249`} stroke="#382e27" strokeDasharray="3 3" />
        <path d={`M${origin} 201H${armA} V224`} stroke="#9f3e2b" strokeWidth="1.5" fill="none" />
        {shown[0] !== 0 && <path d={`M${origin} 201H${armA}`} stroke="#9f3e2b" strokeWidth="4" markerEnd="url(#chain-a)" />}
        {shown[1] !== 0 && <path d={`M${armA} 224H${armB}`} stroke="#355e5a" strokeWidth="4" markerEnd="url(#chain-b)" />}
        <circle cx={armB} cy="242" r="4" fill="#382e27" />
        <text x={origin} y="264" fontSize="16" textAnchor="middle">0</text>
        <text x="15" y="213" fontSize="15" fill="#9f3e2b">Square</text>
        <text x="389" y="233" fontSize="15" textAnchor="end" fill="#355e5a">Triple</text>
        <text x="15" y="293" fontSize="16">Remainder h² · enlarged</text>
        <rect x="209" y="280" width="180" height="16" fill="none" stroke="#aa9886" />
        <rect x="209" y="280" width={trace.remainder * 2000} height="16" fill="#9f3e2b" />
        <text x="209" y="314" fontSize="14">0</text><text x="389" y="314" fontSize="14" textAnchor="end">0.09</text>
      </svg>
    </Notebook>
  );
}
