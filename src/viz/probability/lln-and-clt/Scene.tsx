"use client";

/**
 * The law of averages — PL. III (docs/plates/part-1-probability.md).
 *
 * A pile of means. The top band holds the parent density, hatched under its
 * curve; the bottom band, on the same x axis, holds 1,500 grains, each the mean
 * of n draws from the parent, stacked as stipple columns. Whatever the parent,
 * as n grows the pile narrows into the same bell. Fig. 1 shows one draw of n and
 * the fulcrum under its balance point; Fig. 3 sets a measuring bar of the pile's
 * spread against σ/√n.
 *
 * The pull's six stations are the lesson's six observations:
 *   0. I    the parent: an exponential parent; no pile yet.
 *   1. II   n = 1: the pile is the parent again.
 *   2. III  n = 2: the pile softens; the corner at the left edge goes.
 *   3. IV   n = 5: nearly a bell; the normal curve N(μ, σ²/n) is cut and washed.
 *   4. V    n = 30: a narrow bell.
 *   5. VI   any parent: turn buttons choose the parent, n = 30.
 *
 * Every arrival burnishes the pile and the burin re-cuts it left to right; a new
 * parent re-cuts the top band too.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useMemo, useState } from "react";
import { findLesson } from "@/content/curriculum";
import { useLesson } from "@/features/lesson/context";
import PlateStage, { type PlateHost, type PlateScene } from "@/viz/plate/PlateStage";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { PAL } from "@/viz/plate/engine/plate.js";
import { B, Wash, engraveText, borderInk, roundelFrame, leader, wrapLines } from "@/viz/plate/engine/index.js";
import { normalPdf } from "@/viz/kit/math/stats";
import { checkMet } from "./checks";
import { PARENTS, PARENT_NAMES, PILE_N, STATIONS, meansPile, nAt, oneDraw, parentOf, sampleStats, shapePresets, type PresetId } from "./model";

const LABEL = "The law of averages: drag the mark along the ruler to pile up the means of more and more draws and watch the pile turn into a bell";

// ---------- the plate's layout (landscape world, 1920 × 1080; desktop first) ----------
const X_LO = 640, X_HI = 1320; // the shared x axis: 0 .. 1
const PARENT_FLOOR = 452, PARENT_H = 160; // the top band
const PILE_FLOOR = 790, PILE_MAX_H = 240; // the bottom band
const PILE_BINS = 80;
const PER_ROW = 3; // stipple dots side by side in one row of a column
const DOT_GAP = 2.6;
const GRAIN_R = 0.95;
const FIG1 = { x0: 170, x1: 470, y: 520 };
const ROUNDEL = [1588, 474, 176] as const;
const TURNS_AT = [1520, 845] as const;
const RULER = { x0: 560, x1: 1360, y: 968 };
const NAMES = ["the parent", "n = 1", "n = 2", "n = 5", "n = 30", "any parent"];
const ROM = ["I", "II", "III", "IV", "V", "VI"];
const WASH_ALPHA = 0.3;
const CUT_IN = 2.6; // seconds for the burin's first cut
const CUT_S = 0.9; // seconds to re-cut after a burnish
const SEED = 31;

const MET_NOTE = [
  "The exponential parent is piled against its left edge with a long tail: nothing about it looks like a bell.",
  "The mean of one draw is the draw itself, so the pile at n = 1 is the parent again.",
  "At n = 2 the corner at the left edge is gone: landing near zero needs both draws to be small.",
  "Five draws per mean already make a pile that follows the normal curve closely.",
  "At n = 30 the pile's spread matches σ/√30: averaging narrows the spread by √30.",
  "Every parent on the plate makes a bell at n = 30; only the width changes, as σ/√n.",
];

const stationOf = (p: number) => Math.max(0, Math.min(STATIONS - 1, Math.round(p * (STATIONS - 1))));
const xOf = (x: number) => X_LO + x * (X_HI - X_LO);
const BIN_W = (X_HI - X_LO) / PILE_BINS;

interface Pile {
  counts: number[];
  rowStep: number;
  sd: number;
  mean: number;
}
const pileCache = new Map<string, Pile>();
const pileOf = (id: PresetId, n: number): Pile => {
  const key = `${id}|${n}`;
  const hit = pileCache.get(key);
  if (hit) return hit;
  const means = meansPile(id, n);
  const counts = new Array<number>(PILE_BINS).fill(0);
  for (const m of means) counts[Math.max(0, Math.min(PILE_BINS - 1, Math.floor(m * PILE_BINS)))] += 1;
  const maxC = Math.max(1, ...counts);
  const s = means.length ? sampleStats(means) : { mean: NaN, sd: NaN };
  const pile = { counts, rowStep: PILE_MAX_H / Math.ceil(maxC / PER_ROW), sd: s.sd, mean: s.mean };
  pileCache.set(key, pile);
  return pile;
};

/** The parent's curve, normalised so its peak is 1. */
const parentCurve = (id: PresetId, N = 240) => {
  const f = shapePresets[id].f;
  const ys = Array.from({ length: N + 1 }, (_, i) => f(i / N));
  const peak = Math.max(1e-9, ...ys);
  return ys.map((y, i) => [xOf(i / N), PARENT_FLOOR - (y / peak) * PARENT_H] as [number, number]);
};

