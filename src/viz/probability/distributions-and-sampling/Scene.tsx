"use client";

/**
 * DistributionsScene — The hopper and the ramp board: frozen 1920 × 1080 layout,
 * the single hold control on the hopper gate (draw: false), per-step START wiring,
 * checkMet reporting, caption box, legend, border, running head "Sampling", and the
 * five drawn elements (u-rule, hopper & gate, ramp board, floor & bins, Fig. 3 inset).
 * Never reads host.pull.
 */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateHost, type PlateMount } from "@/viz/plate/PlateStage";
import { createHold } from "@/viz/plate/controls/index.js";
import {
  B,
  FONTS,
  SKETCH,
  Wash,
  borderInk,
  constructCross,
  constructGrid,
  constructLine,
  coralArrow,
  coralCallout,
  coralLine,
  engraveText,
  offsetBlock,
  sketchHandle,
  titleHighlight,
} from "@/viz/plate/engine/index.js";
import { START, checkMet, type Seen } from "./checks";
import {
  DEFAULT_SEED,
  PILE_N,
  WINDOW,
  distributions,
  drawGrains,
  pileCounts,
  type DistributionId,
} from "./model";
import { RULE, drawURule, labelURule, yForU } from "./draw-u-rule";
import { drawGate, drawHopper, labelGateReadout } from "./draw-hopper-gate";
import { BOARD, drawGrainPaths, drawRampBoard, labelRampBoard, uToBoard, xToBoard } from "./draw-ramp-board";
import {
  FLOOR,
  buildDensityWash,
  densityCurvePoints,
  drawDensityCurve,
  drawFloor,
  drawPile,
  labelFloor,
  scalePeak,
  xToFloor,
} from "./draw-floor-bins";
import { drawInset, labelInset } from "./draw-inset";

export const LAYOUT = {
  border: [70, 44, 1850, 1016] as const,
  head: [120, 90] as const,
  rule: { x: 215, yTop: 160, yBot: 760 } as const,
  hopper: [300, 140, 560, 265] as const,
  gate: { x: 430, y: 262, r: 85, throatY: 258 } as const,
  board: [560, 330, 1500, 700] as const,
  floor: { x0: 560, x1: 1500, y: 942, binW: 23.5, maxPileH: 220 } as const,
  inset: [1550, 150, 1815, 420] as const,
  legend: [1545, 480, 270, 240] as const,
} as const;

/** Rate in hold-units per second: 0 → 1 (2,000 grains) takes 2.5 s; 1,000 grains in 1.25 s. */
const POUR_RATE = 0.4;

const freshSeen = (): Seen => ({ poured: false });

