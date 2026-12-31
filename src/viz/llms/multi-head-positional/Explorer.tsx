"use client";

import { Figure, Handle, Lesson, More, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { head, words } from "./experiment";
import styles from "./readers.module.css";

const spec = {
  shift: [0, 0, 8, 1], gap: [1, 0, 6, 1], rope: [1, 0, 1, 1], projection: [0, 0, 1, 1],
  pinned: [0, 0, 1, 1], oldShift: [0, 0, 8, 1], oldGap: [1, 0, 6, 1], oldRope: [1, 0, 1, 1], oldProjection: [0, 0, 1, 1],
} as const;
const presets = [{}, { gap: 1, projection: 1 }];
const f = (n: number) => n.toFixed(3);
const percent = (w: number) => `${Math.round(w * 100)}%`;
const colours = ["#913e28", "#28584e"];
/** The places where "chase" stands alone. Older links may put it on top of another word. */
const free = [1, 4, 5, 6];

export default function Explorer() {
  const narrow = useNarrow();
  const { state: s, set, reset } = useExperiment(spec, presets);
  const heads = [0, 1].map(i => head(i, s.shift, s.gap, s.rope, s.projection));
  const before = [0, 1].map(i => head(i, s.oldShift, s.oldGap, s.oldRope, s.oldProjection));
  const shared = !free.includes(s.gap);
  const slots = [0, shared ? 1 : s.gap, 2, 3];
  const order = words.map((_, i) => i).sort((a, b) => slots[a] - slots[b]);
  // Empty places where "chase" could go. A phone shows the next one only, to keep the picture short.
  const empty = free.filter(slot => !slots.includes(slot));
  const last = narrow ? Math.max(4, ...slots) : 6;
  const room = empty.filter(slot => slot <= last);

  // One sentence. Reader 1 works above it and reader 2 below. On a phone it runs down the page, with a reader on each side.
  const step = narrow ? 64 : 124, card = narrow ? { w: 126, h: 54 } : { w: 114, h: 128 };
  const at = (slot: number) => narrow ? { x: 180, y: 74 + slot * step } : { x: 192 + slot * step, y: 210 };
  const arc = (reader: number, i: number) => {
    const from = at(slots[0]), to = at(slots[i]), side = reader ? 1 : -1, far = slots[i];
    if (narrow) {
      const edge = 180 + side * card.w / 2, out = edge + side * (26 + 15 * far);
      return [edge, from.y + 8, out, from.y + 8, out, to.y - 14, edge, to.y - 14];
    }
    const edge = from.y + side * card.h / 2, out = edge + side * (52 + 19 * far);
    return [from.x + 30, edge, from.x + 40, out, to.x - 40, out, to.x - 38, edge];
  };
  const thick = (reader: number, i: number) => 1.5 + heads[reader].weights[i] * (narrow ? 11 : 17);
  // Degrees and length of an arrow, for the two dials on each card.
  const angle = ([x, y]: number[]) => Math.round(Math.atan2(y, x) * 180 / Math.PI);
  const dials = (i: number) => heads.flatMap(h => [angle(h.keys[i]), Math.hypot(...h.keys[i]), angle(h.q)]);
  const toSlot = (to: { x: number; y: number }) => {
    const raw = narrow ? (to.y - 74) / step : (to.x - 192) / step;
    return free.reduce((best, slot) => Math.abs(slot - raw) < Math.abs(best - raw) ? slot : best, 1);
  };
  const looks = heads.map(h => h.most < 0 ? null : words[h.most]);
  const chase = at(slots[1]);

  return <Lesson reset={reset} ask="Two readers study the word “cats”. The thickest line goes to the word each one looks at most. Put more words in front, or drag “chase” to an empty place."
    working={<>
      <p>A reader scores a word by comparing two arrows, one for “cats” and one for the other word. Each arrow is first turned by its place in the text: a quarter turn per place for reader 1 and half a turn for reader 2. Move everything along and both arrows turn together, so the angle between them stays. This is rotary position encoding (RoPE).</p>
      {heads.map((h, i) => <table key={i}><caption className={i ? styles.two : styles.one}>Reader {i + 1} (head {i + 1}). “cats” points to ({h.q.join(", ")})</caption>
        <thead><tr><th>Word</th><th>Place</th><th>Arrow</th><th>Score</th><th>Share</th></tr></thead>
        <tbody>{order.map(j => <tr key={j}><th>{words[j]}</th><td>{h.positions[j]}</td><td>({h.keys[j].join(", ")})</td><td>{h.dots[j]}</td><td>{f(h.weights[j])}</td></tr>)}</tbody></table>)}
      <p>Divide each score by √2, raise e to it, and divide by that reader’s own total. Each reader’s shares add up to 1. With the values 1, 2, −1 and 0 for cats, chase, the and mice, the readers return {f(heads[0].output)} and {f(heads[1].output)}. The model then joins both results. The arrows here were set by hand.</p>
    </>}>
    <Figure size={narrow ? [360, 112 + last * step] : [1000, 420]}
      label={`The sentence ${order.map(i => words[i]).join(" ")}. Reader 1 looks at ${looks[0] ?? "all words alike"}. Reader 2 looks at ${looks[1] ?? "several words alike"}.`}>
      {[0, 1].map(reader => <g key={reader}>
        <g data-tf={830} data-values={[reader, ...[1, 2, 3].flatMap(i => [...arc(reader, i), thick(reader, i), i === heads[reader].most ? 1 : 0]), ...(narrow ? [reader ? 338 : 22, 72, 48] : [44, reader ? 415 : 76, 66])].join(" ")} />
        <g data-paper="">{order.filter(i => i > 0).map(i => { const [x, y, ...bend] = arc(reader, i); return <path key={i} d={`M${x} ${y}C${bend.join(" ")}`} fill="none" stroke={colours[reader]} strokeWidth={thick(reader, i)} strokeOpacity={i === heads[reader].most ? .95 : .45} strokeLinecap="round" />; })}</g>
        {narrow ? <text x={reader ? 356 : 4} y="16" textAnchor={reader ? "end" : "start"} className="is-strong" style={{ fill: colours[reader] }}>reader {reader + 1}</text>
          : <text x="4" y={reader ? 338 : 96} className="is-strong" style={{ fill: colours[reader] }}>reader {reader + 1}</text>}
      </g>)}
      <g data-tf={832} data-values={`${s.shift} ${narrow ? 1 : 0}`} />
      <g data-paper="">{Array.from({ length: Math.min(8, s.shift) }, (_, n) => narrow
        ? <rect key={n} x={136 + n * 3} y={26 - n * 3} width="66" height="15" fill="#e3d3b4" stroke="#776656" />
        : <rect key={n} x={62 - n * 7} y={236 - n * 9} width="30" height="20" fill="#e3d3b4" stroke="#776656" />)}</g>
      {s.shift > 0 && <text x={narrow ? 218 : 4} y={narrow ? 35 : 280} className="is-strong">{s.shift} more</text>}
      {room.map(slot => { const p = at(slot); return <g key={slot}>
        <g data-tf={833} data-values={[p.x - card.w / 2, p.y - card.h / 2, card.w, card.h].join(" ")} />
        <rect data-paper="" x={p.x - card.w / 2} y={p.y - card.h / 2} width={card.w} height={card.h} rx="4" fill="#fff9eb" fillOpacity=".25" stroke="#8a7258" strokeDasharray="4 7" />
      </g>; })}
      {order.map(i => { const p = at(slots[i]), x = p.x - card.w / 2, y = p.y - card.h / 2; return <g key={i}>
        <g data-tf={831} data-values={[x, y, card.w, card.h, i === 0 ? 1 : i === 1 ? 2 : 0, narrow ? 1 : 0, ...dials(i)].join(" ")} />
        <rect data-paper="" x={x} y={y} width={card.w} height={card.h} rx="4" fill={i ? "#fff9eb" : "#f4dfae"} stroke="#5c4b3c" strokeWidth={i ? 2 : 3} strokeDasharray={i === 1 ? "7 4" : undefined} />
        <g data-ride=""><text x={p.x} y={narrow ? p.y - 2 : p.y + 2} textAnchor="middle" className="is-strong" style={{ fontSize: narrow ? 18 : 27 }}>{words[i]}</text>
        <text x={p.x} y={narrow ? p.y + 18 : p.y + 25} textAnchor="middle" className="is-quiet" style={{ fontSize: narrow ? 12 : 16 }}>place {heads[0].positions[i]}</text>
        <text x={narrow ? x + 5 : p.x} y={narrow ? p.y + 18 : y + 24} textAnchor={narrow ? "start" : "middle"} className="is-strong" style={{ fill: colours[0], fontSize: narrow ? 13 : 19 }}>{percent(heads[0].weights[i])}</text>
        <text x={narrow ? x + card.w - 5 : p.x} y={narrow ? p.y + 18 : y + card.h - 10} textAnchor={narrow ? "end" : "middle"} className="is-strong" style={{ fill: colours[1], fontSize: narrow ? 13 : 19 }}>{percent(heads[1].weights[i])}</text></g>
      </g>; })}
      <Handle x={chase.x} y={chase.y} axis={narrow ? "y" : "x"} hit={narrow ? 27 : 60} label="Place of the word chase" now={s.gap} min={1} max={6} text={`${s.gap} after cats`}
        onDrag={to => set({ gap: toSlot(to) })}
        onStep={(dx, dy) => { const by = Math.sign(narrow ? -dy : dx), now = free.indexOf(shared ? 1 : s.gap); set({ gap: free[Math.max(0, Math.min(free.length - 1, now + by))] }); }} />
    </Figure>
    <div className="ls-below"><div className={styles.front}>
      <button type="button" disabled={s.shift === 8} onClick={() => set({ shift: s.shift + 1 })}>Put a word in front</button>
      <button type="button" disabled={!s.shift} onClick={() => set({ shift: s.shift - 1 })}>Take one away</button>
    </div>
    <Says><p>{looks[0] || looks[1] ? <>Reader 1 looks mostly at <strong>{looks[0] ?? "no single word"}</strong>, reader 2 at <strong>{looks[1] ?? "no single word"}</strong>. </> : "Neither reader can pick a word. "}
      {!s.rope ? "Without place numbers, the readers cannot tell which word is where."
        : shared ? "“chase” now shares its place number with another word."
        : s.gap === 5 ? "Four places on, a quarter turn per place has come full circle, so this looks like the start again."
        : s.gap > 1 ? "Reader 1 likes the word straight after “cats”, so moving “chase” away lost it."
        : s.shift ? `All place numbers went up by ${s.shift}, and no share changed. Only the distance between words counts.`
        : s.projection ? "Both now want the same thing, so the second one adds little."
        : "Each reader is called a head, and each can follow its own question."}</p></Says></div>
    <More>
      <button type="button" aria-pressed={!s.rope} onClick={() => set({ rope: 1 - s.rope })}>Hide the place numbers from the readers</button>
      <button type="button" aria-pressed={!!s.projection} onClick={() => set({ projection: 1 - s.projection })}>Give reader 2 the same question as reader 1</button>
      <button type="button" aria-pressed={!!s.pinned} onClick={() => set(s.pinned ? { pinned: 0 } : { pinned: 1, oldShift: s.shift, oldGap: s.gap, oldRope: s.rope, oldProjection: s.projection })}>Keep these shares to compare</button>
      <Range label="Words in front" value={s.shift} min={0} max={8} step={1} onChange={shift => set({ shift })} />
      {s.pinned === 1 && <table className={styles.wide}><thead><tr><th>Kept → now</th><th className={styles.one}>Reader 1</th><th className={styles.two}>Reader 2</th></tr></thead>
        <tbody>{words.map((word, i) => <tr key={word}><th>{word}</th>{heads.map((h, r) => <td key={r}>{percent(before[r].weights[i])} → {percent(h.weights[i])}</td>)}</tr>)}</tbody></table>}
    </More>
  </Lesson>;
}
