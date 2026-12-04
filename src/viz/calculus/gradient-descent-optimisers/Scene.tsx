"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Segmented, Slider, Toggle } from "@/viz/kit/controls";
import { FieldStage, fieldScales } from "@/viz/kit/field";
import { useAnimationLoop, useReducedMotion, useThrottledValue } from "@/viz/kit/hooks";
import { formatNumber } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { Handle } from "@/viz/kit/svg";
import { boolParam, enumParam, numberParam, useUrlState, vectorParam } from "@/viz/kit/useUrlState";
import { diverged, optimiserIds, optimiserLabels, run, stepsToTarget, terrainIds, terrains, type OptimiserId, type TerrainId } from "./model";

const STEPS = 400;
const W = 600;
const STYLE: Record<OptimiserId, { colour: string; dash: string }> = {
  sgd: { colour: "var(--color-ink)", dash: "" },
  momentum: { colour: "var(--accent)", dash: "10 5" },
  rmsprop: { colour: "var(--color-track-linear-algebra)", dash: "2 5" },
  adam: { colour: "var(--counter)", dash: "12 4 2 4" },
};
const TERRAIN_LABEL: Record<TerrainId, string> = { ravine: "Ravine", rosenbrock: "Rosenbrock", saddle: "Saddle" };
const SHOW_KEYS = { sgd: "showSgd", momentum: "showMomentum", rmsprop: "showRms", adam: "showAdam" } as const;

