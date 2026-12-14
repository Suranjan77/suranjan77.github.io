"use client";

/**
 * Eigenvectors — Plotter-Sketch Drafted Tile & Protractor Alignment Sheet.
 *
 * Left: light construction grid + compass circle, unit square tile and its
 * deformed parallelogram A(tile) with off-register chalky block & plotted hatching,
 * draggable unit direction ray v (createDial) and image vector Av, turning-gap
 * mustard wedge, and coral eigen-axes when Av = λv.
 * Right: matrix preset card + enlarged angle-gap vernier scale, plotted power-
 * iteration convergence chart (v_{k+1} = Av_k / ‖Av_k‖) with Apply-A button, and
 * KaTeX legend. Zero theatrical timers, zero visible pens/markers.
 */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import { apply, type Mat2 } from "@/viz/kit/math/mat2";
import type { Vec2 } from "@/viz/kit/math/vec";
import PlateStage, { type PlateHost, type PlateMount } from "@/viz/plate/PlateStage";
import { createChoice, createDial } from "@/viz/plate/controls/index.js";
import {
  B,
  FONTS,
  PAL,
  SKETCH,
  borderInk,
  constructCircle,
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
import { ALIGNED, MIN_APPLICATIONS, SETTLED_DEG, checkMet } from "./checks";
import {
  DEG,
  FLIP,
  ROTATED,
  SHEAR,
  STATIONS,
  SYMMETRIC,
  alignment,
  direction,
  eigenLines,
  lineAngle,
  matrixAt,
  powerIteration,
  startVector,
} from "./model";

export const LAYOUT = {
  border: [70, 44, 1850, 1016] as const,
  head: [120, 86] as const,
  board: {
    box: [125, 160, 995, 955] as const,
    origin: [495, 595] as const,
    scale: 112, // world px per math unit
  },
  card: [1065, 160, 1805, 455] as const,
  presets: {
    sym: [1155, 422] as const,
    flip: [1325, 422] as const,
    shear: [1495, 422] as const,
    rot: [1675, 422] as const,
  },
  power: [1065, 485, 1805, 775] as const,
  applyBtn: [1695, 530, 1785, 566] as const,
  resetBtn: [1590, 530, 1678, 566] as const,
  legend: [1065, 795, 740, 180] as const,
} as const;

type MatrixId = "sym" | "flip" | "shear" | "rot";

const MATRICES: Record<MatrixId, { m: Mat2; label: string; tag: string }> = {
  sym: { m: SYMMETRIC, label: "symmetric", tag: "two axes (λ = 3, 1)" },
  flip: { m: FLIP, label: "reflection-stretch", tag: "sign flip (λ = 3, -1)" },
  shear: { m: SHEAR, label: "shear", tag: "one axis only (λ = 1)" },
  rot: { m: ROTATED, label: "rotate 40°", tag: "complex λ (no real axis)" },
};

const STEP_START: readonly { id: MatrixId; angleDeg: number; apps: number }[] = [
  { id: "sym", angleDeg: 20, apps: 0 },
  { id: "sym", angleDeg: 15, apps: 0 },
  { id: "flip", angleDeg: 135, apps: 0 },
  { id: "shear", angleDeg: 35, apps: 0 },
  { id: "rot", angleDeg: 25, apps: 0 },
  { id: "sym", angleDeg: 100, apps: 0 },
];

const fmt = (v: number) => (Math.abs(v) < 0.005 ? "0.00" : v.toFixed(2));

function toSheet(v: Vec2): [number, number] {
  return [
    LAYOUT.board.origin[0] + v[0] * LAYOUT.board.scale,
    LAYOUT.board.origin[1] - v[1] * LAYOUT.board.scale,
  ];
}

function drawGraphiteArrow(
  ink: B.Ink,
  from: [number, number],
  to: [number, number],
  w: number,
  head = 10,
) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const L = Math.hypot(dx, dy);
  if (L < 3) return;
  const ang = Math.atan2(dy, dx);
  B.stroke(ink, [from, to], w, { taper: 2 });
  B.stroke(
    ink,
    [
      [to[0] - head * Math.cos(ang - 0.42), to[1] - head * Math.sin(ang - 0.42)],
      to,
      [to[0] - head * Math.cos(ang + 0.42), to[1] - head * Math.sin(ang + 0.42)],
    ],
    Math.max(1.0, w * 0.82),
    { taper: 1, swell: false },
  );
}

