"use client";

import { useEffect, useMemo, useRef } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Segmented, Toggle } from "@/viz/kit/controls";
import { useThrottledValue } from "@/viz/kit/hooks";
import { formatNumber } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { Handle } from "@/viz/kit/svg";
import { boolParam, enumParam, intParam, useUrlState, vectorParam } from "@/viz/kit/useUrlState";
import { at, kernelIds, kernels, layersFor, receptiveField, run, SIZE, testImage, type Grid, type KernelId } from "./model";

const W = 700;
const H = 380;
const TOP = 52;
const IN_X = 24;
const CELL = 18;
const PANEL = SIZE * CELL;
const OUT_X = W - 24 - PANEL;
const CYCLE = [-2, -1, 0, 1, 2];

const image = testImage();

const nearestPreset = (k: readonly number[]): KernelId | "custom" => kernelIds.find((id) => kernels[id].k.every((v, i) => Math.abs(v - k[i]) < 1e-3)) ?? "custom";

function fill(v: number, scale: number): string {
  const t = Math.min(1, Math.abs(v) / (scale || 1));
  const colour = v >= 0 ? "var(--accent)" : "var(--counter)";
  return `color-mix(in oklab, ${colour} ${(4 + 86 * t).toFixed(0)}%, var(--color-void))`;
}

