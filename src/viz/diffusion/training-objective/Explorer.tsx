"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { batchLoss, makeBatch } from "./batch";

const spec = {
  time: [1, 0, 2, 1], seed: [11, 0, 999, 1], mode: [1, 0, 2, 1], index: [0, 0, 7, 1], hide: [0, 0, 1, 1],
  low: [0, -2, 2, 0.001], medium: [0, -2, 2, 0.001], high: [0, -2, 2, 0.001],
} as const;
const alphaLevels = [0.8, 0.5, 0.2];
const keys = ["low", "medium", "high"] as const;
const fmt = (n: number) => Number(n.toFixed(4)).toString();

export default function Explorer() {
  const {state, set, reset} = useExperiment(spec, [{}, {mode: 0}]);
  const {time, seed, mode, index, hide} = state;
  const alpha = alphaLevels[time], key = keys[time], w = state[key];
  const snapshot = batchLoss(makeBatch(alpha, seed, mode), w);
  const i = Math.min(index, snapshot.rows.length - 1), draw = snapshot.rows[i];
  const range = Math.max(2, ...snapshot.rows.flatMap(({noisy, noise}) => [2 * Math.abs(noisy), Math.abs(noise)]));
  const x = (n: number) => 180 + n * 135 / range;
  const side = (residual: number) => Math.abs(residual) * 48 / range;
  const squares = mode ? [snapshot.rows[0], snapshot.rows.at(-1)!] : [draw];
  return <Notebook question="Which target does the loss compare with the prediction?" reset={reset}
    controls={<div className="nb-stack">
      <Range label="Adjust predictor w at this time" value={w} min={-2} max={2} step={0.001} onChange={(w) => set({[key]: w})} />
      <Choices label="Cumulative signal A" options={[".8", ".5", ".2"]} value={time} onChange={(time) => set({time})} />
      <Choices label="Batch" options={["Seeded Gaussian", "Opposite targets", "Three positive, one negative"]} value={mode} onChange={(mode) => set({mode, index: 0})} />
      <label>Selected draw <select value={i} onChange={(e) => set({index: Number(e.target.value)})}>{snapshot.rows.map((_, j) => <option key={j} value={j}>Draw {j + 1}</option>)}</select></label>
      <div className="nb-row">
        <button onClick={() => set({[key]: Math.max(-2, Math.min(2, w - .1 * snapshot.gradient))})}>Update w</button>
        <button onClick={() => set({mode: 0, seed: (seed + 1) % 1000, index: 0})}>New draw</button>
        <button aria-pressed={!!hide} onClick={() => set({hide: 1-hide})}>{hide ? "Show targets" : "Cover targets"}</button>
      </div>
    </div>}
    reading={<p>xₜ = {!hide && `${fmt(Math.sqrt(alpha) * draw.clean)} + ${fmt(Math.sqrt(1-alpha) * draw.noise)} = `}{fmt(draw.noisy)}. Prediction {fmt(draw.prediction)}. {!hide && `Target ${fmt(draw.noise)}, residual ${fmt(draw.residual)}, squared loss ${fmt(draw.loss)}. Batch average ${fmt(snapshot.loss)}, gradient ${fmt(snapshot.gradient)}.`}</p>}
    working={<p>The target is the noise ε used to produce this sample: xₜ = √A x₀ + √(1−A) ε. This scalar predictor uses ε̂ = wxₜ with separate w values per noise level. Each loss is (ε̂−ε)² and the gradient is 2(ε̂−ε)xₜ. The update uses the current batch mean gradient at rate .1. {mode ? "Constructed tuples have the same observed xₜ with differing targets." : `Gaussian draws at seed ${seed} use a clean value ±1 and standard-normal noise.`}</p>}>
    <svg viewBox="0 0 360 220" role="img" aria-label={hide ? `Prediction ${fmt(draw.prediction)}, target covered` : `Target ${fmt(draw.noise)}, prediction ${fmt(draw.prediction)}, residual ${fmt(draw.residual)}, loss ${fmt(draw.loss)}.`}>
      <path d="M30 43H330M180 36v14" stroke="#867568" />
      <rect x={x(draw.prediction)-4} y="39" width="8" height="8" fill="#48676b" />
      {!hide && <g>
        <circle cx={x(draw.noise)} cy="43" r="5" stroke="#382e27" fill="none" />
        <path d={`M${x(draw.noise)} 59H${x(draw.prediction)}`} stroke="#a74733" strokeWidth="2.5" />
        {squares.map((row, n) => {
          const middle = squares.length === 1 ? 180 : 91 + n * 178;
          const length = side(row.residual);
          return <g key={n}>
            <rect x={middle - length / 2} y={164 - length} width={length} height={length} fill="#edcfb2" stroke="#a74733" strokeWidth="2" />
            <path d={`M${middle - 63} 164h126`} stroke="#a8998a" />
            <text x={middle} y="183" textAnchor="middle" fontSize="14">ε {fmt(row.noise)} · loss {fmt(row.loss)}</text>
            <text x={middle} y="206" textAnchor="middle" fontSize="14">Gradient {fmt(row.gradient)}</text>
          </g>;
        })}
      </g>}
      <text x="180" y="23" textAnchor="middle" fontSize="14">■ Prediction {!hide && "· ○ sampled target"}</text>
      {hide && <text x="180" y="104" textAnchor="middle" fontSize="14">Draw {i + 1} of {snapshot.rows.length} · target covered</text>}
    </svg>
    {!hide && mode === 2 && <p>The positive target contributes three copies of its loss and gradient.</p>}
    {!hide && <p>Batch mean squared error <strong>{fmt(snapshot.loss)}</strong> · signed gradient <strong>{fmt(snapshot.gradient)}</strong></p>}
    {!hide && <details><summary>Inspect all {snapshot.rows.length} batch draws</summary><table><caption>Individual terms in the current batch</caption>
      <thead><tr><th>Draw</th><th>xₜ</th><th>Noise</th><th>Loss</th><th>Gradient</th></tr></thead>
      <tbody>{snapshot.rows.map((row, j) => <tr key={j} style={{background: j === i ? "#ebd6b6" : undefined}}>
        <th>{j+1}</th><td>{fmt(row.noisy)}</td><td>{fmt(row.noise)}</td><td>{fmt(row.loss)}</td><td>{fmt(row.gradient)}</td>
      </tr>)}</tbody>
    </table></details>}
  </Notebook>;
}
