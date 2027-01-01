"use client";

import { Lesson, More, Press, Says, useNarrow } from "@/viz/kit/Lesson";
import { Painted } from "@/viz/kit/paint/Painted";
import { useGame } from "@/viz/kit/scene/Game";
import { draw } from "./draw";
import { most, offers, redo, text, type, undo, word, type History } from "./model";
import { cells, input, voyage } from "./tide";

const tips = [
  { title: "The reading lamp", prompt: "Undo “sat”. Watch the ferryman.", observe: "The page ends at “cat”. The rope to “sat” still holds." },
  { title: "Two steps back", prompt: "Tap “cat”, then “sat”, to put them back on the page.", observe: "Redo follows the ropes that Undo left in place." },
  { title: "A different ending", prompt: "Follow the rope forward from “cat”.", observe: "It leads to “slept”. The old word “sat” is in the reeds." },
  { title: "Two books adrift", prompt: "Find “cat” and “sat”. Try Undo and Redo.", observe: "Those books are still tied together. The only way forward from “The” leads to “dog”." },
];

type Move = "undo" | "redo" | "type" | null;
export default function Tidefall({ h, go, reset }: { h: History; go: (h: History, move: Move) => void; reset: () => void }) {
  const phone = useNarrow(), page = text(h), lost = h.dropped.filter(Boolean).length;
  const name = (i: number) => i ? word(i - 1, h.line[i - 1]) : "Start";
  const game = useGame("linked-lists", replay => ["Return", "Recover", "Cast off"].map((title, round) => {
    const { start, won, target, count } = voyage(replay, round);
    return { name: title, start: () => go(start, null), won: won(h),
      goal: round === 0 ? `Use Undo to leave “${target}” on the page. Keep all three books tied on.`
        : round === 1 ? `The page is blank. Bring back “${target}” without replacing any books.`
        : `Cast off exactly ${count} books. Use Undo to choose where, then type one word.`,
      lost: round === 2 && !!lost && `${lost} of 5 books drifted away. Each Undo leaves one more book beyond the lamp.`,
      why: round === 2 ? `You kept ${5 - lost} old words. Changing one link set all ${lost} books beyond it adrift.`
        : `The lamp reached word ${h.at}. All ${h.line.length} books stayed linked. You can still go both ways.` };
  }));
  const locked = game.at !== null && (game.won || game.lost || (game.at === 2 && lost > 0));
  const step = (back: boolean) => go((back ? undo : redo)(h), back ? "undo" : "redo");
  const cut = h.dropped.findIndex(Boolean), choices = offers(h);
  const status = lost ? `${lost} adrift. Redo can’t reach the old “${word(cut, h.dropped[cut])}”.`
    : h.at < h.line.length ? `Redo still leads to “${name(h.at + 1)}”.` : "The lamp is at the last link.";
  const ask = h.at < h.line.length ? "Redo follows the rope. Type a word from the jetty to change that link."
    : lost ? "Follow the new rope with Undo and Redo. Can you reach the books in the reeds?"
    : h.at ? "The page ends at the lamp. Try Undo and watch the rope to the last word."
    : "Tap a book at the jetty to type the first word.";
  return <Lesson game={game} tips={tips} reset={reset} className="tf-paper" ask={ask}
    working={<>
      <p>Each boat is a node in a doubly linked list. The lamp marks the current node. Undo follows <code>previous</code>. Redo follows <code>next</code>. The page contains every word up to the lamp.</p>
      <table><thead><tr><th>Boat</th><th>Previous</th><th>Next</th></tr></thead><tbody>
        {[0, ...h.line].map((_, i) => <tr key={i}><th scope="row">{name(i)}{i === h.at && " (lamp)"}</th><td>{i ? name(i - 1) : "none"}</td><td>{i < h.line.length ? name(i + 1) : "none"}</td></tr>)}
      </tbody></table>
      <p>Typing sets <code>new.previous = here</code> and <code>here.next = new</code>, then moves the lamp. That takes two link writes however many words follow. A lost book may still remember its previous book. No link from the page leads back to it. The reeds hold only the most recent cut.</p>
    </>}>
    <Painted scene="linked-lists" lesson="linked-lists" cells={cells} draw={draw} size={[phone ? 360 : 1000, 500]}
      input={input(phone, h, game.won)} onRest={game.rest}
      label={`Page reads ${page || "nothing"}. Lamp at ${name(h.at)}. ${h.line.length - h.at} words available to redo. ${status}`}>
      {(m, moving) => <g textAnchor="middle">
        {m.slice(1, 15).map(({ x, y, v }, i) => {
          const spare = i >= 11, loose = i > 5 && !spare;
          if ((i && !v) || (spare && !choices.includes(v))) return null;
          const label = spare ? word(h.at, v) : i ? word((i - 1) % 5, v) : "Start";
          const dy = phone ? (spare ? -23 : 29) : loose ? 39 : i ? -32 : -37;
          const back = i < h.at, active = !locked && (spare || (!loose && Math.abs(i - h.at) === 1));
          const title = <text y={dy} className="paint-name" data-on={i === h.at || undefined}
            style={{ fontSize: phone ? 16 : spare ? 19 : 22 }}>{label}</text>;
          // While a boat is passing, leave its destination and the lamp unobstructed.
          if (moving && m.slice(0, 15).some((p, j) => j !== i + 1 && (j <= 1 || p.v) &&
            Math.abs(p.x - x) < (phone ? 76 : 113) && Math.abs(p.y - y - dy + 5) < (phone ? 26 : 40))) return null;
          if (moving && loose && !phone && m.slice(1, 7).some((p, j) => (!j || p.v) &&
            Math.abs(p.x - x) < 115 && Math.abs(p.y - 32 - y - dy) < 29)) return null;
          if (!active) return <g key={i} transform={`translate(${x} ${y})`}>{title}</g>;
          const width = phone ? 100 : 146, top = phone ? (spare ? -38 : -20) : -60;
          return <Press key={i} x={x} y={y} label={`${spare ? "Type" : back ? "Undo to" : "Redo to"} ${label}`}
            onPress={() => spare ? go(type(h, v), "type") : step(back)}>
            <path d={`M${-width / 2} ${top}h${width}v${phone ? 58 : 90}h-${width}Z`} fill="transparent" />
            {title}
          </Press>;
        })}
      </g>}
    </Painted>
    <div className="ls-below">
      <div className="ls-row">
        <button type="button" className="is-main" disabled={locked || !h.at} onClick={() => step(true)}>Undo</button>
        <button type="button" disabled={locked || h.at === h.line.length} onClick={() => step(false)}>Redo</button>
        {h.at < most && <span>Type</span>}
        {choices.map(c => <button type="button" key={c} disabled={locked} onClick={() => go(type(h, c), "type")}>{word(h.at, c)}</button>)}
      </div>
      <Says><p><strong>{page || "Empty page"}</strong> · {status}</p></Says>
    </div>
    <More label="Editor keys"><p>Ctrl or Cmd + Z moves back. Add Shift to go forward. Tap the boat on either side of the lamp to follow its rope. Tap a book at the jetty to type it.</p></More>
  </Lesson>;
}
