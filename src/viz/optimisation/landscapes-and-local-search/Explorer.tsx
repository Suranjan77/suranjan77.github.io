"use client";

import { useId } from "react";
import { Choices, Figure, Lesson, More, Press, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { probeBudget, probeCases, replayProbes, type ProbeAction } from "./model";
import styles from "./fog.module.css";

const logKeys = ["a01", "a02", "a03", "a04", "a05", "a06", "a07", "a08", "a09", "a10", "a11", "a12", "a13", "a14", "a15", "a16"] as const;
const codeBounds = [0, 0, 32, 1] as const;
const logBounds = Object.fromEntries(logKeys.map(key => [key, codeBounds])) as Record<typeof logKeys[number], typeof codeBounds>;
// `restart` is kept for old links. A far cell in the picture does its work now.
const spec = { ...logBounds, caseId: [0, 0, 2, 1], reach: [0, 0, 1, 1], show: [0, 0, 1, 1], restart: [0, 0, 11, 1] } as const;
const presets = [{}, { a01: 2, a02: 4 }, { caseId: 2 }, { caseId: 1, reach: 1 }];
const emptyLog = Object.fromEntries(logKeys.map(key => [key, 0]));
const nameOf = (cell: number) => String.fromCharCode(65 + cell);
function decode(value: number): ProbeAction {
  if (value === 32) return { type: "move" };
  return value >= 17 ? { type: "restart", cell: value - 17 } : { type: "probe", cell: value - 1 };
}
const listed = (words: string[]) => words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;

/** A bank of fog with a lumpy top, `w` wide, standing on the baseline. */
function Fog({ x, base, w, h }: { x: number; base: number; w: number; h: number }) {
  const lump = w / 3, r = lump / 1.7;
  return <path d={`M${x} ${base}V${base - h}${`a${lump / 2} ${r / 1.6} 0 0 1 ${lump} 0`.repeat(3)}V${base}Z`} fill="#a9b9b6" stroke="#a9b9b6" strokeWidth="2.5" />;
}

export default function Explorer() {
  const glow = useId();
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const grid = probeCases[state.caseId];
  const history = logKeys.filter(key => state[key] > 0);
  const map = replayProbes(grid, history.map(key => decode(state[key])), state.reach + 1);
  const free = logKeys.filter(key => state[key] === 0);
  const here = map.current, height = grid.costs[here];
  const lit = (cell: number) => map.evaluated.includes(cell);
  const looksLeft = probeBudget - map.evaluated.length;
  const shown = Boolean(state.show);
  const lowest = Math.min(...grid.costs);
  const write = (codes: number[]) => set(Object.fromEntries(codes.slice(0, free.length).map((code, i) => [free[i], code])));
  const begin = (patch: Partial<typeof state>) => set({ ...emptyLog, show: 0, ...patch });

  // One row of ground, or three rows one behind the other for the grid.
  const columns = grid.width, rows = grid.costs.length / columns;
  const wide = narrow ? 360 : 1000, edge = narrow ? 4 : 10;
  const lane = rows > 1 ? (narrow ? 112 : 132) : narrow ? 270 : 392;
  const high = lane * rows + (rows > 1 ? 26 : 0);
  const unit = rows > 1 ? (narrow ? 9 : 12) : narrow ? 28 : 46;
  const foot = rows > 1 ? 30 : narrow ? 40 : 56;
  const w = (wide - 2 * edge) / columns;
  const size = rows > 1 ? (narrow ? 40 : 54) : narrow ? 58 : 92;
  const place = (cell: number) => ({
    x: edge + cell % columns * w,
    base: high - (rows - 1 - Math.floor(cell / columns)) * lane,
    top: high - (rows - 1 - Math.floor(cell / columns)) * lane - foot - grid.costs[cell] * unit,
  });
  const stand = place(here);

  function press(cell: number) {
    if (cell === here || !free.length) return;
    if (map.legal.includes(cell)) {
      if (!lit(cell)) { if (looksLeft) write([cell + 1]); }
      else if (!map.unexplored.length && map.best === cell) write([32]);
    } else if (lit(cell) || looksLeft) write([cell + 17]);
  }
  const does = (cell: number) => cell === here ? "the lantern is here" : !map.legal.includes(cell) ? "start again here"
    : !lit(cell) ? "light it up" : map.best === cell && !map.unexplored.length ? "walk here" : "already lit";

  const beside = map.legal.filter(lit).map(cell => `${nameOf(cell)} is ${grid.costs[cell]}`);
  const step = map.unexplored.length > 0
    ? <button type="button" className={styles.main} disabled={!free.length || !looksLeft} onClick={() => write(map.unexplored.slice(0, looksLeft).map(cell => cell + 1))}>Look next door</button>
    : map.best !== null
      ? <button type="button" className={styles.main} disabled={!free.length} onClick={() => write([32])}>Walk down to {nameOf(map.best)}</button>
      : <button type="button" className={styles.main} disabled>None is lower</button>;

  return <Lesson reset={reset}
    ask="Find the lowest ground in the fog. The lantern marks where you stand, and it shows only the places beside you. Press one of the dashed places to light it up."
    working={<>
      <p>The rule: light every cell you could step to, then step to the lowest one, but only if it is lower than here. If none is lower, stop. Equal heights go to the earlier letter.</p>
      <p>Each cell costs one look the first time and is free after that. You have {probeBudget} looks, and the starting cell uses one. Starting again on a cell that is already lit is free. Lifting the fog shows the other heights, but the rule does not use them.</p>
      <p>Looked at, in order: {map.evaluated.map(cell => `${nameOf(cell)} = ${grid.costs[cell]}`).join(", ")}. Route: {map.moves.map((move, i) => `${i ? move.restarted ? ", started again at " : " → " : ""}${nameOf(move.cell)}`).join("")}. Lowest seen so far: {nameOf(map.bestMeasured)}, at {grid.costs[map.bestMeasured]}.</p>
    </>}>
    <Figure size={[wide, high]} label={`Foggy ground, ${grid.costs.length} cells. The lantern is on ${nameOf(here)}. Lit so far: ${map.evaluated.map(cell => `${nameOf(cell)} at height ${grid.costs[cell]}`).join(", ")}.`}>
      <defs>
        <radialGradient id={glow}><stop stopColor="#ffd774" stopOpacity=".8" /><stop offset=".55" stopColor="#ffcf63" stopOpacity=".26" /><stop offset="1" stopColor="#ffcf63" stopOpacity="0" /></radialGradient>
        <linearGradient id={glow + "sky"} x2="0" y2="1"><stop stopColor="#21373f" /><stop offset="1" stopColor="#48635f" /></linearGradient>
        <filter id={glow + "mist"} x="-24%" y="-25%" width="148%" height="142%">
          <feGaussianBlur stdDeviation={narrow ? 6 : 10} />
        </filter>
        <clipPath id={glow + "clip"}><rect width={wide} height={high} rx="4" /></clipPath>
      </defs>
      <g data-tf={454} data-values={[wide, high, state.show, map.evaluated.length / grid.costs.length].join(" ")} />
      <rect data-paper="" width={wide} height={high} rx="4" fill={`url(#${glow}sky)`} />
      <g clipPath={`url(#${glow}clip)`}>
        {grid.costs.map((cost, cell) => {
          const { x, base, top } = place(cell);
          const near = map.legal.includes(cell), seen = lit(cell);
          return <Press key={cell} label={`${nameOf(cell)}, ${seen || shown ? `height ${cost}` : "in fog"}: ${does(cell)}`} onPress={() => press(cell)}>
            <rect x={x} y={Math.max(0, base - lane)} width={w} height={lane} fill="transparent" />
            <g data-tf={450} data-values={[x + 1, base, w - 2, rows > 1 ? lane * .52 : lane * .62, seen || shown ? top : base, seen ? 2 : shown ? 1 : 0, Number(near)].join(" ")} />
            <g data-tf={453} filter={`url(#${glow}mist)`} data-values={[x + 1, base, w - 2, rows > 1 ? lane * .52 : lane * .62, 0, seen || shown ? 1 : 0].join(" ")} />
            <g data-paper="">{seen || shown ? <g opacity={seen ? 1 : .82}>
              <rect x={x + 1} y={top} width={w - 2} height={base - top} fill={seen ? "#8a6a45" : "#5c6a5f"} />
              <rect x={x + 1} y={top} width={w - 2} height={rows > 1 ? 7 : 12} fill={seen ? "#a9bf68" : "#83947d"} />
              {!seen && <rect x={x + 3} y={top + 2} width={w - 6} height={base - top - 4} fill="none" stroke="#dfe8e0" strokeWidth="1.5" strokeDasharray="6 5" />}
            </g> : <Fog x={x + 1} base={base} w={w - 2} h={rows > 1 ? lane * .52 : lane * .62} />}</g>
            {near && !seen && !shown && <rect x={x + 5} y={base - (rows > 1 ? lane * .52 : lane * .62) + 5} width={w - 10} height={(rows > 1 ? lane * .52 : lane * .62) - 10} rx="6" fill="none" stroke="#7a5310" strokeWidth="2.5" strokeDasharray="8 6" />}
            <text x={x + w / 2} y={base - (rows > 1 ? 10 : narrow ? 14 : 20)} textAnchor="middle" className="is-strong" style={{ fill: seen || shown ? "#fffaf0" : "#20353a", fontSize: rows > 1 ? undefined : narrow ? 17 : 26 }}>
              {nameOf(cell)}: {seen || shown ? cost : "?"}</text>
          </Press>;
        })}
        <g data-tf={451} data-values={[stand.x + w / 2, stand.top, size / 64, w * (state.reach + 1.35), Math.min(lane * .7, w * 1.1)].join(" ")} />
        <g data-paper="" className="ls-glide" style={{ transform: `translate(${stand.x + w / 2}px, ${stand.top}px)`, pointerEvents: "none" }}>
          <ellipse cy={-size * .2} rx={w * (state.reach + 1.35)} ry={Math.min(lane * .7, w * 1.1)} fill={`url(#${glow})`} />
          <g transform={`scale(${size / 64}) translate(0 -15)`}>
            <path d="M-8-15a8 9 0 0 1 16 0" fill="none" stroke="#f4dfae" strokeWidth="3" />
            <rect x="-11" y="-15" width="22" height="26" rx="3" fill="#ffe08a" stroke="#4a3517" strokeWidth="3" /><path d="M0 7q-6-4 0-14 6 10 0 14Z" fill="#e2682a" /><path d="M-13 12h26" stroke="#4a3517" strokeWidth="5" />
          </g>
        </g>
      </g>
      <text x={wide - 12} y={narrow ? 21 : 30} textAnchor="end" style={{ fill: "#fffaf0", pointerEvents: "none" }}>{map.evaluated.length} of {probeBudget} looks used</text>
    </Figure>
    <div className="ls-below">
      <div className="ls-row">
        {step}
        <button type="button" aria-pressed={shown} onClick={() => set({ show: 1 - state.show })}>{shown ? "Let the fog back" : "Lift the fog"}</button>
      </div>
      <Says>{!free.length ? <p>This page keeps no more than {logKeys.length} moves. Undo one or press Reset.</p>
        : map.stopped ? <p>{listed(beside)}. None is lower than {height}, so the search stops on {nameOf(here)}.{" "}
          {!shown ? "Is this the lowest place of all? Lift the fog." : height === lowest ? "This time nothing anywhere is lower." : <>But {nameOf(grid.costs.indexOf(lowest))} is <strong>{lowest}</strong>. The search stopped at the lowest place nearby, a <strong>local minimum</strong>. Press {nameOf(grid.costs.indexOf(lowest))} to start again there.</>}</p>
        : map.best !== null && !map.unexplored.length ? <p>{listed(beside)}. {nameOf(map.best)} is lower than {height}, so you can walk down.</p>
        : beside.length ? <p>{listed(beside)}. Look at {listed(map.unexplored.map(nameOf))} too before you pick a step.</p>
        : <p>You stand on {nameOf(here)}, at height {height}. The dashed places are as far as the lantern reaches.{shown && " With the fog lifted you see the rest, but the search does not use it."}</p>}</Says>
    </div>
    <More>
      <Choices label="Ground" options={["Four places", "Five places", "A field of twelve"]} value={state.caseId} onChange={caseId => begin({ caseId, reach: state.reach })} />
      <Choices label="Lantern reach" options={["One step", "Two steps"]} value={state.reach} onChange={reach => begin({ reach })} />
      <button type="button" disabled={!history.length} onClick={() => set({ [history.at(-1)!]: 0 })}>Undo the last move</button>
    </More>
  </Lesson>;
}
