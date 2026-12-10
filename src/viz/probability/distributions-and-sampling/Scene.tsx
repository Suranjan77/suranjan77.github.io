"use client";

/**
 * Drawing from a distribution — PL. I (docs/plates/part-1-probability.md).
 *
 * The CDF is a chute. A vertical u rule at the left holds the uniform draws,
 * evenly spaced: every height between 0 and 1 is as likely as any other. A grain
 * takes a hairline across to the engraved ramp F(x) at its own height, then drops
 * straight to the floor, where it stacks into a stipple pile — one column per bin.
 * Where the ramp is steep many u-heights map into one narrow stretch of x, so the
 * grains crowd there and the pile IS the density. Fig. 1 cuts the ramp alone with
 * a slope triangle at its steepest point and writes p(x) = F′(x) beneath it;
 * Fig. 3 magnifies five equally spaced u-lines meeting the ramp where it is steep
 * and where it is flat: equal drops, unequal landings.
 *
 * The pull's six stations are the lesson's six observations:
 *   0. I    the rule: the grains sit evenly on the u rule; nothing has fallen.
 *   1. II   falling: the mark IS the fall — pulling I → II lets the grains drop.
 *   2. III  the pile: at n = 2,000 the true density is cut over the pile and the
 *           pile is washed with the track pigment.
 *   3. IV   exponential: burnished and re-cut with a ramp steep at the left.
 *   4. V    two humps: re-cut with a mixture whose ramp is flat between the humps.
 *   5. VI   steep is dense: Fig. 3 is cut and labelled.
 *
 * Between I and II the mark is the fall itself, so `fallen` is read off the mark
 * every frame and the pile thickens rather than filling from one side: the grains
 * drawn are a stratified subsequence of the 2,000, so even a thin pile already
 * spans the whole window. At IV and V the figure is burnished — the wash goes out
 * with the old ramp — and the burin re-cuts it left to right.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useMemo, useState } from "react";
import { findLesson } from "@/content/curriculum";
import { useLesson } from "@/features/lesson/context";
import PlateStage, { type PlateHost, type PlateScene } from "@/viz/plate/PlateStage";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { PAL } from "@/viz/plate/engine/plate.js";
import { B, Wash, engraveText, borderInk, roundelFrame, leader, wrapLines } from "@/viz/plate/engine/index.js";
import { checkMet } from "./checks";
import { BIN_COUNT, PILE_N, ROUNDUL_US, STATIONS, WINDOW, binIndex, binWidth, distributions, pileCounts, type Distribution } from "./model";

const LABEL = "Drawing from a distribution: drag the mark along the ruler to drop the grains from the u rule through the ramp's chute into the stipple pile";

// ---------- the plate's layout (landscape world, 1920 × 1080; desktop first) ----------
const RULE_X = 618; // the u rule: u = 0 on the floor, u = 1 at RAMP_TOP
const X_LO = 690, X_HI = 1330; // the chute's x axis: WINDOW[0] .. WINDOW[1]
const FLOOR_Y = 796; // where the grains land
const RAMP_TOP = 384; // the ramp's top: cdf = 1
const PILE_MAX_H = 200; // the tallest pile column, per distribution
const GRAIN_R = 1.0;
const RULE_GRAINS = 100; // the u rule's grains; 2,000 over 412 px would merge into a bar
const PER_ROW = 5; // stipple dots side by side in one row of a column
const DOT_GAP = 2.7;
const LAST_PATHS = 12; // the last grains to keep their hairline paths
const FIG1 = { x0: 172, x1: 498, floor: 592, top: 392 };
const ROUNDEL = [1588, 474, 176] as const;
const RULER = { x0: 560, x1: 1360, y: 968 };
const NAMES = ["the rule", "falling", "the pile", "exponential", "two humps", "steep is dense"];
const ROM = ["I", "II", "III", "IV", "V", "VI"];
const WASH_ALPHA = 0.3;
const CUT_IN = 2.6; // seconds for the burin's first cut of the chute
const CUT_S = 0.9; // seconds to re-cut it after a burnish
const FALL_DUR = 2.4; // seconds the grains take to fall once the mark rests on II
const SEED = 17;

const MET_NOTE = [
  "Every height on the rule is as likely as any other: the grains are evenly spaced, and none has fallen.",
  "The grains crowd where the ramp F(x) is steep: many u-heights map into one narrow stretch of x.",
  "The washed stipple pile follows the cut density curve column by column: the pile is the density, drawn by falling.",
  "On the exponential ramp the steep part is at the left, so the grains crowd at the left and the pile thins away to the right.",
  "Between the two humps the ramp is flat, so few grains land there: the pile leaves a thin gap under the flat stretch.",
  "Equal drops in u become unequal landings in x: the crowd of landings is the density.",
];

/** Which ramp the chute is cut with: I–III the normal, IV the exponential, V–VI the mixture. */
const distAt = (st: number): Distribution => (st <= 2 ? distributions.normal : st === 3 ? distributions.exponential : distributions.bimodal);
const stationOf = (p: number) => Math.max(0, Math.min(STATIONS - 1, Math.round(p * (STATIONS - 1))));
const xOf = (x: number) => X_LO + ((x - WINDOW[0]) / (WINDOW[1] - WINDOW[0])) * (X_HI - X_LO);
const uOf = (u: number) => FLOOR_Y - u * (FLOOR_Y - RAMP_TOP);

