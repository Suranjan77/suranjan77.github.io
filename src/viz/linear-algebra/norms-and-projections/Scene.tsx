"use client";

/**
 * Norms and projections — Plotter-Sketch Sheet.
 *
 * Left: plotted coordinate sheet with construction grid & cross, constraint
 * line n·w = c (or line ℓ), expanding norm contour rings (L2 circle, L1
 * diamond, L∞ square) with an off-register chalky block on the touching norm
 * ball, and coral callouts for 90° orthogonality (L2) vs axis-corner sparsity
 * (L1). Bottom-left: native norm selector (createChoice) and ±12° line-turn
 * buttons on step 6. Right: Three Unit Balls + live norm comparison table,
 * drafted 3× Contact Detail zoom inset, and KaTeX legend.
 */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import type { Vec2 } from "@/viz/kit/math/vec";
import PlateStage, { type PlateHost, type PlateMount } from "@/viz/plate/PlateStage";
import { createChoice } from "@/viz/plate/controls/index.js";
import {
  B,
  FONTS,
  PAL,
  SKETCH,
  borderInk,
  constructCross,
  constructGrid,
  constructLine,
  coralCallout,
  coralLine,
  engraveText,
  offsetBlock,
  titleHighlight,
  wrapLines,
} from "@/viz/plate/engine/index.js";
import { checkMet } from "./checks";
import {
  LINE_C,
  NEAR_A,
  NEAR_B,
  START_DEG,
  STATIONS,
  TURN_DEG,
  ballOutline,
  formatP,
  lpNorm,
  modeOf,
  normalAt,
  onAxis,
  pAt,
  ringRadii,
  touchNear,
  touchWeights,
  type Mode,
  type Touch,
} from "./model";

export const LAYOUT = {
  border: [70, 44, 1850, 1016] as const,
  head: [120, 86] as const,
  board: [125, 160, 1020, 885] as const,
  selector: [130, 910, 1010, 968] as const,
  presets: {
    l2: [188, 939] as const,
    l1: [298, 939] as const,
    linf: [408, 939] as const,
    "min-l2": [528, 939] as const,
    "min-l1": [658, 939] as const,
    "turn-line": [792, 939] as const,
  },
  turnLeftBtn: [884, 920, 942, 958] as const,
  turnRightBtn: [950, 920, 1008, 958] as const,
  ballsCard: [1075, 160, 1805, 490] as const,
  ballsCentre: [1215, 340] as const,
  ballsRadius: 88,
  zoomCard: [1075, 515, 1805, 760] as const,
  zoomBox: [1102, 560, 1392, 742] as const,
  legend: [1075, 785, 730, 185] as const,
} as const;

const PRESET_IDS = ["l2", "l1", "linf", "min-l2", "min-l1", "turn-line"] as const;
type PresetId = (typeof PRESET_IDS)[number];

const PRESET_LABELS: Record<PresetId, string> = {
  l2: "L2",
  l1: "L1",
  linf: "L∞",
  "min-l2": "min L2",
  "min-l1": "min L1",
  "turn-line": "turn line",
};

const MET_NOTE = [
  "Residual meets the line at 90°: least squares.",
  "Diamond touches at a corner along the line.",
  "Square corner reaches the line at distance 1.20.",
  "L2 circle touches off both axes: both weights non-zero.",
  "L1 diamond corner lands on an axis: one weight is zero.",
  "Turned and counted: the L1 touch lands on an axis every time.",
];

type Pt = [number, number];

const num = (v: number) => (v < 0 && Math.abs(v) >= 0.005 ? "−" : "") + Math.abs(v).toFixed(2);
const pText = (p: number) => (p === Infinity ? "∞" : formatP(p));
const unit = (v: Vec2): Pt => {
  const L = Math.hypot(v[0], v[1]) || 1;
  return [v[0] / L, v[1] / L];
};

function clipSeg(a: Pt, b: Pt, r: readonly [number, number, number, number]): [Pt, Pt] | null {
  let t0 = 0;
  let t1 = 1;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  for (const [p, q] of [
    [-dx, a[0] - r[0]],
    [dx, r[2] - a[0]],
    [-dy, a[1] - r[1]],
    [dy, r[3] - a[1]],
  ] as [number, number][]) {
    if (p === 0) {
      if (q < 0) return null;
      continue;
    }
    const u = q / p;
    if (p < 0) {
      if (u > t1) return null;
      if (u > t0) t0 = u;
    } else {
      if (u < t0) return null;
      if (u < t1) t1 = u;
    }
  }
  return [
    [a[0] + dx * t0, a[1] + dy * t0],
    [a[0] + dx * t1, a[1] + dy * t1],
  ];
}

