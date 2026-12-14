"use client";

import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateMount } from "@/viz/plate/PlateStage";
import { createDial, createPathHandle } from "@/viz/plate/controls/index.js";
import { B, FONTS, PAL, Wash, borderInk, engraveText } from "@/viz/plate/engine/index.js";
import {
  POP_SIZE,
  SCENE_SEED,
  evolveGa,
  type GaGeneration,
  type Individual,
} from "./model";
import {
  HIGH_SIGMA_THR,
  LOW_SIGMA_THR,
  SIGMA_MAX,
  SIGMA_MIN,
  START,
  checkMet,
  type Seen,
} from "./checks";
import { CHART_BOX, drawNightChart, toChartX, toChartY } from "./draw-chart";
import { LOOM_BOX, drawLoom, drawLoomText } from "./draw-loom";
import { WHEEL, drawScatterWheel, drawScatterWheelText } from "./draw-wheel";
import { CRANK, drawSeasonCrank, drawSeasonCrankText } from "./draw-crank";
import { GLASS, drawDiversityGlass, drawDiversityGlassText } from "./draw-glass";
import {
  STRUCK_BOX,
  collectStruckGhosts,
  drawStruckLedger,
  drawStruckLedgerText,
} from "./draw-struck";

export { toChartX, toChartY };

export const LAYOUT = {
  border: [70, 44, 1850, 1016] as const,
  head: [120, 84] as const,
  chart: CHART_BOX,
  loom: LOOM_BOX,
  wheel: [WHEEL.cx, WHEEL.cy, WHEEL.r] as const,
  crankRail: [CRANK.x0, CRANK.y, CRANK.x1, CRANK.y] as const,
  struck: STRUCK_BOX,
  glass: [GLASS.cx, GLASS.cy, GLASS.halfW, GLASS.halfH] as const,
  captionBox: [800, 978, 1000, 44] as const,
  legend: [1460, 730, 360, 130] as const,
} as const;

