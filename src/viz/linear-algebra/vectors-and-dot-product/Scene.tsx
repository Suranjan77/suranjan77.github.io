"use client";

import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateHost, type PlateMount } from "@/viz/plate/PlateStage";
import { createChoice, createDial, createPoint } from "@/viz/plate/controls/index.js";
import {
  B,
  FONTS,
  SKETCH,
  Wash,
  borderInk,
  constructCircle,
  constructCross,
  constructGrid,
  constructLine,
  coralArrow,
  coralLine,
  engraveText,
  offsetBlock,
  sketchHandle,
  titleHighlight,
} from "@/viz/plate/engine/index.js";
import {
  DEG,
  LEN_MAX,
  QUERY_STEP,
  ROD,
  analysePair,
  leaderByDot,
  polar,
  queryAtAngle,
} from "./model";
import { START, checkMet, noteLeader, type RankMode, type Seen } from "./checks";
import { DIAL, drawDialFace, drawDialLabels, drawRodA, tipOf } from "./draw-sundial";
import { SHADOW_EPS, drawShadowPanel, panelRect } from "./draw-shadow-panel";
import { formatDot, drawComponentStrip, drawStripLabels } from "./draw-strip";
import { ROSE, drawRoseLabels, drawWordRose, queryTip } from "./draw-word-rose";
import { TOGGLE, drawLedgerFrame, drawLedgerText, ledgerRows } from "./draw-ledger";

export const LAYOUT = {
  border: [70, 44, 1850, 1016] as const,
  head: [130, 104] as const,
  dial: DIAL,
  legend: [995, 706, 794, 260] as const,
  rose: ROSE,
  toggle: TOGGLE,
};

function ptForRod(angleDeg: number, len: number): [number, number] {
  const { cx, cy, scale } = LAYOUT.dial;
  const rad = angleDeg * DEG;
  return [cx + len * scale * Math.cos(rad), cy - len * scale * Math.sin(rad)];
}

function rodForPt(pt: readonly number[]): { angleDeg: number; len: number } {
  const { cx, cy, scale } = LAYOUT.dial;
  const dx = (pt[0] - cx) / scale;
  const dy = (cy - pt[1]) / scale;
  const len = Math.min(LEN_MAX, Math.hypot(dx, dy));
  const angleDeg = ((Math.atan2(dy, dx) / DEG) + 360) % 360;
  return { angleDeg, len };
}

function wrapDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function freshSeen(queryDeg: number): Seen {
  return {
    rodMoved: false,
    leaders: [leaderByDot(queryAtAngle(queryDeg))],
    toggledDirection: false,
  };
}

