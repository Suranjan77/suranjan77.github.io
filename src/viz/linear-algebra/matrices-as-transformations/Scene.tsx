"use client";

import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateHost, type PlateMount, type PlateScene } from "@/viz/plate/PlateStage";
import { createChoice, createPathHandle } from "@/viz/plate/controls/index.js";
import {
  B,
  FONTS,
  SKETCH,
  borderInk,
  constructCross,
  constructGrid,
  constructLine,
  coralArrow,
  engraveText,
  offsetBlock,
  sketchHandle,
  titleHighlight,
} from "@/viz/plate/engine/index.js";
import { START, TURN_AWAY_DEG, checkMet, type Seen } from "./checks";
import { drawBenchBase, drawTurnHead } from "./draw-bench";
import { createBlockRig } from "./draw-block";
import { PLAN, drawFootprintInk, drawFootprintOverlay, planPolygon } from "./draw-footprint";
import { ORDER_BOX, drawOrderPlate, drawOrderPlateText } from "./draw-order-plate";
import { STRIP, drawStripFrame, drawStripText, formatDet, slotCentreX } from "./draw-strip";
import { MAX_TURN_DEG, STRIP_SETTINGS, det3, matrixForStep, settingForStep, type OrderId } from "./model";

export const LAYOUT = Object.freeze({
  border: [70, 44, 1850, 1016] as const,
  head: [120, 84] as const,
  title: [120, 84] as const,
  question: [120, 112] as const,
  bench: [200, 640, 1180, 915] as const,
  swanHead: [640, 560] as const,
  turnRadius: 330,
  blockView: [280, 175, 720, 445] as const,
  strip: [200, 932, 1040, 976] as const,
  detAt: [1095, 960] as const,
  legend: [1330, 150, 480, 210] as const,
  cradles: [1330, 390, 1780, 595] as const,
  orderPlate: [1330, 620, 1620, 720] as const,
  footprint: [1330, 800, 1660, 980] as const,
});

export function degFromPath(p: number): number {
  return (p - 0.5) * 2 * MAX_TURN_DEG;
}

export function pathFromDeg(deg: number): number {
  return 0.5 + deg / (2 * MAX_TURN_DEG);
}

export function turnArcPoint(p: number): [number, number] {
  const rad = (degFromPath(p) * Math.PI) / 180;
  return [
    LAYOUT.swanHead[0] + LAYOUT.turnRadius * Math.sin(rad),
    LAYOUT.swanHead[1] + LAYOUT.turnRadius * Math.cos(rad),
  ];
}

