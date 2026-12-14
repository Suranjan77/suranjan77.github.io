"use client";

/**
 * EntropyScene — the frame, not the pictures: a frozen granary layout, ten x-locked sack
 * handles wired into two share rows and P61's five seen flags, and the every-arrival step
 * contract. The sacks, walls, slates and wheel are drawn by the cards after this one.
 */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateHost, type PlateMount } from "@/viz/plate/PlateStage";
import { createPoint, createDial } from "@/viz/plate/controls/index.js";
import { BRIM_SLACK, LEVEL_SLACK, MOVED, checkMet, type Seen } from "./checks";
import { CROPS, FLOOR, crossEntropy, entropy, kl, perplexity, setProbability } from "./model";
import { BELIEF_SACK, CLOTH, TRUTH_SACK, drawFloor, drawGallery, drawGrain, polyPath, sackBody, sackMouth } from "./draw-granary";
import { drawWalls } from "./draw-walls";
import { GAP_CLOTH, SLAT_GAP, SLAT_PAID, SLAT_UNAVOIDABLE, drawGallerySlates, drawSlatFrames, formatBits, gapFill, slateBits } from "./draw-slats";
import { BRASS, FACE_R, LABEL_POS, WHEEL_C, drawWheel } from "./draw-wheel";
import {
  B,
  FONTS,
  PAL,
  SKETCH,
  Wash,
  borderInk,
  constructLine,
  coralCallout,
  engraveText,
  offsetBlock,
  sketchHandle,
  titleHighlight,
} from "@/viz/plate/engine/index.js";

/** The frozen layout — world 1920 × 1080. p64–p67 draw against these. */
const LAYOUT = {
  border: [70, 44, 1850, 1016],       // the plate's outer frame (corners)
  head: [120, 90],                    // Title + Question header
  floor: [160, 460, 1240, 940],       // granary floor corners (p64)
  gallery: [200, 138, 1240, 330],     // mezzanine plank gallery (p64)
  chalk: [1380, 160, 1815, 560],      // three chalk slats on the right wall (p66)
  wheel: [1500, 760, 80],             // transfer dial centre and radius (p67)
  legend: [1605, 635, 210, 310],      // KaTeX equations right of the wheel
} as const;

/** Sack columns and handle bands. The band bottom is exactly FLOOR and the top exactly
 *  1 − 4·FLOOR — brim and floor both sit on a band end. */
const XS = [300, 500, 700, 900, 1100] as const;
const PBAND = [560, 900] as const; // truth handles, inside the floor
const QBAND = [160, 310] as const; // belief handles, inside the gallery

const shareFromY = (y: number, b: readonly [number, number]) =>
  FLOOR + ((b[1] - y) / (b[1] - b[0])) * (1 - 5 * FLOOR);
const pct = (s: number) => { const t = (s * 100).toFixed(1); return t.endsWith(".0") ? t.slice(0, -2) : t; };

/** Where a share stands in its band — shareFromY turned around. The bands are linear, so the
 *  round trip is exact algebra; float dust lands far under any threshold on this plate. */
const yForShare = (s: number, b: readonly [number, number]) =>
  b[1] - ((s - FLOOR) / (1 - 5 * FLOOR)) * (b[1] - b[0]);

/** The two start rows and the handles' init places — printer-verified round trips. */
const P_START = [0.45, 0.25, 0.2, 0.07, 0.03] as const;
const Q_START = [0.5, 0.2, 0.15, 0.1, 0.05] as const;
const P_INIT: readonly (readonly [number, number])[] = [[300, 746.57], [500, 814.91], [700, 832], [900, 876.42], [1100, 890.09]];
const Q_INIT: readonly (readonly [number, number])[] = [[300, 234.77], [500, 280], [700, 287.54], [900, 295.08], [1100, 302.61]];
const BRIM_ROW = [1 - 4 * FLOOR, FLOOR, FLOOR, FLOOR, FLOOR]; // step four's given start

/** Crop names are engraved on the floor in front of the sacks — between the body lines
 *  (898) and the floor's edge (940). Centred by engraveText's default alignment. */
const NAME_Y = 928;

/** The leaning slates stand a hair below the sacks' body lines (312) — in front of them on
 *  the plank, their bases level so their lettering stays upright. */
const SLATE_BASE_Y = 382;

const freshSeen = (): Seen => ({ qMoved: false, poured: false, pNudged: false, pLevel: false, pCertain: false });

