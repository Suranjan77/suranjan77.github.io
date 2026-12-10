"use client";

/**
 * Eigenvectors — PL. IX (docs/plates/pl-xxiii-eigenvectors.md).
 *
 * A field of needles: every direction v on the unit circle carries a needle
 * from v to Av. Almost every needle leans off its own spoke; where one lies
 * exactly along it, a straight line is cut right through the figure and washed:
 * an eigen-direction. A rotation leaves no such line; repeated pulls drag any
 * needle onto the strongest one. The pull's six states are the lesson's six
 * observations:
 *   0. I    the needles: A = S, all needles cut, no lines yet.
 *   1. II   the probe: pulling I → II turns a heavy probe needle from 0° to 45°;
 *           the wedge in Fig. 3 closes and the eigen-line is cut and washed.
 *   2. III  a flip: A = F, two perpendicular lines, one with λ = −1, its needle
 *           pointing back through O.
 *   3. IV   a shear: A = H, one line only, the x axis.
 *   4. V    a rotation: A = R, no line at all; the needles swirl.
 *   5. VI   power iteration: A = S; each press of ↷ (or `]`) applies A once and
 *           normalises, the iterates cut as numbered needles.
 * III–VI are burnished and re-cut on arrival: no morph between matrices.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useMemo, useState } from "react";
import { findLesson } from "@/content/curriculum";
import { useLesson } from "@/features/lesson/context";
import { apply, type Mat2 } from "@/viz/kit/math/mat2";
import type { Vec2 } from "@/viz/kit/math/vec";
import PlateStage, { type PlateHost, type PlateScene } from "@/viz/plate/PlateStage";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { PAL } from "@/viz/plate/engine/plate.js";
import { B, Wash, engraveText, measure, borderInk, roundelFrame, leader, wrapLines } from "@/viz/plate/engine/index.js";
import { checkMet } from "./checks";
import { DEG, STATIONS, SYMMETRIC, alignment, direction, eigenLines, lineAngle, matrixAt, powerIteration, probeAngleAt, startVector, sweep } from "./model";

const LABEL = "Eigenvectors: drag the mark along the ruler to find the directions a matrix only stretches";

// ---------- the plate's layout (landscape world, 1920 × 1080; desktop first) ----------
const O2 = [900, 540] as const; // Fig. 2's origin
const R2 = 150; // px per unit: the unit circle's radius
const FIG1 = { o: [165, 560] as const, s: 55, g: [-0.5, 2.7] as const }; // the unit square and its image, flat
const ROUNDEL = [1565, 470, 185] as const;
const RULER = { x0: 560, x1: 1360, y: 968 };
const NAMES = ["the needles", "the probe", "a flip", "a shear", "a rotation", "power iteration"];
const ROM = ["I", "II", "III", "IV", "V", "VI"];
const CUT_S = 1.1; // seconds for the burin to re-cut the figure after a burnish
const WASH_ALPHA = 0.3;
const GARAMOND = "EB Garamond";
const LINE_REACH = 400; // px: how far an eigen-line is ruled past O
const RV = 116; // Fig. 3: the probe's needle length in the roundel

// A step's "met" note, logged once when the check first passes.
const MET_NOTE = [
  "All forty-eight needles are cut; only a few lie along their own spoke.",
  "Av lies along v: only stretched, by 3.",
  "λ = −1: stretched by one and turned around.",
  "One eigen-line only: a shear leaves the x axis standing.",
  "The eigenvalues are complex: no real direction is only stretched.",
  "Applied enough: the iterate has settled on the λ = 3 line.",
];

const num = (v: number) => (v < 0 && Math.abs(v) >= 0.005 ? "−" : "") + Math.abs(v).toFixed(2);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

// ---------- the burin: needles, barbs, arcs, dotted curves ----------
type Pt = [number, number];
type Seg = [string, boolean];

/** A swelling line from a to b with a barb at the tip: one needle of the field. */
const needle = (ink: any, a: Pt, b: Pt, w: number) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
  if (L < 5) return;
  const ux = dx / L, uy = dy / L, hl = Math.min(L * 0.4, 9 + w * 2.2);
  B.stroke(ink, [a, b], w, { taper: Math.min(16, 3 + w * 2) });
  for (const sg of [1, -1]) {
    const ang = 0.42, c = Math.cos(ang), s = Math.sin(ang) * sg;
    const dir: Pt = [-(ux * c - uy * s), -(uy * c + ux * s)];
    B.stroke(ink, [b, [b[0] + dir[0] * hl, b[1] + dir[1] * hl]], Math.max(0.4, w * 0.85), { taper: 2, swell: false });
  }
};
const dashed = (ink: any, a: Pt, b: Pt, w: number, dash = 9, gap = 7) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (L < 2) return;
  const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
  for (let s = 0; s < L; s += dash + gap) {
    const e = Math.min(L, s + dash);
    B.stroke(ink, [[a[0] + ux * s, a[1] + uy * s], [a[0] + ux * e, a[1] + uy * e]], w, { taper: 2, swell: false });
  }
};
const arcPts = (c: Pt, r: number, a0: number, a1: number): Pt[] => {
  const n = Math.max(6, Math.ceil((Math.abs(a1 - a0) * r) / 3)), out: Pt[] = [];
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; out.push([c[0] + r * Math.cos(a), c[1] - r * Math.sin(a)]); }
  return out;
};
/** A dotted hairline through a sampled closed curve: the image of the unit circle. */
const dotted = (ink: any, pts: Pt[], w = 0.7) => {
  for (let i = 0; i < pts.length - 1; i += 2) B.stroke(ink, [pts[i], pts[i + 1]], w, { taper: 1, swell: false });
};

