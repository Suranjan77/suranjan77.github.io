"use client";

import { useEffect } from "react";

import { Choices, Handle, Lesson, More, Press, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { things } from "./costume";
import { bitMaskScore, breedMasks, maskPopulation, maskTournament, runMaskGenerations, targetMask } from "./model";
import { loom, order, slots } from "./tide";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import type { spec } from "./Explorer";

type State = Record<keyof typeof spec, number>;
type Props = { state: State; set: (patch: Partial<State>) => void; reset: () => void };

const tips = [
  { title: "Thread the loom", prompt: "Slide the scissors across the two rolls.", observe: "One seam down a ribbon means the top roll supplied it. Two seams mean the lower roll did. Even a zero has a parent." },
  { title: "A new pair of boots", prompt: "Tap the fifth patch to remove the boots, then put them back.", observe: "Both rolls show zero. Only flipping the inherited zero can give the snowman boots." },
  { title: "A place in the group", prompt: "Take the child out and put it back. Check the group under More to change.", observe: "The child replaces the weakest member. The best is kept safe." },
  { title: "Repeat a generation", prompt: "Go back a round, then forward again.", observe: "With the same seed, the same cut and flips dress the child again." },
];

const names = (mask: string) => things.filter((_,i) => mask[i] === "1").map(t => t.name).join(", ") || "nothing";
const score = (n: number) => n.toFixed(2);

type Family = {
  generation: ReturnType<typeof runMaskGenerations>[number]; group: string[]; groups: number[][];
  weakest: number; first: string; second: string; cut: number; flips: boolean[]; result: ReturnType<typeof breedMasks>;
};

export default function Tidefall({ state, set, reset, generation, group, groups, weakest, first, second, cut, flips, result }: Props & Family) {
  const phone = useNarrow(), auto = !!state.mode, made = state.phase === 2;
  const { child, inherited, before, after } = result;
  const game = useGame("genetic-algorithm", replay => [0,1,2].map(i => {
    const { start, target, won } = order(i,replay);
    const different = slots.filter(j => target[j] !== child[j]);
    return {
      name: ["Tailor","Surprise","Première"][i], start: () => set(start),
      goal: <>{["Slide the scissors to give the snowman just","Flip one patch to make this outfit","Pick a cut and one flip, then raise the curtain for"][i]} {names(target)}.</>,
      won: won(child,state.phase),
      lost: i === 2 && made && <>Cut {cut} left {different.length} wrong. Check {things[different[0]]?.name} at position {(different[0] ?? 0)+1} on roll {different[0] < cut ? 1 : 2}.</>,
      why: i === 0 ? <>The top roll supplied {cut} {cut===1 ? 'ribbon' : 'ribbons'}. The lower roll supplied {8-cut}.</>
        : i === 1 ? <>Both rolls lacked {things[flips.findIndex(Boolean)]?.name}. The flip took the score from {score(before)} to {score(after)}.</>
        : <>Cut {cut} gave {inherited}. One flip made {child}, the ordered outfit.</>,
    };
  }));
  const frozen = game.won || game.lost || (game.at === 2 && made);
  const hidden = game.at === 2 && !made, canCut = !auto && !frozen && game.at !== 1;
  const canFlip = !auto && !frozen && game.at !== 0;
  const edit = (patch: Partial<State>) => set({ phase: 0, ...patch });
  const change = (i: number) => edit({ bits: game.at === null ? state.bits ^ 1 << i : flips[i] ? 0 : 1 << i });
  const birth = generation.births[state.offspring];
  const status = auto ? `Round ${state.gen}, child ${state.offspring+1}. ${generation.dropped === state.offspring ? "The old champion takes this place." : "This child stays."}`
    : made ? `The child replaces the weakest member, number ${weakest+1}.` : "";
  const { leave } = game;
  useEffect(() => {
    window.addEventListener("popstate", leave);
    return () => window.removeEventListener("popstate", leave);
  }, [leave]);

  return <Lesson game={game} tips={tips} reset={reset}
    ask={auto ? "Each round breeds eight new outfits. Go back a round to trace where one came from." : "Slide the scissors to mix two costumes. A 1 means wear it. Tap a hanging patch to flip it."}
    working={<>
      <p>The judge wants {targetMask} ({names(targetMask)}). Each match earns 1, each worn item costs 0.15. The score for the inherited outfit {inherited} is {score(before)}. { !hidden && <>After flips, {child} scores {score(after)}.</>}</p>
      <p>Roll one supplies positions 1 to {cut}, roll two supplies the rest. A mutation turns 0 into 1 or 1 into 0, even if the parents agree.</p>
      <p>A contest takes the best score of three draws with repeats, favouring the earlier member in a tie. {groups.map((members,i) => `Contest ${i+1} draws ${members.map(n => n+1).join(", ")} and picks ${maskTournament(auto ? generation.previous : maskPopulation,members)+1}.`).join(" ")}</p>
      {auto && <p>Each draw below {score(state.probability)} flips a patch. Child {state.offspring+1} drew {birth.draws.map(n => n.toFixed(3)).join(", ")}. {generation.eliteIndex === null ? "All children stay." : `Old member ${generation.eliteIndex+1} replaces child ${generation.dropped!+1}.`}</p>}
    </>}>
    <Scene lesson="genetic-algorithm" size={phone ? [360,540] : [1000,500]} input={loom(phone,first,second,cut,flips,made,hidden,game.won)} onRest={game.rest}
      label={`Rolls ${first} and ${second}, cut after ${cut}. ${hidden ? "Curtain closed" : "Child wears " + names(child) + ", score " + score(after)}.`}>
      {(m,moving) => {
        const scissors = m[16], unit = m[1].x-m[0].x;
        return <g textAnchor="middle">
          {m.slice(0,16).map(({x,y,v},i) => <text key={i} x={x} y={y+6} className="ls-halo is-strong">{v}</text>)}
          {canCut && <Handle x={scissors.x} y={scissors.y-12} label="Scissors" text={`cut after ${cut}`} axis="x" min={1} max={7} now={cut} hit={phone ? 24 : 35}
            onDrag={p => edit({ cut: (p.x-m[0].x)/unit+.5 })} onStep={dx => edit({ cut: cut+dx })} />}
          {slots.map(i => {
            const from = m[17+i*2], to = m[18+i*2], label = things[i].name;
            const hit = phone ? 46.4 : unit;
            const face = <>
              <text y={from.y-to.y+5} className="is-strong ls-halo" style={{fontSize:phone?13:16}}>{i < cut ? "A" : "B"} {from.v}</text>
              <text y="6" className="is-strong" style={{fontSize:phone?17:24}}>{hidden ? flips[i] ? "↻" : "?" : moving ? Math.round(to.v) : child[i]}{flips[i] && !hidden && "*"}</text>
              <text y={(phone ? 487+(i%2)*20 : 440+(i%2)*21)-to.y} className="ls-halo is-strong" style={{fontSize:phone?13:16}}>{label}</text>
            </>;
            return canFlip ? <Press key={i} x={to.x} y={to.y} label={`Flip ${label}, inherited ${inherited[i]} from ${i < cut ? "A" : "B"}`} pressed={flips[i]} onPress={() => change(i)}>
              <rect x={(i-3.5)*(hit-unit)-hit/2} width={hit} y={-unit} height={unit*1.6} fill="transparent" />{face}
            </Press> : <g key={i} transform={`translate(${to.x} ${to.y})`}>{face}</g>;
          })}
          <text x={m[33].x} y={m[33].y} className="ls-halo is-strong">{hidden ? "Ready?" : "Score " + score(after)}</text>
          {phone && <text x="53" y="94" className="ls-halo is-strong">Cut {cut}</text>}
        </g>;
      }}
    </Scene>
    <div className="ls-below">
      <div className="ls-row">
        {auto ? <>
          <button type="button" disabled={state.gen===1} onClick={() => set({gen:state.gen-1})}>Back a round</button>
          <button type="button" className="is-main" disabled={state.gen===30} onClick={() => set({gen:state.gen+1})}>Next round</button>
          <button type="button" onClick={() => set({mode:0})}>Choose by hand</button>
        </> : <>
          {canCut && [-1,1].map(d => <button key={d} type="button" disabled={cut+d<1 || cut+d>7} onClick={() => edit({cut:cut+d})}>{d<0 ? "Cut left" : "Cut right"}</button>)}
          {hidden && <button type="button" disabled={!state.bits} className="is-main" onClick={() => set({phase:2})}>Raise curtain</button>}
          {game.at === null && <button type="button" className="is-main" onClick={() => set({phase:made ? 0 : 2})}>{made ? "Take child out" : "Add to group"}</button>}
        </>}
      </div>
      <Says><p>{status} {hidden ? "Tap a patch to mark one flip. A is the top roll." : flips.some(Boolean) ? <>A star marks a mutation. Score {score(before)} → {score(after)}.</> : <>Roll A gives {cut} {cut===1?'ribbon':'ribbons'}, B gives {8-cut}. {first[4]==="0" && second[4]==="0" && "Neither has boots."}</>}</p></Says>
    </div>
    <More>
      {game.at !== null ? <button type="button" onClick={game.leave}>Explore freely</button> : auto ? <>
        <Range label="Child" min={1} max={8} step={1} value={state.offspring+1} onChange={n => set({offspring:n-1})} />
        <Range label="Chance of a flip" min={0} max={1} step={.05} value={state.probability} onChange={probability => set({probability})} />
        <button type="button" onClick={() => set({ seed:(state.seed+1)%100,gen:1 })}>Change seed ({state.seed})</button>
      </> : <>
        <button type="button" onClick={() => set({mode:1,gen:1})}>Let it run by itself</button>
        {(["a","b"] as const).map(key => <label key={key}>Roll {key.toUpperCase()} <select value={state[key]} onChange={e => edit({[key]:Number(e.target.value)})}>{maskPopulation.map((mask,i) => <option key={i} value={i}>{i+1} · {mask}</option>)}</select></label>)}
        <button type="button" onClick={() => edit({a:maskTournament(maskPopulation,groups[0]),b:maskTournament(maskPopulation,groups[1])})}>Choose by contest</button>
      </>}
      {(auto || made) && <ol>{group.map((mask,i) => <li key={i}>{mask} · {score(bitMaskScore(mask))}{!auto && weakest===i ? " (child)" : ""}</li>)}</ol>}
      <Choices label="Best member" options={["May leave","Keep safe"]} value={state.elite} onChange={elite => {game.leave(); edit({elite});}} />
    </More>
  </Lesson>;
}
