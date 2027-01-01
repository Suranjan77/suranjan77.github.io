"use client";

import { Carry } from "./tide-arrays-ledger";
import { useTidefall } from "@/viz/kit/Tide";
import { useState, type PointerEvent } from "react";
import { growth, growthTrial, INITIAL_CAPACITY, type GrowthRule } from "./array-growth";
import styles from "./array-growth.module.css";
import { NameIt, number } from "./parts";
import type { ChangeOf } from "./store";

const POINTS = [250, 500, 750, 1_000];
const ENDPOINTS = [1_000, 100_000];
const RULES = ["+16", "+1000", "×2", "×3"] as const satisfies readonly GrowthRule[];
type TrialRule = typeof RULES[number];

export type GrowthWork = {
  carrying: Record<number, number>;
  carryingRevealed: boolean;
  growthTrials: TrialRule[];
  growthRule: TrialRule | null;
};

export const freshGrowth = (): GrowthWork => ({ carrying: {}, carryingRevealed: false, growthTrials: [], growthRule: null });

const ruleLabel = (rule: TrialRule) => rule === "+1000" ? "+1,000" : rule;
const average = (copies: number, n: number) => number(Math.round(1_000 * copies / n) / 1_000);
const percent = (empty: number, capacity: number) => number(Math.round(1_000 * empty / capacity) / 10);

export function growthText(work: GrowthWork): string[] {
  const predictions = POINTS.flatMap((n) => work.carrying[n] === undefined ? [] : [
    `${number(n)} appends: predicted ${number(work.carrying[n])} copies${work.carryingRevealed ? `, actual ${number(growth(n, "+16").copies)}` : ""}`,
  ]);
  return [
    ...(predictions.length ? ["Draw the carrying", ...predictions] : []),
    ...(work.growthTrials.length ? ["Choose the rule", ...work.growthTrials.flatMap((rule) => ENDPOINTS.map((n) => {
      const result = growthTrial(n, rule);
      return `${ruleLabel(rule)}, ${number(n)} appends: ${number(result.copies)} copies, ${number(result.capacity)} slots (${number(result.empty)} empty)`;
    }))] : []),
  ];
}

type Props = { work: GrowthWork; change: ChangeOf<GrowthWork> };

const CHART = { width: 364, height: 223, left: 51, right: 344, top: 23, bottom: 187, maxCopies: 40_000 };
const x = (appends: number) => CHART.left + appends / 1_000 * (CHART.right - CHART.left);
const y = (copies: number) => CHART.bottom - copies / CHART.maxCopies * (CHART.bottom - CHART.top);

const stair = (() => {
  let path = `M${x(0)},${y(0)}`;
  for (let capacity = INITIAL_CAPACITY; capacity < 1_000; capacity += 16) {
    const append = capacity + 1;
    path += ` H${x(append)} V${y(growth(append, "+16").copies)}`;
  }
  return `${path} H${x(1_000)}`;
})();

