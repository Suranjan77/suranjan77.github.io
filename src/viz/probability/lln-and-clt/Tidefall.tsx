"use client";

import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { useState } from "react";
import { Choices, Lesson, More, Press, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { normalCdf } from "@/viz/kit/math/stats";
import { maxRows, meanSd, rowMean } from "./experiment";
import { readView, sizes } from "./settings";
import { races, sample, type View } from "./tide";

const say = (n: number) => String(+n.toFixed(3)).replace("-", "−");
const tips = [
  { title: "A single wait", prompt: "Follow the single gold weight to the red bead.", observe: "One wait is its own average. The beads spread out, with many short waits on the left." },
  { title: "Sixteen at a time", prompt: "Look at the net around one minute.", observe: "The spread is now 0.25 minutes. Most row averages are close to one." },
  { title: "Four times as many", prompt: "Compare the net for 64 waits with the one for 16.", observe: "Its width halves. The averages gather more tightly around one minute." },
  { title: "A bell appears", prompt: "Compare the share caught with what a bell curve predicts.", observe: "The middle of a bell holds about 68% within one standard deviation. Even lopsided waits can have nearly bell-shaped averages." },
  { title: "Unreliable clocks", prompt: "Show the next few rows. Watch for pulls beyond the ends of the rail.", observe: "A huge error can dominate a long row. These Cauchy errors have no population mean." },
  { title: "More beads", prompt: "Look at the pile with twice as many rows of 16.", observe: "More rows fill in the shape. The net stays the same width because each row still has 16 waits." },
];

export default function Tidefall({ view, set }: { view: View; set: (patch: Partial<View>) => void }) {
  const narrow = useNarrow(), [run, release] = useState(false);
  const game = useGame("lln-and-clt", replay => races(replay).map(({ start, half, min, max, wins }, i) => {
    const { caught, size, rows } = sample(view, half);
    return {
      name: ["Gather", "Tighten", "One drop"][i], start: () => { release(false); set(start); },
      goal: [`Lengthen the rows to catch at least ${min} of 64 beads in the gold net.`, `The net is half as wide. Catch at least ${min}% of the beads. More rows or longer ones?`, `Catch ${min} to ${max} of 64 beads in one drop. Match the spread to the net, ${say(half)} min each side.`][i],
      won: wins(caught, run, rows), lost: i === 2 && run && !wins(caught, true) && `Caught ${caught}. With ${size === 1 ? "one wait" : `${size} waits`} per row, the spread is ${say(meanSd(size))} min. Try ${caught < min ? "longer" : "shorter"} rows.`,
      why: `Rows of ${size} give a spread of ${say(meanSd(size))} min. The net caught ${caught} of ${rows}. Four times the length halves the spread.`,
    };
  }));
  const free = game.at === null, last = game.at === 2, closed = last && !run, frozen = game.won || game.lost || (last && run);
  const { row, rows, size, step, wild, waits, means, half, caught } = sample(view, game.at === null ? undefined : races(game.replay)[game.at].half);
  const mine = means[row], next = sizes[step + 1], low = wild ? -4 : 0, pad = narrow ? 72 : 89;
  const bell = !wild && !!view["v.standard"], normal = normalCdf(1) - normalCdf(-1);
  const near = means.filter(x => Math.abs(x - 1) <= 2 * half).length;
  const out = means.filter(v => v > 2).length;
  const off = waits.filter(v => v < low || v > (wild ? 4 : 2)).length;
  const report = wild ? `${means.filter(v => v < -4).length} below −4 · ${means.filter(v => v > 4).length} above 4`
    : closed ? `Net from ${say(1 - half)} to ${say(1 + half)} min` : `${caught} of ${rows} caught · ${+(100 * caught / rows).toFixed(1)}%${out ? ` · ${out} above 2` : ""}`;
  return <Lesson game={game} tips={tips} reset={() => set(readView(new URLSearchParams()))}
    ask={wild ? "Each thread pulls towards a clock error. Show another row and follow the red bead." : "Each wait pulls the red slider. Lengthen the rows to see where their averages land."}
    working={<>
      <p>Each thread pulls in proportion to its sideways stretch. The pulls cancel at the average. Row {row + 1} has {size} readings in minutes, totalling {say(mine * size)}. Divide by {size} to get {say(mine)}.</p>
      <p>{waits.map(say).join(", ")}. Values beyond the ruler pull with their full strength. {wild ? "Their weights and beads sit at the nearest end." : "Waits and averages over two minutes go in the separate channel marked >2."}</p>
      <p>The same row as it grows · {sizes.slice(0, step + 1).map(n => n + " → " + say(rowMean(row, n, wild))).join(", ")}. One row can wander even when the whole pile narrows.</p>
      {wild ? <p>Cauchy errors have no finite population mean or standard deviation. The average of any number of these independent errors has the same distribution as a single error.</p>
        : <><p>Independent exponential waits have mean 1 minute and standard deviation 1 minute. The average settles towards 1 by the law of large numbers. Its standard deviation is 1 ÷ √{size} = {say(meanSd(size))} minutes.</p>
          <p>By the central limit theorem, the shape approaches a bell after centring and scaling. A standard bell puts {say(100 * normal)}% between −1 and 1. In free play the net spans one standard deviation either side of 1 minute.</p></>}
      <p>Each bead keeps its horizontal position. The white dashes in the bell comparison mark two spreads where they fit on the ruler. The slope shows crowding. Beads shrink together when the pile would reach the top.</p>
    </>}>
    <Scene lesson="lln-and-clt" onRest={game.rest} size={narrow ? [360, 510] : [1000, 510]}
      input={[+narrow, +wild, size, rows, row, half, +closed, +game.won, ...waits, ...means, +bell]}
      label={closed ? report : `Row ${row + 1} of ${rows} averages ${say(mine)} minutes over ${size} readings. ${report}.`}>
      {([slider, bead, rule, a, b, centre, spill], moving) => <>
        <text style={{ fontSize: narrow ? 15 : undefined }} x={centre.x} y={24} textAnchor="middle" className="is-strong">{closed ? "Choose a load" : `Row ${row + 1}`} · {size} {wild ? "errors" : size === 1 ? "wait" : "waits"}{!closed && off > 0 && ` · ${off} off scale`}</text>
        {free && <Press x={slider.x} y={slider.y} label="Drop the next row" onPress={() => set({ "v.row": (row + 1) % rows })}>
          <circle r={27} fill="transparent" /><text textAnchor="middle" y={5} className="is-strong" style={{ fontSize: narrow ? 15 : undefined, fill: "#fff" }}>↓</text>
        </Press>}
        {!closed && <text x={Math.max(pad, Math.min(centre.x * 2 - pad, slider.x))} y={slider.y + 41} textAnchor="middle" className="is-strong" style={{ fontSize: narrow ? 15 : undefined, fill: "#9a321f" }}>{say(mine)} min</text>}
        {!closed && !moving && <path d={`M${slider.x} ${slider.y + 50}L${bead.x} ${bead.y - 8}`} stroke="#9a321f" strokeWidth="1.7" strokeDasharray="4 5" />}
        {!wild && <path d={`M${a.x} ${a.y - 9}v10H${b.x}v-10`} stroke="#f9c64a" strokeWidth="2" fill="none" />}
        {(wild ? [-4, -2, 0, 2, 4] : [0, .5, 1, 1.5, 2]).map(n => <text key={n} x={rule.x + (n - low) * rule.v} y={rule.y} className="is-strong" textAnchor="middle" style={{ fontSize: narrow ? 15 : undefined, fill: "#fff6da" }}>{say(n)}{(wild ? n === 4 : n === 1) && " min"}</text>)}
        {!wild && <text x={spill.x} y={rule.y} className="is-strong" textAnchor="middle" style={{ fontSize: narrow ? 15 : undefined, fill: "#fff6da" }}>&gt;2</text>}
        <text style={{ fontSize: narrow ? 15 : undefined }} x={centre.x} y={500} className="is-strong" textAnchor="middle">{moving && !closed && !game.won ? "Dropping…" : report}</text>
      </>}
    </Scene>
    <div className="ls-below"><div className="ls-row">
      {game.won || game.lost ? <button type="button" onClick={game.leave}>Explore freely</button> : last ? <>{!frozen && sizes.map((n, i) => <button type="button" key={i} aria-pressed={step === i} onClick={() => set({ "v.size": i })}>{n}</button>)}
        <button type="button" className="is-main" disabled={frozen} onClick={() => release(true)}>Drop beads</button></>
        : <button type="button" className="is-main" disabled={!next || frozen} onClick={() => set({ "v.size": step + 1 })}>{next ? `Make each row ${next} long` : "Rows are 64 long"}</button>}
      {game.at === 1 && !frozen && <button type="button" disabled={rows === maxRows} onClick={() => set({ "v.rows": maxRows })}>{rows === maxRows ? "128 rows" : "Double the rows"}</button>}
      {free && <button type="button" onClick={() => set({ "v.row": (row + 1) % rows })}>Show the next row</button>}
    </div>
      <Says><p>{wild ? "Cauchy errors have no mean to settle on. End beads include averages beyond the ruler." : closed ? "About two thirds fit within one spread. Four times as many waits halve the spread." : bell ? `A bell predicts 68% in gold and 95% within two spreads. Here ${near} of ${rows} (${+(100 * near / rows).toFixed(1)}%) are within two.` : <>Spread · <strong>{say(meanSd(size))} min</strong>. {free ? "The net reaches this far either side of 1 minute. Tap the red slider for another row." : rows === 128 ? "Twice as many rows fill the pile. Longer rows narrow it." : `The net reaches ${say(half)} min either side of 1.`}</>}</p></Says>
    </div>
    {free && <More>
      <Range label="How many rows" value={rows} min={16} max={maxRows} step={16} onChange={n => set({ "v.rows": n })} />
      {!wild && <button type="button" aria-pressed={bell} onClick={() => set({ "v.standard": +!bell })}>Compare with a bell curve</button>}
      <Choices label="What is being averaged" options={["Waiting times", "Errors that are sometimes huge"]} value={+wild} onChange={law => set({ "v.law": law, "v.standard": 0 })} />
      <button type="button" disabled={!step} onClick={() => set({ "v.size": step - 1 })}>Make the rows shorter</button>
    </More>}
  </Lesson>;
}
