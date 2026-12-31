"use client";

import { useEffect, useRef, useState } from "react";
import { Figure, Lesson, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { most, offers, redo, text, type, undo, word, type History } from "./model";
import styles from "./editor.module.css";

// a to e are the words of the list, v to z what was dropped at the same places, and at is where the page is.
const spec = {
  a: [1, 0, 3, 1], b: [1, 0, 3, 1], c: [1, 0, 3, 1], d: [0, 0, 3, 1], e: [0, 0, 3, 1], at: [3, 0, 5, 1],
  v: [0, 0, 3, 1], w: [0, 0, 3, 1], x: [0, 0, 3, 1], y: [0, 0, 3, 1], z: [0, 0, 3, 1],
} as const;
const presets = [{}, { at: 1 }, { c: 2, x: 1 }, { b: 2, c: 0, at: 2, w: 1, x: 1 }];
const next = "#28584e", previous = "#a3432f";
type Move = "undo" | "redo" | "type" | null;

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const [last, setLast] = useState<Move>(null);
  const all = [state.a, state.b, state.c, state.d, state.e], stop = all.indexOf(0);
  const line: number[] = stop < 0 ? all : all.slice(0, stop);
  const h: History = { line, at: Math.min(state.at, line.length), dropped: [state.v, state.w, state.x, state.y, state.z] };
  const cut = h.dropped.findIndex(Boolean), lost = h.dropped.filter(Boolean).length;
  const page = text(h), before = h.at ? word(h.at - 1, line[h.at - 1]) : null, after = h.at < line.length ? word(h.at, line[h.at]) : null;

  function go(to: History, move: Move) {
    const [a = 0, b = 0, c = 0, d = 0, e = 0] = to.line, [v = 0, w = 0, x = 0, y = 0, z = 0] = to.dropped;
    set({ a, b, c, d, e, at: to.at, v, w, x, y, z });
    setLast(move);
  }
  const back = () => go(undo(h), "undo"), forward = () => go(redo(h), "redo");
  // The same keys as in a real editor.
  const keys = useRef({ back, forward });
  useEffect(() => { keys.current = { back, forward }; });
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      const key = event.key.toLowerCase(), again = key === "y" || (key === "z" && event.shiftKey);
      if (!again && key !== "z") return;
      event.preventDefault();
      if (again) keys.current.forward(); else keys.current.back();
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);

  const s = narrow ? { w: 360, bw: 46, bh: 40, y: 60, row: 104, off: 8 } : { w: 1000, bw: 108, bh: 62, y: 74, row: 132, off: 13 };
  const col = s.w / (most + 1), x = (place: number) => col * (place + .5), low = s.y + s.row;
  const tip = (px: number, py: number, dx: number, dy: number, color: string) => {
    const l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, n = narrow ? 8 : 13;
    return <path d={`M${px} ${py}L${px - ux * n - uy * n * .55} ${py - uy * n + ux * n * .55}L${px - ux * n + uy * n * .55} ${py - uy * n - ux * n * .55}Z`} fill={color} />;
  };
  /** The two arrows between a box and the one after it. */
  const pair = (place: number, y: number, live: boolean) => {
    const from = x(place) + s.bw / 2 + 2, to = x(place + 1) - s.bw / 2 - 2;
    const usesRedo = live && place === h.at, usesUndo = live && place + 1 === h.at;
    const wide = (on: boolean) => (on ? (narrow ? 4 : 6) : narrow ? 1.8 : 2.6);
    return <g key={`${y}-${place}`} opacity={live ? 1 : .55}>
      <g data-tf={621} data-values={[from, to, y, s.off, +usesRedo, +usesUndo].join(" ")} />
      <g data-paper=""><path d={`M${from} ${y - s.off}H${to - 6}`} stroke={next} strokeWidth={wide(usesRedo)} />{tip(to, y - s.off, 1, 0, next)}
      <path d={`M${to} ${y + s.off}H${from + 6}`} stroke={previous} strokeWidth={wide(usesUndo)} />{tip(from, y + s.off, -1, 0, previous)}</g>
      {usesRedo && <text x={(from + to) / 2} y={narrow ? y - s.bh / 2 - 7 : y - s.off - 12} textAnchor="middle" style={{ fill: next }} className="is-strong ls-halo">redo</text>}
      {usesUndo && <text x={(from + to) / 2} y={narrow ? y + s.bh / 2 + 16 : y + s.off + 26} textAnchor="middle" style={{ fill: previous }} className="is-strong ls-halo">undo</text>}
    </g>;
  };
  const box = (place: number, y: number, name: string, kind: "here" | "live" | "lost") => (
    <g key={`${kind === "lost" ? "lost" : "box"}-${place}-${name}`} opacity={kind === "lost" ? .6 : 1}>
      <g data-tf={620} data-values={[x(place), y, s.bw, s.bh, +(kind === "here"), +(kind === "lost")].join(" ")} />
      <rect data-paper="" x={x(place) - s.bw / 2} y={y - s.bh / 2} width={s.bw} height={s.bh} rx="4" fill={kind === "here" ? "#f4d98f" : kind === "lost" ? "#e2d5bb" : "#fffaf0"} stroke="#382e27" strokeWidth={kind === "here" ? 3 : 1.6} strokeDasharray={kind === "lost" ? "5 4" : undefined} />
      <text data-ride="" x={x(place)} y={y} textAnchor="middle" dominantBaseline="central" className={kind === "here" ? "is-strong" : undefined} style={{ fontSize: narrow ? 13 : place ? 21 : 18 }}>{name}</text>
    </g>);

  const height = (cut >= 0 ? low + s.bh / 2 : s.y + s.bh / 2) + (narrow ? 26 : 34);
  return (
    <Lesson reset={() => { reset(); setLast(null); }} ask="Press Undo a few times, then Redo. How does the editor know which word comes back?"
      working={<>
        <table><thead><tr><th>Box</th><th>Previous</th><th>Next</th></tr></thead><tbody>
          {[0, ...line].map((_, i) => <tr key={i}><th scope="row">{i ? word(i - 1, line[i - 1]) : "empty page"}{i === h.at && " (the page is here)"}</th>
            <td>{i > 1 ? word(i - 2, line[i - 2]) : i ? "empty page" : "none"}</td><td>{i < line.length ? word(i, line[i]) : "none"}</td></tr>)}</tbody></table>
        <p>Undo: <code>here = here.previous</code>. Redo: <code>here = here.next</code>.</p>
        <p>Typing: <code>new.previous = here</code>, <code>here.next = new</code>, <code>here = new</code>. Only these links change, however long the history is.</p>
        <p>To take a box out of the middle, join its two neighbours: <code>A.next = C</code> and <code>C.previous = A</code>.</p>
      </>}>
      <div className={styles.editor}>
        <div className={styles.bar} role="group" aria-label="Text editor">
          <button type="button" className="is-main" disabled={!before} onClick={back}>↶ Undo{before ? ` “${before}”` : ""}</button>
          <button type="button" className="is-main" disabled={!after} onClick={forward}>↷ Redo{after ? ` “${after}”` : ""}</button>
        </div>
        <p className={styles.page} aria-label={`The page says: ${page || "nothing"}`}>{page || <span className={styles.empty}>an empty page</span>}<i /></p>
        <div className={styles.type} role="group" aria-label="Type a word"><span>{h.at === most ? "The page is full. Undo something to type again." : "Type:"}</span>
          {offers(h).map((choice) => <button key={choice} type="button" onClick={() => go(type(h, choice), "type")}>{word(h.at, choice)}</button>)}</div>
      </div>
      <Figure size={[s.w, height]} className={styles.list} label={`The history: ${line.length} words, each linked to the one before and the one after. The page is at ${before ?? "the empty page"}.${cut >= 0 ? ` Nothing leads to ${word(cut, h.dropped[cut])} any more.` : ""}`}>
        {line.map((_, place) => pair(place, s.y, true))}
        {cut >= 0 && <>
          <g opacity=".7"><path d={`M${x(cut + 1) - s.bw / 2} ${low - s.bh / 4}L${x(cut) + s.bw / 4} ${s.y + s.bh / 2 + 8}`} stroke={previous} strokeWidth={narrow ? 1.8 : 2.6} strokeDasharray="6 5" />
            {tip(x(cut) + s.bw / 4 - 2, s.y + s.bh / 2 + 3, -(col - s.bw * .75), -(s.row - s.bh * .75), previous)}</g>
          {h.dropped.map((choice, place) => choice > 0 && h.dropped[place + 1] > 0 && pair(place + 1, low, false))}
          {h.dropped.map((choice, place) => choice > 0 && box(place + 1, low, word(place, choice), "lost"))}
          <text x={x(cut + 1) - s.bw / 2} y={low + s.bh / 2 + (narrow ? 18 : 26)} className="is-quiet">nothing leads here now</text>
        </>}
        {[0, ...line].map((choice, i) => box(i, s.y, i ? word(i - 1, choice) : narrow ? "empty" : "empty page", i === h.at ? "here" : "live"))}
        <text x={x(h.at)} y={s.y - s.bh / 2 - (narrow ? 22 : 14)} textAnchor="middle" className="is-strong ls-halo">page</text>
      </Figure>
      <div className="ls-below" style={{ gridTemplateColumns: "minmax(0, 1fr)" }}>
        <Says>
          {last === "type" && cut >= 0 ? <p><strong>{lost === 1 ? `“${word(cut, h.dropped[cut])}” cannot be redone` : `Those ${lost} words cannot be redone`} any more.</strong> The arrow to it now leads to “{before}”, so no arrow is left that goes there.</p>
            : last === "type" ? <p>“{before}” became a new box. It is linked to the box before it, in both directions.</p>
            : last === "undo" ? <p>The page followed the red arrow back. {after && <>“{after}” is not deleted: its box is still there, and <strong>the green arrow leads to it.</strong></>}</p>
            : last === "redo" ? <p>The page followed the green arrow forward, and “{before}” is back.{after ? "" : " There is nothing after it, so Redo has nowhere to go."}</p>
            : cut >= 0 ? <p>Nothing leads to “{word(cut, h.dropped[cut])}” any more, so <strong>Redo cannot bring it back.</strong> Its own arrow still points at the box before it.</p>
            : after ? <p>The page has gone back to {before ? `“${before}”` : "the start"}. <strong>The words after it still exist,</strong> and Redo follows the green arrow to them.</p>
            : <p>Every word you type becomes a box with two arrows: <strong style={{ color: next }}>green to the next box</strong> and <strong style={{ color: previous }}>red to the one before.</strong></p>}
        </Says>
      </div>
    </Lesson>
  );
}
