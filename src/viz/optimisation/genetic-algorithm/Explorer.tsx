"use client";

import { useMemo } from "react";
import { Choices, Figure, Handle, Lesson, More, Press, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { Dressed, things } from "./costume";
import { bitMaskScore, breedMasks, maskPopulation, maskTournament, runMaskGenerations, targetMask } from "./model";
import styles from "./family.module.css";

const spec = { mode: [0, 0, 1, 1], a: [0, 0, 7, 1], b: [1, 0, 7, 1], cut: [2, 1, 7, 1], bits: [0, 0, 255, 1], phase: [0, 0, 2, 1], seed: [17, 0, 99, 1], gen: [1, 1, 30, 1], offspring: [0, 0, 7, 1], probability: [.15, 0, 1, .05], elite: [1, 0, 1, 1] } as const;
const presets = [{}, { bits: 16 }, { phase: 2, bits: 16 }, { mode: 1, gen: 3 }];
const slots = Array.from({ length: 8 }, (_, i) => i);
const score = (value: number) => value.toFixed(2).replace("-", "−");
const tournament = [[0, 6, 7], [1, 3, 6]];
const words = (names: string[]) => names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
const wears = (mask: string) => words(slots.filter(i => mask[i] === "1").map(i => things[i].name)) || "nothing";
const from = ["#cfe0d3", "#f3dca9"], edge = ["#28584e", "#8a5a14"];

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const auto = Boolean(state.mode);
  const history = useMemo(() => runMaskGenerations(state.gen, state.probability, Boolean(state.elite), state.seed), [state.gen, state.probability, state.elite, state.seed]);
  const generation = history[state.gen - 1];
  const birth = generation.births[state.offspring];
  const first = auto ? generation.previous[birth.parents[0]] : maskPopulation[state.a];
  const second = auto ? generation.previous[birth.parents[1]] : maskPopulation[state.b];
  const cut = auto ? birth.cut : state.cut;
  const flips = slots.map(i => auto ? birth.draws[i] < state.probability : Boolean(state.bits & 1 << i));
  const result = auto ? birth : breedMasks(first, second, cut, flips);
  const weakest = maskPopulation.reduce((worst, mask, i) => bitMaskScore(mask) <= bitMaskScore(maskPopulation[worst]) ? i : worst, 0);
  const best = maskTournament(maskPopulation, slots);
  const replace = !state.elite || weakest !== best;
  const group = auto ? generation.population : maskPopulation.map((mask, i) => i === weakest && replace ? result.child : mask);
  const kept = auto ? generation.dropped : state.elite ? best : null;
  const groups = auto ? birth.groups : tournament;
  const edit = (patch: Partial<typeof state>) => set({ phase: 0, ...patch });
  const flipped = slots.filter(i => flips[i]);
  const fresh = flipped.filter(i => first[i] === second[i]);

  // Three strips of eight cards. The cut goes through both parents.
  const left = narrow ? 62 : 178, w = narrow ? 37 : 88, h = narrow ? 46 : 92;
  const rows = narrow ? [12, 78, 184] : [14, 134, 304];
  const size = narrow ? 38 : 76;
  const line = left + cut * w;
  const wide = narrow ? 360 : 1000, high = narrow ? 236 : 404;
  const strip = (mask: string, row: number) => <>
    <Dressed bits={mask} x={narrow ? 34 : 78} y={rows[row] + h - (narrow ? 1 : 4)} size={row === 2 ? size * 1.12 : size} />
    {!narrow && <g transform={`translate(${left + 8 * w + 16} ${rows[row] + h / 2})`}>
      <text y="-6" className="is-quiet">score</text>
      <text y="22" className="is-strong" style={{ fontSize: 24 }}>{score(bitMaskScore(mask))}</text>
    </g>}
  </>;
  const card = (mask: string, i: number, row: number) => {
    const source = i < cut ? 0 : 1, used = row === 2 || row === source;
    const on = mask[i] === "1";
    return <g key={i} transform={`translate(${left + i * w} ${rows[row]})`} opacity={used ? 1 : .38}>
      <g data-tf={460} data-values={[w, h, row === 2 ? source : row, Number(row === 2 && flips[i]), Number(on), row === 2 ? rows[source] - rows[2] : 0, Number(used)].join(" ")} />
      <rect data-paper="" x="1.5" y="0" width={w - 3} height={h} rx="3" fill={row === 2 && flips[i] ? "#f6c3a6" : used ? from[row === 2 ? source : row] : "#f4ead6"} stroke={row === 2 && flips[i] ? "#913e28" : edge[row === 2 ? source : row]} strokeWidth={row === 2 && flips[i] ? 3 : 1.5} />
      {on ? <g transform={`translate(${w / 2} ${h * (narrow ? .5 : .42)}) scale(${narrow ? .85 : 1.45})`} stroke="#232127" strokeWidth="2" strokeLinejoin="round">{things[i].icon}</g>
        : <path d={`M${w / 2 - 6} ${h * (narrow ? .5 : .42)}h12`} stroke="#8a7866" strokeWidth="3" />}
      {!narrow && <text x={w / 2} y={h - 9} textAnchor="middle" style={{ fontSize: 15.5 }} className={on ? undefined : "is-quiet"}>{on ? things[i].name : "none"}</text>}
      {row === 2 && flips[i] && <path transform={`translate(${w - (narrow ? 5 : 11)} ${narrow ? 3 : 8}) scale(${narrow ? .8 : 1.15})`} d="M0-11L3-3 11-3 5 2 7 11 0 6-7 11-5 2-11-3-3-3Z" fill="#f0b64b" stroke="#6d3d12" strokeWidth="1.6" />}
    </g>;
  };

  return <Lesson reset={reset}
    ask={auto ? "Eight children replace the group each time. Watch the costumes drift towards what the judge likes." : "The child gets its costume from two parents. Slide the scissors to choose how much comes from each. Then press one of the child's cards for a surprise."}
    working={<>
      <p>A costume is eight cards, written as 1 for worn and 0 for not. The judge wants {targetMask}: crown, scarf, balloon, flower and boots, and nothing else. A costume scores 1 for every card that matches, less 0.15 for each thing worn.</p>
      <p>Child before surprises: {result.inherited}, score {score(result.before)}. After: {result.child}, score {score(result.after)}. Cards 1 to {cut} come from parent 1 and the rest from parent 2.</p>
      <p>To choose a parent, draw three members at random, allowing repeats, and keep the best score. Ties go to the earlier member. {groups.map((members, i) => `Parent ${i + 1}: best of ${members.map(n => n + 1).join(", ")} is ${maskTournament(auto ? generation.previous : maskPopulation, members) + 1}`).join(". ")}.</p>
      {auto && <p>Child {state.offspring + 1} drew {birth.draws.map(value => value.toFixed(3)).join(", ")}. A draw below {state.probability.toFixed(2)} flips that card. {generation.eliteIndex === null ? "All eight children replace the old group." : `The best of the old group, member ${generation.eliteIndex + 1}, is copied over the weakest child, number ${generation.dropped! + 1}.`}</p>}
    </>}>
    <Figure size={[wide, high]} label={`Parent 1 wears ${wears(first)}. Parent 2 wears ${wears(second)}. The child wears ${wears(result.child)}.`}>
      <path d={`M${left + cut * w / 2} ${rows[1] + h + 4}V${rows[2] - 6}`} stroke={edge[0]} strokeWidth="2.5" strokeDasharray="3 6" />
      <path d={`M${left + (cut + 8) * w / 2} ${rows[1] + h + 4}V${rows[2] - 6}`} stroke={edge[1]} strokeWidth="2.5" strokeDasharray="3 6" />
      <text x={left + cut * w / 2 + 8} y={(rows[1] + h + rows[2]) / 2 + 5} style={{ fill: edge[0] }}>{narrow ? "parent 1" : "from parent 1"}</text>
      <text x={left + (cut + 8) * w / 2 + (narrow ? -8 : 8)} y={(rows[1] + h + rows[2]) / 2 + 5} textAnchor={narrow ? "end" : undefined} style={{ fill: edge[1] }}>{narrow ? "parent 2" : "from parent 2"}</text>
      {[first, second].map((mask, row) => <g key={row}>{strip(mask, row)}{slots.map(i => card(mask, i, row))}</g>)}
      {strip(result.child, 2)}
      {slots.map(i => auto ? card(result.child, i, 2)
        : <Press key={i} label={`Child, ${things[i].name}: ${result.child[i] === "1" ? "worn" : "not worn"}, ${flips[i] ? "a surprise" : `from parent ${i < cut ? 1 : 2}`}. Flip it`} pressed={flips[i]} onPress={() => edit({ bits: state.bits ^ 1 << i })}>{card(result.child, i, 2)}</Press>)}
      <g data-tf={461} data-values={[line, rows[0] - 8, rows[1] + h + 8, Number(auto), narrow ? 3 : 5].join(" ")} />
      <path data-paper="" d={`M${line} ${rows[0] - 8}V${rows[1] + h + 8}`} stroke="#382e27" strokeWidth="4" strokeDasharray={auto ? "6 5" : undefined} />
      {!auto && <Handle x={line} y={(rows[0] + rows[1] + h) / 2} axis="x" label="Scissors" text={`cut after ${things[cut - 1].name}`} now={cut} min={1} max={7} hit={narrow ? 23 : 32}
        onDrag={to => edit({ cut: Math.round((to.x - left) / w) })} onStep={dx => edit({ cut: cut + dx })}>
        <circle r={narrow ? 15 : 21} fill="#fffaf0" stroke="#382e27" strokeWidth="3" />
        <g data-tf={462} data-values={[narrow ? 27 : 37, cut].join(" ")} />
        <g data-paper="" transform={`scale(${narrow ? .62 : .86})`} fill="none" stroke="#382e27" strokeWidth="3.4" strokeLinecap="round"><path d="M-4 3L8-16M4 3L-8-16" /><circle cx="-7" cy="8" r="5" /><circle cx="7" cy="8" r="5" /></g>
      </Handle>}
    </Figure>
    <Says>
      {auto ? <p>Round {state.gen}, child {state.offspring + 1}. {flipped.length ? `By surprise it changed ${words(flipped.map(i => things[i].name))}.` : "No surprises this time."} Best costume in the group: <strong>{score(Math.max(...generation.population.map(bitMaskScore)))}</strong> of a possible {score(bitMaskScore(targetMask))}.</p>
        : fresh.length ? <p>No cut could do that: both parents have the same card for <strong>{words(fresh.map(i => things[i].name))}</strong>. Only a surprise, called a <strong>mutation</strong>, can change it. The judge&apos;s score goes from {score(result.before)} to {score(result.after)}.</p>
        : flipped.length ? <p>A surprise changed {words(flipped.map(i => things[i].name))}. The judge&apos;s score goes from {score(result.before)} to <strong>{score(result.after)}</strong>.</p>
        : <p>The child wears {wears(result.child)}. Left of the scissors came from parent 1, right of them from parent 2. {first[4] === "0" && second[4] === "0" ? "The judge would like boots too. Neither parent has them, so no cut can help." : ""}</p>}
    </Says>
    <div className="ls-row">
      {auto ? <>
        <button type="button" className={styles.main} disabled={state.gen === 30} onClick={() => set({ gen: state.gen + 1 })}>Next round</button>
        <button type="button" disabled={state.gen === 1} onClick={() => set({ gen: state.gen - 1 })}>Back a round</button>
        <label>Look at child <select value={state.offspring} onChange={event => set({ offspring: Number(event.target.value) })}>{slots.map(i => <option key={i} value={i}>{i + 1}</option>)}</select></label>
      </> : <>
        <button type="button" className={styles.main} aria-pressed={state.phase === 2} onClick={() => set({ phase: state.phase === 2 ? 0 : 2 })}>{state.phase === 2 ? "Take the child out again" : "Put the child in the group"}</button>
        <button type="button" onClick={() => set({ mode: 1, gen: 1 })}>Let it run by itself</button>
      </>}
      {auto && <button type="button" onClick={() => set({ mode: 0 })}>Choose by hand</button>}
    </div>
    {(auto || state.phase === 2) && <div className={styles.group}>
      <p>{auto ? `The group after round ${state.gen}.` : replace ? `The child takes the place of member ${weakest + 1}, who had the lowest score.` : "Member 1 is protected, so nobody leaves."} {kept !== null && `Member ${kept + 1} is the best of the old group and is kept safe.`}</p>
      <ol>{group.map((mask, i) => <li key={i} data-new={!auto && i === weakest && replace || undefined} data-kept={i === kept || undefined}>
        <svg viewBox="-20 -14 160 142" role="img" aria-label={`Member ${i + 1} wears ${wears(mask)}`}><Dressed bits={mask} x={60} y={115} size={120} /></svg>
        <span>{score(bitMaskScore(mask))}</span></li>)}</ol>
    </div>}
    <More>
      {auto ? <>
        <Range label="Chance of a surprise on each card" value={state.probability} min={0} max={1} step={.05} format={value => `${Math.round(value * 100)}%`} onChange={probability => set({ probability })} />
        <button type="button" onClick={() => set({ seed: (state.seed + 1) % 100, gen: 1 })}>Start with different luck ({state.seed})</button>
      </> : <>
        {(["a", "b"] as const).map((key, n) => <label key={key} className={styles.pick}>Parent {n + 1}
          <select value={state[key]} onChange={event => edit({ [key]: Number(event.target.value) })}>{maskPopulation.map((mask, i) => <option key={i} value={i}>{i + 1}: {wears(mask)}</option>)}</select></label>)}
        <button type="button" onClick={() => edit({ a: maskTournament(maskPopulation, tournament[0]), b: maskTournament(maskPopulation, tournament[1]) })}>Pick parents by contest, best of three</button>
      </>}
      <Choices label="Best member of the group" options={["May be replaced", "Kept safe"]} value={state.elite} onChange={elite => edit({ elite })} />
    </More>
  </Lesson>;
}
