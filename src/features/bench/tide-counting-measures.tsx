"use client";

import { useTidefall } from "@/viz/kit/Tide";
import { doubled, type Run } from "./boxes";
import { growth, pairsOf } from "./model";

const number = (n: number) => n.toLocaleString("en-GB");

function Measure({ value, max, unit, space, before }: { value: number; max: number; unit?: number; space?: boolean; before?: number }) {
  const width = (v: number) => 100 * v / Math.max(1, max) + "%";
  return <span className="tc-rule" aria-hidden="true" data-space={space || undefined}>
    <i data-short={value > 0 && value < max / 100 || undefined} style={{ width: width(value) }} />
    {!!before && before !== value && <i data-before="" style={{ left: width(before) }} />}
    {unit && unit > 0 ? [1, 2, 3, 4].map(k => k * unit < max && <i key={k} style={{ left: width(k * unit) }} />) : null}
  </span>;
}

export function Trials({ runs, id }: { runs: Run[]; id: string }) {
  const pair = doubled(runs);
  const recent = runs.slice(-6);
  const rows = pair ?? recent;
  const others = pair ? recent.filter(r => !pair.some(p => p.n === r.n)).slice(-4) : [];
  const max = Math.max(1, ...rows.map(r => r.steps));
  return <figure className="tc-trials" aria-label={`Box ${id} step counts`}>
    {rows.length === 0 && <p>Give box {id} a pile of cards to measure its work.</p>}
    {rows.map((r, i) => <div key={i} data-pair={!!pair && i < 2 || undefined}>
      <span>{number(r.n)} {r.n === 1 ? "card" : "cards"}</span>
      <Measure value={r.steps} max={max} unit={pair?.[0].steps} />
      <b>{number(r.steps)} {r.steps === 1 ? "step" : "steps"}</b>
    </div>)}
    {pair && <figcaption>{pair[0].steps === pair[1].steps ? "The two lengths are equal." : pair[0].steps
      ? `Each division marks another ${number(pair[0].steps)} steps.`
      : "The first pile took no steps, so there is no ratio."}</figcaption>}
    {others.length > 0 && <p>Other runs {others.map(r => `· ${number(r.n)} ${r.n === 1 ? "card" : "cards"}, ${number(r.steps)} ${r.steps === 1 ? "step" : "steps"}`).join(" ")}</p>}
  </figure>;
}

export function GrowthMeasures({ rows, set }: { rows: Run[]; set?: Run[] }) {
  const max = Math.max(...rows.concat(set ?? []).map(r => r.steps));
  const before = rows.at(-2), last = rows.at(-1);
  return <div className="tc-growth">
    {rows.map((r, i) => <div key={r.n}>
      <strong>{number(r.n)} cards</strong>
      {(set ? [rows, set] : [rows]).map((series, j) => {
        const value = series[i].steps, previous = series[i - 1]?.steps;
        return <div key={j}>
          <span>{set && (j ? "Set " : "List ")}{number(value)} steps</span>
          <b>{previous > 0 ? `× ${(value / previous).toFixed(1)}` : ""}</b>
          <Measure value={value} max={max} space={j === 1} />
        </div>;
      })}
    </div>)}
    {!set && before && before.steps > 0 && last && <p>{growth(last.steps / before.steps).text}</p>}
  </div>;
}

export function TillMeasure({ value, unit, before }: { value: number; unit: string; before: number }) {
  const tide = useTidefall(), space = unit === "extra places";
  return <>
    {value ? <>about <strong>{number(Math.round(value))}</strong> {unit}</> : <><strong>no</strong> {unit}</>}
    {tide && <>
      <Measure value={value} max={space ? 40000 : pairsOf(20000)} before={before} space={space} />
      {before !== value && <small>At 5,000 codes · {number(Math.round(before))} {unit}</small>}
    </>}
  </>;
}
