"use client";

import { useId, useMemo } from "react";
import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { fitByQr, makeSample, predict, predictionError, sampleSeed, testError, trainError, truth } from "./model";

const settings = { degree: [3, 0, 12, 1], x: [.8, -1, 1, .01], seed: [0, 0, 99, 1], sample: [0, 0, 11, 1], caseId: [0, 0, 1, 1], reference: [3, 0, 12, 1], curves: [0, 0, 1, 1] } as const;
const presets = [{}, { degree: 9 }, { caseId: 1 }, { degree: 12, x: .99 }, { degree: 1, x: .15 }];
const fmt = (value: number) => value.toFixed(3);

export default function Explorer() {
  const clip = useId();
  const { state, set, reset } = useExperiment(settings, presets);
  const samples = useMemo(() => Array.from({ length: 12 }, (_, i) => makeSample(sampleSeed(state.seed, i), 15)), [state.seed]);
  const fits = useMemo(() => samples.map(sample => fitByQr(sample, state.degree)), [samples, state.degree]);
  const references = useMemo(() => samples.map(sample => fitByQr(sample, state.reference)), [samples, state.reference]);
  const fixture = state.caseId === 1;
  const predictions = fixture ? [1, 3] : fits.map(fit => predict(fit, state.x));
  const target = fixture ? 2 : truth(state.x);
  const selected = Math.min(state.sample, predictions.length - 1);
  const reference = fixture ? predictions[selected] : predict(references[selected], state.x);
  const entries = predictionError(predictions, target);
  const train = fits.reduce((sum, fit, i) => sum + trainError(fit, samples[i]), 0) / fits.length;
  const expected = fits.reduce((sum, fit) => sum + testError(fit), 0) / fits.length;
  const min = fixture ? 0 : -1.5;
  const max = fixture ? 4 : 1.5;
  const axis = (y: number) => 52 + 285 * (Math.min(max, Math.max(min, y)) - min) / (max - min);
  const offscale = predictions.filter(value => value < min || value > max).length;

  const curveX = (x: number) => 52 + (x + 1) * 142.5;
  const curveY = (y: number) => 104 - y * 38;
  function curve(fn: (x: number) => number) {
    return Array.from({ length: 81 }, (_, i) => {
      const x = i / 40 - 1;
      return `${curveX(x)},${curveY(fn(x))}`;
    }).join(" ");
  }

  return <Notebook question="Can the average prediction hit the target while individual fits still miss?" reset={reset}
    controls={<>
      <Choices label="Prediction family" options={["Noisy sine", "Two-fit check"]} value={state.caseId} onChange={caseId => set({ caseId, sample: 0 })} />
      {!fixture && <>
        <Range label="Change the degree" value={state.degree} min={0} max={12} step={1} onChange={degree => set({ degree })} />
        <Range label="Slide the probe (x)" value={state.x} min={-1} max={1} step={.01} onChange={x => set({ x })} />
        <div className="nb-row"><button onClick={() => set({ reference: state.degree })}>Pin degree {state.degree}</button><button onClick={() => set({ seed: (state.seed + 1) % 100 })}>Resample training sets</button></div>
        <small>Reference degree {state.reference} · training seed {state.seed}</small>
        <button aria-pressed={Boolean(state.curves)} onClick={() => set({ curves: 1 - state.curves })}>{state.curves ? "Hide fitted curves" : "Show fitted curves"}</button>
      </>}
      <label>Trace fit <select value={selected} onChange={e => set({ sample: Number(e.target.value) })}>{predictions.map((value, i) => <option key={i} value={i}>{i + 1} · {fmt(value)}{value < min || value > max ? " (off scale)" : ""}</option>)}</select></label>
    </>}
    reading={<><p>At this probe, mean <strong>{fmt(entries.mean)}</strong> and target <strong>{fmt(target)}</strong> yield squared bias <strong>{fmt(entries.biasSquared)}</strong>. Spread around the mean yields variance <strong>{fmt(entries.variance)}</strong>.</p>
      <p>Label noise {fmt(entries.noiseVariance)} · Expected squared error {fmt(entries.expectedError)}</p>
      {!fixture && <p>Across x, mean training error {fmt(train)} · expected fresh-label error {fmt(expected)}</p>}</>}
    working={<><p>Bias² = (mean prediction − target)². Variance averages the squared deviations of each fit from that mean. Adding the fixed label-noise variance 0.35² gives squared prediction error for a fresh noisy label at the probe. The finite ensemble estimates variability across independently sampled training sets.</p><p>The sine example uses 12 training sets with 15 independently perturbed labels per set, fitted in a Legendre basis with Householder QR. Across-x fresh-label error averages against the known target over a fine grid and adds the known noise variance.</p></>}>
    <figure>
      {!fixture && Boolean(state.curves) && <svg viewBox="0 0 380 210" role="img" aria-label="Twelve fitted curves, their mean, the sine target and the current x probe.">
        <defs><clipPath id={clip}><rect x="52" y="28" width="285" height="152" /></clipPath></defs>
        <rect x="52" y="28" width="285" height="152" fill="#fff9eb" stroke="#ad9c85" />
        <g clipPath={`url(#${clip})`}>
          {fits.map((fit, i) => <polyline key={i} points={curve(x => predict(fit, x))} fill="none" stroke={i === selected ? "#933e28" : "#a8998a"} strokeWidth={i === selected ? 2.1 : 1} />)}
          <polyline points={curve(truth)} fill="none" stroke="#25594e" strokeDasharray="4 3" strokeWidth="2" />
          <polyline points={curve(x => fits.reduce((sum, fit) => sum + predict(fit, x), 0) / fits.length)} fill="none" stroke="#382e27" strokeWidth="2.4" />
          <line x1={curveX(state.x)} x2={curveX(state.x)} y1="28" y2="180" stroke="#382e27" strokeDasharray="2 2" strokeWidth="1.7" />
        </g>
        <text x="52" y="202" fontSize="14">Dashed sine · target   /   Dark line · mean fit</text>
      </svg>}
      <svg viewBox="0 0 380 288" role="img" aria-label={`Target ${fmt(target)}, mean ${fmt(entries.mean)} and ${predictions.length} predictions. Fit ${selected + 1} moved from ${fmt(reference)} to ${fmt(predictions[selected])}.`}>
        <text x="52" y="26" fontSize="16">Predictions at {fixture ? "the check point" : `x = ${state.x.toFixed(2)}`}</text>
        <line x1={axis(target)} x2={axis(target)} y1="49" y2="219" stroke="#25594e" strokeDasharray="5 5" strokeWidth="2" />
        <line x1={axis(entries.mean)} x2={axis(entries.mean)} y1="69" y2="219" stroke="#a44a34" strokeWidth="2" />
        <line x1={axis(target)} x2={axis(entries.mean)} y1="53" y2="53" stroke="#382e27" strokeWidth="3" />
        <circle cx={axis(target)} cy="53" r="4" fill="#25594e" />
        <path d={`M ${axis(entries.mean) - 4} 59 l 4 -9 l 4 9 Z`} fill="#a44a34" />
        {predictions.map((value, i) => {
          const y = 83 + i * (predictions.length > 2 ? 9 : 28);
          return <g key={i}><line x1={axis(entries.mean)} x2={axis(value)} y1={y} y2={y} stroke={i === selected ? "#933e28" : "#a8998a"} strokeWidth={i === selected ? 2.5 : 1} />
            {value < min || value > max ? <text x={axis(value)} y={y + 4} textAnchor="middle" fontSize="14">{value < min ? "◀" : "▶"}</text> : <circle cx={axis(value)} cy={y} r={i === selected ? 4 : 2.5} fill={i === selected ? "#933e28" : "#74695a"} />}</g>;
        })}
        <line x1={axis(reference)} x2={axis(predictions[selected])} y1="202" y2="202" stroke="#382e27" strokeDasharray="3 3" />
        <path d={`M ${axis(reference)} 196 v 12 M ${axis(predictions[selected])} 196 v 12`} stroke="#382e27" strokeWidth="2" />
        <line x1="52" x2="337" y1="219" y2="219" stroke="#382e27" />
        {[min, (min + max) / 2, max].map(value => <text key={value} x={axis(value)} y="240" textAnchor="middle" fontSize="14">{value}</text>)}
        <text x="52" y="266" fontSize="14">● Target  /  ▲ Mean  /  |···| Trace from pinned fit</text>
      </svg>
      <figcaption>Fit {selected + 1}: {fmt(reference)} pinned, {fmt(predictions[selected])} now. {offscale > 0 && `${offscale} off-scale values still enter the calculation.`}</figcaption>
    </figure>
  </Notebook>;
}
