"use client";

/**
 * Norms and projections — PL. XXI (docs/plates/pl-xxi-norms.md).
 *
 * "Closest" is found by cutting rings. Contour rings of equal distance are cut
 * outward from a point, one after another, until a ring first touches a line;
 * that ring is cut heavy and its contact is washed. Change the norm and every
 * ring is burnished and re-cut in a new shape (circle, diamond, square), and the
 * first touch moves: to the foot of a right angle, or onto a corner.
 *   0. I    L2: circles; the touch is the foot of the perpendicular.
 *   1. II   L1: p slides 2 → 1; diamonds; the touch slides onto a corner.
 *   2. III  L∞: p slides 1 → ∞ through 2; squares.
 *   3. IV   smallest weights, L2: rings from O; both weights non-zero.
 *   4. V    smallest weights, L1: a corner on an axis; that axis washed.
 *   5. VI   turn the line (12° steps, [ and ]) and count the touches on an axis.
 * I–III follow the mark (p moves with it); IV–VI are stations. While the hand
 * moves the figure is a trial proof; when it rests the fine proof is cut.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useMemo, useState } from "react";
import { findLesson } from "@/content/curriculum";
import { useLesson } from "@/features/lesson/context";
import type { Vec2 } from "@/viz/kit/math/vec";
import PlateStage, { type PlateHost, type PlateScene } from "@/viz/plate/PlateStage";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { PAL } from "@/viz/plate/engine/plate.js";
import { B, Wash, engraveText, measure, borderInk, roundelFrame, leader, wrapLines } from "@/viz/plate/engine/index.js";
import { checkMet } from "./checks";
import {
  LINE_C, NEAR_A, NEAR_B, START_DEG, STATIONS, TURN_DEG, ballOutline, clamp01, formatP, lpNorm, modeOf, normalAt, onAxis, pAt, ringRadii, stationOf,
  touchNear, touchWeights, type Mode, type Touch,
} from "./model";

const LABEL = "Norms and projections: drag the mark along the ruler to change the norm, and turn a line to see where the smallest weights land";

// ---------- the plate's layout (landscape world, 1920 × 1080; desktop first) ----------
const S = 120; // px per unit in Fig. 2
const NEAR = { o: [840, 720] as const, rect: [540, 240, 1335, 880] as const };
const WGT = { o: [880, 548] as const, rect: [500, 262, 1262, 834] as const, ax: [3.1, 2.3] as const };
const FIG1 = { c: [270, 372] as const, r: 92 };
const ROUNDEL = [1565, 470, 185] as const;
const MG = 3; // Fig. 3's magnification
const RULER = { x0: 600, x1: 1480, y: 968 };
const LABEL_BOX = [470, 228, 1345, 905] as const;
const ROM = ["I", "II", "III", "IV", "V", "VI"];
const NAMES: [string, string][] = [["L2", ""], ["L1", ""], ["L∞", ""], ["smallest weights", "L2"], ["smallest weights", "L1"], ["turn the line", ""]];
const CUT_S = 1.5; // seconds for the burin to re-cut the figure after a burnish
const WASH_ALPHA = 0.34;
const GARAMOND = "EB Garamond";

const MET_NOTE = [
  "the residual meets the line at a right angle: least squares",
  "the diamond touches at a corner: the touch has slid along the line",
  "the square touches too, at a corner of its own, nearer than the circle's foot",
  "the circle touches off both axes: both weights are non-zero",
  "a corner touched first: one weight is zero",
  "turned and counted: the touch is on an axis every time",
];

const num = (v: number) => (v < 0 && Math.abs(v) >= 0.005 ? "−" : "") + Math.abs(v).toFixed(2);
const pText = (p: number) => (p === Infinity ? "∞" : formatP(p));

type Pt = [number, number];
type Seg = [string, boolean];
interface Label { text: string; x: number; y: number; align: "left" | "center" | "right"; size: number; weight: number }
interface Dyn { ink: any; labels: Label[]; washes: Pt[][]; heads: { text: string; sub: string } }

interface Geo {
  mode: Mode;
  p: number;
  deg: number;
  touch: Touch;
  key: string;
}

function geoAt(value: number, net: number): Geo {
  const mode = modeOf(value);
  const p = pAt(value);
  const deg = START_DEG + (stationOf(value) === 5 ? TURN_DEG * net : 0);
  const touch = mode === "near" ? touchNear(p) : touchWeights(p, deg);
  return { mode, p, deg, touch, key: `${mode}|${p}|${deg}` };
}

const unit = (v: Vec2): Vec2 => { const L = Math.hypot(v[0], v[1]) || 1; return [v[0] / L, v[1] / L]; };

/** The part of the segment a→b inside the rectangle (Liang–Barsky), or null. */
function clipSeg(a: Pt, b: Pt, r: readonly number[]): [Pt, Pt] | null {
  let t0 = 0, t1 = 1;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  for (const [p, q] of [[-dx, a[0] - r[0]], [dx, r[2] - a[0]], [-dy, a[1] - r[1]], [dy, r[3] - a[1]]] as [number, number][]) {
    if (p === 0) { if (q < 0) return null; continue; }
    const u = q / p;
    if (p < 0) { if (u > t1) return null; if (u > t0) t0 = u; } else { if (u < t0) return null; if (u < t1) t1 = u; }
  }
  return [[a[0] + dx * t0, a[1] + dy * t0], [a[0] + dx * t1, a[1] + dy * t1]];
}