const mathText = (ctx: CanvasRenderingContext2D, segs: Seg[], x: number, y: number, size: number, { align = "center", p = 1 }: { align?: "left" | "center" | "right"; p?: number } = {}) => {
  const o = (s: Seg) => ({ size, font: GARAMOND, weight: 500, italic: s[1] });
  const ws = segs.map((s) => measure(ctx, s[0], o(s)).tw);
  const total = ws.reduce((m, v) => m + v, 0);
  let cx = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
  segs.forEach((s, i) => { engraveText(ctx, s[0], cx, y, { ...o(s), align: "left", p }); cx += ws[i]; });
};

/** A 2 × 2 matrix as an engraved array in square brackets, "A = [ a b ; c d ]". */
const matrixBlock = (ctx: CanvasRenderingContext2D, m: Mat2, x: number, y: number, size: number, p: number) => {
  const cellW = size * 1.45, cellH = size * 1.55;
  const bw = cellW * 2 + size * 0.55, bh = cellH + size * 1.15;
  const ax = x + measure(ctx, "A = ", { size, font: GARAMOND, weight: 500 }).tw + size * 0.34;
  const ay = y - size * 0.78;
  ctx.save();
  ctx.globalAlpha = clamp01(p);
  ctx.strokeStyle = PAL.ink;
  ctx.lineCap = "butt";
  ctx.lineWidth = 1.7;
  for (const [bx, dir] of [[ax - size * 0.34, -1], [ax + bw + size * 0.34, 1]] as const) {
    ctx.beginPath();
    ctx.moveTo(bx + dir * size * 0.34, ay);
    ctx.lineTo(bx, ay);
    ctx.lineTo(bx, ay + bh);
    ctx.lineTo(bx + dir * size * 0.34, ay + bh);
    ctx.stroke();
  }
  ctx.restore();
  engraveText(ctx, "A =", x, y, { size, weight: 500, font: GARAMOND, p });
  const cells: [number, number, string][] = [[0, 0, num(m[0])], [1, 0, num(m[1])], [0, 1, num(m[2])], [1, 1, num(m[3])]];
  for (const [cx, cy, text] of cells) engraveText(ctx, text, ax + size * 0.3 + cx * cellW, y + cy * cellH, { size, weight: 500, font: GARAMOND, align: "left", p });
};

