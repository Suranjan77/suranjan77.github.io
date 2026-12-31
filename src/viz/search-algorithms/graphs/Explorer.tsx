"use client";

import { Figure, Lesson, Press, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { beginVisit, busMap, firstDetour, shortestPath, visitStop, type Stop } from "./model";

type Step = readonly [x: number, y: number];

const stops = Object.keys(busMap) as Stop[];
const start = "College", goal = "Harbour";
const shortest = shortestPath(start, goal);
// Digits are places in `stops`: 123 checks Market, Museum, Quay.
const spec = { order: [0, 0, 654321, 1] } as const;
const spots: Record<Stop, Step> = { College: [96, 226], Market: [292, 112], Park: [330, 344], Museum: [506, 112], Quay: [716, 112], North: [640, 344], Harbour: [884, 226] };
const digit = (stop: Stop) => stops.indexOf(stop);
const order = (...names: Stop[]) => Number(names.map(digit).join(""));
const presets = [{}, { order: order("Market", "Museum", "Quay") }, { order: order("Market", "Park", "Museum", "North") }, { order: order("Park", "North") }];
const links = (n: number) => n === 1 ? "1 link" : `${n} links`;
const roads = stops.flatMap(from => busMap[from].filter(to => from < to).map(to => [from, to as Stop] as const));

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  let journey = beginVisit(start);
  const taken: Stop[] = [];
  for (const d of String(state.order)) {
    const stop = stops[Number(d)];
    if (stop && !journey.paths[goal] && journey.waiting.includes(stop)) { journey = visitStop(journey, stop); taken.push(stop); }
  }
  const route = journey.paths[goal], here = journey.visited.at(-1)!, long = route && route.length > shortest.length;
  const s = narrow ? { w: 360, h: 300, r: 19, lift: 30 } : { w: 1000, h: 396, r: 28, lift: 44 };
  const at = (stop: Stop): Step => narrow ? [spots[stop][0] * .352 + 8, spots[stop][1] * .8 - 14 - s.lift] : [spots[stop][0], spots[stop][1] - s.lift];
  const d = (path: readonly Stop[]) => "M" + path.map(stop => at(stop).join(" ")).join("L");
  const split = firstDetour(route, shortest);
  const fresh = journey.waiting.filter(stop => journey.paths[stop]?.at(-2) === here);
  const check = (stop: Stop) => set({ order: order(...taken, stop) });

  return (
    <Lesson reset={reset} ask="You are at College and want to get to Harbour, but you have no map. Press a dashed stop to find out where its buses go."
      working={<>
        <table><thead><tr><th>Checked, in this order</th>{journey.visited.map(stop => <th key={stop}>{stop}</th>)}</tr></thead><tbody><tr><th scope="row">Links from College</th>{journey.visited.map(stop => <td key={stop}>{journey.paths[stop]!.length - 1}</td>)}</tr></tbody></table>
        <p>A stop is one link further than the stop that found it. {route ? `The route found is ${route.join(" → ")}.` : "Harbour has not been found yet."} The shortest is {shortest.join(" → ")}, with {links(shortest.length - 1)}.</p>
        <p>Checking all stops one link away, then all stops two links away, is breadth-first search. A shorter route would have turned up in an earlier round. Following one road to its end first is depth-first search.</p>
      </>}>
      <Figure size={[s.w, s.h]} label={`Bus map. Checked: ${journey.visited.join(", ")}. ${route ? `Route to Harbour: ${route.join(", ")}, ${links(route.length - 1)}.` : `Found but not checked: ${journey.waiting.join(", ")}.`}`}>
        <g data-tf={640} data-values={[s.w, s.h, s.r].join(" ")} />
        <g data-paper="" transform={`translate(0 ${-s.lift})`}><path d={narrow ? "M360 60Q318 90 330 130T300 240Q280 300 236 330H360Z" : "M1000 40Q930 90 950 160T880 330Q840 400 760 440H1000Z"} fill="#b9d3cf" />
        <path d={narrow ? "M330 215q6 -5 12 0t12 0M306 290q6 -5 12 0t12 0" : "M930 300q10 -8 20 0t20 0M880 385q10 -8 20 0t20 0M958 365q10 -8 20 0"} fill="none" stroke="#6f9e98" strokeWidth="2.5" /></g>
        {roads.map(([a, b]) => { const known = journey.visited.includes(a) || journey.visited.includes(b); return <g key={a+b}><g data-tf={641} data-values={[...at(a), ...at(b), s.r, +known].join(" ")} /><path data-paper="" d={d([a, b])} stroke={known ? "#8d7f72" : "#cdbfa9"} strokeWidth={known ? (narrow ? 5 : 8) : narrow ? 3 : 5} strokeDasharray={known ? undefined : "3 9"} /></g>; })}
        {long && <path d={d(shortest)} fill="none" stroke="#28584e" strokeWidth={narrow ? 5 : 8} strokeDasharray={narrow ? "9 6" : "16 10"} />}
        {route && <path d={d(route)} fill="none" stroke="#c0532f" strokeWidth={narrow ? 7 : 11} strokeLinejoin="round" strokeLinecap="round" />}
        <g data-tf={642} data-values={[...at(journey.paths[route ? goal : here]?.at(-2) ?? start), ...at(route ? goal : here), s.r].join(" ")} />
        {stops.map(stop => {
          const [x, y] = at(stop), done = journey.visited.includes(stop), found = journey.paths[stop], open = !route && journey.waiting.includes(stop);
          const mark = <>
            {!route && stop === here && <circle r={s.r + (narrow ? 5 : 8)} fill="none" stroke="#f0b64b" strokeWidth={narrow ? 5 : 7} />}
            <g data-tf={643} data-values={[s.r, +done, +open, digit(stop), +(stop === here)].join(" ")} />
            <circle data-paper="" r={s.r} fill={done ? "#28584e" : found ? "#f6dfae" : "#e9dcc4"} stroke={found ? "#382e27" : "#a4937f"} strokeWidth={open ? 3.5 : 2.5} strokeDasharray={open ? "7 5" : undefined} />
            <text textAnchor="middle" y={narrow ? 5 : 7} className="is-strong" style={{ fill: done ? "#fffaf0" : undefined }}>{found ? found.length - 1 : "?"}</text>
          </>;
          return <g key={stop}>
            {open ? <Press x={x} y={y} label={`Check ${stop}`} onPress={() => check(stop)}>{mark}</Press> : <g transform={`translate(${x} ${y})`}>{mark}</g>}
            <text x={x} y={y + s.r + (narrow ? 16 : 25)} textAnchor="middle" className={(found ? "is-strong" : "is-quiet") + " ls-halo"}>{stop}</text>
          </g>;
        })}
      </Figure>
      <div className="ls-row">
        <button type="button" onClick={() => set({ order: 0 })} disabled={!taken.length}>Start again</button>
        <button type="button" onClick={() => set({ order: presets[2].order })}>Near stops first</button>
      </div>
      <Says>
        {route ? long
          ? <p>You get there, but this way takes <strong>{links(route.length - 1)}</strong>. The dashed green way takes {links(shortest.length - 1)}. The search went off along {split![0]} to {split![1]} and never looked back.</p>
          : <p><strong>{links(route.length - 1)}: nothing shorter exists.</strong> {taken.length > 2 ? "Every nearer stop was checked first, so a shorter way would have turned up before." : "You guessed the right way. The search itself could not know that."}</p>
          : <p>{here === start ? "From College you can reach Market and Park." : fresh.length ? `From ${here} you can go on to ${fresh.join(" and ")}, ${links(journey.paths[fresh[0]]!.length - 1)} from College.` : `${here} leads nowhere new.`} The number on a stop says how many links it is from College.</p>}
      </Says>
    </Lesson>
  );
}
