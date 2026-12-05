"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ProgressDial from "@/components/cosmos/ProgressDial";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Segmented, Toggle } from "@/viz/kit/controls";
import { useCanvas2D, useThrottledValue } from "@/viz/kit/hooks";
import { createRng } from "@/viz/kit/math/rng";
import { formatNumber, linearScale } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { Handle } from "@/viz/kit/svg";
import { readPalette, rgba, type VizPalette } from "@/viz/kit/tokens";
import { boolParam, enumParam, intParam, useUrlState, vectorParam } from "@/viz/kit/useUrlState";
import { biggestHole, codeBounds, codes, createTrainer, decodeOne, kindLabels, makeData, nearestDistance, PIXELS, SIDE, type Trainer } from "./model";

const W = 700;
const H = 420;
const MAP = { x: 20, y: 40, size: 360 };
const BIG = { x: 420, y: 62, cell: 24 };
const SMALL = { x: 420, y: 316, cell: 10 };
const GRID = 9;
const STEPS = 800;
const CHUNK = 20;

type ModelId = "ae" | "vae";
type Box = [[number, number], [number, number]];
const VAE_BOX: Box = [[-3, 3], [-3, 3]];

/** Trained once per page and shared, so moving between steps never retrains. */
const data = makeData(5);
let cache: { ae: Trainer; vae: Trainer } | null = null;
function trainers() {
  if (!cache) cache = { ae: createTrainer(data, false, 11), vae: createTrainer(data, true, 11) };
  return cache;
}

