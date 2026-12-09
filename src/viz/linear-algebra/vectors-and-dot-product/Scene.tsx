"use client";

/**
 * Vectors and the dot product — PL. XX (docs/plates/pl-xx-vectors.md).
 *
 * The dot product is an amount of ink. a's shadow on the rod b, times |b|, is a
 * hatched rectangle hung under the rod; the same ink counted by components
 * (a₁b₁ + a₂b₂) is the strip in Fig. 1, cut in two pieces. Behind the origin the
 * ink is counter-hatched and washed in the second, quieter colour: negative.
 * The pull's six states are the lesson's six observations:
 *   0. I    two arrows: the rectangle and the strip are one amount of ink.
 *   1. II   edge on: at 90° the shadow, the rectangle and the ink are bare paper.
 *   2. III  behind: past 90° the ink turns negative.
 *   3. IV   twice as long: the rectangle doubles, the needle of Fig. 3 stays.
 *   4. V    the words: ten word rods, ranked in a ledger by dot product.
 *   5. VI   cosine: the rods are set to unit length; the ledger re-sorts by direction alone.
 * Between I and IV the figure follows the mark (angle, then length); V and VI are
 * stations, so arriving burnishes the figure and re-cuts it. The query turns with
 * two buttons and the keys [ and ], in 15° steps.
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
import { checkMet, noteLeader, NO_SHADOW } from "./checks";
import {
  QUERY_STEP, ROD, STATIONS, words, analysePair, arrowAt, modeOf, polar, queryAt, rankByDot, rankBySimilarity, stationOf, type Mode, type Ranked,
} from "./model";

const LABEL = "Vectors and the dot product: drag the mark along the ruler to swing a, double it, and rank ten words against a query";

// ---------- the plate's layout (landscape world, 1920 × 1080; desktop first) ----------
const O2 = [820, 540] as const; // Fig. 2's origin in states I–IV
const S2 = 150; // px per unit
const OW = [820, 430] as const; // and in V–VI, where the ledger hangs below
const SW = 105;
const FIG1 = { o: [235, 392] as const, s: 55, gx: [-2, 4.5] as const, gy: [-2, 2.5] as const };
const STRIP = { x: 250, y: 560, h: 40, k: 40 };
const ROUNDEL = [1565, 470, 185] as const;
const DIAL = { c: [1565, 548] as const, r: 128 };
const RULER = { x0: 560, x1: 1360, y: 968 };
const LEDGER = { zero: 860, y0: 678, row: 22, half: 6, dotK: 70, cosK: 190, labelX: 650, rankX: 1110 };
const NAMES = ["two arrows", "edge on", "behind", "twice as long", "the words", "cosine"];
const ROM = ["I", "II", "III", "IV", "V", "VI"];
const CUT_S = 1.1; // seconds for the burin to re-cut the figure after a burnish
const WASH_ALPHA = 0.3;
const WASH_NEG = 0.42;
const TURNS = 360 / QUERY_STEP;
const GARAMOND = "EB Garamond";

const MET_NOTE = [
  "Two arrows, two counts, one amount of ink: the rectangle and the strip are the same size.",
  "edge on: no shadow, no ink",
  "Behind the origin the ink is counter-hatched: the dot product is negative.",
  "twice the ink, the same angle",
  "A different word leads the ledger: the query points another way.",
  "length no longer counts: only direction",
];

const num = (v: number) => (v < 0 && Math.abs(v) >= 0.005 ? "−" : "") + Math.abs(v).toFixed(2);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10 > 3 ? 0 : n % 10]}`;

// ---------- what the pull shows ----------
interface Geo {
  mode: Mode;
  a: Vec2;
  b: Vec2;
  /** The name of b: "b" for the rod, the top word in V and VI. */
  bName: string;
  dot: number;
  cos: number;
  len: number;
  /** The angle between a and b, degrees, 0..180. */
  angle: number;
  turns: number;
  byDot: Ranked[];
  byCos: Ranked[];
  key: string;
}

function geoAt(p: number, turns: number): Geo {
  const mode = modeOf(p);
  let a: Vec2, b: Vec2 = ROD, bName = "b";
  let byDot: Ranked[] = [], byCos: Ranked[] = [];
  if (mode === "arrow") {
    const s = arrowAt(p);
    a = polar(s.angle, s.len);
  } else {
    a = queryAt(turns);
    byDot = rankByDot(a);
    byCos = rankBySimilarity(a);
    const top = mode === "words" ? byDot[0] : byCos[0];
    b = top.vector;
    bName = top.word;
  }
  const pair = analysePair(a, b);
  return {
    mode, a, b, bName, dot: pair.dot, cos: pair.cosine, len: pair.normA, angle: Number.isFinite(pair.angleDeg) ? pair.angleDeg : 0,
    turns, byDot, byCos, key: `${mode}|${a[0].toFixed(3)},${a[1].toFixed(3)}|${bName}`,
  };
}

