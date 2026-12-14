"use client";

import { useId } from "react";
import { Choices, Notebook, useExperiment } from "@/viz/kit/Notebook";
import { snapshotCase, snapshotGeneration, swarmBound, type SwarmVec } from "./model";

const logKeys = ["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8"] as const;
const spec = { caseId: [0, 0, 3, 1], point: [0, 0, 3, 1], muted: [0, 0, 7, 1], generation: [0, 0, 8, 1], s1: [0, 0, 7, 1], s2: [0, 0, 7, 1], s3: [0, 0, 7, 1], s4: [0, 0, 7, 1], s5: [0, 0, 7, 1], s6: [0, 0, 7, 1], s7: [0, 0, 7, 1], s8: [0, 0, 7, 1] } as const;
const presets = [{}, { caseId: 1 }, { caseId: 2, muted: 1 }, { caseId: 3 }];
const fmt = (value: number) => value.toFixed(2);
const pair = ([x, y]: SwarmVec) => `(${fmt(x)}, ${fmt(y)})`;
const add = (a: SwarmVec, b: SwarmVec): SwarmVec => [a[0] + b[0], a[1] + b[1]];
const names = ["Inertia", "Personal", "Shared"];
const strokes = ["#382e27", "#933e28", "#25594e"];

export default function Explorer() {
  const id = useId();
  const { state, set, reset } = useExperiment(spec, presets);
  let particles = snapshotCase(state.caseId);
  for (let i = 0; i < state.generation; i++) particles = snapshotGeneration(particles, state.caseId, i, state[logKeys[i]]).next;
  const full = snapshotGeneration(particles, state.caseId, state.generation, 0);
  const comparison = full.moves[state.point];
  const { moves, global } = snapshotGeneration(particles, state.caseId, state.generation, state.muted);
  const particle = particles[state.point];
  const moving = moves[state.point];
  const terms = [moving.inertia, moving.personal, moving.social];
  const vertices = terms.reduce<SwarmVec[]>((acc, term) => [...acc, add(acc.at(-1)!, term)], [particle.position]);
  const fullLength = [comparison.inertia, comparison.personal, comparison.social].reduce((sum, term) => sum + Math.hypot(...term), 0);
  const graphScale = Math.min(42, 100 / Math.max(.5, fullLength));
  const xp = (value: number) => 176 + (value - particle.position[0]) * graphScale;
  const yp = (value: number) => 103 - (value - particle.position[1]) * graphScale;
  const xm = (value: number) => 176 + value * 22;
  const ym = (value: number) => 294 - value * 22;
  const clamped = moving.proposed.some((value, i) => value !== moving.accepted[i]);

  return <Notebook question="Can these three contributions carry a particle past its shared target?" reset={reset}
    controls={<>
      <Choices label="Snapshot" options={["Four particles", "Inertia overshoot", "Attraction overshoot", "Boundary clamp"]} value={state.caseId}
        onChange={caseId => set({ caseId, generation: 0, muted: 0, point: 0 })} />
      <Choices label="Inspect particle" options={["1", "2", "3", "4"]} value={state.point} onChange={point => set({ point })} />
      <div className="nb-row">
        <button disabled={state.generation === 0} onClick={() => set({ generation: state.generation - 1, muted: state[logKeys[state.generation - 1]] })}>Rewind</button>
        <button disabled={state.generation === 8} onClick={() => set({ generation: state.generation + 1, [logKeys[state.generation]]: state.muted })}>Advance whole swarm</button>
      </div>
      <p>Generation {state.generation} · {4 * state.generation} positions evaluated since this snapshot · best observed cost {fmt(global.bestCost)}</p>
    </>}
    reading={<><p>Proposed <strong>{pair(moving.proposed)}</strong> · accepted <strong>{pair(moving.accepted)}</strong>{clamped && " after clamping"}.</p>
      <p>Shared target {pair(global.best)} · all terms endpoint {pair(comparison.proposed)} · velocity carried {pair(moving.carried)}.</p></>}
    working={<p>New velocity is ωv + c₁r₁⊙(p − x) + c₂r₂⊙(g − x), with ω, c₁ and c₂ all 1 here. Bests p and g are frozen across the entire generation. Random factors are independent for each coordinate and term in the seeded swarm and fixed for the initial horizontal demonstrations. Add velocity to position, clamp each coordinate to [−3, 3] and zero a velocity component if its proposal crossed that edge. After all evaluations, update only strictly improved records.</p>}>
    <figure>
      <div className="nb-row">{names.map((name, i) => <button key={name} aria-pressed={Boolean(state.muted & 1 << i)} onClick={() => set({ muted: state.muted ^ 1 << i })}>Mute {name.toLowerCase()}</button>)}</div>
      <svg viewBox="0 0 352 383" role="img" aria-label={`Particle ${state.point + 1}; proposed ${pair(moving.proposed)}, accepted ${pair(moving.accepted)}, shared target ${pair(global.best)}.`}>
        <defs>{strokes.map((color, i) => <marker key={color} id={id + i} markerWidth="5" markerHeight="5" refX="4.2" refY="2.5" orient="auto"><path d="M 0 0 L 5 2.5 L 0 5 Z" fill={color} /></marker>)}</defs>
        <text x="20" y="22" fontSize="16">Unclipped vector sum · start ○</text>
        <line x1="20" x2="332" y1="103" y2="103" stroke="#d5c8b6" />
        <line x1="176" x2="176" y1="33" y2="182" stroke="#d5c8b6" />
        {vertices.slice(1).map((end, i) => {
          const start = vertices[i];
          return terms[i].some(n => n !== 0) && <line key={i} x1={xp(start[0])} y1={yp(start[1])} x2={xp(end[0])} y2={yp(end[1])} stroke={strokes[i]} strokeWidth="3" strokeDasharray={i === 1 ? "6 3" : undefined} markerEnd={`url(#${id + i})`} />;
        })}
        <circle cx="176" cy="103" r="4" fill="#fff9eb" stroke="#382e27" />
        <line x1={xp(comparison.proposed[0])} x2={xp(comparison.proposed[0])} y1={yp(comparison.proposed[1]) - 8} y2={yp(comparison.proposed[1]) + 8} stroke="#382e27" strokeWidth="1.5" strokeDasharray="2 2" />
        {Math.abs(global.best[0] - particle.position[0]) * graphScale <= 133 && Math.abs(global.best[1] - particle.position[1]) * graphScale <= 64 && <rect x={xp(global.best[0]) - 4} y={yp(global.best[1]) - 4} width="8" height="8" fill="none" stroke="#25594e" strokeWidth="2" />}
        <text x="20" y="214" fontSize="15">Bounded space · [−3, 3] on both axes</text>
        <rect x={xm(-swarmBound)} y={ym(swarmBound)} width="132" height="132" fill="#eee2ce" stroke="#74695a" />
        <path d={`M ${xm(-3)} ${ym(0)} h 132 M ${xm(0)} ${ym(3)} v 132`} stroke="#c8b89e" />
        {particles.map(({ position }, i) => <circle key={i} cx={xm(position[0])} cy={ym(position[1])} r={i === state.point ? 4 : 3} fill={i === state.point ? "#382e27" : "#a8998a"} />)}
        <rect x={xm(global.best[0]) - 4} y={ym(global.best[1]) - 4} width="8" height="8" fill="none" stroke="#25594e" strokeWidth="2" />
        <circle cx={xm(moving.accepted[0])} cy={ym(moving.accepted[1])} r="6" fill="none" stroke="#933e28" strokeWidth="2" />
        <text x="20" y="378" fontSize="14">□ Shared best · ○ Accepted · dashed tick: all terms</text>
      </svg>
      <table><thead><tr><th>Contribution</th><th>Vector</th><th>Draw</th></tr></thead><tbody>{terms.map((term, i) => <tr key={i}><td>{names[i]}</td><td>{pair(term)}</td><td>{i === 0 ? "—" : pair(i === 1 ? moving.r1 : moving.r2)}</td></tr>)}</tbody></table>
    </figure>
  </Notebook>;
}
