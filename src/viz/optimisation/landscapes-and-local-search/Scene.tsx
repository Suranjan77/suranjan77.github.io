"use client";

import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateMount } from "@/viz/plate/PlateStage";
import { createChoice, createPathHandle } from "@/viz/plate/controls/index.js";
import { B, FONTS, Wash, borderInk, engraveText } from "@/viz/plate/engine/index.js";
import {
  BUDGET,
  SCENE_SEED,
  firstRingHit,
  runSearch,
  type RingHit,
  type SearchRun,
} from "./model";
import { SPENT_TOL, START, checkMet, type Seen } from "./checks";
import { SURVEY_BOX, drawSurvey, toSurveyX, toSurveyY } from "./draw-survey";
import { drawLanterns } from "./draw-lanterns";
import { drawExpeditionLabels, drawExpeditions } from "./draw-expeditions";
import { LEDGER_BOX, drawLedger, drawLedgerText } from "./draw-ledger";
import { drawGlobalRing } from "./draw-ring";
import { LEVER_BOX, drawModeLever, drawModeLeverText } from "./draw-lever";

export { toSurveyX, toSurveyY };

export const LAYOUT = {
  border: [70, 44, 1850, 1016] as const,
  head: [120, 84] as const,
  survey: SURVEY_BOX,
  ledger: LEDGER_BOX,
  expeditionsRail: [1450, 690, 1770, 690] as const,
  marchRail: [1450, 810, 1770, 810] as const,
  modeLever: LEVER_BOX,
  captionBox: [640, 948, 720, 52] as const,
  legend: [1420, 870, 380, 110] as const,
} as const;

