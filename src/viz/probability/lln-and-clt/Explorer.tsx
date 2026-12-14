"use client";

import { useMemo } from "react";
import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { normalCdf } from "@/viz/kit/math/stats";
import { maxRows, meanHistogram, meanSd, observation, rowMean } from "./experiment";

const sizes = [1, 4, 16, 32, 64];
const spec = { size: [2, 0, 4, 1], rows: [64, 16, maxRows, 16], row: [0, 0, maxRows - 1, 1], law: [0, 0, 1, 1], standard: [0, 0, 1, 1] } as const;
const f = (v: number) => Number(v.toFixed(3));

export default function Explorer() {
  const { state, set, reset } = useExperiment(spec, [{ size: 0 }, {}, { size: 4 }, { standard: 1 }, { law: 1 }, { rows: 128 }]);
  const size = sizes[state.size];
  const cauchy = !!state.law;
  const standard = !!state.standard && !cauchy;
  const row = Math.min(state.row, state.rows - 1);
  const sd = meanSd(size);
  const toUnits = (v: number) => standard ? (v - 1) / sd : v;
  const avg = rowMean(row, size, cauchy);
  const mean = toUnits(avg);
  const lo = standard ? -4 : cauchy ? -4 : 0;
  const hi = standard || cauchy ? 4 : 3;
  const toX = (v: number) => 46 + 337 * (v - lo) / (hi - lo);
  const { bins, below, above } = useMemo(() => {
    const scale = (v: number) => (standard ? (v - 1) / sd : v);
    const means = Array.from({ length: state.rows }, (_, i) => scale(rowMean(i, size, cauchy)));
    return meanHistogram(means, lo, hi, 16);
  }, [state.rows, size, cauchy, standard, sd, lo, hi]);
  const parentPoints = useMemo(
    () =>
      Array.from({ length: 81 }, (_, i) => {
        const p = (cauchy ? -4 : 0) + (i / 80) * (cauchy ? 8 : 4);
        const py = 83 - 37 * (cauchy ? 1 / (Math.PI * (1 + p * p)) : p < 0 ? 0 : Math.exp(-p));
        return `${46 + (i / 80) * 337},${py}`;
      }).join(" "),
    [cauchy],
  );
  const sequence = useMemo(() => Array.from({ length: size }, (_, i) => observation(row, i, cauchy)), [row, size, cauchy]);
  const marks = [mean, ...sizes.slice(0, state.size).map((count) => toUnits(rowMean(row, count, cauchy)))];
  const span = cauchy ? null : [toUnits(1 - sd), toUnits(1 + sd)];
  const fitBins = bins.map((_, i) => normalCdf(-4 + (i + 1) * 0.5) - normalCdf(-4 + i * 0.5));
  const parentX = (v: number) => 46 + 337 * Math.max(0, Math.min(1, cauchy ? (v + 4) / 8 : v / 4));
  const meanInView = mean >= lo && mean <= hi;

  return (
    <Notebook question="What changes when you add draws to each row, and when you add more rows?" reset={reset}
      controls={<>
        <Choices label="Draws in each row" options={sizes.map(String)} value={state.size} onChange={(next) => set({ size: next })} />
        <div className="nb-row">
          <button disabled={state.size === sizes.length - 1} onClick={() => set({ size: state.size + 1 })}>Add draws to each row</button>
          <button disabled={state.rows >= maxRows} onClick={() => set({ rows: state.rows + 16 })}>Add 16 rows</button>
        </div>
        <Range label="Track this row" value={row} min={0} max={state.rows - 1} step={1} onChange={(next) => set({ row: next })} format={(index) => String(index + 1)} />
        <Choices label="Parent distribution" options={["Exponential", "Cauchy"]} value={state.law} onChange={(law) => set({ law, standard: 0 })} />
        {!cauchy && <Choices label="Axis" options={["Raw means", "Standardised"]} value={state.standard} onChange={(next) => set({ standard: next })} />}
        <details><summary>Read this row’s observations</summary><p>{sequence.map(f).join(", ")}</p></details>
      </>}
      reading={<p>{state.rows} rows × {size} draws. Row {row + 1} deposits one mean {f(avg)}{standard ? ` at z = ${f(mean)}` : ""}. {cauchy ? "The parent Cauchy distribution has no population mean or standard deviation." : `The theoretical mean is 1 and the raw standard deviation is ${f(sd)}.`} Outside the display are {below} below and {above} above.</p>}
      working={<p>The law of large numbers concerns one sample mean as its row grows. For finite variance the central limit theorem concerns the distribution of standardised means across rows. Exponential(1) gives E[X̄] = 1 and SD(X̄) = 1/√n. The histogram counts one mean per row and divides each bin count by the total row count, including overflow.</p>}>
      <svg viewBox="0 0 410 321" role="img" aria-label="Parent distribution and selected row marks at top. A lower histogram collects one mean per row with a ring for the selected row and a theoretical spread bracket.">
        <text x="21" y="21" fontSize="16">Parent density · raw observations</text>
        <polyline points={parentPoints} fill="none" stroke="#382e27" strokeWidth="2.3" />
        <path d="M46 83H383" stroke="#a59482" />
        <text x="21" y="108" fontSize="16">Row {row + 1} · {size} draws</text>
        {sequence.map((v, i) => <circle key={i} cx={parentX(v)} cy={124 + (i % 4) * 4} r="2.6" fill={i >= (sizes[state.size - 1] ?? 0) ? "#9f3e2b" : "#66574c"} />)}
        {meanInView && <path d={`M${parentX(avg)} 144v6L${toX(mean)} 158`} fill="none" stroke="#9f3e2b" strokeDasharray="3 3" />}
        <path d={`M${parentX(avg)-5} 144h10l-5-6Z`} fill="#9f3e2b" />
        <text x="21" y="169" fontSize="16">Distribution of {standard ? "standardised means" : "row means"}</text>
        <path d="M46 268H383 M46 177V268" stroke="#a59482" />
        <text x="42" y="187" fontSize="13" textAnchor="end">100%</text>
        {bins.map((v, i) => <rect key={i} x={46 + i * 337 / 16} y={268 - 90 * v / state.rows} width={337 / 16 - 1} height={90 * v / state.rows} fill="#668b7c" />)}
        {standard && <>
          <polyline points={fitBins.flatMap((v, i) => {
            const left = 46 + i * 337 / 16;
            return [`${left},${268-90*v}`, `${left+337/16},${268-90*v}`];
          }).join(" ")} fill="none" stroke="#382e27" strokeWidth="1.8" strokeDasharray="4 3" />
          <text x="380" y="208" fontSize="15" textAnchor="end">– – Normal limit</text>
        </>}
        {span && <path d={`M${toX(span[0])} 216v-7H${toX(span[1])}v7`} fill="none" stroke="#382e27" strokeWidth="2" />}
        {marks.slice(1).filter((v) => v >= lo && v <= hi).map((v, i) => <line key={i} x1={toX(v)} x2={toX(v)} y1={275 + i*3} y2={284 + i*3} stroke="#aa6c54" />)}
        {meanInView && <circle cx={toX(mean)} cy="268" r="6" fill="#f3eadb" stroke="#9f3e2b" strokeWidth="3" />}
        <text x="46" y="303" fontSize="15" textAnchor="middle">{lo}</text>
        <text x="383" y="303" fontSize="15" textAnchor="middle">{hi}</text>
        <text x="213" y="312" fontSize="15" textAnchor="middle" fill="#9f3e2b">{mean < lo || mean > hi ? "Tracked mean outside axis" : "○ Tracked mean"}</text>
      </svg>
    </Notebook>
  );
}