/** The parent band, cut: its curve as a swelling outline and hatching under it. */
const cutParent = (id: PresetId, t0: number, dur: number) => {
  const ink = new B.Ink();
  const curve = parentCurve(id);
  // the area under the curve as one polygon per run where the curve stands off the floor
  const polys: number[][][] = [];
  let run: number[][] = [];
  for (const [x, y] of curve) {
    if (y < PARENT_FLOOR - 0.5) run.push([x, y]);
    else if (run.length) { polys.push([[run[0][0], PARENT_FLOOR], ...run, [run[run.length - 1][0], PARENT_FLOOR]]); run = []; }
  }
  if (run.length) polys.push([[run[0][0], PARENT_FLOOR], ...run, [run[run.length - 1][0], PARENT_FLOOR]]);
  ink.group("h");
  B.hatch(ink, polys, { angle: -0.7, spacing: 4.2, tone: () => 0.5, thr: 0.1, wMax: 0.9, wMin: 0.3, taper: 4, seed: 9 });
  ink.group("c");
  B.stroke(ink, curve.filter((_, i) => i % 2 === 0), 1.9, { taper: 6, swell: false, seed: 4 });
  ink.schedule("c", t0, t0 + dur, { conc: 1, key: (s: any) => s.bb[0] } as any);
  ink.schedule("h", t0 + dur * 0.3, t0 + dur * 1.2, { conc: 4, key: (s: any) => s.bb[0] } as any);
  ink.build();
  return ink;
};