export default function EigenvectorsScene() {
  const lesson = useMemo(() => findLesson("eigenvectors"), []);
  const steps = lesson?.steps ?? [];

  const mount: PlateMount = useMemo(
    () => (host: PlateHost) => {
      let matId: MatrixId = STEP_START[0].id;
      let angleDeg = STEP_START[0].angleDeg;
      let applications = 0;
      let auto = false;

      let frameInk = new B.Ink();
      let dynInk = new B.Ink();

      const activeMatrix = (): Mat2 => MATRICES[matId]?.m ?? matrixAt(host.step);

      // 1. Protractor dial around origin O for vector v (0..360 deg, 1 deg step)
      const probeDial = createDial(host.sheet, {
        centre: [LAYOUT.board.origin[0], LAYOUT.board.origin[1]],
        radius: LAYOUT.board.scale,
        min: 0,
        max: 360,
        from: 0,
        to: Math.PI * 2,
        step: 1,
        init: (360 - STEP_START[0].angleDeg) % 360,
        label: "probe direction v around the unit circle",
        valueText: (canvasDeg: number) => {
          const mathDeg = (360 - Math.round(canvasDeg)) % 360;
          const v = direction(mathDeg * DEG);
          const c = alignment(activeMatrix(), v);
          return `direction ${mathDeg} degrees, alignment cos(v, Av) = ${c.toFixed(3)}`;
        },
        draw: false,
      });

      // 2. Matrix preset choice
      const presetChoice = createChoice(host.sheet, {
        options: [
          { id: "sym", label: "Symmetric matrix [[2,1],[1,2]]", at: [...LAYOUT.presets.sym] },
          { id: "flip", label: "Flip matrix [[1,2],[2,1]]", at: [...LAYOUT.presets.flip] },
          { id: "shear", label: "Shear matrix [[1,1],[0,1]]", at: [...LAYOUT.presets.shear] },
          { id: "rot", label: "Rotation matrix 40 degrees", at: [...LAYOUT.presets.rot] },
        ],
        init: "sym",
        label: "matrix transformation preset",
        grab: 58,
        draw: false,
      });

      // 3. Apply-A & Reset buttons in overlay for keyboard + pointer accessibility
      const makeBtn = (label: string, onClick: () => void) => {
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

      const stepPower = () => {
        if (matId !== "sym" && host.step === 5) matId = "sym";
        applications = Math.min(10, applications + 1);
        const its = powerIteration(activeMatrix(), startVector, applications);
        const curV = its[its.length - 1].v;
        const deg = ((Math.atan2(curV[1], curV[0]) / DEG) + 360) % 360;
        auto = true;
        angleDeg = deg;
        probeDial.set((360 - deg) % 360, true);
        auto = false;
        rebuildDynamic();
        feed();
      };

      const resetPower = () => {
        applications = 0;
        if (host.step === 5) {
          auto = true;
          angleDeg = 100;
          probeDial.set((360 - 100) % 360, true);
          auto = false;
        }
        rebuildDynamic();
        feed();
      };

      const applyBtn = makeBtn("Apply matrix A once and normalise (key ])", stepPower);
      const resetBtn = makeBtn("Reset power iteration to v0", resetPower);

      const syncBtns = () => {
        const L = host.sheet.layout as unknown as { ox: number; oy: number; scale: number };
        for (const [btn, r] of [
          [applyBtn, LAYOUT.applyBtn],
          [resetBtn, LAYOUT.resetBtn],
        ] as const) {
          btn.style.left = `${L.ox + r[0] * L.scale}px`;
          btn.style.top = `${L.oy + r[1] * L.scale}px`;
          btn.style.width = `${(r[2] - r[0]) * L.scale}px`;
          btn.style.height = `${(r[3] - r[1]) * L.scale}px`;
        }
      };

      host.controls.add(probeDial);
      host.controls.add(presetChoice);

      const buildStatic = () => {
        frameInk = new B.Ink();
        borderInk(frameInk, [...LAYOUT.border]);
        for (const box of [LAYOUT.card, LAYOUT.power]) {
          B.outline(
            frameInk,
            [
              [box[0], box[1]],
              [box[2], box[1]],
              [box[2], box[3]],
              [box[0], box[3]],
            ],
            { w: 1.3, vary: 0.06 },
          );
        }
        for (const box of [LAYOUT.applyBtn, LAYOUT.resetBtn]) {
          B.outline(
            frameInk,
            [
              [box[0], box[1]],
              [box[2], box[1]],
              [box[2], box[3]],
              [box[0], box[3]],
            ],
            { w: 1.2, vary: 0.05 },
          );
        }
        frameInk.instant("main");
        frameInk.build();
      };

      const rebuildDynamic = () => {
        const m = activeMatrix();
        dynInk = new B.Ink();

        // 1. Deformed unit tile A([0,1]^2) hatched in plotted graphite
        const corners: Vec2[] = [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ];
        const mappedPoly = corners.map((c) => toSheet(apply(m, c)));
        B.outline(dynInk, mappedPoly, { w: 1.8, vary: 0.08 });
        B.hatch(dynInk, [mappedPoly], {
          angle: -0.68,
          spacing: 8.5,
          tone: () => 0.42,
          thr: 0.1,
          wMax: 1.0,
          wMin: 0.45,
          seed: 7,
        });

        // 2. Plotted dashed ellipse A(unit circle)
        const N = 84;
        for (let i = 0; i < N; i += 2) {
          const p0 = toSheet(apply(m, direction((i / N) * Math.PI * 2)));
          const p1 = toSheet(apply(m, direction(((i + 1) / N) * Math.PI * 2)));
          B.stroke(dynInk, [p0, p1], 0.85, { taper: 1, swell: false });
        }

        // 3. Twelve quiet reference spokes around unit circle showing how A bends space
        for (let k = 0; k < 12; k++) {
          const u = direction((k / 12) * Math.PI * 2);
          const au = apply(m, u);
          drawGraphiteArrow(dynInk, toSheet(u), toSheet(au), 0.75, 5.5);
        }

        // 4. Active probe vector v and mapped vector Av
        const v = direction(angleDeg * DEG);
        const av = apply(m, v);
        const O = toSheet([0, 0]);
        drawGraphiteArrow(dynInk, O, toSheet(v), 2.1, 9);
        drawGraphiteArrow(dynInk, O, toSheet(av), 2.5, 11);

        // 5. Plotted power-iteration convergence curve in right panel
        const [px0, py0, px1, py1] = LAYOUT.power;
        const gx0 = px0 + 62;
        const gx1 = px1 - 36;
        const gy0 = py0 + 104;
        const gy1 = py1 - 42;
        B.stroke(dynInk, [[gx0, gy1], [gx1, gy1]], 1.1, { swell: false });
        B.stroke(dynInk, [[gx0, gy0], [gx0, gy1]], 1.1, { swell: false });

        const trace = powerIteration(m, startVector, Math.max(applications, 8));
        const pts: [number, number][] = trace.slice(0, applications + 1).map((it, idx) => {
          const x = gx0 + (idx / 10) * (gx1 - gx0);
          const yNorm = Math.max(-1.5, Math.min(3.5, it.rayleigh));
          const y = gy1 - ((yNorm + 1.5) / 5.0) * (gy1 - gy0);
          return [x, y];
        });
        if (pts.length >= 2) B.stroke(dynInk, pts, 2.0, { taper: 2 });
        for (const [qx, qy] of pts) dynInk.dot(qx, qy, 2.8);

        dynInk.instant("main");
        dynInk.build();
        host.sheet.invalidate();
      };

      const feed = () => {
        const m = activeMatrix();
        const v = direction(angleDeg * DEG);
        const cos = alignment(m, v);
        const its = powerIteration(SYMMETRIC, startVector, applications);
        const latest = its[its.length - 1];
        const offLine = lineAngle(latest.v, direction(45 * DEG));
        const stVal = host.step / (STATIONS - 1);

        let met = checkMet({
          step: host.step,
          value: stVal,
          dragging: probeDial.dragging,
          cos,
          applications,
          offLine,
        });
        // Interactive challenge refinements for steps 0, 2, 3, 4
        if (host.step === 2) met = matId === "flip" && Math.abs(cos + 1) < 0.02;
        if (host.step === 3) met = matId === "shear" && Math.abs(cos - 1) < 0.015;
        if (host.step === 4) met = matId === "rot";

        const gapDeg = Number.isFinite(cos)
          ? ((Math.acos(Math.max(-1, Math.min(1, Math.abs(cos)))) * 180) / Math.PI).toFixed(1)
          : "—";
        const rayleigh = (v[0] * apply(m, v)[0] + v[1] * apply(m, v)[1]).toFixed(2);
        host.report({
          met,
          notes: [`angle gap ${gapDeg}° · cos(v, Av) = ${cos.toFixed(3)} · stretch vᵀAv = ${rayleigh}`],
        });
      };

      probeDial.onChange((canvasDeg: number) => {
        if (auto) return;
        angleDeg = ((360 - canvasDeg) % 360 + 360) % 360;
        rebuildDynamic();
        feed();
      });

      presetChoice.onChange((id: string) => {
        if (auto) return;
        matId = id as MatrixId;
        applications = 0;
        rebuildDynamic();
        feed();
      });

      host.onKey((e) => {
        if (e.key === "]") {
          e.preventDefault();
          if (host.step === 5) stepPower();
          else {
            angleDeg = (angleDeg + 5) % 360;
            auto = true;
            probeDial.set((360 - angleDeg) % 360, true);
            auto = false;
            rebuildDynamic();
            feed();
          }
        } else if (e.key === "[") {
          e.preventDefault();
          angleDeg = (angleDeg + 355) % 360;
          auto = true;
          probeDial.set((360 - angleDeg) % 360, true);
          auto = false;
          rebuildDynamic();
          feed();
        }
      });

      host.onStep((idx) => {
        const s = STEP_START[Math.max(0, Math.min(idx, STEP_START.length - 1))];
        auto = true;
        matId = s.id;
        angleDeg = s.angleDeg;
        applications = s.apps;
        presetChoice.set(s.id);
        probeDial.set((360 - s.angleDeg) % 360, true);
        auto = false;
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
          const m = activeMatrix();
          const v = direction(angleDeg * DEG);
          const av = apply(m, v);
          const cos = alignment(m, v);
          const isEigen = Math.abs(cos) > ALIGNED;
          const O = toSheet([0, 0]);
          const S = LAYOUT.board.scale;

          // ---- Layer 1: Off-register chalky colour blocks (strictly UNDER graphite!)
          titleHighlight(ctx, LAYOUT.head[0], LAYOUT.head[1], 246, { h: 26 });

          const tileMapped = ([
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ] as Vec2[]).map((c) => toSheet(apply(m, c)));
          const det = m[0] * m[3] - m[1] * m[2];
          offsetBlock(ctx, tileMapped, det < 0 ? SKETCH.rose : SKETCH.sage, {
            dx: 6,
            dy: 5,
            alpha: 0.3,
            seed: 3,
          });

          // Angle-gap wedge block between v and Av when not aligned
          if (!isEigen && Math.hypot(...av) > 1e-3) {
            const a0 = Math.atan2(-v[1], v[0]);
            const a1 = Math.atan2(-av[1], av[0]);
            let diff = a1 - a0;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            const wedgeR = S * 0.78;
            const wedge: [number, number][] = [O];
            const segs = 18;
            for (let i = 0; i <= segs; i++) {
              const a = a0 + (diff * i) / segs;
              wedge.push([O[0] + Math.cos(a) * wedgeR, O[1] + Math.sin(a) * wedgeR]);
            }
            offsetBlock(ctx, wedge, SKETCH.mustard, { dx: 4, dy: 4, alpha: 0.36, seed: 9 });
          }

          // Active preset button off-register highlight
          const pAt = LAYOUT.presets[matId];
          offsetBlock(
            ctx,
            [
              [pAt[0] - 72, pAt[1] - 15],
              [pAt[0] + 72, pAt[1] - 15],
              [pAt[0] + 72, pAt[1] + 13],
              [pAt[0] - 72, pAt[1] + 13],
            ],
            SKETCH.mustard,
            { dx: 4, dy: 3, alpha: 0.4, seed: 13 },
          );

          // Apply-A button off-register highlight on step 6
          if (host.step === 5) {
            const [bx0, by0, bx1, by1] = LAYOUT.applyBtn;
            offsetBlock(
              ctx,
              [
                [bx0, by0],
                [bx1, by0],
                [bx1, by1],
                [bx0, by1],
              ],
              SKETCH.mustard,
              { dx: 4, dy: 3, alpha: 0.42, seed: 15 },
            );
          }

          // ---- Layer 2: Light construction graphite (#a8998a, overshooting guides)
          const [bx0, by0, bx1, by1] = LAYOUT.board.box;
          constructGrid(ctx, [O[0] - 3 * S, O[1] - 3 * S, O[0] + 3 * S, O[1] + 3 * S], S, S, {
            alpha: 0.28,
            overshoot: 14,
          });
          constructLine(ctx, [bx0 + 16, O[1]], [bx1 - 16, O[1]], { overshoot: 8, alpha: 0.65, w: 1.0 });
          constructLine(ctx, [O[0], by0 + 16], [O[0], by1 - 16], { overshoot: 8, alpha: 0.65, w: 1.0 });
          constructCircle(ctx, O[0], O[1], S, { alpha: 0.62, w: 1.0 });
          constructCross(ctx, O[0], O[1], { size: 10 });

          // Original unit square left visible in dashed construction graphite
          const u00 = toSheet([0, 0]);
          const u10 = toSheet([1, 0]);
          const u11 = toSheet([1, 1]);
          const u01 = toSheet([0, 1]);
          constructLine(ctx, u00, u10, { overshoot: 6, dashed: true, alpha: 0.55 });
          constructLine(ctx, u10, u11, { overshoot: 6, dashed: true, alpha: 0.55 });
          constructLine(ctx, u11, u01, { overshoot: 6, dashed: true, alpha: 0.55 });
          constructLine(ctx, u01, u00, { overshoot: 6, dashed: true, alpha: 0.55 });

          // Extended straightedge ray along probe direction v
          const raySpan = 3.15;
          constructLine(
            ctx,
            toSheet([-v[0] * raySpan, -v[1] * raySpan]),
            toSheet([v[0] * raySpan, v[1] * raySpan]),
            { overshoot: 10, dashed: true, alpha: 0.68, w: 1.0 },
          );

          // Real eigen-axes drawn as subtle construction lines (turn bold coral when matched or revealed!)
          const eLines = eigenLines(m);
          for (const el of eLines) {
            const pA = toSheet([-el.v[0] * 3.1, -el.v[1] * 3.1]);
            const pB = toSheet([el.v[0] * 3.1, el.v[1] * 3.1]);
            const probeMatchesThis = Math.abs(v[0] * el.v[0] + v[1] * el.v[1]) > 0.996;
            if (probeMatchesThis || host.step >= 2) {
              coralLine(ctx, [pA, pB], { w: probeMatchesThis ? 2.4 : 1.5, dashed: !probeMatchesThis });
              engraveText(
                ctx,
                `λ = ${fmt(el.lambda)}`,
                pB[0] + (el.v[0] >= 0 ? 8 : -8),
                pB[1] + 5,
                {
                  font: FONTS.roman,
                  size: 16,
                  italic: true,
                  weight: 600,
                  color: SKETCH.coral,
                  align: el.v[0] >= 0 ? "left" : "right",
                },
              );
            } else {
              constructLine(ctx, pA, pB, { overshoot: 6, dashed: true, alpha: 0.4 });
            }
          }

          // Power iteration intermediate rays on board when applications > 0
          if (applications > 0) {
            const its = powerIteration(m, startVector, applications);
            its.forEach((it, idx) => {
              const tip = toSheet(it.v);
              constructLine(ctx, O, tip, { overshoot: 0, alpha: 0.45 });
              engraveText(ctx, `v${idx}`, tip[0] + 6, tip[1] - 6, {
                font: FONTS.roman,
                size: 13,
                italic: true,
                color: idx === its.length - 1 ? SKETCH.coral : PAL.inkSoft,
                align: "left",
              });
            });
          }

          // ---- Layer 3: Plotted dark graphite strokes & lettering
          frameInk.draw(ctx, Infinity);
          dynInk.draw(ctx, Infinity);

          // Title & Question
          engraveText(ctx, "EIGENVECTORS AND EIGENVALUES", LAYOUT.head[0], LAYOUT.head[1], {
            font: FONTS.roman,
            size: 27,
            weight: 600,
            track: 0.11,
            align: "left",
          });
          engraveText(
            ctx,
            "Which directions does a matrix stretch without turning?",
            LAYOUT.head[0],
            LAYOUT.head[1] + 28,
            { font: FONTS.roman, size: 18, italic: true, weight: 400, align: "left" },
          );

          // Vector tip labels on drafted sheet
          const vTip = toSheet(v);
          const avTip = toSheet(av);
          engraveText(ctx, `v (${Math.round(angleDeg)}°)`, vTip[0] + 14, vTip[1] - 10, {
            font: FONTS.roman,
            size: 16,
            italic: true,
            weight: 600,
            align: "left",
          });
          engraveText(ctx, "Av", avTip[0] + 12, avTip[1] + 6, {
            font: FONTS.roman,
            size: 18,
            italic: true,
            weight: 700,
            align: "left",
          });
          engraveText(ctx, "DRAG v AROUND UNIT CIRCLE", O[0], by1 - 8, {
            font: FONTS.roman,
            size: 13,
            track: 0.14,
            color: PAL.inkSoft,
          });

          // ---- Top-right Card: Matrix A + Angle-Gap Vernier Scale
          const [cx0, cy0, cx1] = LAYOUT.card;
          engraveText(ctx, "TRANSFORMATION & ALIGNMENT SCALE", cx0 + 24, cy0 + 32, {
            font: FONTS.roman,
            size: 14,
            weight: 600,
            track: 0.14,
            align: "left",
          });
          engraveText(
            ctx,
            `A = [ ${fmt(m[0])}   ${fmt(m[1])} ;  ${fmt(m[2])}   ${fmt(m[3])} ]`,
            cx0 + 24,
            cy0 + 70,
            { font: FONTS.roman, size: 20, weight: 600, align: "left" },
          );
          engraveText(
            ctx,
            `${MATRICES[matId].tag} · det A = ${fmt(det)}`,
            cx1 - 24,
            cy0 + 70,
            { font: FONTS.roman, size: 15, italic: true, color: PAL.inkSoft, align: "right" },
          );

          // Vernier angle-gap bar (0° = exact eigenvector, 90° = perpendicular)
          const gapDeg = Number.isFinite(cos)
            ? (Math.acos(Math.max(-1, Math.min(1, Math.abs(cos)))) * 180) / Math.PI
            : 90;
          const barX0 = cx0 + 28;
          const barX1 = cx1 - 28;
          const barY = cy0 + 138;
          constructLine(ctx, [barX0, barY], [barX1, barY], { overshoot: 0, alpha: 0.8, w: 1.4 });
          for (let d = 0; d <= 90; d += 15) {
            const tx = barX0 + (d / 90) * (barX1 - barX0);
            constructLine(ctx, [tx, barY - 7], [tx, barY + 7], { overshoot: 0, alpha: 0.75 });
            engraveText(ctx, `${d}°`, tx, barY + 23, { font: FONTS.roman, size: 12, color: PAL.inkSoft });
          }
          const markerX = barX0 + (Math.min(90, gapDeg) / 90) * (barX1 - barX0);
          coralArrow(ctx, [markerX, barY - 26], [markerX, barY - 3], { w: 2.2, head: 7 });
          const stretch = v[0] * av[0] + v[1] * av[1];
          engraveText(
            ctx,
            isEigen
              ? `ALIGNED: Av = ${fmt(stretch)} v  (angle gap 0.0°)`
              : `angle gap = ${gapDeg.toFixed(1)}°   ·   cos(v, Av) = ${cos.toFixed(3)}   ·   vᵀAv = ${fmt(stretch)}`,
            barX0,
            cy0 + 200,
            {
              font: FONTS.roman,
              size: 17,
              weight: isEigen ? 700 : 500,
              color: isEigen ? SKETCH.coral : PAL.ink,
              align: "left",
            },
          );

          // Preset labels along bottom of card
          (
            [
              ["sym", "symmetric"],
              ["flip", "sign flip"],
              ["shear", "shear"],
              ["rot", "rotate 40°"],
            ] as const
          ).forEach(([id, label]) => {
            const [px, py] = LAYOUT.presets[id];
            engraveText(ctx, label, px, py + 4, {
              font: FONTS.roman,
              size: 14,
              weight: matId === id ? 700 : 400,
            });
          });

          // ---- Mid-right Panel: Power Iteration v_{k+1} = Av_k / ‖Av_k‖
          const [wx0, wy0, wx1, wy1] = LAYOUT.power;
          engraveText(ctx, "POWER ITERATION  (v ← Av / ‖Av‖)", wx0 + 24, wy0 + 34, {
            font: FONTS.roman,
            size: 14,
            weight: 600,
            track: 0.12,
            align: "left",
          });
          engraveText(
            ctx,
            `step k = ${applications}  ·  Rayleigh quotient vᵀAv → ${fmt(
              powerIteration(m, startVector, applications).slice(-1)[0].rayleigh,
            )}`,
            wx0 + 24,
            wy0 + 62,
            { font: FONTS.roman, size: 15, italic: true, color: PAL.inkSoft, align: "left" },
          );
          engraveText(ctx, "Reset", (LAYOUT.resetBtn[0] + LAYOUT.resetBtn[2]) / 2, LAYOUT.resetBtn[1] + 23, {
            font: FONTS.roman,
            size: 14,
          });
          engraveText(ctx, "Apply A", (LAYOUT.applyBtn[0] + LAYOUT.applyBtn[2]) / 2, LAYOUT.applyBtn[1] + 23, {
            font: FONTS.roman,
            size: 14,
            weight: 600,
            color: SKETCH.coral,
          });

          // Dominant eigenvalue target line on power-iteration plot
          if (eLines.length > 0) {
            const dom = eLines[0].lambda;
            const gx0 = wx0 + 62;
            const gx1 = wx1 - 36;
            const gy0 = wy0 + 104;
            const gy1 = wy1 - 42;
            const ly = gy1 - ((dom + 1.5) / 5.0) * (gy1 - gy0);
            coralLine(ctx, [[gx0, ly], [gx1, ly]], { w: 1.3, dashed: true });
            engraveText(ctx, `λ₁ = ${fmt(dom)}`, gx0 - 8, ly + 4, {
              font: FONTS.roman,
              size: 13,
              color: SKETCH.coral,
              align: "right",
            });
          }
          engraveText(ctx, "iteration k (0 → 10)", (wx0 + wx1) / 2, wy1 - 12, {
            font: FONTS.roman,
            size: 13,
            italic: true,
            color: PAL.inkSoft,
          });

          // ---- Layer 4: Coral explaining callouts + tactile handle mark
          if (isEigen) {
            coralCallout(
              ctx,
              avTip,
              [LAYOUT.board.box[0] + 28, LAYOUT.board.box[1] + 42],
              [
                cos < 0
                  ? `Sign-flipped eigenvector (λ = ${fmt(stretch)})`
                  : `Eigenvector locked! Av = ${fmt(stretch)} v`,
                "Av stays on v's construction line — zero rotation.",
              ],
              { curve: -18 },
            );
          } else if (matId === "rot") {
            coralCallout(
              ctx,
              avTip,
              [LAYOUT.board.box[0] + 28, LAYOUT.board.box[1] + 42],
              [
                "40° rotation: gap stays 40.0° everywhere",
                "No real direction survives without turning.",
              ],
              { curve: -14 },
            );
          }

          sketchHandle(ctx, vTip[0], vTip[1], { active: probeDial.dragging, r: 10.5 });

          return false;
        },
        dispose() {
          applyBtn.remove();
          resetBtn.remove();
        },
      };
    },
    [],
  );

  return <PlateStage mount={mount} label="Eigenvectors and eigenvalues" steps={steps} />;
}
