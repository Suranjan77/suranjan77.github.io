"use client";

/**
 * Bayes' rule — PL. II (docs/plates/part-1-probability.md).
 *
 * A thousand people, each a small engraved square in a 40 × 25 grid. The ill
 * carry two crossing families of hatching, the well one; a positive test lays
 * the wash. Then everyone without the wash is burnished out, and what is left is
 * the posterior, counted rather than computed. Fig. 1 holds two measuring rods,
 * prior and posterior; Fig. 3 gathers the washed squares into one block, ill
 * ones first, and writes the count.
 *
 * The pull's six stations are the lesson's six observations:
 *   0. I    the population: prevalence 1 %, ten squares cross-hatched.
 *   1. II   the test finds the ill: nine of the ten washed, one missed.
 *   2. III  false alarms: fifty well squares washed too.
 *   3. IV   the posterior: every unwashed square burnished out; the roundel counts.
 *   4. V    a commoner illness: pulling IV → V raises the prevalence to 20 %.
 *   5. VI   test again: back at 1 %, the 59 positives tested again in the roundel.
 *
 * Every square is a stamp: one of six engraved variants (outline and one hatch
 * family), plus a second family for the ill, cut at its own time. When a square
 * changes what it is, it alone is burnished and re-cut; the grid's first cut and
 * every arrival sweep across it column by column.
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
import {
  BASE,
  GRID_COLS,
  GRID_ROWS,
  POPULATION,
  Role,
  STATIONS,
  assignRoles,
  countedPosterior,
  expectedCounts,
  prevalenceAt,
  secondTest,
  type Counts,
} from "./model";

const LABEL = "Bayes' rule: drag the mark along the ruler to test a thousand people and count how many of the positives are ill";

// ---------- the plate's layout (landscape world, 1920 × 1080; desktop first) ----------
const CELL = 18; // a square's side
const PITCH = 22; // CELL + a 4-unit gap
const GRID_X = 506, GRID_Y = 238; // the grid's top-left corner
const GRID_W = GRID_COLS * PITCH - (PITCH - CELL), GRID_H = GRID_ROWS * PITCH - (PITCH - CELL);
const RODS = { x: [232, 396], top: 300, bottom: 640 }; // Fig. 1: prior, posterior
const ROUNDEL = [1614, 470, 172] as const;
const BLOCK_BOX = { w: 236, h: 150 }; // the roundel's block of washed squares fits in this
const RULER = { x0: 560, x1: 1360, y: 968 };
// the ruler's names, shortened where the design's would touch their neighbours
const NAMES = ["the population", "finds the ill", "false alarms", "the posterior", "commoner illness", "test again"];
const ROM = ["I", "II", "III", "IV", "V", "VI"];
const VARIANTS = 6; // engraved stamps, so the grid isn't one square repeated
const WASH_ALPHA = 0.42;
const CUT_IN = 2.6; // seconds for the burin's first sweep across the grid
const CUT_S = 0.9; // seconds for an arrival's sweep
const STAMP_S = 0.45; // seconds the burin takes over one square

const MET_NOTE = [
  "Ten squares of a thousand are cross-hatched: before any test, the chance that a person is ill is 1%.",
  "Nine of the ten ill squares are washed and one is not: the test finds nine ill people in ten and misses the tenth.",
  "Fifty well squares are washed against nine ill ones: when the illness is rare, false alarms outnumber the true positives.",
  "Of the 59 people who test positive, 9 are ill: about 15%, counted rather than computed.",
  "The evidence did not change, the prior did, and the posterior followed it.",
  "After two positive tests, 8 of the 11 who remain are ill: the first posterior became the second test's prior.",
];

const stationOf = (p: number) => Math.max(0, Math.min(STATIONS - 1, Math.round(p * (STATIONS - 1))));
const cellXY = (i: number) => [GRID_X + (i % GRID_COLS) * PITCH, GRID_Y + Math.floor(i / GRID_COLS) * PITCH] as const;
const isIll = (r: number) => r === Role.TruePositive || r === Role.FalseNegative;
const isPositive = (r: number) => r === Role.TruePositive || r === Role.FalsePositive;
const pct = (v: number) => `${Math.round(v * 100)} %`;

/** The stamps: outline + one family for everyone; the crossing family for the ill. */
function cutStamps() {
  const sq = [[0, 0], [CELL, 0], [CELL, CELL], [0, CELL]];
  const well: any[] = [], ill: any[] = [];
  for (let v = 0; v < VARIANTS; v++) {
    const a = new B.Ink();
    B.outline(a, sq, { w: 1.05, vary: 0.3, step: 2, run: 0, seed: 3 + v });
    B.hatch(a, [sq], { angle: -0.72, spacing: 3.3, tone: () => 0.55, thr: 0.1, wMax: 0.85, wMin: 0.3, taper: 3, seed: 11 + v });
    a.schedule("main", 0, STAMP_S, { conc: 3 });
    a.build();
    well.push(a);
    const b = new B.Ink();
    B.hatch(b, [sq], { angle: 0.72, spacing: 3.0, tone: () => 0.7, thr: 0.1, wMax: 1.0, wMin: 0.35, taper: 3, seed: 29 + v });
    b.schedule("main", 0, STAMP_S, { conc: 3 });
    b.build();
    ill.push(b);
  }
  return { well, ill };
}