type Pt = [number, number];
type Poly = Pt[];
const rectPoly = (x0: number, y0: number, x1: number, y1: number): Poly => [[Math.min(x0, x1), y0], [Math.max(x0, x1), y0], [Math.max(x0, x1), y1], [Math.min(x0, x1), y1]];

// ---------- the burin: arrows, hatched rectangles, arcs ----------
const arrowInk = (ink: any, a: Pt, b: Pt, w: number) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
  if (L < 8) return;
  const ux = dx / L, uy = dy / L, hl = Math.min(L * 0.45, 12 + w * 3.4), n = Math.max(4, Math.ceil((L - hl) / 3));
  const pts: Pt[] = [], ws: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, s = (L - hl) * u;
    pts.push([a[0] + ux * s, a[1] + uy * s]);
    ws.push(w * (0.35 + 0.65 * Math.pow(Math.sin(Math.PI * (0.12 + 0.76 * u)), 0.8)));
  }
  ink.add(pts, ws);
  // the head: two barbs cut back from the tip, each a swelling line
  const tip: Pt = [b[0], b[1]];
  for (const sg of [1, -1]) {
    const ang = 0.38, c = Math.cos(ang), s = Math.sin(ang) * sg;
    const dir: Pt = [-(ux * c - uy * s), -(uy * c + ux * s)];
    const bp: Pt[] = [], bw: number[] = [];
    for (let i = 0; i <= 8; i++) {
      const v = i / 8;
      bp.push([tip[0] + dir[0] * hl * 1.15 * v, tip[1] + dir[1] * hl * 1.15 * v]);
      bw.push(Math.max(0.3, w * (0.95 - 0.55 * v) * Math.min(1, 0.45 + v * 3)));
    }
    ink.add(bp, bw);
  }
};
const dashed = (ink: any, a: Pt, b: Pt, w: number, dash = 9, gap = 7) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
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
/** A hatched rectangle: one family of lines for ink laid down, the crossing family for ink taken away. */
const inkRect = (ink: any, poly: Poly, neg: boolean, fine: boolean, seed: number, spacing = 5.5, ol = 1.5) => {
  ink.group("ol");
  B.outline(ink, poly, { w: ol, run: 80, vary: 0.5, step: 3 });
  ink.group("h");
  B.hatch(ink, [poly], { angle: neg ? 0.7 : -0.7, spacing: fine ? spacing : spacing * 1.8, tone: () => 0.62, thr: 0.1, wMax: 1.2, wMin: 0.4, taper: 5, seed });
};

type Seg = [string, boolean];
const mathText = (ctx: CanvasRenderingContext2D, segs: Seg[], x: number, y: number, size: number, { align = "center", p = 1, weight = 500 }: { align?: "left" | "center" | "right"; p?: number; weight?: number } = {}) => {
  const o = (s: Seg) => ({ size, font: GARAMOND, weight, italic: s[1] });
  const ws = segs.map((s) => measure(ctx, s[0], o(s)).tw);
  const total = ws.reduce((m, v) => m + v, 0);
  let cx = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
  segs.forEach((s, i) => { engraveText(ctx, s[0], cx, y, { ...o(s), align: "left", p }); cx += ws[i]; });
};

interface Label { text: string; x: number; y: number; align: "left" | "center" | "right"; size: number; weight: number }
interface Dyn { ink: any; labels: Label[]; pos: Poly[]; neg: Poly[]; strip: { x: number; w: number; text: string }[] }