interface Pile {
  /** The full pile's column counts, one per bin. */
  counts: number[];
  /** Vertical spacing of one stipple row: the tallest column is exactly PILE_MAX_H. */
  rowStep: number;
  /** Where each of the PILE_N grains lands, by its u on the rule. */
  land: Float64Array;
  /** The peak bin's own density, so the cut curve and the pile share one scale. */
  fPeak: number;
}

const pileCache = new Map<string, Pile>();
const pileOf = (d: Distribution): Pile => {
  const hit = pileCache.get(d.id);
  if (hit) return hit;
  const land = new Float64Array(PILE_N);
  for (let i = 0; i < PILE_N; i++) land[i] = d.quantile((i + 0.5) / PILE_N);
  const counts = pileCounts(Array.from(land));
  let maxFull = 0;
  for (const c of counts) maxFull = Math.max(maxFull, c);
  // One row per PER_ROW grains, and the tallest column is PILE_MAX_H tall: a partial
  // pile is then a shorter column that grows with the mark, never a bar filling from
  // one side. The scale is per distribution, so IV's crowd is comparable with III's.
  const rowStep = PILE_MAX_H / Math.max(1, Math.ceil(maxFull / PER_ROW));
  const pile: Pile = { counts, rowStep, land, fPeak: Math.max(1e-9, maxFull / (binWidth() * PILE_N)) };
  pileCache.set(d.id, pile);
  return pile;
};

/** The ramp's steepest point: where the density peaks, so where the grains crowd. */
const steepest = (d: Distribution) => {
  let xStar = WINDOW[0], best = -1;
  for (let i = 0; i <= 400; i++) {
    const xa = WINDOW[0] + ((WINDOW[1] - WINDOW[0]) * i) / 400;
    const f = d.pdf(xa);
    if (f > best) { best = f; xStar = xa; }
  }
  return { xStar, best };
};

