"use client";

/**
 * SVD and low rank — Plotter-Sketch Sheet.
 *
 * Left: plotted 48×64 facade approximation A_k (variable-weight horizontal
 * lines) alongside the full-rank original A thumbnail and the rank-k outer
 * product σ_k u_k v_kᵀ, driven by a native Rank Slider across
 * [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48] with sketchHandle + [ / ] keys.
 * Top-right: Three-Stage Plotted Decomposition (Vᵀ → Σ → U) on three
 * side-by-side construction axes showing v₁, v₂ rotating onto axes, stretching
 * to σ₁ = 2.47 and σ₂ = 0.77, and rotating into U.
 * Mid-right: Plotted Singular-Value Spectrum Bars (σ₁..σ₁₂) with chalky
 * highlight on kept ranks 1..k, storage tally, and Frobenius energy %.
 * Bottom-right: KaTeX legend.
 */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import { apply, type Mat2 } from "@/viz/kit/math/mat2";
import type { Vec2 } from "@/viz/kit/math/vec";
import PlateStage, { type PlateHost, type PlateMount } from "@/viz/plate/PlateStage";
import { createPathHandle } from "@/viz/plate/controls/index.js";
import {
  B,
  FONTS,
  PAL,
  SKETCH,
  borderInk,
  constructCircle,
  constructCross,
  constructLine,
  coralArrow,
  coralCallout,
  coralLine,
  engraveText,
  offsetBlock,
  sketchHandle,
  titleHighlight,
} from "@/viz/plate/engine/index.js";
import { ENOUGH, checkMet } from "./checks";
import {
  STATIONS,
  energyKept,
  facade,
  mapAtStage,
  reconstruct,
  stagesOf,
  storage,
  svd,
  truncationError,
} from "./model";

export const LAYOUT = {
  border: [70, 44, 1850, 1016] as const,
  head: [120, 86] as const,
  leftCard: [125, 160, 1030, 860] as const,
  facadeCentre: [455, 445] as const,
  facadeCell: 9.2,
  origThumb: [902, 305] as const,
  thumbCell: 2.7,
  layerBox: [902, 540] as const,
  layerSize: 152,
  slider: { x0: 160, x1: 980, y: 925 } as const,
  svdCard: [1085, 160, 1805, 510] as const,
  stages: {
    s1: [1205, 345] as const,
    s2: [1445, 345] as const,
    s3: [1685, 345] as const,
    scale: 37,
  },
  specCard: [1085, 535, 1805, 765] as const,
  legend: [1085, 790, 720, 185] as const,
} as const;

/** A = [[2, 1], [0.5, 1.2]]: singular values 2.47 and 0.77. */
const A: Mat2 = [2, 1, 0.5, 1.2];
const ROWS = 48;
const COLS = 64;
const LADDER = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48] as const;
const ARCH_K = 6;
const SPEC_COUNT = 12;

const MET_NOTE = [
  "Vᵀ rotates v₁ onto the x-axis and v₂ onto the y-axis.",
  "Σ stretches along the axes: semi-axes σ₁ = 2.47 and σ₂ = 0.77.",
  "U rotates the stretched ellipse into A's final orientation.",
  "Rank 1 keeps rectangles (wall and door); round arches need more layers.",
  "More layers bring the round arch and side windows back.",
  "Two layers already keep 97% of the facade energy in 226 of 3,072 numbers.",
];

type Pt = [number, number];
const SUB = ["₀", "₁", "₂", "₃", "₄", "₅", "₆", "₇", "₈", "₉"];
const sub = (n: number) =>
  String(n)
    .split("")
    .map((c) => SUB[+c] ?? "")
    .join("");
const peak = (a: Float64Array) => a.reduce((mx, v) => Math.max(mx, Math.abs(v)), 0) || 1;