/** A wash over a set of squares (each [x, y, side]). */
function washOver(rects: readonly (readonly [number, number, number])[], origin: readonly [number, number]) {
  if (!rects.length) return null;
  const path = new Path2D();
  const polys = rects.map(([x, y, s]) => {
    path.rect(x, y, s, s);
    return [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];
  });
  const w = new Wash({ scale: 1.4 });
  w.add({ path, polys, color: PIGMENT.probability, alpha: WASH_ALPHA, origin: [...origin], t0: 0, dur: 1.4, seed: 4, spill: 1.1, backruns: 0, pool: 0.35 } as any);
  return w;
}

/** The roundel's block: n squares in rows, sized to fit BLOCK_BOX. */
function blockLayout(n: number) {
  let best = { cols: 1, pitch: 1 };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const pitch = Math.min(PITCH, BLOCK_BOX.w / cols, BLOCK_BOX.h / rows);
    if (pitch > best.pitch) best = { cols, pitch };
  }
  return best;
}

export default function BayesScene() {
  const { report } = useLesson();
  const lesson = useMemo(() => findLesson("bayes-rule"), []);
  const steps = useMemo(() => lesson?.steps ?? [], [lesson]);
  const question = lesson?.question ?? "How should a piece of evidence change what you believe?";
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

      const stamps = cutStamps();
      const first = expectedCounts(BASE, POPULATION);
      const firstRoles = assignRoles(first);
      const again = secondTest(first);

      // ---------- what each square shows, and when the burin last cut it ----------
      // shown: -1 burnished out, else 0 well / 1 ill. wellAt / illAt: its cut times.
      const shown = new Int8Array(POPULATION).fill(-2);
      const wellAt = new Float64Array(POPULATION).fill(-1e9);
      const illAt = new Float64Array(POPULATION).fill(-1e9);
      let lastSt = -1, sweepT0 = 0, sweepDur = CUT_IN, firstCut = true;
      let rolesKey = "", roles = firstRoles, counts: Counts = first;
      let gridWash: any = null, gridWashKey = "", gridWashT0 = 0, gridWashBuilt = -1;
      let blockWash: any = null, blockWashKey = "", blockWashT0 = 0;
      let roundelT0 = -1;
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

          // ---- the population at this pull: the prevalence, the counts, who is who
          const prior = prevalenceAt(p);
          const c = expectedCounts({ ...BASE, prevalence: prior }, POPULATION);
          const key = `${c.truePositive}-${c.falseNegative}-${c.falsePositive}`;
          if (key !== rolesKey) {
            rolesKey = key;
            counts = c;
            roles = key === `${first.truePositive}-${first.falseNegative}-${first.falsePositive}` ? firstRoles : assignRoles(c);
          }
          const posterior = countedPosterior(counts);

          // ---- an arrival sweeps the grid: squares that change are cut column by column
          if (st !== lastSt) {
            lastSt = st;
            sweepT0 = reduced ? -1e4 : t + (firstCut ? 1.4 : 0);
            sweepDur = firstCut ? CUT_IN : CUT_S;
            firstCut = false;
            roundelT0 = -1;
          }
          // IV and VI show only the positives; elsewhere everyone stands
          const onlyPositives = st === 3 || st === 5;
          const washFP = st >= 2; // II washes only the ill who tested positive
          for (let i = 0; i < POPULATION; i++) {
            const r = roles[i];
            const want = onlyPositives && !isPositive(r) ? -1 : isIll(r) ? 1 : 0;
            if (want === shown[i]) continue;
            const col = i % GRID_COLS, row = Math.floor(i / GRID_COLS);
            const when = Math.max(t, sweepT0) + (reduced ? 0 : ((col + row * 0.25) / (GRID_COLS + GRID_ROWS * 0.25)) * sweepDur);
            const at = reduced ? -1e4 : when;
            if (want >= 0 && shown[i] < 0) wellAt[i] = at; // a burnished square is re-cut whole
            if (want === 1 && shown[i] !== 1) illAt[i] = at; // the crossing family is added
            shown[i] = want;
          }

          if (!metNow && checkMet({ step: host.step, value: p, dragging: pull.dragging, prior })) {
            metNow = true;
            setMet(true);
            log(MET_NOTE[host.step]);
          }

          // ---- ink: the border and the lettering
          border.draw(ctx);
          const [px0, , px1] = (L.plate ?? [0, 0, 1920, 1080]) as number[];
          engraveText(ctx, "PART I · PROBABILITY", px0 + 48, 98, { size: 22, weight: 600, track: 0.16, align: "left", p: k(0.2, 1.4) });
          engraveText(ctx, "PL. II.", px1 - 48, 100, { size: 30, weight: 600, track: 0.1, align: "right", p: k(0.2, 1) });
          engraveText(ctx, "BAYES' RULE.", 960, 150, { size: 50, weight: 600, track: 0.12, p: k(0.4, 2.2) });
          engraveText(ctx, question, 960, 192, { size: 26, italic: true, weight: 400, p: k(2.0, 1.4) });

          // ---- Fig. 2: the wash under the ink, then every square's stamp
          {
            const rects: [number, number, number][] = [];
            for (let i = 0; i < POPULATION; i++) {
              const r = roles[i];
              if (r === Role.TruePositive || (washFP && r === Role.FalsePositive)) {
                const [x, y] = cellXY(i);
                rects.push([x, y, CELL]);
              }
            }
            const wkey = st === 0 ? "" : `${st}|${rolesKey}|${washFP}`;
            const stationChanged = gridWashBuilt !== st;
            if (wkey !== gridWashKey) {
              // a new station lays the wash afresh; pulling between IV and V only adds squares
              if (stationChanged || !pull.dragging || t - gridWashT0 > 0.12) {
                gridWashKey = wkey;
                gridWash = wkey ? washOver(rects, [GRID_X + GRID_W / 2, GRID_Y + GRID_H / 2]) : null;
                gridWashT0 = stationChanged ? Math.max(t, sweepT0 + sweepDur * 0.5) : t - 10;
                gridWashBuilt = st;
              }
            }
            if (gridWash) {
              const wt = reduced ? 10 : t - gridWashT0;
              if (wt > 0) gridWash.draw(ctx, wt);
              if (wt < 1.5) busy = true;
            }
          }
          for (let i = 0; i < POPULATION; i++) {
            if (shown[i] < 0) continue;
            const [x, y] = cellXY(i);
            const tw = t - wellAt[i];
            if (tw <= 0) { busy = true; continue; }
            if (tw < STAMP_S) busy = true;
            stamps.well[i % VARIANTS].draw(ctx, tw, { view: null, dx: x, dy: y });
            if (shown[i] === 1) {
              const ti = t - illAt[i];
              if (ti > 0) stamps.ill[(i * 7) % VARIANTS].draw(ctx, ti, { view: null, dx: x, dy: y });
              if (ti < STAMP_S) busy = true;
            }
          }

          const pos = counts.truePositive + counts.falsePositive;
          const ill = counts.truePositive + counts.falseNegative;
          const tally =
            st === 0 ? `ill ${ill} · well ${(POPULATION - ill).toLocaleString()}`
            : st === 1 ? `ill ${ill} · washed ${counts.truePositive} · missed ${counts.falseNegative}`
            : st === 5 ? `positive ${pos} · tested again: positive ${again.truePositive + again.falsePositive}, ill ${again.truePositive}`
            : `ill ${ill} · positive ${pos} · ill and positive ${counts.truePositive}`;
          engraveText(ctx, "FIG. 2 · THE THOUSAND", GRID_X + GRID_W / 2, GRID_Y + GRID_H + 40, { size: 17, weight: 600, track: 0.14, p: k(3.0, 1.2) });
          engraveText(ctx, tally, GRID_X + GRID_W / 2, GRID_Y + GRID_H + 68, { size: 19, italic: true, weight: 400, p: k(3.2, 1) });

          // ---- Fig. 1: belief, on two measuring rods
          {
            const fig1 = k(2.6, 1.2);
            const yOf = (v: number) => RODS.bottom - v * (RODS.bottom - RODS.top);
            // VI: the first posterior is the second test's prior
            const vals: (number | null)[] =
              st === 5 ? [countedPosterior(first), countedPosterior(again)] : [prior, st >= 3 ? posterior : null];
            ctx.save();
            ctx.globalAlpha = fig1;
            ctx.strokeStyle = PAL.ink;
            ctx.lineCap = "butt";
            for (const x of RODS.x) {
              ctx.lineWidth = 1.6;
              ctx.beginPath(); ctx.moveTo(x, RODS.bottom); ctx.lineTo(x, RODS.top); ctx.stroke();
              ctx.lineWidth = 0.7;
              ctx.beginPath(); ctx.moveTo(x + 5, RODS.bottom); ctx.lineTo(x + 5, RODS.top); ctx.stroke();
              for (let j = 0; j <= 10; j++) {
                const major = j % 5 === 0;
                ctx.lineWidth = major ? 1.4 : 0.7;
                ctx.beginPath(); ctx.moveTo(x - (major ? 12 : 7), yOf(j / 10)); ctx.lineTo(x, yOf(j / 10)); ctx.stroke();
              }
            }
            ctx.restore();
            for (const x of RODS.x) {
              for (const j of [0, 5, 10]) engraveText(ctx, `${j * 10}`, x - 18, yOf(j / 10) + 6, { size: 15, italic: true, weight: 400, align: "right", p: fig1 });
            }
            vals.forEach((v, j) => {
              if (v == null) return;
              const x = RODS.x[j], y = yOf(v);
              ctx.save();
              ctx.globalAlpha = fig1;
              ctx.fillStyle = PAL.ink;
              ctx.beginPath(); ctx.moveTo(x + 7, y); ctx.lineTo(x + 19, y - 6); ctx.lineTo(x + 19, y + 6); ctx.closePath(); ctx.fill();
              ctx.restore();
              engraveText(ctx, pct(v), x + 25, y + 6, { size: 19, italic: true, weight: 500, align: "left", p: fig1 });
            });
            engraveText(ctx, "PRIOR", RODS.x[0], RODS.bottom + 32, { size: 15, weight: 600, track: 0.12, p: fig1 });
            engraveText(ctx, "POSTERIOR", RODS.x[1], RODS.bottom + 32, { size: 15, weight: 600, track: 0.12, p: fig1 });
            engraveText(ctx, "FIG. 1 · BELIEF", (RODS.x[0] + RODS.x[1]) / 2, RODS.bottom + 72, { size: 17, weight: 600, track: 0.14, p: k(3.0, 1.2) });
            const rodNote = st === 5 ? "the first posterior is the new prior" : st >= 3 ? "positive: ill over all positive" : "no one counted yet";
            engraveText(ctx, rodNote, (RODS.x[0] + RODS.x[1]) / 2, RODS.bottom + 100, { size: 18, italic: true, weight: 400, p: k(3.2, 1.2) });
          }

          // ---- Fig. 3: the washed squares, counted — cut from IV on
          const [rcx, rcy, rr] = ROUNDEL;
          roundelFrame(ctx, rcx, rcy, rr, { p: k(3.4, 1.4), w: 2.8 });
          if (st >= 3) { if (roundelT0 < 0) roundelT0 = Math.max(t, sweepT0); } else roundelT0 = -1;
          const rp = roundelT0 < 0 ? 0 : reduced ? 1 : Math.max(0, Math.min(1, (t - roundelT0) / 1.4));
          if (rp > 0 && rp < 1) busy = true;
          if (roundelT0 >= 0) {
            // the block: ill ones first. VI: the 59 positives, washed by the second test.
            const blk = st === 5 ? again : counts;
            const n = st === 5 ? blk.truePositive + blk.falseNegative + blk.falsePositive + blk.trueNegative : blk.truePositive + blk.falsePositive;
            const nIll = st === 5 ? blk.truePositive + blk.falseNegative : blk.truePositive;
            const washed = (j: number) => (st === 5 ? j < blk.truePositive || (j >= nIll && j < nIll + blk.falsePositive) : true);
            const { cols, pitch } = blockLayout(n);
            const rows = Math.ceil(n / cols);
            const s = (pitch * CELL) / PITCH / CELL; // the stamp's scale in the block
            const bx0 = rcx - (cols * pitch - (pitch - pitch * (CELL / PITCH))) / 2;
            const by0 = rcy - 34 - (rows * pitch) / 2;
            const at = (j: number) => [bx0 + (j % cols) * pitch, by0 + Math.floor(j / cols) * pitch] as const;
            const bkey = `${st === 5}|${n}|${nIll}`;
            if (bkey !== blockWashKey) {
              blockWashKey = bkey;
              const rects: [number, number, number][] = [];
              for (let j = 0; j < n; j++) if (washed(j)) { const [x, y] = at(j); rects.push([x, y, CELL * s]); }
              blockWash = washOver(rects, [rcx, rcy - 34]);
              blockWashT0 = pull.dragging && st !== 5 ? t - 10 : roundelT0 + 0.6;
            }
            ctx.save();
            ctx.beginPath();
            ctx.arc(rcx, rcy, rr - 4, 0, Math.PI * 2);
            ctx.clip();
            if (blockWash) {
              const wt = reduced ? 10 : t - blockWashT0;
              if (wt > 0) blockWash.draw(ctx, wt);
              if (wt < 1.5) busy = true;
            }
            const tr = reduced ? 10 : t - roundelT0;
            for (let j = 0; j < n; j++) {
              const [x, y] = at(j);
              const tj = tr - (j / Math.max(1, n)) * 0.8;
              if (tj <= 0) continue;
              ctx.save();
              ctx.translate(x, y);
              ctx.scale(s, s);
              stamps.well[j % VARIANTS].draw(ctx, tj, { view: null });
              if (j < nIll) stamps.ill[(j * 7) % VARIANTS].draw(ctx, tj, { view: null });
              ctx.restore();
            }
            ctx.restore();
            const num = blk.truePositive;
            const den = st === 5 ? blk.truePositive + blk.falsePositive : n;
            engraveText(ctx, `${num} of ${den} = ${pct(num / Math.max(1, den))}`, rcx, rcy + 106, { size: 26, weight: 500, p: rp });
            engraveText(ctx, st === 5 ? "washed again, of the 59" : "ill, of the washed", rcx, rcy + 134, { size: 17, italic: true, weight: 400, p: rp });
            // a leader from a washed square near the grid's right edge to the roundel's rim
            let anchor = 0, bestScore = -Infinity;
            for (let i = 0; i < POPULATION; i++) {
              if (!isPositive(roles[i])) continue;
              const score = (i % GRID_COLS) - Math.abs(Math.floor(i / GRID_COLS) - GRID_ROWS * 0.45) * 0.6;
              if (score > bestScore) { bestScore = score; anchor = i; }
            }
            const [ax, ay] = cellXY(anchor);
            const from = [ax + CELL + 3, ay + CELL / 2];
            const dx = rcx - from[0], dy = rcy - from[1], dl = Math.hypot(dx, dy) || 1;
            leader(ctx, from, [rcx - (dx / dl) * (rr + 1), rcy - (dy / dl) * (rr + 1)], { p: rp, w: 1.0 });
            const title = st === 5 ? "FIG. 3 · THE POSITIVES, TESTED AGAIN" : "FIG. 3 · THE WASHED, COUNTED";
            engraveText(ctx, title, rcx, rcy + rr + 42, { size: 17, weight: 600, track: 0.14, p: rp });
            const noteStr =
              st === 5
                ? "The 59 positives, tested again: 8 of the 9 ill are washed again, and 3 of the 50 well."
                : "Only the washed squares, ill ones first: the posterior is a count of the people who are left.";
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