export default function VectorsScene() {
  const { report } = useLesson();
  const steps = useMemo(() => findLesson("vectors-and-dot-product")?.steps ?? [], []);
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

      // ---------- the reader's state: the query's turns, the leaders seen at V ----------
      let turns = 0;
      let leadersSeen: readonly string[] = [];
      let metNow = false;
      let edgeLogged = false;
      const modeNow = () => modeOf(pull.value as number);
      const turn = (d: number) => {
        if (modeNow() === "arrow") return;
        turns = (turns + d + TURNS) % TURNS;
      };
      let lastIdx = -1;
      host.onStep((idx: number) => {
        if (idx === lastIdx) return;
        lastIdx = idx;
        turns = 0;
        leadersSeen = [];
        metNow = false;
        edgeLogged = false;
        setMet(false);
        setNotes([]);
      });

      host.onKey((event: KeyboardEvent) => {
        const k = event.key;
        if (k === "[" || k === "]") turn(k === "[" ? -1 : 1);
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
      turnsEl.appendChild(button("plate-turn", "↶", "Turn the query left, 15° (key [)", () => turn(-1)));
      turnsEl.appendChild(button("plate-turn", "↷", "Turn the query right, 15° (key ])", () => turn(1)));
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

      // ---------- the engraved furniture: border, Fig. 1's grid, Fig. 3's dial ----------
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

      const g1 = (x: number, y: number): Pt => [FIG1.o[0] + x * FIG1.s, FIG1.o[1] - y * FIG1.s];
      const grid = new B.Ink();
      {
        grid.group("g");
        for (let x = FIG1.gx[0]; x <= FIG1.gx[1]; x++) if (x) B.stroke(grid, [g1(x, FIG1.gy[0]), g1(x, FIG1.gy[1])], 0.5, { taper: 4, swell: false });
        for (let y = FIG1.gy[0]; y <= FIG1.gy[1]; y++) if (y) B.stroke(grid, [g1(FIG1.gx[0], y), g1(FIG1.gx[1], y)], 0.5, { taper: 4, swell: false });
        B.stroke(grid, [g1(FIG1.gx[0], 0), g1(FIG1.gx[1], 0)], 1.1, { taper: 6, swell: false });
        B.stroke(grid, [g1(0, FIG1.gy[0]), g1(0, FIG1.gy[1])], 1.1, { taper: 6, swell: false });
        B.outline(grid, [g1(FIG1.gx[0], FIG1.gy[1]), g1(FIG1.gx[1], FIG1.gy[1]), g1(FIG1.gx[1], FIG1.gy[0]), g1(FIG1.gx[0], FIG1.gy[0])], { w: 1.5, vary: 0.2, step: 3, run: 0 });
        grid.schedule("g", 1.4, 3.2, { conc: 12 });
        grid.build();
      }
      const dialInk = new B.Ink();
      {
        const c: Pt = [DIAL.c[0], DIAL.c[1]], R = DIAL.r;
        dialInk.group("d");
        B.stroke(dialInk, arcPts(c, R, 0, Math.PI), 1.9, { taper: 6, swell: false });
        B.stroke(dialInk, arcPts(c, R - 14, 0, Math.PI), 0.7, { taper: 6, swell: false });
        B.stroke(dialInk, [[c[0] - R - 12, c[1]], [c[0] + R + 12, c[1]]], 1.2, { taper: 6, swell: false });
        for (let d = 0; d <= 180; d += 15) {
          const a = d * (Math.PI / 180), major = [0, 60, 90, 120, 180].includes(d);
          B.stroke(dialInk, [[c[0] + (R + (major ? 6 : 0)) * Math.cos(a), c[1] - (R + (major ? 6 : 0)) * Math.sin(a)], [c[0] + (R - (major ? 22 : 8)) * Math.cos(a), c[1] - (R - (major ? 22 : 8)) * Math.sin(a)]], major ? 1.5 : 0.8, { taper: 2, swell: false });
        }
        dialInk.dot(c[0], c[1], 4);
        dialInk.schedule("d", 2.4, 4.2, { conc: 8 });
        dialInk.build();
      }

      // ---------- the dynamic ink: what the pull and the query make ----------
      const labelsFor = (ctx: CanvasRenderingContext2D, items: { text: string; tip: Pt; o: Pt }[], extra: Pt[][], size: number, ringR = 0): Label[] => {
        const placedBoxes: number[][] = [];
        const out: Label[] = [];
        const tips = items.map((i) => i.tip);
        const rods = items.map((i) => [i.o, i.tip]);
        const segs = [...rods, ...extra.map((e) => [e[0], e[1]])];
        const hits = (box: number[]) => {
          if (box[0] < 70 || box[2] > 1350 || box[1] < 215 || box[3] > 628) return true;
          for (const q of placedBoxes) if (!(box[2] < q[0] || box[0] > q[2] || box[3] < q[1] || box[1] > q[3])) return true;
          for (const t of tips) if (t[0] > box[0] - 7 && t[0] < box[2] + 7 && t[1] > box[1] - 7 && t[1] < box[3] + 7) return true;
          for (const [s0, s1] of segs) {
            const L = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]), n = Math.ceil(L / 5);
            for (let i = 0; i <= n; i++) {
              const x = s0[0] + ((s1[0] - s0[0]) * i) / n, y = s0[1] + ((s1[1] - s0[1]) * i) / n;
              if (x > box[0] - 2 && x < box[2] + 2 && y > box[1] - 2 && y < box[3] + 2) return true;
            }
          }
          if (ringR) {
            const c = items[0].o;
            for (let d = 0; d < 360; d += 4) {
              const x = c[0] + ringR * Math.cos((d * Math.PI) / 180), y = c[1] - ringR * Math.sin((d * Math.PI) / 180);
              if (x > box[0] - 2 && x < box[2] + 2 && y > box[1] - 2 && y < box[3] + 2) return true;
            }
          }
          return false;
        };
        for (const it of items) {
          const w = measure(ctx, it.text, { size, italic: true, weight: 400 }).tw;
          const phi0 = Math.atan2(it.tip[1] - it.o[1], it.tip[0] - it.o[0]);
          let chosen: Label | null = null, box: number[] = [];
          const tries: [number, number][] = [];
          for (const r of [13, 26, 42]) for (const dphi of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, Math.PI]) tries.push([r, dphi]);
          for (const strict of [true, false]) {
          if (chosen) break;
          for (const [r, dphi] of tries) {
            const phi = phi0 + dphi, ax = it.tip[0] + r * Math.cos(phi), ay = it.tip[1] + r * Math.sin(phi);
            const cx = Math.cos(phi), sy = Math.sin(phi);
            const align: Label["align"] = cx > 0.35 ? "left" : cx < -0.35 ? "right" : "center";
            const base = sy > 0.35 ? ay + size * 0.7 : sy < -0.35 ? ay : ay + size * 0.3;
            const x0 = align === "left" ? ax : align === "right" ? ax - w : ax - w / 2;
            const b = [x0 - 2, base - size * 0.82, x0 + w + 2, base + size * 0.25];
            const clash = strict ? hits(b) : b[0] < 70 || b[2] > 1350 || placedBoxes.some((q) => !(b[2] < q[0] || b[0] > q[2] || b[3] < q[1] || b[1] > q[3]));
            if (!clash) { chosen = { text: it.text, x: ax, y: base, align, size, weight: 400 }; box = b; break; }
          }
          }
          if (!chosen) {
            const ax = it.tip[0] + 13, x0 = ax;
            chosen = { text: it.text, x: ax, y: it.tip[1] + 6, align: "left", size, weight: 400 };
            box = [x0, it.tip[1] - size * 0.8, x0 + w, it.tip[1] + size * 0.3];
          }
          placedBoxes.push(box);
          out.push(chosen);
        }
        return out;
      };

      // the leader runs from the angle arc at O to the rim of the roundel
      const leaderEnds = (geo: Geo): [Pt, Pt] => {
        const O: Pt = geo.mode === "arrow" ? [O2[0], O2[1]] : [OW[0], OW[1]];
        const phiB = Math.atan2(geo.b[1], geo.b[0]), phiA = Math.atan2(geo.a[1], geo.a[0]);
        let d = phiA - phiB; while (d > Math.PI) d -= 2 * Math.PI; while (d <= -Math.PI) d += 2 * Math.PI;
        const mid = phiB + d / 2, r0 = geo.mode === "arrow" ? 58 : 40;
        if (geo.mode !== "arrow") {
          const tip: Pt = [O[0] + geo.a[0] * SW, O[1] - geo.a[1] * SW];
          const dx = ROUNDEL[0] - tip[0], dy = ROUNDEL[1] - tip[1], dl = Math.hypot(dx, dy) || 1;
          return [tip, [ROUNDEL[0] - (dx / dl) * (ROUNDEL[2] + 1), ROUNDEL[1] - (dy / dl) * (ROUNDEL[2] + 1)]];
        }
        const from: Pt = geo.angle > 3 ? [O[0] + r0 * Math.cos(mid), O[1] - r0 * Math.sin(mid)] : [O[0] + r0, O[1]];
        const dx = ROUNDEL[0] - from[0], dy = ROUNDEL[1] - from[1], dl = Math.hypot(dx, dy) || 1;
        return [from, [ROUNDEL[0] - (dx / dl) * (ROUNDEL[2] + 1), ROUNDEL[1] - (dy / dl) * (ROUNDEL[2] + 1)]];
      };

      const build = (ctx: CanvasRenderingContext2D, geo: Geo, fine: boolean): Dyn => {
        const ink = new B.Ink();
        const labels: Label[] = [];
        const pos: Poly[] = [], neg: Poly[] = [];
        const strip: Dyn["strip"] = [];
        const { a, b } = geo;
        const addRect = (poly: Poly, negative: boolean) => (negative ? neg : pos).push(poly);

        // ---- Fig. 1: a and b on the grid, and the two component pieces end to end
        {
          const A: Pt = g1(a[0], a[1]), Bp: Pt = g1(b[0], b[1]), O: Pt = g1(0, 0);
          ink.group("ol");
          arrowInk(ink, O, A, 3.2);
          arrowInk(ink, O, Bp, 2.4);
          const lab = (text: string, tip: Pt, side: number) => {
            const dx = tip[0] - O[0], dy = tip[1] - O[1], L = Math.hypot(dx, dy) || 1;
            // off the tip along the direction, and to one side of the line so a and b never meet
            const ax = tip[0] + (dx / L) * 11 + (dy / L) * 11 * side, ay = tip[1] + (dy / L) * 11 - (dx / L) * 11 * side;
            const w = measure(ctx, text, { size: 20, italic: true, weight: 500, font: GARAMOND }).tw;
            const align: Label["align"] = ax < tip[0] - 2 ? "right" : "left";
            const gx0 = g1(FIG1.gx[0], 0)[0] + 5, gx1 = g1(FIG1.gx[1], 0)[0] - 5, gy0 = g1(0, FIG1.gy[1])[1] + 18, gy1 = g1(0, FIG1.gy[0])[1] - 5;
            const base = Math.max(gy0, Math.min(gy1, ay + (ay > tip[1] + 3 ? 13 : 3)));
            const x0 = align === "right" ? ax - w : ax;
            const sx = Math.max(gx0, Math.min(gx1 - w, x0));
            labels.push({ text, x: sx, y: base, align: "left", size: 20, weight: 500 });
          };
          const cr = a[0] * b[1] - a[1] * b[0] >= 0 ? -1 : 1; // b counter-clockwise of a: a's label goes clockwise-side
          lab(geo.mode === "arrow" ? "a" : "query", A, geo.mode === "arrow" ? 0 : cr);
          lab(geo.mode === "arrow" ? "b" : geo.bName, Bp, geo.mode === "arrow" ? 0 : -cr);
          let cum = STRIP.x;
          [a[0] * b[0], a[1] * b[1]].forEach((prod, i) => {
            const w = prod * STRIP.k;
            if (Math.abs(w) >= 2) {
              const poly = rectPoly(cum, STRIP.y, cum + w, STRIP.y + STRIP.h);
              inkRect(ink, poly, w < 0, fine, 20 + i, 4.5, 1.3);
              addRect(poly, w < 0);
              strip.push({ x: cum + w / 2, w: Math.abs(w), text: i ? "a₂b₂" : "a₁b₁" });
            }
            cum += w;
          });
        }

        // ---- Fig. 3's needle and the sector it sweeps
        {
          const th = geo.angle * (Math.PI / 180), c: Pt = [DIAL.c[0], DIAL.c[1]], R = DIAL.r;
          ink.group("h");
          if (geo.angle > 3) B.hatch(ink, [[c, ...arcPts(c, R - 22, 0, th)]], { angle: -0.7, spacing: fine ? 5 : 9, tone: () => 0.5, thr: 0.1, wMax: 1.1, wMin: 0.4, taper: 4, seed: 5 });
          ink.group("ol");
          B.stroke(ink, [c, [c[0] + (R - 8) * Math.cos(th), c[1] - (R - 8) * Math.sin(th)]], 3.4, { taper: 10 });
        }

        if (geo.mode === "arrow") {
          const O: Pt = [O2[0], O2[1]];
          const tip: Pt = [O[0] + a[0] * S2, O[1] - a[1] * S2];
          const sh = a[0]; // the shadow on the rod, signed (the rod is a unit vector times 2)
          const foot: Pt = [O[0] + sh * S2, O[1]];
          ink.group("ol");
          // the line of the rod, carried on past both ends as a dashed hairline
          dashed(ink, [O[0] - 230, O[1]], [O[0] - 8, O[1]], 0.7);
          dashed(ink, [O[0] + ROD[0] * S2 + 8, O[1]], [O[0] + 500, O[1]], 0.7);
          // the rod: a ruled bar with a tick each half unit
          B.stroke(ink, [[O[0], O[1]], [O[0] + ROD[0] * S2, O[1]]], 1.8, { taper: 3, swell: false });
          B.stroke(ink, [[O[0], O[1] - 9], [O[0] + ROD[0] * S2, O[1] - 9]], 1.0, { taper: 3, swell: false });
          for (let k = 0; k <= 4; k++) {
            const x = O[0] + (k * S2) / 2;
            B.stroke(ink, [[x, O[1]], [x, O[1] - (k % 2 ? 9 : 16)]], 1.1, { taper: 2, swell: false });
          }
          // the shadow, cut heavy on the line
          if (Math.abs(sh) * S2 > 3) {
            B.stroke(ink, [O, foot], 5.6, { taper: 18 });
            // the plumb from a's tip, and the right angle at its foot
            if (Math.abs(a[1]) * S2 > 6) {
              B.stroke(ink, [tip, foot], 0.9, { taper: 3, swell: false });
              const hx = sh > 0 ? -1 : 1, vy = a[1] > 0 ? -1 : 1, q = 11;
              B.stroke(ink, [[foot[0] + hx * q, foot[1]], [foot[0] + hx * q, foot[1] + vy * q], [foot[0], foot[1] + vy * q]], 0.9, { taper: 2, swell: false });
            }
          }
          // the angle arc at O
          const th = geo.angle * (Math.PI / 180);
          if (geo.angle > 3) B.stroke(ink, arcPts(O, 58, 0, th), 1.3, { taper: 6 });
          arrowInk(ink, O, tip, 4.6);
          // the ink: width = the shadow, height = |b|, so its area is a · b
          if (Math.abs(sh) * S2 > 2) {
            const poly = rectPoly(O[0], O[1], O[0] + sh * S2, O[1] + ROD[0] * S2);
            inkRect(ink, poly, sh < 0, fine, 11);
            addRect(poly, sh < 0);
          }
          // labels
          labels.push({ text: "b", x: O[0] + ROD[0] * S2 + 10, y: O[1] - 12, align: "left", size: 22, weight: 500 });
          const ux = a[0] / (geo.len || 1), uy = a[1] / (geo.len || 1);
          labels.push({ text: "a", x: tip[0] + ux * 16, y: tip[1] - uy * 16 + (uy < -0.2 ? 14 : 4), align: ux < -0.3 ? "right" : "left", size: 24, weight: 500 });
        } else {
          const O: Pt = [OW[0], OW[1]];
          const unit = geo.mode === "cosine";
          const tipOf = (v: Vec2): Pt => {
            const n = Math.hypot(v[0], v[1]) || 1, k = unit ? 1.5 / n : 1;
            return [O[0] + v[0] * k * SW, O[1] - v[1] * k * SW];
          };
          const ranked = geo.mode === "words" ? geo.byDot : geo.byCos;
          const top3 = new Set(ranked.slice(0, 3).map((w) => w.word));
          ink.group("ol");
          if (unit) {
            // the unit circle, as a dashed hairline
            const R = 1.5 * SW;
            for (let d = 0; d < 360; d += 12) B.stroke(ink, arcPts(O, R, (d * Math.PI) / 180, ((d + 7) * Math.PI) / 180), 0.7, { taper: 2, swell: false });
          }
          const items: { text: string; tip: Pt; o: Pt }[] = [];
          for (const w of words) {
            const tp = tipOf(w.vector);
            B.stroke(ink, [O, tp], top3.has(w.word) ? 3.6 : 2.3, { taper: 8 });
            ink.dot(tp[0], tp[1], 2.6);
            items.push({ text: w.word, tip: tp, o: O });
          }
          const aTip: Pt = [O[0] + a[0] * SW, O[1] - a[1] * SW];
          arrowInk(ink, O, aTip, 5.4);
          items.push({ text: "query", tip: aTip, o: O });
          const th = geo.angle * (Math.PI / 180);
          if (geo.angle > 3) {
            const phi = Math.atan2(b[1], b[0]), phiA = Math.atan2(a[1], a[0]);
            let d = phiA - phi; while (d > Math.PI) d -= 2 * Math.PI; while (d <= -Math.PI) d += 2 * Math.PI;
            B.stroke(ink, arcPts(O, 40, phi, phi + (Math.abs(d) < 1e-9 ? th : d)), 1.3, { taper: 6 });
          }
          for (const l of labelsFor(measureCtx, items, [leaderEnds(geo)], 19, unit ? 1.5 * SW : 0)) labels.push(l);
          // the ledger: one hatched bar per word, sorted, the top three washed
          ink.group("ol");
          B.stroke(ink, [[LEDGER.zero, LEDGER.y0 - 12], [LEDGER.zero, LEDGER.y0 + 9 * LEDGER.row + 12]], 0.9, { taper: 6, swell: false });
          const dotRank = new Map(geo.byDot.map((w, i) => [w.word, i + 1]));
          ranked.forEach((w, i) => {
            const y = LEDGER.y0 + i * LEDGER.row, v = geo.mode === "words" ? w.dot * LEDGER.dotK : w.cosine * LEDGER.cosK;
            if (Math.abs(v) > 2) {
              const poly = rectPoly(LEDGER.zero, y - LEDGER.half, LEDGER.zero + v, y + LEDGER.half);
              inkRect(ink, poly, v < 0, fine, 30 + i, 3.2, 1.1);
              if (i < 3 && v > 0) pos.push(poly);
              else if (v < 0) neg.push(poly);
            }
            labels.push({ text: w.word, x: LEDGER.labelX, y: y + 6, align: "right", size: 19, weight: i < 3 ? 600 : 400 });
            const value = geo.mode === "words" ? num(w.dot) : num(w.cosine);
            labels.push({ text: value, x: LEDGER.zero + Math.max(v, 0) + 9, y: y + 5, align: "left", size: 15, weight: 500 });
            if (geo.mode === "cosine") labels.push({ text: `was ${ordinal(dotRank.get(w.word) ?? 0)} by dot`, x: LEDGER.rankX, y: y + 5, align: "left", size: 16, weight: 400 });
          });
        }

        ink.schedule("ol", 0, CUT_S * 0.55, { conc: 7 });
        ink.schedule("h", CUT_S * 0.4, CUT_S, { conc: 40 });
        if (!fine) { ink.instant("ol"); ink.instant("h"); }
        ink.build();
        return { ink, labels, pos, neg, strip };
      };
      const measureCtx = document.createElement("canvas").getContext("2d") as CanvasRenderingContext2D;

      const washFor = (dyn: Dyn): any => {
        const w: any = new Wash({ scale: 1.2 });
        const add = (poly: Poly, color: string, alpha: number, seed: number) => {
          const path = new Path2D();
          poly.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
          path.closePath();
          w.add({ path, polys: [poly], color, alpha, origin: poly[0], t0: 0, dur: 1.0, seed, spill: 2.5, backruns: 0, pool: 0.4 });
        };
        dyn.pos.forEach((p, i) => add(p, PIGMENT["linear-algebra"], WASH_ALPHA, 3 + i));
        dyn.neg.forEach((p, i) => add(p, PIGMENT.blueGrey, WASH_NEG, 9 + i));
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
          const p = pull.value as number;
          const moving = pull.dragging || Math.abs(p - (pull.target as number)) > 0.002;
          const geo = geoAt(p, turns);
          let busy = t < 6;
          turnsEl.hidden = geo.mode === "arrow";
          const stNow = host.step;

          // ---- the teaching checks: the pure checkMet decides; the loop only feeds it
          const station = stationOf(p);
          if (geo.mode === "words" && !moving && station === 4) leadersSeen = noteLeader(leadersSeen, geo.byDot[0].word);
          const a15 = polar(30, 1);
          const cosI = a15[0];
          if (geo.mode === "arrow" && !moving && stNow === 1 && Math.abs(geo.a[0]) < NO_SHADOW && !edgeLogged) { edgeLogged = true; log("edge on: no shadow, no ink"); }
          if (Math.abs(geo.a[0]) > 0.3) edgeLogged = false;
          const topDot = geo.mode === "cosine" ? rankByDot(geo.a)[0].word : geo.byDot[0]?.word ?? "";
          const topCos = geo.mode === "cosine" ? geo.byCos[0].word : geo.byCos[0]?.word ?? "";
          if (!metNow && checkMet({ step: stNow, value: p, dragging: moving, cos: geo.cos, dot: geo.dot, len: geo.len, cosI, leadersSeen, topCos, topDot })) {
            metNow = true;
            setMet(true);
            log(MET_NOTE[stNow]);
          }

          // ---- ink: the border and the lettering
          const k = (a: number, b: number) => (reduced ? 1 : clamp01((t - a) / b));
          border.draw(ctx);
          const [px0, , px1] = (L.plate ?? [0, 0, 1920, 1080]) as number[];
          engraveText(ctx, "PART II · LINEAR ALGEBRA", px0 + 48, 98, { size: 22, weight: 600, track: 0.16, align: "left", p: k(0.2, 1.4) });
          engraveText(ctx, "PL. VI.", px1 - 48, 100, { size: 30, weight: 600, track: 0.1, align: "right", p: k(0.2, 1) });
          engraveText(ctx, "THE DOT PRODUCT.", 960, 150, { size: 50, weight: 600, track: 0.12, p: k(0.4, 2.2) });
          engraveText(ctx, "How can one number say how alike two arrows are?", 960, 192, { size: 26, italic: true, weight: 400, p: k(2.0, 1.4) });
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
            washT = reduced ? 10 : dt0 - CUT_S * 0.7;
          }
          // the wash is laid under the ink once the burin has done
          if (washT >= 0 && fineState) {
            fineState.wash.draw(ctx, washT);
            if (washT < 1.2) busy = true;
          }
          const dp = moving || reduced ? 1 : clamp01((t - cutT0 - CUT_S * 0.5) / 0.7);
          const fig1p = k(3.0, 1.2);
          grid.draw(ctx, reduced ? Infinity : t);

          // ---- the written parts of the figures
          for (const l of dyn.labels) engraveText(ctx, l.text, l.x, l.y, { size: l.size, italic: true, weight: l.weight, align: l.align, p: dp * k(3.0, 0.4), font: GARAMOND });

          // Fig. 1: the strip's pieces, the sum, the caption
          for (const s of dyn.strip) if (s.w > 34) mathText(ctx, [[s.text, true]], s.x, STRIP.y - 9, 19, { p: dp });
          mathText(ctx, [["a₁b₁ + a₂b₂", true], [` = ${num(geo.dot)}`, false]], 290, 646, 27, { p: fig1p });
          lab("FIG. 1 · BY COMPONENTS", 290, 694, 17, 3.0);
          note(geo.mode === "arrow" ? "b has no second component here" : "the query and its top word", 290, 722, 20, 3.2);

          // Fig. 2
          if (geo.mode === "arrow") {
            mathText(ctx, [["a · b", true], [` = ${num(geo.dot)}`, false]], Math.max(800, Math.min(1120, O2[0] + (geo.a[0] * S2) / 2)), O2[1] + ROD[0] * S2 + 48, 31, { p: fig1p });
            lab("FIG. 2 · THE SHADOW", 940, 928, 17, 3.2);
          } else {
            lab(geo.mode === "words" ? "THE LEDGER · BY DOT PRODUCT" : "THE LEDGER · BY COSINE", LEDGER.zero, LEDGER.y0 - 28, 15, 3.2, { p: dp });
            lab(geo.mode === "words" ? "FIG. 2 · THE WORDS" : "FIG. 2 · THE WORDS, SET TO UNIT LENGTH", LEDGER.zero, 928, 17, 3.2);
          }

          // Fig. 3: the dial, the needle's reading, the leader
          const [rcx, rcy, rr] = ROUNDEL;
          dialInk.draw(ctx, reduced ? Infinity : t);
          const dc = DIAL.c, R = DIAL.r;
          const dlab = (s: string, d: number, off: number, below = false) => {
            const a = d * (Math.PI / 180);
            engraveText(ctx, s, dc[0] + (R + off) * Math.cos(a), below ? dc[1] + 26 : dc[1] - (R + off) * Math.sin(a) + (d === 90 ? 0 : 8), { size: 20, weight: 500, font: GARAMOND, p: k(4.0, 1), italic: false });
          };
          dlab("1", 0, 6, true);
          dlab("½", 60, 24);
          dlab("0", 90, 14);
          dlab("−½", 120, 28);
          dlab("−1", 180, 6, true);
          mathText(ctx, [["cos θ", true], [` = ${num(geo.cos)}`, false]], rcx, rcy + rr + 78, 31, { p: fig1p });
          lab("FIG. 3 · THE ANGLE", rcx, rcy + rr + 42, 17, 3.8);
          const nl = wrapLines(ctx, geo.mode === "arrow" ? "The needle turns with the angle, not with the length." : "The needle reads the angle between the query and the leading word.", 380, { size: 20, italic: true, weight: 400 });
          nl.forEach((s: string, i: number) => note(s, rcx, rcy + rr + 118 + i * 25, 20, 4.0 + i * 0.4));
          const [lf, lt] = leaderEnds(geo);
          leader(ctx, lf, lt, { p: k(3.6, 1.2), w: 1.0 });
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
            engraveText(ctx, `${ROM[i]} · ${NAMES[i]}`, x, 1004, { size: 17, italic: true, weight: on ? 700 : 400, p: pr, alpha: a });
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
