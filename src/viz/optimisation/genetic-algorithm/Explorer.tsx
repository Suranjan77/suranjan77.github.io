"use client";

import { useMemo } from "react";
import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { bitMaskScore, breedMasks, maskPopulation, maskTournament, runMaskGenerations, targetMask } from "./model";

const spec = { mode: [0, 0, 1, 1], a: [0, 0, 7, 1], b: [1, 0, 7, 1], cut: [2, 1, 7, 1], bits: [0, 0, 255, 1], phase: [0, 0, 2, 1], seed: [17, 0, 99, 1], gen: [1, 1, 30, 1], offspring: [0, 0, 7, 1], probability: [.15, 0, 1, .05], elite: [1, 0, 1, 1] } as const;
const presets = [{}, { bits: 16 }, { phase: 2, bits: 16 }, { mode: 1, gen: 3 }];
const bitPositions = Array.from({ length: 8 }, (_, i) => i);
const score = (value: number) => value.toFixed(2);
const tournament = [[0, 6, 7], [1, 3, 6]];

export default function Explorer() {
  const { state, set, reset } = useExperiment(spec, presets);
  const automatic = Boolean(state.mode);
  const history = useMemo(() => runMaskGenerations(state.gen, state.probability, Boolean(state.elite), state.seed), [state.gen, state.probability, state.elite, state.seed]);
  const generation = history[state.gen - 1];
  const seeded = generation.births[state.offspring];
  const first = automatic ? generation.previous[seeded.parents[0]] : maskPopulation[state.a];
  const second = automatic ? generation.previous[seeded.parents[1]] : maskPopulation[state.b];
  const cut = automatic ? seeded.cut : state.cut;
  const mutations = bitPositions.map(i => automatic ? seeded.draws[i] < state.probability : Boolean(state.bits & 1 << i));
  const result = automatic ? seeded : breedMasks(first, second, cut, mutations);
  const weakest = maskPopulation.reduce((worst, mask, i) => bitMaskScore(mask) <= bitMaskScore(maskPopulation[worst]) ? i : worst, 0);
  const best = maskTournament(maskPopulation, bitPositions);
  const replace = !state.elite || weakest !== best;
  const nextManual = maskPopulation.map((mask, i) => i === weakest && replace ? result.child : mask);
  const popRows = automatic ? generation.population : state.phase === 2 ? nextManual : maskPopulation;
  const winner = automatic ? generation.eliteIndex : state.elite ? best : null;
  const groups = automatic ? seeded.groups : tournament;
  function startManual(patch: Partial<typeof state>) { set({ phase: 0, ...patch }); }

  return <Notebook question="Where did each bit come from, and which operation can introduce a bit both parents lack?" reset={reset}
    controls={<>
      <Choices label="Breeding mode" options={["Manual offspring", "Seeded generations"]} value={state.mode} onChange={mode => set({ mode })} />
      {automatic ? <>
        <Range label="Mutation probability per bit" value={state.probability} min={0} max={1} step={.05} format={value => `${Math.round(value * 100)}%`} onChange={probability => set({ probability })} />
        <div className="nb-row"><button disabled={state.gen === 1} onClick={() => set({ gen: state.gen - 1 })}>Rewind generation</button><button disabled={state.gen === 30} onClick={() => set({ gen: state.gen + 1 })}>Advance generation</button></div>
        <label>Inspect offspring <select value={state.offspring} onChange={event => set({ offspring: Number(event.target.value) })}>{bitPositions.map(i => <option key={i} value={i}>{i + 1}</option>)}</select></label>
        <button onClick={() => set({ seed: (state.seed + 1) % 100, gen: 1 })}>Change seed ({state.seed})</button>
      </> : <>
        <Range label="Slide the cut" value={state.cut} min={1} max={7} step={1} format={value => `after bit ${value}`} onChange={cut => startManual({ cut })} />
        <div className="nb-row">{(["a", "b"] as const).map(key => <label key={key}>Parent {key === "a" ? "1" : "2"} <select value={state[key]} onChange={event => startManual({ [key]: Number(event.target.value) })}>{maskPopulation.map((mask, i) => <option key={i} value={i}>{i + 1} · {mask}</option>)}</select></label>)}</div>
        <button onClick={() => startManual({ a: maskTournament(maskPopulation, tournament[0]), b: maskTournament(maskPopulation, tournament[1]) })}>Select by tournament</button>
        <fieldset><legend>Flip child bits</legend><div className="nb-row">{bitPositions.map(i => <button aria-label={`Flip bit ${i + 1}`} aria-pressed={mutations[i]} key={i} onClick={() => startManual({ bits: state.bits ^ 1 << i })}>{i + 1}</button>)}</div></fieldset>
        <div className="nb-row"><button disabled={state.phase > 0} onClick={() => set({ phase: 1 })}>Evaluate child</button><button disabled={state.phase !== 1} onClick={() => set({ phase: 2 })}>Replace a member</button>{state.phase > 0 && <button onClick={() => set({ phase: 0 })}>Rewind offspring</button>}</div>
      </>}
      <button aria-pressed={Boolean(state.elite)} onClick={() => startManual({ elite: 1 - state.elite })}>Preserve one elite</button>
    </>}
    reading={<><p>Inherited score <strong>{score(result.before)}</strong> → mutated score <strong>{score(result.after)}</strong>. Mutation contributes {score(result.after - result.before)}.</p>
      {automatic && <p>Generation {state.gen}. {winner === null ? "All eight offspring replace the previous population." : `Elite parent ${winner + 1} replaces offspring ${generation.dropped! + 1} unchanged.`}</p>}
      {!automatic && state.phase === 2 && <p>{replace ? `The child replaces previous member ${weakest + 1} in this manual one-child trial.` : "The final protected member remains."} {winner !== null && `Elite member ${winner + 1} stays protected.`}</p>}</>}
    working={<><p>Fitness = number of matches to {targetMask} minus 0.15 times selected bits. In a tournament sample three slots with replacement and keep the best score, breaking ties by lower slot ID. Single-cut crossover takes the prefix from parent 1 and the suffix from parent 2. Automatic mutation uses an independent uniform draw per bit; manual flips are chosen interventions.</p><p>Each automatic generation proposes eight offspring. With elitism, the best old mask replaces the weakest newborn, breaking weakest ties by later slot. The unmutated elite keeps its score. The manual trial inserts one offspring into the weakest available slot.</p>
    {automatic && <p>Offspring {state.offspring + 1} draws: {seeded.draws.map(value => value.toFixed(4)).join(", ")}.</p>}</>}>
    <figure>
      <table style={{ tableLayout: "fixed", width: "100%", textAlign: "center" }}>
        <thead><tr><th style={{ width: "25%" }} scope="col">Mask</th>{bitPositions.map(i => <th key={i} scope="col">{i + 1}</th>)}</tr></thead>
        <tbody>
          {[[first, "Parent 1"], [second, "Parent 2"], [result.inherited, "Inherited"], [result.child, "Mutated"]].map(([mask, name], r) => <tr key={name}>
            <th scope="row" style={{ textAlign: "left" }}>{name}</th>{[...mask].map((bit, i) => {
              const sourceFirst = i < cut;
              const inherited = r === 2 || r === 0 && sourceFirst || r === 1 && !sourceFirst;
              return <td key={i} style={{ borderRight: i === cut - 1 ? "2px solid #382e27" : undefined, background: r === 3 && mutations[i] ? "#eac3ad" : inherited ? sourceFirst ? "#dbe5d6" : "#f0ddbc" : undefined, fontWeight: r === 3 && mutations[i] ? 800 : undefined, paddingInline: 1 }}>{bit}{r === 3 && mutations[i] ? "*" : ""}</td>;
            })}
          </tr>)}
          <tr><th scope="row" style={{ textAlign: "left" }}>From</th>{bitPositions.map(i => <td key={i} style={{ paddingInline: 1 }}>{i < cut ? "P1" : "P2"}</td>)}</tr>
        </tbody>
      </table>
      <details><summary>Tournament and population</summary>
        <p>{groups.map((group, i) => `Group ${i + 1}: ${group.map(value => value + 1).join(", ")} → ${maskTournament(automatic ? generation.previous : maskPopulation, group) + 1}`).join(" · ")}</p>
        <ol>{popRows.map((mask, i) => <li key={i}><code>{mask}</code> · {score(bitMaskScore(mask))}</li>)}</ol>
      </details>
      <figcaption>The vertical rule is after bit {cut}. * Marks a flip. {mutations[4] && first[4] === second[4] ? "Both parents started with the same bit at position 5." : "Compare the inherited and mutated rows at the same positions."}</figcaption>
    </figure>
  </Notebook>;
}