export default function GeneticAlgorithmScene() {
  const lesson = useMemo(() => findLesson("genetic-algorithm"), []);
  const steps = lesson?.steps ?? [];

  const mount: PlateMount = useMemo(
    () => (host) => {
      host.legend(LAYOUT.legend);

      let auto = false;
      let ctrl: { season: number; sigma: number } = { ...START[0] };
      let seen: Seen = { lowSeen: false, highSeen: false };
      let lastSettled = true;

      let frameInk: B.Ink | null = null;
      let chartInk: B.Ink | null = null;
      let chartWash: Wash | null = null;
      let loomInk: B.Ink | null = null;
      let loomWash: Wash | null = null;
      let wheelInk: B.Ink | null = null;
      let crankInk: B.Ink | null = null;
      let glassInk: B.Ink | null = null;
      let glassWash: Wash | null = null;
      let struckInk: B.Ink | null = null;

      let currentGen: GaGeneration = evolveGa(POP_SIZE, ctrl.season, ctrl.sigma, SCENE_SEED);
      let currentGhosts: Individual[] = collectStruckGhosts(ctrl.season, ctrl.sigma, SCENE_SEED);

      const wheel = createDial(host.sheet, {
        centre: [WHEEL.cx, WHEEL.cy],
        radius: WHEEL.r,
        min: SIGMA_MIN,
        max: SIGMA_MAX,
        from: WHEEL.from,
        to: WHEEL.to,
        init: START[0].sigma,
        label: "scatter wheel",
        draw: false,
        valueText: (v: number) => `scatter ${v.toFixed(2)}`,
      });

      const crank = createPathHandle(host.sheet, {
        path: (p: number) => [CRANK.x0 + p * (CRANK.x1 - CRANK.x0), CRANK.y],
        snaps: 21,
        play: true,
        init: START[0].season / CRANK.maxSeason,
        label: "season crank",
        draw: false,
        valueText: (p: number) => `season ${Math.round(p * CRANK.maxSeason)}`,
      });

      host.controls.add(wheel);
      host.controls.add(crank);

      const isSettled = () =>
        !wheel.dragging &&
        !crank.dragging &&
        Math.abs(wheel.value - wheel.target) < 1e-3 &&
        Math.abs(crank.value - crank.target) < 1e-3;

      const recordSeen = () => {
        if (auto || ctrl.season < 8) return;
        if (ctrl.sigma <= LOW_SIGMA_THR && !seen.lowSeen) {
          seen = { ...seen, lowSeen: true };
        }
        if (ctrl.sigma >= HIGH_SIGMA_THR && !seen.highSeen) {
          seen = { ...seen, highSeen: true };
        }
      };

      const feed = () => {
        const settled = isSettled();
        lastSettled = settled;
        host.describe(
          `season ${ctrl.season}: σ ${ctrl.sigma.toFixed(2)}, four elite lines, spread ${currentGen.diversity.toFixed(2)}`,
        );
        host.report({
          met: checkMet({ step: host.step, controls: ctrl, settled, seen }),
          notes: [],
        });
      };

      const rebuildFigures = () => {
        currentGen = evolveGa(POP_SIZE, ctrl.season, ctrl.sigma, SCENE_SEED);
        currentGhosts = collectStruckGhosts(ctrl.season, ctrl.sigma, SCENE_SEED);

        chartInk = new B.Ink();
        chartWash = new Wash();
        drawNightChart(chartInk, chartWash, currentGen);
        chartInk.instant("main");
        chartInk.build();

        loomInk = new B.Ink();
        loomWash = new Wash();
        drawLoom(loomInk, loomWash, currentGen);
        loomInk.instant("main");
        loomInk.build();

        wheelInk = new B.Ink();
        drawScatterWheel(wheelInk, ctrl.sigma);
        wheelInk.instant("main");
        wheelInk.build();

        crankInk = new B.Ink();
        drawSeasonCrank(crankInk, ctrl.season);
        crankInk.instant("main");
        crankInk.build();

        glassInk = new B.Ink();
        glassWash = new Wash();
        drawDiversityGlass(glassInk, glassWash, currentGen.diversity);
        glassInk.instant("main");
        glassInk.build();

        struckInk = new B.Ink();
        drawStruckLedger(struckInk, currentGhosts);
        struckInk.instant("main");
        struckInk.build();
      };

      const unsubWheel = wheel.onChange((v: number) => {
        if (auto) return;
        ctrl = { ...ctrl, sigma: v };
        recordSeen();
        rebuildFigures();
        feed();
        host.sheet.invalidate();
      });

      const unsubCrank = crank.onChange((p: number) => {
        if (auto) return;
        const season = Math.round(p * CRANK.maxSeason);
        ctrl = { ...ctrl, season };
        recordSeen();
        rebuildFigures();
        feed();
        host.sheet.invalidate();
      });

      host.onStep((stepIdx) => {
        seen = { lowSeen: false, highSeen: false };
        auto = true;
        const s = START[stepIdx] ?? START[0];
        ctrl = { ...s };
        wheel.set(s.sigma, true);
        crank.set(s.season / CRANK.maxSeason, true);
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
          engraveText(ctx, "GENETIC ALGORITHMS", LAYOUT.head[0], LAYOUT.head[1], {
            font: FONTS.roman,
            size: 26,
            weight: 600,
            track: 0.12,
            align: "left",
          });
          engraveText(ctx, "Can selection and mutation find good solutions?", LAYOUT.head[0], LAYOUT.head[1] + 24, {
            font: FONTS.roman,
            size: 17,
            italic: true,
            weight: 400,
            align: "left",
          });

          // Night chart
          chartWash?.draw(ctx, Infinity);
          chartInk?.draw(ctx, Infinity);

          // Pedigree loom (clean paper backdrop so chart hachures stay behind bench)
          const [lx0, ly0, lx1, ly1] = LOOM_BOX;
          ctx.save();
          ctx.fillStyle = PAL.paper;
          ctx.fillRect(lx0, ly0, lx1 - lx0, ly1 - ly0);
          ctx.restore();
          loomWash?.draw(ctx, Infinity);
          loomInk?.draw(ctx, Infinity);
          drawLoomText(ctx, currentGen);

          // Scatter wheel
          wheelInk?.draw(ctx, Infinity);
          drawScatterWheelText(ctx, ctrl.sigma);

          // Season crank
          crankInk?.draw(ctx, Infinity);
          drawSeasonCrankText(ctx, ctrl.season);

          // Diversity glass
          glassWash?.draw(ctx, Infinity);
          glassInk?.draw(ctx, Infinity);
          drawDiversityGlassText(ctx, currentGen.diversity);

          // Struck ledger
          struckInk?.draw(ctx, Infinity);
          drawStruckLedgerText(ctx, currentGhosts.length);

          return !settled;
        },
        dispose() {
          unsubWheel();
          unsubCrank();
        },
      };
    },
    [],
  );

  return <PlateStage mount={mount} label="Genetic algorithms" steps={steps} />;
}
