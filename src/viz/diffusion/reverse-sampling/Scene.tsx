"use client";

/**
 * Reverse sampling — PL. XXXII (docs/plate-reverse-sampling.md).
 *
 * Four thousand grains of static run backwards along the exact score of a rose
 * window until they lie on its tracery. The window exists only as where the
 * grains landed. The pull's six states are the lesson's six observations:
 *   0. I    the static: nothing in it says "window".
 *   1. II   half way: the noise level falls with the mark; the window is in the blur.
 *   2. III  home: the exact probability-flow ODE lands every grain; the wash blooms.
 *   3. IV   one step: the whole journey in one jump lands every grain on the average.
 *   4. V    eight steps: a few re-guesses bring the panes back.
 *   5. VI   fresh noise: DDPM wanders, and the proportions still hold.
 * From I to III the mark is the noise level itself; past III each station is a
 * different sampler, so arriving there burnishes the figure and re-cuts it.
 *
 * The solver (flow.js) is exact for the finite data set and runs in workers.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { findLesson } from "@/content/curriculum";
import { useLesson } from "@/features/lesson/context";
import PlateMargin from "@/features/lesson/PlateMargin";
import PlateStage, { type PlateHost, type PlateScene } from "@/viz/plate/PlateStage";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { PAL } from "@/viz/plate/engine/plate.js";
import { B, Wash, engraveText, borderInk, roundelFrame, leader, wrapLines } from "@/viz/plate/engine/index.js";
import { solveSlice } from "./flow.js";
import { checkMet } from "./checks";
import { DEFAULTS, HOME, M_DATA, N_GRAINS, STATIONS, frameAt, nextCount, noiseAt, odeGrid, runKey, samplerGrid, stationOf, type Sampler, type Setting } from "./model";
import { PARTS, partAt, partShares, staticCloud, tally, targets, tracery, type Tally } from "./window";

const LABEL = "Reverse sampling: drag the mark along the ruler to run the static backwards into a rose window";

// ---------- the plate's layout (landscape world, 1920 × 1080; desktop first) ----------
const FIG1 = { c: [330, 520], s: 82 };
const FIG2 = { c: [960, 532], s: 108, clip: 2.8 };
const ROUNDEL = [1565, 505, 188] as const;
const RULER = { x0: 560, x1: 1360, y: 968 };
const NAMES = ["the static", "half way", "home", "one step", "steps", "fresh noise"];
const ROM = ["I", "II", "III", "IV", "V", "VI"];
const WASH_ALPHA = 0.3;
const CUT_S = 0.9; // seconds for the burin to re-cut the grains after a burnish
const SLICES = 4; // the solver's slices: fixed, so DDPM's fresh noise is the same on every machine

const MET_NOTE = [
  "Nothing in the static says window: the grains are scattered with no favourite place.",
  "The window is already there, out of focus.",
  "Home: nothing was added on the way; every grain was always heading here.",
  "Most grains landed between the panes: one step lands every grain on the average of where it might go.",
  "A few more guesses on the way, and the panes come back.",
  "A different path, the same window: the proportions hold.",
];
const DDPM_NOTE = "A different path, the same window.";

const pct = (v: number) => String(Math.round(v * 100));

type Run = { ts: Float64Array; K: number; X: Float32Array; tally: Tally | null };

export default function ReverseSamplingScene() {
  const { step, setStep, report } = useLesson();
  const steps = useMemo(() => findLesson("reverse-sampling")?.steps ?? [], []);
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
      const scope = host.scope as any;

      // ---------- the data, the static and the solver ----------
      const { Y, part } = targets(M_DATA);
      const X0 = staticCloud(N_GRAINS);
      const shares = partShares(part);
      const TR = tracery();
      const dotR = (() => { const R = B.RNG(5); return Float32Array.from({ length: N_GRAINS }, () => 0.85 + R() * 0.55); })();
      const bucketOf = Array.from(dotR, (r) => (r < 1.03 ? 0 : r < 1.22 ? 1 : 2));

      const src = `self.onmessage=e=>{const r=(${solveSlice.toString()})(e.data);postMessage(r,[r.buffer])}`;
      const url = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
      scope.add(() => URL.revokeObjectURL(url));
      const workers = new Set<Worker>();
      scope.add(() => { for (const w of workers) w.terminate(); });
      const solve = (ts: Float64Array, mode: string, seed: number): Promise<Float32Array> => {
        const K = ts.length - 1, per = Math.ceil(N_GRAINS / SLICES), out = new Float32Array((K + 1) * N_GRAINS * 2);
        const jobs: Promise<void>[] = [];
        for (let w = 0; w < SLICES; w++) {
          const a = w * per, b = Math.min(N_GRAINS, a + per), n = b - a;
          if (n <= 0) break;
          const msg = { Y, M: M_DATA, X0: X0.slice(2 * a, 2 * b), n, ts, K, mode, seed: seed + w * 7919 };
          jobs.push(new Promise<void>((res) => {
            const done = (r: Float32Array) => { for (let k = 0; k <= K; k++) out.set(r.subarray(k * n * 2, (k + 1) * n * 2), (k * N_GRAINS + a) * 2); res(); };
            try {
              const wk = new Worker(url);
              workers.add(wk);
              wk.onmessage = (e) => { workers.delete(wk); wk.terminate(); done(e.data); };
              wk.onerror = () => { workers.delete(wk); wk.terminate(); done(solveSlice(msg)); };
              wk.postMessage(msg);
            } catch { done(solveSlice(msg)); }
          }));
        }
        return Promise.all(jobs).then(() => out);
      };

      // the exact flow (I–III), then the samplers, one at a time, the defaults first
      const TS = odeGrid();
      let FLOW: Float32Array | null = null;
      let homeTally: Tally | null = null;
      let grain = 0; // the grain Fig. 3 follows
      const runs = new Map<string, Run | "pending">();
      const queue: Setting[] = [];
      let busySolving = false;
      const pump = () => {
        if (busySolving || scope.disposed) return;
        const s = queue.shift();
        if (!s) return;
        const key = runKey(s);
        if (runs.has(key)) return pump();
        runs.set(key, "pending");
        busySolving = true;
        const ts = samplerGrid(s.count);
        solve(ts, s.sampler, 17).then((X) => {
          if (scope.disposed) return;
          const K = ts.length - 1;
          runs.set(key, { ts, K, X, tally: tally(X.subarray(K * N_GRAINS * 2), Y, part) });
          busySolving = false;
          sheet.invalidate();
          pump();
        });
      };
      const want = (s: Setting, first = false) => {
        if (runs.has(runKey(s))) return;
        if (first) queue.unshift(s);
        else queue.push(s);
        pump();
      };
      solve(TS, "ode", 1).then((X) => {
        if (scope.disposed) return;
        FLOW = X;
        const K = TS.length - 1, end = X.subarray(K * N_GRAINS * 2);
        homeTally = tally(end, Y, part);
        // Fig. 3 follows a grain that starts out in the static and lands on a petal
        let best = -1, bestScore = Infinity;
        for (let i = 0; i < N_GRAINS; i++) {
          const r0 = Math.hypot(X0[2 * i], X0[2 * i + 1]), ex = end[2 * i], ey = end[2 * i + 1];
          if (partAt(ex, ey) !== 1 || r0 < 0.8 || r0 > 1.6) continue;
          const d = Math.hypot(ex - X0[2 * i], ey - X0[2 * i + 1]), score = Math.abs(d - 1.2) + Math.abs(ex) * 0.1;
          if (score < bestScore) { bestScore = score; best = i; }
        }
        grain = Math.max(0, best);
        for (const s of DEFAULTS) if (s) want(s);
        want({ count: 34, sampler: "ddim" });
        want({ count: 8, sampler: "ddpm" });
        sheet.invalidate();
        host.ready();
      });

      // ---------- the reader's settings at the sampler stations ----------
      let settings: Setting[] = DEFAULTS.map((d) => (d ? { ...d } : { count: 1, sampler: "ddim" }));
      let countsSeen: number[] = [], samplersSeen: Sampler[] = [];
      let metNow = false, farthest = 0;
      const arrive = (idx: number) => {
        settings = DEFAULTS.map((d) => (d ? { ...d } : { count: 1, sampler: "ddim" }));
        countsSeen = [settings[idx].count];
        samplersSeen = [settings[idx].sampler];
        farthest = 0;
        metNow = false;
        setMet(false);
        setNotes([]);
      };
      const changeCount = (dir: -1 | 1) => {
        const s = stationOf(pull.value);
        if (s < 3) return;
        const c = nextCount(settings[s].count, dir);
        settings[s] = { ...settings[s], count: c };
        if (!countsSeen.includes(c)) countsSeen = [...countsSeen, c];
        want(settings[s], true);
      };
      const swapSampler = () => {
        const s = stationOf(pull.value);
        if (s < 4) return;
        const next: Sampler = settings[s].sampler === "ddim" ? "ddpm" : "ddim";
        settings[s] = { ...settings[s], sampler: next };
        if (!samplersSeen.includes(next)) samplersSeen = [...samplersSeen, next];
        if (next === "ddpm") log(DDPM_NOTE);
        want(settings[s], true);
      };

      // ---------- keyboard and the overlay's real buttons ----------
      host.onKey((event: KeyboardEvent) => {
        const k = event.key;
        if (k === "[" || k === "]") changeCount(k === "[" ? -1 : 1);
        else if (k === "d" || k === "D") swapSampler();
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
      const counts = document.createElement("div");
      counts.className = "plate-turns";
      counts.appendChild(button("plate-turn", "−", "Fewer sampler steps (key [)", () => changeCount(-1)));
      counts.appendChild(button("plate-turn", "+", "More sampler steps (key ])", () => changeCount(1)));
      const swapBtn = button("plate-swap", "DDIM ⇄ DDPM", "Switch the sampler between DDIM and DDPM (key D)", swapSampler);
      host.overlay.appendChild(counts);
      host.overlay.appendChild(swapBtn);
      let placed = "";
      const placeButtons = (L: { ox: number; oy: number; scale: number }) => {
        const key = `${L.ox}|${L.oy}|${L.scale}`;
        if (key === placed) return;
        placed = key;
        const at: [HTMLElement, number, number][] = [[counts, ROUNDEL[0] - 140, 905], [swapBtn, ROUNDEL[0] + 90, 905]];
        for (const [el, x, y] of at) {
          el.style.left = `${L.ox + x * L.scale}px`;
          el.style.top = `${L.oy + y * L.scale}px`;
        }
      };

      let lastIdx = -1;
      host.onStep((idx: number) => {
        if (idx === lastIdx) return;
        lastIdx = idx;
        arrive(idx);
      });

      // ---------- the pull runs along the ruler ----------
      pull.setPath((p: number) => [RULER.x0 + p * (RULER.x1 - RULER.x0), RULER.y]);

      // ---------- the engraved furniture: border, Fig. 1's tracery, Fig. 2's wash ----------
      let border = new B.Ink();
      const cutBorder = (L: any) => {
        const [px, py, px1, py1] = (L.plate ?? [0, 0, 1920, 1080]) as number[];
        border = new B.Ink();
        borderInk(border, [px + 18, py + 18, px1 - 18, py1 - 18]);
        border.instant("main");
        border.build();
      };
      cutBorder(sheet.layout);

      const map = (f: { c: readonly number[]; s: number }) => (p: number[]) => [f.c[0] + p[0] * f.s, f.c[1] + p[1] * f.s];
      const fig1 = new B.Ink();
      {
        const m = map(FIG1);
        for (const t of TR) {
          const rings = t.rings.map((r) => r.map(m));
          fig1.group("ol");
          for (const r of rings) B.outline(fig1, r, { w: 1.5, run: 60 });
          fig1.group("h");
          B.hatch(fig1, rings, { angle: -0.62, spacing: 3.6, tone: () => 0.62, thr: 0.1, wMax: 1.05, wMin: 0.25, taper: 3, seed: 7 });
        }
        fig1.schedule("ol", 1.2, 2.8, { conc: 8 });
        fig1.schedule("h", 2.2, 3.8, { conc: 40 });
        fig1.build();
      }
      const wash: any = new Wash({ scale: 1.2 });
      {
        const m = map(FIG2), path = new Path2D(), polys: number[][][] = [];
        for (const t of TR) t.rings.forEach((r, j) => {
          const pts = r.map(m), seq = t.part === 0 && j === 1 ? pts.slice().reverse() : pts; // the annulus's hole runs backwards
          seq.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
          path.closePath();
          polys.push(pts);
        });
        wash.add({ path, polys, color: PIGMENT.diffusion, alpha: WASH_ALPHA, origin: FIG2.c.slice(), t0: 0, dur: 1.6, seed: 4, spill: 2.5, backruns: 0, pool: 0.4 });
      }

      // ---------- what Fig. 2 shows: the flow at t, or a sampler's landing ----------
      let shownKey = "", cutT0 = -1e9, homeT0 = -1;
      const sweep = (() => { const R = B.RNG(9); return Float32Array.from({ length: N_GRAINS }, () => R() * 0.25); })();
      const posAt = (i: number, X: Float32Array, a0: number, a1: number, f: number) => [
        X[a0 + 2 * i] + (X[a1 + 2 * i] - X[a0 + 2 * i]) * f,
        X[a0 + 2 * i + 1] + (X[a1 + 2 * i + 1] - X[a0 + 2 * i + 1]) * f,
      ];

      // the path one grain took, and where it stopped at each step
      const pathOf = (X: Float32Array, upto: number, f: number): number[][] => {
        const P: number[][] = [];
        for (let k = 0; k <= upto; k++) P.push([X[(k * N_GRAINS + grain) * 2], X[(k * N_GRAINS + grain) * 2 + 1]]);
        if (f > 0 && upto + 1 < X.length / (N_GRAINS * 2)) P.push(posAt(grain, X, (upto * N_GRAINS) * 2, ((upto + 1) * N_GRAINS) * 2, f));
        return P;
      };

      const drawGrains = (ctx: CanvasRenderingContext2D, X: Float32Array, a0: number, a1: number, f: number, cut: number) => {
        const [cx, cy] = FIG2.c, s = FIG2.s;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, FIG2.clip * s, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = PAL.ink;
        for (let b = 0; b < 3; b++) {
          ctx.beginPath();
          const rb = [0.95, 1.15, 1.4][b];
          for (let i = 0; i < N_GRAINS; i++) {
            if (bucketOf[i] !== b) continue;
            const [x, y] = posAt(i, X, a0, a1, f);
            const sx = cx + x * s, sy = cy + y * s;
            // the burin re-cuts from left to right
            if (cut < 1 && (sx - (cx - 340)) / 680 + sweep[i] > cut * 1.25) continue;
            ctx.moveTo(sx + rb, sy);
            ctx.arc(sx, sy, rb, 0, Math.PI * 2);
          }
          ctx.fill();
        }
        ctx.restore();
      };

      // Fig. 3: the path, fitted into the roundel with the tracery around it
      const drawRoundel = (ctx: CanvasRenderingContext2D, P: number[][], full: number[][], broken: boolean, stops: boolean, pp: number) => {
        const [rx, ry, rr] = ROUNDEL;
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const [x, y] of full) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
        const span = Math.max(x1 - x0, y1 - y0, 0.3) * 1.3, k = (2 * rr * 0.82) / span, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
        const T = (p: number[]) => [rx + (p[0] - mx) * k, ry + (p[1] - my) * k];
        ctx.save();
        ctx.beginPath();
        ctx.arc(rx, ry, rr - 2, 0, Math.PI * 2);
        ctx.clip();
        // the tracery nearby, in fine line
        ctx.strokeStyle = PAL.ink;
        ctx.lineWidth = 0.8;
        ctx.globalAlpha = pp;
        for (const t of TR) for (const r of t.rings) {
          ctx.beginPath();
          r.forEach((p, i) => { const [x, y] = T(p); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
          ctx.closePath();
          ctx.stroke();
        }
        // the path: one swelling line (exact flow, DDIM), or a broken, wandering one (DDPM)
        const pts = P.map(T);
        let total = 0;
        const lens = [0];
        for (let i = 1; i < pts.length; i++) { total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); lens.push(total); }
        ctx.lineCap = "round";
        const piece = 3;
        for (let i = 1; i < pts.length; i++) {
          const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = lens[i] - lens[i - 1], n = Math.max(1, Math.ceil(L / piece));
          for (let j = 0; j < n; j++) {
            const u = (lens[i - 1] + (L * (j + 0.5)) / n) / Math.max(1, total);
            if (broken && B.noise1((lens[i - 1] + (L * j) / n) * 0.09, 3) < 0.36) continue;
            ctx.lineWidth = 0.5 + 1.7 * Math.pow(Math.sin(Math.PI * Math.min(1, u)), 0.7);
            ctx.beginPath();
            ctx.moveTo(ax + ((bx - ax) * j) / n, ay + ((by - ay) * j) / n);
            ctx.lineTo(ax + ((bx - ax) * (j + 1)) / n, ay + ((by - ay) * (j + 1)) / n);
            ctx.stroke();
          }
        }
        // a dot where the sampler stopped to guess again, an open ring where the grain began
        ctx.fillStyle = PAL.ink;
        if (stops) for (const [x, y] of pts.slice(1)) { ctx.beginPath(); ctx.arc(x, y, pts.length > 20 ? 1.8 : 2.6, 0, Math.PI * 2); ctx.fill(); }
        if (pts.length) {
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(pts[0][0], pts[0][1], 5, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      };

      return {
        build(layout: any) {
          cutBorder(layout);
        },
        draw(ctx: CanvasRenderingContext2D, t: number, L: any, dt = 0.016) {
          void dt;
          placeButtons(sheet.layout);
          const reduced = sheet.reduced || sheet.still;
          const p = pull.value as number, st = stationOf(p);
          const k = (a: number, b: number) => (reduced ? 1 : Math.max(0, Math.min(1, (t - a) / b)));
          let busy = t < 6;

          // ---- what is shown, and is it the same plate as last frame?
          const sampling = st >= 3;
          const setting = settings[st];
          const run = sampling ? runs.get(runKey(setting)) : undefined;
          const ready = sampling ? run !== undefined && run !== "pending" : FLOW !== null;
          const key = sampling ? runKey(setting) + "@" + st : "flow";
          if (key !== shownKey) { shownKey = key; cutT0 = t; }
          const cut = reduced ? 1 : Math.min(1, (t - cutT0) / CUT_S);
          if (cut < 1) busy = true;
          if (sampling && !ready) busy = true;
          counts.hidden = !sampling;
          swapBtn.hidden = st < 4;

          // ---- home: the wash blooms when the grains arrive, and is burnished at once when they leave
          const home = !sampling && FLOW !== null && p >= HOME - 0.004 && !pull.dragging;
          if (home) { if (homeT0 < 0) homeT0 = t; } else homeT0 = -1;

          // ---- the teaching checks: the pure checkMet decides
          const stepNow = host.step;
          if (stepNow === 0) farthest = Math.max(farthest, p);
          const shownTally = sampling ? (ready ? (run as Run).tally : null) : home ? homeTally : null;
          if (!metNow && checkMet({ step: stepNow, value: p, dragging: pull.dragging, farthest, count: settings[stepNow]?.count ?? 1, sampler: settings[stepNow]?.sampler ?? "ddim", countsSeen, samplersSeen, off: shownTally ? shownTally.off : null })) {
            metNow = true;
            setMet(true);
            log(MET_NOTE[stepNow]);
          }

          // ---- ink: the border and the lettering
          border.draw(ctx);
          const [px0, , px1] = (L.plate ?? [0, 0, 1920, 1080]) as number[];
          engraveText(ctx, "PART VI · DIFFUSION MODELS", px0 + 48, 98, { size: 22, weight: 600, track: 0.16, align: "left", p: k(0.2, 1.4) });
          engraveText(ctx, "PL. XXXII.", px1 - 48, 100, { size: 30, weight: 600, track: 0.1, align: "right", p: k(0.2, 1) });
          engraveText(ctx, "REVERSE SAMPLING.", 960, 150, { size: 50, weight: 600, track: 0.12, p: k(0.4, 2.2) });
          engraveText(ctx, "How does static turn into a picture?", 960, 192, { size: 26, italic: true, weight: 400, p: k(2.0, 1.4) });

          // ---- Fig. 1: the pattern, cut once
          fig1.draw(ctx, reduced ? Infinity : t);
          const lab = (s: string, x: number, y: number, size: number, tt: number, o: object = {}) => engraveText(ctx, s, x, y, { size, weight: 600, track: 0.14, p: k(tt, 1.2), ...o });
          lab("FIG. 1 · THE PATTERN", FIG1.c[0], 740, 17, 2.6);
          engraveText(ctx, "where the grains belong", FIG1.c[0], 768, { size: 19, italic: true, weight: 400, p: k(3.0, 1.2) });

          // ---- Fig. 2: the wash under the grains, then the grains
          if (homeT0 >= 0) {
            const wt = reduced ? 10 : t - homeT0;
            wash.draw(ctx, wt);
            if (wt < 1.7) busy = true;
          }
          let P: number[][] = [], full: number[][] = [], broken = false, gpos: number[] | null = null, figNote = "";
          if (!sampling) {
            const tt = noiseAt(p);
            if (FLOW) {
              const { k: fk, f } = frameAt(TS, tt);
              drawGrains(ctx, FLOW, fk * N_GRAINS * 2, (fk + 1) * N_GRAINS * 2, f, cut);
              P = pathOf(FLOW, fk, f);
              full = pathOf(FLOW, TS.length - 1, 0);
            } else {
              drawGrains(ctx, X0, 0, 0, 0, 1);
              P = [[X0[2 * grain], X0[2 * grain + 1]]];
              full = P;
            }
            figNote = tt > 0.01 ? `the noise level t = ${tt.toFixed(2)}` : "home: t = 0";
          } else if (ready) {
            const R = run as Run, a = R.K * N_GRAINS * 2;
            drawGrains(ctx, R.X, a, a, 0, cut);
            P = pathOf(R.X, R.K, 0);
            full = P;
            broken = setting.sampler === "ddpm";
            figNote = `${setting.count} ${setting.count === 1 ? "step" : "steps"} of ${setting.sampler.toUpperCase()}`;
          } else figNote = "the burin is cutting…";
          if (sampling && ready && setting.count === 1 && cut >= 1) {
            const [cx, cy] = FIG2.c;
            leader(ctx, [cx - 6, cy + 6], [cx - 120, cy + 90], { p: 1, w: 0.9 });
            engraveText(ctx, "all four thousand grains,", cx - 126, cy + 104, { size: 19, italic: true, weight: 400, align: "right" });
            engraveText(ctx, "on one point: the average", cx - 126, cy + 128, { size: 19, italic: true, weight: 400, align: "right" });
          }
          if (P.length) gpos = [FIG2.c[0] + P[P.length - 1][0] * FIG2.s, FIG2.c[1] + P[P.length - 1][1] * FIG2.s];
          lab("FIG. 2 · THE GRAINS", FIG2.c[0], 862, 17, 3.0);
          engraveText(ctx, figNote, FIG2.c[0], 887, { size: 19, italic: true, weight: 400, p: k(3.2, 1) });

          // the tally: grains per hundred on each part, the pattern's own share in brackets
          const tl = shownTally;
          const tallyStr = PARTS.map((name, i) => `${name} ${tl ? pct(tl.parts[i]) : "—"} (${pct(shares[i])})`).join(" · ") + ` · glass ${tl ? pct(tl.off) : "—"} (0)`;
          engraveText(ctx, tallyStr, FIG2.c[0], 913, { size: 16, weight: 500, track: 0.06, p: k(3.4, 1.2) });

          // ---- Fig. 3: one grain, magnified, with a leader from where it is now
          const [rcx, rcy, rr] = ROUNDEL;
          if (P.length && cut >= 1) drawRoundel(ctx, P, full, broken, sampling, k(3.6, 1.2));
          if (gpos && cut >= 1) {
            const dx = rcx - gpos[0], dy = rcy - gpos[1], dl = Math.hypot(dx, dy) || 1;
            leader(ctx, [gpos[0] + (dx / dl) * 4, gpos[1] + (dy / dl) * 4], [rcx - (dx / dl) * (rr + 1), rcy - (dy / dl) * (rr + 1)], { p: k(3.6, 1.2), w: 1.0 });
          }
          roundelFrame(ctx, rcx, rcy, rr, { p: k(3.4, 1.4), w: 2.8 });
          lab("FIG. 3 · ONE GRAIN, MAGNIFIED", rcx, rcy + rr + 42, 17, 3.8);
          const note = wrapLines(ctx, "A dot wherever the sampler stopped to guess again; the open ring is where the grain began.", 380, { size: 19, italic: true, weight: 400 });
          note.forEach((s: string, i: number) => engraveText(ctx, s, rcx, rcy + rr + 72 + i * 24, { size: 19, italic: true, weight: 400, p: k(4.0 + i * 0.4, 1.2) }));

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
            const x = RULER.x0 + (w * i) / (STATIONS - 1), on = i === st, a = on ? 1 : 0.62;
            const name = i === 4 ? `${settings[4].count} steps` : NAMES[i];
            engraveText(ctx, `${ROM[i]} · ${name}`, x, 1004, { size: 17, italic: true, weight: on ? 700 : 400, p: pr, alpha: a });
          }
          return busy;
        },
        dispose() {
          for (const w of workers) w.terminate();
        },
      };
    },
    [log],
  );

  return (
    <div className="plate-frame">
      <PlateStage mount={mount} label={LABEL} steps={steps} />
      <PlateMargin steps={steps} status={{ met, notes }} step={step} setStep={setStep} />
    </div>
  );
}