function plotMatrixLines(
  ink: B.Ink,
  data: Float64Array,
  rows: number,
  cols: number,
  cx: number,
  cy: number,
  cell: number,
  wMax: number,
) {
  const x0 = cx - (cols * cell) / 2;
  const y0 = cy - (rows * cell) / 2;
  for (let r = 0; r < rows; r++) {
    const y = y0 + (r + 0.5) * cell;
    const pts: Pt[] = [];
    const ws: number[] = [];
    for (let c = 0; c < cols; c++) {
      pts.push([x0 + (c + 0.5) * cell, y]);
      ws.push(Math.max(0.4, data[r * cols + c] * wMax));
    }
    ink.add(pts, ws);
  }
}

export default function SvdLowRankScene() {
  const lesson = useMemo(() => findLesson("svd-low-rank"), []);
  const steps = lesson?.steps ?? [];

  const mount: PlateMount = useMemo(
    () => (host: PlateHost) => {
      const image = facade(ROWS, COLS);
      const decomp = svd(image);
      const st = stagesOf(A);
      const v1: Vec2 = [Math.cos(st.thetaV), Math.sin(st.thetaV)];
      const v2: Vec2 = [-Math.sin(st.thetaV), Math.cos(st.thetaV)];

      let k: number = host.step === 4 ? 4 : 1;
      let kChanges = 0;
      let auto = false;

      let frameInk = new B.Ink();
      let dynInk = new B.Ink();

      const ladderIdxFor = (rank: number) => {
        const i = LADDER.indexOf(rank as (typeof LADDER)[number]);
        return i >= 0 ? i : 0;
      };

      const rankSlider = createPathHandle(host.sheet, {
        path: (p: number) => [
          LAYOUT.slider.x0 + p * (LAYOUT.slider.x1 - LAYOUT.slider.x0),
          LAYOUT.slider.y,
        ],
        snaps: LADDER.length,
        init: ladderIdxFor(k) / (LADDER.length - 1),
        play: false,
        draw: false,
        label: "Approximation rank k",
        valueText: (p: number) => {
          const rank = LADDER[Math.round(p * (LADDER.length - 1))] ?? 1;
          const pct = Math.round(energyKept(decomp, rank) * 100);
          return `Rank ${rank}, ${pct}% Frobenius energy kept`;
        },
      });
      host.controls.add(rankSlider);

      const stepRank = (dir: number) => {
        const curIdx = ladderIdxFor(k);
        const nextIdx = Math.max(0, Math.min(LADDER.length - 1, curIdx + dir));
        if (nextIdx === curIdx) return;
        rankSlider.set(nextIdx / (LADDER.length - 1), true);
      };

      const buildStatic = () => {
        frameInk = new B.Ink();
        borderInk(frameInk, [...LAYOUT.border]);
        for (const box of [LAYOUT.leftCard, LAYOUT.svdCard, LAYOUT.specCard]) {
          B.outline(
            frameInk,
            [
              [box[0], box[1]],
              [box[2], box[1]],
              [box[2], box[3]],
              [box[0], box[3]],
            ],
            { w: 1.35, vary: 0.06 },
          );
        }

        // Full-rank thumbnail frame and plotted lines
        const [tx, ty] = LAYOUT.origThumb;
        const tw = COLS * LAYOUT.thumbCell;
        const th = ROWS * LAYOUT.thumbCell;
        B.outline(
          frameInk,
          [
            [tx - tw / 2 - 4, ty - th / 2 - 4],
            [tx + tw / 2 + 4, ty - th / 2 - 4],
            [tx + tw / 2 + 4, ty + th / 2 + 4],
            [tx - tw / 2 - 4, ty + th / 2 + 4],
          ],
          { w: 1.1, vary: 0.05 },
        );
        plotMatrixLines(frameInk, image.data, ROWS, COLS, tx, ty, LAYOUT.thumbCell, 1.8);

        // Three-Stage Decomposition ellipses/circles in top-right panel
        const stageList: readonly { c: readonly [number, number]; s: number }[] = [
          { c: LAYOUT.stages.s1, s: 1 },
          { c: LAYOUT.stages.s2, s: 2 },
          { c: LAYOUT.stages.s3, s: 3 },
        ];
        for (const { c, s } of stageList) {
          const m = mapAtStage(st, s);
          const toP = (v: Vec2): Pt => [
            c[0] + v[0] * LAYOUT.stages.scale,
            c[1] - v[1] * LAYOUT.stages.scale,
          ];
          const ring: Pt[] = Array.from({ length: 72 }, (_, q) => {
            const a = (q / 72) * Math.PI * 2;
            return toP(apply(m, [Math.cos(a), Math.sin(a)]));
          });
          B.outline(frameInk, ring, { w: 1.7, vary: 0.16, step: 3, run: 0 });
          const a1 = apply(m, v1);
          const a2 = apply(m, v2);
          B.stroke(frameInk, [toP([-a1[0], -a1[1]]), toP(a1)], 2.1, { taper: 6 });
          B.stroke(frameInk, [toP([-a2[0], -a2[1]]), toP(a2)], 1.05, { taper: 4, swell: false });
        }

        // Rank slider rail & tick marks
        const { x0, x1, y } = LAYOUT.slider;
        B.stroke(frameInk, [[x0, y], [x1, y]], 1.8, { swell: false });
        LADDER.forEach((_, idx) => {
          const txPos = x0 + (idx / (LADDER.length - 1)) * (x1 - x0);
          B.stroke(frameInk, [[txPos, y - 9], [txPos, y + 9]], 1.3, { swell: false });
        });

        frameInk.instant("main");
        frameInk.build();
      };

      const rebuildDynamic = () => {
        dynInk = new B.Ink();

        // 1. Main facade approximation A_k (48 x 64 plotted horizontal lines)
        const [fcx, fcy] = LAYOUT.facadeCentre;
        const fw = COLS * LAYOUT.facadeCell;
        const fh = ROWS * LAYOUT.facadeCell;
        B.outline(
          dynInk,
          [
            [fcx - fw / 2 - 4, fcy - fh / 2 - 4],
            [fcx + fw / 2 + 4, fcy - fh / 2 - 4],
            [fcx + fw / 2 + 4, fcy + fh / 2 + 4],
            [fcx - fw / 2 - 4, fcy + fh / 2 + 4],
          ],
          { w: 1.2, vary: 0.05 },
        );
        plotMatrixLines(
          dynInk,
          reconstruct(decomp, k),
          ROWS,
          COLS,
          fcx,
          fcy,
          LAYOUT.facadeCell,
          5.6,
        );

        // 2. Rank-k outer product σ_k u_k v_kᵀ plaid box + u_k and v_k strips
        const compIdx = Math.min(k, decomp.sigma.length) - 1;
        const uk = decomp.u[compIdx];
        const vk = decomp.v[compIdx];
        const sigmaK = decomp.sigma[compIdx];
        const upk = peak(uk);
        const vpk = peak(vk);
        const [lx, ly] = LAYOUT.layerBox;
        const half = LAYOUT.layerSize / 2;
        const wx0 = lx - half;
        const wy0 = ly - half;
        const cw = LAYOUT.layerSize / COLS;
        const ch = LAYOUT.layerSize / ROWS;
        const weave: Pt[] = [
          [wx0, wy0],
          [wx0 + LAYOUT.layerSize, wy0],
          [wx0 + LAYOUT.layerSize, wy0 + LAYOUT.layerSize],
          [wx0, wy0 + LAYOUT.layerSize],
        ];
        B.outline(dynInk, weave, { w: 1.1, vary: 0.05 });
        const product = (x: number, y: number) => {
          const r = Math.floor((y - wy0) / ch);
          const c = Math.floor((x - wx0) / cw);
          if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return 0;
          return sigmaK * uk[r] * vk[c];
        };
        B.hatch(dynInk, [weave], {
          angle: 0,
          spacing: 4.5,
          tone: (x: number, y: number) => Math.max(0, product(x, y)),
          thr: 0.02,
          wMax: 2.3,
          wMin: 0.3,
          taper: 3,
          seed: 11,
        });
        B.hatch(dynInk, [weave], {
          angle: Math.PI / 2,
          spacing: 4.5,
          tone: (x: number, y: number) => Math.max(0, -product(x, y)),
          thr: 0.02,
          wMax: 1.3,
          wMin: 0.3,
          taper: 3,
          seed: 12,
        });
        for (let r = 0; r < ROWS; r += 2) {
          const y = wy0 + (r + 0.5) * ch;
          B.stroke(
            dynInk,
            [[wx0 - 22, y], [wx0 - 3, y]],
            0.5 + (Math.abs(uk[r]) / upk) * 2.8,
            { taper: 2, swell: false },
          );
        }
        for (let c = 0; c < COLS; c += 2) {
          const x = wx0 + (c + 0.5) * cw;
          B.stroke(
            dynInk,
            [[x, wy0 - 22], [x, wy0 - 3]],
            0.5 + (Math.abs(vk[c]) / vpk) * 2.8,
            { taper: 2, swell: false },
          );
        }

        // 3. Singular-value spectrum bars σ₁..σ₁₂ in mid-right panel
        const [sx0, sy0, , sy1] = LAYOUT.specCard;
        const bxStart = sx0 + 36;
        const bxEnd = sx0 + 425;
        const byBase = sy1 - 38;
        const byTop = sy0 + 62;
        const maxSig = decomp.sigma[0] || 1;
        B.stroke(dynInk, [[bxStart - 6, byBase], [bxEnd + 6, byBase]], 1.2, { swell: false });
        const slotW = (bxEnd - bxStart) / SPEC_COUNT;
        for (let i = 0; i < SPEC_COUNT; i++) {
          const sig = decomp.sigma[i] ?? 0;
          const barH = Math.max(3, (sig / maxSig) * (byBase - byTop));
          const xL = bxStart + i * slotW + 5;
          const xR = bxStart + (i + 1) * slotW - 5;
          const kept = i < k;
          B.outline(
            dynInk,
            [
              [xL, byBase - barH],
              [xR, byBase - barH],
              [xR, byBase],
              [xL, byBase],
            ],
            { w: kept ? 1.8 : 0.9, vary: 0.05 },
          );
          if (kept) {
            B.hatch(
              dynInk,
              [
                [
                  [xL, byBase - barH],
                  [xR, byBase - barH],
                  [xR, byBase],
                  [xL, byBase],
                ],
              ],
              { angle: -0.65, spacing: 5.5, tone: () => 0.48, thr: 0.1, wMax: 0.9, seed: 30 + i },
            );
          }
        }

        dynInk.instant("main");
        dynInk.build();
        host.sheet.invalidate();
      };

      const feed = () => {
        const energy = energyKept(decomp, k);
        const mem = storage(ROWS, COLS, k);
        const met = checkMet({
          step: host.step,
          value: host.step / (STATIONS - 1),
          dragging: rankSlider.dragging,
          kChanges,
          energy,
        });
        const pct = Math.round(energy * 100);
        const defaultNote = `rank ${k} · ${mem.factored.toLocaleString("en-US")} / ${mem.full.toLocaleString("en-US")} numbers · ${pct}% energy`;
        host.report({
          met,
          notes: [met ? MET_NOTE[host.step] ?? defaultNote : defaultNote],
        });
        host.describe(
          `SVD and low rank, rank k = ${k}, storing ${mem.factored} of ${mem.full} numbers, ${pct}% Frobenius energy kept`,
        );
      };

      rankSlider.onChange((p: number) => {
        if (auto) return;
        const idx = Math.round(p * (LADDER.length - 1));
        const nextK = LADDER[idx] ?? 1;
        if (nextK !== k) {
          k = nextK;
          kChanges += 1;
          rebuildDynamic();
        }
        feed();
      });

      host.onKey((event: KeyboardEvent) => {
        if (event.key === "[") {
          event.preventDefault();
          stepRank(-1);
        } else if (event.key === "]") {
          event.preventDefault();
          stepRank(1);
        }
      });

      host.onStep((idx) => {
        const nextK = idx === 4 ? 4 : 1;
        auto = true;
        k = nextK;
        kChanges = 0;
        rankSlider.set(ladderIdxFor(nextK) / (LADDER.length - 1), true);
        auto = false;
        rebuildDynamic();
        feed();
      });

      buildStatic();
      rebuildDynamic();
      host.legend(LAYOUT.legend);
      host.ready();
      feed();

      return {
        build() {
          buildStatic();
          rebuildDynamic();
        },
        draw(ctx: CanvasRenderingContext2D) {
          const stNow = host.step;
          const energy = energyKept(decomp, k);
          const mem = storage(ROWS, COLS, k);
          const err = truncationError(decomp, k);

          // ---- Layer 1: Off-register chalky colour blocks (strictly UNDER graphite)
          titleHighlight(ctx, LAYOUT.head[0], LAYOUT.head[1], 195, { h: 26 });

          // Active stage highlight on steps 0..2 in Three-Stage Decomposition
          if (stNow <= 2) {
            const c =
              stNow === 0 ? LAYOUT.stages.s1 : stNow === 1 ? LAYOUT.stages.s2 : LAYOUT.stages.s3;
            offsetBlock(
              ctx,
              [
                [c[0] - 102, c[1] - 118],
                [c[0] + 102, c[1] - 118],
                [c[0] + 102, c[1] + 114],
                [c[0] - 102, c[1] + 114],
              ],
              SKETCH.mustard,
              { dx: 5, dy: 4, alpha: 0.25, seed: 5 },
            );
          }

          // Stretched ellipse chalky blocks under stage 2 (Σ) and stage 3 (U)
          for (const [c, s, seed] of [
            [LAYOUT.stages.s2, 2, 7],
            [LAYOUT.stages.s3, 3, 9],
          ] as const) {
            const m = mapAtStage(st, s);
            const ell: Pt[] = Array.from({ length: 48 }, (_, q) => {
              const a = (q / 48) * Math.PI * 2;
              const p = apply(m, [Math.cos(a), Math.sin(a)]);
              return [c[0] + p[0] * LAYOUT.stages.scale, c[1] - p[1] * LAYOUT.stages.scale];
            });
            offsetBlock(ctx, ell, SKETCH.sage, { dx: 5, dy: 4, alpha: 0.34, seed });
          }

          // Kept singular-value bars chalky block in mid-right spectrum
          const [sx0, sy0, , sy1] = LAYOUT.specCard;
          const bxStart = sx0 + 36;
          const bxEnd = sx0 + 425;
          const byBase = sy1 - 38;
          const byTop = sy0 + 62;
          const maxSig = decomp.sigma[0] || 1;
          const slotW = (bxEnd - bxStart) / SPEC_COUNT;
          const keptCount = Math.min(k, SPEC_COUNT);
          for (let i = 0; i < keptCount; i++) {
            const barH = Math.max(3, ((decomp.sigma[i] ?? 0) / maxSig) * (byBase - byTop));
            const xL = bxStart + i * slotW + 5;
            const xR = bxStart + (i + 1) * slotW - 5;
            offsetBlock(
              ctx,
              [
                [xL, byBase - barH],
                [xR, byBase - barH],
                [xR, byBase],
                [xL, byBase],
              ],
              SKETCH.mustard,
              { dx: 3, dy: 3, alpha: 0.42, seed: 20 + i },
            );
          }

          // Active rank label highlight along bottom-left slider
          const activeTickIdx = ladderIdxFor(k);
          const activeTickX =
            LAYOUT.slider.x0 +
            (activeTickIdx / (LADDER.length - 1)) * (LAYOUT.slider.x1 - LAYOUT.slider.x0);
          offsetBlock(
            ctx,
            [
              [activeTickX - 18, LAYOUT.slider.y + 18],
              [activeTickX + 18, LAYOUT.slider.y + 18],
              [activeTickX + 18, LAYOUT.slider.y + 44],
              [activeTickX - 18, LAYOUT.slider.y + 44],
            ],
            SKETCH.mustard,
            { dx: 3, dy: 3, alpha: 0.45, seed: 15 },
          );

          // ---- Layer 2: Light construction graphite (#a8998a)
          for (const c of [LAYOUT.stages.s1, LAYOUT.stages.s2, LAYOUT.stages.s3]) {
            constructLine(ctx, [c[0] - 96, c[1]], [c[0] + 96, c[1]], { overshoot: 6, alpha: 0.55 });
            constructLine(ctx, [c[0], c[1] - 88], [c[0], c[1] + 88], { overshoot: 6, alpha: 0.55 });
            constructCircle(ctx, c[0], c[1], LAYOUT.stages.scale, { dashed: true, alpha: 0.45 });
            constructCross(ctx, c[0], c[1], { size: 8 });
          }

          // ---- Layer 3: Plotted dark graphite strokes & lettering
          frameInk.draw(ctx, Infinity);
          dynInk.draw(ctx, Infinity);

          // Title & Question
          engraveText(ctx, "SINGULAR VALUE DECOMPOSITION", LAYOUT.head[0], LAYOUT.head[1], {
            font: FONTS.roman,
            size: 27,
            weight: 600,
            track: 0.11,
            align: "left",
          });
          engraveText(
            ctx,
            "How much of a matrix can you throw away?",
            LAYOUT.head[0],
            LAYOUT.head[1] + 28,
            { font: FONTS.roman, size: 18, italic: true, weight: 400, align: "left" },
          );

          // Left Card Header & Facade Labels
          const [lx0, ly0, , ly1] = LAYOUT.leftCard;
          engraveText(ctx, "RANK-k FACADE APPROXIMATION (48 × 64 MATRIX)", lx0 + 22, ly0 + 30, {
            font: FONTS.roman,
            size: 14,
            weight: 600,
            track: 0.13,
            align: "left",
          });
          engraveText(ctx, `A${sub(k)}  (rank ${k})`, LAYOUT.facadeCentre[0], 695, {
            font: FONTS.roman,
            size: 17,
            weight: 600,
          });
          engraveText(ctx, "ORIGINAL A (rank 48)", LAYOUT.origThumb[0], 224, {
            font: FONTS.roman,
            size: 12,
            weight: 600,
            track: 0.1,
          });
          engraveText(ctx, `LAYER σ${sub(k)} u${sub(k)} v${sub(k)}ᵀ`, LAYOUT.layerBox[0], 644, {
            font: FONTS.roman,
            size: 13,
            weight: 600,
          });
          engraveText(ctx, `u${sub(k)}`, LAYOUT.layerBox[0] - 102, LAYOUT.layerBox[1] + 4, {
            font: FONTS.roman,
            size: 15,
            italic: true,
            align: "right",
          });
          engraveText(ctx, `v${sub(k)}ᵀ`, LAYOUT.layerBox[0], LAYOUT.layerBox[1] - 104, {
            font: FONTS.roman,
            size: 15,
            italic: true,
          });

          // Bottom readout inside left card
          const pct = Math.round(energy * 100);
          engraveText(
            ctx,
            `RANK ${k}  ·  ${mem.factored.toLocaleString("en-US")} / ${mem.full.toLocaleString("en-US")} NUMBERS  ·  ${pct}% FROBENIUS ENERGY`,
            (lx0 + LAYOUT.leftCard[2]) / 2,
            ly1 - 88,
            { font: FONTS.roman, size: 17, weight: 600, track: 0.08 },
          );
          const statusMsg =
            k === 1
              ? "One outer product draws rectangles (wall & door); round arches and windows vanish."
              : k < ARCH_K
                ? `${k} layers capture ${pct}% of energy — drag past k = 6 to resolve the curved arch.`
                : energy < ENOUGH
                  ? `At k = ${k}, the round-headed arch and side windows emerge cleanly.`
                  : `Eckart-Young optimal: ${pct}% of detail preserved with ${((mem.factored / mem.full) * 100).toFixed(1)}% of storage.`;
          engraveText(ctx, statusMsg, (lx0 + LAYOUT.leftCard[2]) / 2, ly1 - 44, {
            font: FONTS.roman,
            size: 16,
            italic: true,
            color: PAL.inkSoft,
          });

          // Rank Slider Labels
          engraveText(ctx, "RANK k", LAYOUT.slider.x0, LAYOUT.slider.y - 22, {
            font: FONTS.roman,
            size: 13,
            weight: 600,
            track: 0.14,
            align: "left",
          });
          engraveText(ctx, "keys [ / ]", LAYOUT.slider.x1, LAYOUT.slider.y - 22, {
            font: FONTS.roman,
            size: 13,
            italic: true,
            color: PAL.inkSoft,
            align: "right",
          });
          LADDER.forEach((rankVal, idx) => {
            const txPos =
              LAYOUT.slider.x0 +
              (idx / (LADDER.length - 1)) * (LAYOUT.slider.x1 - LAYOUT.slider.x0);
            const active = rankVal === k;
            engraveText(ctx, String(rankVal), txPos, LAYOUT.slider.y + 36, {
              font: FONTS.roman,
              size: active ? 16 : 14,
              weight: active ? 700 : 400,
              color: active ? PAL.ink : PAL.inkSoft,
            });
          });

          // Top-right Panel: Three-Stage Plotted Decomposition (Vᵀ → Σ → U)
          const [vx0, vy0] = LAYOUT.svdCard;
          engraveText(ctx, "THREE-STAGE DECOMPOSITION  (A = U Σ Vᵀ)", vx0 + 24, vy0 + 32, {
            font: FONTS.roman,
            size: 14,
            weight: 600,
            track: 0.12,
            align: "left",
          });
          const stageMeta = [
            { c: LAYOUT.stages.s1, title: "1. Turn (Vᵀ)", sub: "v₁, v₂ → axes", active: stNow === 0 },
            { c: LAYOUT.stages.s2, title: "2. Stretch (Σ)", sub: "σ₁=2.47, σ₂=0.77", active: stNow === 1 },
            { c: LAYOUT.stages.s3, title: "3. Turn again (U)", sub: "into A(circle)", active: stNow === 2 },
          ];
          stageMeta.forEach(({ c, title, sub: subLbl, active }) => {
            engraveText(ctx, title, c[0], c[1] - 100, {
              font: FONTS.roman,
              size: 16,
              weight: active ? 700 : 600,
              color: active ? SKETCH.coral : PAL.ink,
            });
            engraveText(ctx, subLbl, c[0], c[1] + 108, {
              font: FONTS.roman,
              size: 14,
              italic: true,
              color: PAL.inkSoft,
            });
          });
          engraveText(ctx, "→", (LAYOUT.stages.s1[0] + LAYOUT.stages.s2[0]) / 2, LAYOUT.stages.s1[1] + 6, {
            font: FONTS.roman,
            size: 22,
            color: PAL.inkSoft,
          });
          engraveText(ctx, "→", (LAYOUT.stages.s2[0] + LAYOUT.stages.s3[0]) / 2, LAYOUT.stages.s1[1] + 6, {
            font: FONTS.roman,
            size: 22,
            color: PAL.inkSoft,
          });

          // Mid-right Panel: Singular-Value Spectrum & Storage Summary
          engraveText(ctx, "SINGULAR-VALUE SPECTRUM (σ₁ .. σ₁₂)", sx0 + 24, sy0 + 32, {
            font: FONTS.roman,
            size: 14,
            weight: 600,
            track: 0.12,
            align: "left",
          });
          for (let i = 0; i < SPEC_COUNT; i++) {
            const xC = bxStart + (i + 0.5) * slotW;
            const kept = i < k;
            engraveText(ctx, String(i + 1), xC, byBase + 20, {
              font: FONTS.roman,
              size: 13,
              weight: kept ? 700 : 400,
              color: kept ? PAL.ink : PAL.inkSoft,
            });
          }
          engraveText(ctx, `kept: k = ${k}`, 1545, sy0 + 82, {
            font: FONTS.roman,
            size: 18,
            weight: 700,
            color: SKETCH.coral,
            align: "left",
          });
          engraveText(
            ctx,
            `storage: ${mem.factored.toLocaleString("en-US")} / ${mem.full.toLocaleString("en-US")}`,
            1545,
            sy0 + 114,
            { font: FONTS.roman, size: 16, align: "left" },
          );
          engraveText(ctx, `energy kept: ${(energy * 100).toFixed(1)}%`, 1545, sy0 + 144, {
            font: FONTS.roman,
            size: 16,
            align: "left",
          });
          engraveText(ctx, `error ‖A − A${sub(k)}‖ = ${err.toFixed(2)}`, 1545, sy0 + 174, {
            font: FONTS.roman,
            size: 16,
            italic: true,
            color: PAL.inkSoft,
            align: "left",
          });

          // ---- Layer 4: Coral explaining marks & tactile handle
          // Coral major semi-axis on Stage 2 (Σ) and Stage 3 (U)
          for (const [c, s] of [
            [LAYOUT.stages.s2, 2],
            [LAYOUT.stages.s3, 3],
          ] as const) {
            const m = mapAtStage(st, s);
            const a1 = apply(m, v1);
            const p0: Pt = [c[0] - a1[0] * LAYOUT.stages.scale, c[1] + a1[1] * LAYOUT.stages.scale];
            const p1: Pt = [c[0] + a1[0] * LAYOUT.stages.scale, c[1] - a1[1] * LAYOUT.stages.scale];
            coralLine(ctx, [p0, p1], { w: 2.5 });
          }
          // Coral rotation cue on Stage 1 (Vᵀ)
          coralArrow(
            ctx,
            [LAYOUT.stages.s1[0] + 44, LAYOUT.stages.s1[1] - 32],
            [LAYOUT.stages.s1[0] + 54, LAYOUT.stages.s1[1] - 4],
            { w: 1.8, head: 6, curve: 8 },
          );

          // Coral callout placed in open whitespace beside the facade pointing to the arch region
          if (k === 1) {
            coralCallout(
              ctx,
              [LAYOUT.facadeCentre[0] + 150, LAYOUT.facadeCentre[1] + 55],
              [765, 675],
              ["Arch vanishes at rank 1", "Curves need k ≥ 6 layers."],
              { curve: -12, size: 14 },
            );
          } else if (k >= ARCH_K) {
            coralCallout(
              ctx,
              [LAYOUT.facadeCentre[0] + 150, LAYOUT.facadeCentre[1] + 55],
              [765, 675],
              ["Arch & windows resolved", `Rank ${k} keeps ${pct}% energy.`],
              { curve: -12, size: 14 },
            );
          }

          const [hx, hy] = rankSlider.position();
          sketchHandle(ctx, hx, hy, { active: rankSlider.dragging, r: 10.5 });

          return false;
        },
      };
    },
    [],
  );

  return (
    <PlateStage
      mount={mount}
      label="SVD and low rank: three-stage decomposition and low-rank facade approximation"
      steps={steps}
    />
  );
}