export function DrawCarrying({ work, change }: Props) {
  const tide = useTidefall();
  const [cursor,inspect] = useState(33);
  const plotted = POINTS.flatMap((n) => work.carrying[n] === undefined ? [] : [{ n, copies: work.carrying[n] }]);
  const revealed = work.carryingRevealed;
  const lastPlotted = plotted.at(-1);
  const actual = lastPlotted && growth(lastPlotted.n, "+16").copies;

  function setPoint(n: number, copies: number | null) {
    change((old) => {
      const carrying = { ...old.carrying };
      if (copies === null) delete carrying[n];
      else carrying[n] = Math.max(0, Math.min(CHART.maxCopies, Math.round(copies)));
      return { carrying };
    });
  }

  function place(event: PointerEvent<SVGRectElement>) {
    if (revealed || event.button !== 0) return;
    const plot = event.currentTarget.getBoundingClientRect();
    const appends = (event.clientX - plot.left) / plot.width * 1_000;
    const copies = (1 - (event.clientY - plot.top) / plot.height) * CHART.maxCopies;
    const n = POINTS[Math.max(0, Math.round(appends / 250) - 1)];
    if (n !== undefined) setPoint(n, Math.round(copies / 100) * 100);
  }

  return <>
    <header className="bn-job">
      <h2>Copying costs in blocks of 16</h2>
      <p>An append adds one item at the end. Append 17 copies the 16 items already stored. Append 33 copies 32 more, bringing the running total to 48.</p>
    </header>
    <p className={styles.drawGuide}>{revealed
      ? "The line stays flat while items fit. It jumps at each resize, and each jump gets taller because there are more old items to copy."
      : "Estimate how those copies add up. Tap at a marked number of appends or type an estimate beside the graph to place a point."}</p>
    <div className={styles.drawLayout}>
      <figure className={styles.figure}>
        <svg viewBox={`0 0 ${CHART.width} ${CHART.height}`} className={styles.plot} aria-hidden="true">
          <text x={CHART.left} y={15}>Total items copied</text>
          {[0, 10_000, 20_000, 30_000, 40_000].map((copies) => <g key={copies}>
            <text x={CHART.left - 6} y={y(copies) + 4} textAnchor="end">{number(copies)}</text>
            <path className={styles.gridLine} d={`M${CHART.left},${y(copies)} H${CHART.right}`} />
          </g>)}
          {POINTS.map((n) => <g key={n}>
            <path className={styles.gridLine} d={`M${x(n)},${CHART.top} V${CHART.bottom}`} />
            <text x={x(n)} y={CHART.bottom + 15} textAnchor="middle">{number(n)}</text>
          </g>)}
          <path className={styles.axis} d={`M${CHART.left},${CHART.top} V${CHART.bottom} H${CHART.right}`} />
          <text x={CHART.left} y={CHART.bottom + 15} textAnchor="middle">0</text>
          <text x={CHART.right} y={CHART.height - 4} textAnchor="end">Appends</text>
          {plotted.length > 0 && <polyline className={styles.prediction} points={[[x(0), y(0)].join(","), ...plotted.map((point) => `${x(point.n)},${y(point.copies)}`)].join(" ")} />}
          {revealed && <path className={styles.stair} d={stair} />}
          {tide && revealed && <circle fill="#efaf32" stroke="#503215" r={5} cx={x(cursor)} cy={y(growth(cursor,"+16").copies)} />}
          {plotted.map((point) => <circle key={point.n} className={styles.point} cx={x(point.n)} cy={y(point.copies)} r={3.5} />)}
          {!revealed && <rect className={styles.plotTarget} x={CHART.left} y={CHART.top} width={CHART.right - CHART.left} height={CHART.bottom - CHART.top} onPointerUp={place} />}
        </svg>
        <figcaption className={styles.plotCaption}>
          <span><i className={styles.handSample} aria-hidden="true" /> Your sketch</span>
          {revealed && <span><i className={styles.realSample} aria-hidden="true" /> Actual copies</span>}
        </figcaption>
        {tide && revealed && <Carry rule="+16" max={1000} at={cursor} onChange={inspect} />}
      </figure>
      <div>
        {revealed ? <table className={styles.checkpoints}>
          <thead><tr><th scope="col">Appends</th><th scope="col">Your sketch</th><th scope="col">Actual</th></tr></thead>
          <tbody>{POINTS.map((n) => <tr key={n}>
            <th scope="row">{number(n)}</th>
            <td>{work.carrying[n] === undefined ? "—" : number(work.carrying[n])}</td>
            <td>{number(growth(n, "+16").copies)}</td>
          </tr>)}</tbody>
        </table> : <fieldset className={styles.guesses}>
          <legend>Predicted copies (0–40,000)</legend>
          {POINTS.map((n) => <label key={n}>
            <span>{number(n)} appends</span>
            <input
              type="number" min={0} max={CHART.maxCopies} step={1} inputMode="numeric"
              value={work.carrying[n] ?? ""}
              onChange={(event) => {
                const value = event.currentTarget.valueAsNumber;
                setPoint(n, Number.isFinite(value) ? value : null);
              }}
            />
          </label>)}
        </fieldset>}
        <p className={styles.sketchStatus} aria-live="polite">{revealed && lastPlotted && actual !== undefined
          ? <>At {number(lastPlotted.n)} appends, your estimate {actual === lastPlotted.copies
            ? "matches the actual count."
            : <>is {number(Math.abs(actual - lastPlotted.copies))} copies {lastPlotted.copies < actual ? "below" : "above"} the actual count.</>}</>
          : lastPlotted ? "Show actual copies to compare your sketch with the total after each append." : "Add a point to compare your estimate with the actual copies."}</p>
        <div className="bn-controls">
          <button className="bk-btn is-small" type="button" disabled={!plotted.length} onClick={() => change({ carryingRevealed: !revealed })}>{revealed ? "Revise sketch" : "Show actual copies"}</button>
          {plotted.length > 0 && <button className="bk-btn is-small" type="button" onClick={() => change({ carrying: {}, carryingRevealed: false })}>Clear sketch</button>}
        </div>
      </div>
    </div>
  </>;
}