export default function DistributionsScene() {
  const lesson = useMemo(() => findLesson("distributions-and-sampling"), []);
  const steps = lesson?.steps ?? [];

  const mount: PlateMount = useMemo(
    () => (host: PlateHost) => {
      let border: B.Ink | null = null;
      let stepIdx = 0;
      let board: DistributionId = START[0].board;
      let showDensity = START[0].showDensity;
      let showInset = START[0].showInset;
      let n = Math.round(START[0].hold * PILE_N);
      let settled = true;
      let seen = freshSeen();
      let auto = true;

      // Precompute seeded grains per board once so every pour is exact and deterministic.
      const grainsByBoard: Record<DistributionId, readonly { u: number; x: number }[]> = {
        normal: drawGrains(distributions.normal, PILE_N, DEFAULT_SEED),
        exponential: drawGrains(distributions.exponential, PILE_N, DEFAULT_SEED),
        bimodal: drawGrains(distributions.bimodal, PILE_N, DEFAULT_SEED),
      };
      const xsByBoard: Record<DistributionId, readonly number[]> = {
        normal: grainsByBoard.normal.map((g) => g.x),
        exponential: grainsByBoard.exponential.map((g) => g.x),
        bimodal: grainsByBoard.bimodal.map((g) => g.x),
      };
      const peakByBoard: Record<DistributionId, number> = {
        normal: scalePeak(distributions.normal, pileCounts(xsByBoard.normal)),
        exponential: scalePeak(distributions.exponential, pileCounts(xsByBoard.exponential)),
        bimodal: scalePeak(distributions.bimodal, pileCounts(xsByBoard.bimodal)),
      };

      const gate = createHold(host.sheet, {
        at: [LAYOUT.gate.x, LAYOUT.gate.y],
        r: LAYOUT.gate.r,
        label: "hold to pour grain",
        rate: POUR_RATE,
        decay: 0,
        valueText: (v: number) => `hold to pour grain; n draws: ${Math.round(v * PILE_N)} of 2,000`,
        draw: false,
      });

      let ruleInk: B.Ink | null = null;
      let ruleKey = -1;
      let hopperInk: B.Ink | null = null;
      let gateInk: B.Ink | null = null;
      let gateKey = "";
      let boardInk: B.Ink | null = null;
      let boardKey = "";
      let pathsInk: B.Ink | null = null;
      let pathsKey = "";
      let floorInk: B.Ink | null = null;
      let pileInk: B.Ink | null = null;
      let pileKey = "";
      let densityInk: B.Ink | null = null;
      let densityWash: Wash | null = null;
      let densityKey = "";
      let insetInk: B.Ink | null = null;

      const cutBorder = () => {
        border = new B.Ink();
        borderInk(border, [...LAYOUT.border]);
        border.instant("main");
        border.build();
      };
      const cutRule = () => {
        const k = Math.round((n / PILE_N) * 50);
        if (k === ruleKey && ruleInk) return;
        ruleKey = k;
        ruleInk = new B.Ink();
        drawURule(ruleInk, n);
        ruleInk.instant("main");
        ruleInk.build();
      };
      const cutHopper = () => {
        hopperInk = new B.Ink();
        drawHopper(hopperInk);
        hopperInk.instant("main");
        hopperInk.build();
      };
      const cutGate = () => {
        const pouring = gate.dragging && n < PILE_N;
        const k = `${gate.dragging ? 1 : 0}:${pouring ? 1 : 0}`;
        if (k === gateKey && gateInk) return;
        gateKey = k;
        gateInk = new B.Ink();
        drawGate(gateInk, gate.dragging, n);
        gateInk.instant("main");
        gateInk.build();
      };
      const cutBoard = () => {
        if (board === boardKey && boardInk) return;
        boardKey = board;
        boardInk = new B.Ink();
        drawRampBoard(boardInk, distributions[board]);
        boardInk.instant("main");
        boardInk.build();
      };
      const cutPaths = () => {
        const k = `${board}:${n}`;
        if (k === pathsKey && pathsInk) return;
        pathsKey = k;
        pathsInk = new B.Ink();
        drawGrainPaths(pathsInk, grainsByBoard[board], n);
        pathsInk.instant("main");
        pathsInk.build();
      };
      const cutFloor = () => {
        floorInk = new B.Ink();
        drawFloor(floorInk);
        floorInk.instant("main");
        floorInk.build();
      };
      const cutPile = () => {
        const k = `${board}:${n}`;
        if (k === pileKey && pileInk) return;
        pileKey = k;
        pileInk = new B.Ink();
        drawPile(pileInk, pileCounts(xsByBoard[board].slice(0, n)), peakByBoard[board]);
        pileInk.instant("main");
        pileInk.build();
      };
      const cutDensity = () => {
        const k = `${board}:${showDensity ? 1 : 0}`;
        if (k === densityKey) return;
        densityKey = k;
        if (!showDensity) {
          densityInk = null;
          densityWash = null;
          return;
        }
        densityInk = new B.Ink();
        drawDensityCurve(densityInk, distributions[board], peakByBoard[board]);
        densityInk.instant("main");
        densityInk.build();
        densityWash = buildDensityWash(distributions[board], peakByBoard[board]);
      };
      const cutInset = () => {
        insetInk = new B.Ink();
        drawInset(insetInk);
        insetInk.instant("main");
        insetInk.build();
      };

      const feed = () => {
        host.report({
          met: checkMet({ step: stepIdx, controls: { n }, settled, seen }),
          notes: [],
        });
      };

      const watchGate = (v: number) => {
        n = Math.round(v * PILE_N);
        if (!auto && n > 0) seen.poured = true;
        cutRule();
        cutGate();
        cutPaths();
        cutPile();
        feed();
      };

      host.controls.add(gate);
      gate.onChange(watchGate);

      host.onStep((idx: number) => {
        stepIdx = Math.max(0, Math.min(START.length - 1, idx));
        const st = START[stepIdx];
        board = st.board;
        showDensity = st.showDensity;
        showInset = st.showInset;
        seen = freshSeen();
        auto = true;
        gate.set(st.hold);
        auto = false;
        settled = !gate.dragging;
        cutRule();
        cutGate();
        cutBoard();
        cutPaths();
        cutPile();
        cutDensity();
        feed();
        host.sheet.invalidate();
      });

      // Poll gate.dragging so settled updates immediately when the reader presses or releases.
      host.sheet.onFrame(() => {
        const s = !gate.dragging;
        if (s !== settled) {
          settled = s;
          cutGate();
          feed();
        }
        return false;
      });

      cutBorder();
      cutRule();
      cutHopper();
      cutGate();
      cutBoard();
      cutPaths();
      cutFloor();
      cutPile();
      cutDensity();
      cutInset();

      host.legend(LAYOUT.legend);
      host.ready();

      return {
        build() {
          ruleKey = -1;
          gateKey = "";
          boardKey = "";
          pathsKey = "";
          pileKey = "";
          densityKey = "";
          cutBorder();
          cutRule();
          cutHopper();
          cutGate();
          cutBoard();
          cutPaths();
          cutFloor();
          cutPile();
          cutDensity();
          cutInset();
        },
        draw(ctx: CanvasRenderingContext2D) {
          if (!border) return false;
          const dist = distributions[board];
          const fPeak = peakByBoard[board];

          // ---- Layer 1: Off-register chalky colour blocks (strictly UNDER graphite)
          titleHighlight(ctx, LAYOUT.head[0], LAYOUT.head[1], "DISTRIBUTIONS", { size: 26, track: 0.12 });

          const rampPts: [number, number][] = [];
          for (let i = 0; i <= 48; i++) {
            const x = WINDOW[0] + ((WINDOW[1] - WINDOW[0]) * i) / 48;
            rampPts.push([xToBoard(x), uToBoard(dist.cdf(x))]);
          }
          offsetBlock(
            ctx,
            [...rampPts, [BOARD.x1, BOARD.y1], [BOARD.x0, BOARD.y1]],
            SKETCH.ochre,
            { dx: 6, dy: 5, alpha: 0.22, seed: 3 },
          );

          if (showDensity) {
            const dPts = densityCurvePoints(dist, fPeak);
            offsetBlock(
              ctx,
              [...dPts, [FLOOR.x1, FLOOR.y], [FLOOR.x0, FLOOR.y]],
              SKETCH.mustard,
              { dx: 6, dy: 5, alpha: 0.28, seed: 5 },
            );
          }

          // ---- Layer 2: Light construction graphite (#a8998a, overshooting guides)
          constructGrid(
            ctx,
            [BOARD.x0, BOARD.y0, BOARD.x1, BOARD.y1],
            (BOARD.x1 - BOARD.x0) / 8,
            (BOARD.y1 - BOARD.y0) / 4,
            { alpha: 0.28, overshoot: 8 },
          );
          constructGrid(
            ctx,
            [FLOOR.x0, FLOOR.y - FLOOR.maxPileH, FLOOR.x1, FLOOR.y],
            (FLOOR.x1 - FLOOR.x0) / 8,
            FLOOR.maxPileH / 4,
            { alpha: 0.24, overshoot: 8 },
          );
          for (const uTick of [0, 0.5, 1]) {
            constructLine(ctx, [RULE.x, yForU(uTick)], [BOARD.x0, uToBoard(uTick)], {
              overshoot: 8,
              dashed: true,
              alpha: 0.45,
            });
          }
          for (const xTick of [-2, 0, 2]) {
            constructLine(ctx, [xToBoard(xTick), BOARD.y1], [xToFloor(xTick), FLOOR.y], {
              overshoot: 6,
              dashed: true,
              alpha: 0.42,
            });
          }
          constructCross(ctx, xToBoard(0), uToBoard(0.5), { size: 9 });
          constructCross(ctx, xToFloor(0), FLOOR.y, { size: 9 });

          // ---- Layer 3: Plotted dark graphite, wash, and lettering
          border.draw(ctx, Infinity);
          engraveText(ctx, "DISTRIBUTIONS AND SAMPLING", LAYOUT.head[0], LAYOUT.head[1], {
            font: FONTS.roman,
            size: 26,
            weight: 600,
            track: 0.12,
            align: "left",
          });
          engraveText(ctx, "What does it mean to draw a number from a distribution?", LAYOUT.head[0], LAYOUT.head[1] + 26, {
            font: FONTS.roman,
            size: 18,
            italic: true,
            weight: 400,
            align: "left",
          });
          ruleInk?.draw(ctx, Infinity);
          labelURule(ctx);
          hopperInk?.draw(ctx, Infinity);
          gateInk?.draw(ctx, Infinity);
          labelGateReadout(ctx, n);
          boardInk?.draw(ctx, Infinity);
          pathsInk?.draw(ctx, Infinity);
          labelRampBoard(ctx);
          densityWash?.draw(ctx, Infinity);
          floorInk?.draw(ctx, Infinity);
          pileInk?.draw(ctx, Infinity);
          densityInk?.draw(ctx, Infinity);
          labelFloor(ctx);
          if (showInset) {
            insetInk?.draw(ctx, Infinity);
            labelInset(ctx);
          }

          // ---- Layer 4: Coral explaining marks & tactile handle
          if (showDensity) {
            coralLine(ctx, densityCurvePoints(dist, fPeak), { w: 2.5 });
          }

          const uRef = board === "exponential" ? 0.55 : 0.65;
          const xRef = Math.max(WINDOW[0] + 0.1, Math.min(WINDOW[1] - 0.1, dist.quantile(uRef)));
          const qx = xToBoard(xRef);
          const qy = uToBoard(uRef);
          coralLine(
            ctx,
            [
              [RULE.x, yForU(uRef)],
              [BOARD.x0, qy],
              [qx, qy],
            ],
            { w: 1.9, dashed: true },
          );
          coralArrow(ctx, [qx, qy], [xToFloor(xRef), FLOOR.y - 6], { w: 2.0, head: 7 });
          ctx.save();
          ctx.fillStyle = SKETCH.coral;
          ctx.beginPath();
          ctx.arc(qx, qy, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          coralCallout(
            ctx,
            [qx, qy],
            [585, 178],
            ["Steep CDF slope -> dense landings", "Equal steps in u crowd into narrow x bins."],
            { curve: -14 },
          );

          sketchHandle(ctx, LAYOUT.gate.x, LAYOUT.gate.y, { active: gate.dragging, r: 12 });

          return false;
        },
      };
    },
    [],
  );

  return <PlateStage mount={mount} label="Distributions and sampling" steps={steps} />;
}