export default function MatricesScene() {
  const lesson = useMemo(() => findLesson("matrices-as-transformations"), []);
  const steps = lesson?.steps ?? [];

  const mount = useMemo<PlateMount>(
    () => (host: PlateHost): PlateScene => {
      let step = host.step;
      let auto = false;
      let settled = true;
      let ctrl: { turnDeg: number; order: OrderId } = { ...START[0] };
      let seen: Seen = { turnedAway: false, turnTotalDeg: 0, abSeen: true, baSeen: false };

      let ink: B.Ink | null = null;
      let headInk: B.Ink | null = null;
      let headKey = Number.NaN;
      let stripInk: B.Ink | null = null;
      let orderInk: B.Ink | null = null;
      let planInk: B.Ink | null = null;

      const blockRig = createBlockRig(host.sheet, LAYOUT.blockView);

      const cut = () => {
        const next = new B.Ink();
        borderInk(next, [...LAYOUT.border]);
        drawBenchBase(next);
        next.instant("main");
        next.instant("bench-wood");
        next.build();
        ink = next;
      };

      const recutHead = (deg: number) => {
        const key = Math.round(deg * 2);
        if (key === headKey && headInk) return;
        headKey = key;
        const next = new B.Ink();
        drawTurnHead(next, deg);
        next.instant("turn-head");
        next.build();
        headInk = next;
      };

      const recutStrip = () => {
        const active = settingForStep(step, ctrl.order);
        const d = det3(matrixForStep(step, ctrl.order));
        const next = new B.Ink();
        drawStripFrame(next, active, d);
        next.instant("strip-frame");
        next.build();
        stripInk = next;
        host.describe(`det A equals ${formatDet(d)}`);
      };

      const recutOrder = () => {
        const next = new B.Ink();
        drawOrderPlate(next, ctrl.order, step);
        next.instant("order-plate");
        next.build();
        orderInk = next;
      };

      const recutPlan = () => {
        const A = matrixForStep(step, ctrl.order);
        const next = new B.Ink();
        drawFootprintInk(next, A);
        next.instant("footprint-plan");
        next.build();
        planInk = next;
      };

      const feed = () => {
        const d = det3(matrixForStep(step, ctrl.order));
        const active = settingForStep(step, ctrl.order);
        host.report({
          met: checkMet({ step, controls: ctrl, settled, seen }),
          notes: [`det A = ${formatDet(d)} · ${active}`],
        });
      };

      const turnRail = createPathHandle(host.sheet, {
        path: turnArcPoint,
        label: "the bench turns, 50 degrees either way",
        init: 0.5,
        play: false,
        draw: false,
        valueText: (p: number) => `bench turned ${Math.round(degFromPath(p))} degrees`,
      });

      const orderToggle = createChoice(host.sheet, {
        options: [
          { id: "AB", label: "turn then shear", at: [1405, 670] },
          { id: "BA", label: "shear then turn", at: [1545, 670] },
        ],
        label: "swap the order of the two rules",
        init: "AB",
        grab: 75,
        draw: false,
      });

      host.controls.add(turnRail);
      host.controls.add(orderToggle);

      const watchTurn = (p: number) => {
        if (auto) return;
        const nextDeg = degFromPath(p);
        seen.turnTotalDeg += Math.abs(nextDeg - ctrl.turnDeg);
        if (Math.abs(nextDeg) >= TURN_AWAY_DEG) seen.turnedAway = true;
        ctrl.turnDeg = nextDeg;
        recutHead(nextDeg);
        feed();
      };

      const watchOrder = (id: string) => {
        if (auto) return;
        const nextOrder = id as OrderId;
        ctrl.order = nextOrder;
        if (nextOrder === "AB") seen.abSeen = true;
        if (nextOrder === "BA") seen.baSeen = true;
        recutStrip();
        recutOrder();
        recutPlan();
        feed();
      };

      auto = true;
      const offTurn = turnRail.onChange(watchTurn);
      const offOrder = orderToggle.onChange(watchOrder);
      auto = false;

      host.onKey((e) => {
        if (e.key === "[") {
          e.preventDefault();
          turnRail.set(pathFromDeg(Math.max(-MAX_TURN_DEG, ctrl.turnDeg - 5)), false);
          host.sheet.invalidate();
        } else if (e.key === "]") {
          e.preventDefault();
          turnRail.set(pathFromDeg(Math.min(MAX_TURN_DEG, ctrl.turnDeg + 5)), false);
          host.sheet.invalidate();
        } else if (
          e.key === " " &&
          (document.activeElement === orderToggle.proxy ||
            (step === 4 && document.activeElement === host.canvas))
        ) {
          e.preventDefault();
          orderToggle.set(ctrl.order === "AB" ? "BA" : "AB");
          host.sheet.invalidate();
        }
      });

      const offFrame = host.sheet.onFrame(() => {
        const nextSettled = Math.abs(turnRail.value - turnRail.target) < 1e-9;
        if (nextSettled !== settled) {
          settled = nextSettled;
          feed();
        }
        return false;
      });

      cut();
      recutHead(ctrl.turnDeg);
      recutStrip();
      recutOrder();
      recutPlan();

      host.onStep((idx) => {
        step = idx;
        seen = { turnedAway: false, turnTotalDeg: 0, abSeen: true, baSeen: false };
        const s = START[idx] ?? START[0];
        auto = true;
        ctrl = { turnDeg: s.turnDeg, order: s.order };
        turnRail.set(pathFromDeg(s.turnDeg), true);
        orderToggle.set(s.order);
        auto = false;
        recutHead(ctrl.turnDeg);
        recutStrip();
        recutOrder();
        recutPlan();
        feed();
        host.sheet.invalidate();
      });

      host.legend(LAYOUT.legend);
      host.ready();

      return {
        build() {
          cut();
        },
        draw(ctx: CanvasRenderingContext2D) {
          const A = matrixForStep(step, ctrl.order);
          const active = settingForStep(step, ctrl.order);
          const d = det3(A);
          const fp = planPolygon(A);
          const [hx, hy] = turnArcPoint(turnRail.value);

          if (blockRig) {
            blockRig.update(A, ctrl.turnDeg, LAYOUT.blockView);
            blockRig.render();
          }

          // ---- Layer 1: Off-register chalky colour blocks (strictly UNDER graphite)
          titleHighlight(ctx, LAYOUT.title[0], LAYOUT.title[1], 210);

          const activeIdx = STRIP_SETTINGS.findIndex((s) => s.id === active);
          if (activeIdx >= 0) {
            const slotW = (STRIP.x1 - STRIP.x0) / STRIP_SETTINGS.length;
            const scx = slotCentreX(activeIdx);
            const halfW = slotW * 0.44;
            offsetBlock(
              ctx,
              [
                [scx - halfW, STRIP.y0 + 5],
                [scx + halfW, STRIP.y0 + 5],
                [scx + halfW, STRIP.y1 - 5],
                [scx - halfW, STRIP.y1 - 5],
              ],
              SKETCH.mustard,
              { dx: 4, dy: 3, alpha: 0.44, seed: 13 },
            );
          }

          const orderLeafX = ctrl.order === "AB" ? ORDER_BOX.abX : ORDER_BOX.baX;
          offsetBlock(
            ctx,
            [
              [orderLeafX - 54, ORDER_BOX.cy - 32],
              [orderLeafX + 54, ORDER_BOX.cy - 32],
              [orderLeafX + 54, ORDER_BOX.cy + 32],
              [orderLeafX - 54, ORDER_BOX.cy + 32],
            ],
            SKETCH.mustard,
            { dx: 4, dy: 3, alpha: step === 4 ? 0.48 : 0.34, seed: 17 },
          );

          offsetBlock(ctx, fp.pts, fp.reversed ? SKETCH.rose : SKETCH.sage, {
            dx: 5,
            dy: 4,
            alpha: 0.3,
            seed: 21,
          });

          // ---- Layer 2: Light construction graphite on 2D footprint study
          constructGrid(
            ctx,
            [
              PLAN.ox - PLAN.scale,
              PLAN.oy - PLAN.scale * 2,
              PLAN.ox + PLAN.scale * 2,
              PLAN.oy + PLAN.scale,
            ],
            PLAN.scale,
            PLAN.scale,
            { alpha: 0.28, overshoot: 6 },
          );
          constructCross(ctx, PLAN.ox, PLAN.oy, { size: 12 });
          const u00: [number, number] = [PLAN.ox, PLAN.oy];
          const u10: [number, number] = [PLAN.ox + PLAN.scale, PLAN.oy];
          const u11: [number, number] = [PLAN.ox + PLAN.scale, PLAN.oy - PLAN.scale];
          const u01: [number, number] = [PLAN.ox, PLAN.oy - PLAN.scale];
          constructLine(ctx, u00, u10, { overshoot: 4, dashed: true, alpha: 0.45 });
          constructLine(ctx, u10, u11, { overshoot: 4, dashed: true, alpha: 0.45 });
          constructLine(ctx, u11, u01, { overshoot: 4, dashed: true, alpha: 0.45 });
          constructLine(ctx, u01, u00, { overshoot: 4, dashed: true, alpha: 0.45 });

          // ---- Layer 3: Plotted ink and lettering
          ink?.draw(ctx, Infinity);
          headInk?.draw(ctx, Infinity);
          stripInk?.draw(ctx, Infinity);
          drawStripText(ctx, active, d);
          orderInk?.draw(ctx, Infinity);
          drawOrderPlateText(ctx, ctrl.order, step);
          drawFootprintOverlay(ctx, A);
          planInk?.draw(ctx, Infinity);

          engraveText(ctx, "MATRICES AS TRANSFORMATIONS", LAYOUT.title[0], LAYOUT.title[1], {
            font: FONTS.roman,
            size: 26,
            weight: 600,
            track: 0.12,
            align: "left",
          });
          engraveText(ctx, "What does a matrix actually do to space?", LAYOUT.question[0], LAYOUT.question[1], {
            font: FONTS.roman,
            italic: true,
            size: 18,
            weight: 400,
            align: "left",
          });

          // ---- Layer 4: Coral oriented basis vectors (Ae₁, Ae₂) & tactile turn-arc handle
          coralArrow(ctx, fp.pts[0], fp.pts[1], { w: 2.1, head: 6.5 });
          coralArrow(ctx, fp.pts[0], fp.pts[3], { w: 2.1, head: 6.5 });
          if (Math.hypot(fp.pts[1][0] - fp.pts[0][0], fp.pts[1][1] - fp.pts[0][1]) > 14) {
            engraveText(ctx, "Ae₁", fp.pts[1][0] + 10, fp.pts[1][1] + 12, {
              font: FONTS.roman,
              size: 12,
              italic: true,
              weight: 600,
              color: SKETCH.coral,
              align: "left",
            });
          }
          if (Math.hypot(fp.pts[3][0] - fp.pts[0][0], fp.pts[3][1] - fp.pts[0][1]) > 14) {
            engraveText(ctx, "Ae₂", fp.pts[3][0] - 8, fp.pts[3][1] - 8, {
              font: FONTS.roman,
              size: 12,
              italic: true,
              weight: 600,
              color: SKETCH.coral,
              align: "right",
            });
          }

          sketchHandle(ctx, hx, hy, { active: turnRail.dragging, r: 12 });

          return false;
        },
        dispose() {
          offTurn();
          offOrder();
          offFrame();
          blockRig?.dispose();
        },
      };
    },
    [],
  );

  return <PlateStage mount={mount} label="Matrices as transformations" steps={steps} />;
}
