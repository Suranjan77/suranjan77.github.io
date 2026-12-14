"use client";

/**
 * LlnCltScene — the weighbridge and the chalk wall: frozen LAYOUT, crank dial
 * (1 · 2 · 5 · 30 scoops), four-scoop grain shelf (live on step 6 only, plus [ / ] keys),
 * START arrival contract, settled poll, screen-reader wall summary, parent grain bin & scoop
 * wheel, weighbridge & sack chute, geared crank, plaster chalk wall with red chalk bell,
 * and grain shelf. Never reads host.pull.
 */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateHost, type PlateMount } from "@/viz/plate/PlateStage";
import { createChoice, createDial } from "@/viz/plate/controls/index.js";
import {
  B,
  FONTS,
  PAL,
  SKETCH,
  Wash,
  borderInk,
  constructCross,
  constructGrid,
  constructLine,
  coralCallout,
  coralLine,
  engraveText,
  offsetBlock,
  sketchHandle,
  titleHighlight,
} from "@/viz/plate/engine/index.js";
import { START, checkMet, scoopsAt, snapCrankIndex } from "./checks";
import { WALL, drawChalkWall, type WallGeometry } from "./draw-chalk-wall";
import { CRANK, CRANK_CAPTION, crankAngle, detentLabels, drawCrank } from "./draw-crank";
import { SHELF, drawGrainShelf } from "./draw-grain-shelf";
import { PARENT_BIN, drawParentBand, parentCurvePoints, parentSummary } from "./draw-parent";
import { BRIDGE, drawWeighbridge } from "./draw-weighbridge";
import { GRAIN_IDS, grainSpecs, oneSack, parentOf, type GrainId, type ScoopCount } from "./model";

export const LAYOUT = {
  border: [70, 44, 1850, 1016],
  head: [120, 90],
  parentBand: [200, 145, 1150, 400],
  scoopWheel: [1180, 300, 46],
  weighbridge: [420, 620, 1180, 780],
  crank: [1330, 700, 85],
  wall: [1430, 145, 1815, 830],
  shelf: [220, 868, 760, 976],
  scoopPos: [
    [290, 922],
    [425, 922],
    [560, 922],
    [695, 922],
  ],
  legend: [810, 848, 575, 140],
} as const;

