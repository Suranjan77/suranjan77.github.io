"use client";

import { useEffect } from "react";

import { Choices, Lesson, More, Press, Says, useNarrow } from "@/viz/kit/Lesson";
import { probeBudget, probeCases } from "./model";
import { launch, letter, result, search, shelves, targets } from "./tide";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import type { spec } from "./Explorer";

type State = Record<keyof typeof spec, number>;
type Props = { state: State; set: (patch: Partial<State>) => void; reset: () => void };

const tips = [
  { title: "Look next door", prompt: "Tap both gold covers beside the puffin.", observe: "B has four layers of ice and D has three. Both are higher than C." },
  { title: "Stranded", prompt: "Peek under all the covers. Watch the count.", observe: "A is at water level. The search still knows only B, C and D, marked with gold rims." },
  { title: "Start again", prompt: "Check the neighbours, then tap a distant shelf to start again.", observe: "The puffin can start in a different dip. Each new shelf costs one look. Returning to a measured shelf is free." },
  { title: "Reach further", prompt: "Check every shelf up to two steps away from D.", observe: "B, C and E are all higher. Even a two-step search misses A." },
];

export default function Tidefall({ state, set, reset, keys }: Props & { keys: readonly (keyof State)[] }) {
  const phone = useNarrow(), grid = probeCases[state.caseId], field = grid.costs.length > grid.width;
  const history = keys.filter(k => state[k]), free = keys.filter(k => !state[k]);
  const map = search(grid, history.map(k => state[k]), state.reach + 1);
  const { current, evaluated, legal, unexplored, stopped, best } = map;
  const write = (codes: number[]) => set(Object.fromEntries(codes.slice(0, free.length).map((code, i) => [free[i], code])));
  const begin = (patch: Partial<State>) => set({ ...Object.fromEntries(keys.map(k => [k, 0])), show: 0, ...patch });
  const at = (k: number) => letter(k) + " at " + grid.costs[k];
  const checked = legal.filter(k => evaluated.includes(k)).map(at).join(", ");
  const game = useGame("landscapes-and-local-search", replay => [
    { name: "Scout", start: () => begin({ caseId: replay % 2, reach: 0 }), won: result(0, replay, map),
      goal: "Check the two gold covers. Can the puffin safely step down?",
      why: <>From {at(current)}, both steps climb ({checked}). The puffin has to stay here.</> },
    { name: "Leap", start: () => begin({ caseId: replay % 2, reach: 0, a01: replay % 2 ? 19 : 0 }),
      won: result(1, replay, map), goal: "Get the puffin to water level in one downhill move. Try looking two steps away.",
      why: <>From C at {grid.costs[2]}, a longer reach put A at 0 within one move, past B at {grid.costs[1]}.</> },
    { name: "One hop", start: () => begin({ caseId: 2, reach: 0, show: 1 }),
      goal: <>Pick a launch shelf. Hop on <strong>{letter(targets[replay % targets.length])}</strong> by taking the lowest neighbour. Ties go to the earlier letter.</>,
      won: result(2, replay, map), lost: history.length > 1 && <>From {at(state.a01 >= 17 ? state.a01 - 17 : current)}, the puffin {map.moves.at(-1)?.restarted || map.moves.length === 1 ? "could only stay" : "finished"} at {at(current)}. Check all four directions.</>,
      why: <>From {at(state.a01 >= 17 ? state.a01 - 17 : current)}, {at(current)} was the lowest neighbour in letter order.</> },
  ]);
  const shot = game.at === 2, playing = game.at !== null, done = game.lost || game.won;
  const step = () => write(unexplored.length ? unexplored.map(k => k + 1) : [32]);
  const action = (k: number) => {
    if (done || !free.length) return;
    if (shot) { if (history.length < 2) set({ a01: k + 17 }); }
    else if (unexplored.includes(k)) write([k + 1]);
    else if (!unexplored.length && best === k) step();
    else if (!playing && current !== k && !legal.includes(k)) write([17 + k]);
  };
  const cost = grid.costs[current], show = !!state.show, tall = field ? 500 : phone ? 412 : 500;
  const { leave } = game;
  useEffect(() => {
    window.addEventListener("popstate", leave);
    return () => window.removeEventListener("popstate", leave);
  }, [leave]);

  return <Lesson reset={reset} game={game} tips={tips}
    ask="The puffin needs lower ice. Check the neighbours in gold. Each layer adds one to the cost."
    working={<>
      <p>Each layer adds one to the cost. A local search tests every reachable shelf along a row or column, then takes the lowest strictly cheaper one. Ties go to the earlier letter. Edges never wrap.</p>
      <p>Each new shelf costs one look, even the starting point. A gold rim marks a paid look. Peeking changes only your view. Footprints show where the puffin has been.</p>
      <p>Measured in order {evaluated.map(at).join(", ")}. Lowest seen was {at(map.bestMeasured)}.</p>
      <p>Route {map.moves.map((m, i) => (i ? m.restarted ? ", restart at " : " → " : "") + letter(m.cell))}.</p>
    </>}>
    <Scene lesson="landscapes-and-local-search" size={[phone ? 360 : 1000, tall]} input={shelves(phone,grid,map,state.show,game.won)} onRest={game.rest}
      label={`Puffin on ${at(current)}. Measured ${evaluated.map(at).join(", ")}. ${stopped ? "No lower neighbour." : "Reach " + (state.reach + 1)}`}>
      {marks => marks.length !== grid.costs.length * 2 + 1 ? null : <>
        <text x={phone ? 180 : 500} y={phone ? 21 : 27} textAnchor="middle" className="ls-halo is-strong">{evaluated.length} of {probeBudget} looks · reach {state.reach + 1}</text>
        {grid.costs.map((cost, k) => {
          const base = marks[2*k], known = evaluated.includes(k), width = (phone ? 350 : 960) / grid.width;
          const verb = shot ? "Launch" : unexplored.includes(k) ? "Look" : best === k && !unexplored.length ? "Hop" : k === current ? "Here" : !legal.includes(k) && !playing ? "Restart" : "";
          const h = field ? 139 : phone ? 300 : 400;
          return <Press key={k} x={base.x} y={base.y + (field ? 39 : phone ? 32 : 67)} label={`${verb} ${letter(k)}, ${known || show ? "height " + cost : "covered"}`} onPress={() => action(k)}>
            <rect x={-width/2+2} y={18-h} width={width-4} height={h} fill="transparent" />
            <text textAnchor="middle" className="ls-halo is-strong" style={{ fontSize: phone ? 14 : field ? 18 : 24, fill: "#252a23" }}>{letter(k)} {known ? "✓" : ""} {known || show ? cost : "?"}</text>
            {!done && !shot && verb && !field && <text textAnchor="middle" y={phone ? 18 : 24} className="ls-halo" style={{ fontSize: phone ? 13 : 18 }}>{verb}</text>}
          </Press>;
        })}
      </>}
    </Scene>
    <div className="ls-below">
      <div className="ls-row">
        {shot && <button type="button" className="is-main" disabled={history.length !== 1} onClick={() => write(launch(current).slice(1))}>{history.length ? "Hop from " + letter(state.a01 - 17) : "Pick a shelf"}</button>}
        {!shot && <button type="button" className="is-main" disabled={done || stopped || !free.length} onClick={step}>{unexplored.length ? "Check neighbours" : best === null ? "No lower shelf" : "Hop to " + letter(best)}</button>}
        {game.at === 1 && !state.reach && <button type="button" onClick={() => set({ reach: 1 })}>Reach two steps</button>}
        {!playing && <button type="button" aria-pressed={show} onClick={() => set({ show: +!show })}>{show ? "Replace covers" : "Peek under all"}</button>}
      </div>
      <Says><p>{shot ? "The puffin only hops downhill, never diagonally."
        : !free.length ? "The log is full. Undo a move or reset." : stopped ? <>{checked}. None is below {cost}. {show && cost ? "A local minimum can hide a deeper dip. Tap a distant shelf to restart." : !playing && !show ? "Peek under all the covers to compare." : ""}</>
        : unexplored.length ? <>{at(current)}. {checked && checked + ". "}Check {unexplored.map(letter).join(", ")} before moving.</>
        : best !== null && <>From {at(current)}, the lowest step is {at(best)}.</>}</p></Says>
    </div>
    <More>
      <Choices label="Ice" options={["Four shelves","Five shelves","Twelve shelves"]} value={state.caseId} onChange={caseId => { game.leave(); begin({ caseId }); }} />
      <Choices label="Reach" options={["One step","Two steps"]} value={state.reach} onChange={reach => { game.leave(); begin({ reach }); }} />
      <button type="button" disabled={!history.length} onClick={() => { game.leave(); set({ [history.at(-1)!]: 0 }); }}>Undo the last move</button>
    </More>
  </Lesson>;
}