export default function LlnCltScene() {
  const { report } = useLesson();
  const lesson = useMemo(() => findLesson("lln-and-clt"), []);
  const steps = useMemo(() => lesson?.steps ?? [], [lesson]);
  const question = lesson?.question ?? "Why do averages behave so well, whatever you average?";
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
      let parentIdx = 0; // VI's choice; I–V use the exponential
      let seen = new Set<string>();
      host.onStep((idx: number) => {
        if (idx === lastIdx) return;
        lastIdx = idx;
        seen = new Set();
        metNow = false;
        setMet(false);
        setNotes([]);
      });

      // ---------- VI: turn buttons choose the parent ----------
      const turn = (dir: -1 | 1) => {
        if (stationOf(pull.value) !== STATIONS - 1) return;
        parentIdx = (parentIdx + dir + PARENTS.length) % PARENTS.length;
        sheet.invalidate();
      };
      host.onKey((event: KeyboardEvent) => {
        if (event.key === "[") turn(-1);
        else if (event.key === "]") turn(1);
        else return;
        event.preventDefault();
      });
      const turnsEl = document.createElement("div");
      turnsEl.className = "plate-turns";
      for (const [glyph, label, dir] of [["↶", "Previous parent (key [)", -1], ["↷", "Next parent (key ])", 1]] as const) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "plate-turn";
        button.textContent = glyph;
        button.setAttribute("aria-label", label);
        button.addEventListener("click", () => turn(dir));
        turnsEl.appendChild(button);
      }
      turnsEl.hidden = true;
      host.overlay.appendChild(turnsEl);
      let placed = "";
      const placeTurns = (L: { ox: number; oy: number; scale: number }) => {
        const key = `${L.ox}|${L.oy}|${L.scale}`;
        if (key === placed) return;
        placed = key;
        turnsEl.style.left = `${L.ox + TURNS_AT[0] * L.scale}px`;
        turnsEl.style.top = `${L.oy + TURNS_AT[1] * L.scale}px`;
      };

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

      // ---------- what is cut, and when ----------
      let parentKey = "", parentInk: any = null;
      let pileKey = "", cutT0 = -1e9, cutDur = CUT_IN, firstCut = true;
      let washW: any = null, washKey = "", washT0 = 0, roundelT0 = -1;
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
          placeTurns(L);
          turnsEl.hidden = st !== STATIONS - 1;

          const id: PresetId = st === STATIONS - 1 ? PARENTS[parentIdx] : PARENTS[0];
          const n = nAt(st);
          const parent = parentOf(id);
          if (st === STATIONS - 1) seen.add(id);

          // ---- a new figure is burnished and re-cut
          const key = `${id}|${n}`;
          if (key !== pileKey) {
            pileKey = key;
            cutT0 = reduced ? -1e4 : t + (firstCut ? 1.4 : 0);
            cutDur = firstCut ? CUT_IN : CUT_S;
            firstCut = false;
            washW = null;
            roundelT0 = -1;
          }
          if (id !== parentKey) {
            parentKey = id;
            parentInk = cutParent(id, reduced ? -1e4 : cutT0, cutDur);
          }
          const cut = Math.max(0, Math.min(1, (t - cutT0) / cutDur));
          if (cut < 1) busy = true;
          const cutFront = X_LO - 30 + cut * (X_HI - X_LO + 60);

          if (!metNow && checkMet({ step: host.step, value: p, dragging: pull.dragging, parentsSeen: seen.size })) {
            metNow = true;
            setMet(true);
            log(MET_NOTE[host.step]);
          }

          // ---- ink: the border and the lettering
          border.draw(ctx);
          const [px0, , px1] = (L.plate ?? [0, 0, 1920, 1080]) as number[];
          engraveText(ctx, "PART I · PROBABILITY", px0 + 48, 98, { size: 22, weight: 600, track: 0.16, align: "left", p: k(0.2, 1.4) });
          engraveText(ctx, "PL. III.", px1 - 48, 100, { size: 30, weight: 600, track: 0.1, align: "right", p: k(0.2, 1) });
          engraveText(ctx, "THE LAW OF AVERAGES.", 960, 150, { size: 50, weight: 600, track: 0.12, p: k(0.4, 2.2) });
          engraveText(ctx, question, 960, 192, { size: 26, italic: true, weight: 400, p: k(2.0, 1.4) });

          // ---- Fig. 2, top band: the parent
          parentInk.draw(ctx, reduced ? Infinity : t);
          if (t < parentInk.span("h")[1]) busy = true;
          engraveText(ctx, `the parent · ${PARENT_NAMES[id]}`, X_LO - 14, PARENT_FLOOR - PARENT_H + 10, { size: 18, italic: true, weight: 400, align: "right" });
          ctx.save();
          ctx.strokeStyle = PAL.ink;
          ctx.lineCap = "butt";
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(X_LO - 20, PARENT_FLOOR); ctx.lineTo(X_HI + 20, PARENT_FLOOR); ctx.stroke();
          ctx.restore();

          // ---- Fig. 2, bottom band: the wash under the pile, then the pile
          const e = n > 0 ? pileOf(id, n) : null;
          const curveH = (x: number) => (e ? normalPdf(x, parent.mean, parent.sd / Math.sqrt(n)) * (PILE_N / PILE_BINS) * (e.rowStep / PER_ROW) : 0);
          if (e && st >= 3) {
            if (!washW || washKey !== key) {
              washW = new Wash({ scale: 1.2 });
              washKey = key;
              washT0 = Math.max(t, cutT0 + cutDur * 0.6);
              const pts: number[][] = [[X_LO - 10, PILE_FLOOR]];
              for (let b = 0; b < PILE_BINS; b++) {
                const bx = X_LO + b * BIN_W;
                const h = Math.ceil(e.counts[b] / PER_ROW) * e.rowStep;
                pts.push([bx, PILE_FLOOR - h], [bx + BIN_W, PILE_FLOOR - h]);
              }
              pts.push([X_HI + 10, PILE_FLOOR]);
              const path = new Path2D();
              pts.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
              path.closePath();
              washW.add({ path, polys: [pts], color: PIGMENT.probability, alpha: WASH_ALPHA, origin: [xOf(parent.mean), PILE_FLOOR - 40], t0: 0, dur: 1.4, seed: 6, spill: 2, backruns: 0, pool: 0.4 } as any);
            }
            const wt = reduced ? 10 : t - washT0;
            if (wt > 0) washW.draw(ctx, wt);
            if (wt < 1.5) busy = true;
          }

          // the x axis, cut with the sweep
          {
            const axEnd = Math.min(cutFront, X_HI + 30);
            ctx.save();
            ctx.strokeStyle = PAL.ink;
            ctx.lineCap = "butt";
            ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.moveTo(X_LO - 30, PILE_FLOOR); ctx.lineTo(Math.max(X_LO - 30, axEnd), PILE_FLOOR); ctx.stroke();
            ctx.lineWidth = 0.7;
            ctx.beginPath(); ctx.moveTo(X_LO - 30, PILE_FLOOR + 5); ctx.lineTo(Math.max(X_LO - 30, axEnd), PILE_FLOOR + 5); ctx.stroke();
            for (let j = 0; j <= 4; j++) {
              const tx = xOf(j / 4);
              if (tx > axEnd) break;
              ctx.lineWidth = 1.2;
              ctx.beginPath(); ctx.moveTo(tx, PILE_FLOOR); ctx.lineTo(tx, PILE_FLOOR + 9); ctx.stroke();
              engraveText(ctx, String(j / 4), tx, 816, { size: 17, weight: 500 });
            }
            ctx.restore();
          }

          // the pile: stipple columns in rows of PER_ROW, cut left to right
          if (e) {
            ctx.save();
            ctx.fillStyle = PAL.ink;
            ctx.beginPath();
            for (let b = 0; b < PILE_BINS; b++) {
              const c = e.counts[b];
              if (!c) continue;
              const bx = X_LO + b * BIN_W + BIN_W / 2;
              if (bx > cutFront) break;
              for (let j = 0; j < c; j++) {
                const row = Math.floor(j / PER_ROW), col = j % PER_ROW;
                const x = bx + (col - (PER_ROW - 1) / 2) * DOT_GAP + (B.noise1(b * 7.3 + j * 0.31, SEED) - 0.5) * 1.4;
                const y = PILE_FLOOR - (row + 0.5) * e.rowStep;
                ctx.moveTo(x + GRAIN_R, y);
                ctx.arc(x, y, GRAIN_R, 0, Math.PI * 2);
              }
            }
            ctx.fill();
            ctx.restore();
            engraveText(ctx, `1,500 means of ${n}`, X_LO - 14, PILE_FLOOR - 70, { size: 18, italic: true, weight: 400, align: "right" });
          }

          // μ, on the axis under both bands
          {
            const mx = xOf(parent.mean);
            ctx.save();
            ctx.strokeStyle = PAL.ink;
            ctx.lineWidth = 0.8;
            ctx.setLineDash([3, 4]);
            ctx.globalAlpha = k(3.0, 1);
            ctx.beginPath(); ctx.moveTo(mx, PARENT_FLOOR + 6); ctx.lineTo(mx, PILE_FLOOR - PILE_MAX_H - 12); ctx.stroke();
            ctx.restore();
            engraveText(ctx, "μ", mx, PARENT_FLOOR + 28, { size: 20, italic: true, weight: 500, p: k(3.0, 1) });
          }

          // IV on: the normal curve N(μ, σ²/n), a hairline over the pile
          if (e && st >= 3) {
            ctx.save();
            ctx.strokeStyle = PAL.ink;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            let started = false;
            for (let i = 0; i <= 400; i++) {
              const xa = i / 400, X = xOf(xa);
              if (X > cutFront) break;
              const Y = PILE_FLOOR - Math.min(PILE_MAX_H + 30, curveH(xa));
              if (started) ctx.lineTo(X, Y); else { ctx.moveTo(X, Y); started = true; }
            }
            ctx.stroke();
            ctx.restore();
          }

          const figNote = n === 0 ? "no mean drawn yet" : st >= 3 ? `n = ${n} · the hairline is N(μ, σ²/n)` : `n = ${n} draws per grain`;
          engraveText(ctx, "FIG. 2 · THE PILE", (X_LO + X_HI) / 2, 856, { size: 17, weight: 600, track: 0.14, p: k(3.0, 1.2) });
          engraveText(ctx, figNote, (X_LO + X_HI) / 2, 882, { size: 19, italic: true, weight: 400, p: k(3.2, 1) });

          // ---- Fig. 1: one draw of n, and its balance point
          {
            const f1 = k(2.6, 1.2);
            const nn = Math.max(1, n);
            const d = oneDraw(id, nn);
            const fx = (x: number) => FIG1.x0 + x * (FIG1.x1 - FIG1.x0);
            ctx.save();
            ctx.globalAlpha = f1;
            ctx.strokeStyle = PAL.ink;
            ctx.lineCap = "butt";
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(FIG1.x0, FIG1.y); ctx.lineTo(FIG1.x1, FIG1.y); ctx.stroke();
            ctx.lineWidth = 0.7;
            ctx.beginPath(); ctx.moveTo(FIG1.x0, FIG1.y + 4); ctx.lineTo(FIG1.x1, FIG1.y + 4); ctx.stroke();
            // the draws: dots sitting on the beam, stacked where they would touch
            ctx.fillStyle = PAL.ink;
            const placed: number[][] = [];
            for (const x of d.xs) {
              const X = fx(x);
              let lvl = 0;
              while (placed.some(([px, pl]) => pl === lvl && Math.abs(px - X) < 9)) lvl++;
              placed.push([X, lvl]);
              ctx.beginPath(); ctx.arc(X, FIG1.y - 6 - lvl * 9, 3.6, 0, Math.PI * 2); ctx.fill();
            }
            // the fulcrum: an engraved triangle under the balance point
            const mx = fx(d.mean);
            ctx.beginPath(); ctx.moveTo(mx, FIG1.y + 6); ctx.lineTo(mx - 11, FIG1.y + 26); ctx.lineTo(mx + 11, FIG1.y + 26); ctx.closePath();
            ctx.lineWidth = 1.3; ctx.stroke();
            ctx.restore();
            const fh = new B.Ink();
            B.hatch(fh, [[[mx, FIG1.y + 8], [mx - 9, FIG1.y + 25], [mx + 9, FIG1.y + 25]]], { angle: -0.7, spacing: 2.6, tone: () => 0.6, thr: 0.1, wMax: 0.8, wMin: 0.3, taper: 2, seed: 3 });
            fh.instant("main");
            fh.build();
            if (f1 > 0.5) fh.draw(ctx);
            engraveText(ctx, "the balance point", mx, FIG1.y + 52, { size: 17, italic: true, weight: 400, p: f1 });
            engraveText(ctx, "FIG. 1 · ONE DRAW OF n", (FIG1.x0 + FIG1.x1) / 2, 632, { size: 17, weight: 600, track: 0.14, p: k(3.0, 1.2) });
            engraveText(ctx, `n = ${nn} · mean ${d.mean.toFixed(2)}`, (FIG1.x0 + FIG1.x1) / 2, 662, { size: 19, italic: true, weight: 400, p: k(3.2, 1.2) });
          }

          // ---- Fig. 3: the spread, measured — cut from II on
          const [rcx, rcy, rr] = ROUNDEL;
          roundelFrame(ctx, rcx, rcy, rr, { p: k(3.4, 1.4), w: 2.8 });
          if (e) { if (roundelT0 < 0) roundelT0 = Math.max(t, cutT0 + cutDur * 0.5); } else roundelT0 = -1;
          const rp = roundelT0 < 0 ? 0 : reduced ? 1 : Math.max(0, Math.min(1, (t - roundelT0) / 1.4));
          if (rp > 0 && rp < 1) busy = true;
          if (e && rp > 0) {
            const target = parent.sd / Math.sqrt(n);
            // one scale for both bars: the parent's own σ spans 240 units
            const scale = 240 / Math.max(1e-6, parent.sd);
            const bars: [string, number, number, number][] = [
              ["the parent's σ", parent.sd, rcy - 86, 1.2],
              ["the pile's spread", e.sd, rcy - 6, 2.2],
              ["σ/√n", target, rcy + 74, 2.2],
            ];
            for (const [name, v, y, wBar] of bars) {
              const len = Math.max(1.5, v * scale * rp);
              const x0 = rcx - 120;
              ctx.save();
              ctx.strokeStyle = PAL.ink;
              ctx.lineCap = "butt";
              ctx.lineWidth = wBar;
              ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + len, y); ctx.stroke();
              ctx.lineWidth = 0.7;
              ctx.beginPath(); ctx.moveTo(x0, y + 5); ctx.lineTo(x0 + len, y + 5); ctx.stroke();
              ctx.lineWidth = 1.3;
              for (const xe of [x0, x0 + len]) { ctx.beginPath(); ctx.moveTo(xe, y - 9); ctx.lineTo(xe, y + 13); ctx.stroke(); }
              ctx.restore();
              engraveText(ctx, `${name} · ${v.toFixed(3)}`, rcx, y - 18, { size: 18, italic: true, weight: 400, p: rp });
            }
            // a leader from the pile's half-height width to the roundel's rim
            let peak = 0, pb = 0;
            e.counts.forEach((c, b) => { if (c > peak) { peak = c; pb = b; } });
            let rb = pb;
            while (rb < PILE_BINS - 1 && e.counts[rb] > peak / 2) rb++;
            const from = [X_LO + rb * BIN_W + 6, PILE_FLOOR - (Math.ceil(peak / PER_ROW) * e.rowStep) / 2];
            const dx = rcx - from[0], dy = rcy - from[1], dl = Math.hypot(dx, dy) || 1;
            leader(ctx, from, [rcx - (dx / dl) * (rr + 1), rcy - (dy / dl) * (rr + 1)], { p: rp, w: 1.0 });
            engraveText(ctx, "FIG. 3 · THE SPREAD", rcx, rcy + rr + 42, { size: 17, weight: 600, track: 0.14, p: rp });
            const noteStr = st === STATIONS - 1
              ? `Turn the parent with [ and ]: each makes a bell at n = 30, only its width changes.`
              : n === 1 ? "One draw per grain: the pile spreads as wide as the parent." : `Averaging ${n} draws narrows the spread by √${n}.`;
            const note = wrapLines(ctx, noteStr, 360, { size: 18, italic: true, weight: 400 });
            note.forEach((line: string, i: number) => engraveText(ctx, line, rcx, rcy + rr + 72 + i * 24, { size: 18, italic: true, weight: 400, p: rp }));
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
        dispose() {
          turnsEl.remove();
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
