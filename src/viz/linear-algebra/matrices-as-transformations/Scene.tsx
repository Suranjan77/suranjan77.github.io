"use client";

import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateHost, type PlateMount, type PlateScene } from "@/viz/plate/PlateStage";
import { createChoice, createPathHandle } from "@/viz/plate/controls/index.js";
import { B, FONTS, borderInk, engraveText } from "@/viz/plate/engine/index.js";
import { START, TURN_AWAY_DEG, checkMet, type Seen } from "./checks";
import { drawBenchBase, drawTurnHead } from "./draw-bench";
import { createBlockRig } from "./draw-block";
import { drawFootprintInk, drawFootprintOverlay } from "./draw-footprint";
import { drawOrderPlate, drawOrderPlateText } from "./draw-order-plate";
import { drawStripFrame, drawStripText, formatDet } from "./draw-strip";
import { MAX_TURN_DEG, det3, matrixForStep, settingForStep, type OrderId } from "./model";

export const LAYOUT = Object.freeze({
  border: [70, 44, 1850, 1036] as const,
  head: [120, 88] as const,
  title: [690, 118] as const,
  question: [690, 152] as const,
  bench: [200, 640, 1180, 960] as const,
  swanHead: [640, 560] as const,
  turnRadius: 380,
  blockView: [260, 180, 760, 520] as const,
  strip: [240, 985, 1140, 1030] as const,
  detAt: [1180, 1005] as const,
  legend: [1330, 150, 480, 210] as const,
  cradles: [1330, 390, 1780, 595] as const,
  orderPlate: [1330, 620, 1620, 720] as const,
  footprint: [1330, 800, 1660, 980] as const,
  captionBox: [1300, 1000, 520, 36] as const,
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
        host.report({
          met: checkMet({ step, controls: ctrl, settled, seen }),
          notes: [],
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
      host.captionBox(LAYOUT.captionBox, "left");
      host.ready();

      return {
        build() {
          cut();
        },
        draw(ctx: CanvasRenderingContext2D) {
          const A = matrixForStep(step, ctrl.order);
          const active = settingForStep(step, ctrl.order);
          const d = det3(A);

          if (blockRig) {
            blockRig.update(A, ctrl.turnDeg, LAYOUT.blockView);
            blockRig.render();
          }

          ink?.draw(ctx, Infinity);
          headInk?.draw(ctx, Infinity);
          stripInk?.draw(ctx, Infinity);
          drawStripText(ctx, active, d);
          orderInk?.draw(ctx, Infinity);
          drawOrderPlateText(ctx, ctrl.order, step);
          drawFootprintOverlay(ctx, A);
          planInk?.draw(ctx, Infinity);

          engraveText(ctx, "Space", LAYOUT.head[0], LAYOUT.head[1], {
            font: FONTS.roman,
            size: 22,
            track: 0.14,
            align: "left",
          });
          engraveText(ctx, "Matrices as transformations", LAYOUT.title[0], LAYOUT.title[1], {
            font: FONTS.roman,
            size: 36,
            weight: 600,
            track: 0.04,
            align: "center",
          });
          engraveText(ctx, "What does a matrix do to space?", LAYOUT.question[0], LAYOUT.question[1], {
            font: FONTS.roman,
            italic: true,
            size: 22,
            weight: 400,
            align: "center",
          });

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