/** The runs of a polyline that lie inside a circle. */
function insideCircle(pts: Pt[], c: Pt, r: number): Pt[][] {
  const runs: Pt[][] = [];
  let cur: Pt[] = [];
  for (const p of pts) {
    if (Math.hypot(p[0] - c[0], p[1] - c[1]) <= r) cur.push(p);
    else { if (cur.length > 1) runs.push(cur); cur = []; }
  }
  if (cur.length > 1) runs.push(cur);
  return runs;
}

const circlePoly = (c: Pt, r: number, n = 28): Pt[] => Array.from({ length: n }, (_, i) => [c[0] + r * Math.cos((i / n) * 2 * Math.PI), c[1] + r * Math.sin((i / n) * 2 * Math.PI)] as Pt);
const bandPoly = (a: Pt, b: Pt, half: number): Pt[] => {
  const d = unit([b[0] - a[0], b[1] - a[1]]), n: Pt = [-d[1], d[0]];
  return [[a[0] + n[0] * half, a[1] + n[1] * half], [b[0] + n[0] * half, b[1] + n[1] * half], [b[0] - n[0] * half, b[1] - n[1] * half], [a[0] - n[0] * half, a[1] - n[1] * half]];
};

const mathText = (ctx: CanvasRenderingContext2D, segs: Seg[], x: number, y: number, size: number, { align = "center", p = 1, weight = 500, alpha = 1 }: { align?: "left" | "center" | "right"; p?: number; weight?: number; alpha?: number } = {}) => {
  const o = (s: Seg) => ({ size, font: GARAMOND, weight, italic: s[1] });
  const ws = segs.map((s) => measure(ctx, s[0], o(s)).tw);
  const total = ws.reduce((m, v) => m + v, 0);
  let cx = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
  segs.forEach((s, i) => { engraveText(ctx, s[0], cx, y, { ...o(s), align: "left", p, alpha }); cx += ws[i]; });
};

/** The least distance between segment a–b and segment c–d, by sampling. */
function segGap(a: Pt, b: Pt, c: Pt, d: Pt): number {
  let best = Infinity;
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3) + 1, m = Math.ceil(Math.hypot(d[0] - c[0], d[1] - c[1]) / 3) + 1;
  for (let i = 0; i <= n; i++) {
    const x = a[0] + ((b[0] - a[0]) * i) / n, y = a[1] + ((b[1] - a[1]) * i) / n;
    for (let j = 0; j <= m; j++) best = Math.min(best, Math.hypot(x - (c[0] + ((d[0] - c[0]) * j) / m), y - (c[1] + ((d[1] - c[1]) * j) / m)));
  }
  return best;
}

/** Hachures laid on the far side of a line: short strokes, leaning, never even. */
function shore(ink: any, a: Pt, b: Pt, away: Pt, { gap = 9, reach = 20, lean = 0.45, w = 0.8, inside, avoid }: { gap?: number; reach?: number; lean?: number; w?: number; inside?: (p: Pt) => boolean; avoid?: [Pt, Pt] }) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = unit([b[0] - a[0], b[1] - a[1]]);
  // lean the strokes along the line a little
  const m: Pt = [away[0] * Math.cos(lean) + d[0] * Math.sin(lean), away[1] * Math.cos(lean) + d[1] * Math.sin(lean)];
  for (let s = gap / 2, i = 0; s < L; s += gap, i++) {
    const len = reach * (0.45 + 0.55 * Math.abs(Math.sin(i * 1.7 + 0.6)));
    const p0: Pt = [a[0] + d[0] * s + away[0] * 3, a[1] + d[1] * s + away[1] * 3];
    const p1: Pt = [p0[0] + m[0] * len, p0[1] + m[1] * len];
    if (inside && !(inside(p0) && inside(p1))) continue;
    if (avoid && segGap(p0, p1, avoid[0], avoid[1]) < 7) continue;
    B.stroke(ink, [p0, p1], w, { taper: 5, swell: true });
  }
}

