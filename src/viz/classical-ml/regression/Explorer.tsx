"use client";

import { useId } from "react";
import { Choices, Figure, Handle, Lesson, More, Press, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { binaryCases, binaryReadout, fitBinaryRows, fitLine, logit, predict, sigmoid, type Line } from "./model";
import styles from "./gate.module.css";

const coefficientStep = 1e-9;
const spec = {
  data: [0, 0, 3, 1], mode: [1, 0, 1, 1], slope: [1, -4, 4, coefficientStep],
  intercept: [0, -5, 5, coefficientStep], row: [3, 0, 6, 1], gate: [.6, .01, .99, .01],
  pinned: [0, 0, 1, 1], pinnedSlope: [1, -4, 4, coefficientStep],
  pinnedIntercept: [0, -5, 5, coefficientStep], fit: [0, 0, 3, 1], iterations: [0, 0, 300, 1],
} as const;
const presets = [
  { mode: 0, gate: .5 }, { pinned: 1, gate: .5 }, { intercept: -4, pinned: 1, gate: .5 },
  { data: 1, row: 6, intercept: -2, gate: .5 }, { data: 2, row: 4, gate: .99 },
];
const n = (v: number, digits = 2) => v.toFixed(digits).replace("-", "−");
const percent = (p: number) => p > .995 && p < 1 ? "over 99%" : p > 0 && p < .005 ? "under 1%" : `${Math.round(p * 100)}%`;
const messages = (count: number, kind: string) => `${count === 0 ? "no" : count} ${kind}${count === 1 ? "" : "s"}`;
const grab = 1.5;

/** Spam has a coral envelope with a warning mark. A real message has a white one with a tick. */
function Envelope({ spam, size, wrong }: { spam: boolean; size: number; wrong: boolean }) {
  return <g transform={`scale(${size / 40})`}>
    {wrong && <rect x="-27" y="-21" width="54" height="42" rx="9" fill="none" stroke="#7d2f1b" strokeWidth="4" strokeDasharray="7 5" />}
    <rect x="-20" y="-14" width="40" height="28" rx="2" fill={spam ? "#cf6b4c" : "#fffdf6"} stroke="#382e27" strokeWidth="2.6" />
    <path d="M-20-13L0 4 20-13" fill="none" stroke="#382e27" strokeWidth="2.6" />
    <circle cx="15" cy="12" r="9" fill={spam ? "#7d2f1b" : "#28584e"} />
    <path d={spam ? "M15 7v6M15 16v1" : "M11 12l3 4 6-7"} fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" />
  </g>;
}

export default function Explorer() {
  const clip = useId();
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const pinned = state.pinned ? { slope: state.pinnedSlope, intercept: state.pinnedIntercept } : null;
  const rows = binaryCases[state.data];
  const chosen = Math.min(state.row, rows.length - 1);
  const results = rows.map(row => binaryReadout(state, row, state.gate));
  const chance = state.mode === 1;
  const now = results[chosen], before = pinned && binaryReadout(pinned, rows[chosen], state.gate);
  const slipped = rows.filter(([, y], i) => y === 1 && !results[i].decision).length;
  const blocked = rows.filter(([, y], i) => y === 0 && results[i].decision).length;
  const odd = results.filter(result => result.z < 0 || result.z > 1).length;
  const total = results.reduce((sum, result) => sum + (chance ? result.log : result.squared), 0);

  const wide = narrow ? 360 : 1000, high = narrow ? 340 : 418;
  const left = narrow ? 62 : 176, right = narrow ? 354 : 990, top = narrow ? 38 : 52, foot = narrow ? 300 : 366;
  const low = chance ? 0 : -1.5, tall = chance ? 1 : 2.5;
  const px = (x: number) => left + (x + 2.45) / 5.95 * (right - left);
  const py = (value: number) => foot - (value - low) / (tall - low) * (foot - top);
  const height = (line: Line, x: number) => chance ? sigmoid(predict(line, x)) : predict(line, x);
  const curve = (line: Line) => Array.from({ length: 120 }, (_, i) => -2.45 + i * .05).map(x => `${px(x).toFixed(1)},${py(height(line, x)).toFixed(1)}`).join(" ");
  const curveHandleY = Math.max(top - 14, Math.min(foot + 14, py(height(state, grab))));
  const gateY = py(state.gate);
  const post = narrow ? 27 : 84;
  // Two messages with the same clue sit side by side.
  const spread = narrow ? 17 : 32;
  const shift = (i: number) => { const twins = rows.flatMap(([x], j) => x === rows[i][0] ? [j] : []); return twins.length < 2 ? 0 : (twins.indexOf(i) - .5) * 2 * spread; };
  function bend(value: number) {
    const z = chance ? logit(Math.max(.003, Math.min(.997, value))) : value;
    set({ slope: (z - state.intercept) / grab, fit: 0 });
  }
  function fit() {
    if (!chance) return set({ ...fitLine(rows), fit: 1, iterations: 0 });
    const result = fitBinaryRows(rows);
    set({ slope: result.slope, intercept: result.intercept, fit: result.converged ? 2 : 3, iterations: result.iterations });
  }

  return <Lesson reset={reset}
    ask={chance ? "The curve gives each message a chance of being spam. Messages above the gate, the gold line, are blocked. Slide the gate up and down. Which numbers change?" : "A straight line can also be fitted to the messages. Look at what it says at the far left and the far right."}
    working={<>
      <p>Each message has a clue x, from few suspicious words to many. The score is z = wx + b, here z = {n(state.slope)}x {state.intercept < 0 ? "−" : "+"} {n(Math.abs(state.intercept))}. The curve turns it into a chance p = 1 / (1 + e⁻ᶻ). A message is blocked when p is at least {n(state.gate)}.</p>
      <p>The penalty of a message is −log of the chance the model gave to the truth. It is small when the model leaned the right way and large when it was sure and wrong. The gate is not in that formula. The straight line has its own penalty, (z − y)², where y is 1 for spam.</p>
      <table><thead><tr><th>Message</th><th>Score z</th><th>Chance of spam</th><th>Penalty</th><th>Line&apos;s penalty</th></tr></thead><tbody>{rows.map(([x, y], i) => <tr key={i}><td>{i + 1}: clue {x}, {y ? "spam" : "real"}</td><td>{n(results[i].z)}</td><td>{n(results[i].p, 3)}</td><td>{n(results[i].log)}</td><td>{n(results[i].squared)}</td></tr>)}</tbody></table>
      <p>All {chance ? "penalties" : "line penalties"} add up to {n(total)}. {state.fit === 1 && "This line is the exact least-squares fit. "}{state.fit > 1 && `${state.fit === 2 ? "The fit settled" : "The fit stopped"} after ${state.iterations} small steps. It also pays 0.05(w² + b²), which keeps w and b from growing without end. `}{state.data === 3 && "Here one cut separates all the messages, so a steeper curve always lowers the total penalty, with no best slope."}</p>
    </>}>
    <Figure size={[wide, high]} label={chance ? `Chance of spam for ${rows.length} messages. Gate at ${percent(state.gate)}. ${slipped} spam in the inbox, ${blocked} real blocked.` : `A straight line through ${rows.length} messages. ${odd} of its answers are below 0% or above 100%.`}>
      <defs><clipPath id={clip}><rect x={left} y={top - 22} width={right - left} height={foot - top + 44} /></clipPath></defs>
      <g data-tf={203} data-values={[left, top - 22, right - left, foot - top + 44, gateY, Number(chance), py(1), py(0)].join(" ")} />
      <g data-paper="">
        {chance ? <>
          <rect x={left} y={top - 22} width={right - left} height={gateY - top + 22} fill="#f3d3c0" />
          <rect x={left} y={gateY} width={right - left} height={foot + 22 - gateY} fill="#dbe8dc" />
        </> : <>
          <rect x={left} y={top - 22} width={right - left} height={foot - top + 44} fill="#f3e3cc" />
          <rect x={left} y={py(1)} width={right - left} height={py(0) - py(1)} fill="#fffaf0" />
        </>}
      </g>
      {chance ? <>
        <text x={left + 10} y={top + (narrow ? -4 : 26)} className="is-strong" style={{ fill: "#7d2f1b" }}>blocked as spam{blocked > 0 && `, with ${blocked} real`}</text>
        <text x={right - 10} y={foot + (narrow ? 14 : -10)} textAnchor="end" className="is-strong" style={{ fill: "#1e453d" }}>inbox{slipped > 0 && `, with ${slipped} spam`}</text>
      </> : <>
        <text x={left + 10} y={py(1) - (narrow ? 12 : 16)} className="is-strong" style={{ fill: "#913e28" }}>above 100%</text>
        <text x={right - 10} y={py(0) + (narrow ? 22 : 32)} textAnchor="end" className="is-strong" style={{ fill: "#913e28" }}>below 0%</text>
      </>}
      {[0, .5, 1].map(p => <g key={p}><path d={`M${left} ${py(p)}H${right}`} stroke="#9b8a77" strokeWidth="1.3" strokeDasharray="3 6" />
        {(!chance || Math.abs(py(p) - gateY) > 24) && (!narrow || !chance || gateY - py(p) > 38 || gateY < py(p)) && <text x={narrow ? left - 5 : left - 10} y={py(p) + 6} textAnchor="end" className="is-quiet">{p * 100}%</text>}</g>)}
      <text x={(left + right) / 2} y={high - 6} textAnchor="middle" className="is-quiet">more suspicious words →</text>
      <g clipPath={`url(#${clip})`}>
        {pinned && <polyline points={curve(pinned)} fill="none" stroke="#6b5a49" strokeWidth="2.5" strokeDasharray="8 6" />}
        <g data-tf={201} data-values={[narrow ? 3 : 4, ...curve(state).split(/[ ,]/).map(Number)].join(" ")} />
        <polyline data-paper="" points={curve(state)} fill="none" stroke="#382e27" strokeWidth={narrow ? 3 : 4} />
      </g>
      {rows.map(([x, y], i) => {
        const cx = px(x) + shift(i), at = chance ? results[i].p : y, cy = py(at);
        const line = Math.max(top - 14, Math.min(foot + 14, py(results[i].z)));
        const labelY = (chance ? results[i].decision === 1 || at < .06 : y === 1) ? narrow ? !chance && i % 2 ? -33 : -19 : -27 : narrow ? !chance && i % 2 ? 43 : 29 : 40;
        const nextToHandle = narrow && Math.abs(cx - px(grab)) < 31 && Math.abs(cy + labelY - curveHandleY) < 15;
        return <g key={i}>
          {!chance && <path d={`M${cx} ${cy}V${line}`} stroke="#913e28" strokeWidth={i === chosen ? 5 : 2.5} />}
          <Press x={cx} y={cy} pressed={i === chosen} label={`Message ${i + 1}, ${y ? "spam" : "real"}, chance ${percent(results[i].p)}`} onPress={() => set({ row: i })}>
            <circle r={narrow ? 21 : 26} fill={i === chosen ? "#f0b64b" : "transparent"} fillOpacity=".45" />
            <g data-tf={202} data-values={[narrow ? 25 : 38, y, chance ? results[i].decision : 2, Number(chance && results[i].decision !== y)].join(" ")} />
            <g data-paper=""><Envelope spam={y === 1} size={narrow ? 25 : 38} wrong={chance && results[i].decision !== y} /></g>
            <text x={nextToHandle ? cx < px(grab) ? -13 : 13 : undefined} y={labelY} textAnchor="middle" className="is-strong" style={{ paintOrder: "stroke", stroke: chance && results[i].decision ? "#f3d3c0" : chance ? "#dbe8dc" : "#fffaf0", strokeWidth: 5 }}>{chance ? percent(results[i].p).replace("over ", ">").replace("under ", "<") : `${Math.round(results[i].z * 100)}%`.replace("-", "−")}</text>
          </Press>
        </g>;
      })}
      <Handle x={px(grab)} y={curveHandleY} axis="y" label="Curve" text={`steepness ${n(state.slope)}`} now={state.slope} min={-4} max={4}
        onDrag={to => bend(low + (foot - to.y) / (foot - top) * (tall - low))} onStep={(_, dy) => set({ slope: state.slope + dy * .1, fit: 0 })}>
        <circle r={narrow ? 9 : 12} fill="#fffaf0" stroke="#382e27" strokeWidth="3" /><path d="M-4-2l4-5 4 5M-4 2l4 5 4-5" fill="none" stroke="#382e27" strokeWidth="2" />
      </Handle>
      {chance ? <>
        <g data-tf={200} data-values={[narrow ? 4 : 30, right, gateY, narrow ? 5 : 7].join(" ")} />
        <g data-paper="">
          <path d={`M${narrow ? 4 : 30} ${gateY}H${right}`} stroke="#382e27" strokeWidth={narrow ? 5 : 7} />
          <path d={`M${narrow ? 4 : 30} ${gateY}H${right}`} stroke="#f0b64b" strokeWidth={narrow ? 2 : 3} strokeDasharray="14 10" />
        </g>
        <Handle x={post} y={gateY} axis="y" label="Gate" text={`${percent(state.gate)}. ${messages(slipped, "spam message")} let through, ${messages(blocked, "real message")} blocked.`} now={state.gate} min={.01} max={.99} hit={narrow ? 26 : 34}
          onDrag={to => set({ gate: (foot - to.y) / (foot - top) })} onStep={(_, dy) => set({ gate: state.gate + dy * .01 })}>
          <text y={narrow ? -17 : -22} textAnchor="middle" className="is-strong">{narrow ? "" : "gate "}{percent(state.gate)}</text>
          <rect x="-20" y="-11" width="40" height="22" rx="11" fill="#fffaf0" stroke="#382e27" strokeWidth="2.4" /><path d="M-7-2l7-5 7 5M-7 2l7 5 7-5" fill="none" stroke="#382e27" strokeWidth="2" />
        </Handle>
      </> : null}
    </Figure>
    <Says>{chance ? <p>Gate at {percent(state.gate)}: {messages(slipped, "spam message")} got into the inbox and {messages(blocked, "real one")} {blocked === 1 ? "was" : "were"} blocked. Moving the gate changes <strong>where a message goes</strong>. The percentages belong to the curve, so they stay put.</p>
      : <p>{odd ? <>{odd} of the {rows.length} answers {odd === 1 ? "is" : "are"} <strong>below 0% or above 100%</strong>, and no chance can be. That is why the S-shaped curve is used.</> : "Every answer here is between 0% and 100%. A steeper line would leave that range."}</p>}</Says>
    <div className={styles.foot}>
      <p>Message {chosen + 1}, {rows[chosen][1] ? "spam" : "real"}: {chance ? percent(now.p) : `${Math.round(now.z * 100)}%`.replace("-", "−")}. Penalty for the model <strong>{n(chance ? now.log : now.squared)}</strong>{before && `, was ${n(chance ? before.log : before.squared)} on the dashed ${chance ? "curve" : "line"}`}</p>
      <button type="button" onClick={fit}>Let the computer fit the {chance ? "curve" : "line"}</button>
    </div>
    <More>
      <Choices label="Shape" options={["Straight line", "S-shaped curve"]} value={state.mode} onChange={mode => set({ mode, fit: 0 })} />
      <Choices label="Messages" options={["Mixed middle", "One sneaky spam", "One wordy friend", "Easy to split"]} value={state.data} onChange={data => set({ data, row: [3, 6, 4, 2][data], fit: 0 })} />
      <Range label="Raise or lower the curve" value={state.intercept} min={-5} max={5} step={.1} format={v => n(v, 1)} onChange={intercept => set({ intercept, fit: 0 })} />
      <button type="button" aria-pressed={Boolean(pinned)} onClick={() => set({ pinned: 1 - state.pinned, pinnedSlope: state.slope, pinnedIntercept: state.intercept })}>Keep a dashed copy of this curve</button>
    </More>
  </Lesson>;
}
