"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Segmented, Slider } from "@/viz/kit/controls";
import { useAnimationLoop, useCanvas2D, useReducedMotion, useThrottledValue, type CanvasSize } from "@/viz/kit/hooks";
import { apply, fromColumns } from "@/viz/kit/math/mat2";
import type { Vec2 } from "@/viz/kit/math/vec";
import { createPlane, PlaneGrid, polygonPath } from "@/viz/kit/plane";
import { formatNumber } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { ArrowMarker, Handle } from "@/viz/kit/svg";
import { mixRgba, readPalette, rgba, type VizPalette } from "@/viz/kit/tokens";
import { enumParam, intParam, useUrlState, vectorParam } from "@/viz/kit/useUrlState";
import { addLayer, energyKept, mapAtStage, observatory, reconstruct, stagesOf, storage, svd, truncationError, type Svd } from "./model";

const plane = createPlane(600, 105, 2.6);
const { toX, toY, fromSvg, size: SIZE } = plane;
const circle: Vec2[] = Array.from({ length: 120 }, (_, k) => [Math.cos((k / 120) * Math.PI * 2), Math.sin((k / 120) * Math.PI * 2)]);
const glyph: Vec2[] = [
  [0.15, -0.45],
  [0.32, -0.45],
  [0.32, -0.05],
  [0.55, -0.05],
  [0.55, 0.1],
  [0.32, 0.1],
  [0.32, 0.3],
  [0.62, 0.3],
  [0.62, 0.45],
  [0.15, 0.45],
];
const stageNames = ["Start: the unit circle", "Vᵀ: rotate", "Σ: stretch along the axes", "U: rotate into place"];
const ROWS = 48;
const COLS = 64;

type Mode = "geometry" | "image";
const fmt = (v: Vec2) => `(${formatNumber(v[0])}, ${formatNumber(v[1])})`;

let cached: { image: ReturnType<typeof observatory>; svd: Svd } | null = null;
function imageSvd() {
  if (!cached) {
    const image = observatory(ROWS, COLS);
    cached = { image, svd: svd(image) };
  }
  return cached;
}