export default function LlnCltScene() {
  const lesson = useMemo(() => findLesson("lln-and-clt"), []);
  const steps = lesson?.steps ?? [];

  const mount: PlateMount = useMemo(
    () => (host: PlateHost) => {
      let ink: B.Ink | null = null;
      let parentInk: B.Ink | null = null;
      let bridgeInk: B.Ink | null = null;
      let sackWeight: number | null = null;
      let crankInk: B.Ink | null = null;
      let crankKey = -1;
      let wallInk: B.Ink | null = null;
      let wallWash: Wash | null = null;
      let wallGeo: WallGeometry | null = null;
      let shelfInk: B.Ink | null = null;

      let auto = true;
      let settled = true;
      let stepIdx = 0;
      let crankIdx = START[0].crankIndex;
      let scoops: ScoopCount = scoopsAt(crankIdx);
      let grain: GrainId = START[0].grain;
      let wallOpen: boolean = START[0].wallOpen;
      let shelfLive: boolean = START[0].shelfLive;
      let grainsSeen = new Set<GrainId>([grain]);

      const crank = createDial(host.sheet, {
        centre: [LAYOUT.crank[0], LAYOUT.crank[1]],
        radius: LAYOUT.crank[2],
        min: 0,
        max: 3,
        step: 1,
        from: (-3 * Math.PI) / 4,
        to: (3 * Math.PI) / 4,
        label: "scoops per sack: 1, 2, 5 or 30",
        valueText: (v: number) => {
          const n = scoopsAt(v);
          return `${n} ${n === 1 ? "scoop" : "scoops"} per sack`;
        },
        init: START[0].crankIndex,
        draw: false,
      });

      const shelf = createChoice(host.sheet, {
        options: GRAIN_IDS.map((id, i) => ({
          id,
          label: grainSpecs[id].label,
          at: [LAYOUT.scoopPos[i][0], LAYOUT.scoopPos[i][1]],
        })),
        label: "grain in the bin",
        init: START[0].grain,
        grab: 55,
        draw: false,
      });

      const rebuildParent = () => {
        parentInk = new B.Ink();
        drawParentBand(parentInk, grain, crankIdx * 0.45);
        parentInk.instant("main");
        parentInk.build();
      };

      const rebuildBridge = () => {
        sackWeight = wallOpen ? oneSack(grain, scoops).weight : null;
        bridgeInk = new B.Ink();
        drawWeighbridge(bridgeInk, { wallOpen, weight: sackWeight, scoops });
        bridgeInk.instant("main");
        bridgeInk.build();
      };

      const rebuildCrank = (v: number) => {
        const key = Math.round(v * 100);
        if (key === crankKey) return;
        crankKey = key;
        crankInk = new B.Ink();
        drawCrank(crankInk, v);
        crankInk.instant("main");
        crankInk.build();
      };

      const rebuildWall = () => {
        wallInk = new B.Ink();
        wallWash = new Wash();
        wallGeo = drawChalkWall(wallInk, wallWash, { wallOpen, grain, scoops });
        wallInk.instant("main");
        wallInk.build();
      };

      const rebuildShelf = () => {
        shelfInk = new B.Ink();
        drawGrainShelf(shelfInk, { active: grain, live: shelfLive });
        shelfInk.instant("main");
        shelfInk.build();
      };

      const describeWall = () => {
        if (!wallOpen) {
          host.describe("Exponential parent shown; chalk wall empty");
          return;
        }
        const p = parentOf(grain);
        const sd = p.sd / Math.sqrt(scoops);
        host.describe(`1,500 sacks chalked; spread about ${sd.toFixed(2)}`);
      };

      const feed = () => {
        describeWall();
        host.report({
          met: checkMet({
            step: stepIdx,
            controls: { scoops, grain },
            settled,
            seen: { grainsCount: grainsSeen.size },
          }),
          notes: [],
        });
      };

      const watchCrank = (v: number) => {
        rebuildCrank(v);
        if (!auto) {
          const snapped = snapCrankIndex(v);
          if (snapped !== crankIdx) {
            crankIdx = snapped;
            scoops = scoopsAt(crankIdx);
            rebuildParent();
            rebuildBridge();
            rebuildWall();
          }
          if (Math.abs(v - snapped) > 1e-6 && !crank.dragging) {
            auto = true;
            crank.set(snapped, false);
            auto = false;
          }
          host.sheet.invalidate();
        }
        feed();
      };

      const watchShelf = (id: string) => {
        if (!auto) {
          if (!shelfLive) {
            auto = true;
            shelf.set(START[stepIdx]?.grain ?? "skewed");
            auto = false;
            return;
          }
          grain = id as GrainId;
          grainsSeen.add(grain);
          rebuildParent();
          rebuildBridge();
          rebuildWall();
          rebuildShelf();
          host.sheet.invalidate();
        }
        feed();
      };

      // Tab order matches design: crank first, then grain shelf.
      host.controls.add(crank);
      crank.onChange(watchCrank);
      host.controls.add(shelf);
      shelf.onChange(watchShelf);

      // Bracket keys [ and ] cycle grains while step 6 is open.
      host.onKey((e) => {
        if (!shelfLive) return;
        if (e.key !== "[" && e.key !== "]") return;
        e.preventDefault();
        const dir = e.key === "]" ? 1 : -1;
        const next = GRAIN_IDS[(GRAIN_IDS.indexOf(grain) + dir + GRAIN_IDS.length) % GRAIN_IDS.length];
        shelf.set(next);
      });

      // Release guard on window blur so focus-leave never leaves a drag stuck.
      host.scope.on(window, "blur", () => {
        crank.release();
        shelf.release();
      });

      host.onStep((idx) => {
        stepIdx = Math.max(0, Math.min(START.length - 1, idx));
        const st = START[stepIdx];
        // Reset seen before writing START so arrival never counts as a second grain.
        grainsSeen = new Set<GrainId>([st.grain]);
        auto = true;
        crankIdx = st.crankIndex;
        scoops = scoopsAt(crankIdx);
        grain = st.grain;
        wallOpen = st.wallOpen;
        shelfLive = st.shelfLive;
        crank.set(crankIdx, true);
        shelf.set(grain);
        auto = false;
        rebuildParent();
        rebuildBridge();
        rebuildCrank(crank.value);
        rebuildWall();
        rebuildShelf();
        host.sheet.invalidate();
        feed();
      });

      host.sheet.onFrame(() => {
        const s = !crank.dragging && Math.abs(crank.value - crank.target) < 1e-4;
        if (s !== settled) {
          settled = s;
          feed();
        }
        return false;
      });

      const cut = () => {
        ink = new B.Ink();
        borderInk(ink, [...LAYOUT.border]);
        // Connect the parent scoop chute to the weighbridge and the bridge linkage to the chalk wall.
        B.stroke(ink, [[1145, 395], [1145, 520], [1070, 620]], 1.4);
        B.stroke(ink, [[1175, 395], [1175, 535], [1110, 620]], 1.4);
        B.stroke(ink, [[1180, 695], [1238, 695]], 1.6);
        B.stroke(ink, [[1415, 695], [1430, 695]], 1.6);
        ink.instant("main");
        ink.build();
        crankKey = -1;
        rebuildParent();
        rebuildBridge();
        rebuildCrank(crank.value);
        rebuildWall();
        rebuildShelf();
      };
      cut();
      host.legend(LAYOUT.legend);
      host.ready();

      const detents = detentLabels();

      return {
        build() {
          cut();
        },
        draw(ctx: CanvasRenderingContext2D) {
          if (!ink) return false;
          const p = parentOf(grain);
          const xLo = PARENT_BIN.x0 + PARENT_BIN.padX;
          const spanX = PARENT_BIN.x1 - PARENT_BIN.padX - xLo;
          const xMuParent = xLo + p.mean * spanX;
          const xMuWall = WALL.plotX0 + p.mean * (WALL.plotX1 - WALL.plotX0);

          // ---- Layer 1: Off-register chalky colour blocks (strictly UNDER graphite)
          titleHighlight(ctx, LAYOUT.head[0], LAYOUT.head[1], "EXPECTATION,", { size: 26, track: 0.12 });

          const pPts = parentCurvePoints(grain);
          offsetBlock(
            ctx,
            [
              ...pPts,
              [pPts[pPts.length - 1][0], PARENT_BIN.floorY],
              [pPts[0][0], PARENT_BIN.floorY],
            ],
            SKETCH.ochre,
            { dx: 6, dy: 5, alpha: 0.28, seed: 3 },
          );

          const activeShelfIdx = GRAIN_IDS.indexOf(grain);
          if (activeShelfIdx >= 0) {
            const [sx, sy] = SHELF.positions[activeShelfIdx];
            offsetBlock(
              ctx,
              [
                [sx - 46, sy - 22],
                [sx + 46, sy - 22],
                [sx + 46, sy + 20],
                [sx - 46, sy + 20],
              ],
              SKETCH.mustard,
              { dx: 4, dy: 3, alpha: shelfLive ? 0.44 : 0.24, seed: 13 },
            );
          }

          // ---- Layer 2: Light construction graphite (#a8998a, overshooting guides)
          constructGrid(
            ctx,
            [xLo, PARENT_BIN.curveTopY, PARENT_BIN.x1 - PARENT_BIN.padX, PARENT_BIN.floorY],
            spanX / 5,
            (PARENT_BIN.floorY - PARENT_BIN.curveTopY) / 3,
            { alpha: 0.25, overshoot: 8 },
          );
          constructGrid(
            ctx,
            [WALL.plotX0, WALL.baseY - WALL.maxH, WALL.plotX1, WALL.baseY],
            (WALL.plotX1 - WALL.plotX0) / 5,
            WALL.maxH / 4,
            { alpha: 0.24, overshoot: 8 },
          );
          // True expectation μ vertical construction guides in parent bin & chalk wall
          constructLine(ctx, [xMuParent, PARENT_BIN.curveTopY - 8], [xMuParent, PARENT_BIN.floorY + 12], {
            overshoot: 6,
            dashed: true,
            alpha: 0.65,
            w: 1.1,
          });
          constructLine(ctx, [xMuWall, WALL.baseY - WALL.maxH - 8], [xMuWall, WALL.baseY + 12], {
            overshoot: 6,
            dashed: true,
            alpha: 0.65,
            w: 1.1,
          });
          constructCross(ctx, xMuParent, PARENT_BIN.floorY, { size: 9 });
          constructCross(ctx, xMuWall, WALL.baseY, { size: 9 });

          // ---- Layer 3: Plotted dark graphite, wash, and lettering
          wallWash?.draw(ctx, Infinity);
          ink.draw(ctx, Infinity);
          parentInk?.draw(ctx, Infinity);
          bridgeInk?.draw(ctx, Infinity);
          crankInk?.draw(ctx, Infinity);
          wallInk?.draw(ctx, Infinity);
          shelfInk?.draw(ctx, Infinity);

          engraveText(ctx, "EXPECTATION, THE LLN AND THE CLT", LAYOUT.head[0], LAYOUT.head[1], {
            font: FONTS.roman,
            size: 26,
            weight: 600,
            track: 0.12,
            align: "left",
          });
          engraveText(ctx, "Why does averaging tame noise — and why does the bell curve keep appearing?", LAYOUT.head[0], LAYOUT.head[1] + 26, {
            font: FONTS.roman,
            size: 18,
            italic: true,
            weight: 400,
            align: "left",
          });
          engraveText(ctx, "μ", xMuParent, PARENT_BIN.floorY + 18, {
            font: FONTS.roman,
            size: 15,
            italic: true,
            color: PAL.inkSoft,
          });
          engraveText(ctx, "μ", xMuWall, WALL.baseY + 18, {
            font: FONTS.roman,
            size: 15,
            italic: true,
            color: PAL.inkSoft,
          });
          engraveText(ctx, parentSummary(grain), PARENT_BIN.x1 - 24, PARENT_BIN.y0 + 28, {
            font: FONTS.roman,
            size: 19,
            italic: true,
            align: "right",
          });
          engraveText(
            ctx,
            wallOpen && sackWeight !== null
              ? `${scoops} ${scoops === 1 ? "scoop" : "scoops"} · sack ${sackWeight.toFixed(2)}`
              : "empty platform",
            BRIDGE.pivotX,
            BRIDGE.y1 + 26,
            { font: FONTS.roman, size: 17, italic: true },
          );

          for (const d of detents) {
            engraveText(ctx, d.text, d.x, d.y, { font: FONTS.roman, size: 15, weight: 600 });
          }
          engraveText(ctx, CRANK_CAPTION, CRANK.cx, CRANK.captionY, {
            font: FONTS.roman,
            size: 16,
            italic: true,
          });

          if (!wallOpen) {
            engraveText(ctx, "wall blank", (WALL.x0 + WALL.x1) / 2, 440, {
              font: FONTS.roman,
              size: 20,
              italic: true,
            });
          }

          if (wallOpen && scoops === 30 && wallGeo) {
            engraveText(ctx, wallGeo.sigmaText, (WALL.x0 + WALL.x1) / 2, WALL.sigmaLabelY, {
              font: FONTS.roman,
              size: 17,
              italic: true,
            });
            engraveText(ctx, "parent σ", WALL.barX0 - 10, WALL.barParentY + 5, {
              font: FONTS.roman,
              size: 14,
              align: "right",
            });
            engraveText(
              ctx,
              `tally (${wallGeo.ratioText})`,
              WALL.barX0 + wallGeo.tallyBarW + 10,
              WALL.barTallyY + 5,
              {
                font: FONTS.roman,
                size: 14,
                align: "left",
              },
            );
          }

          GRAIN_IDS.forEach((id, i) => {
            engraveText(ctx, grainSpecs[id].label, SHELF.positions[i][0], SHELF.labelY, {
              font: FONTS.roman,
              size: 15,
              italic: !shelfLive,
              weight: shelfLive && id === grain ? 600 : 400,
              alpha: shelfLive ? 1 : 0.5,
            });
          });

          // ---- Layer 4: Coral Gaussian CLT bell, σ/√n bracket, callout & crank sketchHandle
          if (wallOpen && wallGeo && wallGeo.bellPoints.length > 1) {
            coralLine(ctx, wallGeo.bellPoints, { w: 2.5 });
          }
          if (wallOpen) {
            const halfW = (p.sd / Math.sqrt(scoops)) * (WALL.plotX1 - WALL.plotX0);
            const brY = WALL.baseY + 26;
            coralLine(
              ctx,
              [
                [xMuWall - halfW, brY - 5],
                [xMuWall - halfW, brY],
                [xMuWall + halfW, brY],
                [xMuWall + halfW, brY - 5],
              ],
              { w: 2.0 },
            );
          }

          const spreadSd = (p.sd / Math.sqrt(scoops)).toFixed(3);
          coralCallout(
            ctx,
            wallOpen ? [WALL.x0 + 8, 520] : [CRANK.cx, CRANK.cy - 55],
            [1190, 445],
            [
              "Spread shrinks as σ / √n",
              wallOpen ? `n = ${scoops} scoops: spread = ${spreadSd}` : "Turn crank to weigh sacks.",
            ],
            { size: 14, curve: -10 },
          );

          const ka = crankAngle(crank.value);
          const kx = CRANK.cx + Math.cos(ka) * (CRANK.r - 16);
          const ky = CRANK.cy + Math.sin(ka) * (CRANK.r - 16);
          sketchHandle(ctx, kx, ky, { active: crank.dragging, r: 11 });

          return false;
        },
      };
    },
    [],
  );

  return <PlateStage mount={mount} label="Expectation, the LLN and the CLT" steps={steps} />;
}
