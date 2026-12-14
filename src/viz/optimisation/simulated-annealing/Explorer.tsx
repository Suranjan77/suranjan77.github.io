"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { annealingSchedule, freshEnergy, proposalDecision, toyEnergy } from "./model";

const spec = { mode: [0, 0, 1, 1], profile: [0, 0, 1, 1], temp: [2, 0, 5, .001], index: [1, 1, 30, 1], seed: [6, 0, 99, 1], commit: [0, 0, 1, 1], saved: [2, 0, 5, .001] } as const;
const presets = [{}, { temp: 2.3 }, { profile: 1 }, { mode: 1, temp: 3, index: 7 }];
const fmt = (v: number) => v.toFixed(3);
const px = (i: number) => 36 + 47 * i;
const py = (cost: number) => 119 - 20 * cost;
const pbar = (p: number) => 36 + 282 * p;

export default function Explorer() {
  const { state, set, reset } = useExperiment(spec, presets);
  const costs = state.profile ? freshEnergy : toyEnergy;
  const play = Boolean(state.mode);
  const slow = annealingSchedule(costs, state.temp, .94, 30, state.seed);
  const fast = annealingSchedule(costs, state.temp, .65, 30, state.seed);
  const fork = fast.findIndex((m, i) => m.next !== slow[i].next);
  const replay = proposalDecision(costs, 0, 1, .4, state.temp);
  const committed = state.commit ? proposalDecision(costs, 0, 1, .4, state.saved) : null;
  const decision = play ? slow[state.index - 1] : replay;
  const fastDecision = fast[state.index - 1];
  const current = play ? decision.next : committed?.next ?? 0;
  const best = play ? slow[state.index - 1].best : 0;

  return <Notebook question="When does a fixed random draw let the search accept a higher cost?" reset={reset}
    controls={<>
      <Choices label="Replay" options={["Single proposal", "Paired schedules"]} value={state.mode} onChange={mode => set({ mode })} />
      <Choices label="Barrier" options={["Rise of 2", "Rise of 1"]} value={state.profile} onChange={profile => set({ profile, commit: 0 })} />
      {play ? <>
        <div className="nb-row"><button disabled={state.index === 1} onClick={() => set({ index: state.index - 1 })}>Previous proposal</button><button disabled={state.index === 30} onClick={() => set({ index: state.index + 1 })}>Next proposal</button></div>
        <Range label="Paired proposal index" value={state.index} min={1} max={30} step={1} onChange={index => set({ index })} />
        <button onClick={() => set({ seed: (state.seed + 1) % 100 })}>Use another random stream ({state.seed})</button>
      </> : <div className="nb-row">
        <button onClick={() => set({ commit: 1, saved: state.temp })}>Commit proposal</button>
        <button disabled={!state.commit} onClick={() => set({ commit: 0 })}>Repeat proposal</button>
      </div>}
    </>}
    reading={<><p>Rise {decision.delta > 0 ? "+" : ""}{decision.delta} · probability <strong>{fmt(decision.probability)}</strong> · draw <strong>{fmt(decision.draw)}</strong> · {decision.accepted ? "Accept" : "Reject"}{decision.outside && " (boundary self-loop)"}.</p>
      <p>Current cost <strong>{costs[current]}</strong> · best cost <strong>{costs[best]}</strong>{!play && committed && ` · committed at T = ${fmt(state.saved)}`}</p>
      {play && <p>{fork === -1 ? "These schedules follow the same path in the first 30 proposals." : `First path fork at proposal ${fork + 1}.`} At step {state.index}, both use offset {decision.offset} and draw {fmt(decision.draw)}.</p>}</>}
    working={<p>Accept any downhill or equal move. For a rise ΔE &gt; 0, accept when u &lt; exp(−ΔE/T). At T = 0, positive rises reject. An out-of-range proposal is a self-loop, preserving symmetry of the left and right offset rule. The single-proposal replay fixes the draw to 0.4. Paired runs reuse the same random offsets and draws, cooling by 0.94 or 0.65 each step, so the same offset can have different effects after paths diverge. These finite schedules illustrate a heuristic.</p>}>
    <figure>
      <svg viewBox={`0 0 354 ${play ? 334 : 281}`} role="img" aria-label={`Energy profile. Current index ${current}, best index ${best}, proposed index ${decision.candidate}. The probability ${fmt(decision.probability)} is compared with fixed draw ${fmt(decision.draw)}.`}>
        <text x="36" y="25" fontSize="15">Cost profile</text>
        <line x1="36" x2="318" y1={py(0)} y2={py(0)} stroke="#ad9c85" strokeDasharray="3 3" />
        <polyline points={costs.map((cost, i) => `${px(i)},${py(cost)}`).join(" ")} fill="none" stroke="#382e27" strokeWidth="2.2" />
        {costs.map((cost, i) => <g key={i}><circle cx={px(i)} cy={py(cost)} r="3" fill="#382e27" /><text x={px(i)} y={py(cost) + (i % 2 ? 24 : -15)} textAnchor="middle" fontSize="14">{cost}</text></g>)}
        <line x1={px(decision.current)} y1={py(costs[decision.current])} x2={px(decision.candidate)} y2={py(costs[decision.candidate])} stroke="#933e28" strokeWidth="2.5" strokeDasharray="4 3" />
        <rect x={px(best) - 7} y={py(costs[best]) - 7} width="14" height="14" fill="none" stroke="#25594e" strokeWidth="2" />
        <circle cx={px(current)} cy={py(costs[current])} r="5.2" fill="#f3eadb" stroke="#382e27" strokeWidth="2" />
        <path d={`M ${px(decision.candidate)} ${py(costs[decision.candidate]) - 12} l -5 -8 h 10 Z`} fill="#933e28" />
        <text x="36" y="195" fontSize="14">□ Best · ○ Current · ▼ Candidate</text>
        <text x="36" y="226" fontSize="14">{play ? "Slow" : "Acceptance"} interval</text>
        <line x1="36" x2="318" y1="245" y2="245" stroke="#a8998a" strokeWidth="7" opacity=".4" />
        <line x1="36" x2={pbar(decision.probability)} y1="245" y2="245" stroke="#25594e" strokeWidth="7" />
        <line x1={pbar(decision.draw)} x2={pbar(decision.draw)} y1="231" y2="259" stroke="#382e27" strokeWidth="2.3" strokeDasharray="4 2" />
        <text x="36" y="273" fontSize="14">0</text><text x="318" y="273" textAnchor="end" fontSize="14">1</text>
        <text x="177" y="273" textAnchor="middle" fontSize="14">Dashed tick · draw {fmt(decision.draw)}</text>
        {play && <>
          <text x="36" y="302" fontSize="14">Fast interval</text>
          <line x1="36" x2="318" y1="319" y2="319" stroke="#a8998a" strokeWidth="7" opacity=".4" />
          <line x1="36" x2={pbar(fastDecision.probability)} y1="319" y2="319" stroke="#933e28" strokeWidth="7" />
          <line x1={pbar(decision.draw)} x2={pbar(decision.draw)} y1="307" y2="330" stroke="#382e27" strokeWidth="2.3" strokeDasharray="4 2" />
        </>}
      </svg>
      <Range label={play ? "Set the initial temperature" : "Warm this proposal"} value={state.temp} min={0} max={5} step={.001} format={fmt} onChange={temp => set({ temp })} />
      {play && <table><thead><tr><th>Schedule</th><th>Candidate ΔE</th><th>Current cost</th><th>Best cost</th></tr></thead><tbody>
        <tr><th scope="row">Slow</th><td>{decision.delta}</td><td>{costs[decision.next]}</td><td>{costs[slow[state.index - 1].best]}</td></tr>
        <tr><th scope="row">Fast</th><td>{fastDecision.delta}</td><td>{costs[fastDecision.next]}</td><td>{costs[fastDecision.best]}</td></tr>
      </tbody></table>}
      {play && <details><summary>Paired decision log</summary>
        <ol>{slow.slice(0, state.index).map((warm, i) => <li key={i}>
          Offset {warm.offset > 0 ? "+1" : "−1"}, draw {fmt(warm.draw)}. Slow {warm.accepted ? "accepts" : "rejects"} (current {costs[warm.next]}, best {costs[warm.best]}), fast {fast[i].accepted ? "accepts" : "rejects"} (current {costs[fast[i].next]}, best {costs[fast[i].best]}).{fork === i ? " First fork." : ""}
        </li>)}</ol>
      </details>}
      <figcaption>The solid interval ends at the acceptance probability. The dashed draw must fall strictly inside the upper endpoint for an uphill move.</figcaption>
    </figure>
  </Notebook>;
}