export default function NormsScene() {
  const { report } = useLesson();
  const steps = useMemo(() => findLesson("norms-and-projections")?.steps ?? [], []);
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

      // ---------- the reader's state: how the line has been turned at VI ----------
      let net = 0; // net turns of the line, counter-clockwise positive
      let turnsMade = 0;
      let onAxisCount = 0;
      let lastAxis: 0 | 1 | null = null;
      let metNow = false;
      const resetVisit = () => {
        net = 0; turnsMade = 0; onAxisCount = 0;
        lastAxis = onAxis(touchWeights(1, START_DEG).contact);
      };
      resetVisit();
      const stationNow = () => stationOf(pull.value as number);
      const turn = (d: number) => {
        if (stationNow() !== 5) return;
        net += d;
        turnsMade += 1;
        const t = touchWeights(1, START_DEG + TURN_DEG * net);
        const ax = onAxis(t.contact);
        if (ax !== null) onAxisCount += 1;
        if (ax !== null && lastAxis !== null && ax !== lastAxis) log("it jumps from one axis to the other, never between");
        lastAxis = ax;
      };
      let lastIdx = -1;
      host.onStep((idx: number) => {
        if (idx === lastIdx) return;
        lastIdx = idx;
        resetVisit();
        metNow = false;
        setMet(false);
        setNotes([]);
      });

      host.onKey((event: KeyboardEvent) => {
        const k = event.key;
        if (k === "[" || k === "]") turn(k === "[" ? 1 : -1);
        else return;
        event.preventDefault();
        sheet.invalidate();
      });
      const button = (cls: string, text: string, label: string, onClick: () => void) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = cls;
        b.textContent = text;
        b.setAttribute("aria-label", label);
        b.addEventListener("click", () => { onClick(); sheet.invalidate(); });
        return b;
      };
      const turnsEl = document.createElement("div");
      turnsEl.className = "plate-turns";
      turnsEl.appendChild(button("plate-turn", "↶", "Turn the line left, 12° (key [)", () => turn(1)));
      turnsEl.appendChild(button("plate-turn", "↷", "Turn the line right, 12° (key ])", () => turn(-1)));
      turnsEl.hidden = true;
      host.overlay.appendChild(turnsEl);
      let placed = "";
      const placeButtons = (L: { ox: number; oy: number; scale: number }) => {
        const key = `${L.ox}|${L.oy}|${L.scale}`;
        if (key === placed) return;
        placed = key;
        turnsEl.style.left = `${L.ox + ROUNDEL[0] * L.scale}px`;
        turnsEl.style.top = `${L.oy + 905 * L.scale}px`;
      };
      // the italic math is set in Garamond: wake the sheet once the face has loaded
      if (typeof document !== "undefined" && document.fonts) {
        Promise.all([document.fonts.load(`italic 20px "${GARAMOND}"`), document.fonts.load(`500 20px "${GARAMOND}"`)]).then(() => sheet.invalidate()).catch(() => {});
      }

      // ---------- the pull runs along the ruler ----------
      pull.setPath((p: number) => [RULER.x0 + p * (RULER.x1 - RULER.x0), RULER.y]);

      // ---------- the engraved furniture: border, Fig. 1's three unit balls ----------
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
      host.legend([110, 800, 390, 215]);

      const g1 = (u: Vec2): Pt => [FIG1.c[0] + u[0] * FIG1.r, FIG1.c[1] - u[1] * FIG1.r];
      const ball = (p: number, r = 1, n = 240): Pt[] => ballOutline(p, r, n).map((u) => g1(u));
      const measureCtx = document.createElement("canvas").getContext("2d") as CanvasRenderingContext2D;
      // where each ball's leader leaves it, and the label it runs to (labels at the right of the figure)
      const BALL_KEYS: { p: number; y: number; text: string }[] = [
        { p: 1, y: -0.4, text: "p = 1" },
        { p: 2, y: 0.28, text: "p = 2" },
        { p: Infinity, y: 0.8, text: "p = ∞" },
      ];
      const ballX = (p: number, y: number) => (p === 1 ? 1 - Math.abs(y) : p === 2 ? Math.sqrt(1 - y * y) : 1);
      const fig1 = new B.Ink();
      {
        fig1.group("g");
        for (const k of BALL_KEYS) B.outline(fig1, ball(k.p), { w: 1.0, vary: 0.35, step: 3, run: 0 });
        // axes through the middle of the three balls, as hairlines
        B.stroke(fig1, [g1([-1.18, 0]), g1([1.18, 0])], 0.6, { taper: 6, swell: false });
        B.stroke(fig1, [g1([0, -1.18]), g1([0, 1.18])], 0.6, { taper: 6, swell: false });
        for (const k of BALL_KEYS) {
          const from = g1([ballX(k.p, k.y), k.y]);
          B.stroke(fig1, [from, [FIG1.c[0] + FIG1.r * 1.42, from[1]]], 0.7, { taper: 3, swell: false });
          fig1.dot(from[0], from[1], 1.8);
        }
        fig1.schedule("g", 1.4, 3.2, { conc: 6 });
        fig1.build();
      }

      // ---------- the dynamic ink: what the pull makes ----------
      const build = (ctx: CanvasRenderingContext2D, geo: Geo, fine: boolean): Dyn => {
        const ink = new B.Ink();
        const labels: Label[] = [];
        const washes: Pt[][] = [];
        const { p, touch } = geo;
        const weights = geo.mode === "weights";
        const O: readonly [number, number] = weights ? WGT.o : NEAR.o;
        const rect = weights ? WGT.rect : NEAR.rect;
        const fig = (u: Vec2): Pt => [O[0] + u[0] * S, O[1] - u[1] * S];
        const centre = fig(touch.centre), contact = fig(touch.contact);
        const sq = Math.abs(p - 2) < 0.02;
        const axis = weights ? onAxis(touch.contact) : null;

        // ---- the line: a ruled rule, clipped to the figure
        const lineU: [Vec2, Vec2] = weights
          ? (() => { const n = normalAt(geo.deg); const base: Vec2 = [n[0] * LINE_C, n[1] * LINE_C], t: Vec2 = [-n[1], n[0]]; return [[base[0] - 12 * t[0], base[1] - 12 * t[1]], [base[0] + 12 * t[0], base[1] + 12 * t[1]]] as [Vec2, Vec2]; })()
          : [[-12 * NEAR_A[0], -12 * NEAR_A[1]], [12 * NEAR_A[0], 12 * NEAR_A[1]]];
        const lineS = clipSeg(fig(lineU[0]), fig(lineU[1]), rect) as [Pt, Pt];
        const ld = unit([lineS[1][0] - lineS[0][0], lineS[1][1] - lineS[0][1]]);
        let away: Pt = [-ld[1], ld[0]];
        if ((centre[0] - contact[0]) * away[0] + (centre[1] - contact[1]) * away[1] > 0) away = [-away[0], -away[1]];
        const toCentre = unit([centre[0] - contact[0], centre[1] - contact[1]]);
        const [rcx, rcy, rr] = ROUNDEL;
        const leaderSeg: [Pt, Pt] = (() => { const dx = rcx - contact[0], dy = rcy - contact[1], dl = Math.hypot(dx, dy) || 1; return [contact, [rcx - (dx / dl) * (rr + 1), rcy - (dy / dl) * (rr + 1)]]; })();
        ink.group("ol");
        B.stroke(ink, [lineS[0], lineS[1]], 1.9, { taper: 14, swell: false });
        ink.group("h");
        shore(ink, lineS[0], lineS[1], away, { gap: fine ? 9 : 14, reach: 22, avoid: leaderSeg, inside: (q) => q[0] > rect[0] && q[0] < rect[2] && q[1] > rect[1] && q[1] < rect[3] });

        // ---- the axes (weights): ruled, with a unit tick each
        const segs: [Pt, Pt][] = [[lineS[0], lineS[1]]];
        if (weights) {
          ink.group("ol");
          const ax0 = fig([-WGT.ax[0], 0]), ax1 = fig([WGT.ax[0], 0]), ay0 = fig([0, -WGT.ax[1]]), ay1 = fig([0, WGT.ax[1]]);
          B.stroke(ink, [ax0, ax1], 1.3, { taper: 8, swell: false });
          B.stroke(ink, [ay0, ay1], 1.3, { taper: 8, swell: false });
          segs.push([ax0, ax1], [ay0, ay1]);
          for (let k = 1; k <= 3; k++) for (const sg of [1, -1]) {
            if (k <= WGT.ax[0]) B.stroke(ink, [fig([sg * k, 0.07]), fig([sg * k, -0.07])], 1.0, { taper: 1.5, swell: false });
            if (k <= WGT.ax[1]) B.stroke(ink, [fig([0.07, sg * k]), fig([-0.07, sg * k])], 1.0, { taper: 1.5, swell: false });
          }
        }

        // ---- the rings, cut one after another; the touching ring is cut heavy
        const ringPts = (r: number, n = 240): Pt[] => ballOutline(p, r, n).map((u) => fig([touch.centre[0] + u[0], touch.centre[1] + u[1]]));
        ink.group("rings");
        for (const r of ringRadii(touch.radius)) B.outline(ink, ringPts(r), { w: 0.9, vary: 0.3, step: 3, run: 0, seed: 7 + Math.round(r * 4) });
        ink.group("touch");
        B.outline(ink, ringPts(touch.radius), { w: 2.6, vary: 0.35, step: 2.5, run: 0, seed: 3 });
        const rOut = ringPts(touch.radius, 96).reduce((m, q) => Math.max(m, Math.hypot(q[0] - centre[0], q[1] - centre[1])), 0);

        // ---- the centre, the contact, the residual
        ink.group("ol");
        if (weights) ink.dot(centre[0], centre[1], 3.2);
        else {
          B.outline(ink, circlePoly(centre, 7, 18), { w: 1.3, vary: 0.2, step: 2, run: 0 });
          ink.dot(centre[0], centre[1], 2.4);
        }
        ink.dot(contact[0], contact[1], 3.8);
        if (sq) {
          B.stroke(ink, [centre, contact], 1.3, { taper: 6, swell: false });
          const m = 13, t0: Vec2 = ld[0] >= 0 ? ld : [-ld[0], -ld[1]];
          B.stroke(ink, [[contact[0] + t0[0] * m, contact[1] + t0[1] * m], [contact[0] + t0[0] * m + toCentre[0] * m, contact[1] + t0[1] * m + toCentre[1] * m], [contact[0] + toCentre[0] * m, contact[1] + toCentre[1] * m]], 1.0, { taper: 2, swell: false });
          segs.push([centre, contact]);
        }
        washes.push(circlePoly(contact, 14));
        if (axis !== null) {
          // the axis the answer sits on, cut heavy from O to the contact and washed
          B.stroke(ink, [fig([0, 0]), contact], 4.2, { taper: 16 });
          washes.push(bandPoly(fig([0, 0]), contact, 8));
        }

        // ---- Fig. 3: the touching ring and the line, magnified, in the roundel
        const rc: Pt = [rcx, rcy];
        const mag = (q: Pt): Pt => [rcx + MG * (q[0] - contact[0]), rcy + MG * (q[1] - contact[1])];
        const rin = rr - 8;
        ink.group("ol");
        for (const run of insideCircle(ringPts(touch.radius, 1440).map(mag), rc, rin)) B.stroke(ink, run, 2.7, { taper: 14 });
        const longL: Pt[] = [];
        for (let s = -rr * 1.2; s <= rr * 1.2; s += 4) longL.push([rcx + ld[0] * s, rcy + ld[1] * s]);
        for (const run of insideCircle(longL, rc, rin)) B.stroke(ink, run, 1.9, { taper: 10, swell: false });
        // hachures on the far side of the magnified line
        for (let s = -rr, i = 0; s <= rr; s += 15, i++) {
          const q0: Pt = [rcx + ld[0] * s + away[0] * 4, rcy + ld[1] * s + away[1] * 4];
          const len = 18 + 14 * Math.abs(Math.sin(i * 1.7 + 0.6));
          const q1: Pt = [q0[0] + away[0] * len, q0[1] + away[1] * len];
          if (Math.hypot(q0[0] - rcx, q0[1] - rcy) < rin - 3 && Math.hypot(q1[0] - rcx, q1[1] - rcy) < rin - 3) B.stroke(ink, [q0, q1], 0.9, { taper: 6 });
        }
        if (sq) {
          B.stroke(ink, [rc, [rcx + toCentre[0] * (rin - 6), rcy + toCentre[1] * (rin - 6)]], 1.2, { taper: 8, swell: false });
          const m = 22, t0: Vec2 = ld[0] >= 0 ? ld : [-ld[0], -ld[1]];
          B.stroke(ink, [[rcx + t0[0] * m, rcy + t0[1] * m], [rcx + t0[0] * m + toCentre[0] * m, rcy + t0[1] * m + toCentre[1] * m], [rcx + toCentre[0] * m, rcy + toCentre[1] * m]], 1.1, { taper: 2, swell: false });
        }
        ink.dot(rcx, rcy, 4);
        washes.push(circlePoly(rc, 22));

        // ---- Fig. 1: the current norm's unit ball, cut heavy over the three
        B.outline(ink, ball(p, 1, 240), { w: 2.7, vary: 0.35, step: 2.5, run: 0, seed: 11 });

        // ---- labels, set where nothing else is
        const boxes: number[][] = [];
        segs.push(leaderSeg);
        const hits = (b: number[]) => {
          if (b[0] < LABEL_BOX[0] || b[2] > LABEL_BOX[2] || b[1] < LABEL_BOX[1] || b[3] > LABEL_BOX[3]) return true;
          for (const q of boxes) if (!(b[2] < q[0] || b[0] > q[2] || b[3] < q[1] || b[1] > q[3])) return true;
          for (const [s0, s1] of segs) {
            const L = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]), n = Math.ceil(L / 4);
            for (let i = 0; i <= n; i++) {
              const x = s0[0] + ((s1[0] - s0[0]) * i) / n, y = s0[1] + ((s1[1] - s0[1]) * i) / n;
              if (x > b[0] - 3 && x < b[2] + 3 && y > b[1] - 3 && y < b[3] + 3) return true;
            }
          }
          return false;
        };
        /** Set `text` near `anchor`, trying distances `radii` and directions `phis` (screen radians). Returns the direction and distance used. */
        const put = (text: string, size: number, anchor: Pt, phis: number[], radii: number[]): { phi: number; r: number } => {
          const w = measure(ctx, text, { size, italic: true, weight: 500, font: GARAMOND }).tw;
          for (const r of radii) for (const phi of phis) {
            const ax = anchor[0] + r * Math.cos(phi), ay = anchor[1] + r * Math.sin(phi);
            const cx = Math.cos(phi), sy = Math.sin(phi);
            const align: Label["align"] = cx > 0.35 ? "left" : cx < -0.35 ? "right" : "center";
            const base = sy > 0.35 ? ay + size * 0.75 : sy < -0.35 ? ay : ay + size * 0.3;
            const x0 = align === "left" ? ax : align === "right" ? ax - w : ax - w / 2;
            const b = [x0 - 2, base - size * 0.82, x0 + w + 2, base + size * 0.25];
            if (!hits(b)) { boxes.push(b); labels.push({ text, x: ax, y: base, align, size, weight: 500 }); return { phi, r }; }
          }
          const ax = anchor[0] + radii[0] * Math.cos(phis[0]), ay = anchor[1] + radii[0] * Math.sin(phis[0]);
          boxes.push([ax, ay - size * 0.8, ax + w, ay + size * 0.3]);
          labels.push({ text, x: ax, y: ay, align: "left", size, weight: 500 });
          return { phi: phis[0], r: radii[0] };
        };
        const around = (phi0: number): number[] => [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, Math.PI].map((d) => phi0 + d);
        // the centre: its label stands outside the rings, joined by a hairline
        {
          const R = rOut + 16;
          const { phi } = put(weights ? "O" : "b", 24, centre, weights ? [2.356, 3.14, 3.927, -2.356, -1.571, 1.571] : [-2.356, -1.571, -0.785, 3.927, 2.356, 0.785, 3.14, 0, 1.571], [R]);
          const c = Math.cos(phi), s = Math.sin(phi);
          B.stroke(ink, [[centre[0] + c * 10, centre[1] + s * 10], [centre[0] + c * (R - 4), centre[1] + s * (R - 4)]], 0.7, { taper: 4, swell: false });
        }
        // the line's name near its upper end
        {
          const end: Pt = [lineS[0][0] + ld[0] * 40, lineS[0][1] + ld[1] * 40];
          const nPhi = Math.atan2(-away[1], -away[0]);
          put(weights ? "n·w = c" : "ℓ", 22, end, [nPhi, nPhi + Math.PI, nPhi + 0.6, nPhi - 0.6], [14, 22, 34]);
        }
        if (weights) {
          put("w₁", 22, fig([WGT.ax[0], 0]), [0, -0.6, 0.6, -1.2], [10, 18]);
          put("w₂", 22, fig([0, WGT.ax[1]]), [-1.571, -1, -2.1, 0], [10, 18]);
        }
        // the contact, on the far side of the line
        put(weights ? "w" : "c", 22, contact, around(Math.atan2(away[1], away[0])), [34, 44, 56]);

        // what the touch is called
        const heads = (() => {
          if (sq) return { text: "a right angle", sub: "The residual meets the line at a right angle." };
          if (p === 1 || p === Infinity) return { text: "a corner", sub: "A corner of the ring rests on the line." };
          return { text: "a tangent", sub: "The ring grazes the line: neither square nor cornered." };
        })();

        ink.schedule("ol", 0, CUT_S * 0.45, { conc: 7 });
        ink.schedule("h", CUT_S * 0.35, CUT_S * 0.95, { conc: 40 });
        ink.schedule("rings", CUT_S * 0.12, CUT_S * 0.8, { conc: 1.1 });
        ink.schedule("touch", CUT_S * 0.75, CUT_S, { conc: 2 });
        if (!fine) { for (const g of ["ol", "h", "rings", "touch"]) ink.instant(g); }
        ink.build();
        return { ink, labels, washes, heads };
      };

      const washFor = (dyn: Dyn): any => {
        const w: any = new Wash({ scale: 1.2 });
        dyn.washes.forEach((poly, i) => {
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
          placeButtons(sheet.layout);
          const reduced = sheet.reduced || sheet.still;
          const value = pull.value as number;
          const moving = pull.dragging || Math.abs(value - (pull.target as number)) > 0.002;
          const geo = geoAt(value, net);
          let busy = t < 6;
          const station = stationOf(value);
          turnsEl.hidden = station !== 5;
          const stNow = host.step;

          // ---- the teaching check: the pure checkMet decides; the loop only feeds it
          if (!metNow && checkMet({ step: stNow, value, dragging: moving, turns: turnsMade })) {
            metNow = true;
            setMet(true);
            log(MET_NOTE[stNow]);
          }

          // ---- ink: the border and the lettering
          const k = (a: number, b: number) => (reduced ? 1 : clamp01((t - a) / b));
          border.draw(ctx);
          const [px0, , px1] = (L.plate ?? [0, 0, 1920, 1080]) as number[];
          engraveText(ctx, "PART II · LINEAR ALGEBRA", px0 + 48, 98, { size: 22, weight: 600, track: 0.16, align: "left", p: k(0.2, 1.4) });
          engraveText(ctx, "PL. XXI.", px1 - 48, 100, { size: 30, weight: 600, track: 0.1, align: "right", p: k(0.2, 1) });
          engraveText(ctx, "NORMS AND PROJECTIONS.", 960, 150, { size: 50, weight: 600, track: 0.12, p: k(0.4, 2.2) });
          engraveText(ctx, "What is the closest point, and what does close mean?", 960, 192, { size: 26, italic: true, weight: 400, p: k(2.0, 1.4) });
          const lab = (s: string, x: number, y: number, size: number, tt: number, o: object = {}) => engraveText(ctx, s, x, y, { size, weight: 600, track: 0.14, p: k(tt, 1.2), ...o });
          const note = (s: string, x: number, y: number, size: number, tt: number, o: object = {}) => engraveText(ctx, s, x, y, { size, italic: true, weight: 400, p: k(tt, 1.2), ...o });

          // ---- the figure: a trial proof while the hand moves, the fine proof cut when it rests
          let dyn: Dyn;
          let washT = -1;
          if (moving) {
            if (!trial || trial.key !== geo.key) trial = { key: geo.key, dyn: build(measureCtx, geo, false) };
            dyn = trial.dyn;
            fineState = null;
            dyn.ink.draw(ctx, Infinity);
          } else {
            if (!fineState || fineState.key !== geo.key) {
              const d = build(measureCtx, geo, true);
              fineState = { key: geo.key, dyn: d, wash: washFor(d) };
              cutT0 = reduced ? -1e4 : first ? Math.max(t, 0) + 2.4 : t;
              first = false;
            }
            dyn = fineState.dyn;
            const dt0 = t - cutT0;
            dyn.ink.draw(ctx, reduced ? Infinity : dt0);
            if (dt0 < CUT_S + 0.2) busy = true;
            washT = reduced ? 10 : dt0 - CUT_S * 0.8;
          }
          // the wash is laid under the ink once the burin has done
          if (washT >= 0 && fineState) {
            fineState.wash.draw(ctx, washT);
            if (washT < 1.2) busy = true;
          }
          const dp = moving || reduced ? 1 : clamp01((t - cutT0 - CUT_S * 0.5) / 0.7);
          fig1.draw(ctx, reduced ? Infinity : t);

          // ---- the written parts of the figures
          for (const l of dyn.labels) engraveText(ctx, l.text, l.x, l.y, { size: l.size, italic: true, weight: l.weight, align: l.align, p: dp * k(3.0, 0.4), font: GARAMOND });

          // Fig. 1: the three balls' names, the heading, the readout
          const fx = FIG1.c[0];
          for (const b of BALL_KEYS) {
            const y = FIG1.c[1] - b.y * FIG1.r;
            note(b.text, fx + FIG1.r * 1.42 + 8, y + 6, 20, 3.2, { align: "left", font: GARAMOND, weight: 500 });
          }
          lab("FIG. 1 · THREE UNIT BALLS", fx, 512, 17, 3.0);
          const { touch } = geo;
          const weights = geo.mode === "weights";
          const rv: Vec2 = weights ? touch.contact : [NEAR_B[0] - touch.contact[0], NEAR_B[1] - touch.contact[1]];
          const rows: [number, string, number][] = [[1, "₁", lpNorm(rv, 1)], [2, "₂", lpNorm(rv, 2)], [Infinity, "∞", lpNorm(rv, Infinity)]];
          let ry = 556;
          if (weights) {
            mathText(ctx, [["w", true], [` = (${num(touch.contact[0])}, ${num(touch.contact[1])})`, false]], fx, ry, 25, { p: dp });
            ry += 36;
          }
          for (const [pv, sub, val] of rows) {
            const on = Math.abs(geo.p - pv) < 1e-9 || (pv === Infinity && geo.p === Infinity);
            const segsT: Seg[] = weights
              ? [["‖", false], ["w", true], [`‖${sub} = ${num(val)}`, false]]
              : [["‖", false], ["b", true], [" − ", false], ["c", true], [`‖${sub} = ${num(val)}`, false]];
            mathText(ctx, segsT, fx, ry, 23, { p: k(3.2, 1.0), weight: on ? 700 : 500, alpha: on ? 1 : 0.62 });
            ry += 32;
          }
          note(`the norm now: p = ${pText(geo.p)}`, fx, ry + 10, 20, 3.4);

          // Fig. 2
          const O2 = weights ? WGT.o : NEAR.o;
          lab("FIG. 2 · THE RINGS", O2[0] + 20, 930, 17, 3.2);
          if (station === 5) {
            mathText(ctx, [[`on an axis: ${onAxisCount} of ${turnsMade} turns`, true]], O2[0] + 20, 884, 25, { p: dp });
          }

          // Fig. 3: the roundel, the name of the touch, the leader
          const [rcx, rcy, rr] = ROUNDEL;
          lab("FIG. 3 · THE TOUCH, MAGNIFIED", rcx, rcy + rr + 42, 17, 3.8);
          note(dyn.heads.text, rcx, rcy + rr + 82, 27, 4.0, { p: dp * k(4.0, 0.8) });
          const nl = wrapLines(ctx, dyn.heads.sub, 380, { size: 20, italic: true, weight: 400 });
          nl.forEach((s: string, i: number) => note(s, rcx, rcy + rr + 118 + i * 25, 20, 4.2 + i * 0.3, { p: dp * k(4.2, 0.8) }));
          const contactPx: Pt = geo.mode === "weights" ? [WGT.o[0] + touch.contact[0] * S, WGT.o[1] - touch.contact[1] * S] : [NEAR.o[0] + touch.contact[0] * S, NEAR.o[1] - touch.contact[1] * S];
          const dx = rcx - contactPx[0], dy = rcy - contactPx[1], dl = Math.hypot(dx, dy) || 1;
          leader(ctx, contactPx, [rcx - (dx / dl) * (rr + 1), rcy - (dy / dl) * (rr + 1)], { p: k(3.6, 1.2) * dp, w: 1.0 });
          roundelFrame(ctx, rcx, rcy, rr, { p: k(3.4, 1.4), w: 2.8 });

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
            const x = RULER.x0 + (w * i) / (STATIONS - 1), on = i === station, a = on ? 1 : 0.62;
            const [n1, n2] = NAMES[i];
            const first1 = n2 ? `${ROM[i]} · ${n1}` : `${ROM[i]} · ${n1}`;
            engraveText(ctx, first1, x, 1014, { size: 16, italic: true, weight: on ? 700 : 400, p: pr, alpha: a });
            if (n2) engraveText(ctx, n2, x, 1034, { size: 16, italic: true, weight: on ? 700 : 400, p: pr, alpha: a });
          }
          return busy;
        },
        dispose() {
          turnsEl.remove();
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
