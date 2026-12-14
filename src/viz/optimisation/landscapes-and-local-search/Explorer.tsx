"use client";

import { Choices, Notebook, useExperiment } from "@/viz/kit/Notebook";
import { probeBudget, probeCases, replayProbes, type ProbeAction } from "./model";

const logKeys = ["a01", "a02", "a03", "a04", "a05", "a06", "a07", "a08", "a09", "a10", "a11", "a12", "a13", "a14", "a15", "a16"] as const;
const codeBounds = [0, 0, 32, 1] as const;
const logBounds = Object.fromEntries(logKeys.map(key => [key, codeBounds])) as Record<typeof logKeys[number], typeof codeBounds>;
const spec = { ...logBounds, caseId: [0, 0, 2, 1], reach: [0, 0, 1, 1], show: [0, 0, 1, 1], restart: [0, 0, 11, 1] } as const;
const presets = [{}, { a01: 2, a02: 4 }, { caseId: 2 }, { caseId: 1, reach: 1 }];
const resetLog = Object.fromEntries(logKeys.map(key => [key, 0]));
const cellLabel = (cell: number) => String.fromCharCode(65 + cell);
function decode(value: number): ProbeAction {
  if (value === 32) return { type: "move" };
  return value >= 17 ? { type: "restart", cell: value - 17 } : { type: "probe", cell: value - 1 };
}

export default function Explorer() {
  const { state, set, reset } = useExperiment(spec, presets);
  const grid = probeCases[state.caseId];
  const history = logKeys.filter(key => state[key] > 0);
  const map = replayProbes(grid, history.map(key => decode(state[key])), state.reach + 1);
  const cap = map.evaluated.length === probeBudget;
  const firstFree = logKeys.find(key => state[key] === 0);
  const restartCell = Math.min(state.restart, grid.costs.length - 1);
  const cellWidth = 300 / grid.width;
  const rows = grid.costs.length / grid.width;
  function act(code: number) {
    if (firstFree) set({ [firstFree]: code });
  }
  function restartExperiment(patch: Partial<typeof state>) { set({ ...resetLog, ...patch }); }

  return <Notebook question="Can every permitted move climb uphill while a better location remains hidden?" reset={reset}
    controls={<>
      <Choices label="Objective table" options={["Four-cell trap", "Five-cell trap", "Two-basin grid"]} value={state.caseId} onChange={caseId => restartExperiment({ caseId, restart: 0 })} />
      <Choices label="Probe range · starts a new run" options={["Adjacent only", "Up to two cells"]} value={state.reach} onChange={reach => restartExperiment({ reach })} />
      <p><strong>Probe a neighbour</strong> · {map.evaluated.length}/{probeBudget} new evaluations used.</p>
      <div className="nb-row">{map.legal.map(cell => <button key={cell} disabled={!firstFree || cap || map.evaluated.includes(cell)} onClick={() => act(cell + 1)}>{cellLabel(cell)}{map.evaluated.includes(cell) ? ` · ${grid.costs[cell]}` : " · probe"}</button>)}</div>
      <div className="nb-row">
        <button disabled={!firstFree || map.unexplored.length > 0 || map.best === null} onClick={() => act(32)}>Move to best neighbour</button>
        <button disabled={history.length === 0} onClick={() => set({ [history.at(-1)!]: 0 })}>Undo last action</button>
      </div>
      <div className="nb-row">
        <label>Restart location <select value={restartCell} onChange={event => set({ restart: Number(event.target.value) })}>{grid.costs.map((_, i) => <option key={i} value={i}>{cellLabel(i)}</option>)}</select></label>
        <button disabled={!firstFree || restartCell === map.current || cap && !map.evaluated.includes(restartCell)} onClick={() => act(restartCell + 17)}>Restart there</button>
      </div>
      <button aria-pressed={Boolean(state.show)} onClick={() => set({ show: 1 - state.show })}>{state.show ? "Conceal full table" : "Reveal full table"}</button>
      {!firstFree && <p>End of the 16-action log. Undo or reset to continue.</p>}
    </>}
    reading={<><p>Current {cellLabel(map.current)} costs <strong>{grid.costs[map.current]}</strong>. Best measured {cellLabel(map.bestMeasured)} costs <strong>{grid.costs[map.bestMeasured]}</strong>.</p>
      <p>{map.stopped ? "Local stop: every reachable cell was checked and none improves the cost." : map.unexplored.length > 0 ? `${map.unexplored.length} legal probes remain.` : `Cell ${cellLabel(map.best!)} is a measured improvement.`}</p></>}
    working={<p>The start is the first charged evaluation. A probe reveals and caches one cell. Once every legal neighbour is known, move only to a strictly lower cost, using row-major order for ties. A restart changes position and charges an evaluation only for an uncached cell. The diagnostic reveal changes the display alone. Its unmeasured values never count towards the best observation or accepted path.</p>}>
    <figure>
      <svg viewBox={`0 0 350 ${rows * 64 + 32}`} role="img" aria-label={`Incumbent ${cellLabel(map.current)}. Measured cells ${map.evaluated.map(cellLabel).join(", ")}. Legal neighbours ${map.legal.map(cellLabel).join(", ")}.`}>
        {grid.costs.map((cost, cell) => {
          const px = 25 + cell % grid.width * cellWidth;
          const py = 24 + Math.floor(cell / grid.width) * 64;
          const measured = map.evaluated.includes(cell);
          const legal = map.legal.includes(cell);
          const current = map.current === cell;
          return <g key={cell}>
            <rect x={px + 3} y={py + 3} width={cellWidth - 6} height="58" rx="2" fill={current ? "#d9e5d5" : measured ? "#fff9eb" : "#eadfcd"} stroke={current ? "#25594e" : legal ? "#933e28" : "#ad9c85"} strokeWidth={current || legal ? 2.3 : 1} strokeDasharray={legal && !measured ? "4 3" : undefined} />
            <text x={px + 10} y={py + 21} fontSize="14">{cellLabel(cell)}{current ? " ◉" : measured ? " ✓" : ""}</text>
            <text x={px + cellWidth / 2} y={py + 47} textAnchor="middle" fontSize="23" fill={measured ? "#382e27" : "#74695a"}>{measured || state.show ? cost : "?"}</text>
          </g>;
        })}
      </svg>
      <div className="nb-row"><span>◉ Current</span><span>✓ Measured</span><span>Dashed edge = legal probe</span></div>
      <p>Accepted path: {map.moves.map((move, i) => `${i ? move.restarted ? " ↦ " : " → " : ""}${cellLabel(move.cell)}`).join("")}</p>
      <figcaption>Evaluated in order: {map.evaluated.map(cell => `${cellLabel(cell)}=${grid.costs[cell]}`).join(", ")}.</figcaption>
    </figure>
  </Notebook>;
}
