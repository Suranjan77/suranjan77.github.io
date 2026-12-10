"use client";

/**
 * SVD and low rank — PL. X (docs/plates/pl-xxiv-svd.md).
 *
 * The picture is a matrix, and the plate is re-engraved from its rank-k
 * approximation. Fig. 2 is the proof at the centre: stations I–III take a marked
 * circle through Vᵀ, Σ and U as the pull is dragged (v₁ cut heavy, v₂ light; once
 * Σ has stretched it the tips are named σ₁ and σ₂ and the ellipse is washed), and
 * stations IV–VI burnish it and re-cut it as the line engraving of A_k — 48
 * horizontal lines, one per row, each line's width set by the value in that row,
 * so the wall and the door survive a single layer while the arch and the round
 * windows need many. Fig. 1, in the left margin, is the whole front at full rank:
 * what "the picture" means. Fig. 3 is a roundel — the unit square under the
 * current stage at I–III, and the newest layer σ_k u_k v_kᵀ alone as a plaid at
 * IV–VI.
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
import { B, Wash, engraveText, borderInk, roundelFrame, leader, wrapLines } from "@/viz/plate/engine/index.js";
import { checkMet, ENOUGH } from "./checks";
import { STATIONS, energyKept, facade, mapAtStage, reconstruct, stagesOf, storage, svd } from "./model";

const LABEL = "SVD and low rank: a church front drawn as a matrix, and re-engraved from its rank-k approximation";

// ---------- the plate's layout (landscape world, 1920 × 1080; desktop first) ----------
/** A = [[2, 1], [0.5, 1.2]]: two clearly different singular values, 2.47 and 0.77. */
const A: Mat2 = [2, 1, 0.5, 1.2];

const O2 = [900, 578] as const; // Fig. 2's centre
const R2 = 150; // px per unit: the marked circle's radius
const ROWS = 48; // the front's rows: one engraved line each
const COLS = 64;
const CELL = 860 / COLS; // Fig. 2's cell size, so the figure is 860 × 645 px
const FIG1 = { cx: 200, cy: 600, cell: 3.0 }; // the same front at full rank, in the margin
const ROUNDEL = [1565, 470, 185] as const;
const RULER = { x0: 560, x1: 1360, y: 968 };
const NAMES = ["turn", "stretch", "turn again", "rank one", "a few layers", "enough"];
const ROM = ["I", "II", "III", "IV", "V", "VI"];
/** The k ladder of states IV–VI. */
const LADDER = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48];
/** The arch is round: it needs this many layers before it appears at all. */
const ARCH_K = 6;
const CUT_S = 1.1; // seconds for the burin to re-cut the figure after a burnish
const WASH_ALPHA = 0.3;
const GARAMOND = "EB Garamond";
/** Where the ↶ ↷ control sits, in world units (clear of the roundel's note). */
const TURNS_AT = [1565, 845] as const;

// A step's "met" note, logged once when the check first passes.
const MET_NOTE = [
  "The marked circle: v₁ cut heavy, v₂ light, at right angles.",
  "Vᵀ has turned v₁ onto the x axis.",
  "Σ has stretched it: the ellipse's semi-axes are σ₁ and σ₂.",
  "One layer keeps the wall and the door; the arch and the round windows are gone.",
  "More layers bring the arch back a little at a time.",
  "Enough layers: the engraving is the front.",
];

const SUB = ["₀", "₁", "₂", "₃", "₄", "₅", "₆", "₇", "₈", "₉"];
const sub = (n: number) => String(n).split("").map((c) => SUB[+c]).join("");
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
/** The largest magnitude in a vector: strips are scaled to it so they are always readable. */
const peak = (a: Float64Array) => a.reduce((mx, v) => Math.max(mx, Math.abs(v)), 0) || 1;

type Pt = [number, number];
interface Label { text: string; x: number; y: number; align: "left" | "center" | "right"; size: number; weight: number }
interface Dyn { ink: any; labels: Label[]; bands: Pt[][] }

