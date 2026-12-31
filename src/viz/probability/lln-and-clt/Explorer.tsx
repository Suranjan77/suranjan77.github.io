"use client";

import { Choices, Figure, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useView } from "@/viz/kit/useView";
import { normalCdf } from "@/viz/kit/math/stats";
import { maxRows, meanHistogram, meanSd, observation, rowMean } from "./experiment";
import { readView, sizes } from "./settings";

const say = (n: number, digits = 2) => String(Number(n.toFixed(digits))).replace("-", "−");
const BINS = 40;

export default function Explorer() {
  const narrow = useNarrow();
  const [view, set] = useView(readView);
  const rows = view["v.rows"], step = view["v.size"], size = sizes[step], wild = view["v.law"] === 1, bell = view["v.standard"] === 1 && !wild;
  const row = Math.min(view["v.row"], rows - 1), mine = rowMean(row, size, wild);
  const lo = wild ? -4 : 0, hi = 4, sd = meanSd(size);
  const means = Array.from({ length: rows }, (_, i) => rowMean(i, size, wild));
  const { bins, below, above } = meanHistogram(means, lo, hi, BINS);
  const place = Math.min(BINS - 1, Math.floor((mine - lo) / (hi - lo) * BINS)), out = mine < lo || mine > hi;

  const s = narrow ? { w: 360, h: 380, x: 14, wide: 332, line: 66, base: 326, tall: 178, dot: 8, mark: 13 } : { w: 1000, h: 440, x: 60, wide: 880, line: 74, base: 378, tall: 210, dot: 17, mark: 19 };
  const px = (v: number) => s.x + (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * s.wide;
  const cell = s.wide / BINS, dot = Math.min(s.dot, s.tall / Math.max(...bins));
  const waits = Array.from({ length: size }, (_, i) => observation(row, i, wild));
  const chance = (i: number) => { const at = lo + i * (hi - lo) / BINS; return normalCdf(at + (hi - lo) / BINS, 1, sd) - normalCdf(at, 1, sd); };
  // The chosen row's dot is put on top of its column, and a red pointer stands on it.
  const top = out ? 1 : bins[place];
  const x = out ? px(mine) : s.x + (place + .5) * cell, y = s.base - top * dot;
  const next = sizes[step + 1];

  return (
    <Lesson reset={() => set(readView(new URLSearchParams()))} ask={wild ? "Some clocks are wildly wrong now and then. The top line shows one row of their errors, and its average, in red, drops onto the pile." : "The top line shows one row of waiting times. Its average, in red, drops onto the pile below, together with the averages of other rows. Make the rows longer and watch the pile."}
      working={<>
        <p>Row {row + 1} holds {size} {wild ? "timing errors" : "waits"}, in minutes: {waits.slice(0, 16).map(w => say(w)).join(", ")}{size > 16 && ` and ${size - 16} more`}. They add up to {say(mine * size)}. Divided by {size}, that is {say(mine, 3)}.</p>
        {wild ? <p>These errors follow the Cauchy distribution. It has no true average for the rows to settle on, so a longer row is no safer than a short one.</p>
          : <><p>The same row while it grew: {sizes.slice(0, step + 1).map(n => `${n} → ${say(rowMean(row, n, false), 3)}`).join(", ")}. A single row can move away from 1 for a while. The pile as a whole gets narrower.</p>
          <p>The true average is 1 minute. The typical distance of a row&apos;s average from it is 1 ÷ √{size} = {say(sd, 3)} minutes, so four times as many waits halve the spread. That averages settle down is the law of large numbers. That the pile takes on a bell shape, though single waits are lopsided, is the central limit theorem.</p></>}
        {!wild && <p>Averages above 4 minutes would be counted at the right edge. There are {above} of them now.</p>}
      </>}>
      <Figure size={[s.w, s.h]} label={`Pile of ${rows} averages, one for each row of ${size}. Row ${row + 1} is at ${say(mine, 3)} minutes.`}>
        <g data-tf={590} data-values={[90, 0, 0, s.w, s.h, .34].join(" ")} />
        <g data-tf={423} data-values={[s.x, s.base, s.wide, s.tall, cell].join(" ")} />
        <text x={s.x} y={narrow ? 14 : 18} className="is-strong">row {row + 1}: {size} {size === 1 ? "reading" : "readings"}</text>
        <path d={`M${s.x} ${s.line}h${s.wide}`} stroke="#8a7a68" strokeWidth="2" />
        <g data-tf={424} data-values={[px(mine), s.line, narrow ? 1 : 0, x, y - s.mark - 4].join(" ")} />
        <g data-tf={420} data-values={[s.line, narrow ? 1 : 0, s.x, s.wide, ...waits.map(px)].join(" ")} />
        <g data-paper="">{waits.map((w, i) => <circle key={i} cx={px(w)} cy={s.line - (narrow ? 8 : 12) - (i % 3) * (narrow ? 5 : 7)} r={narrow ? 4 : 6.5} fill="#5f8f99" fillOpacity=".55" stroke="#244e57" strokeWidth="1.2" />)}</g>
        <path d={`M${px(mine)} ${s.line}l${narrow ? -8 : -11} ${narrow ? 14 : 19}h${narrow ? 16 : 22}Z`} fill="#a3432f" />
        <text x={px(mine) + (narrow ? 13 : 18)} y={s.line + (narrow ? 15 : 21)} className="is-strong" style={{ fill: "#8e3d2a", stroke: "#f5e5c1", strokeWidth: 4, paintOrder: "stroke" }}>{narrow ? say(mine) : `average ${say(mine)}`}</text>
        <g data-tf={425} data-values={[px(mine), s.line + 24, x, y - s.mark - 4].join(" ")} />
        <path data-paper="" d={`M${px(mine)} ${s.line + 24}L${x} ${y - s.mark - 4}`} stroke="#a3432f" strokeDasharray="3 7" strokeWidth="2" />

        {!wild && <rect x={px(1 - sd)} y={s.base - s.tall - (narrow ? 6 : 10)} width={px(1 + sd) - px(1 - sd)} height={s.tall + (narrow ? 6 : 10)} fill="#f0c668" fillOpacity=".38" />}
        <g data-tf={421} data-values={[s.x, s.base, cell, dot, out ? -1 : place, ...bins].join(" ")} />
        <g data-paper="">{bins.map((count, i) => Array.from({ length: count }, (_, k) => {
          const chosen = !out && i === place && k === count - 1;
          return <rect key={`${i}-${k}`} x={s.x + i * cell + (cell - Math.min(cell - 1, dot * 1.25)) / 2} y={s.base - (k + 1) * dot + .6} width={Math.min(cell - 1, dot * 1.25)} height={Math.max(1, dot - 1.4)} rx={dot * .35} fill={chosen ? "#a3432f" : "#25594e"} />;
        }))}</g>
        {bell && <polyline points={bins.flatMap((_, i) => { const h = s.base - rows * chance(i) * dot; return [`${s.x + i * cell},${h}`, `${s.x + (i + 1) * cell},${h}`]; }).join(" ")} fill="none" stroke="#b0721c" strokeWidth={narrow ? 3 : 4} />}
        <path d={`M${s.x} ${s.base}h${s.wide}`} stroke="#382e27" strokeWidth="3" />
        {(wild ? [-4, -2, 0, 2, 4] : [0, 1, 2, 3, 4]).map(n => <text key={n} x={px(n)} y={s.base + (narrow ? 20 : 27)} textAnchor="middle" className="is-quiet">{say(n)}</text>)}
        <text x={s.x + s.wide / 2} y={s.base + (narrow ? 40 : 50)} textAnchor="middle" className="is-quiet">{wild ? "average error of a row, in minutes" : "average wait of a row, in minutes"}</text>
        {wild && <><text x={s.x} y={s.base - s.tall * .6} className="is-strong">{below ? `← ${below} off the scale` : ""}</text><text x={s.x + s.wide} y={s.base - s.tall * .6} textAnchor="end" className="is-strong">{above ? `${above} off the scale →` : ""}</text></>}
        <g data-tf={422} data-values={[px(mine), s.line + 22, x, y - 2, s.mark].join(" ")} />
        <path data-paper="" className="ls-glide" style={{ transform: `translate(${x}px, ${y - 2}px)` }} d={`M0 0L${-s.mark * .58} ${-s.mark}H${s.mark * .58}Z`} fill="#a3432f" stroke="#efe3cb" strokeWidth="1.5" />
      </Figure>
      <div className="ls-below">
        <div className="ls-row">
          <button type="button" className="is-main" disabled={!next} onClick={() => set({ "v.size": step + 1 })}>{next ? `Make each row ${next} long` : "Rows are 64 long"}</button>
          <button type="button" onClick={() => set({ "v.row": (row + 1) % rows })}>Show the next row</button>
        </div>
        <Says>
          {wild ? <p>Longer rows do not help here. One huge error can still drag a whole average away, so <strong>the pile never settles</strong>.</p>
            : size === 1 ? <p>With one wait in each row, nothing is averaged. Short waits are common and long ones happen, so the pile is wide and lopsided.</p>
            : <p>Most rows of {size} give an average within <strong>{say(sd)} minutes</strong> of the true one, 1 minute. That is the gold band. {next ? `Rows of ${next} would halve it.`.replace("halve", next / size === 4 ? "halve" : "narrow") : "Long lucky and unlucky waits cancel out."}</p>}
        </Says>
      </div>
      <More>
        <Range label="How many rows" value={rows} min={16} max={maxRows} step={16} onChange={n => set({ "v.rows": n })} />
        {!wild && <button type="button" aria-pressed={bell} onClick={() => set({ "v.standard": 1 - view["v.standard"] })}>Compare with a bell curve</button>}
        <Choices label="What is being averaged" options={["Waiting times", "Errors that are sometimes huge"]} value={view["v.law"]} onChange={law => set({ "v.law": law, "v.standard": 0 })} />
        {step > 0 && <button type="button" onClick={() => set({ "v.size": step - 1 })}>Make the rows shorter</button>}
      </More>
    </Lesson>
  );
}
