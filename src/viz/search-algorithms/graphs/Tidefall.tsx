"use client";

import { Lesson, More, Press, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { shortestPath, visitStop, type Stop, type Visits } from "./model";
import { dispatch, encode, follow, length, nearestFirst, punches, rolls } from "./tide";

const tips = [
  { title: "Two departures", prompt: "Check Market or Park by pressing its ticket.", observe: "Both have one punch. The new ticket copies that punch and gets one more." },
  { title: "Along one roll", prompt: "Count the holes on the Harbour ticket above Quay.", observe: "It took four links. Park still had one punch when you chose to press on." },
  { title: "Fewest punches first", prompt: "Read the gold roll from the bottom up.", observe: "Both one-link stops were checked before a two-link stop. The first Harbour ticket needs only three punches." },
  { title: "A lucky choice", prompt: "Count the stops checked after College.", observe: "Only Park and North. It worked this time, but the Park ticket gave no clue about Harbour." },
];
const best = shortestPath("College", "Harbour");
type Props = { journey: Visits; set: (patch: { order: number }) => void; reset: () => void };

export default function Tidefall({ journey: j, set, reset }: Props) {
  const phone = useNarrow(), route = j.paths.Harbour, rows = rolls(j), total = punches(j);
  const near = nearestFirst(j), checked = j.visited.slice(1), last = j.visited.at(-1)!;
  const game = useGame("graphs", replay => ["Issue", "Save a fare", "Last bus"].map((name, i) => {
    const { seed, first, target, viaQuay, won } = dispatch(replay, i);
    return { name, start: () => set({ order: encode(seed) }), won: won(j),
      goal: i === 0 ? `Issue a ticket to ${target}. Open the timetable for ${first} by pressing its ticket.`
        : i === 1 ? `Reach Harbour for three punches. Always check a ticket with the fewest holes left on offer.`
        : viaQuay ? "Deliver a parcel via Quay, one link before Harbour. Commit to the roll that will issue a four-fare ticket."
        : "Choose one roll and run it all the way to Harbour. You have three fares. North and Quay are each one link from Harbour.",
      lost: i === 0 && route && !won(j) ? `Harbour arrived in ${total} fares. Try the ${first} ticket first.`
        : i === 1 && !near ? "A two-link ticket went through while a one-link ticket was still waiting. Check both one-link stops first."
        : i > 0 && !!route && !won(j) && `${total} fares paid. ${route.at(-2)} already had ${total - 1} punches, then Harbour added one.`,
      why: i === 0 ? `${first} cost one fare. The new ${target} ticket carries that punch and one more.`
        : viaQuay ? `Quay cost ${total - 1} fares. The fourth punch covers Quay to Harbour.`
        : `${route?.join(" → ")} costs ${total} fares. ${near ? "Checking nearer tickets first rules out a shorter route." : "The other roll reaches Quay in three fares before the final link."}` };
  }));
  const locked = !!route || game.won || game.lost || (game.at === 1 && !near);
  function check(stop: Stop) {
    if (locked || !j.waiting.includes(stop)) return;
    const next = (game.at === 2 ? follow : visitStop)(j, stop);
    set({ order: encode(next.visited.slice(1)) });
  }
  const outcome = route ? `${route.join(" → ")}. ${total} links.` : j.waiting.map(k => `${k}, ${length(j, k)} from College`).join(". ");
  const label = (stop: Stop) => (game.at === 2 ? "Run from " : "Check ") + stop;
  return <Lesson game={game} tips={tips} reset={reset}
    ask="Find Harbour from College. Press a ticket to open that stop’s timetable. A new ticket copies the last one on its roll and adds a punch."
    working={<>
      <p>Checks are enquiries at the depot. The passenger travels only the route on the ticket. Both rolls start at College. Read each from the bottom up.</p>
      <p>Checked in order: {j.visited.join(", ")}. When a stop first turns up, save the stop that found it and add one link to its fare.</p>
      <table><thead><tr><th>Ticket</th><th>Found from</th><th>Links</th></tr></thead><tbody>
        {rows.flat().map(stop => <tr key={stop}><th scope="row">{stop}</th><td>{j.paths[stop]!.at(-2)}</td><td>{length(j, stop)}</td></tr>)}
      </tbody></table>
      <p>Checking the nearest waiting stops first is breadth-first search. With equal fares, a cheaper ticket would have turned up earlier. Following one roll to the end first can miss that saving. The shortest route here is {best.join(" → ")}.</p>
    </>}>
    <Scene lesson="graphs" size={phone ? [360, 510] : [1000, 490]} onRest={game.rest}
      input={[+phone, ...rows.map(row => row.length), route ? route[1] === "Market" ? -1 : 1 : 0, +game.won]}
      label={`College ticket press. Checked ${j.visited.join(", ")}. ${outcome}`}>
      {(marks, moving) => <>
        <text x={marks[0].x} y={marks[0].y + 6} textAnchor="middle" className="is-strong" style={{ fontSize: phone ? 16 : 22 }}>From College</text>
        {rows.map((row, side) => row.map((stop, i) => {
          const m = marks[1 + side * 5 + i];
          if (!m.v || moving && i === row.length - 1) return null;
          const active = !locked && j.waiting.includes(stop);
          const words = <text textAnchor="middle" className="is-strong" y={phone ? 5 : 7} style={{ fontSize: phone ? 17 : 23 }}>{stop}</text>;
          return active ? <Press key={stop} x={m.x} y={m.y} label={label(stop)} onPress={() => check(stop)}>
            <rect x={phone ? -70 : -87} y={phone ? -28 : -37} width={phone ? 140 : 303} height={74} fill="transparent" />
            {words}
          </Press> : <g key={stop} transform={`translate(${m.x} ${m.y})`}>{words}</g>;
        }))}
        {!moving && rows.map((row, i) => {
          const head = marks[5 + i * 5], stop = row.at(-1)!;
          const cap = <text y={5} textAnchor="middle" className="is-light is-strong" style={{ fontSize: phone ? 14 : 18 }}>{stop === "Harbour" ? `${total} fares` : locked ? "Waiting" : game.at === 2 ? "Run roll" : "Check ↓"}</text>;
          return locked ? <g key={i} transform={`translate(${head.x} ${head.y})`}>{cap}</g> : <Press key={i} x={head.x} y={head.y} label={`Press for ${stop}`} onPress={() => check(stop)}><rect x={phone ? -54 : -115} y="-22" width={phone ? 108 : 230} height="44" fill="transparent" />{cap}</Press>;
        })}
      </>}
    </Scene>
    <div className="ls-below">
      <div className="ls-row">
        {!locked && j.waiting.map(k => <button type="button" className="is-main" key={k} onClick={() => check(k)}>{label(k)}</button>)}
        {game.at === null && <button type="button" disabled={!checked.length} onClick={reset}>Start again</button>}
      </div>
      <Says><p>{route ? <><strong>{total} fares</strong> · {route.join(" → ")}. {total > 3 ? "The Park roll costs one less." : near ? "No cheaper route remains." : "A lucky choice. A nearer stop was still waiting."}</>
        : <>{last} issued {j.waiting.filter(k => j.paths[k]?.at(-2) === last).join(" and ")}. <strong>One hole per link.</strong></>}</p></Says>
    </div>
    <More label="Compare routes">
      <p>Checked after College: {checked.join(", ") || "none"}.</p>
      <button type="button" disabled={game.at !== null} onClick={() => set({ order: encode(["Market", "Park", "Museum", "North"]) })}>Near stops first</button>
      <button type="button" disabled={game.at !== null} onClick={() => set({ order: encode(["Market", "Museum", "Quay"]) })}>Follow Market</button>
    </More>
  </Lesson>;
}