/**
 * The line engraving of an image: one horizontal line per row, cut through the
 * row's cells with a per-point width set by the value in each. The burin swells
 * and tapers them as it cuts, so dark areas become solid and light ones stay a
 * hairline. This one function is the plate's whole argument.
 */
const engraveImage = (ink: any, data: Float64Array, rows: number, cols: number, cx: number, cy: number, cell: number, wMax: number) => {
  const x0 = cx - (cols * cell) / 2, y0 = cy - (rows * cell) / 2;
  for (let r = 0; r < rows; r++) {
    const y = y0 + (r + 0.5) * cell;
    const pts: Pt[] = [], ws: number[] = [];
    for (let c = 0; c < cols; c++) {
      pts.push([x0 + (c + 0.5) * cell, y]);
      ws.push(Math.max(0.45, data[r * cols + c] * wMax));
    }
    ink.add(pts, ws);
  }
};

export default function SvdLowRankScene() {
  const { report } = useLesson();
  const steps = useMemo(() => findLesson("svd-low-rank")?.steps ?? [], []);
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

      // ---------- the picture, its decomposition, and A's three moves ----------
      const image = facade(ROWS, COLS);
      const decomp = svd(image);
      const st = stagesOf(A);

      // ---------- the reader's state: how many layers A_k has ----------
      let k = 1;
      let kChanges = 0;
      let metNow = false;
      let archLogged = false;
      let enoughLogged = false;
      const turnK = (dir: number) => {
        const i = LADDER.indexOf(k);
        const j = Math.max(0, Math.min(LADDER.length - 1, (i < 0 ? 0 : i) + dir));
        if (j === i) return;
        k = LADDER[j];
        kChanges += 1;
        sheet.invalidate();
      };
      let lastIdx = -1;
      host.onStep((idx: number) => {
        if (idx === lastIdx) return;
        lastIdx = idx;
        // I–III show the circle, IV the single layer, V a few, VI enough.
        k = idx === 5 ? 12 : idx === 4 ? 4 : 1;
        kChanges = 0;
        archLogged = false;
        enoughLogged = false;
        metNow = false;
        setMet(false);
        setNotes([]);
      });

      host.onKey((event: KeyboardEvent) => {
        if (event.key === "[") turnK(-1);
        else if (event.key === "]") turnK(1);
        else return;
        event.preventDefault();
      });
      const turnsEl = document.createElement("div");
      turnsEl.className = "plate-turns";
      for (const [glyph, label, dir] of [["↶", "Fewer layers (key [)", -1], ["↷", "More layers (key ])", 1]] as const) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "plate-turn";
        button.textContent = glyph;
        button.setAttribute("aria-label", label);
        button.addEventListener("click", () => turnK(dir));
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
      // the italic math is set in Garamond: wake the sheet once the face has loaded
      if (typeof document !== "undefined" && document.fonts) {
        Promise.all([document.fonts.load(`italic 20px "${GARAMOND}"`), document.fonts.load(`500 20px "${GARAMOND}"`)]).then(() => sheet.invalidate()).catch(() => {});
      }

      // ---------- the pull runs along the ruler ----------
      pull.setPath((p: number) => [RULER.x0 + p * (RULER.x1 - RULER.x0), RULER.y]);

      // ---------- the engraved furniture: border, and Fig. 1's front at full rank ----------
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

      const fig1 = new B.Ink();
      {
        fig1.group("f1");
        engraveImage(fig1, image.data, ROWS, COLS, FIG1.cx, FIG1.cy, FIG1.cell, 1.9);
        fig1.schedule("f1", 1.2, 3.0, { conc: 10 });
        fig1.build();
      }

      // ---------- the dynamic ink: the marked circle or the engraving, and the roundel ----------
      const build = (fine: boolean): Dyn => {
        const ink = new B.Ink();
        const labels: Label[] = [];
        const bands: Pt[][] = [];
        const O: Pt = [O2[0], O2[1]];
        const stNow = host.step;
        const p = pull.value as number;
        const v1: Vec2 = [Math.cos(st.thetaV), Math.sin(st.thetaV)];
        const v2: Vec2 = [-Math.sin(st.thetaV), Math.cos(st.thetaV)];
        const tip = (v: Vec2): Pt => [O[0] + v[0] * R2, O[1] - v[1] * R2];
        // the pull's own value, so dragging I → II plays Vᵀ, II → III plays Σ
        const s = Math.min(3, p * (STATIONS - 1));
        const m = mapAtStage(st, s);

        if (stNow <= 2) {
          // ---- Fig. 2, states I–III: the marked circle taken through Vᵀ, Σ and U
          const ring: Pt[] = Array.from({ length: 97 }, (_, q) => {
            const a = (q / 96) * Math.PI * 2;
            return tip(apply(m, [Math.cos(a), Math.sin(a)] as Vec2));
          });
          ink.group("ci");
          B.outline(ink, ring, { w: 2, vary: 0.25, step: 3, run: 70 });
          const a1 = apply(m, v1), a2 = apply(m, v2);
          ink.group("cd");
          B.stroke(ink, [tip([-a1[0], -a1[1]]), tip(a1)], 3, { taper: 14 });
          B.stroke(ink, [tip([-a2[0], -a2[1]]), tip(a2)], 1, { taper: 8, swell: false });
          const t1 = tip(a1), t2 = tip(a2), named = s >= 1.9;
          labels.push({ text: named ? `σ₁ = ${st.sigma[0].toFixed(2)}` : "v₁", x: t1[0] + 14, y: t1[1] - 10, align: "left", size: 25, weight: 500 });
          labels.push({ text: named ? `σ₂ = ${st.sigma[1].toFixed(2)}` : "v₂", x: t2[0] + 14, y: t2[1] - 10, align: "left", size: 25, weight: 500 });
          // the ellipse A's image: washed once it is in place
          if (stNow === 2) bands.push(ring);
        } else {
          // ---- Fig. 2, states IV–VI: the proof burnished and re-cut as A_k
          ink.group("pr");
          engraveImage(ink, reconstruct(decomp, k), ROWS, COLS, O2[0], O2[1], CELL, 6);
        }

        // ---- Fig. 3: the roundel
        const [rcx, rcy, rr] = ROUNDEL;
        if (stNow <= 2) {
          // the unit square and its image under the current stage, fitted to the roundel
          const sq: Vec2[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
          const img = sq.map((v) => apply(m, v));
          const all = [...sq, ...img];
          const xs = all.map((v) => v[0]), ys = all.map((v) => v[1]);
          const mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2;
          const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) || 1;
          const fit = ((rr - 22) * 2) / span;
          const at = (v: Vec2): Pt => [rcx + (v[0] - mx) * fit, rcy - (v[1] - my) * fit];
          ink.group("r3");
          B.outline(ink, sq.map(at), { w: 1.1, vary: 0.2, step: 3, run: 50 });
          B.outline(ink, img.map(at), { w: 2.2, vary: 0.25, step: 3, run: 60 });
          ink.group("r3h");
          B.hatch(ink, [img.map(at)], { angle: -0.7, spacing: fine ? 5 : 9, tone: () => 0.45, thr: 0.1, wMax: 1.1, wMin: 0.4, taper: 4, seed: 7 });
        } else {
          // the newest layer σ_k u_k v_kᵀ alone: u_k as a column, v_k as a row, and their weave
          const i = Math.min(k, decomp.sigma.length) - 1;
          const uk = decomp.u[i], vk = decomp.v[i], sigma = decomp.sigma[i];
          const upk = peak(uk), vpk = peak(vk);
          const half = 96;
          const wx0 = rcx - half, wy0 = rcy - half;
          const cw = (half * 2) / COLS, ch = (half * 2) / ROWS;
          const weave: Pt[] = [[wx0, wy0], [wx0 + half * 2, wy0], [wx0 + half * 2, wy0 + half * 2], [wx0, wy0 + half * 2]];
          const product = (x: number, y: number) => {
            const r = Math.floor((y - wy0) / ch), c = Math.floor((x - wx0) / cw);
            if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return 0;
            return sigma * uk[r] * vk[c];
          };
          ink.group("w1");
          B.hatch(ink, [weave], { angle: 0, spacing: fine ? 4 : 7, tone: (x: number, y: number) => Math.max(0, product(x, y)), thr: 0.02, wMax: 2.6, wMin: 0.3, taper: 4, seed: 11 });
          ink.group("w2");
          B.hatch(ink, [weave], { angle: Math.PI / 2, spacing: fine ? 4 : 7, tone: (x: number, y: number) => Math.max(0, -product(x, y)), thr: 0.02, wMax: 1.3, wMin: 0.3, taper: 4, seed: 12 });
          ink.group("uk");
          for (let r = 0; r < ROWS; r++) {
            const y = wy0 + (r + 0.5) * ch;
            B.stroke(ink, [[wx0 - 26, y], [wx0 - 2, y]], 0.5 + (Math.abs(uk[r]) / upk) * 3.4, { taper: 3, swell: false });
          }
          ink.group("vk");
          for (let c = 0; c < COLS; c++) {
            const x = wx0 + (c + 0.5) * cw;
            B.stroke(ink, [[x, wy0 - 26], [x, wy0 - 2]], 0.5 + (Math.abs(vk[c]) / vpk) * 3.4, { taper: 3, swell: false });
          }
          labels.push({ text: `u${sub(k)}`, x: wx0 - 32, y: wy0 + 24, align: "right", size: 22, weight: 500 });
          labels.push({ text: `v${sub(k)}`, x: wx0 + 22, y: wy0 - 34, align: "left", size: 22, weight: 500 });
        }

        ink.schedule("ci", 0, CUT_S * 0.6, { conc: 8 });
        ink.schedule("cd", CUT_S * 0.4, CUT_S, { conc: 6 });
        ink.schedule("pr", 0, CUT_S * 0.6, { conc: 8 });
        ink.schedule("r3", 0, CUT_S * 0.55, { conc: 7 });
        ink.schedule("r3h", CUT_S * 0.4, CUT_S, { conc: 40 });
        ink.schedule("w1", 0, CUT_S * 0.55, { conc: 7 });
        ink.schedule("w2", CUT_S * 0.35, CUT_S * 0.9, { conc: 40 });
        ink.schedule("uk", CUT_S * 0.5, CUT_S, { conc: 6 });
        ink.schedule("vk", CUT_S * 0.5, CUT_S, { conc: 6 });
        if (!fine) for (const g of ["ci", "cd", "pr", "r3", "r3h", "w1", "w2", "uk", "vk"]) ink.instant(g);
        ink.build();
        return { ink, labels, bands };
      };
      const measureCtx = document.createElement("canvas").getContext("2d") as CanvasRenderingContext2D;
      void measureCtx;

      const washFor = (dyn: Dyn): any => {
        const w: any = new Wash({ scale: 1.2 });
        dyn.bands.forEach((poly, i) => {
          const path = new Path2D();
          poly.forEach(([x, y], q) => (q ? path.lineTo(x, y) : path.moveTo(x, y)));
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
          placeTurns(sheet.layout);
          const reduced = sheet.reduced || sheet.still;
          const p = pull.value as number;
          const moving = pull.dragging || Math.abs(p - (pull.target as number)) > 0.002;
          const stNow = host.step;
          turnsEl.hidden = stNow < 3;
          let busy = t < 6;

          // ---- the teaching checks: the pure checkMet decides; the loop only feeds it
          const energy = energyKept(decomp, k);
          const mem = storage(ROWS, COLS, k);
          if (stNow === 4 && k >= ARCH_K && !archLogged) { archLogged = true; log("Round shapes need many layers."); }
          if (stNow === 5 && energy >= ENOUGH && !enoughLogged) { enoughLogged = true; log(`Most of it is in a few numbers: ${k} layers keep ${Math.round(energy * 100)} % of the ink.`); }
          if (!metNow && checkMet({ step: stNow, value: p, dragging: moving, kChanges, energy })) {
            metNow = true;
            setMet(true);
            log(MET_NOTE[stNow]);
          }
          const key = `${stNow}|${k}|${(stNow <= 2 ? Math.min(3, p * (STATIONS - 1)) : 0).toFixed(3)}|${metNow}`;

          // ---- ink: the border and the lettering
          const prog = (a: number, b: number) => (reduced ? 1 : clamp01((t - a) / b));
          border.draw(ctx);
          const [px0, , px1] = (L.plate ?? [0, 0, 1920, 1080]) as number[];
          engraveText(ctx, "PART II · LINEAR ALGEBRA", px0 + 48, 98, { size: 22, weight: 600, track: 0.16, align: "left", p: prog(0.2, 1.4) });
          engraveText(ctx, "PL. X.", px1 - 48, 100, { size: 30, weight: 600, track: 0.1, align: "right", p: prog(0.2, 1) });
          engraveText(ctx, "THE SINGULAR VALUE DECOMPOSITION.", 960, 150, { size: 50, weight: 600, track: 0.12, p: prog(0.4, 2.2) });
          engraveText(ctx, "How much of a matrix can you throw away?", 960, 192, { size: 26, italic: true, weight: 400, p: prog(2.0, 1.4) });
          const lab = (s: string, x: number, y: number, size: number, tt: number, o: object = {}) => engraveText(ctx, s, x, y, { size, weight: 600, track: 0.14, p: prog(tt, 1.2), ...o });
          const note = (s: string, x: number, y: number, size: number, tt: number, o: object = {}) => engraveText(ctx, s, x, y, { size, italic: true, weight: 400, p: prog(tt, 1.2), ...o });

          // ---- the figure: a trial proof while the hand moves, the fine proof cut when it rests
          let dyn: Dyn;
          let washT = -1;
          if (moving) {
            if (!trial || trial.key !== key) trial = { key, dyn: build(false) };
            dyn = trial.dyn;
            fineState = null;
            dyn.ink.draw(ctx, Infinity);
          } else {
            if (!fineState || fineState.key !== key) {
              const d = build(true);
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
          fig1.draw(ctx, reduced ? Infinity : t);

          // ---- the written parts of the figures
          for (const l of dyn.labels) engraveText(ctx, l.text, l.x, l.y, { size: l.size, italic: true, weight: l.weight, align: l.align, p: dp, font: GARAMOND });

          // ---- Fig. 1: the whole front at full rank
          lab("FIG. 1 · THE ORIGINAL", FIG1.cx, FIG1.cy + (ROWS * FIG1.cell) / 2 + 28, 17, 3.2);

          // ---- Fig. 2: the proof, and the tally of what these layers cost
          lab("FIG. 2 · THE PROOF", O2[0], O2[1] - (ROWS * CELL) / 2 - 20, 17, 3.0);
          if (stNow >= 3) {
            engraveText(ctx, `RANK ${k} · ${mem.factored.toLocaleString("en-GB")} OF ${mem.full.toLocaleString("en-GB")} NUMBERS · ${Math.round(energy * 100)} % OF THE INK`, O2[0], O2[1] + (ROWS * CELL) / 2 + 30, { size: 19, weight: 600, track: 0.14, p: prog(3.4, 1.2) });
          }

          // ---- Fig. 3: the roundel, the unit square or the plaid, and the leader
          const [rcx, rcy, rr] = ROUNDEL;
          roundelFrame(ctx, rcx, rcy, rr, { p: prog(3.4, 1.4), w: 2.8 });
          lab(stNow <= 2 ? "FIG. 3 · THE UNIT SQUARE" : "FIG. 3 · ONE LAYER", rcx, rcy + rr + 42, 17, 3.8);
          if (stNow >= 3) {
            const nl = wrapLines(ctx, `layer ${k}: a column pattern times a row pattern`, 400, { size: 20, italic: true, weight: 400 });
            nl.forEach((s: string, i: number) => note(s, rcx, rcy + rr + 78 + i * 25, 20, 4.0 + i * 0.4));
            leader(ctx, [O2[0] + (COLS * CELL) / 2, O2[1]], [rcx - rr - 1, rcy], { p: prog(3.6, 1.2), w: 1.0 });
          }

          // ---- the ruler and its six states
          const pr = prog(4.2, 1.6), w = RULER.x1 - RULER.x0;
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