export default function AutoencoderScene() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { step } = useLesson();
  const [progress, setProgress] = useState(() => (cache ? (cache.ae.steps + cache.vae.steps) / (2 * STEPS) : 0));
  const done = progress >= 1;
  const [state, set, reset] = useUrlState({
    model: enumParam<ModelId>("ae", ["ae", "vae"]),
    probe: vectorParam([0.5, 0.5], 3),
    spread: boolParam(false),
    draw: intParam(0, 0, 1e6),
  });

  // Train both models in small chunks so the page stays responsive, and pause
  // while the tab is hidden (resuming where it left off when it comes back).
  useEffect(() => {
    const t = trainers();
    const remaining = () => t.ae.steps < STEPS || t.vae.steps < STEPS;
    let timer = 0;
    const tick = () => {
      timer = 0;
      if (document.hidden) return;
      if (t.ae.steps < STEPS) t.ae.run(CHUNK);
      else if (t.vae.steps < STEPS) t.vae.run(CHUNK);
      setProgress((t.ae.steps + t.vae.steps) / (2 * STEPS));
      if (remaining()) timer = window.setTimeout(tick, 0);
    };
    const onVisibility = () => {
      if (!document.hidden && !timer && remaining()) tick();
    };
    document.addEventListener("visibilitychange", onVisibility);
    tick();
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const trainer = trainers()[state.model];
  const net = trainer.net;
  const { mu, sd } = useMemo(() => codes(net, data), [net, done, state.model]); // eslint-disable-line react-hooks/exhaustive-deps
  const box: Box = useMemo(() => (state.model === "vae" ? VAE_BOX : codeBounds(mu, 0.15)), [state.model, mu]);
  const mx = linearScale(box[0], [MAP.x, MAP.x + MAP.size]);
  const my = linearScale(box[1], [MAP.y + MAP.size, MAP.y]);
  const z: [number, number] = [box[0][0] + state.probe[0] * (box[0][1] - box[0][0]), box[1][0] + state.probe[1] * (box[1][1] - box[1][0])];
  const decoded = useMemo(() => decodeOne(net, z), [net, z[0], z[1], done]); // eslint-disable-line react-hooks/exhaustive-deps
  const distance = done ? nearestDistance(decoded, data) : NaN;
  const nearest = useMemo(() => {
    let best = 0;
    let bestD = Infinity;
    for (let s = 0; s < data.n; s++) {
      let d = 0;
      for (let i = 0; i < PIXELS; i++) d += (decoded[i] - data.images[s * PIXELS + i]) ** 2;
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return data.images.subarray(best * PIXELS, (best + 1) * PIXELS);
  }, [decoded]);

  const toProbe = (zx: number, zy: number) => [
    Math.max(0, Math.min(1, (zx - box[0][0]) / (box[0][1] - box[0][0]))),
    Math.max(0, Math.min(1, (zy - box[1][0]) / (box[1][1] - box[1][0]))),
  ];
  const jumpToCode = (index: number) => set("probe", toProbe(mu[2 * index], mu[2 * index + 1]));

  /**
   * The biggest hole in a model's map, searched only where the data lives
   * (inside the codes' extent, or within ±2 for the VAE), returned as a
   * probe position in the box the map is drawn with.
   */
  const holeProbe = (model: ModelId) => {
    const t = trainers()[model];
    const m = codes(t.net, data).mu;
    const shown: Box = model === "vae" ? VAE_BOX : codeBounds(m, 0.15);
    const searched: Box = model === "vae" ? [[-2, 2], [-2, 2]] : codeBounds(m, 0);
    const { z: hz } = biggestHole(t.net, data, searched);
    return [(hz[0] - shown[0][0]) / (shown[0][1] - shown[0][0]), (hz[1] - shown[1][0]) / (shown[1][1] - shown[1][0])];
  };

  const appliedStep = useRef(0);
  useEffect(() => {
    if (step === appliedStep.current) return;
    appliedStep.current = step;
    const plan: [ModelId, boolean][] = [
      ["ae", false],
      ["ae", false],
      ["vae", true],
      ["vae", false],
      ["vae", false],
    ];
    const [model, spread] = plan[Math.min(step, plan.length - 1)];
    set("model", model);
    set("spread", spread);
    if (step === 1) set("probe", done ? holeProbe("ae") : [0.5, 0.5]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // The latent map: a mosaic of decodings, with every training image's code on top.
  const palette = useRef<VizPalette | null>(null);
  const { canvasRef, redraw } = useCanvas2D((ctx, size) => {
    const el = canvasRef.current!;
    if (!palette.current) palette.current = readPalette(el);
    const p = palette.current;
    ctx.clearRect(0, 0, size.width, size.height);
    const k = size.width / W;
    const px = (v: number) => v * k;
    if (done) {
      const cell = MAP.size / GRID;
      const pix = cell / SIDE;
      for (let i = 0; i < GRID; i++) {
        for (let j = 0; j < GRID; j++) {
          const zz: [number, number] = [box[0][0] + ((box[0][1] - box[0][0]) * (i + 0.5)) / GRID, box[1][1] - ((box[1][1] - box[1][0]) * (j + 0.5)) / GRID];
          const img = decodeOne(net, zz);
          for (let r = 0; r < SIDE; r++) {
            for (let c = 0; c < SIDE; c++) {
              ctx.fillStyle = rgba(p.ink, 0.06 + 0.42 * img[r * SIDE + c]);
              ctx.fillRect(px(MAP.x + i * cell + c * pix + 1), px(MAP.y + j * cell + r * pix + 1), px(pix) + 0.5, px(pix) + 0.5);
            }
          }
        }
      }
    }
    if (!done) return; // An untrained encoder's codes mean nothing yet.
    const colours = [p.accent, p.counter, p.ink];
    for (let s = 0; s < data.n; s++) {
      const cx = px(mx(mu[2 * s]));
      const cy = px(my(mu[2 * s + 1]));
      ctx.fillStyle = rgba(colours[data.kinds[s]], 0.95);
      ctx.beginPath();
      ctx.arc(cx, cy, px(3.2), 0, Math.PI * 2);
      ctx.fill();
    }
  });
  useEffect(() => {
    redraw();
  }, [redraw, done, state.model, box, mu]);

  const sample = () => {
    const rng = createRng(state.draw + 1);
    set("draw", state.draw + 1);
    set("probe", toProbe(Math.max(-3, Math.min(3, rng.gaussian())), Math.max(-3, Math.min(3, rng.gaussian()))));
  };

  const description = useThrottledValue(
    done
      ? `${state.model === "vae" ? "Variational autoencoder" : "Plain autoencoder"}. The probe at z = (${formatNumber(z[0])}, ${formatNumber(z[1])}) decodes to an image whose nearest real training image is ${formatNumber(distance, 3)} away (root-mean-square pixel difference).`
      : `Training both models: ${Math.round(progress * 100)}%.`,
  );

  const picture = (img: ArrayLike<number>, x0: number, y0: number, cell: number, key: string) => (
    <g key={key} aria-hidden="true">
      {Array.from({ length: PIXELS }, (_, i) => (
        <rect
          key={i}
          x={x0 + (i % SIDE) * cell}
          y={y0 + Math.floor(i / SIDE) * cell}
          width={cell - 1}
          height={cell - 1}
          style={{ fill: `color-mix(in oklab, var(--color-ink) ${(4 + 92 * img[i]).toFixed(0)}%, var(--color-void))` }}
        />
      ))}
    </g>
  );

  return (
    <SceneLayout
      label="A two-dimensional latent space and the image decoded at a draggable point"
      description={description}
      stage={
        <div className="relative w-full" style={{ aspectRatio: `${W} / ${H}` }}>
          <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" aria-hidden="true" />
          <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 block h-full w-full touch-none select-none" role="img" aria-label="Latent map with codes of the training images, and the decoded image at the probe">
            <text x={MAP.x} y={MAP.y - 14} className="font-mono text-[12px]" fill="var(--color-ink-muted)">
              latent space z · {state.model === "vae" ? "fixed scale ±3" : `auto-scaled to the codes, ±${formatNumber((box[0][1] - box[0][0]) / 2, 0)}`}
            </text>
            <rect x={MAP.x} y={MAP.y} width={MAP.size} height={MAP.size} fill="none" stroke="var(--color-line-strong)" />
            {state.model === "vae" ? (
              <circle cx={mx(0)} cy={my(0)} r={mx(2) - mx(0)} fill="none" stroke="var(--color-ink)" strokeOpacity="0.45" strokeDasharray="4 5" />
            ) : null}
            {state.model === "vae" && state.spread
              ? Array.from({ length: data.n }, (_, s) => (
                  <ellipse
                    key={s}
                    cx={mx(mu[2 * s])}
                    cy={my(mu[2 * s + 1])}
                    rx={mx(sd[2 * s]) - mx(0)}
                    ry={my(0) - my(sd[2 * s + 1])}
                    fill="var(--accent)"
                    fillOpacity="0.05"
                    stroke="var(--accent)"
                    strokeOpacity="0.25"
                  />
                ))
              : null}
            {kindLabels.map((label, k) => (
              <g key={label} transform={`translate(${MAP.x + k * 120}, ${MAP.y + MAP.size + 22})`}>
                <circle cx={4} cy={-4} r={4} fill={["var(--accent)", "var(--counter)", "var(--color-ink)"][k]} />
                <text x={14} y={0} className="font-mono text-[11px]" fill="var(--color-ink-faint)">
                  {label}
                </text>
              </g>
            ))}

            <text x={BIG.x} y={BIG.y - 14} className="font-mono text-[12px]" fill="var(--color-ink-muted)">
              decoded at the probe
            </text>
            {picture(decoded, BIG.x, BIG.y, BIG.cell, "big")}
            <text x={SMALL.x} y={SMALL.y - 12} className="font-mono text-[12px]" fill="var(--color-ink-muted)">
              nearest real image
            </text>
            {picture(nearest, SMALL.x, SMALL.y, SMALL.cell, "small")}
            <text x={SMALL.x + SIDE * SMALL.cell + 14} y={SMALL.y + 30} className="font-mono text-[12px]" fill={distance > 0.15 ? "var(--counter)" : "var(--color-ink)"}>
              distance {done ? formatNumber(distance, 3) : "…"}
            </text>
            <text x={SMALL.x + SIDE * SMALL.cell + 14} y={SMALL.y + 50} className="font-mono text-[11px]" fill="var(--color-ink-faint)">
              {done ? (distance > 0.15 ? "not like anything seen" : "a plausible picture") : ""}
            </text>

            <line x1={mx(z[0])} y1={my(z[1])} x2={BIG.x - 6} y2={BIG.y + 40} stroke="var(--color-ink)" strokeOpacity="0.25" strokeDasharray="3 5" />
            <Handle
              svgRef={svgRef}
              x={mx(z[0])}
              y={my(z[1])}
              r={7}
              colour="var(--color-ink)"
              keyStep={MAP.size * 0.02}
              label="Latent probe"
              valueText={`z = (${formatNumber(z[0])}, ${formatNumber(z[1])}), distance to nearest real image ${formatNumber(distance, 3)}`}
              onMove={(px, py) => set("probe", toProbe(mx.invert(Math.max(MAP.x, Math.min(MAP.x + MAP.size, px))), my.invert(Math.max(MAP.y, Math.min(MAP.y + MAP.size, py)))))}
            />
          </svg>
          {!done ? (
            <div
              className="pointer-events-none absolute grid place-items-center"
              style={{ left: `${(MAP.x / W) * 100}%`, top: `${(MAP.y / H) * 100}%`, width: `${(MAP.size / W) * 100}%`, height: `${(MAP.size / H) * 100}%` }}
            >
              <ProgressDial value={progress} label={progress < 0.5 ? "training the autoencoder" : "training the VAE"} />
            </div>
          ) : null}
        </div>
      }
      readouts={
        <ReadoutGrid>
          <Readout label="to nearest real image" value={done ? formatNumber(distance, 3) : "…"} tone={distance > 0.15 ? "counter" : "accent"} />
          <Readout label="z" value={`${formatNumber(z[0], 1)}, ${formatNumber(z[1], 1)}`} />
          <Readout label="reconstruction loss" value={done ? formatNumber(trainer.last.recon, 2) : "…"} />
          <Readout label="KL to N(0, I)" value={done && state.model === "vae" ? formatNumber(trainer.last.kl, 2) : "—"} tone="muted" />
        </ReadoutGrid>
      }
      controls={
        <>
          <Segmented
            label="Model"
            value={state.model}
            options={[
              { value: "ae", label: "Autoencoder" },
              { value: "vae", label: "VAE" },
            ]}
            onChange={(value) => set("model", value)}
          />
          <ControlGroup title="Probe">
            <div className="flex flex-wrap gap-2">
              <ActionButton
                disabled={!done}
                onClick={() => {
                  jumpToCode((state.draw * 37) % data.n);
                  set("draw", state.draw + 1);
                }}
              >
                Jump to a real code
              </ActionButton>
              <ActionButton disabled={!done} onClick={() => set("probe", holeProbe(state.model))}>
                Find the biggest hole
              </ActionButton>
              <ActionButton variant="primary" disabled={!done || state.model !== "vae"} onClick={sample}>
                Sample z ~ N(0, I)
              </ActionButton>
            </div>
            <Toggle label="Show each code's spread σ (VAE)" checked={state.spread} onChange={(value) => set("spread", value)} />
          </ControlGroup>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </>
      }
      note="Both models are trained here, in your browser, on 120 tiny pictures. Dots are the codes of the training pictures; the faint mosaic shows what the decoder draws across the whole map. Drag the probe into the gaps between clusters."
    />
  );
}
