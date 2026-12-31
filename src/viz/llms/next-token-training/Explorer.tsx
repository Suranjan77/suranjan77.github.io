"use client";

import { Figure, Handle, Lesson, More, Press, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { tokenLoss, tokensForBudget } from "./experiment";
import styles from "./cover.module.css";

const spec = { b: [.5, .01, 1, .01], c: [.05, .01, 1, .01], end: [.25, .01, 1, .01], selected: [0, 0, 2, 1],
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
  const probabilities = [s.b, s.c, s.end, 0, 0];
  const mask = [0, 1, 2, 3, 4].map(i => !s.masked && i < 3);
  const live = tokenLoss(probabilities, mask), base = tokenLoss([...first, 0, 0], mask);
  const selected = Math.min(s.selected, Math.max(0, s.seen - 1));
  const chance = probabilities[selected], word = sentence[selected + 1], cost = -Math.log(chance);
  const done = s.seen === 3;
  const uncover = () => set({ seen: s.seen + 1, selected: s.seen });

  const cells = 4 + (s.pad ? 2 : 0);
  const g = narrow ? { x: 6, w: s.pad ? 54 : 83, gap: 5, top: 6, h: 76, unit: 32 } : { x: 14, w: s.pad ? 98 : 146, gap: s.pad ? 10 : 16, top: 14, h: 104, unit: 58 };
  const at = (i: number) => g.x + i * (g.w + g.gap);
  // The underside of the bridge is where every cost starts.
  const bed = g.top + g.h + (narrow ? 9 : 16);
  const valley = narrow ? { x: 2, y: 2, w: 356, h: 260 } : { x: 2, y: 2, w: 654, h: 436 };
  const bench = narrow ? { x: 2, y: 270, w: 356, h: 158 } : { x: 668, y: 2, w: 330, h: 436 };
  const list = narrow ? { x: 82, y: 304, w: 208, row: 30 } : { x: 748, y: 146, w: 172, row: 66 };
  const tall = narrow ? 17 : 36;
  const rows = [{ name: word, p: chance }, ...others[selected].map(name => ({ name, p: (1 - chance) / 3 }))];
  const high = narrow ? 430 : 440;
  const words = Array.from({ length: cells }, (_, i) => {
    const blank = i > 3, open = i <= s.seen, term = i && !blank ? live.terms[i - 1] : null, was = i && !blank ? base.terms[i - 1] : null;
    const costs = i > 0 && open && !blank && term !== null;
    return { x: at(i), blank, open, term, was, costs, depth: (term ?? 0) * g.unit, next: i === s.seen + 1 && !done, on: i === selected + 1 && s.seen > 0,
      moved: costs && was !== null && Math.abs(was - term) > .001 };
  });

  return <Lesson reset={reset} ask="A model reads “The” and guesses each next word. Uncover the words to see how much each one costs it."
    working={<>
      <p>The cost of one word is −ln p, where p is the chance the model gave to the word that really came. A chance of 100% costs 0. Halving any chance adds ln 2 ≈ 0.69.</p>
      <table><thead><tr><th>The model reads</th><th>Next word</th><th>Chance</th><th>Cost</th></tr></thead><tbody>{live.terms.slice(0, cells - 1).map((term, i) => <tr key={i}>
        <td>{i < 3 ? sentence.slice(0, i + 1).join(" ") : "(blank)"}</td><td>{sentence[i + 1] ?? "(blank)"}</td><td>{i < 3 ? probabilities[i].toFixed(2) : "none"}</td><td>{term === null ? "not counted" : term.toFixed(3)}</td></tr>)}</tbody></table>
      {live.mean === null ? <p>No word counts, so there is no average.</p> : <p>Average: {live.sum.toFixed(3)} ÷ {live.count} = {live.mean.toFixed(3)} nats per word, {(live.mean - base.mean!).toFixed(3).replace("-", "−")} from the opening. Its perplexity is e to that power, {live.perplexity!.toFixed(2)}: about as unsure as a free choice between that many words.</p>}
      <p>While training, the model always gets the real words so far, not its own guesses. Blanks only fill up space and are not counted. The end of the text is a real target.</p>
    </>}>
    <Figure size={narrow ? [360, high] : [1000, high]} label={`${sentence.slice(1, s.seen + 1).map((w, i) => `${w}: chance ${percent(probabilities[i])}, cost ${live.terms[i] === null ? "not counted" : f(live.terms[i]!)}`).join("; ") || "No word uncovered yet"}.`}>
      <svg x={valley.x} y={valley.y} width={valley.w} height={valley.h}><g data-tf={856} data-values={[89, valley.w, valley.h, .95, 1].join(" ")} /></svg>
      <svg x={bench.x} y={bench.y} width={bench.w} height={bench.h}><g data-tf={856} data-values={[90, bench.w, bench.h, 1, narrow ? .5 : 1].join(" ")} /></svg>
      <g data-tf={853} data-values={[at(0), at(3) + g.w, bed + (live.mean ?? 0) * g.unit, done && live.mean !== null ? 1 : 0].join(" ")} />
      {done && live.mean !== null && <path data-paper="" d={`M${at(0)} ${bed + live.mean * g.unit}H${at(3) + g.w}`} stroke="#28584e" strokeWidth="3" strokeDasharray="8 6" />}
      {/* The weights come first, so what is not lowered yet stays hidden behind its board. */}
      {words.map(({ x, blank, open, term, was, costs, depth, on, moved }, i) => <g key={i}>
        {i > 0 && !blank && <g data-tf={851} data-values={[x + g.w * .2, g.w * .6, bed, costs ? depth : 0, on ? 1 : 0, moved ? was! * g.unit : -1, g.unit, narrow ? 1 : 0].join(" ")} />}
        {costs && <g data-paper="">
          <path d={`M${x + g.w * .2} ${bed}h${g.w * .6}v${depth}h${-g.w * .6}Z`} fill={on ? "#a44a34" : "#c98f74"} />
          {moved && <path d={`M${x + g.w * .1} ${bed + was! * g.unit}h${g.w * .8}`} stroke="#231b16" strokeWidth="2.5" />}
        </g>}
        {i > 0 && open && !blank && (term === null ? <text x={x + g.w / 2} y={bed + 26} textAnchor="middle" className="ls-halo">skip</text>
          : <text data-ride="" x={x + g.w / 2} y={bed + Math.max(depth, moved ? was! * g.unit : 0) + (narrow ? 17 : 24)} textAnchor="middle" className="is-strong" style={{ stroke: "#fff3d6", strokeWidth: 6, paintOrder: "stroke" }}>{f(term)}</text>)}
        {blank && <text x={x + g.w / 2} y={bed + (narrow ? 20 : 26)} textAnchor="middle" className="ls-halo">skip</text>}
      </g>)}
      {words.map(({ x, blank, open, next, on }, i) => {
        const face = <>
          <g data-tf={850} data-values={[x, g.top, g.w, g.h, open ? 1 : 0, blank ? 1 : 0, on ? 1 : 0, next ? 1 : 0, i ? 0 : 1, narrow ? 1 : 0].join(" ")} />
          <rect data-paper="" x={x} y={g.top} width={g.w} height={g.h} rx="3" fill={blank ? "#ded0b7" : open ? i ? "#fff9eb" : "#f4dfae" : "#d2bf9e"} stroke={on ? "#913e28" : next ? "#28584e" : "#5c4b3c"} strokeWidth={on || next ? 4 : 2} strokeDasharray={blank ? "5 5" : undefined} />
          <text x={x + g.w / 2} y={g.top + g.h * .58} textAnchor="middle" className={blank ? "is-quiet" : "is-strong"} style={{ fontSize: blank ? narrow ? 13 : 19 : narrow ? s.pad ? 14 : 20 : s.pad ? 24 : 34 }}>{blank ? "blank" : open ? sentence[i] : "?"}</text>
        </>;
        return i > 0 && !blank && (open || next) ? <Press key={i} label={open ? `Look at the guess for ${sentence[i]}` : "Uncover the next word"} pressed={open ? on : undefined} onPress={() => open ? set({ selected: i - 1 }) : uncover()}>{face}</Press> : <g key={i}>{face}</g>;
      })}
      <g data-tf={852} data-values={[g.x, at(cells - 1) + g.w, g.top + g.h, bed, valley.y + valley.h - (narrow ? 8 : 14), narrow ? 1 : 0].join(" ")} />
      <path data-paper="" d={`M${g.x} ${bed - (narrow ? 1.5 : 2.5)}H${at(cells - 1) + g.w}`} stroke="#5c4b3c" strokeWidth={narrow ? 3 : 5} />
      <text x={at(0) + (narrow ? 12 : 32)} y={bed + (narrow ? 20 : 30)} className="is-strong ls-halo">cost ↓</text>
      {done && live.mean !== null && <text x={at(0) + (narrow ? 12 : 32)} y={bed + live.mean * g.unit + (narrow ? 20 : 28)} className="is-strong ls-halo" style={{ fill: "#1f4a40" }}>average{narrow ? "" : ` ${f(live.mean)}`}{narrow && <tspan x={at(0) + 12} dy="17">{f(live.mean)}</tspan>}</text>}

      {s.seen > 0 && <g>
        <text x={bench.x + (narrow ? 8 : 16)} y={list.y - (narrow ? 13 : 62)} className="ls-halo"><tspan className="is-strong">{narrow ? "Its guess after" : "The model’s guess after"}</tspan>
          <tspan x={narrow ? undefined : bench.x + 16} dx={narrow ? 5 : 0} dy={narrow ? 0 : 28}>“{sentence.slice(0, selected + 1).join(" ")} …”</tspan></text>
        {rows.map((row, i) => { const y = list.y + i * list.row; return <g key={i}>
          <text x={list.x - 9} y={y + tall * .5 + (narrow ? 5 : 6)} textAnchor="end" className={i ? "ls-halo" : "is-strong ls-halo"}>{row.name}</text>
          <g data-tf={854} data-values={[list.x, y, list.w, tall, row.p, i ? 0 : 1].join(" ")} />
          <g data-paper=""><rect x={list.x} y={y} width={list.w} height={tall} fill="#e4d6bd" />
            <rect x={list.x} y={y} width={list.w * row.p} height={tall} fill={i ? "#8d9a86" : "#a44a34"} /></g>
          <text x={list.x + list.w + (narrow ? 18 : 22)} y={y + tall * .5 + (narrow ? 5 : 6)} className={i ? "ls-halo" : "is-strong ls-halo"}>{percent(row.p)}</text>
        </g>; })}
        <Handle x={list.x + list.w * chance} y={list.y + tall / 2} axis="x" label={`Chance the model gave ${word}`} text={percent(chance)} now={Math.round(chance * 100)} min={1} max={100}
          onDrag={to => set({ [keys[selected]]: (to.x - list.x) / list.w })} onStep={by => set({ [keys[selected]]: chance + by * .01 })}>
          <g data-tf={855} data-values={`${list.x + list.w * chance} ${narrow ? 9 : 13}`} />
          <circle data-paper="" r={narrow ? 9 : 13} fill="#fff9eb" stroke="#a44a34" strokeWidth="4" />
        </Handle>
      </g>}
    </Figure>
    <div className="ls-below">
      <button type="button" className={styles.main} disabled={done} onClick={uncover}>Uncover the next word</button>
      <Says><p>{!s.seen ? "The next word is covered. The model has to say how likely it thinks each word is before the word is uncovered."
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