export default function DistributionsScene() {
  const { report } = useLesson();
  const lesson = useMemo(() => findLesson("distributions-and-sampling"), []);
  const steps = useMemo(() => lesson?.steps ?? [], [lesson]);
  const question = lesson?.question ?? "What does it mean to draw a number from a distribution?";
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

      // ---------- the teaching checks: the pure checkMet decides ----------
      let metNow = false;
      let lastIdx = -1;
      host.onStep((idx: number) => {
        if (idx === lastIdx) return;
        lastIdx = idx;
        metNow = false;
        setMet(false);
        setNotes([]);
      });

      // ---------- the pull runs along the ruler ----------
      pull.setPath((p: number) => [RULER.x0 + p * (RULER.x1 - RULER.x0), RULER.y]);

      // ---------- the engraved furniture: the border, and the lesson's equations ----------
      let border = new B.Ink();
      const cutBorder = (L: any) => {
        const [px, py, px1, py1] = (L.plate ?? [0, 0, 1920, 1080]) as number[];
        border = new B.Ink();
        borderInk(border, [px + 18, py + 18, px1 - 18, py1 - 18]);
        border.instant("main");
        border.build();
      };
      cutBorder(sheet.layout);
      host.legend([110, 800, 390, 215]);

      // ---------- what the chute is cut with, and when the burin re-cuts it ----------
      let figKey = "", cutT0 = -1e9, cutDur = CUT_IN;
      let washW: any = null, washKey = "", washT0 = 0, roundelT0 = -1;
      // ---------- the fall: triggered by the mark resting on II, not by its position ----------
      let lastSt = -1, fallT0 = -1e9, fallRun = false;
      host.ready();

      return {
        build(layout: any) {
          cutBorder(layout);
        },
        draw(ctx: CanvasRenderingContext2D, t: number, L: any, dt = 0.016) {
          void dt;
          const reduced = sheet.reduced || sheet.still;
          const p = pull.value as number;
          const st = stationOf(p);
          const k = (a: number, b: number) => (reduced ? 1 : Math.max(0, Math.min(1, (t - a) / b)));
          let busy = t < 6;

          // ---- the fall: resting on II releases the grains, and they drop from 0 to 2,000.
          // Back at I the pile is burnished away, so the next pull I → II falls again.
          if (st !== lastSt) {
            lastSt = st;
            if (st === 0) fallRun = false;
            else if (!fallRun) { fallT0 = t; fallRun = true; }
          }
          const fallU = !fallRun ? 0 : reduced ? 1 : Math.max(0, Math.min(1, (t - fallT0) / FALL_DUR));
          const fallen = fallRun ? Math.round(PILE_N * fallU) : 0;
          if (fallRun && fallU < 1) busy = true;

          // ---- which ramp, and is this a new figure the burin must re-cut?
          const d = distAt(st);
          if (d.id !== figKey) {
            const first = figKey === "";
            figKey = d.id;
            cutT0 = reduced ? -1e4 : t + (first ? 1.4 : 0);
            cutDur = first ? CUT_IN : CUT_S;
            washW = null; // burnished: the wash went out with the old ramp
            roundelT0 = -1;
          }
          const cut = Math.max(0, Math.min(1, (t - cutT0) / cutDur));
          if (cut < 1) busy = true;
          // the burin cuts left to right, starting at the u rule
          const cutFront = RULE_X - 40 + cut * (X_HI + 40 - (RULE_X - 40));

          // ---- the mark IS the fall: between I and II the grains drop as it travels
          const e = pileOf(d);
          const { xStar } = steepest(d);

          if (!metNow && checkMet({ step: host.step, value: p, dragging: pull.dragging, fallen })) {
            metNow = true;
            setMet(true);
            log(MET_NOTE[host.step]);
          }

          // ---- ink: the border and the lettering
          border.draw(ctx);
          const [px0, , px1] = (L.plate ?? [0, 0, 1920, 1080]) as number[];
          engraveText(ctx, "PART I · PROBABILITY", px0 + 48, 98, { size: 22, weight: 600, track: 0.16, align: "left", p: k(0.2, 1.4) });
          engraveText(ctx, "PL. I.", px1 - 48, 100, { size: 30, weight: 600, track: 0.1, align: "right", p: k(0.2, 1) });
          engraveText(ctx, "DRAWING FROM A DISTRIBUTION.", 960, 150, { size: 50, weight: 600, track: 0.12, p: k(0.4, 2.2) });
          engraveText(ctx, question, 960, 192, { size: 26, italic: true, weight: 400, p: k(2.0, 1.4) });

          // ---- Fig. 1: the ramp alone, with a slope triangle at its steepest point
          const fig1 = k(2.6, 1.2);
          if (fig1 > 0) {
            const fx = (x: number) => FIG1.x0 + ((x - WINDOW[0]) / (WINDOW[1] - WINDOW[0])) * (FIG1.x1 - FIG1.x0);
            const fy = (f: number) => FIG1.floor - f * (FIG1.floor - FIG1.top);
            ctx.save();
            ctx.globalAlpha = fig1;
            ctx.strokeStyle = PAL.ink;
            ctx.lineCap = "butt";
            ctx.lineWidth = 0.8;
            ctx.beginPath(); ctx.moveTo(FIG1.x0, FIG1.floor); ctx.lineTo(FIG1.x1, FIG1.floor); ctx.stroke();
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            for (let i = 0; i <= 160; i++) {
              const xa = WINDOW[0] + ((WINDOW[1] - WINDOW[0]) * i) / 160;
              if (i) ctx.lineTo(fx(xa), fy(d.cdf(xa))); else ctx.moveTo(fx(xa), fy(d.cdf(xa)));
            }
            ctx.stroke();
            // the triangle: a run of 34 px along x, and the tangent's own rise over it
            const sx = fx(xStar), sy = fy(d.cdf(xStar));
            const run = 34;
            const rise = Math.min(70, (run * (e.fPeak * (FIG1.floor - FIG1.top))) / ((FIG1.x1 - FIG1.x0) / (WINDOW[1] - WINDOW[0])));
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + run, sy); ctx.lineTo(sx + run, sy - rise); ctx.stroke();
            ctx.restore();
            engraveText(ctx, "FIG. 1 · SLOPE IS DENSITY", (FIG1.x0 + FIG1.x1) / 2, 632, { size: 17, weight: 600, track: 0.14, p: k(3.0, 1.2) });
            engraveText(ctx, "p(x) = F′(x)", (FIG1.x0 + FIG1.x1) / 2, 668, { size: 30, weight: 500, p: k(3.2, 1.2) });
          }

          // ---- Fig. 2: the wash under the ink, then the chute cut left to right
          if (st >= 2) {
            if (!washW || washKey !== d.id) {
              washW = new Wash({ scale: 1.2 });
              washKey = d.id;
              washT0 = t;
              // the staircase envelope of the FULL pile: one point pair per bin,
              // dipping to the floor where a bin is empty
              const pts: number[][] = [[X_LO - 24, FLOOR_Y]];
              for (let b = 0; b < BIN_COUNT; b++) {
                const bx = X_LO + b * binWidth();
                const h = Math.ceil(e.counts[b] / PER_ROW) * e.rowStep;
                pts.push([bx, FLOOR_Y - h], [bx + binWidth(), FLOOR_Y - h]);
              }
              pts.push([X_HI + 24, FLOOR_Y]);
              const path = new Path2D();
              pts.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
              path.closePath();
              washW.add({ path, polys: [pts], color: PIGMENT.probability, alpha: WASH_ALPHA, origin: [(X_LO + X_HI) / 2, FLOOR_Y - PILE_MAX_H / 2], t0: 0, dur: 1.6, seed: 4, spill: 2.5, backruns: 0, pool: 0.4 });
            }
            const wt = reduced ? 10 : t - washT0;
            washW.draw(ctx, wt);
            if (wt < 1.7) busy = true;
          }

          // the x axis and its ticks, cut with the sweep
          {
            const axEnd = Math.min(cutFront, X_HI + 40);
            if (axEnd > X_LO - 40) {
              ctx.save();
              ctx.strokeStyle = PAL.ink;
              ctx.lineCap = "butt";
              ctx.lineWidth = 1.4;
              ctx.beginPath(); ctx.moveTo(X_LO - 40, FLOOR_Y); ctx.lineTo(axEnd, FLOOR_Y); ctx.stroke();
              ctx.lineWidth = 0.7;
              ctx.beginPath(); ctx.moveTo(X_LO - 40, FLOOR_Y + 5); ctx.lineTo(axEnd, FLOOR_Y + 5); ctx.stroke();
              for (let n = WINDOW[0]; n <= WINDOW[1]; n++) {
                const tx = xOf(n);
                if (tx > axEnd) break;
                ctx.lineWidth = 1.2;
                ctx.beginPath(); ctx.moveTo(tx, FLOOR_Y); ctx.lineTo(tx, FLOOR_Y + 9); ctx.stroke();
                engraveText(ctx, String(n), tx, 818, { size: 18, weight: 500 });
              }
              ctx.restore();
            }
          }

          // the u rule: a rod of evenly spaced grains, because every height is as likely
          // as any other. It is cut first — the sweep starts here.
          if (cutFront >= RULE_X - 2) {
            ctx.save();
            ctx.strokeStyle = PAL.ink;
            ctx.lineCap = "butt";
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(RULE_X, FLOOR_Y); ctx.lineTo(RULE_X, RAMP_TOP); ctx.stroke();
            ctx.lineWidth = 0.7;
            ctx.beginPath(); ctx.moveTo(RULE_X - 5, FLOOR_Y); ctx.lineTo(RULE_X - 5, RAMP_TOP); ctx.stroke();
            ctx.fillStyle = PAL.ink;
            ctx.beginPath();
            for (let i = 0; i < RULE_GRAINS; i++) {
              const y = uOf((i + 0.5) / RULE_GRAINS);
              ctx.moveTo(RULE_X + GRAIN_R, y);
              ctx.arc(RULE_X, y, GRAIN_R, 0, Math.PI * 2);
            }
            ctx.fill();
            ctx.restore();
            engraveText(ctx, "u = 1", RULE_X - 12, RAMP_TOP + 6, { size: 17, italic: true, weight: 400, align: "right" });
            engraveText(ctx, "u = 0", RULE_X - 12, FLOOR_Y - 4, { size: 17, italic: true, weight: 400, align: "right" });
          }

          // the ramp F(x): a swelling stroke whose width IS the local density
          {
            ctx.save();
            ctx.strokeStyle = PAL.ink;
            ctx.lineCap = "round";
            const N = 220;
            for (let i = 0; i < N; i++) {
              const xa = WINDOW[0] + ((WINDOW[1] - WINDOW[0]) * i) / N;
              const XA = xOf(xa);
              if (XA > cutFront) break;
              ctx.lineWidth = 1.3 + 3.4 * Math.min(1, d.pdf((xa + (WINDOW[1] - WINDOW[0]) / N) / 2) / e.fPeak);
              ctx.beginPath();
              ctx.moveTo(XA, uOf(d.cdf(xa)));
              ctx.lineTo(xOf(xa + (WINDOW[1] - WINDOW[0]) / N), uOf(d.cdf(xa + (WINDOW[1] - WINDOW[0]) / N)));
              ctx.stroke();
            }
            ctx.restore();
          }

          // the stipple pile: the grains' landings, stacked in rows of PER_ROW. The
          // drawn grains are a stratified subsequence, so a thin pile still spans the
          // whole window and thickens rather than filling from one side.
          {
            const counts = new Array<number>(BIN_COUNT).fill(0);
            for (let j = 0; j < fallen; j++) counts[binIndex(landAt(e, j, fallen))] += 1;
            ctx.save();
            ctx.fillStyle = PAL.ink;
            ctx.beginPath();
            for (let b = 0; b < BIN_COUNT; b++) {
              const c = counts[b];
              if (!c) continue;
              const bx = X_LO + b * binWidth() + binWidth() / 2;
              for (let j = 0; j < c; j++) {
                const row = Math.floor(j / PER_ROW), col = j % PER_ROW;
                const x = bx + (col - (PER_ROW - 1) / 2) * DOT_GAP + (B.noise1(b * 7.3 + j * 0.31, SEED) - 0.5) * 1.6;
                if (x > cutFront) continue;
                const y = FLOOR_Y - (row + 0.5) * e.rowStep;
                ctx.moveTo(x + GRAIN_R, y);
                ctx.arc(x, y, GRAIN_R, 0, Math.PI * 2);
              }
            }
            ctx.fill();
            ctx.restore();
          }

          // the last twelve grains keep their paths: rule → across to the ramp → down
          {
            ctx.save();
            ctx.strokeStyle = PAL.ink;
            ctx.lineWidth = 0.7;
            ctx.lineCap = "round";
            for (let j = Math.max(0, fallen - LAST_PATHS); j < fallen; j++) {
              const xl = xOf(landAt(e, j, fallen));
              if (xl > cutFront) continue;
              const y = uOf(uOfIndex(e, j, fallen));
              ctx.beginPath();
              ctx.moveTo(RULE_X, y);
              ctx.lineTo(xl, y);
              ctx.lineTo(xl, FLOOR_Y);
              ctx.stroke();
            }
            ctx.restore();
          }

          // the true density cut over the pile: a hairline tracing the pile's own tops
          if (st >= 2) {
            ctx.save();
            ctx.strokeStyle = PAL.ink;
            ctx.lineWidth = 0.9;
            ctx.globalAlpha = k(3.4, 1.2);
            ctx.beginPath();
            for (let i = 0; i <= 200; i++) {
              const xa = WINDOW[0] + ((WINDOW[1] - WINDOW[0]) * i) / 200;
              const X = xOf(xa);
              if (X > cutFront) break;
              const Y = FLOOR_Y - (d.pdf(xa) / e.fPeak) * PILE_MAX_H;
              if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
            }
            ctx.stroke();
            ctx.restore();
          }

          const figNote = fallen === 0 ? "no grain has fallen" : `n = ${fallen.toLocaleString()} seeded draws`;
          engraveText(ctx, "FIG. 2 · THE CHUTE", (X_LO + X_HI) / 2, 856, { size: 17, weight: 600, track: 0.14, p: k(3.0, 1.2) });
          engraveText(ctx, figNote, (X_LO + X_HI) / 2, 882, { size: 19, italic: true, weight: 400, p: k(3.2, 1) });

          // ---- Fig. 3: equal drops, unequal landings — cut only at the last station
          const [rcx, rcy, rr] = ROUNDEL;
          if (st === STATIONS - 1) { if (roundelT0 < 0) roundelT0 = t; } else roundelT0 = -1;
          const rp = roundelT0 < 0 ? 0 : reduced ? 1 : Math.max(0, Math.min(1, (t - roundelT0) / 1.4));
          if (rp > 0 && rp < 1) busy = true;
          roundelFrame(ctx, rcx, rcy, rr, { p: k(3.4, 1.4), w: 2.8 });
          if (rp > 0) {
            const rx0 = rcx - rr * 0.74, rx1 = rcx + rr * 0.74;
            const ry0 = rcy + rr * 0.6, ry1 = rcy - rr * 0.66;
            const gx = (x: number) => rx0 + ((x - WINDOW[0]) / (WINDOW[1] - WINDOW[0])) * (rx1 - rx0);
            const gy = (u: number) => ry0 - u * (ry0 - ry1);
            ctx.save();
            ctx.beginPath();
            ctx.arc(rcx, rcy, rr - 3, 0, Math.PI * 2);
            ctx.clip();
            ctx.globalAlpha = rp;
            ctx.strokeStyle = PAL.ink;
            ctx.lineCap = "round";
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            for (let i = 0; i <= 120; i++) {
              const xa = WINDOW[0] + ((WINDOW[1] - WINDOW[0]) * i) / 120;
              if (i) ctx.lineTo(gx(xa), gy(d.cdf(xa))); else ctx.moveTo(gx(xa), gy(d.cdf(xa)));
            }
            ctx.stroke();
            ctx.lineWidth = 0.8;
            ctx.beginPath(); ctx.moveTo(rx0, ry0); ctx.lineTo(rx1, ry0); ctx.stroke();
            // five equally spaced chances in u: equal drops, unequal landings in x
            for (const u of ROUNDUL_US) {
              const Y = gy(u), X = gx(d.quantile(u));
              ctx.lineWidth = 0.7;
              ctx.beginPath(); ctx.moveTo(rx0, Y); ctx.lineTo(X, Y); ctx.lineTo(X, ry0); ctx.stroke();
              ctx.fillStyle = PAL.ink;
              ctx.beginPath(); ctx.arc(X, ry0, 2.6, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
            for (const u of ROUNDUL_US) engraveText(ctx, String(u), rx0 - 7, gy(u) + 5, { size: 15, italic: true, weight: 400, align: "right", p: rp });
            // a leader from the steepest part of the ramp to the roundel's rim
            const from = [xOf(xStar), uOf(d.cdf(xStar))];
            const dx = rcx - from[0], dy = rcy - from[1], dl = Math.hypot(dx, dy) || 1;
            leader(ctx, [from[0] + (dx / dl) * 4, from[1] + (dy / dl) * 4], [rcx - (dx / dl) * (rr + 1), rcy - (dy / dl) * (rr + 1)], { p: rp, w: 1.0 });
            engraveText(ctx, "FIG. 3 · EQUAL DROPS, UNEQUAL LANDINGS", rcx, rcy + rr + 42, { size: 17, weight: 600, track: 0.14, p: rp });
            const note = wrapLines(ctx, "Five equally spaced chances in u land at unequal gaps in x: the crowd of landings is the density.", 380, { size: 19, italic: true, weight: 400 });
            note.forEach((s: string, i: number) => engraveText(ctx, s, rcx, rcy + rr + 72 + i * 24, { size: 19, italic: true, weight: 400, p: k(4.0 + i * 0.4, 1.2) }));
          }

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
            const x = RULER.x0 + (w * i) / (STATIONS - 1), on = i === st;
            engraveText(ctx, `${ROM[i]} · ${NAMES[i]}`, x, 1004, { size: 17, italic: true, weight: on ? 700 : 400, p: pr, alpha: on ? 1 : 0.62 });
          }
          return busy;
        },
      };
    },
    [log, question],
  );

  return (
    <div className="plate-frame">
      <PlateStage mount={mount} label={LABEL} steps={steps} />
    </div>
  );
}

/**
 * Which of the PILE_N grains the j-th drawn one is: a stratified subsequence, so
 * any partial pile already spans the whole window instead of filling from one side.
 */
function landAt(e: Pile, j: number, fallen: number) {
  const i = fallen <= 1 ? 0 : Math.round((j * (PILE_N - 1)) / (fallen - 1));
  return e.land[i];
}

/** The u of the j-th drawn grain, for its hairline across to the ramp. */
function uOfIndex(e: Pile, j: number, fallen: number) {
  const i = fallen <= 1 ? 0 : Math.round((j * (PILE_N - 1)) / (fallen - 1));
  return (i + 0.5) / PILE_N;
}