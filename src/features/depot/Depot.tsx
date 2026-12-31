"use client";

import { useEffect, useState } from "react";
import { useExperiment } from "@/viz/kit/Lesson";
import ByHand from "./ByHand";
import Rule from "./Rule";
import RunDay, { type Setup } from "./RunDay";
import { loadWorld, type World } from "./world";
import "@/features/bench/bench.css";
import "./depot.css";

const PARTS = ["Find one parcel", "Run a day", "Write the rule"];
const TRY: { ask: string; setup: Setup }[] = [
  { ask: "Ten shelves cope with 1,000 parcels. Do they cope with 10,000?", setup: { size: 2, day: 0, left: 2, right: 3 } },
  { ask: "Finding is quick in number order. What goes wrong?", setup: { size: 2, day: 0, left: 1, right: 3 } },
  { ask: "What if a courier wants eight parcels in a row?", setup: { size: 1, day: 1, left: 3, right: 1 } },
];

export default function Depot() {
  const { state, set } = useExperiment({ part: [0, 0, 2, 1], size: [1, 0, 3, 1], day: [0, 0, 1, 1], left: [0, 0, 3, 1], right: [2, 0, 3, 1] });
  const [world, setWorld] = useState<World | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { loadWorld().then(setWorld, () => setFailed(true)); }, []);

  return <div className="bn-page dp-page" data-scene-ready={world ? "true" : undefined}>
    <header className="bn-title">
      <h1>The parcel depot</h1>
      <p className="dp-lead">A depot has one clerk. Looking at a parcel, or moving one along, takes three seconds. How you store the parcels decides who gets home on time.</p>
    </header>
    <nav className="bn-path dp-path" aria-label="Parts of this activity"><ol>
      {PARTS.map((name, i) => <li key={name}><button type="button" aria-current={state.part === i ? "step" : undefined}
        onClick={() => set(i === 2 ? { part: i, size: 2, day: 0, left: 2 } : { part: i })}><i>{i + 1}</i>{name}</button></li>)}
    </ol></nav>
    {failed && <p role="alert">The depot did not load. Reload the page to try again.</p>}
    {!world && !failed && <p className="dp-loading">Opening the depot.</p>}
    {world && state.part === 0 && <ByHand world={world} onDay={() => { set({ part: 1, size: 1, day: 0, left: 0, right: 2 }); window.scrollTo({ top: 0 }); }} />}
    {world && state.part === 1 && <section aria-labelledby="dp-day">
      <h2 id="dp-day" className="sr-only">Run a day</h2>
      <p className="dp-lead">Two depots get the same parcels and the same visitors at the same minutes. Only the way they are stored is different. Before you open the doors, decide which one will have the longer queue.</p>
      <RunDay world={world} setup={state} onSetup={set} />
      <div className="dp-try"><h3 className="bk-h3">Something to try</h3><ul>
        {TRY.map(({ ask, setup }) => <li key={ask}><button type="button" className="bk-link" onClick={() => {
          set(setup);
          document.querySelector(".dp-setup")?.scrollIntoView({ block: "start" });
        }}>{ask}</button></li>)}
      </ul></div>
    </section>}
    {world && state.part === 2 && <Rule world={world} setup={state} onSetup={set} />}
  </div>;
}