export default function SvdScene() {
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    mode: enumParam<Mode>("geometry", ["geometry", "image"]),
    i: vectorParam([1.5, 0.45]),
    j: vectorParam([0.75, 1.05]),
    k: intParam(4, 1, ROWS),
  });

  useEffect(() => {
    set("mode", step >= 2 ? "image" : "geometry");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const setAny = set as (key: string, value: unknown) => void;
  return state.mode === "geometry" ? (
    <GeometryView i={state.i} j={state.j} set={setAny} reset={reset} />
  ) : (
    <ImageView rank={state.k} setRank={(k) => set("k", k)} reset={reset} setMode={() => set("mode", "geometry")} />
  );
}

/* ------------------------------------------------------------------ */

function ModeSwitch({ value, onChange }: { value: Mode; onChange(mode: Mode): void }) {
  return (
    <Segmented
      label="Show"
      value={value}
      options={[
        { value: "geometry", label: "Rotate–stretch–rotate" },
        { value: "image", label: "Low-rank image" },
      ]}
      onChange={onChange}
    />
  );
}

function GeometryView({ i, j, set, reset }: { i: number[]; j: number[]; set(key: string, value: unknown): void; reset(): void }) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const reduced = useReducedMotion();
  const [s, setSState] = useState(3);
  const sRef = useRef(3);
  const setS = (value: number) => {
    sRef.current = value;
    setSState(value);
  };
  const [playing, setPlaying] = useState(false);
  useAnimationLoop(
    (dt) => {
      const next = Math.min(3, sRef.current + dt / 1.1);
      setS(next);
      if (next < 3) return true;
      setPlaying(false);
      return false;
    },
    playing,
    svgRef,
  );

  const iVec = i as unknown as Vec2;
  const jVec = j as unknown as Vec2;
  const a = fromColumns(iVec, jVec);
  const st = stagesOf(a);
  const m = mapAtStage(st, s);
  const v1: Vec2 = [Math.cos(st.thetaV), Math.sin(st.thetaV)];
  const v2: Vec2 = [-Math.sin(st.thetaV), Math.cos(st.thetaV)];
  const mv1 = apply(m, v1);
  const mv2 = apply(m, v2);
  const stageIndex = s >= 2.999 ? 3 : Math.floor(s + 0.001);
  const setAny = set;

  const description = useThrottledValue(
    `${stageNames[stageIndex]}. A has singular values ${formatNumber(st.sigma[0])} and ${formatNumber(st.sigma[1])}: the circle becomes an ellipse with those semi-axes.`,
  );

  return (
    <SceneLayout
      label="A matrix as a rotation, a stretch and another rotation"
      description={description}
      stage={
        <svg ref={svgRef} viewBox={`0 0 ${SIZE} ${SIZE}`} className="block aspect-square h-auto w-full touch-none select-none" role="img" aria-label="Circle mapped through the SVD stages">
          <defs>
            <ArrowMarker id="arrow-v1" colour="var(--accent)" />
            <ArrowMarker id="arrow-v2" colour="var(--counter)" />
          </defs>
          <PlaneGrid plane={plane} />
          <path d={polygonPath(plane, circle.map((p) => apply(a, p)))} fill="none" stroke="var(--color-ink-faint)" strokeDasharray="4 6" />
          <path d={polygonPath(plane, circle.map((p) => apply(m, p)))} fill="var(--accent)" fillOpacity="0.1" stroke="var(--accent)" strokeWidth="2" />
          <path d={polygonPath(plane, glyph.map((p) => apply(m, p)))} fill="var(--color-ink)" fillOpacity="0.8" />
          <line x1={toX(0)} y1={toY(0)} x2={toX(mv1[0])} y2={toY(mv1[1])} stroke="var(--accent)" strokeWidth="3" markerEnd="url(#arrow-v1)" />
          <line x1={toX(0)} y1={toY(0)} x2={toX(mv2[0])} y2={toY(mv2[1])} stroke="var(--counter)" strokeWidth="3" markerEnd="url(#arrow-v2)" />
          <text x={toX(mv1[0]) + 10} y={toY(mv1[1]) - 8} className="font-mono text-[13px] max-sm:text-[19px]" fill="var(--accent)">
            {stageIndex === 0 ? "v₁" : stageIndex === 1 ? "e₁" : stageIndex === 2 ? "σ₁e₁" : "σ₁u₁"}
          </text>
          <text x={toX(mv2[0]) + 10} y={toY(mv2[1]) - 8} className="font-mono text-[13px] max-sm:text-[19px]" fill="var(--counter)">
            {stageIndex === 0 ? "v₂" : stageIndex === 1 ? "e₂" : stageIndex === 2 ? "σ₂e₂" : "σ₂u₂"}
          </text>
          <text x={20} y={34} className="font-mono text-[14px] max-sm:text-[20px]" fill="var(--color-ink-muted)">
            {stageNames[stageIndex]}
          </text>
          {s >= 2.999 ? (
            <>
              <Handle svgRef={svgRef} x={toX(iVec[0])} y={toY(iVec[1])} r={5} keyStep={plane.unit * 0.05} colour="var(--color-ink-muted)" label="Column one of A" valueText={fmt(iVec)} onMove={(px, py) => setAny("i", [...fromSvg(px, py)])} />
              <Handle svgRef={svgRef} x={toX(jVec[0])} y={toY(jVec[1])} r={5} keyStep={plane.unit * 0.05} colour="var(--color-ink-muted)" label="Column two of A" valueText={fmt(jVec)} onMove={(px, py) => setAny("j", [...fromSvg(px, py)])} />
            </>
          ) : null}
        </svg>
      }
      readouts={
        <ReadoutGrid>
          <Readout label="σ₁" value={formatNumber(st.sigma[0], 3)} tone="accent" />
          <Readout label="σ₂" value={formatNumber(st.sigma[1], 3)} tone="counter" />
          <Readout label="σ₁σ₂ = |det A|" value={formatNumber(st.sigma[0] * st.sigma[1], 3)} />
          <Readout label="U" value={st.uIsRotation ? "rotation" : "reflection"} tone="muted" />
        </ReadoutGrid>
      }
      controls={
        <>
          <ModeSwitch value="geometry" onChange={(mode) => setAny("mode", mode)} />
          <ControlGroup title="Stage">
            <Slider
              label="identity → A"
              value={s}
              min={0}
              max={3}
              step={0.01}
              format={(v) => stageNames[v >= 2.999 ? 3 : Math.floor(v + 0.001)].split(":")[0]}
              onChange={(v) => {
                setPlaying(false);
                setS(v);
              }}
            />
            <ActionButton
              variant="primary"
              onClick={() => {
                if (reduced) {
                  setS(Math.min(3, Math.floor(sRef.current + 1.001)) % 4);
                  return;
                }
                setS(0);
                setPlaying(true);
              }}
            >
              {reduced ? "Next stage" : "Play the three moves"}
            </ActionButton>
          </ControlGroup>
          <ActionButton
            onClick={() => {
              reset();
              setS(3);
            }}
          >
            Reset
          </ActionButton>
        </>
      }
      note="The dashed ellipse is where A sends the circle. At the end of the slider, drag the grey points (A's columns) to change A."
    />
  );
}

