"use client";

import { useMemo, useState } from "react";
import Editor from "@/features/bench/Editor";
import { PythonStatus } from "@/features/bench/CodeDesk";
import { usePython } from "@/features/bench/usePython";
import RunDay, { KINDS, type Setup } from "./RunDay";
import { PLAN, SIZES, type World } from "./world";

const START = `def shelf(number):
    # The first two digits say which route it is on.
    return number // 100000
`;

/** The learner's own rule runs the second depot. */
export default function Rule({ world, setup, onSetup }: { world: World; setup: Setup; onSetup: (patch: Partial<Setup>) => void }) {
  const python = usePython();
  const [code, setCode] = useState(START);
  const count = SIZES[setup.size] + PLAN[KINDS[setup.day]].fresh;
  const numbers = useMemo(() => Array.from(world.numbers(count)), [world, count]);
  // the opening rule, worked out here so that the depot is full before Python has arrived
  const opening = useMemo(() => numbers.map((n) => Math.floor(n / 100000)), [numbers]);
  const [stored, setStored] = useState<{ code: string; count: number; shelves: number[] } | null>(null);
  const [trouble, setTrouble] = useState<{ line: number; text: string } | null>(null);
  const kept = stored?.count === count ? stored : null;
  const changed = code !== (stored?.code ?? START);
  const stale = !!stored && !kept;

  async function store() {
    setTrouble(null);
    const replies = await python.run({ desk: "depot" as const, code, numbers });
    if (!replies) { setTrouble({ line: 0, text: "The program was stopped after ten seconds. Does it have a loop that never ends?" }); return; }
    const [reply] = replies;
    if (reply.error) setTrouble(reply.error);
    else setStored({ code, count, shelves: reply.shelves! });
  }
  const busy = python.state === "running" || python.state === "loading";
  return <section aria-labelledby="dp-rule">
    <h2 id="dp-rule" className="sr-only">Write the rule</h2>
    <p className="dp-lead">Your program takes a parcel’s number and gives back its shelf, from 0 to 999. The rule below uses the route, and it crowds a few shelves. Can you write one that helps everybody?</p>
    <Editor code={code} onChange={(next) => { setCode(next); setTrouble(null); }} line={trouble?.line} trouble onRun={() => { if (!busy) void store(); }} />
    <div className="dp-actions">
      <button type="button" className="bk-btn" onClick={() => void store()} disabled={busy || python.state === "failed"}>{python.state === "running" ? "Storing the parcels" : "Store the parcels by this rule"}</button>
      {python.state === "running" && <button type="button" className="bk-link" onClick={python.stop}>Stop</button>}
    </div>
    <PythonStatus state={python.state} start={python.start} />
    <div role="status">{trouble && <p className="dp-trouble">{trouble.line > 0 && `Line ${trouble.line}. `}{trouble.text}</p>}
      {!trouble && (stale ? <p className="dp-note">The number of parcels has changed. Store them again to use your rule. The depot below uses the opening rule.</p>
        : changed ? <p className="dp-note">The depot below still uses the rule from before your change.</p> : kept && <p className="dp-note">The parcels are on your shelves. Open the doors.</p>)}</div>
    <RunDay world={world} setup={setup} onSetup={onSetup} rule={kept?.shelves ?? opening} />
  </section>;
}
