"use client";

import { useId } from "react";
import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { binaryCases, binaryReadout, fitBinaryRows, fitLine, predict, sigmoid, type Line } from "./model";

const coefficientStep = 1e-9;
const spec = {
  data: [0, 0, 3, 1], mode: [1, 0, 1, 1], slope: [1, -4, 4, coefficientStep],
  intercept: [0, -5, 5, coefficientStep], row: [3, 0, 6, 1], gate: [.5, .01, .99, .01],
  pinned: [0, 0, 1, 1], pinnedSlope: [1, -4, 4, coefficientStep],
  pinnedIntercept: [0, -5, 5, coefficientStep], fit: [0, 0, 3, 1], iterations: [0, 0, 300, 1],
} as const;
const presets = [
  { mode: 0 }, { pinned: 1 }, { intercept: -4, pinned: 1 },
  { data: 1, row: 6, intercept: -2 }, { data: 2, row: 4, gate: .99 },
];
const n = (v: number) => v.toFixed(3);
const sx = (x: number) => 42 + (x + 2) * 58;
const py = (p: number) => 148 - p * 112;

export default function Explorer() {
  const frame = useId();
  const { state, set, reset } = useExperiment(spec, presets);
  const pinned = state.pinned ? { slope: state.pinnedSlope, intercept: state.pinnedIntercept } : null;
  const rows = binaryCases[state.data];
  const rowIndex = Math.min(state.row, rows.length - 1);
  const row = rows[rowIndex];
  const line = state;
  const now = binaryReadout(line, row, state.gate);
  const results = rows.map(item => binaryReadout(line, item, state.gate));
  const logistic = state.mode === 1;
  const metric = logistic ? "log" : "squared";
  const displayY = (fit: Line, x: number) => {
    const z = predict(fit, x);
    return py(logistic ? sigmoid(z) : z);
  };
  const curve = (fit: Line) => Array.from({ length: 101 }, (_, i) => {
    const x = -2 + i * .05;
    return `${sx(x)},${displayY(fit, x)}`;
  }).join(" ");
  const base = pinned && binaryReadout(pinned, row, state.gate);
  const totalLoss = results.reduce((sum, result) => sum + result[metric], 0);
  const scoreX = (z: number) => 44 + (z + 17) / 34 * 288;
  const probX = (p: number) => 44 + p * 288;
  function fit() {
    if (logistic) {
      const result = fitBinaryRows(rows);
      set({ slope: result.slope, intercept: result.intercept, fit: result.converged ? 2 : 3, iterations: result.iterations });
    } else {
      set({ ...fitLine(rows), fit: 1, iterations: 0 });
    }
  }

  return <Notebook question="If you move the decision gate, does a confident mistake cost less?" reset={reset}
    controls={<>
      <Choices label="Prediction model" options={["Raw line", "Sigmoid"]} value={state.mode} onChange={mode => { set({ mode, fit: 0 }); }} />
      <Choices label="Observations" options={["Overlap", "Confident mistake", "Fresh case", "Separable"]} value={state.data} onChange={data => { set({ data, row: [3, 6, 4, 2][data], fit: 0 }); }} />
      <div className="nb-row"><label>Follow row <select value={rowIndex} onChange={e => set({ row: Number(e.target.value) })}>{rows.map(([x, y], i) => <option key={i} value={i}>{i + 1} · x={x}, y={y}</option>)}</select></label></div>
      <Range label="Tilt the predictor (w)" value={state.slope} min={-4} max={4} step={.01} format={n} onChange={slope => set({ slope, fit: 0 })} />
      <Range label="Raise the predictor (b)" value={state.intercept} min={-5} max={5} step={.01} format={n} onChange={intercept => set({ intercept, fit: 0 })} />
      <div className="nb-row"><button onClick={() => set({ pinned: state.pinned ? 0 : 1, pinnedSlope: state.slope, pinnedIntercept: state.intercept })}>{pinned ? "Clear pinned fit" : "Pin manual fit"}</button><button onClick={fit}>Fit coefficients</button></div>
      {state.fit === 1 && <small>Closed-form least-squares fit.</small>}
      {state.fit > 1 && <small>{state.fit === 2 ? "Gradient tolerance reached" : "Iteration limit reached"} after {state.iterations} updates. Ridge penalty 0.05(w² + b²).</small>}
      {state.data === 3 && <small>Try increasing the positive slope with b = 0. Every label becomes more certain, and the unpenalised log loss keeps falling.</small>}
    </>}
    reading={<><p>Row {rowIndex + 1} has label <strong>{row[1]}</strong>. Its raw score is <strong>{n(now.z)}</strong> and the sigmoid assigns <strong>{n(now.assigned)}</strong> probability to its true label. Gate prediction <strong>{now.decision}</strong>.</p>
      <p>Squared error {n(now.squared)} · Log loss {n(now.log)}{base && ` · Pinned squared error ${n(base.squared)}, log loss ${n(base.log)}`}</p></>}
    working={<><p>Score z = wx + b. The raw prediction costs (z − y)². The sigmoid gives p = 1/(1 + exp(−z)). Binary log loss is −log of the probability assigned to the true label, computed here as softplus(z) − yz. The decision gate compares p ≥ t and does not enter either loss.</p><p>The plotted loss strip sums the row costs without the coefficient penalty. The explicit logistic fit minimises mean log loss plus 0.05(w² + b²); without that penalty, strictly separable observations allow log loss to approach zero by increasing coefficient magnitudes without reaching a finite optimum.</p></>}>
    <figure>
      <svg viewBox="0 0 376 315" role="img" aria-label={`Binary observations and ${logistic ? "sigmoid" : "raw line"}. Raw score ${n(now.z)} maps to probability ${n(now.p)} against threshold ${state.gate}.`}>
        <defs><clipPath id={frame}><rect x="40" y="18" width="294" height="160" /></clipPath></defs>
        {[0, 1].map(y => <g key={y}><line x1="42" x2="332" y1={py(y)} y2={py(y)} stroke="#b4a38d" strokeDasharray="4 4" /><text x="27" y={py(y) + 5} textAnchor="end" fontSize="14">{y}</text></g>)}
        <g clipPath={`url(#${frame})`}>
          {pinned && <polyline points={curve(pinned)} fill="none" stroke="#74695a" strokeDasharray="5 4" strokeWidth="2" />}
          <polyline points={curve(line)} fill="none" stroke="#25594e" strokeWidth="2.6" />
          <line x1={sx(row[0])} x2={sx(row[0])} y1={py(row[1])} y2={displayY(line, row[0])} stroke="#a44a34" strokeWidth="2" strokeDasharray="3 3" />
          {rows.map(([x, y], i) => <circle key={i} cx={sx(x)} cy={py(y)} r={i === rowIndex ? 7 : 4.5} fill={i === rowIndex ? "#a44a34" : "#382e27"} stroke="#f3eadb" strokeWidth="1.5" />)}
        </g>
        {[-2, -1, 0, 1, 2, 3].map(x => <text key={x} x={sx(x)} y="176" textAnchor="middle" fontSize="14">{x}</text>)}
        {pinned && <text x="329" y="22" textAnchor="end" fontSize="14">Dashed curve · pinned</text>}
        <text x="44" y="205" fontSize="15">Score z</text>
        <text x="332" y="205" textAnchor="end" fontSize="15">{n(now.z)}</text>
        <line x1="44" x2="332" y1="220" y2="220" stroke="#74695a" />
        <circle cx={scoreX(now.z)} cy="220" r="5" fill="#a44a34" />
        <text x="44" y="256" fontSize="15">Sigmoid probability p</text>
        <text x="332" y="256" textAnchor="end" fontSize="15">{n(now.p)}</text>
        <line x1="44" x2="332" y1="272" y2="272" stroke="#74695a" />
        <circle cx={probX(now.p)} cy="272" r="5" fill="#a44a34" />
        <line x1={probX(state.gate)} x2={probX(state.gate)} y1="263" y2="282" stroke="#382e27" strokeWidth="2" strokeDasharray="3 2" />
        <text x="44" y="302" fontSize="14">0</text><text x="332" y="302" textAnchor="end" fontSize="14">1</text>
        <text x="188" textAnchor="middle" y="302" fontSize="14">Dashed tick · gate {state.gate.toFixed(2)}</text>
      </svg>
      <Range label="Move the decision gate" value={state.gate} min={.01} max={.99} step={.01} onChange={gate => set({ gate })} />
      {totalLoss > 0 && <div aria-hidden="true" style={{ display: "flex", height: 12, marginBlock: 6 }}>{results.map((r, i) => <div key={i} style={{ width: `${100 * r[metric] / totalLoss}%`, background: i === rowIndex ? "#a44a34" : "#baad98", borderRight: r[metric] > 0 ? "1px solid #f3eadb" : undefined }} />)}</div>}
      <figcaption>Selected row {rowIndex + 1} · true label {row[1]} · gate predicts {now.decision}. Its {logistic ? "log loss" : "squared error"} is {n(now[metric])}. The strip shows row loss as a share of total {logistic ? "log loss" : "squared error"} ({n(totalLoss)}). The dark segment is the selected row.</figcaption>
    </figure>
  </Notebook>;
}