/* ------------------------------------------------------------------ */

function ImageView({ rank, setRank, reset, setMode }: { rank: number; setRank(k: number): void; reset(): void; setMode(): void }) {
  const { image, svd: s } = useMemo(() => imageSvd(), []);
  const palette = useRef<VizPalette | null>(null);
  const font = useRef("11px monospace");
  const buffers = useMemo(
    () => ({ approx: new Float64Array(ROWS * COLS), layer: new Float64Array(ROWS * COLS) }),
    [],
  );
  const offscreen = useRef<HTMLCanvasElement | null>(null);


  const { canvasRef, redraw } = useCanvas2D((ctx, size) => {
    const el = canvasRef.current!;
    if (!palette.current) {
      palette.current = readPalette(el);
      font.current = `11px ${getComputedStyle(el).fontFamily}`;
    }
    draw(ctx, size, palette.current);
  });

  useEffect(() => {
    reconstruct(s, rank, buffers.approx);
    buffers.layer.fill(0);
    addLayer(s, rank - 1, buffers.layer);
    redraw();
  }, [s, rank, buffers, redraw]);

  function paint(ctx: CanvasRenderingContext2D, data: Float64Array, x: number, y: number, w: number, h: number, p: VizPalette, signed = false) {
    if (!offscreen.current) {
      offscreen.current = document.createElement("canvas");
      offscreen.current.width = COLS;
      offscreen.current.height = ROWS;
    }
    const off = offscreen.current.getContext("2d")!;
    const img = off.createImageData(COLS, ROWS);
    let maxAbs = 1e-9;
    if (signed) for (const v of data) maxAbs = Math.max(maxAbs, Math.abs(v));
    for (let k = 0; k < data.length; k++) {
      let c;
      if (signed) {
        const t = data[k] / maxAbs;
        c = t >= 0 ? mixRgba(p.void, p.accent, t) : mixRgba(p.void, p.counter, -t);
      } else {
        c = mixRgba(p.void, p.ink, Math.max(0, Math.min(1, data[k])));
      }
      img.data[k * 4] = c.r;
      img.data[k * 4 + 1] = c.g;
      img.data[k * 4 + 2] = c.b;
      img.data[k * 4 + 3] = 255;
    }
    off.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(offscreen.current, x, y, w, h);
  }

  function draw(ctx: CanvasRenderingContext2D, { width, height }: CanvasSize, p: VizPalette) {
    ctx.clearRect(0, 0, width, height);
    ctx.font = font.current;
    const pad = 14;
    const narrow = width < 560;
    const cols = narrow ? 2 : 3;
    const panelW = (width - pad * (cols + 1)) / cols;
    const panelH = panelW * (ROWS / COLS);
    const titles = ["original", `rank ${rank}`, `layer ${rank}: σ${sub(rank)} u${sub(rank)} v${sub(rank)}ᵀ`];
    const sources = [image.data, buffers.approx, buffers.layer];
    for (let k = 0; k < 3; k++) {
      const col = narrow ? k % 2 : k;
      const row = narrow ? Math.floor(k / 2) : 0;
      const x = pad + col * (panelW + pad);
      const y = 26 + row * (panelH + 34);
      ctx.fillStyle = rgba(k === 1 ? p.accent : p.inkMuted);
      ctx.textBaseline = "alphabetic";
      ctx.textAlign = "left";
      ctx.fillText(titles[k], x, y - 8);
      paint(ctx, sources[k], x, y, panelW, panelH, p, k === 2);
    }
    // Spectrum on a log scale.
    const rowsUsed = narrow ? 2 : 1;
    const top = 26 + rowsUsed * (panelH + 34) + 10;
    const bottom = height - 26;
    const left = pad + 30;
    const right = width - pad;
    const n = s.sigma.length;
    const barW = (right - left) / n;
    const logMin = -3;
    const yOf = (v: number) => {
      const t = (Math.log10(Math.max(v / s.sigma[0], 1e-3)) - logMin) / -logMin;
      return bottom - t * (bottom - top);
    };
    ctx.strokeStyle = rgba(p.line);
    ctx.fillStyle = rgba(p.inkFaint);
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (const e of [0, -1, -2, -3]) {
      const y = bottom - ((e - logMin) / -logMin) * (bottom - top);
      ctx.beginPath();
      ctx.moveTo(left, y + 0.5);
      ctx.lineTo(right, y + 0.5);
      ctx.stroke();
      ctx.fillText(e === 0 ? "σ₁" : `10${superscript(e)}`, left - 6, y);
    }
    for (let k = 0; k < n; k++) {
      const y = yOf(s.sigma[k]);
      ctx.fillStyle = k < rank ? rgba(p.accent, k === rank - 1 ? 1 : 0.75) : rgba(p.inkFaint, 0.45);
      ctx.fillRect(left + k * barW + 1, y, Math.max(1, barW - 2), bottom - y);
    }
    ctx.fillStyle = rgba(p.inkMuted);
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("singular values (log scale), kept in colour", left, bottom + 8);
  }

  const kept = energyKept(s, rank);
  const total = truncationError(s, 0);
  const err = truncationError(s, rank);
  const cost = storage(ROWS, COLS, rank);
  const description = useThrottledValue(
    `The ${ROWS} by ${COLS} image rebuilt from its ${rank} largest singular values keeps ${formatNumber(kept * 100, 1)} percent of its energy, with relative error ${formatNumber((err / total) * 100, 1)} percent, using ${cost.factored} numbers instead of ${cost.full}.`,
  );

  return (
    <SceneLayout
      label="An image rebuilt from its largest singular values"
      description={description}
      stage={<canvas ref={canvasRef} className="block aspect-[4/3] w-full font-mono" />}
      readouts={
        <ReadoutGrid>
          <Readout label="rank k" value={String(rank)} tone="accent" />
          <Readout label="energy kept" value={`${formatNumber(kept * 100, 1)}%`} />
          <Readout label="‖A − Aₖ‖ / ‖A‖" value={`${formatNumber((err / total) * 100, 1)}%`} />
          <Readout label="numbers stored" value={`${cost.factored} / ${cost.full}`} tone="muted" />
        </ReadoutGrid>
      }
      controls={
        <>
          <ModeSwitch value="image" onChange={(mode) => mode === "geometry" && setMode()} />
          <ControlGroup title="Keep the largest">
            <Slider label="rank k" value={rank} min={1} max={ROWS} step={1} onChange={(v) => setRank(Math.round(v))} />
            <div className="flex flex-wrap gap-2">
              {[1, 3, 10, 25, ROWS].map((k) => (
                <ActionButton key={k} onClick={() => setRank(k)}>
                  {k === ROWS ? "All" : `k = ${k}`}
                </ActionButton>
              ))}
            </div>
          </ControlGroup>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </>
      }
      note="Each layer σₖuₖvₖᵀ is an outer product: one column pattern times one row pattern. In the layer, cyan marks positive values and coral negative."
    />
  );
}

function sub(n: number) {
  return String(n).replace(/\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[Number(d)]);
}

function superscript(n: number) {
  return String(n).replace("-", "⁻").replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)]);
}
