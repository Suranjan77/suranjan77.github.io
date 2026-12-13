"use client";

import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateHost, type PlateMount } from "@/viz/plate/PlateStage";
import { createChoice, createDial, createPoint } from "@/viz/plate/controls/index.js";
import { B, FONTS, Wash, borderInk, engraveText } from "@/viz/plate/engine/index.js";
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
import { drawDialFace, drawDialLabels, drawRodA } from "./draw-sundial";
import { drawShadowPanel } from "./draw-shadow-panel";
import { drawComponentStrip, drawStripLabels } from "./draw-strip";
import { drawRoseLabels, drawWordRose } from "./draw-word-rose";
import { drawLedgerFrame, drawLedgerText, ledgerRows } from "./draw-ledger";

export const LAYOUT = {
  border: [70, 44, 1850, 1036] as const,
  head: [960, 100] as const,
  dial: { cx: 620, cy: 560, r: 330, scale: 142.5 },
  strip: [300, 950, 940, 990] as const,
  valueAt: [620, 1010] as const,
  rose: { cx: 1450, cy: 330, r: 210, scale: 110 },
  ledger: [1240, 620, 1840, 950] as const,
  toggle: {
    reach: [1370, 982] as const,
    direction: [1550, 982] as const,
  },
  captionBox: [1180, 1002, 660, 34] as const,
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
        radius: LAYOUT.rose.r,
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
        grab: 70,
        draw: false,
      });

      const rebuildRod = () => {
        const aVec = polar(ctrl.angleDeg, ctrl.len);
        const pair = analysePair(aVec, ROD);
        panelWash = new Wash();
        rodInk = new B.Ink();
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
        host.report({
          met: checkMet({ step: host.step, controls: ctrl, settled, seen }),
          notes: [],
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
        const s = restPoint(rodA) && Math.abs(queryDial.value - queryDial.target) < 1e-9;
        if (s !== settled) {
          settled = s;
          feed();
        }
        return false;
      });

      const cut = () => {
        ink = new B.Ink();
        borderInk(ink, [...LAYOUT.border]);
        drawDialFace(ink);
        ink.instant("main");
        ink.build();
        rebuildRod();
        rebuildRose();
      };
      cut();
      host.captionBox(LAYOUT.captionBox, "left");
      host.ready();

      return {
        build() {
          cut();
        },
        draw(ctx: CanvasRenderingContext2D) {
          if (!ink) return false;
          panelWash?.draw(ctx, Infinity);
          ink.draw(ctx, Infinity);
          rodInk?.draw(ctx, Infinity);
          roseInk?.draw(ctx, Infinity);

          engraveText(ctx, "Vectors", LAYOUT.head[0], LAYOUT.head[1], {
            font: FONTS.roman,
            size: 30,
            track: 0.14,
          });

          const pair = analysePair(polar(ctrl.angleDeg, ctrl.len), ROD);
          drawDialLabels(ctx, ctrl.angleDeg, ctrl.len, pair.cosine);
          drawStripLabels(ctx, pair.dot);

          const rows = ledgerRows(ctrl.queryDeg, ctrl.mode);
          drawRoseLabels(ctx, ctrl.mode, rows[0]?.word ?? "");
          drawLedgerText(ctx, rows, ctrl.mode);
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