interface Label { text: string; x: number; y: number; align: "left" | "center" | "right"; size: number; weight: number }
interface Dyn { ink: any; labels: Label[]; bands: Pt[][] }

export default function EigenvectorsScene() {
  const { report } = useLesson();
  const steps = useMemo(() => findLesson("eigenvectors")?.steps ?? [], []);
  const [met, setMet] = useState(false);
  const [notes, setNotes] = useState<readonly string[]>([]);
  const log = useCallback((note: string) => {
    setNotes((cur) => (cur[0] === note ? cur : [note, ...cur.filter((n) => n !== note)].slice(0, 3)));
  }, []);
  useEffect(() => report({ met, notes }), [met, notes, report]);

  const mount = useCallback(
    (host: PlateHost): PlateScene => {
      const sheet = host.sheet as any;
      const pull = host.pull as any;

      // ---------- the reader's state: how many times A has been applied at VI ----------
      let applications = 0;
      let metNow = false;
      let settledLogged = false;
      const applyOnce = () => {
        applications = Math.min(applications + 1, 12);
        sheet.invalidate();
      };
      let lastIdx = -1;
      host.onStep((idx: number) => {
        if (idx === lastIdx) return;
        lastIdx = idx;
        applications = 0;
        settledLogged = false;
        metNow = false;
        setMet(false);
        setNotes([]);
      });

      host.onKey((event: KeyboardEvent) => {
        if (event.key !== "]") return;
        applyOnce();
        event.preventDefault();
      });
      const applyEl = document.createElement("div");
      applyEl.className = "plate-turns";
      const applyButton = document.createElement("button");
      applyButton.type = "button";
      applyButton.className = "plate-turn";
      applyButton.textContent = "↷";
      applyButton.setAttribute("aria-label", "Apply A once and normalise (key ])");
      applyButton.addEventListener("click", () => { applyOnce(); sheet.invalidate(); });
      applyEl.appendChild(applyButton);
      applyEl.hidden = true;
      host.overlay.appendChild(applyEl);
      let placed = "";
      const placeButton = (L: { ox: number; oy: number; scale: number }) => {
        const key = `${L.ox}|${L.oy}|${L.scale}`;
        if (key === placed) return;
        placed = key;
        applyEl.style.left = `${L.ox + ROUNDEL[0] * L.scale}px`;
        applyEl.style.top = `${L.oy + 905 * L.scale}px`;
      };
      // the italic math is set in Garamond: wake the sheet once the face has loaded
      if (typeof document !== "undefined" && document.fonts) {
        Promise.all([document.fonts.load(`italic 20px "${GARAMOND}"`), document.fonts.load(`500 20px "${GARAMOND}"`)]).then(() => sheet.invalidate()).catch(() => {});
      }

      // ---------- the pull runs along the ruler ----------
      pull.setPath((p: number) => [RULER.x0 + p * (RULER.x1 - RULER.x0), RULER.y]);

      // ---------- the engraved furniture: border, Fig. 1's grid, Fig. 2's unit circle ----------
      let border = new B.Ink();
      const cutBorder = (L: any) => {
        const [px, py, px1, py1] = (L.plate ?? [0, 0, 1920, 1080]) as number[];
        border = new B.Ink();
        borderInk(border, [px + 18, py + 18, px1 - 18, py1 - 18]);
        border.instant("main");
        border.build();
      };
      cutBorder(sheet.layout);
      // the lesson's equations are written in this empty corner of the plate
      host.legend([110, 800, 400, 215]);

      const g1 = (x: number, y: number): Pt => [FIG1.o[0] + x * FIG1.s, FIG1.o[1] - y * FIG1.s];
      const grid = new B.Ink();
      {
        grid.group("g");
        const [gx0, gy0, gx1, gy1] = [FIG1.g[0], FIG1.g[0], FIG1.g[1], FIG1.g[1]];
        for (let x = Math.ceil(gx0); x <= gx1; x++) if (x) B.stroke(grid, [g1(x, gy0), g1(x, gy1)], 0.5, { taper: 4, swell: false });
        for (let y = Math.ceil(gy0); y <= gy1; y++) if (y) B.stroke(grid, [g1(gx0, y), g1(gx1, y)], 0.5, { taper: 4, swell: false });
        B.stroke(grid, [g1(gx0, 0), g1(gx1, 0)], 1.1, { taper: 6, swell: false });
        B.stroke(grid, [g1(0, gy0), g1(0, gy1)], 1.1, { taper: 6, swell: false });
        grid.schedule("g", 1.4, 3.2, { conc: 12 });
        grid.build();
      }
      const circleInk = new B.Ink();
      {
        circleInk.group("c");
        B.stroke(circleInk, arcPts([O2[0], O2[1]], R2, 0, Math.PI * 2), 0.7, { taper: 3, swell: false });
        circleInk.schedule("c", 2.2, 3.6, { conc: 10 });
        circleInk.build();
      }

      // ---------- the dynamic ink: the needle field, the probe, the eigen-lines, the iterates ----------
      const build = (ctx: CanvasRenderingContext2D, m: Mat2, fine: boolean): Dyn => {
        const ink = new B.Ink();
        const labels: Label[] = [];
        const bands: Pt[][] = [];
        const O: Pt = [O2[0], O2[1]];
        const tip = (v: Vec2): Pt => [O[0] + v[0] * R2, O[1] - v[1] * R2];

        // ---- Fig. 1: the unit square and its image under A, flat
        const image: Pt[] = [[0, 1], [1, 0], [1, 1], [0, 1]].map((_, k) => {
          const v: Vec2 = ([[0, 0], [1, 0], [1, 1], [0, 1]] as Vec2[])[k];
          return g1(...apply(m, v));
        });
        ink.group("f1");
        B.outline(ink, [g1(0, 0), g1(1, 0), g1(1, 1), g1(0, 1)], { w: 1.6, vary: 0.3, step: 3, run: 60 });
        B.outline(ink, image, { w: 2.2, vary: 0.3, step: 3, run: 60 });
        ink.group("f1h");
        B.hatch(ink, [image], { angle: -0.7, spacing: fine ? 5 : 9, tone: () => 0.45, thr: 0.1, wMax: 1.1, wMin: 0.4, taper: 4, seed: 7 });

        // ---- Fig. 2: the needle field. Weight by alignment: the needles that lie along
        //      their own spoke are cut heavier, so the eye finds them before they are named.
        ink.group("ol");
        for (const s of sweep(m)) needle(ink, tip(s.v), tip(s.av), 0.65 + 3.5 * Math.pow(Math.abs(s.alignment), 8));
        // the image of the unit circle: a dotted hairline through the barbs
        dotted(ink, Array.from({ length: 97 }, (_, k) => {
          const av = apply(m, direction((k / 96) * Math.PI * 2));
          return [O[0] + av[0] * R2, O[1] - av[1] * R2] as Pt;
        }));

        // ---- the probe: the heavy needle the reader turns, and its image
        {
          const v = direction(probeAngleAt(pull.value as number) * DEG);
          const av = apply(m, v);
          const a = tip(v), b = tip(av);
          needle(ink, a, b, 6.2);
          labels.push({ text: "v", x: a[0] + (a[0] - O[0]) * 0.14 + 7, y: a[1] + (a[1] - O[1]) * 0.14 + 6, align: "left", size: 24, weight: 500 });
          labels.push({ text: "Av", x: b[0] + 9, y: b[1] - 9, align: "left", size: 24, weight: 500 });
        }

        // ---- the eigen-lines, once the station is met: ruled through O and washed
        if (metNow) {
          for (const [i, line] of eigenLines(m).entries()) {
            const u: Pt = [line.v[0], -line.v[1]];
            const a: Pt = [O[0] - u[0] * LINE_REACH, O[1] - u[1] * LINE_REACH];
            const b: Pt = [O[0] + u[0] * LINE_REACH, O[1] + u[1] * LINE_REACH];
            B.stroke(ink, [a, b], line.lambda < 0 ? 2.7 : 2, { taper: 18 });
            const n: Pt = [-u[1] * 7, u[0] * 7];
            bands.push([[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]]);
            const end: Pt = [O[0] + u[0] * (LINE_REACH + 28), O[1] + u[1] * (LINE_REACH + 28)];
            labels.push({ text: `λ = ${num(line.lambda)}`, x: end[0], y: end[1] + 7, align: u[0] < -0.3 ? "right" : u[0] > 0.3 ? "left" : "center", size: 25, weight: 500 });
          }
        }

        // ---- VI: the power iteration's numbered needles, earlier ones thinner
        if (host.step === 5) {
          powerIteration(SYMMETRIC, startVector, applications).forEach((it, _k, all) => {
            const av = apply(SYMMETRIC, it.v);
            const last = _k === all.length - 1;
            needle(ink, tip(it.v), tip(av), last ? 4.8 : 1.1);
            const b = tip(av);
            labels.push({ text: String(_k), x: b[0] + 10, y: b[1] + 5, align: "left", size: 18, weight: last ? 600 : 400 });
          });
        }

        // ---- Fig. 3: one needle magnified, with the wedge it leans off its spoke by
        {
          const c: Pt = [ROUNDEL[0], ROUNDEL[1]];
          const v = direction(probeAngleAt(pull.value as number) * DEG);
          const av = apply(m, v);
          const len = Math.hypot(...av) || 1;
          const ra = Math.min(RV * len, ROUNDEL[2] - 24);
          const phi = Math.atan2(av[1], av[0]), th = Math.atan2(v[1], v[0]);
          ink.group("r");
          const wedge = [c, ...arcPts(c, Math.min(RV, ra) - 20, th, phi)];
          if (Math.abs(phi - th) > 0.035) B.hatch(ink, [wedge], { angle: -0.7, spacing: fine ? 4.5 : 8, tone: () => 0.5, thr: 0.1, wMax: 1.1, wMin: 0.4, taper: 4, seed: 5 });
          ink.group("rol");
          needle(ink, c, [c[0] + v[0] * RV, c[1] - v[1] * RV], 4.4);
          needle(ink, c, [c[0] + (av[0] / len) * ra, c[1] - (av[1] / len) * ra], 5.4);
        }

        ink.schedule("f1", 0, CUT_S * 0.55, { conc: 7 });
        ink.schedule("f1h", CUT_S * 0.4, CUT_S, { conc: 40 });
        ink.schedule("ol", 0, CUT_S * 0.55, { conc: 7 });
        ink.schedule("r", CUT_S * 0.4, CUT_S, { conc: 40 });
        ink.schedule("rol", 0, CUT_S * 0.55, { conc: 7 });
        if (!fine) for (const g of ["f1", "f1h", "ol", "r", "rol"]) ink.instant(g);
        ink.build();
        return { ink, labels, bands };
      };
      const measureCtx = document.createElement("canvas").getContext("2d") as CanvasRenderingContext2D;

      const washFor = (dyn: Dyn): any => {
        const w: any = new Wash({ scale: 1.2 });
        dyn.bands.forEach((poly, i) => {
          const path = new Path2D();
          poly.forEach(([x, y], k) => (k ? path.lineTo(x, y) : path.moveTo(x, y)));
          path.closePath();
          w.add({ path, polys: [poly], color: PIGMENT["linear-algebra"], alpha: WASH_ALPHA, origin: poly[0], t0: 0, dur: 1.0, seed: 3 + i, spill: 2.5, backruns: 0, pool: 0.4 });
        });
        return w;
      };

      let trial: { key: string; dyn: Dyn } | null = null;
      let fineState: { key: string; dyn: Dyn; wash: any } | null = null;
      let cutT0 = 0;
      let first = true;

      return {
        build(layout: any) {
          cutBorder(layout);
        },
        draw(ctx: CanvasRenderingContext2D, t: number, L: any, dt = 0.016) {
          void dt;
          placeButton(sheet.layout);
          const reduced = sheet.reduced || sheet.still;
          const p = pull.value as number;
          const moving = pull.dragging || Math.abs(p - (pull.target as number)) > 0.002;
          const stNow = host.step;
          const m = matrixAt(stNow);
          applyEl.hidden = stNow !== 5;
          let busy = t < 6;

          // ---- the teaching checks: the pure checkMet decides; the loop only feeds it
          const probe = direction(probeAngleAt(p) * DEG);
          const cosProbe = alignment(m, probe);
          const its = stNow === 5 ? powerIteration(SYMMETRIC, startVector, applications) : null;
          const latest = its?.[its.length - 1];
          const offLine = latest ? lineAngle(latest.v, direction(45 * DEG)) : 90;
          if (stNow === 5 && offLine < 2 && !settledLogged) { settledLogged = true; log("it settles on the strongest direction"); }
          if (!metNow && checkMet({ step: stNow, value: p, dragging: moving, cos: cosProbe, applications, offLine })) {
            metNow = true;
            setMet(true);
            log(MET_NOTE[stNow]);
          }
          const key = `${stNow}|${applications}|${probeAngleAt(p).toFixed(2)}|${metNow}`;

          // ---- ink: the border and the lettering
          const k = (a: number, b: number) => (reduced ? 1 : clamp01((t - a) / b));
          border.draw(ctx);
          const [px0, , px1] = (L.plate ?? [0, 0, 1920, 1080]) as number[];
          engraveText(ctx, "PART II · LINEAR ALGEBRA", px0 + 48, 98, { size: 22, weight: 600, track: 0.16, align: "left", p: k(0.2, 1.4) });
          engraveText(ctx, "PL. IX.", px1 - 48, 100, { size: 30, weight: 600, track: 0.1, align: "right", p: k(0.2, 1) });
          engraveText(ctx, "EIGENVECTORS.", 960, 150, { size: 50, weight: 600, track: 0.12, p: k(0.4, 2.2) });
          engraveText(ctx, "Which directions does a matrix only stretch?", 960, 192, { size: 26, italic: true, weight: 400, p: k(2.0, 1.4) });
          const lab = (s: string, x: number, y: number, size: number, tt: number, o: object = {}) => engraveText(ctx, s, x, y, { size, weight: 600, track: 0.14, p: k(tt, 1.2), ...o });
          const note = (s: string, x: number, y: number, size: number, tt: number, o: object = {}) => engraveText(ctx, s, x, y, { size, italic: true, weight: 400, p: k(tt, 1.2), ...o });

          // ---- the figure: a trial proof while the hand moves, the fine proof cut when it rests
          let dyn: Dyn;
          let washT = -1;
          if (moving) {
            if (!trial || trial.key !== key) trial = { key, dyn: build(measureCtx, m, false) };
            dyn = trial.dyn;
            fineState = null;
            dyn.ink.draw(ctx, Infinity);
          } else {
            if (!fineState || fineState.key !== key) {
              const d = build(measureCtx, m, true);
              fineState = { key, dyn: d, wash: washFor(d) };
              cutT0 = reduced ? -1e4 : first ? Math.max(t, 0) + 2.4 : t;
              first = false;
            }
            dyn = fineState.dyn;
            const dt0 = t - cutT0;
            dyn.ink.draw(ctx, reduced ? Infinity : dt0);
            if (dt0 < CUT_S + 0.2) busy = true;
            washT = reduced ? 10 : dt0 - CUT_S * 0.7;
          }
          if (washT >= 0 && fineState) {
            fineState.wash.draw(ctx, washT);
            if (washT < 1.2) busy = true;
          }
          const dp = moving || reduced ? 1 : clamp01((t - cutT0 - CUT_S * 0.5) / 0.7);
          circleInk.draw(ctx, reduced ? Infinity : t);
          grid.draw(ctx, reduced ? Infinity : t);

          // ---- the written parts of the figures
          for (const l of dyn.labels) engraveText(ctx, l.text, l.x, l.y, { size: l.size, italic: true, weight: l.weight, align: l.align, p: dp, font: GARAMOND });

          // ---- Fig. 1: the unit square, its image, and the matrix itself
          lab("FIG. 1 · THE MATRIX", FIG1.o[0] + ((FIG1.g[0] + FIG1.g[1]) / 2) * FIG1.s, 632, 17, 3.0);
          matrixBlock(ctx, m, FIG1.o[0] - 55, 690, 26, k(3.2, 1.2));

          // ---- Fig. 2
          lab("FIG. 2 · THE NEEDLES", O2[0], 908, 17, 3.2);

          // ---- Fig. 3: the roundel, the magnified needle, its cos, the leader
          const [rcx, rcy, rr] = ROUNDEL;
          roundelFrame(ctx, rcx, rcy, rr, { p: k(3.4, 1.4), w: 2.8 });
          lab("FIG. 3 · ONE NEEDLE, MAGNIFIED", rcx, rcy + rr + 42, 17, 3.8);
          const cosProbe2 = alignment(m, probe);
          mathText(ctx, [["cos(v, Av)", true], [` = ${num(cosProbe2)}`, false]], rcx, rcy + rr + 78, 30, { p: k(3.8, 1.2) });
          const nl = wrapLines(ctx, stNow === 4 ? "The eigenvalues are complex." : "The wedge closes to a line at an eigen-direction.", 380, { size: 20, italic: true, weight: 400 });
          nl.forEach((s: string, i: number) => note(s, rcx, rcy + rr + 116 + i * 25, 20, 4.0 + i * 0.4));
          const probeTip: Pt = [O2[0] + probe[0] * R2, O2[1] - probe[1] * R2];
          const dx = rcx - probeTip[0], dy = rcy - probeTip[1], dl = Math.hypot(dx, dy) || 1;
          leader(ctx, probeTip, [rcx - (dx / dl) * (rr + 1), rcy - (dy / dl) * (rr + 1)], { p: k(3.6, 1.2), w: 1.0 });

          // ---- the ruler and its six states
          const pr = k(4.2, 1.6), w = RULER.x1 - RULER.x0;
          ctx.save();
          ctx.strokeStyle = PAL.ink;
          ctx.lineCap = "butt";
          const reach = RULER.x0 + w * pr;
          ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(RULER.x0 - 24, RULER.y); ctx.lineTo(Math.min(reach, RULER.x1 + 24), RULER.y); ctx.stroke();
          ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(RULER.x0 - 24, RULER.y + 6); ctx.lineTo(Math.min(reach, RULER.x1 + 24), RULER.y + 6); ctx.stroke();
          for (let i = 0; i <= (STATIONS - 1) * 5; i++) {
            const x = RULER.x0 + (w * i) / ((STATIONS - 1) * 5);
            if (x > reach) break;
            const major = i % 5 === 0;
            ctx.lineWidth = major ? 1.8 : 0.8;
            ctx.beginPath(); ctx.moveTo(x, RULER.y + (major ? 16 : 11)); ctx.lineTo(x, RULER.y - (major ? 14 : 6)); ctx.stroke();
          }
          ctx.restore();
          for (let i = 0; i < STATIONS; i++) {
            const x = RULER.x0 + (w * i) / (STATIONS - 1), on = i === stNow, a = on ? 1 : 0.62;
            engraveText(ctx, `${ROM[i]} · ${NAMES[i]}`, x, 1004, { size: 17, italic: true, weight: on ? 700 : 400, p: pr, alpha: a });
          }
          return busy;
        },
        dispose() {
          applyEl.remove();
        },
      };
    },
    [log],
  );

  return (
    <div className="plate-frame">
      <PlateStage mount={mount} label={LABEL} steps={steps} />
    </div>
  );
}