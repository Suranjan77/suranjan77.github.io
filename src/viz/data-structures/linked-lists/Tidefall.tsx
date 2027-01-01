"use client";

import { Lesson, More, Press, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { most, offers, redo, text, type, undo, word, type History } from "./model";
import { input, voyage } from "./tide";

const tips = [
  { title: "The reading lamp", prompt: "Undo “sat”. Follow the lamp to the previous book.", observe: "The page ends at “cat”. Both ropes still hold “sat”." },
  { title: "Two steps back", prompt: "Tap “cat”, then “sat”, to put them back on the page.", observe: "Redo can follow each forward rope because Undo left both in place." },
  { title: "A different ending", prompt: "Follow the forward rope from “cat”.", observe: "It reaches “slept”. The old book “sat” has drifted away." },
  { title: "Two books adrift", prompt: "Look at the ropes between “cat” and “sat”. Try Undo and Redo.", observe: "Those two books are still together. From “The”, the only forward rope now leads to “dog”." },
];

type Move = "undo" | "redo" | "type" | null;
export default function Tidefall({ h, go, reset }: { h: History; go: (h: History, move: Move) => void; reset: () => void }) {
  const phone = useNarrow(), page = text(h), lost = h.dropped.filter(Boolean).length;
  const name = (i: number) => i ? word(i - 1, h.line[i - 1]) : "Start";
  const game = useGame("linked-lists", replay => ["Return", "Recover", "Cast off"].map((title, round) => {
    const { start, won, target, count } = voyage(replay, round);
    return { name: title, start: () => go(start, null), won: won(h),
      goal: round === 0 ? `Undo the last word to bring the lamp back to “${target}”. Keep the last book tied on.`
        : round === 1 ? `The page is blank. Recover “${target}” without replacing any books.`
        : `Cast off exactly ${count} books with one new word. Use Undo to choose where, then type once.`,
      lost: round === 2 && !!lost && `${lost} of 5 books drifted away. Each step back leaves one more book beyond the lamp.`,
      why: round === 2 ? `You kept ${5 - lost} old words. Changing one forward rope released all ${lost} books beyond it.`
        : `The lamp moved to word ${h.at}. All ${h.line.length} books stayed linked, so you can still walk the chain both ways.` };
  }));
  const locked = game.at !== null && (game.won || game.lost || (game.at === 2 && lost > 0));
  const step = (back: boolean) => go((back ? undo : redo)(h), back ? "undo" : "redo");
  const cut = h.dropped.findIndex(Boolean);
  return <Lesson game={game} tips={tips} reset={reset}
    ask="Each book adds one word. Undo moves the lamp back. Try it, then type a different word and watch the ropes."
    working={<>
      <p>The lamp is the current position in a doubly linked list. Undo follows <code>previous</code>. Redo follows <code>next</code>. The page contains every word up to the lamp.</p>
      <table><thead><tr><th>Book</th><th>Previous</th><th>Next</th></tr></thead><tbody>
        {[0, ...h.line].map((_, i) => <tr key={i}><th scope="row">{name(i)}{i === h.at && " (lamp)"}</th><td>{i ? name(i - 1) : "none"}</td><td>{i < h.line.length ? name(i + 1) : "none"}</td></tr>)}
      </tbody></table>
      <p>Typing sets <code>new.previous = here</code> and <code>here.next = new</code>, then moves the lamp. This takes two link writes for any length of history. A loose book may still remember its previous book. Nothing in the live chain leads back to it. The river shows only the most recent cut.</p>
    </>}>
    <Scene lesson="linked-lists" size={phone ? [360, 570] : [1000, 460]} input={input(phone, h, game.won)} onRest={game.rest}
      label={`Page reads ${page || "nothing"}. Lamp at ${name(h.at)}. ${h.line.length - h.at} words available to redo. ${lost} adrift.`}>
      {([lamp, ...books], moving) => <>
        {books.slice(0, 11).map(({ x, y, v }, i) => {
          if (i && !v || moving && i > 5 && Math.abs(y - books[i - 5].y) < 28 && Math.abs(x - books[i - 5].x) < 90) return null;
          const label = i ? word((i - 1) % 5, v) : "Start";
          const back = i < h.at, live = i <= 5 && Math.abs(i - h.at) === 1 && !locked;
          const title = <text y={phone ? 5 : 7} className="is-strong" textAnchor="middle" style={{ fontSize: phone ? 15 : 22 }}>{label}</text>;
          return live ? <Press key={i} x={x} y={y} label={`${back ? "Undo to" : "Redo to"} ${label}`} onPress={() => step(back)}>
            <rect x="-44" y="-26" width="88" height={phone ? 60 : 106} fill="transparent" />{title}
            {!moving && <text y={phone ? 40 : 72} textAnchor="middle" className="is-strong ls-halo" style={{ fill: back ? "#9a321f" : "#1f5d49" }}>{back ? "Undo" : "Redo"}</text>}
          </Press> : <g key={i} transform={`translate(${x} ${y})`}>{title}</g>;
        })}
        {!moving && h.at < most && !lost && books.slice(11).map(({ x, y, v }) => <Press key={v} x={x} y={y} label={`Type ${word(h.at, v)}`} onPress={() => !locked && offers(h).includes(v) && go(type(h, v), "type")}><rect x="-58" y="-40" width="116" height="80" fill="transparent" /><text textAnchor="middle" className="is-strong" y={7}>{word(h.at, v)}</text></Press>)}
        {!phone && <text x={lamp.x} y={lamp.y - 88} className="ls-halo is-strong" textAnchor="middle">Page ends here</text>}
        {cut >= 0 && !moving && <text x={books[6 + cut].x} y={books[6 + cut].y + (phone ? -27 : 68)} textAnchor="middle" className="ls-halo is-strong">Adrift</text>}
      </>}
    </Scene>
    <div className="ls-below">
      <div className="ls-row">
        <button type="button" className="is-main" disabled={locked || !h.at} onClick={() => step(true)}>Undo</button>
        <button type="button" disabled={locked || h.at === h.line.length} onClick={() => step(false)}>Redo</button>
        {h.at < most && <span>Type</span>}
        {offers(h).map(c => <button type="button" key={c} disabled={locked} onClick={() => go(type(h, c), "type")}>{word(h.at, c)}</button>)}
      </div>
      <Says><p><strong>{page || "Empty page"}</strong> · {lost ? `${lost} adrift. Redo cannot reach “${word(cut, h.dropped[cut])}”.` : h.at < h.line.length ? `Redo still leads to “${name(h.at + 1)}”.` : "The lamp is at the last link."}</p></Says>
    </div>
    <More label="Editor keys"><p>Ctrl or Cmd + Z moves back. Add Shift to go forward. Tap the book on either side of the lamp to follow its rope.</p></More>
  </Lesson>;
}
