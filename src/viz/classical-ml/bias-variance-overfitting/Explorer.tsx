"use client";

import { useId, useMemo } from "react";
import { Choices, Figure, Handle, Lesson, More, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { fitByQr, makeSample, predict, predictionError, sampleSeed, testError, trainError, truth, type Fit } from "./model";
import styles from "./slice.module.css";

const settings = { degree: [3, 0, 12, 1], x: [.8, -1, 1, .01], seed: [0, 0, 99, 1], sample: [0, 0, 11, 1], caseId: [0, 0, 1, 1], reference: [3, 0, 12, 1], curves: [1, 0, 1, 1] } as const;
const presets = [{}, { degree: 9 }, { caseId: 1 }, { degree: 12, x: .99 }, { degree: 1, x: .15 }];
const friends = 12;
/** One unit of the model is 5 degrees around 15, and x runs over one day. */
const warmth = (y: number) => 15 + 5 * y;
const show = (degrees: number) => `${degrees.toFixed(1).replace("-", "−")}°`;
const clock = (x: number) => { const minutes = Math.round((12 + 12 * x) * 60); return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`; };

export default function Explorer() {
  const clip = useId(), ridge = useId();
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(settings, presets);
  const samples = useMemo(() => Array.from({ length: friends }, (_, i) => makeSample(sampleSeed(state.seed, i), 15)), [state.seed]);
  const fits = useMemo(() => samples.map(sample => fitByQr(sample, state.degree)), [samples, state.degree]);
  const earlier = useMemo(() => samples.map(sample => fitByQr(sample, state.reference)), [samples, state.reference]);
  const pair = state.caseId === 1;
  // The small check has two people who always answer 1 and 3 when the truth is 2.
  const convert = pair ? (y: number) => y : warmth;
  const said = pair ? [1, 3] : fits.map(fit => predict(fit, state.x));
  const real = pair ? 2 : truth(state.x);
  const error = predictionError(said, real, pair ? 0 : undefined);
  const scale = pair ? 1 : 5;
  const least = Math.min(...said), most = Math.max(...said);
  const old = pair ? said : earlier.map(fit => predict(fit, state.x));
  const train = fits.reduce((sum, fit, i) => sum + trainError(fit, samples[i]), 0) / fits.length;
  const fresh = fits.reduce((sum, fit) => sum + testError(fit), 0) / fits.length;
  const chosen = Math.min(state.sample, said.length - 1);

  const wide = narrow ? 360 : 1000, high = narrow ? 296 : 414;
  const left = narrow ? 6 : 52, right = narrow ? 232 : 690, top = 10, foot = narrow ? 262 : 372;
  const lowest = pair ? 0 : -1.55, highest = pair ? 4 : 1.55;
  const px = (x: number) => left + (x + 1) / 2 * (right - left);
  const py = (y: number) => foot - (y - lowest) / (highest - lowest) * (foot - top);
  const held = (y: number) => Math.max(lowest, Math.min(highest, y));
  const steps = narrow ? 60 : 110;
  const path = (f: (x: number) => number) => Array.from({ length: steps + 1 }, (_, i) => -1 + 2 * i / steps).map(x => `${px(x).toFixed(1)},${Math.max(-2000, Math.min(2000, py(f(x)))).toFixed(1)}`).join(" ");
  const mean = (list: readonly Fit[]) => (x: number) => list.reduce((sum, fit) => sum + predict(fit, x), 0) / list.length;
  const cut = pair ? .5 : state.x;
  // The slice, taken out and laid beside the picture on the same scale.
  const rail = narrow ? 262 : 772, body = narrow ? 308 : 872;
  const up = py(held(most)), down = py(held(least));
  const out = said.filter(y => y < lowest || y > highest).length;
  const spread = (most - least) * scale;
  const gap = Math.abs(error.mean - real) * scale;

  return <Lesson reset={reset}
    ask={pair ? "Two people answer. One always says 1 and the other always says 3. The truth is 2." : "Twelve friends each measured the temperature of the same day and drew a curve through their readings. Let the curves bend more. Do they still agree?"}
    working={<>
      <p>At one time of day, <b>bias</b> is the average answer minus the truth, and <b>variance</b> is the average squared distance of the answers from their own average. A new reading is itself off by some noise. For squared error the three simply add up: bias² + variance + noise.</p>
      <table><tbody>
        <tr><td>Average answer</td><td>{show(convert(error.mean))}</td></tr><tr><td>Truth</td><td>{show(convert(real))}</td></tr>
        <tr><td>Bias²</td><td>{(error.biasSquared * scale ** 2).toFixed(2)}</td></tr><tr><td>Variance</td><td>{(error.variance * scale ** 2).toFixed(2)}</td></tr>
        <tr><td>Noise in a new reading</td><td>{(error.noiseVariance * scale ** 2).toFixed(2)}</td></tr><tr><td>Expected squared error</td><td>{(error.expectedError * scale ** 2).toFixed(2)}</td></tr>
      </tbody></table>
      {!pair && <><p>Over the whole day, the average squared miss is {(train * 25).toFixed(2)} on the readings each friend used and {(fresh * 25).toFixed(2)} on new readings. Bending more always lowers the first number. After a while it raises the second, which is called <b>overfitting</b>.</p>
        <p>“Bends” is the degree of a polynomial fitted by least squares. The true curve is a sine and each reading is off by about 1.75° at random. All values are kept in the sums, even those off the picture.</p></>}
      <p>Answers: {said.map((y, i) => `${pair ? "person" : "friend"} ${i + 1} ${show(convert(y))}`).join(", ")}.</p>
    </>}>
    <Figure size={[wide, high]} label={`${said.length} answers at the cut, from ${show(convert(least))} to ${show(convert(most))}. Their average is ${show(convert(error.mean))} and the truth is ${show(convert(real))}.`}>
      <defs>
        <clipPath id={clip}><rect x={left} y={top} width={right - left} height={foot - top} /></clipPath>
        <clipPath id={ridge}><polygon points={`${path(truth)} ${right},${foot} ${left},${foot}`} /></clipPath>
      </defs>
      <g data-tf={211} data-values={[left, top, right - left, foot - top, body, up, down, +pair].join(" ")} />
      <rect data-paper="" x={left} y={top} width={right - left} height={foot - top} fill="#fffaf0" stroke="#776656" strokeWidth="1.5" />
      <g clipPath={`url(#${clip})`}>
        <g data-tf={214} data-values={[left, top, right - left, foot - top, +pair].join(" ")} />
      </g>
      {!pair && <g clipPath={`url(#${ridge})`}><g data-tf={216} data-values={[left, top, right - left, foot - top].join(" ")} /></g>}
      {(pair ? [0, 1, 2, 3, 4] : [-1, 0, 1]).map(y => <path key={y} d={`M${left} ${py(y)}H${right}`} stroke="#ddd0bd" />)}
      <g clipPath={`url(#${clip})`} fill="none">
        {state.curves === 1 && (pair ? said.map(y => <path key={y} d={`M${left} ${py(y)}H${right}`} stroke="#b0522f" strokeWidth="4" />)
          : fits.map((fit, i) => <polyline key={i} points={path(x => predict(fit, x))} stroke={i === chosen ? "#913e28" : "#c98a5e"} strokeWidth={i === chosen ? 3.4 : 2} strokeOpacity={i === chosen ? 1 : .55} />))}
        <polyline points={path(pair ? () => 2 : truth)} stroke="#28584e" strokeWidth={narrow ? 3 : 4} strokeDasharray="10 7" />
        {state.curves === 0 && <polyline points={path(pair ? () => 2 : mean(fits))} stroke="#382e27" strokeWidth="3.5" />}
      </g>
      {!pair && (narrow ? [-1, 0, 1] : [-1, -.5, 0, .5, 1]).map(x => Math.abs(px(x) + (x === -1 ? 22 : x === 1 ? -22 : 0) - px(cut)) > (narrow ? 34 : 42) && <text key={x} x={px(x)} y={foot + (narrow ? 20 : 28)} textAnchor={x === -1 ? "start" : x === 1 ? "end" : "middle"} className="is-quiet">{clock(x)}</text>)}

      {/* From the cut to the slice laid beside it. */}
      <g data-tf={210} data-values={[px(cut), rail, top, foot, up, down, py(held(real)), py(held(error.mean)), ...said.map(value => py(held(value)))].join(" ")} />
      <g data-paper="">
        <path d={`M${px(cut)} ${up}L${rail - (narrow ? 12 : 22)} ${up}V${down}L${px(cut)} ${down}Z`} fill="#f0b64b" fillOpacity=".2" stroke="#8a5a14" strokeWidth="1.5" strokeDasharray="4 5" />
        <path d={`M${px(cut)} ${top}V${foot}`} stroke="#382e27" strokeWidth="3" />
      </g>
      {(pair ? [0, 1, 2, 3, 4] : [-1, 0, 1]).map(y => <text key={y} x={narrow ? left + 5 : left - 8} y={py(y) + (narrow ? -4 : 6)} textAnchor={narrow ? undefined : "end"} className="is-quiet" style={{ paintOrder: "stroke", stroke: narrow ? "#fffaf0" : "none", strokeWidth: 4 }}>{convert(y)}°</text>)}
      <path d={`M${rail} ${top}V${foot}`} stroke="#b7a690" strokeWidth="2" />
      {said.map((y, i) => y < lowest || y > highest
        ? <path key={i} d={y < lowest ? `M${rail - 7} ${foot - 8}h14l-7 10Z` : `M${rail - 7} ${top + 8}h14l-7-10Z`} fill="#913e28" />
        : <g key={i}>
          <g data-tf={215} data-values={[rail, py(y), narrow ? 5 : 7, Number(i === chosen && !pair)].join(" ")} />
          <circle data-paper="" cx={rail} cy={py(y)} r={narrow ? 5 : 7} fill={i === chosen && !pair ? "#913e28" : "#c98a5e"} fillOpacity=".85" stroke="#fffaf0" strokeWidth="1.5" />
        </g>)}
      <path d={`M${rail - (narrow ? 14 : 30)} ${py(real)}H${rail + (narrow ? 14 : 30)}`} stroke="#28584e" strokeWidth="4" strokeDasharray="7 4" />
      {!pair && !narrow && state.reference !== state.degree && <>
        <path d={`M966 ${py(held(Math.max(...old)))}h10V${py(held(Math.min(...old)))}h-10`} stroke="#6b5a49" strokeWidth="2.5" fill="none" />
        <text x="984" y={py(held(Math.max(...old))) - 10} textAnchor="end" className="is-quiet">bend {state.reference}</text>
      </>}
      {/* The bracket is exactly as tall as the spread. */}
      <g data-tf={212} data-values={[body, up, down, narrow ? 11 : 18].join(" ")} />
      <path data-paper="" d={`M${body - (narrow ? 11 : 18)} ${up}h${narrow ? 22 : 36}M${body} ${up}V${down}M${body - (narrow ? 11 : 18)} ${down}h${narrow ? 22 : 36}`} stroke="#913e28" strokeWidth={narrow ? 4 : 6} fill="none" />
      <text x={body} y={high - 14} textAnchor="middle" className="is-strong" style={{ fill: "#913e28" }}>spread {show(spread)}</text>
      {!pair && <Handle x={px(cut)} y={foot} axis="x" label="Time of the cut" text={`${clock(state.x)}. The answers spread over ${show(spread)}.`} now={state.x} min={-1} max={1}
        onDrag={to => set({ x: (to.x - left) / (right - left) * 2 - 1 })} onStep={dx => set({ x: state.x + dx * .02 })}>
        <g data-tf={213} data-values={[narrow ? 13 : 18, cut].join(" ")} />
        <circle data-paper="" r={narrow ? 11 : 14} fill="#fffaf0" stroke="#382e27" strokeWidth="3" /><path d="M-2-5l-5 5 5 5M2-5l5 5-5 5" fill="none" stroke="#382e27" strokeWidth="2.2" />
      </Handle>}
    </Figure>
    <div className={styles.under}>
      {pair ? <button type="button" onClick={() => set({ caseId: 0 })}>Back to the twelve friends</button>
        : <Range label="How much each curve may bend" value={state.degree} min={0} max={12} step={1} onChange={degree => set({ degree })} format={d => d === 0 ? "0, flat" : d === 1 ? "1, straight" : String(d)} />}
    <Says>{pair ? <p>The average is 2, exactly right, yet both people are wrong by 1. A good average can hide a wide spread.</p>
      : <p>At {clock(state.x)} the twelve answers run from {show(convert(least))} to {show(convert(most))}{out ? ", partly off the picture" : ""}. The red bracket is that tall. {gap > 1 && spread < 2.2 ? <>They agree with each other and are still <strong>{show(gap)} off</strong> the true curve: too stiff to follow it.</>
        : spread > 4 ? <>They saw the same day, so the difference comes from <strong>chasing their own rough readings</strong>.</>
        : <>Their average is {show(gap)} from the truth, the green dashes.</>}</p>}</Says>
    </div>
    <More>
      {!pair && <>
        <Choices label="Draw" options={["Average curve", "All twelve curves"]} value={state.curves} onChange={curves => set({ curves })} />
        <label>Highlight friend <select value={chosen} onChange={event => set({ sample: Number(event.target.value) })}>{said.map((y, i) => <option key={i} value={i}>{i + 1}: {show(convert(y))}</option>)}</select></label>
        <button type="button" onClick={() => set({ reference: state.degree })}>Compare with this one ({state.reference} now)</button>
        <button type="button" onClick={() => set({ seed: (state.seed + 1) % 100 })}>Take new readings</button>
        <button type="button" onClick={() => set({ caseId: 1, sample: 0 })}>Try just two answers</button>
      </>}
    </More>
  </Lesson>;
}