interface Geo {
  station: number;
  mode: Mode;
  p: number;
  deg: number;
  touch: Touch;
  origin: Pt;
  scale: number;
}

function geoFor(station: number, net: number): Geo {
  const v = station / (STATIONS - 1);
  const mode = modeOf(v);
  const p = pAt(v);
  const deg = START_DEG + (station === 5 ? TURN_DEG * net : 0);
  const touch = mode === "near" ? touchNear(p) : touchWeights(p, deg);
  const origin: Pt = mode === "near" ? [550, 680] : [572, 522];
  const scale = mode === "near" ? 120 : 108;
  return { station, mode, p, deg, touch, origin, scale };
}

function shore(
  ink: B.Ink,
  a: Pt,
  b: Pt,
  away: Pt,
  inside: (p: Pt) => boolean,
) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const d = unit([b[0] - a[0], b[1] - a[1]]);
  const lean = 0.45;
  const m: Pt = [
    away[0] * Math.cos(lean) + d[0] * Math.sin(lean),
    away[1] * Math.cos(lean) + d[1] * Math.sin(lean),
  ];
  for (let s = 5, i = 0; s < L; s += 11, i++) {
    const len = 16 * (0.48 + 0.52 * Math.abs(Math.sin(i * 1.7 + 0.6)));
    const p0: Pt = [a[0] + d[0] * s + away[0] * 3, a[1] + d[1] * s + away[1] * 3];
    const p1: Pt = [p0[0] + m[0] * len, p0[1] + m[1] * len];
    if (!inside(p0) || !inside(p1)) continue;
    B.stroke(ink, [p0, p1], 0.85, { taper: 4, swell: true });
  }
}