export default function ConvolutionsScene() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    k: vectorParam([...kernels.vertical.k], 3),
    stride: enumParam<"1" | "2">("1", ["1", "2"]),
    pad: enumParam<"same" | "valid">("same", ["same", "valid"]),
    pool: boolParam(false),
    stack: boolParam(false),
    r: intParam(4, 0, 15),
    c: intParam(1, 0, 15),
  });

  const appliedStep = useRef(0);
  useEffect(() => {
    if (step === appliedStep.current) return;
    appliedStep.current = step;
    const plan: [KernelId | null, "1" | "2", boolean, boolean][] = [
      ["vertical", "1", false, false],
      ["vertical", "1", false, false],
      ["horizontal", "1", false, false],
      [null, "2", true, false],
      [null, "1", true, true],
    ];
    const [kernel, stride, pool, stack] = plan[Math.min(step, plan.length - 1)];
    if (kernel) set("k", [...kernels[kernel].k]);
    set("stride", stride);
    set("pad", "same");
    set("pool", pool);
    set("stack", stack);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const options = { stride: Number(state.stride) as 1 | 2, pad: (state.pad === "same" ? 1 : 0) as 0 | 1, pool: state.pool, stack: state.stack };
  const layers = layersFor(options);
  const maps = useMemo(() => run(image, state.k, options), [state.k, state.stride, state.pad, state.pool, state.stack]); // eslint-disable-line react-hooks/exhaustive-deps
  const out: Grid = maps[maps.length - 1];
  const r = Math.min(state.r, out.rows - 1);
  const c = Math.min(state.c, out.cols - 1);
  const [r0, r1] = receptiveField(layers, r, r);
  const [c0, c1] = receptiveField(layers, c, c);
  const value = at(out, r, c);
  let scale = 0;
  for (const v of out.data) scale = Math.max(scale, Math.abs(v));
  const outCell = PANEL / Math.max(out.rows, out.cols);
  const single = layers.length === 1;
  const preset = nearestPreset(state.k);

  const pick = (px: number, py: number) => {
    // Choose the output cell whose receptive field is centred nearest the pointer.
    const ix = (px - IN_X) / CELL - 0.5;
    const iy = (py - TOP) / CELL - 0.5;
    const nearest = (n: number, target: number) => {
      let best = 0;
      let bestD = Infinity;
      for (let k = 0; k < n; k++) {
        const [a, b] = receptiveField(layers, k, k);
        const d = Math.abs((a + b) / 2 - target);
        if (d < bestD) {
          bestD = d;
          best = k;
        }
      }
      return best;
    };
    set("r", nearest(out.rows, iy));
    set("c", nearest(out.cols, ix));
  };

  const shape = `${out.rows} × ${out.cols}`;
  const description = useThrottledValue(
    `A ${preset === "custom" ? "custom" : kernels[preset].label.toLowerCase()} kernel over a 16 × 16 image gives a ${shape} feature map. The selected output cell (${r + 1}, ${c + 1}) has value ${formatNumber(value, 2)} and sees input rows ${Math.max(1, r0 + 1)}–${Math.min(SIZE, r1 + 1)} and columns ${Math.max(1, c0 + 1)}–${Math.min(SIZE, c1 + 1)}, a ${r1 - r0 + 1} × ${c1 - c0 + 1} receptive field.`,
  );

  const handleX = IN_X + ((c0 + c1 + 1) / 2) * CELL;
  const handleY = TOP + ((r0 + r1 + 1) / 2) * CELL;

  return (
    <SceneLayout
      label="A 3 × 3 kernel sliding over an image, and the feature map it produces"
      description={description}
      stage={
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full touch-none select-none" role="img" aria-label="Input image with the kernel's window, and the output feature map">
          <text x={IN_X} y={TOP - 14} className="font-mono text-[12px]" fill="var(--color-ink-muted)">
            input 16 × 16
          </text>
          <text x={OUT_X} y={TOP - 14} className="font-mono text-[12px]" fill="var(--color-ink-muted)">
            feature map {shape}
            {layers.length > 1 ? ` · ${layers.map((l) => (l.kind === "pool" ? "pool" : "conv")).join(" → ")}` : ""}
          </text>
          <g aria-hidden="true">
            {Array.from(image.data, (v, k) => (
              <rect
                key={k}
                x={IN_X + (k % SIZE) * CELL}
                y={TOP + Math.floor(k / SIZE) * CELL}
                width={CELL - 1}
                height={CELL - 1}
                style={{ fill: `color-mix(in oklab, var(--color-ink) ${(6 + 80 * v).toFixed(0)}%, var(--color-void))` }}
              />
            ))}
          </g>
          <g aria-hidden="true">
            {Array.from(out.data, (v, k) => (
              <rect
                key={k}
                x={OUT_X + (k % out.cols) * outCell}
                y={TOP + Math.floor(k / out.cols) * outCell}
                width={outCell - 1}
                height={outCell - 1}
                style={{ fill: fill(v, scale) }}
              />
            ))}
          </g>
          {/* The receptive field (padding cells fall outside the image), and the kernel weights in it. */}
          <rect x={IN_X + c0 * CELL - 1} y={TOP + r0 * CELL - 1} width={(c1 - c0 + 1) * CELL + 1} height={(r1 - r0 + 1) * CELL + 1} fill="var(--accent)" fillOpacity="0.12" stroke="var(--accent)" strokeWidth="2" />
          {single
            ? state.k.map((w, i) => (
                <text
                  key={i}
                  x={IN_X + (c0 + (i % 3)) * CELL + CELL / 2}
                  y={TOP + (r0 + Math.floor(i / 3)) * CELL + CELL / 2 + 4}
                  textAnchor="middle"
                  className="font-mono text-[10px]"
                  fill="var(--color-ink)"
                  paintOrder="stroke"
                  stroke="var(--color-void)"
                  strokeWidth={3}
                >
                  {Number.isInteger(w) ? (w < 0 ? `−${-w}` : w) : formatNumber(w, 1)}
                </text>
              ))
            : null}
          <rect x={OUT_X + c * outCell - 1} y={TOP + r * outCell - 1} width={outCell + 1} height={outCell + 1} fill="none" stroke="var(--color-ink)" strokeWidth="2.5" />
          <line x1={IN_X + (c1 + 1) * CELL} y1={TOP + r0 * CELL} x2={OUT_X + c * outCell} y2={TOP + r * outCell} stroke="var(--accent)" strokeOpacity="0.5" strokeDasharray="3 4" />
          <line x1={IN_X + (c1 + 1) * CELL} y1={TOP + (r1 + 1) * CELL} x2={OUT_X + c * outCell} y2={TOP + (r + 1) * outCell} stroke="var(--accent)" strokeOpacity="0.5" strokeDasharray="3 4" />
          <text x={W / 2} y={H - 14} textAnchor="middle" className="font-mono text-[12px]" fill="var(--color-ink-muted)">
            {single ? `Σ weight × pixel = ${formatNumber(value, 2)}` : `this cell = ${formatNumber(value, 2)}, from a ${r1 - r0 + 1} × ${c1 - c0 + 1} patch of input`}
          </text>
          <Handle
            svgRef={svgRef}
            x={handleX}
            y={handleY}
            r={6}
            colour="var(--color-ink)"
            keyStep={CELL * Math.max(1, layers.reduce((s, l) => s * l.s, 1))}
            label="Kernel window position"
            valueText={`output cell row ${r + 1}, column ${c + 1}, value ${formatNumber(value, 2)}`}
            onMove={pick}
          />
        </svg>
      }
      readouts={
        <ReadoutGrid>
          <Readout label="this output cell" value={formatNumber(value, 2)} tone="accent" />
          <Readout label="feature map" value={shape} />
          <Readout label="receptive field" value={`${r1 - r0 + 1} × ${c1 - c0 + 1}`} tone="counter" />
          <Readout label="weights per layer" value="9" tone="muted" />
        </ReadoutGrid>
      }
      controls={
        <>
          <ControlGroup title="Kernel">
            <div className="grid grid-cols-3 gap-1" role="group" aria-label="Kernel weights: press a cell to raise it, Shift to lower it">
              {state.k.map((w, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Weight row ${Math.floor(i / 3) + 1} column ${(i % 3) + 1}: ${formatNumber(w, 2)}`}
                  onClick={(event) => {
                    const current = CYCLE.indexOf(Math.round(Math.max(-2, Math.min(2, w))));
                    const next = CYCLE[(current + (event.shiftKey ? -1 : 1) + CYCLE.length) % CYCLE.length];
                    const k = [...state.k];
                    k[i] = next;
                    set("k", k);
                  }}
                  className="min-h-10 rounded-card hairline font-mono text-sm tabular-nums"
                  style={{ background: fill(w, 2) }}
                >
                  {Number.isInteger(w) ? formatNumber(w, 0) : formatNumber(w, 2)}
                </button>
              ))}
            </div>
            <Segmented
              label="Preset"
              value={preset === "custom" ? ("" as KernelId) : preset}
              options={kernelIds.map((id) => ({ value: id, label: kernels[id].label }))}
              onChange={(id) => set("k", [...kernels[id].k])}
            />
          </ControlGroup>
          <ControlGroup title="Layer">
            <Segmented label="Stride" value={state.stride} options={[{ value: "1", label: "1" }, { value: "2", label: "2" }]} onChange={(value) => set("stride", value)} />
            <Segmented
              label="Padding"
              value={state.pad}
              options={[
                { value: "same", label: "Same (zeros)" },
                { value: "valid", label: "Valid (none)" },
              ]}
              onChange={(value) => set("pad", value)}
            />
            <Toggle label="Then max-pool 2 × 2" checked={state.pool} onChange={(value) => set("pool", value)} />
            <Toggle label="Then a second conv layer" checked={state.stack} onChange={(value) => set("stack", value)} />
          </ControlGroup>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </>
      }
      note="Drag the window across the image, or press a kernel cell to change its weight (Shift lowers it). The accent colour is a positive response, the contrast colour negative. The same nine weights are used at every position."
    />
  );
}
