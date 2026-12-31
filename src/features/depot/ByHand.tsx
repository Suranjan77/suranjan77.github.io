"use client";

import { useMemo, useRef, useState } from "react";
import { longShelves, rowFloor } from "./floor";
import Picture from "./Picture";
import type { Day, World } from "./world";

const COUNT = 20;
const FIRST = 13;
type Spot = { x: number; y: number };

/** Find one parcel among twenty: first in a row, then on ten shelves. The labels are face down. */
export default function ByHand({ world, onDay }: { world: World; onDay: () => void }) {
  const numbers = useMemo(() => world.numbers(COUNT), [world]);
  const [shelved, setShelved] = useState(false);
  const [wanted, setWanted] = useState(FIRST);
  const [looked, setLooked] = useState<number[]>([]);
  const [best, setBest] = useState<{ row?: number; shelves?: number }>({});
  const [spots, setSpots] = useState<Spot[]>([]);
  const [signs, setSigns] = useState<Spot[]>([]);
  const view = useRef<Parameters<React.ComponentProps<typeof Picture>["onView"]>[0]>(null);

  const floor = useMemo(() => {
    if (!shelved) return rowFloor(Array.from({ length: COUNT }, (_, i) => i));
    return longShelves(Array.from(numbers, (n) => n % 10), 10);
  }, [numbers, shelved]);
  const day = useMemo<Day>(() => ({
    method: shelved ? "ten" : "row", numbers, stock: COUNT, visits: [], looks: new Uint32Array(0), shelfOf: null, shelves: 10,
  }), [numbers, shelved]);

  const found = looked.at(-1) === wanted;
  const number = numbers[wanted], shelf = number % 10;

  function look(p: number) {
    if (found || looked.includes(p)) return;
    const next = [...looked, p];
    setLooked(next);
    view.current?.mark(next, p === wanted ? p : -1);
    if (p === wanted) setBest((b) => ({ ...b, [shelved ? "shelves" : "row"]: next.length }));
  }
  /** On a small screen the buttons overlap, so a tap means the parcel nearest to it. */
  function nearest(e: React.MouseEvent<HTMLButtonElement>, own: number) {
    if (!e.detail) return own; // a key, not a tap
    const box = e.currentTarget.parentElement!.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
    const far = (s: Spot) => Math.hypot(s.x - x, s.y - y);
    return spots.reduce((best, s, i) => (far(s) < far(spots[best]) ? i : best), own);
  }
  function start(onShelves: boolean, parcel: number) {
    setShelved(onShelves); setWanted(parcel); setLooked([]);
    view.current?.mark([], -1);
  }
  const another = () => start(shelved, (wanted * 7 + 5) % COUNT);

  return <section className="dp-hand" aria-labelledby="dp-hand">
    <div className="dp-hand-says"><h2 id="dp-hand" className="sr-only">Find one parcel</h2>
    <p className="dp-lead">{shelved
      ? <>The same parcels, on ten shelves. A parcel’s shelf is the last digit of its number.</>
      : <>A customer has a ticket. The parcels stand in the order they arrived, with their labels face down. Turn them over until you find the right one.</>}</p>
    <div className="dp-ticket"><span>Ticket</span><strong>{shelved ? <>{String(number).slice(0, -1)}<b>{shelf}</b></> : number}</strong></div>
    <div className="dp-says" role="status">
      {!found && looked.length === 0 && (shelved
        ? <p>This number ends in {shelf}. Which shelf will you go to?</p>
        : <p>Choose any parcel to look at its label.</p>)}
      {!found && looked.length > 0 && <p>{plural(looked.length, "look")} so far. {shelved && numbers[looked.at(-1)!] % 10 !== shelf
        ? `That was shelf ${numbers[looked.at(-1)!] % 10}. The last digit of the ticket is ${shelf}.`
        : "Not that one."}</p>}
      {found && <p>Found after <strong>{plural(looked.length, "look")}</strong>. {!shelved
        ? looked.length > 3 ? "Nothing about the row told you where to begin." : "That was lucky. Nothing about the row told you where to begin."
        : best.row ? `In the row, a parcel took you ${plural(best.row, "look")}. The number itself told you where to go.` : "The number itself told you where to go."}</p>}
    </div>
    <div className="dp-actions">
      {found && !shelved && <button type="button" className="bk-btn" onClick={() => start(true, wanted)}>Put them on ten shelves</button>}
      {found && shelved && <button type="button" className="bk-btn" onClick={onDay}>Run a day with 1,000 parcels</button>}
      {found && <button type="button" className="bk-btn is-small" onClick={another}>Another ticket</button>}
      {shelved && <button type="button" className="bk-link" onClick={() => start(false, wanted)}>Back to the row</button>}
    </div>
    </div>
    <Picture day={day} floor={floor} label={shelved ? "Twenty parcels on ten shelves" : "Twenty parcels in a row, folded to fit the floor"}
      onView={(v) => {
        view.current = v;
        if (!v) return;
        setSpots(Array.from({ length: COUNT }, (_, i) => v.project(floor.at[i * 3], floor.at[i * 3 + 1] + 0.8, floor.at[i * 3 + 2])));
        setSigns(floor.pads.map((p) => v.project(p.x - 0.55, 0, p.z + 0.5)));
        v.mark(looked, found ? wanted : -1);
      }}>
      {signs.map((s, i) => <span key={i} className="dp-sign" style={{ left: s.x, top: s.y }} aria-hidden="true">{i}</span>)}
      {spots.map((s, i) => {
        const open = looked.includes(i), where = shelved ? `Shelf ${numbers[i] % 10}` : `Parcel ${i + 1}`;
        return <button type="button" key={i} className="dp-parcel" style={{ left: s.x, top: s.y }} data-open={open || undefined}
          data-found={(open && i === wanted) || undefined} aria-disabled={open || found || undefined} onClick={(e) => look(nearest(e, i))}
          aria-label={open ? `${where}: number ${numbers[i]}` : `${where}, look at the label`}>{open && <span>{numbers[i]}</span>}</button>;
      })}
    </Picture>
  </section>;
}
export const plural = (n: number, word: string) => `${n.toLocaleString("en-GB")} ${word}${n === 1 ? "" : "s"}`;