function BudgetResult({ n, rule, title = `${number(n)} appends` }: { n: number; rule: TrialRule; title?: string }) {
  const { copies, capacity, empty, withinCopies, withinSpace } = growthTrial(n, rule);
  return <section className={styles.budgetResult} aria-label={title}>
    <h3>{title}</h3>
    <div className={styles.measure}>
      <div className={styles.measureTitle}><b>{average(copies, n)} copies per append</b><span data-over={!withinCopies || undefined}>{withinCopies ? "Within limit" : "Over limit"}</span></div>
      <div className={styles.track} aria-hidden="true">
        <i className={styles.copyFill} style={{ width: `${100 * Math.min(copies / (4 * n), 1)}%` }} data-over={!withinCopies || undefined} />
        {copies >= 4 * n && <i className={styles.overflow}>›</i>}
      </div>
      <p className={styles.measureNote}>{number(copies)} copies in total <span>Limit &lt; 2 per append</span></p>
    </div>
    <div className={styles.measure}>
      <div className={styles.measureTitle}><b>{number(capacity)} slots</b><span data-over={!withinSpace || undefined}>{withinSpace ? "Within limit" : "Over limit"}</span></div>
      <div className={`${styles.track} ${styles.capacityTrack}`} aria-hidden="true">
        <i className={styles.usedFill} style={{ width: `${100 * n / capacity}%` }} />
      </div>
      <p className={styles.measureNote}>{number(empty)} empty ({percent(empty, capacity)}%) <span>Limit ≤ half empty</span></p>
    </div>
  </section>;
}

export function ChooseRule({ work, change }: Props) {
  const tide = useTidefall();
  const rule = work.growthRule;
  const fits = rule && ENDPOINTS.every((n) => {
    const result = growthTrial(n, rule);
    return result.withinCopies && result.withinSpace;
  });

  return <>
    <header className="bn-job">
      <h2>Balancing copies and empty slots</h2>
      <p>Start with 16 slots. Test how to grow a full block while keeping the average under 2 copies per append and at most half the slots empty, at both 1,000 and 100,000 items.</p>
    </header>
    <p className={styles.ruleGuide}>Pick a rule at a time. +16 and +1,000 add a fixed number of slots. ×2 and ×3 multiply the block’s current size.</p>
    <div className={`bn-sizes ${styles.ruleChoices}`} role="group" aria-label="Growth rule when the block fills">
      {RULES.map((pick) => <button type="button" key={pick} aria-pressed={rule === pick} onClick={() => change((old) => ({
        growthRule: pick,
        growthTrials: old.growthTrials.includes(pick) ? old.growthTrials : [...old.growthTrials, pick],
      }))}>{ruleLabel(pick)}</button>)}
    </div>
    {rule && <div className={styles.budgetPanel}>
      <p className={styles.budgetStatus} role="status">{ruleLabel(rule)} {fits
        ? "fits both budgets at the two tested sizes."
        : "exceeds a budget. Check which measure goes over and at what size."}</p>
      <p className={styles.ruleGuide}>Copies per append spreads the total copy work over all appends. Empty slots show what storage remains unused at that size.</p>
      <div className={styles.budgetLayout}>
        {ENDPOINTS.map((n) => <BudgetResult key={n} n={n} rule={rule} />)}
      </div>
      {tide && <NameIt title="Inspect a single append"><Carry key={rule} rule={rule} max={100000} /></NameIt>}
      {work.growthTrials.length > 1 && <table className={styles.comparison}>
        <caption>Compare tried rules</caption>
        <thead><tr><th scope="col">Rule</th>{ENDPOINTS.map((n) => <th key={n} scope="col">{number(n)} appends</th>)}</tr></thead>
        <tbody>{RULES.filter((pick) => work.growthTrials.includes(pick)).map((pick) => <tr key={pick}>
          <th scope="row">{ruleLabel(pick)}</th>
          {ENDPOINTS.map((n) => {
            const trial = growthTrial(n, pick);
            return <td key={n}>{average(trial.copies, n)} copies/append<br />{percent(trial.empty, trial.capacity)}% empty</td>;
          })}
        </tr>)}</tbody>
      </table>}
      {work.growthTrials.includes("×2") && work.growthTrials.includes("×3") && <div className={styles.transfer}>
        <p>Both multiplying rules passed at 1,000 and 100,000. Test 1,297 to see what happens to free space just after tripling grows the block.</p>
        <NameIt title="Compare at 1,297">
          <div className={styles.budgetLayout}>
            {(["×2", "×3"] as const).map(factor => <BudgetResult key={factor}
              n={1_297} rule={factor} title={`${factor} at 1,297 appends`} />)}
          </div>
          <p>Append 1,297 filled the new triple-sized block to just over one third. More than half its slots were empty, so it failed the space limit here. The doubled block still had room and met both limits.</p>
        </NameIt>
      </div>}
    </div>}
  </>;
}
