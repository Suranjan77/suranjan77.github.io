"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { compareModels, dividedModel } from "./experiment";
import { surprisal } from "./model";

const data = [[0.5, 0.25, 0.25], [0.5, 0.5], [0.75, 0.25]];
const symbols = ["A", "B", "C"];
const spec = { data: [0, 0, 2, 1], left: [100, 0, 300, 1], right: [200, 0, 300, 1], symbol: [0, 0, 2, 1], pin: [0, 0, 1, 1], pinA: [100, 0, 300, 1], pinB: [200, 0, 300, 1], compare: [0, 0, 1, 1] } as const;
const fmt = (n: number) => Number.isFinite(n) ? String(Number(n.toFixed(4))) : "∞";

export default function Explorer() {
  const { state, set, reset } = useExperiment(spec, [{}, { data: 1, left: 225, compare: 1 }, { data: 2, left: 150, compare: 1 }, { data: 1, left: 300 }]);
  const p = data[state.data];
  const q = dividedModel(state.left, state.right, p.length === 2);
  const { heights, reference, terms, entropy, total, kl } = compareModels(p, q);
  const pinned = surprisal(dividedModel(state.pinA, state.pinB, p.length === 2));
  const selected = Math.min(state.symbol, p.length - 1);
  const cuts = p.map((_, i) => p.slice(0, i).reduce((a, b) => a + b, 0));
  const x = (v: number) => 48 + 324 * v;
  const y = (v: number) => 232 - 33 * Math.min(v, 5.8);
  const maxA = p.length === 2 ? 300 : state.right;
  const minB = Math.min(state.left, state.right);
  const match = () => set({ left: Math.round(p[0] * 300), right: Math.round((p[0] + p[1]) * 300) });
  const gainedArea = terms.reduce((sum, t) => sum + Math.max(0, t), 0);
  const savedArea = terms.reduce((sum, t) => sum - Math.min(0, t), 0);
  const compareScale = 324 / Math.max(0.5, Math.min(gainedArea, 10));

  return (
    <Notebook question="How many extra bits does the prediction cost on these same outcomes?" reset={reset}
      controls={<>
        <Range label="Move the model divider after A" value={Math.min(state.left, maxA)} min={0} max={maxA} step={1} onChange={(left) => set({ left })} format={(n) => fmt(n/300)} />
        {p.length === 3 && <Range label="Move the model divider after B" value={state.right} min={minB} max={300} step={1} onChange={(right) => set({ right })} format={(n) => fmt(n/300)} />}
        <div className="nb-row">
          <button onClick={match}>Match p</button>
          <button onClick={() => set(state.pin ? { pin: 0 } : { pin: 1, pinA: state.left, pinB: state.right })}>{state.pin ? "Clear pinned costs" : "Pin current costs"}</button>
        </div>
        <button onClick={() => set({ compare: state.compare ? 0 : 1 })}>{state.compare ? "Hide joined areas" : "Overlay saved and extra areas"}</button>
        <Choices label="Data distribution p" options={["½, ¼, ¼", "½, ½", "¾, ¼"]} value={state.data}
          onChange={(next) => set({ data: next, left: next ? 150 : 100, right: next ? 300 : 200, pin: 0, symbol: 0 })} />
        <Choices label="Read symbol" options={symbols.slice(0, p.length)} value={selected} onChange={(symbol) => set({ symbol })} />
      </>}
      reading={<p>Symbol {symbols[selected]} has width p = {fmt(p[selected])} and predicted probability q = {fmt(q[selected])}. Its signed cost change is {fmt(terms[selected])} bits per symbol. Across all symbols, {fmt(entropy)} data entropy + {fmt(kl)} extra = {fmt(total)} bits per symbol.</p>}
      working={<p>Each rectangle has width pᵢ and height −log₂ qᵢ. Its area is the expected number of bits paid on symbol i. Subtract the matched area −pᵢ log₂ pᵢ to get the signed contribution pᵢ log₂(pᵢ/qᵢ). Positive pᵢ with qᵢ = 0 gives infinite cost. A zero-mass data symbol contributes zero. Multiply bits by ln 2 to convert to nats.</p>}>
      <svg viewBox={`0 0 410 ${state.compare ? 391 : 313}`} role="img" aria-label="Probability-weighted cost rectangles. Opposite hatching distinguishes savings and extra cost compared with the matched prediction.">
        <defs>
          <pattern id="cost-gained" patternUnits="userSpaceOnUse" width="6" height="6"><path d="M0 6L6 0" stroke="#9f3e2b" strokeWidth="2" /></pattern>
          <pattern id="cost-saved" patternUnits="userSpaceOnUse" width="6" height="6"><path d="M0 0L6 6" stroke="#355e5a" strokeWidth="2" /></pattern>
        </defs>
        <text x="48" y="20" fontSize="16">Surprise · bits on each occurrence</text>
        {[0, 1, 2, 3, 4, 5].map((n) => <g key={n}><line x1="43" x2="372" y1={y(n)} y2={y(n)} stroke="#ccbbab" /><text x="39" y={y(n)+5} textAnchor="end" fontSize="15">{n}</text></g>)}
        {p.map((mass, i) => {
          const left = x(cuts[i]);
          const width = mass * 324;
          const top = y(heights[i]);
          const baseline = y(reference[i]);
          const gained = heights[i] > reference[i];
          return <g key={i}>
            <rect x={left} y={baseline} width={width} height={232-baseline} fill="#dec49b9c" stroke="#856e50" />
            <rect x={left} y={Math.min(top, baseline)} width={width} height={Math.abs(top-baseline)} fill={gained ? "url(#cost-gained)" : "url(#cost-saved)"} />
            <path d={`M${left} 232V${top} M${left+width} ${top}V232`} fill="none" stroke={i === selected ? "#382e27" : "#88796a"} />
            {heights[i] <= 5.8 ? <path d={`M${left} ${top}h${width}`} stroke="#382e27" strokeWidth={i === selected ? 3 : 1.5} /> :
              <text x={left+width/2} y={top} textAnchor="middle" fontSize="18">{Number.isFinite(heights[i]) ? "↑" : "↑ ∞"}</text>}
            {!!state.pin && <path d={`M${left} ${y(pinned[i])}h${width}`} stroke="#382e27" strokeWidth="2" strokeDasharray="5 4" />}
            <text x={left+width/2} y="257" textAnchor="middle" fontSize="16" fontWeight={i === selected ? 700 : 400}>{symbols[i]} · p {fmt(mass)}</text>
          </g>;
        })}
        <text x="48" y="291" fontSize="16" fill="#9f3e2b">╱ Extra area</text>
        <text x="215" y="291" fontSize="16" fill="#355e5a">╲ Saved area</text>
        {!!state.compare && <g>
          <text x="48" y="320" fontSize="16">Areas reshaped at a common scale</text>
          <rect x="48" y="335" width={compareScale * Math.min(gainedArea, 10)} height="22" fill="url(#cost-gained)" />
          <rect x="48" y="335" width={compareScale * savedArea} height="22" fill="#f3eadb" />
          <rect x="48" y="335" width={compareScale * savedArea} height="22" fill="url(#cost-saved)" />
          <path d={`M${48 + compareScale * Math.min(gainedArea, 10)} 335h8m-5-4 5 4-5 4`} fill="none" stroke="#9f3e2b" visibility={Number.isFinite(gainedArea) ? "hidden" : "visible"} />
          <text x="48" y="379" fontSize="16">Uncovered extra cost · {fmt(kl)} bits</text>
        </g>}
      </svg>
    </Notebook>
  );
}