export default function OptimisersScene() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const reduced = useReducedMotion();
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    terrain: enumParam<TerrainId>("ravine", terrainIds),
    lr: numberParam(terrains.ravine.lr, 0.001, 0.4, 4),
    alr: numberParam(terrains.ravine.adaptiveLr, 0.005, 0.4, 3),
    noise: boolParam(false),
    start: vectorParam(terrains.ravine.start, 3),
    showSgd: boolParam(true),
    showMomentum: boolParam(true),
    showRms: boolParam(true),
    showAdam: boolParam(true),
  });
  const [iter, setIter] = useState(STEPS);
  const [playing, setPlaying] = useState(false);
  const progress = useRef(STEPS);

  const chooseTerrain = (id: TerrainId) => {
    const t = terrains[id];
    set("terrain", id);
    set("lr", t.lr);
    set("alr", t.adaptiveLr);
    set("start", [...t.start]);
  };

  useEffect(() => {
    const presets: [TerrainId, boolean, [boolean, boolean, boolean, boolean]][] = [
      ["ravine", false, [true, false, false, false]],
      ["ravine", false, [true, true, false, false]],
      ["ravine", false, [true, true, true, true]],
      ["rosenbrock", false, [true, true, true, true]],
      ["saddle", true, [true, true, true, true]],
    ];
    const [terrain, noise, show] = presets[Math.min(step, presets.length - 1)];
    chooseTerrain(terrain);
    set("noise", noise);
    optimiserIds.forEach((id, k) => set(SHOW_KEYS[id], show[k]));
    progress.current = STEPS;
    setIter(STEPS);
    setPlaying(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const terrain = terrains[state.terrain];
  const l = terrain.landscape;
  const H = Math.round((W * (l.domain.y[1] - l.domain.y[0])) / (l.domain.x[1] - l.domain.x[0]));
  const { toX, toY, fromSvg } = fieldScales(l.domain, W, H);
  const start: [number, number] = [state.start[0], state.start[1]];
  const noise = state.noise ? (state.terrain === "rosenbrock" ? 2 : 0.3) : 0;

  const paths = useMemo(() => {
    const out = {} as Record<OptimiserId, [number, number][]>;
    for (const id of optimiserIds) {
      const lr = id === "sgd" || id === "momentum" ? state.lr : state.alr;
      out[id] = run(l, id, start, { lr, steps: STEPS, noise, seed: 11 });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.terrain, state.lr, state.alr, noise, start[0], start[1]]);

  useAnimationLoop(
    (dt) => {
      progress.current = Math.min(STEPS, progress.current + dt * 45);
      setIter(Math.floor(progress.current));
      if (progress.current >= STEPS) {
        setPlaying(false);
        return false;
      }
    },
    playing,
    svgRef,
  );

  const race = () => {
    if (reduced) {
      progress.current = STEPS;
      setIter(STEPS);
      return;
    }
    progress.current = 0;
    setIter(0);
    setPlaying(true);
  };

  const shown = optimiserIds.filter((id) => state[SHOW_KEYS[id]]);
  const results = optimiserIds.map((id) => {
    const p = paths[id];
    const upto = p.slice(0, Math.min(iter, p.length - 1) + 1);
    const [x, y] = upto[upto.length - 1];
    return { id, upto, f: l.f(x, y), reached: stepsToTarget(l, p, terrain.target), blew: diverged(p) && upto.length === p.length };
  });

  const description = useThrottledValue(
    `${TERRAIN_LABEL[state.terrain]} landscape, step ${iter} of ${STEPS}. ` +
      results
        .filter((r) => shown.includes(r.id))
        .map((r) => `${optimiserLabels[r.id]}: ${r.blew ? "diverged" : `f = ${formatNumber(r.f, 3)}`}${r.reached !== null && r.reached <= iter ? `, arrived at step ${r.reached}` : ""}.`)
        .join(" "),
  );

  const pathD = (pts: readonly (readonly [number, number])[]) => {
    let d = "";
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = pts[i];
      const px = Math.max(-2000, Math.min(2000, toX(x)));
      const py = Math.max(-2000, Math.min(2000, toY(y)));
      d += `${i ? "L" : "M"} ${px.toFixed(1)} ${py.toFixed(1)} `;
    }
    return d;
  };

  return (
    <SceneLayout
      label="Four optimisers racing down a loss landscape"
      description={description}
      stage={
        <FieldStage
          f={l.f}
          domain={l.domain}
          w={W}
          h={H}
          version={state.terrain}
          transform={(t) => Math.pow(t, state.terrain === "rosenbrock" ? 0.25 : 0.5)}
          levelCount={16}
          svgRef={svgRef}
          label={`Contour map of the ${TERRAIN_LABEL[state.terrain].toLowerCase()} landscape with optimiser paths; darker is lower`}
        >
          {l.minimum ? (
            <path
              transform={`translate(${toX(l.minimum[0])} ${toY(l.minimum[1])})`}
              d="M0,-10 L3,-3 L10,0 L3,3 L0,10 L-3,3 L-10,0 L-3,-3 Z"
              fill="var(--color-ink)"
              fillOpacity="0.85"
            />
          ) : null}
          {results
            .filter((r) => shown.includes(r.id))
            .map((r) => {
              const head = r.upto[r.upto.length - 1];
              return (
                <g key={r.id}>
                  <path d={pathD(r.upto)} fill="none" stroke={STYLE[r.id].colour} strokeWidth="2.2" strokeDasharray={STYLE[r.id].dash} strokeLinejoin="round" />
                  {Number.isFinite(head[0]) && Math.abs(toX(head[0])) < 2000 ? <circle cx={toX(head[0])} cy={toY(head[1])} r={5} fill={STYLE[r.id].colour} stroke="var(--color-void)" strokeWidth="1.5" /> : null}
                </g>
              );
            })}
          <Handle
            svgRef={svgRef}
            x={toX(start[0])}
            y={toY(start[1])}
            r={8}
            colour="var(--color-ink)"
            keyStep={6}
            label="Starting point"
            valueText={`start (${formatNumber(start[0])}, ${formatNumber(start[1])})`}
            onMove={(hx, hy) => {
              const [nx, ny] = fromSvg(hx, hy);
              set("start", [Math.round(nx * 100) / 100, Math.round(ny * 1000) / 1000]);
              progress.current = STEPS;
              setIter(STEPS);
              setPlaying(false);
            }}
          />
        </FieldStage>
      }
      readouts={
        <div className="grid gap-1.5" role="group" aria-label="Optimisers">
          {results.map((r) => {
            const on = shown.includes(r.id);
            return (
              <button
                key={r.id}
                type="button"
                aria-pressed={on}
                onClick={() => set(SHOW_KEYS[r.id], !on)}
                className={`grid grid-cols-[1.75rem_1fr_auto] items-center gap-2 rounded-card px-2 py-1.5 text-left text-sm transition-opacity hover:bg-raised/60 ${on ? "" : "opacity-45"}`}
              >
                <svg viewBox="0 0 28 8" className="h-2 w-7" aria-hidden="true">
                  <line x1="0" y1="4" x2="28" y2="4" stroke={STYLE[r.id].colour} strokeWidth="3" strokeDasharray={STYLE[r.id].dash ? STYLE[r.id].dash.split(" ").map((n) => Number(n) / 2).join(" ") : undefined} />
                </svg>
                <span className="text-ink">{optimiserLabels[r.id]}</span>
                <span className="font-mono text-xs tabular-nums text-ink-muted">
                  {r.blew ? "diverged" : r.reached !== null && r.reached <= iter ? `arrived · ${r.reached}` : `f ${formatNumber(r.f, 3)}`}
                </span>
              </button>
            );
          })}
        </div>
      }
      controls={
        <>
          <div className="flex flex-wrap gap-2">
            <ActionButton variant="primary" onClick={race}>
              {playing ? "Restart race" : "Race"}
            </ActionButton>
            <ActionButton
              disabled={!playing}
              onClick={() => {
                setPlaying(false);
              }}
            >
              Pause
            </ActionButton>
          </div>
          <Segmented label="Landscape" value={state.terrain} options={terrainIds.map((id) => ({ value: id, label: TERRAIN_LABEL[id] }))} onChange={chooseTerrain} />
          <ControlGroup title="Learning rates">
            <Slider label="η, descent and momentum" value={state.lr} min={0.001} max={state.terrain === "rosenbrock" ? 0.02 : 0.25} step={0.001} onChange={(v) => set("lr", v)} format={(v) => formatNumber(v, 3)} />
            <Slider label="η, RMSProp and Adam" value={state.alr} min={0.005} max={0.3} step={0.005} onChange={(v) => set("alr", v)} format={(v) => formatNumber(v, 3)} />
          </ControlGroup>
          <Toggle label="Noisy gradients (minibatches)" checked={state.noise} onChange={(value) => set("noise", value)} />
          <ActionButton onClick={() => { reset(); progress.current = STEPS; setIter(STEPS); setPlaying(false); }}>Reset</ActionButton>
        </>
      }
      note={`Darker is lower; the star marks the minimum. Drag the white start point, press Race, and tap an optimiser above to hide or show it. "Arrived" means f fell below ${state.terrain === "saddle" ? "−0.49" : "0.001"}.`}
    />
  );
}