export default function EntropyScene() {
  const lesson = useMemo(() => findLesson("entropy-cross-entropy-kl"), []);
  const steps = lesson?.steps ?? [];
  // Pinned: a re-render must not remount the stage — PlateStage keys its mount effect on
  // the mount's identity, and a remount would lose every sack mid-story.
  const mount: PlateMount = useMemo(() => (host: PlateHost) => {
    let ink: B.Ink | null = null;
    let seen = freshSeen();
    let rowsP: number[] = [...P_START];
    let rowsQ: number[] = [...Q_START];
    // auto guards the programmatic writes (the registration feed and every arrival) so
    // they never raise a seen flag — only the reader's hand counts. p67's wheel pour
    // writes under this same guard.
    let auto = true;

    const sack = (i: number, row: "truth" | "belief", band: readonly [number, number], init: readonly [number, number]) =>
      createPoint(host.sheet, {
        // x locked to ±1 px around the column: vertical drag only. A zero-width band would
        // report aria-valuenow "NaN"; this stays a valid 50 and drifts at most 1 px.
        bounds: [XS[i] - 1, band[0], XS[i] + 1, band[1]],
        label: `${CROPS[i]}, ${row}`,
        valueText: (w: readonly [number, number]) => `${CROPS[i]}, ${row}: ${pct(shareFromY(w[1], band))} per cent`,
        init,
        draw: false, // p64 draws the sacks — they are the handles' pictures
      });

    const pHandles = CROPS.map((_, i) => sack(i, "truth", PBAND, P_INIT[i]));
    const qHandles = CROPS.map((_, i) => sack(i, "belief", QBAND, Q_INIT[i]));

    // Baselines for MOVED: where each sack stood when the step began.
    let baseP = P_INIT.map((pt) => shareFromY(pt[1], PBAND));
    let baseQ = Q_INIT.map((pt) => shareFromY(pt[1], QBAND));

    // The straw cloth: one tinted region per sack body, added once, painted once — drawn
    // under the ink with multiply. It never rebuilds; the stipple carries the height.
    const wash = new Wash({ scale: 1 });
    for (let i = 0; i < CROPS.length; i++) {
      const tBody = sackBody(XS[i], TRUTH_SACK);
      wash.add({ path: polyPath(tBody), polys: [tBody], color: CLOTH, alpha: 0.45 });
      const bBody = sackBody(XS[i], BELIEF_SACK);
      wash.add({ path: polyPath(bBody), polys: [bBody], color: CLOTH, alpha: 0.45 });
    }

    // The grain recut: stipple up to each handle's own y, memoised on the ys at two
    // decimals — the registration feed and repeated arrivals skip identical rebuilds;
    // every real move recuts, so the grain follows the spring frame by frame.
    let gInk: B.Ink | null = null;
    let grainKey = "";
    const recutGrain = () => {
      const ys = [...pHandles, ...qHandles].map((pt) => pt.value[1]);
      const key = ys.map((y) => y.toFixed(2)).join(",");
      if (key === grainKey) return;
      grainKey = key;
      gInk = new B.Ink();
      drawGrain(gInk, XS, ys.slice(0, 5), TRUTH_SACK.bottom, TRUTH_SACK.hw);
      drawGrain(gInk, XS, ys.slice(5), BELIEF_SACK.bottom, BELIEF_SACK.hw);
      gInk.build();
    };

    // The lesson's step, kept live for the picture: walls appear from step three on.
    let stepNow = 0;
    // The wall recut: four coursed rubble walls between the columns, keyed on the boolean
    // gate and the q handles' ys — p moves and two→three navigation skip for free; every
    // real q move re-courses them (probability.md line 350).
    let wInk: B.Ink | null = null;
    let wallKey = "";
    const recutWalls = () => {
      const shown = stepNow >= 2;
      const key = `${shown}|${qHandles.map((pt) => pt.value[1].toFixed(2)).join(",")}`;
      if (key === wallKey) return;
      wallKey = key;
      wInk = new B.Ink();
      if (shown) {
        const qShares = qHandles.map((pt) => shareFromY(pt.value[1], QBAND));
        drawWalls(wInk, XS, qShares);
      }
      wInk.build();
    };

    // The chalk slats' live numbers and the gap's wash. The fill is its own Wash instance —
    // items paint once and cache, so a changed height means a new item; memoised on the gap
    // at two decimals, a held-still plate skips the repaint. A shut gap (a fill under 2 px)
    // draws no item at all: the slat closes, honestly. The numbers read the handles' own ys,
    // like every other number on the plate — picture and speech cannot take different logs.
    let gapWash: Wash | null = null;
    let gapKey = "";
    const nums = { hp: 0, hq: 0, gap: 0 };
    const recutGap = () => {
      const ps = pHandles.map((pt) => shareFromY(pt.value[1], PBAND));
      const qs = qHandles.map((pt) => shareFromY(pt.value[1], QBAND));
      nums.hp = entropy(ps);
      nums.hq = crossEntropy(ps, qs);
      nums.gap = kl(ps, qs);
      const key = nums.gap.toFixed(2);
      if (key === gapKey) return;
      gapKey = key;
      gapWash = null;
      const poly = gapFill(SLAT_GAP, nums.gap);
      if (poly) {
        gapWash = new Wash({ scale: 1 });
        gapWash.add({ path: polyPath(poly), polys: [poly], color: GAP_CLOTH, alpha: 0.5, spill: 2.5, seed: 3 });
      }
    };

    // The wheel's brass face: one tinted disc tucked inside the inner rim's line, added once,
    // drawn multiply under the ink. Colour is the wheel's metal; the cuts are its picture.
    const brassWash = new Wash({ scale: 1 });
    const face = B.ellipsePts(WHEEL_C[0], WHEEL_C[1], FACE_R, FACE_R);
    brassWash.add({ path: polyPath(face as [number, number][]), polys: [face as [number, number][]], color: BRASS, alpha: 0.42 });

    const feed = () => {
      recutGrain(); // the stipple reads the handles' own ys — picture and speech agree
      recutWalls(); // the walls read the q handles' ys and the step gate
      recutGap();   // the slats' numbers and the gap's fill read both rows' ys
      host.report({
        met: checkMet({ step: host.step, controls: { p: rowsP, q: rowsQ }, seen }),
        notes: [],
      });
    };

    // The watcher C2's pattern made ordinary: read the share off y, let the other four
    // sacks flow through setProbability, count the hand. The witnesses read H itself, so
    // a flag and an engraving can never disagree (P61).
    const watchTruth = (i: number) => (w: readonly [number, number]) => {
      const s = shareFromY(w[1], PBAND);
      if (!auto) {
        rowsP = setProbability(rowsP, i, s);
        if (Math.abs(s - baseP[i]) >= MOVED) seen.pNudged = true;
        const h = entropy(rowsP);
        if (Math.abs(h - Math.log2(5)) <= LEVEL_SLACK) seen.pLevel = true;
        if (h <= BRIM_SLACK) seen.pCertain = true;
      }
      feed();
    };
    const watchBelief = (i: number) => (w: readonly [number, number]) => {
      const s = shareFromY(w[1], QBAND);
      if (!auto) {
        rowsQ = setProbability(rowsQ, i, s);
        if (Math.abs(s - baseQ[i]) >= MOVED) seen.qMoved = true;
      }
      feed();
    };

    // Tab order is the overlay's DOM order, and the design names it: truth row, then belief.
    pHandles.forEach((pt, i) => { host.controls.add(pt); pt.onChange(watchTruth(i)); });
    qHandles.forEach((pt, i) => { host.controls.add(pt); pt.onChange(watchBelief(i)); });

    // The transfer wheel: the eleventh slider, after the ten sacks — Tab walks the sacks
    // first, then the wheel (probability.md 330–331). Its arc runs from the top of the rim to
    // its bottom, so at the stop the grip sits in the chute's mouth; the span is exactly π,
    // inside dial.js's 2π. The scene draws its own grip (draw: false) — a crank on the spring.
    const wheel = createDial(host.sheet, {
      centre: [LAYOUT.wheel[0], LAYOUT.wheel[1]],
      radius: LAYOUT.wheel[2],
      min: 0,
      max: 1,
      from: -Math.PI / 2,
      to: Math.PI / 2,
      label: "pour the truth into the belief",
      valueText: (v: number) => `${Math.round(v * 100)} per cent poured`,
      init: 0,
      draw: false,
    });

    // The pour is a RISING crossing of POUR_AT, not a latch. dial.js snaps silently below
    // 1e-4 with no emit at the settle frame, so a crossing at exactly 1 would never be seen —
    // POUR_AT sits just under the stop, where emits still arrive on the spring's approach.
    // lastWheel moves BEFORE pour(), so the set-home re-entry mid-pour cannot see a stale low
    // value and pour twice; the spring-down after reset passes POUR_AT downward and never
    // crosses upward, so it never pours again.
    const POUR_AT = 0.99;
    let lastWheel = 0;
    const pour = () => {
      seen.poured = true;      // the wheel's own fact — raised by the pour itself (P61)
      auto = true;             // hold the guard over every write below: no frame counts a hand
      rowsQ = [...rowsP]; // the truth row lands in the belief row whole — instant, like every
                          // programmatic write on this plate: P63's arrivals land the same way
      for (let i = 0; i < CROPS.length; i++) qHandles[i].set([XS[i], yForShare(rowsP[i], QBAND)]);
      auto = false;            // guard down inside one synchronous block
      wheel.set(0, false);     // the wheel springs home — its design motion (probability.md 321)
      feed();                  // report once: poured true, rows copied, no drag fact raised
    };
    const watchWheel = (v: number) => {
      const crossed = lastWheel < POUR_AT && v >= POUR_AT;
      lastWheel = v;
      if (crossed) pour();
    };
    host.controls.add(wheel);
    wheel.onChange(watchWheel);

    // Every arrival resets the flags before any write, so an arrival never counts as a
    // hand. Step zero stands both rows on their starts; step four fills the wheat sack to
    // the brim — the band's top — and floors the rest, while q keeps whatever the reader
    // left. Steps one and two keep the reader's state; only the flags reset.
    host.onStep((step) => {
      seen = freshSeen();
      auto = true;
      stepNow = step; // the picture reads it: walls from step three on (index 2)
      if (step === 0) {
        pHandles.forEach((pt, i) => pt.set(P_INIT[i]));
        qHandles.forEach((pt, i) => pt.set(Q_INIT[i]));
        rowsP = [...P_START];
        rowsQ = [...Q_START];
      } else if (step === 3) {
        pHandles[0].set([XS[0], PBAND[0]]);
        pHandles.slice(1).forEach((pt) => pt.set([pt.value[0], PBAND[1]]));
        rowsP = [...BRIM_ROW];
      }
      baseP = pHandles.map((pt) => shareFromY(pt.value[1], PBAND));
      baseQ = qHandles.map((pt) => shareFromY(pt.value[1], QBAND));
      auto = false;
      feed();
    });

    // Cut inside the mount: createSheet runs its build before the mount lands, so a scene
    // that waits for build() draws nothing until an orientation flip.
    const cut = () => {
      ink = new B.Ink();
      borderInk(ink, [...LAYOUT.border]);
      // The granary's static picture — world units, cut once, refit-safe.
      drawFloor(ink, LAYOUT.floor);
      drawGallery(ink, LAYOUT.gallery);
      for (let i = 0; i < CROPS.length; i++) {
        B.outline(ink, sackBody(XS[i], TRUTH_SACK), { w: 1.7 });
        B.outline(ink, sackMouth(XS[i], TRUTH_SACK), { w: 1.3, run: 0 });
        B.outline(ink, sackBody(XS[i], BELIEF_SACK), { w: 1.7 });
        B.outline(ink, sackMouth(XS[i], BELIEF_SACK), { w: 1.3, run: 0 });
      }
      drawSlatFrames(ink);               // the three plaster boards on the right wall
      drawGallerySlates(ink, XS, SLATE_BASE_Y); // five leaning slates in the gallery
      drawWheel(ink); // the brass transfer wheel and its feed-chute, under the rim's own lines
      ink.instant("main");
      ink.build();
    };
    cut();
    host.legend(LAYOUT.legend);
    host.ready();
    return {
      build() { cut(); },
      draw(ctx: CanvasRenderingContext2D) {
        if (!ink) return false;

        // ---- Layer 1: Off-register chalky colour blocks (strictly UNDER graphite)
        titleHighlight(ctx, LAYOUT.head[0], LAYOUT.head[1], "ENTROPY,", { size: 26, track: 0.12 });

        if (nums.gap > 0.02) {
          offsetBlock(
            ctx,
            [
              [SLAT_GAP[0], SLAT_GAP[1]],
              [SLAT_GAP[2], SLAT_GAP[1]],
              [SLAT_GAP[2], SLAT_GAP[3]],
              [SLAT_GAP[0], SLAT_GAP[3]],
            ],
            SKETCH.coral,
            { dx: 5, dy: 4, alpha: 0.2, seed: 9 },
          );
        }

        // ---- Layer 2: Light construction graphite probability reference lines (0.20, 0.50, 1.00)
        const refProbs: readonly [number, string][] = [
          [0.2, "0.20"],
          [0.5, "0.50"],
          [1 - 4 * FLOOR, "1.00"],
        ];
        for (const [prob, lbl] of refProbs) {
          const yT = yForShare(prob, PBAND);
          constructLine(ctx, [215, yT], [1185, yT], { overshoot: 8, dashed: true, alpha: 0.45 });
          engraveText(ctx, lbl, 206, yT + 4, {
            font: FONTS.roman,
            size: 12,
            color: PAL.inkSoft,
            align: "right",
          });
          const yB = yForShare(prob, QBAND);
          constructLine(ctx, [215, yB], [1185, yB], { overshoot: 8, dashed: true, alpha: 0.45 });
          engraveText(ctx, lbl, 192, yB + 4, {
            font: FONTS.roman,
            size: 12,
            color: PAL.inkSoft,
            align: "right",
          });
        }

        // ---- Layer 3: Plotted ink, wash, and lettering
        wash.draw(ctx, Infinity); // the cloth tints under the ink — multiply
        brassWash.draw(ctx, Infinity); // the wheel's metal under its cuts — multiply, painted whole
        ink.draw(ctx, Infinity);
        gInk?.draw(ctx, Infinity); // recut with every move — drawn whole, never grown
        wInk?.draw(ctx, Infinity); // the walls stand over the grain, under the letters
        gapWash?.draw(ctx, Infinity); // the gap's pigment on the middle slat — multiply, painted whole
        engraveText(ctx, "ENTROPY, CROSS-ENTROPY AND KL", LAYOUT.head[0], LAYOUT.head[1], { font: FONTS.roman, size: 26, weight: 600, track: 0.12, align: "left" });
        engraveText(ctx, "How many bits does surprise cost — and what do you pay for a wrong belief?", LAYOUT.head[0], LAYOUT.head[1] + 26, { font: FONTS.roman, size: 17, italic: true, weight: 400, align: "left" });
        for (let i = 0; i < CROPS.length; i++) {
          engraveText(ctx, CROPS[i], XS[i], NAME_Y, { font: FONTS.roman, size: 17, track: 0.12 });
        }
        // The chalk slats: labels left-aligned cleanly inside the left edge, live numbers right-aligned.
        engraveText(ctx, "unavoidable H(p)", 1412, 234, { font: FONTS.roman, size: 16, track: 0.05, align: "left" });
        engraveText(ctx, formatBits(nums.hp), 1800, 237, { font: FONTS.roman, size: 23, align: "right" });
        engraveText(ctx, "KL gap", 1412, 366, { font: FONTS.roman, size: 16, track: 0.05, align: "left" });
        engraveText(ctx, formatBits(nums.gap), 1800, 369, { font: FONTS.roman, size: 23, align: "right" });
        engraveText(ctx, "paid H(p, q)", 1412, 498, { font: FONTS.roman, size: 16, track: 0.05, align: "left" });
        engraveText(ctx, formatBits(nums.hq), 1800, 501, { font: FONTS.roman, size: 23, align: "right" });
        engraveText(ctx, `perplexity · 2^${nums.hq.toFixed(2)}`, 1800, 524, { font: FONTS.roman, size: 12, align: "right" });
        engraveText(ctx, "measured in bits (log base 2); 0.001 floor keeps surprise finite", 1604, 582, { font: FONTS.roman, size: 12, italic: true, track: 0.02 });
        // A slate centred neatly below each belief sack on the mezzanine fascia — zero sack overlap.
        for (let i = 0; i < CROPS.length; i++) {
          const q = shareFromY(qHandles[i].value[1], QBAND);
          engraveText(ctx, slateBits(q), XS[i], SLATE_BASE_Y - 16, { font: FONTS.roman, size: 13, track: 0.02 });
        }
        engraveText(ctx, "the transfer wheel", LABEL_POS[0], LABEL_POS[1], { font: FONTS.roman, size: 14, track: 0.1 });

        // ---- Layer 4: Coral explaining callout & tactile sketchHandles
        coralCallout(
          ctx,
          [SLAT_GAP[0] + 4, (SLAT_GAP[1] + SLAT_GAP[3]) / 2],
          [980, 396],
          [
            "KL gap = extra bits paid",
            nums.gap > 0.02
              ? `Wrong belief q costs +${formatBits(nums.gap)} extra.`
              : "Belief q matches truth p (0 extra bits).",
          ],
          { size: 14, curve: 14 },
        );

        for (const pt of pHandles) {
          sketchHandle(ctx, pt.value[0], pt.value[1], { active: pt.dragging, r: 8.5 });
        }
        for (const pt of qHandles) {
          sketchHandle(ctx, pt.value[0], pt.value[1], { active: pt.dragging, r: 8.5 });
        }
        const [gx, gy] = wheel.position();
        sketchHandle(ctx, gx, gy, { active: wheel.dragging, r: 10.5 });

        return false;
      },
    };
  }, []);
  return <PlateStage mount={mount} label="Entropy, cross-entropy and KL" steps={steps} />;
}
