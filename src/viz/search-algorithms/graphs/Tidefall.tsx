"use client";

import { useState } from "react";
import { Lesson, More, Press, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Painted } from "@/viz/kit/paint/Painted";
import { shortestPath, visitStop, type Stop, type Visits } from "./model";
import { dispatch, encode, follow, itinerary, length, nearestFirst, stops } from "./tide";
import { board, draw, project } from "./draw";

const tips = [
  { title: "Two lanterns", prompt: "Check Market or Park.", observe: "Each has one peg. The next square gets two because it takes one more link to reach it." },
  { title: "The market road", prompt: "Count the pegs at Harbour. Look back at Park.", observe: "It took four links. Park was still waiting with just one peg." },
  { title: "Nearest first", prompt: "Trace the gold flags back from Harbour.", observe: "Both one-link squares were checked before either two-link square. The first route to Harbour takes three links." },
  { title: "A lucky choice", prompt: "Which square was waiting when the messenger checked North?", observe: "Market was nearer. This time following one road happened to work." },
];
const best = shortestPath("College", "Harbour");
type Props = { journey: Visits; set: (patch: { order: number }) => void; reset: () => void };

export default function Tidefall({ journey: j, set, reset }: Props) {
  const phone = useNarrow(), route = j.paths.Harbour, total = length(j, "Harbour");
  const near = nearestFirst(j), checked = j.visited.slice(1), last = j.visited.at(-1)!;
  const order = encode(checked);
  const [settled, setSettled] = useState(order);
  const travelling = order !== settled;
  const game = useGame("graphs", replay => ["Light", "Nearest", "Delivery"].map((name, i) => {
    const { seed, first, target, viaQuay, won } = dispatch(replay, i);
    return { name, start: () => set({ order: encode(seed) }), won: won(j),
      goal: i === 0 ? `Light the lantern at ${target}. Check ${first} to find its neighbours.`
        : i === 1 ? "Find Harbour in three links. Always check a waiting square with the fewest pegs."
        : viaQuay ? "Deliver via Quay. Pick a bright lantern to follow that road all the way to Harbour."
        : "Reach Harbour in three links. Pick a bright lantern to follow that road all the way.",
      lost: i === 0 && route && !won(j) ? `You found Harbour first. Try ${first} to reach ${target}.`
        : i === 1 && !near ? "A one-peg lantern was still waiting when you checked a two-peg square. Check both nearer squares first."
        : i > 0 && !!route && !won(j) && `${route.at(-2)} had ${total - 1} pegs. One more made ${total}. Try the road through ${viaQuay ? "Market" : "Park"}.`,
      why: i === 0 ? `${first} is one link from College. ${target} is one link further, so it gets two pegs.`
        : viaQuay ? "Three links to Quay and one more to Harbour make four."
        : `${route?.join(" → ")} takes ${total} links. ${near ? "A shorter route would have appeared earlier." : "The road through Quay takes four."}` };
  }));
  const locked = !!route || game.won || game.lost || (game.at === 1 && !near)
    || (game.at === 0 && dispatch(game.replay, 0).won(j));
  function check(stop: Stop) {
    if (locked || !j.waiting.includes(stop)) return;
    const next = (game.at === 2 ? follow : visitStop)(j, stop);
    set({ order: encode(next.visited.slice(1)) });
  }
  const fresh = j.waiting.filter(k => j.paths[k]?.at(-2) === last);
  const outcome = route ? `${route.join(" → ")}. ${total} links.` : j.waiting.map(k => `${k}, ${length(j, k)} from College`).join(". ");
  const label = (stop: Stop) => (game.at === 2 ? "Via " : "Check ") + stop;
  return <Lesson className="tf-paper" game={game} tips={tips} reset={reset}
    ask="Find Harbour. Press a bright lantern to send the messenger. Each peg counts one link from College."
    working={<>
      <p>Each lane, stair or bridge costs one link. A bright lantern means waiting. A dim one means checked. A dark one means the messenger has yet to find it.</p>
      <p>Checked in order: {j.visited.join(", ")}. The messenger may double back to check another road. Count only the links on the first route saved for each square.</p>
      <table><thead><tr><th>Square</th><th>Found from</th><th>Links from College</th></tr></thead><tbody>
        {(Object.keys(j.paths) as Stop[]).map(stop => <tr key={stop}><th scope="row">{stop}</th><td>{j.paths[stop]!.at(-2) ?? "Start"}</td><td>{length(j, stop)}</td></tr>)}
      </tbody></table>
      <p>Checking the nearest waiting squares first is breadth-first search. When every link costs the same, it finds a shortest route. By the time you check a square two links away, every one-link square has already revealed its neighbours. Any route of two links or fewer would have turned up.</p>
      <p>{best.join(" → ")} takes three links. Following Market through Museum and Quay takes four.</p>
    </>}>
    <Painted scene="graphs" lesson="graphs" draw={draw} cells={23400} size={phone ? [360, 416] : [1000, 544]}
      onRest={() => { setSettled(order); game.rest(); }}
      input={[+phone, ...itinerary(j)]} label={`Checked ${j.visited.join(", ")}. ${outcome}`}>
      {marks => stops.map((stop, i) => {
        const site = marks[3*i], { x, y } = project(site, phone);
        const active = !locked && j.waiting.includes(stop) && marks[3*i+1].y === 2;
        const { dx, dy, font } = board(i, phone);
        const words = <text x={dx} y={dy+font*.32} textAnchor="middle" className="paint-name"
          data-on={active || undefined} style={{ fontSize: font, stroke: "none" }}>{stop}{site.v >= 0 ? " " + site.v : ""}</text>;
        return active ? <Press key={stop} x={x} y={y} label={`${label(stop)}, ${site.v} from College`} onPress={() => check(stop)}>
          <path d={phone ? "M-33 -37h62v62h-62Z" : "M-43 -48h79v78h-79Z"} fill="transparent" />
          {words}
        </Press> : <g key={stop} transform={`translate(${x} ${y})`}>{words}</g>;
      })}
    </Painted>
    <div className="ls-below" style={{ minHeight: 60 }}>
      <div className="ls-row">
        {!locked && j.waiting.filter(k => !travelling || j.paths[k]?.at(-2) !== last).map(k =>
          <button type="button" className="is-main" key={k} onClick={() => check(k)}>{label(k)}</button>)}
        {game.at === null && <button type="button" disabled={!checked.length} onClick={reset}>Start again</button>}
      </div>
      <Says><p>{travelling && route ? "Follow the gold flags home to College." : travelling ? `Checking ${last}…` :
        route ? <><strong>{total} links</strong> · {route.join(" → ")}. {total > 3 ? "Via Park takes three." : near ? "No shorter route remains." : "You skipped a nearer square."}</>
        : last === "College" ? "Market and Park are each one link away."
        : `${last} found ${fresh.join(" and ")}. ${length(j, last)} + 1 = ${length(j, last)+1} links from College.`}</p></Says>
    </div>
    <More label="Compare routes">
      <p>Checked after College: {checked.join(", ") || "none"}.</p>
      <button type="button" disabled={game.at !== null} onClick={() => set({ order: encode(["Market", "Park", "Museum", "North"]) })}>Near stops first</button>
      <button type="button" disabled={game.at !== null} onClick={() => set({ order: encode(["Market", "Museum", "Quay"]) })}>Follow Market</button>
    </More>
  </Lesson>;
}