export default function LocalSearchScene() {
  const lesson = useMemo(() => findLesson("landscapes-and-local-search"), []);
  const steps = lesson?.steps ?? [];

  const mount: PlateMount = useMemo(
    () => (host) => {
      host.legend(LAYOUT.legend);

      let auto = false;
      let ctrl: { mode: "hill" | "random"; restarts: number; progress: number } = { ...START[0] };
      let seen: Seen = { sent: false, eightSelected: false };
      let lastSettled = true;

      let frameInk: B.Ink | null = null;
      let surveyInk: B.Ink | null = null;
      let ringInk: B.Ink | null = null;
      let ringWash: Wash | null = null;
      let lanternInk: B.Ink | null = null;
      let lanternWash: Wash | null = null;
      let expInk: B.Ink | null = null;
      let ledgerInk: B.Ink | null = null;
      let leverInk: B.Ink | null = null;
      let currentRun: SearchRun = runSearch(ctrl.mode, ctrl.restarts, BUDGET, SCENE_SEED);
      let currentHit: RingHit | null = firstRingHit(ctrl.mode, ctrl.restarts, BUDGET, SCENE_SEED);

      const expeditions = createPathHandle(host.sheet, {
        path: (p: number) => [1450 + p * 320, 690],
        label: "number of expeditions",
        snaps: 8,
        play: false,
        init: 0,
        draw: false,
        valueText: (p: number) => {
          const n = 1 + Math.round(p * 7);
          return n === 1 ? "1 expedition" : `${n} expeditions`;
        },
      });

      const march = createPathHandle(host.sheet, {
        path: (p: number) => [1450 + p * 320, 810],
        label: "send expeditions",
        snaps: 2,
        play: true,
        init: 0,
        draw: false,
        valueText: (p: number) => {
          if (p < 0.05) return "oil full";
          if (p >= 0.95) return `${BUDGET} of ${BUDGET} measures spent`;
          return `${Math.round(p * BUDGET)} of ${BUDGET} measures spent`;
        },
      });

      const mode = createChoice(host.sheet, {
        options: [
          { id: "hill", label: "feeling walk", at: [270, 970] },
          { id: "random", label: "blind walk", at: [490, 970] },
        ],
        label: "search mode",
        init: "hill",
        draw: false,
      });

      host.controls.add(expeditions);
      host.controls.add(march);
      host.controls.add(mode);

      const isSettled = () =>
        !expeditions.dragging &&
        !march.dragging &&
        !mode.dragging &&
        Math.abs(expeditions.value - expeditions.target) < 1e-3 &&
        Math.abs(march.value - march.target) < 1e-3;

      const feed = () => {
        const settled = isSettled();
        lastSettled = settled;
        host.report({
          met: checkMet({ step: host.step, controls: ctrl, settled, seen }),
          notes: [],
        });
      };

      const rebuildFigures = () => {
        currentRun = runSearch(ctrl.mode, ctrl.restarts, BUDGET, SCENE_SEED);
        currentHit = firstRingHit(ctrl.mode, ctrl.restarts, BUDGET, SCENE_SEED);

        lanternInk = new B.Ink();
        lanternWash = new Wash();
        const heads = drawLanterns(lanternInk, lanternWash, currentRun, ctrl.mode, ctrl.progress);
        lanternInk.instant("main");
        lanternInk.build();

        surveyInk = new B.Ink();
        drawSurvey(surveyInk, heads);
        surveyInk.instant("main");
        surveyInk.build();

        ringInk = new B.Ink();
        ringWash = new Wash();
        drawGlobalRing(ringInk, ringWash, currentHit, ctrl.progress);
        ringInk.instant("main");
        ringInk.build();

        expInk = new B.Ink();
        drawExpeditions(expInk, currentRun, ctrl.restarts, ctrl.progress);
        expInk.instant("main");
        expInk.build();

        ledgerInk = new B.Ink();
        drawLedger(ledgerInk, ctrl.mode, ctrl.restarts, ctrl.progress);
        ledgerInk.instant("main");
        ledgerInk.build();

        leverInk = new B.Ink();
        drawModeLever(leverInk, ctrl.mode);
        leverInk.instant("main");
        leverInk.build();
      };

      const unsubExp = expeditions.onChange((p: number) => {
        if (auto) return;
        const restarts = 1 + Math.round(p * 7);
        ctrl = { ...ctrl, restarts };
        if (restarts >= 8) seen = { ...seen, eightSelected: true };
        rebuildFigures();
        feed();
        host.sheet.invalidate();
      });

      const unsubMarch = march.onChange((p: number) => {
        if (auto) return;
        ctrl = { ...ctrl, progress: p };
        if (p >= SPENT_TOL) seen = { ...seen, sent: true };
        rebuildFigures();
        feed();
        host.sheet.invalidate();
      });

      const unsubMode = mode.onChange((id: string) => {
        if (auto) return;
        const nextMode = id === "random" ? "random" : "hill";
        ctrl = { ...ctrl, mode: nextMode };
        rebuildFigures();
        feed();
        host.sheet.invalidate();
      });

      host.onStep((stepIdx) => {
        seen = { sent: false, eightSelected: false };
        auto = true;
        const s = START[stepIdx] ?? START[0];
        ctrl = { ...s };
        expeditions.set((s.restarts - 1) / 7, true);
        march.set(s.progress, true);
        mode.set(s.mode);
        auto = false;
        rebuildFigures();
        feed();
        host.sheet.invalidate();
      });

      host.ready();

      return {
        build() {
          frameInk = new B.Ink();
          borderInk(frameInk, [...LAYOUT.border]);
          frameInk.instant("main");
          frameInk.build();
          rebuildFigures();
        },
        draw(ctx: CanvasRenderingContext2D) {
          const settled = isSettled();
          if (settled !== lastSettled) feed();

          frameInk?.draw(ctx, Infinity);
          engraveText(ctx, "LANDSCAPES AND LOCAL SEARCH", LAYOUT.head[0], LAYOUT.head[1], {
            font: FONTS.roman,
            size: 26,
            weight: 600,
            track: 0.12,
            align: "left",
          });
          engraveText(ctx, "How do you search when you cannot see the slope?", LAYOUT.head[0], LAYOUT.head[1] + 24, {
            font: FONTS.roman,
            size: 17,
            italic: true,
            weight: 400,
            align: "left",
          });

          surveyInk?.draw(ctx, Infinity);
          ringWash?.draw(ctx, Infinity);
          ringInk?.draw(ctx, Infinity);
          lanternWash?.draw(ctx, Infinity);
          lanternInk?.draw(ctx, Infinity);
          expInk?.draw(ctx, Infinity);
          drawExpeditionLabels(ctx, currentRun, ctrl.restarts, ctrl.progress);
          ledgerInk?.draw(ctx, Infinity);
          drawLedgerText(ctx, ctrl.mode, ctrl.restarts, ctrl.progress, currentHit);
          leverInk?.draw(ctx, Infinity);
          drawModeLeverText(ctx, ctrl.mode);

          return !settled;
        },
        dispose() {
          unsubExp();
          unsubMarch();
          unsubMode();
        },
      };
    },
    [],
  );

  return <PlateStage mount={mount} label="Landscapes and local search" steps={steps} />;
}
