"use client";

import { useEffect, useState } from "react";
import { useTidefall } from "@/viz/kit/Tide";
import Tidefall from "./Tidefall";

import { Figure, Handle, Lesson, More, Press, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { tokenLoss, tokensForBudget } from "./experiment";
import styles from "./cover.module.css";

export const spec = { b: [.5, .01, 1, .01], c: [.05, .01, 1, .01], end: [.25, .01, 1, .01], selected: [0, 0, 2, 1],
  seen: [1, 0, 3, 1], pad: [0, 0, 1, 1], masked: [0, 0, 1, 1], size: [2, 1, 10, .5] } as const;
const presets = [{}, { b: .25, seen: 3, pad: 1 }];
const first = [.5, .05, .25];
const sentence = ["The", "cat", "barked", "(end)"];
/** What else the model thought possible. The rest of the chance is shared equally between these. */
const others = [["dog", "car", "sky"], ["sat", "slept", "ran"], ["at", "again", "loudly"]];
const keys = ["b", "c", "end"] as const;
const f = (x: number) => x.toFixed(2);
const percent = (p: number) => p > 0 && p < .005 ? "<1%" : `${Math.round(p * 100)}%`;
const quoted = (word: string) => word === "(end)" ? "the end" : `“${word}”`;

export default function Explorer() {
  const narrow = useNarrow();
  const { state: s, set, reset } = useExperiment(spec, presets);
  const tide = useTidefall();
  const [valve, open] = useState(false);
  useEffect(() => {
    const close = () => open(false);
    window.addEventListener("popstate", close);
    return () => window.removeEventListener("popstate", close);
  }, []);
  if (tide) return <Tidefall s={s} set={set} reset={reset} valve={valve} open={open} />;
  const probabilities = [s.b, s.c, s.end, 0, 0];
  const mask = [0, 1, 2, 3, 4].map(i => !s.masked && i < 3);
  const live = tokenLoss(probabilities, mask), base = tokenLoss([...first, 0, 0], mask);
  const selected = Math.min(s.selected, Math.max(0, s.seen - 1));
  const chance = probabilities[selected], word = sentence[selected + 1], cost = -Math.log(chance);
  const done = s.seen === 3;
  const uncover = () => set({ seen: s.seen + 1, selected: s.seen });

  const cells = 4 + (s.pad ? 2 : 0);
  const g = narrow ? { x: 3, w: s.pad ? 55 : 84, gap: 5, top: 4, h: 76, unit: 24 } : { x: 6, w: s.pad ? 98 : 138, gap: s.pad ? 10 : 16, top: 12, h: 104, unit: 47 };
  const at = (i: number) => g.x + i * (g.w + g.gap);
  const bed = g.top + g.h + (narrow ? 10 : 14);
  const list = narrow ? { x: 82, y: 262, w: 216, row: 27 } : { x: 746, y: 92, w: 190, row: 52 };
  const rows = [{ name: word, p: chance }, ...others[selected].map(name => ({ name, p: (1 - chance) / 3 }))];
  const high = narrow ? 370 : 364;

  return <Lesson reset={reset} ask="A model reads “The” and guesses each next word. Uncover the words to see how much each one costs it."
    working={<>
      <p>The cost of one word is −ln p, where p is the chance the model gave to the word that really came. A chance of 100% costs 0. Halving any chance adds ln 2 ≈ 0.69.</p>
      <table><thead><tr><th>The model reads</th><th>Next word</th><th>Chance</th><th>Cost</th></tr></thead><tbody>{live.terms.slice(0, cells - 1).map((term, i) => <tr key={i}>
        <td>{i < 3 ? sentence.slice(0, i + 1).join(" ") : "(blank)"}</td><td>{sentence[i + 1] ?? "(blank)"}</td><td>{i < 3 ? probabilities[i].toFixed(2) : "none"}</td><td>{term === null ? "not counted" : term.toFixed(3)}</td></tr>)}</tbody></table>
      {live.mean === null ? <p>No word counts, so there is no average.</p> : <p>Average: {live.sum.toFixed(3)} ÷ {live.count} = {live.mean.toFixed(3)} nats per word, {(live.mean - base.mean!).toFixed(3).replace("-", "−")} from the opening. Its perplexity is e to that power, {live.perplexity!.toFixed(2)}: about as unsure as a free choice between that many words.</p>}
      <p>While training, the model always gets the real words so far, not its own guesses. Blanks only fill up space and are not counted. The end of the text is a real target.</p>
    </>}>
    <Figure size={narrow ? [360, high] : [1000, high]} label={`${sentence.slice(1, s.seen + 1).map((w, i) => `${w}: chance ${percent(probabilities[i])}, cost ${live.terms[i] === null ? "not counted" : f(live.terms[i]!)}`).join("; ") || "No word uncovered yet"}.`}>
      <path d={`M${g.x} ${bed}H${at(cells - 1) + g.w}`} stroke="#5c4b3c" strokeWidth={narrow ? 3 : 5} />
      {done && live.mean !== null && <path d={`M${at(0)} ${bed + live.mean * g.unit}H${at(3) + g.w}`} stroke="#28584e" strokeWidth="3" strokeDasharray="8 6" />}
      {Array.from({ length: cells }, (_, i) => {
        const blank = i > 3, open = i <= s.seen, next = i === s.seen + 1 && !done, x = at(i), on = i === selected + 1 && s.seen > 0, term = i && !blank ? live.terms[i - 1] : null;
        const was = i && !blank ? base.terms[i - 1] : null, depth = (term ?? 0) * g.unit;
        const face = <>
          <rect x={x} y={g.top} width={g.w} height={g.h} rx="3" fill={blank ? "#ded0b7" : open ? i ? "#fff9eb" : "#f4dfae" : "#d2bf9e"} stroke={on ? "#913e28" : next ? "#28584e" : "#5c4b3c"} strokeWidth={on || next ? 4 : 2} strokeDasharray={blank ? "5 5" : undefined} />
          <text x={x + g.w / 2} y={g.top + g.h * .58} textAnchor="middle" className={blank ? "is-quiet" : "is-strong"} style={{ fontSize: blank ? narrow ? 13 : 19 : narrow ? s.pad ? 15 : 20 : s.pad ? 25 : 34 }}>{blank ? "blank" : open ? sentence[i] : "?"}</text>
        </>;
        return <g key={i}>
          {i > 0 && !blank && (open || i === s.seen + 1) ? <Press label={open ? `Look at the guess for ${sentence[i]}` : "Uncover the next word"} pressed={open ? on : undefined} onPress={() => open ? set({ selected: i - 1 }) : uncover()}>{face}</Press> : face}
          {i > 0 && open && !blank && (term === null ? <text x={x + g.w / 2} y={bed + 26} textAnchor="middle" className="is-quiet">skip</text> : <g>
            <path d={`M${x + g.w * .2} ${bed}h${g.w * .6}v${depth}h${-g.w * .6}Z`} fill={on ? "#a44a34" : "#c98f74"} />
            {was !== null && Math.abs(was - term) > .001 && <path d={`M${x + g.w * .1} ${bed + was * g.unit}h${g.w * .8}`} stroke="#231b16" strokeWidth="2.5" />}
            <text x={x + g.w / 2} y={bed + Math.max(depth, was !== null && Math.abs(was - term) > .001 ? was * g.unit : 0) + (narrow ? 17 : 24)} textAnchor="middle" className="is-strong" style={{ stroke: "#ebe1c9", strokeWidth: 6, paintOrder: "stroke" }}>{f(term)}</text>
          </g>)}
          {blank && <text x={x + g.w / 2} y={bed + (narrow ? 20 : 26)} textAnchor="middle" className="is-quiet">skip</text>}
        </g>;
      })}
      <text x={at(0) + (narrow ? 2 : 8)} y={bed + (narrow ? 20 : 28)} className="is-strong">cost ↓</text>
      {done && live.mean !== null && <text x={at(0) + (narrow ? 0 : 8)} y={bed + live.mean * g.unit + (narrow ? 17 : 24)} className="is-strong" style={{ fill: "#28584e" }}>average{narrow ? "" : ` ${f(live.mean)}`}{narrow && <tspan x={at(0)} dy="17">{f(live.mean)}</tspan>}</text>}

      {s.seen > 0 && <g>
        <text x={narrow ? 4 : 690} y={list.y - (narrow ? 12 : 42)}><tspan className="is-strong">{narrow ? "Its guess after" : "The model’s guess after"}</tspan>
          <tspan x={narrow ? undefined : 690} dx={narrow ? 5 : 0} dy={narrow ? 0 : 28}>“{sentence.slice(0, selected + 1).join(" ")} …”</tspan></text>
        {rows.map((row, i) => { const y = list.y + i * list.row, tall = list.row * .58; return <g key={row.name}>
          <text x={list.x - 8} y={y + tall * .76} textAnchor="end" className={i ? undefined : "is-strong"}>{row.name}</text>
          <rect x={list.x} y={y} width={list.w} height={tall} fill="#e4d6bd" />
          <rect x={list.x} y={y} width={list.w * row.p} height={tall} fill={i ? "#8d9a86" : "#a44a34"} />
          <text x={list.x + list.w + 10} y={y + tall * .76} className={i ? undefined : "is-strong"}>{percent(row.p)}</text>
        </g>; })}
        <Handle x={list.x + list.w * chance} y={list.y + list.row * .29} axis="x" label={`Chance the model gave ${word}`} text={percent(chance)} now={Math.round(chance * 100)} min={1} max={100}
          onDrag={to => set({ [keys[selected]]: (to.x - list.x) / list.w })} onStep={by => set({ [keys[selected]]: chance + by * .01 })}>
          <circle r={narrow ? 9 : 13} fill="#fff9eb" stroke="#a44a34" strokeWidth="4" />
        </Handle>
      </g>}
    </Figure>
    <div className="ls-below">
      <button type="button" className={styles.main} disabled={done} onClick={uncover}>Uncover the next word</button>
      <Says><p>{!s.seen ? "The next word is covered. The model has to say how likely it thinks each word is before the card is turned over."
        : live.mean === null ? "No word is counted now, so there is nothing to learn from."
        : <>The model gave {quoted(word)} a {percent(chance)} chance, so it costs <strong>{f(cost)}</strong>. {chance <= .1 ? "It was a big surprise, and surprises cost the most."
          : chance > .9 ? "It was expected, so it is nearly free." : "Drag its bar to make it more or less expected."} {done && `The average cost is ${f(live.mean)}. Training changes the model to bring that down.`}</>}</p></Says>
    </div>
    <More>
      <button type="button" aria-pressed={!!s.pad} onClick={() => set({ pad: 1 - s.pad })}>Add blanks after the end</button>
      <button type="button" aria-pressed={!!s.masked} onClick={() => set({ masked: 1 - s.masked })}>Count no words</button>
      <button type="button" onClick={() => set({ [keys[selected]]: chance / 2 })}>Halve this chance</button>
      <div><Range label="Size of the model, billions of numbers" value={s.size} min={1} max={10} step={.5} onChange={size => set({ size })} />
        <p>With one fixed computing budget (120 billion billion steps), a model this big can read about {f(tokensForBudget(s.size))} billion words or pieces. Twice the size leaves half the reading.</p></div>
    </More>
  </Lesson>;
}