export default function NormsScene() {
  const lesson = useMemo(() => findLesson("norms-and-projections"), []);
  const steps = lesson?.steps ?? [];

  const mount: PlateMount = useMemo(
    () => (host: PlateHost) => {
      let stationIdx = Math.max(0, Math.min(STATIONS - 1, host.step));
      let auto = false;
      let net = 0;
      let turnsMade = 0;
      let onAxisCount = 0;
      let lastAxis: 0 | 1 | null = null;
      let statusNote = "";

      let frameInk = new B.Ink();
      let dynInk = new B.Ink();

      const resetVisit = () => {
        net = 0;
        turnsMade = 0;
        onAxisCount = 0;
        lastAxis = onAxis(touchWeights(1, START_DEG).contact);
        statusNote = "";
      };
      resetVisit();

      const modeChoice = createChoice(host.sheet, {
        options: PRESET_IDS.map((id) => ({
          id,
          label: `${PRESET_LABELS[id]} norm mode`,
          at: [...LAYOUT.presets[id]],
        })),
        init: PRESET_IDS[stationIdx],
        label: "norm and mode selector",
        grab: 54,
        draw: false,
      });
      host.controls.add(modeChoice);

      const makeTurnBtn = (label: string, onClick: () => void) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "plate-control";
        b.setAttribute("aria-label", label);
        Object.assign(b.style, {
          position: "absolute",
          background: "transparent",
          border: "0",
          padding: "0",
          cursor: "pointer",
          pointerEvents: "auto",
        });
        b.addEventListener("click", onClick);
        host.overlay.appendChild(b);
        return b;
      };

      const turn = (d: number) => {
        if (stationIdx !== 5) return;
        net += d;
        turnsMade += 1;
        const t = touchWeights(1, START_DEG + TURN_DEG * net);
        const ax = onAxis(t.contact);
        if (ax !== null) onAxisCount += 1;
        if (ax !== null && lastAxis !== null && ax !== lastAxis) {
          statusNote = "Jumped from one axis to the other, never between.";
        }
        lastAxis = ax;
        rebuildDynamic();
        feed();
      };

      const turnLeftBtn = makeTurnBtn("Turn line left 12 degrees (key [)", () => turn(1));
      const turnRightBtn = makeTurnBtn("Turn line right 12 degrees (key ])", () => turn(-1));

      const syncBtns = () => {
        const L = host.sheet.layout as unknown as { ox: number; oy: number; scale: number };
        const show = stationIdx === 5;
        turnLeftBtn.hidden = !show;
        turnRightBtn.hidden = !show;
        if (!show) return;
        for (const [btn, r] of [
          [turnLeftBtn, LAYOUT.turnLeftBtn],
          [turnRightBtn, LAYOUT.turnRightBtn],
        ] as const) {
          btn.style.left = `${L.ox + r[0] * L.scale}px`;
          btn.style.top = `${L.oy + r[1] * L.scale}px`;
          btn.style.width = `${(r[2] - r[0]) * L.scale}px`;
          btn.style.height = `${(r[3] - r[1]) * L.scale}px`;
        }
      };

      const ballMini = (p: number, r = 1, n = 180): Pt[] => {
        const [cx, cy] = LAYOUT.ballsCentre;
        const rad = LAYOUT.ballsRadius;
        return ballOutline(p, r, n).map((u) => [cx + u[0] * rad, cy - u[1] * rad]);
      };

      const buildStatic = () => {
        frameInk = new B.Ink();
        borderInk(frameInk, [...LAYOUT.border]);
        for (const box of [LAYOUT.board, LAYOUT.ballsCard, LAYOUT.zoomCard]) {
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
        // Drafted zoom inset box
        const [zx0, zy0, zx1, zy1] = LAYOUT.zoomBox;
        B.outline(
          frameInk,
          [
            [zx0, zy0],
            [zx1, zy0],
            [zx1, zy1],
            [zx0, zy1],
          ],
          { w: 1.2, vary: 0.05 },
        );
        // Three unit balls reference outlines
        for (const pVal of [1, 2, Infinity]) {
          B.outline(frameInk, ballMini(pVal), { w: 1.05, vary: 0.2, step: 3, run: 0 });
        }
        frameInk.instant("main");
        frameInk.build();
      };

      const rebuildDynamic = () => {
        const geo = geoFor(stationIdx, net);
        const { p, touch, origin, scale, mode } = geo;
        const weights = mode === "weights";
        const toBoard = (u: Vec2): Pt => [origin[0] + u[0] * scale, origin[1] - u[1] * scale];
        const clipRect: readonly [number, number, number, number] = [
          LAYOUT.board[0] + 18,
          LAYOUT.board[1] + 18,
          LAYOUT.board[2] - 18,
          LAYOUT.board[3] - 18,
        ];

        dynInk = new B.Ink();

        // 1. Constraint line clipped to the coordinate sheet
        const lineU: [Vec2, Vec2] = weights
          ? (() => {
              const n = normalAt(geo.deg);
              const base: Vec2 = [n[0] * LINE_C, n[1] * LINE_C];
              const t: Vec2 = [-n[1], n[0]];
              return [
                [base[0] - 12 * t[0], base[1] - 12 * t[1]],
                [base[0] + 12 * t[0], base[1] + 12 * t[1]],
              ];
            })()
          : [
              [-12 * NEAR_A[0], -12 * NEAR_A[1]],
              [12 * NEAR_A[0], 12 * NEAR_A[1]],
            ];
        const lineS = clipSeg(toBoard(lineU[0]), toBoard(lineU[1]), clipRect) as [Pt, Pt];
        const centre = toBoard(touch.centre);
        const contact = toBoard(touch.contact);
        const ld = unit([lineS[1][0] - lineS[0][0], lineS[1][1] - lineS[0][1]]);
        let away: Pt = [-ld[1], ld[0]];
        if ((centre[0] - contact[0]) * away[0] + (centre[1] - contact[1]) * away[1] > 0) {
          away = [-away[0], -away[1]];
        }

        B.stroke(dynInk, [lineS[0], lineS[1]], 2.1, { taper: 10, swell: false });
        shore(
          dynInk,
          lineS[0],
          lineS[1],
          away,
          (q) =>
            q[0] > clipRect[0] &&
            q[0] < clipRect[2] &&
            q[1] > clipRect[1] &&
            q[1] < clipRect[3],
        );

        // 2. Plotted contour rings from centre out to touching ring
        const ringPts = (r: number, n = 220): Pt[] =>
          ballOutline(p, r, n).map((u) => toBoard([touch.centre[0] + u[0], touch.centre[1] + u[1]]));
        for (const r of ringRadii(touch.radius, 0.3)) {
          B.outline(dynInk, ringPts(r), { w: 0.9, vary: 0.2, step: 3, run: 0, seed: 7 + Math.round(r * 4) });
        }
        B.outline(dynInk, ringPts(touch.radius), { w: 2.5, vary: 0.25, step: 2.5, run: 0, seed: 3 });

        // 3. Centre & contact dots
        if (weights) dynInk.dot(centre[0], centre[1], 3.4);
        else {
          const cRing: Pt[] = Array.from({ length: 18 }, (_, i) => {
            const a = (i / 18) * Math.PI * 2;
            return [centre[0] + 6.5 * Math.cos(a), centre[1] + 6.5 * Math.sin(a)];
          });
          B.outline(dynInk, cRing, { w: 1.3, vary: 0.15, step: 2, run: 0 });
          dynInk.dot(centre[0], centre[1], 2.6);
        }
        dynInk.dot(contact[0], contact[1], 4.2);

        // 4. Heavy outline on the active unit ball in top-right panel
        B.outline(dynInk, ballMini(p, 1, 200), { w: 2.6, vary: 0.22, step: 2.5, run: 0, seed: 11 });

        // 5. Turn-line buttons outline on step 6
        if (stationIdx === 5) {
          for (const r of [LAYOUT.turnLeftBtn, LAYOUT.turnRightBtn]) {
            B.outline(
              dynInk,
              [
                [r[0], r[1]],
                [r[2], r[1]],
                [r[2], r[3]],
                [r[0], r[3]],
              ],
              { w: 1.2, vary: 0.05 },
            );
          }
        }

        dynInk.instant("main");
        dynInk.build();
        host.sheet.invalidate();
      };

      const feed = () => {
        const geo = geoFor(stationIdx, net);
        const value = stationIdx / (STATIONS - 1);
        const met = checkMet({
          step: host.step,
          value,
          dragging: false,
          turns: turnsMade,
        });
        const rv: Vec2 =
          geo.mode === "weights"
            ? geo.touch.contact
            : [NEAR_B[0] - geo.touch.contact[0], NEAR_B[1] - geo.touch.contact[1]];
        const normNote = `p = ${pText(geo.p)} · ‖·‖₁=${num(lpNorm(rv, 1))} · ‖·‖₂=${num(lpNorm(rv, 2))} · ‖·‖∞=${num(lpNorm(rv, Infinity))}`;
        const activeNote = statusNote || (met ? MET_NOTE[host.step] : normNote);
        host.report({ met, notes: [activeNote] });
        host.describe(
          `Norms and projections, mode ${PRESET_LABELS[PRESET_IDS[stationIdx]]}, ${normNote}`,
        );
      };

      modeChoice.onChange((id: string) => {
        if (auto) return;
        const idx = PRESET_IDS.indexOf(id as PresetId);
        if (idx < 0) return;
        stationIdx = idx;
        if (stationIdx !== 5) statusNote = "";
        syncBtns();
        rebuildDynamic();
        feed();
      });

      host.onKey((event: KeyboardEvent) => {
        if (event.key === "[" || event.key === "]") {
          if (stationIdx !== 5) return;
          event.preventDefault();
          turn(event.key === "[" ? 1 : -1);
        }
      });

      host.onStep((idx) => {
        const clamped = Math.max(0, Math.min(STATIONS - 1, idx));
        auto = true;
        stationIdx = clamped;
        modeChoice.set(PRESET_IDS[clamped]);
        auto = false;
        resetVisit();
        syncBtns();
        rebuildDynamic();
        feed();
      });

      buildStatic();
      rebuildDynamic();
      syncBtns();
      host.legend(LAYOUT.legend);
      host.ready();
      feed();

      return {
        build() {
          buildStatic();
          rebuildDynamic();
          syncBtns();
        },
        draw(ctx: CanvasRenderingContext2D) {
          syncBtns();
          const geo = geoFor(stationIdx, net);
          const { p, touch, origin, scale, mode } = geo;
          const weights = mode === "weights";
          const toBoard = (u: Vec2): Pt => [origin[0] + u[0] * scale, origin[1] - u[1] * scale];
          const centre = toBoard(touch.centre);
          const contact = toBoard(touch.contact);
          const sq = Math.abs(p - 2) < 0.02;
          const axis = weights ? onAxis(touch.contact) : null;
          const [bx0, by0, bx1, by1] = LAYOUT.board;

          // ---- Layer 1: Off-register chalky colour blocks (strictly UNDER graphite)
          titleHighlight(ctx, LAYOUT.head[0], LAYOUT.head[1], 140, { h: 26 });

          // Touching norm contour fill
          const touchPoly = ballOutline(p, touch.radius, 180).map((u) =>
            toBoard([touch.centre[0] + u[0], touch.centre[1] + u[1]]),
          );
          offsetBlock(ctx, touchPoly, axis !== null || sq ? SKETCH.sage : SKETCH.mustard, {
            dx: 6,
            dy: 5,
            alpha: 0.24,
            seed: 3,
          });

          // Active preset pill highlight
          const activeId = PRESET_IDS[stationIdx];
          const pAtPos = LAYOUT.presets[activeId];
          offsetBlock(
            ctx,
            [
              [pAtPos[0] - 48, pAtPos[1] - 16],
              [pAtPos[0] + 48, pAtPos[1] - 16],
              [pAtPos[0] + 48, pAtPos[1] + 15],
              [pAtPos[0] - 48, pAtPos[1] + 15],
            ],
            SKETCH.mustard,
            { dx: 4, dy: 3, alpha: 0.44, seed: 13 },
          );

          if (stationIdx === 5) {
            for (const r of [LAYOUT.turnLeftBtn, LAYOUT.turnRightBtn]) {
              offsetBlock(
                ctx,
                [
                  [r[0], r[1]],
                  [r[2], r[1]],
                  [r[2], r[3]],
                  [r[0], r[3]],
                ],
                SKETCH.sage,
                { dx: 3, dy: 3, alpha: 0.36, seed: 17 },
              );
            }
          }

          // Active unit ball in top-right card
          offsetBlock(ctx, ballMini(p, 1, 160), SKETCH.sage, {
            dx: 5,
            dy: 4,
            alpha: 0.28,
            seed: 5,
          });

          // Active norm readout row highlight in top-right card
          const rowIdx = p === 1 ? 0 : p === 2 ? 1 : 2;
          const rowBaseY = weights ? 302 : 254;
          const rowY = rowBaseY + rowIdx * 42;
          offsetBlock(
            ctx,
            [
              [1425, rowY - 22],
              [1778, rowY - 22],
              [1778, rowY + 12],
              [1425, rowY + 12],
            ],
            SKETCH.mustard,
            { dx: 4, dy: 3, alpha: 0.34, seed: 19 },
          );

          // ---- Layer 2: Light construction graphite (#a8998a, overshooting guides)
          const gxMin = origin[0] - Math.floor((origin[0] - bx0 - 24) / scale) * scale;
          const gxMax = origin[0] + Math.floor((bx1 - 24 - origin[0]) / scale) * scale;
          const gyMin = origin[1] - Math.floor((origin[1] - by0 - 24) / scale) * scale;
          const gyMax = origin[1] + Math.floor((by1 - 24 - origin[1]) / scale) * scale;
          constructGrid(ctx, [gxMin, gyMin, gxMax, gyMax], scale, scale, {
            alpha: 0.28,
            overshoot: 10,
          });
          constructLine(ctx, [bx0 + 18, origin[1]], [bx1 - 18, origin[1]], {
            overshoot: 8,
            alpha: 0.65,
            w: 1.0,
          });
          constructLine(ctx, [origin[0], by0 + 18], [origin[0], by1 - 18], {
            overshoot: 8,
            alpha: 0.65,
            w: 1.0,
          });
          constructCross(ctx, origin[0], origin[1], { size: 10 });
          if (!weights) {
            constructCross(ctx, centre[0], centre[1], { size: 10 });
          }

          // Top-right unit balls construction cross
          const [bcx, bcy] = LAYOUT.ballsCentre;
          const br = LAYOUT.ballsRadius;
          constructLine(ctx, [bcx - br * 1.24, bcy], [bcx + br * 1.24, bcy], { overshoot: 4, alpha: 0.55 });
          constructLine(ctx, [bcx, bcy - br * 1.24], [bcx, bcy + br * 1.24], { overshoot: 4, alpha: 0.55 });
          constructCross(ctx, bcx, bcy, { size: 8 });

          // ---- Layer 3: Plotted dark graphite strokes & lettering
          frameInk.draw(ctx, Infinity);
          dynInk.draw(ctx, Infinity);

          // Title & Question
          engraveText(ctx, "NORMS AND PROJECTIONS", LAYOUT.head[0], LAYOUT.head[1], {
            font: FONTS.roman,
            size: 27,
            weight: 600,
            track: 0.11,
            align: "left",
          });
          engraveText(
            ctx,
            "What is the closest point, and what does 'close' mean?",
            LAYOUT.head[0],
            LAYOUT.head[1] + 28,
            { font: FONTS.roman, size: 18, italic: true, weight: 400, align: "left" },
          );

          // Left coordinate sheet annotations
          engraveText(
            ctx,
            weights ? "MINIMUM-NORM WEIGHTS ON CONSTRAINT LINE" : "CLOSEST POINT ON LINE BY GROWING NORM BALLS",
            bx0 + 22,
            by0 + 30,
            { font: FONTS.roman, size: 13, weight: 600, track: 0.14, align: "left", color: PAL.inkSoft },
          );
          engraveText(ctx, weights ? "O" : "b", centre[0] - 14, centre[1] - 10, {
            font: FONTS.roman,
            size: 20,
            italic: true,
            weight: 600,
            align: "right",
          });
          engraveText(ctx, weights ? "w" : "c", contact[0] + 14, contact[1] + 20, {
            font: FONTS.roman,
            size: 20,
            italic: true,
            weight: 700,
            align: "left",
          });
          if (weights) {
            engraveText(ctx, "w₁", bx1 - 24, origin[1] - 10, {
              font: FONTS.roman,
              size: 18,
              italic: true,
              align: "right",
            });
            engraveText(ctx, "w₂", origin[0] + 12, by0 + 44, {
              font: FONTS.roman,
              size: 18,
              italic: true,
              align: "left",
            });
            const n = normalAt(geo.deg);
            const anchorLine = toBoard([n[0] * LINE_C - 1.2 * n[1], n[1] * LINE_C + 1.2 * n[0]]);
            engraveText(ctx, `n·w = ${LINE_C}`, anchorLine[0] + 10, anchorLine[1] - 8, {
              font: FONTS.roman,
              size: 17,
              italic: true,
              align: "left",
            });
          } else {
            const lineAnchor = toBoard([2.2, 2.2 * NEAR_A[1]]);
            engraveText(ctx, "ℓ", lineAnchor[0], lineAnchor[1] - 14, {
              font: FONTS.roman,
              size: 20,
              italic: true,
              align: "center",
            });
          }

          // Selector bar labels
          for (const id of PRESET_IDS) {
            const [px, py] = LAYOUT.presets[id];
            const on = id === activeId;
            engraveText(ctx, PRESET_LABELS[id], px, py + 5, {
              font: FONTS.roman,
              size: 15,
              weight: on ? 700 : 400,
              color: on ? PAL.ink : PAL.inkSoft,
            });
          }
          if (stationIdx === 5) {
            engraveText(
              ctx,
              "-12°",
              (LAYOUT.turnLeftBtn[0] + LAYOUT.turnLeftBtn[2]) / 2,
              LAYOUT.turnLeftBtn[1] + 24,
              { font: FONTS.roman, size: 15, weight: 600 },
            );
            engraveText(
              ctx,
              "+12°",
              (LAYOUT.turnRightBtn[0] + LAYOUT.turnRightBtn[2]) / 2,
              LAYOUT.turnRightBtn[1] + 24,
              { font: FONTS.roman, size: 15, weight: 600 },
            );
          }

          // ---- Top-right Card: Three Unit Balls & Live Norm Comparison
          const [cx0, cy0] = LAYOUT.ballsCard;
          engraveText(ctx, "THREE UNIT BALLS & NORM COMPARISON", cx0 + 24, cy0 + 32, {
            font: FONTS.roman,
            size: 14,
            weight: 600,
            track: 0.14,
            align: "left",
          });
          for (const [pv, yOff, lbl] of [
            [1, -0.42, "p = 1"],
            [2, 0.28, "p = 2"],
            [Infinity, 0.82, "p = ∞"],
          ] as const) {
            const y = bcy - yOff * br;
            const on = Math.abs(p - pv) < 1e-9 || (pv === Infinity && p === Infinity);
            engraveText(ctx, lbl, bcx + br + 16, y + 5, {
              font: FONTS.roman,
              size: 16,
              italic: true,
              weight: on ? 700 : 400,
              color: on ? SKETCH.coral : PAL.inkSoft,
              align: "left",
            });
          }

          const rv: Vec2 = weights
            ? touch.contact
            : [NEAR_B[0] - touch.contact[0], NEAR_B[1] - touch.contact[1]];
          if (weights) {
            const w0 = num(touch.contact[0]);
            const w1 = num(touch.contact[1]);
            engraveText(ctx, `w = (${w0}, ${w1})`, 1430, 245, {
              font: FONTS.roman,
              size: 21,
              weight: 600,
              color: axis !== null ? SKETCH.coral : PAL.ink,
              align: "left",
            });
          }
          const rows: [number, string, number][] = [
            [1, "‖·‖₁  (L1 diamond)", lpNorm(rv, 1)],
            [2, "‖·‖₂  (L2 circle)", lpNorm(rv, 2)],
            [Infinity, "‖·‖∞  (L∞ square)", lpNorm(rv, Infinity)],
          ];
          rows.forEach(([pv, title, val], idx) => {
            const y = rowBaseY + idx * 42;
            const on = Math.abs(p - pv) < 1e-9 || (pv === Infinity && p === Infinity);
            engraveText(ctx, `${title}: ${num(val)}`, 1432, y, {
              font: FONTS.roman,
              size: 18,
              weight: on ? 700 : 400,
              color: on ? PAL.ink : PAL.inkSoft,
              align: "left",
            });
          });
          engraveText(ctx, `active norm: p = ${pText(p)}`, 1432, 434, {
            font: FONTS.roman,
            size: 16,
            italic: true,
            color: PAL.inkSoft,
            align: "left",
          });
          if (stationIdx === 5) {
            engraveText(
              ctx,
              `axis hits: ${onAxisCount} of ${turnsMade} turns  ·  line normal ${Math.round(geo.deg)}°`,
              1432,
              466,
              { font: FONTS.roman, size: 16, weight: 600, color: SKETCH.coral, align: "left" },
            );
          }

          // ---- Mid-right Card: Enlarged Contact Detail (clipped drafted zoom inset)
          const [zxCard0, zyCard0] = LAYOUT.zoomCard;
          engraveText(ctx, "ENLARGED CONTACT DETAIL (3×)", zxCard0 + 24, zyCard0 + 30, {
            font: FONTS.roman,
            size: 14,
            weight: 600,
            track: 0.14,
            align: "left",
          });

          const [zx0, zy0, zx1, zy1] = LAYOUT.zoomBox;
          const zcx = (zx0 + zx1) / 2;
          const zcy = (zy0 + zy1) / 2;
          const MG = 2.6;
          const zoomPt = (q: Pt): Pt => [zcx + MG * (q[0] - contact[0]), zcy + MG * (q[1] - contact[1])];

          ctx.save();
          ctx.beginPath();
          ctx.rect(zx0 + 2, zy0 + 2, zx1 - zx0 - 4, zy1 - zy0 - 4);
          ctx.clip();

          constructCross(ctx, zcx, zcy, { size: 14 });
          const zBall = ballOutline(p, touch.radius, 360).map((u) =>
            zoomPt(toBoard([touch.centre[0] + u[0], touch.centre[1] + u[1]])),
          );
          offsetBlock(ctx, zBall, axis !== null || sq ? SKETCH.sage : SKETCH.mustard, {
            dx: 4,
            dy: 3,
            alpha: 0.3,
            seed: 21,
          });
          ctx.strokeStyle = PAL.ink;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          zBall.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          ctx.closePath();
          ctx.stroke();

          // Constraint line in zoom inset
          const lineZoomA: Pt = [
            zcx - (weights ? normalAt(geo.deg)[1] : NEAR_A[0]) * -200,
            zcy - (weights ? normalAt(geo.deg)[0] : -NEAR_A[1]) * -200,
          ];
          const lineDir = weights
            ? unit([-normalAt(geo.deg)[1], -normalAt(geo.deg)[0]])
            : unit([NEAR_A[0], -NEAR_A[1]]);
          void lineZoomA;
          ctx.strokeStyle = PAL.ink;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(zcx - lineDir[0] * 220, zcy - lineDir[1] * 220);
          ctx.lineTo(zcx + lineDir[0] * 220, zcy + lineDir[1] * 220);
          ctx.stroke();

          if (sq) {
            const toC = unit([centre[0] - contact[0], centre[1] - contact[1]]);
            coralLine(ctx, [[zcx, zcy], [zcx + toC[0] * 110, zcy + toC[1] * 110]], { w: 2.0 });
            const t0: Pt = lineDir[0] >= 0 ? lineDir : [-lineDir[0], -lineDir[1]];
            const m = 18;
            coralLine(
              ctx,
              [
                [zcx + t0[0] * m, zcy + t0[1] * m],
                [zcx + t0[0] * m + toC[0] * m, zcy + t0[1] * m + toC[1] * m],
                [zcx + toC[0] * m, zcy + toC[1] * m],
              ],
              { w: 1.8 },
            );
          }
          if (axis !== null) {
            const axDir = unit([origin[0] - contact[0], origin[1] - contact[1]]);
            coralLine(ctx, [[zcx, zcy], [zcx + axDir[0] * 120, zcy + axDir[1] * 120]], { w: 3.0 });
          }

          ctx.fillStyle = SKETCH.coral;
          ctx.beginPath();
          ctx.arc(zcx, zcy, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Zoom card text summary
          const headTitle = sq
            ? "Right-angle tangency"
            : axis !== null
              ? "Corner contact on axis"
              : "Corner contact";
          const headSub = sq
            ? "The L2 circle grazes the line cleanly at 90°: both coordinates stay active."
            : axis !== null
              ? `The L1 diamond hits the line at a sharp corner on an axis, forcing ${axis === 0 ? "w₂ = 0" : "w₁ = 0"}.`
              : p === 1
                ? "The L1 diamond's corner touches first, sliding away from the perpendicular foot."
                : "The L∞ square's corner reaches the line first, nearer in max norm.";
          engraveText(ctx, headTitle, 1418, zyCard0 + 74, {
            font: FONTS.roman,
            size: 22,
            italic: true,
            weight: 600,
            color: SKETCH.coral,
            align: "left",
          });
          wrapLines(ctx, headSub, 360, { font: FONTS.roman, size: 17, italic: true, weight: 400 }).forEach(
            (line: string, i: number) => {
              engraveText(ctx, line, 1418, zyCard0 + 112 + i * 25, {
                font: FONTS.roman,
                size: 17,
                italic: true,
                align: "left",
              });
            },
          );

          // ---- Layer 4: Coral explaining marks & margin callouts
          if (sq) {
            coralLine(ctx, [centre, contact], { w: 2.3 });
            const toC = unit([centre[0] - contact[0], centre[1] - contact[1]]);
            const lDir = unit(weights ? [-normalAt(geo.deg)[1], -normalAt(geo.deg)[0]] : [NEAR_A[0], -NEAR_A[1]]);
            const t0: Pt = lDir[0] >= 0 ? lDir : [-lDir[0], -lDir[1]];
            const m = 14;
            coralLine(
              ctx,
              [
                [contact[0] + t0[0] * m, contact[1] + t0[1] * m],
                [contact[0] + t0[0] * m + toC[0] * m, contact[1] + t0[1] * m + toC[1] * m],
                [contact[0] + toC[0] * m, contact[1] + toC[1] * m],
              ],
              { w: 1.8 },
            );
            coralCallout(
              ctx,
              contact,
              [bx0 + 28, by0 + 70],
              [
                "90° perpendicular (least squares)",
                weights ? "Smallest L2 weights keep both coordinates." : "Residual meets line at a right angle.",
              ],
              { curve: -18 },
            );
          } else if (axis !== null) {
            coralLine(ctx, [origin, contact], { w: 3.8 });
            coralCallout(
              ctx,
              contact,
              [bx0 + 28, by0 + 70],
              [
                "Exact zero weight (sparse!)",
                axis === 0 ? `w = (${num(touch.contact[0])}, 0.00): w₂ = 0` : `w = (0.00, ${num(touch.contact[1])}): w₁ = 0`,
              ],
              { curve: -18 },
            );
          } else {
            coralCallout(
              ctx,
              contact,
              [bx0 + 28, by0 + 70],
              [
                p === 1 ? "L1 diamond corner touches first" : "L∞ square corner touches first",
                `Distance ${num(touch.radius)} differs from L2's foot.`,
              ],
              { curve: -16 },
            );
          }

          return false;
        },
        dispose() {
          turnLeftBtn.remove();
          turnRightBtn.remove();
        },
      };
    },
    [],
  );

  return (
    <PlateStage
      mount={mount}
      label="Norms and projections: compare L2, L1, and max norms and see how L1 yields sparse weights"
      steps={steps}
    />
  );
}