export default function VectorsScene() {
  const lesson = useMemo(() => findLesson("vectors-and-dot-product"), []);
  const steps = lesson?.steps ?? [];

  const mount: PlateMount = useMemo(
    () => (host: PlateHost) => {
      let ink: B.Ink | null = null;
      let rodInk: B.Ink | null = null;
      let panelWash: Wash | null = null;
      let roseInk: B.Ink | null = null;

      let ctrl: { angleDeg: number; len: number; queryDeg: number; mode: RankMode } = {
        ...START[0],
      };
      let seen: Seen = freshSeen(START[0].queryDeg);
      let auto = true;
      let settled = true;
      let lastRodDragging = false;
      let lastQueryDragging = false;

      const { cx, cy, r } = LAYOUT.dial;
      const rodA = createPoint(host.sheet, {
        bounds: [cx - r, cy - r, cx + r, cy + r],
        label: "rod a on the sundial",
        valueText: (pt: readonly number[]) => {
          const { angleDeg, len } = rodForPt(pt);
          return `the rod: ${Math.round(angleDeg)} degrees, ${(len / 2).toFixed(2)} times b`;
        },
        init: ptForRod(START[0].angleDeg, START[0].len),
        draw: false,
      });

      const queryDial = createDial(host.sheet, {
        centre: [LAYOUT.rose.cx, LAYOUT.rose.cy],
        radius: ROSE.queryR,
        counterclockwise: true,
        min: 0,
        max: 360,
        from: 0,
        to: Math.PI * 2,
        step: QUERY_STEP,
        label: "query rod on the word-rose",
        valueText: (v: number) => `query at ${Math.round(v)} degrees`,
        init: START[0].queryDeg,
        draw: false,
      });

      const modeToggle = createChoice(host.sheet, {
        options: [
          { id: "reach", label: "by reach", at: LAYOUT.toggle.reach },
          { id: "direction", label: "by direction", at: LAYOUT.toggle.direction },
        ],
        label: "ranking mode",
        init: START[0].mode,
        grab: 130,
        draw: false,
      });

      const rebuildRod = () => {
        const aVec = polar(ctrl.angleDeg, ctrl.len);
        const pair = analysePair(aVec, ROD);
        panelWash = new Wash();
        rodInk = new B.Ink();
        drawDialFace(rodInk);
        drawShadowPanel(rodInk, panelWash, ctrl.angleDeg, ctrl.len, pair);
        drawRodA(rodInk, ctrl.angleDeg, ctrl.len, rodA.dragging);
        drawComponentStrip(rodInk, panelWash, aVec, ROD);
        rodInk.instant("main");
        rodInk.build();
      };

      const rebuildRose = () => {
        roseInk = new B.Ink();
        drawWordRose(roseInk, ctrl.queryDeg, ctrl.mode, queryDial.dragging);
        drawLedgerFrame(roseInk, ctrl.mode);
        roseInk.instant("main");
        roseInk.build();
      };

      const describeScene = () => {
        const rows = ledgerRows(ctrl.queryDeg, ctrl.mode);
        const top = rows[0];
        const modeText = ctrl.mode === "reach" ? "by reach" : "by direction";
        host.describe(
          `Sundial rod a at ${Math.round(ctrl.angleDeg)} degrees. Ledger ${modeText} led by ${top?.word ?? "none"}.`,
        );
      };

      const feed = () => {
        const pair = analysePair(polar(ctrl.angleDeg, ctrl.len), ROD);
        const cosStr = Number.isFinite(pair.cosine) ? pair.cosine.toFixed(2) : "—";
        host.report({
          met: checkMet({ step: host.step, controls: ctrl, settled, seen }),
          notes: [host.step < 4
            ? `Length ${ctrl.len.toFixed(2)}   ·   Angle ${Number.isFinite(pair.angleDeg) ? Math.round(pair.angleDeg) + "°" : "undefined"}   ·   Dot product ${formatDot(pair.dot)}   ·   Cosine ${cosStr}`
            : `Dot product leads with ${ledgerRows(ctrl.queryDeg, "reach")[0].word}. Cosine leads with ${ledgerRows(ctrl.queryDeg, "direction")[0].word}.`],
        });
      };

      const watchRodA = (pt: readonly number[]) => {
        if (!auto) {
          const next = rodForPt(pt);
          ctrl.angleDeg = next.angleDeg;
          ctrl.len = next.len;
          seen = { ...seen, rodMoved: true };
          rebuildRod();
          describeScene();
          host.sheet.invalidate();
        }
        feed();
      };

      const watchQuery = (v: number) => {
        if (!auto) {
          ctrl.queryDeg = v;
          const reachLeader = leaderByDot(queryAtAngle(v));
          seen = { ...seen, leaders: noteLeader(seen.leaders, reachLeader) };
          rebuildRose();
          describeScene();
          host.sheet.invalidate();
        }
        feed();
      };

      const watchMode = (id: string) => {
        if (!auto) {
          const nextMode: RankMode = id === "direction" ? "direction" : "reach";
          ctrl.mode = nextMode;
          if (nextMode === "direction") seen = { ...seen, toggledDirection: true };
          rebuildRose();
          describeScene();
          host.sheet.invalidate();
        }
        feed();
      };

      // Custom keyboard gestures for rod a: 5° swings on Left/Right, Shift + arrows for 0.5-unit length notches
      const onRodKey = (e: KeyboardEvent) => {
        if (e.shiftKey) {
          let delta = 0;
          if (e.key === "ArrowUp" || e.key === "ArrowRight") delta = 0.5;
          else if (e.key === "ArrowDown" || e.key === "ArrowLeft") delta = -0.5;
          else return;
          e.preventDefault();
          e.stopImmediatePropagation();
          const nextLen = Math.max(0.5, Math.min(LEN_MAX, Math.round((ctrl.len + delta) * 2) / 2));
          rodA.set(ptForRod(ctrl.angleDeg, nextLen), false);
          return;
        }
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          e.stopImmediatePropagation();
          const delta = e.key === "ArrowLeft" ? 5 : -5;
          const nextAngle = wrapDeg(ctrl.angleDeg + delta);
          rodA.set(ptForRod(nextAngle, ctrl.len), false);
        }
      };
      rodA.proxy.addEventListener("keydown", onRodKey, true);

      // Space flips the ranking mode toggle
      const onToggleKey = (e: KeyboardEvent) => {
        if (e.key !== " ") return;
        e.preventDefault();
        modeToggle.set(ctrl.mode === "reach" ? "direction" : "reach");
      };
      modeToggle.proxy.addEventListener("keydown", onToggleKey);

      // [ and ] turn the query rod without swallowing step navigation arrows
      host.onKey((e) => {
        if (host.step < 4) return;
        if (e.key === "[") {
          e.preventDefault();
          queryDial.set(wrapDeg(ctrl.queryDeg - QUERY_STEP), false);
        } else if (e.key === "]") {
          e.preventDefault();
          queryDial.set(wrapDeg(ctrl.queryDeg + QUERY_STEP), false);
        }
      });

      // Tab order: rod a, query rod, toggle
      host.controls.add(rodA);
      rodA.onChange(watchRodA);
      host.controls.add(queryDial);
      queryDial.onChange(watchQuery);
      host.controls.add(modeToggle);
      modeToggle.onChange(watchMode);

      host.onStep((step) => {
        const s = START[Math.max(0, Math.min(step, START.length - 1))];
        rodA.proxy.hidden = step >= 4;
        queryDial.proxy.hidden = modeToggle.proxy.hidden = step < 4;
        host.legend(step < 4 ? LAYOUT.legend : [145, 891, 780, 95]);
        seen = freshSeen(s.queryDeg);
        auto = true;
        ctrl = { ...s };
        rodA.set(ptForRod(s.angleDeg, s.len), true);
        queryDial.set(s.queryDeg, true);
        modeToggle.set(s.mode);
        auto = false;
        rebuildRod();
        rebuildRose();
        describeScene();
        host.sheet.invalidate();
        feed();
      });

      const restPoint = (h: { value: readonly number[]; target: readonly number[] }) =>
        Math.abs(h.value[0] - h.target[0]) < 1e-9 && Math.abs(h.value[1] - h.target[1]) < 1e-9;

      const offFrame = host.sheet.onFrame(() => {
        if (rodA.dragging !== lastRodDragging) {
          lastRodDragging = rodA.dragging;
          rebuildRod();
          host.sheet.invalidate();
        }
        if (queryDial.dragging !== lastQueryDragging) {
          lastQueryDragging = queryDial.dragging;
          rebuildRose();
          host.sheet.invalidate();
        }
        const s = restPoint(rodA) && Math.abs(queryDial.value - queryDial.target) < 1e-9 && !rodA.dragging && !queryDial.dragging;
        if (s !== settled) {
          settled = s;
          feed();
        }
        return false;
      });

      const cut = () => {
        ink = new B.Ink();
        borderInk(ink, [...LAYOUT.border]);

        ink.instant("main");
        ink.build();
        rebuildRod();
        rebuildRose();
      };
      cut();

      host.ready();

      return {
        build() {
          cut();
        },
        draw(ctx: CanvasRenderingContext2D) {
          if (!ink) return false;
          const aVec = polar(ctrl.angleDeg, ctrl.len);
          const pair = analysePair(aVec, ROD);
          const [ax, ay] = tipOf(ctrl.angleDeg, ctrl.len);
          const xEnd = LAYOUT.dial.cx + pair.shadow * LAYOUT.dial.scale;
          const [qx, qy] = queryTip(ctrl.queryDeg);
          const { cx, cy, r, scale } = LAYOUT.dial;
          const label = (text: string, x: number, y: number, size = 30, accent = false) =>
            engraveText(ctx, text, x, y, {
              font: FONTS.roman, align: "left", size, weight: accent ? 650 : 500,
              color: accent ? "#a43b23" : "#382e27",
            });

          titleHighlight(ctx, 130, 104, 201);
          ink.draw(ctx, Infinity);
          label("VECTORS AND THE DOT PRODUCT", 130, 104, 38);
          const ranking = host.step >= 4;
          label(ranking ? "Which word best matches the query?" : "How much of a points along b?", 130, 151, 30);
          if (ranking) {
            const [tx, ty] = TOGGLE[ctrl.mode];
            offsetBlock(ctx, [[tx-126,ty-32],[tx+126,ty-32],[tx+126,ty+32],[tx-126,ty+32]], SKETCH.mustard, { alpha: 0.48 });
            constructCircle(ctx, ROSE.cx, ROSE.cy, ROSE.queryR, { dashed: true });
            constructCross(ctx, ROSE.cx, ROSE.cy, { size: 20 });
            roseInk?.draw(ctx, Infinity);
            const rows = ledgerRows(ctrl.queryDeg, ctrl.mode);
            drawRoseLabels(ctx, ctrl.mode, rows[0].word);
            drawLedgerText(ctx, rows, ctrl.mode);
            coralLine(ctx, [[ROSE.cx, ROSE.cy], [qx, qy]], { w: 4 });
            sketchHandle(ctx, qx, qy, { active: queryDial.dragging, r: 16 });
            label(host.step === 4 ? "Turn the coral ring" : "Compare reach and direction", 1060, 118, 32, true);
            return false;
          }

          const pRect = panelRect(pair.shadow);
          if (pRect) {
            offsetBlock(
              ctx,
              [
                [pRect[0], pRect[1]],
                [pRect[2], pRect[1]],
                [pRect[2], pRect[3]],
                [pRect[0], pRect[3]],
              ],
              pair.dot >= 0 ? SKETCH.sage : SKETCH.rose,
              { dx: 6, dy: 5, alpha: 0.28, seed: 3 },
            );
          }

          // ---- Layer 2: Light construction graphite (#a8998a, overshooting guides)
          constructGrid(
            ctx,
            [cx - 2 * scale, cy - 2 * scale, cx + 2 * scale, cy + 2 * scale],
            scale,
            scale,
            { alpha: 0.24, overshoot: 10 },
          );
          constructCircle(ctx, cx, cy, scale, { dashed: true, alpha: 0.45 });
          constructCross(ctx, cx, cy, { size: 12 });
          constructLine(ctx, [cx - r - 18, cy], [cx + r + 18, cy], {
            overshoot: 8,
            dashed: true,
            alpha: 0.52,
          });
          constructLine(ctx, [ax, cy - r * 0.88], [xEnd, cy + 22], {
            overshoot: 6,
            dashed: true,
            alpha: 0.45,
          });

          panelWash?.draw(ctx, Infinity);
          rodInk?.draw(ctx, Infinity);
          drawDialLabels(ctx, ctrl.angleDeg, ctrl.len, pair.cosine);
          drawStripLabels(ctx, pair.dot);
          if (Math.abs(pair.shadow) >= SHADOW_EPS) {
            coralLine(ctx, [[cx, cy], [xEnd, cy]], { w: 5 });
          }
          coralLine(ctx, [[ax, ay], [xEnd, cy]], { w: 2, dashed: true });
          sketchHandle(ctx, ax, ay, { active: rodA.dragging, r: 16 });

          // A fixed target on the dial makes each geometric task visible.
          const target = [60, 90, 135, 30][host.step];
          const [gx, gy] = tipOf(target, host.step === 3 ? 2 : 1.8);
          if (host.step > 0) {
            constructCircle(ctx, gx, gy, 22, { dashed: true, alpha: 1 });
            constructCross(ctx, gx, gy, { size: 10 });
          }
          if (!seen.rodMoved) {
            coralArrow(ctx, [ax + 8, ay - 35], host.step === 0 ? [gx, gy] : host.step === 3 ? [gx - 24, gy] : [gx + 28, gy], { curve: -28, w: 3, head: 15 });
          }

          const x = 995;
          const zero = Math.abs(pair.dot) < 1e-10;
          label(["Drag the ring on a", "Aim straight up", "Cross the vertical", "Extend a to the dashed circle"][host.step], x, 240, 38, true);
          label(zero ? "The shadow vanishes." : pair.dot < 0 ? "The shadow falls left of the pivot." : "The shadow falls right of the pivot.", x, 306);
          label("Signed shadow × length of b", x, 408, 29);
          label(`${formatDot(pair.shadow)} × 2 ≈ ${formatDot(pair.dot)}`, x, 478, 54, true);
          constructLine(ctx, [x, 516], [1730, 516], { alpha: 0.8 });
          label("The same result from the components", x, 579, 29);
          label(`(${formatDot(aVec[0])} × 2) + (${formatDot(aVec[1])} × 0) ≈ ${formatDot(pair.dot)}`, x, 644, 36);
          return false;
        },
        dispose() {
          offFrame();
          rodA.proxy.removeEventListener("keydown", onRodKey, true);
          modeToggle.proxy.removeEventListener("keydown", onToggleKey);
        },
      };
    },
    [],
  );

  return <PlateStage mount={mount} label="Vectors and dot-product similarity" steps={steps} />;
}
