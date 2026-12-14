"use client";

/**
 * MaximumLikelihoodScene — the frame, not the pictures: a frozen rack-yard layout, the
 * design's five controls wired into one state seen three ways (carriage = μ on the rail,
 * wheel = σ on the board, map star = both at once), P81's four seen flags raised by hand
 * only, the every-arrival START contract, and the settled poll. The floor, heaps, rack,
 * stems, scale, furrows, bellows and lever are drawn by the cards after this one.
 */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateHost, type PlateMount } from "@/viz/plate/PlateStage";
import { createChoice, createDial, createHold, createPoint } from "@/viz/plate/controls/index.js";
import { MESH_SLACK, MESHES, START, checkMet, type Seen } from "./checks";
import { gradient, logLikelihood, makeData, mle } from "./model";
import { drawAxis, drawCalledSack, drawMounds, drawWaitingSack } from "./draw-floor";
import { BELLY, MESH_WASH, drawRack, nearestMeshIndex, sieveSilhouette } from "./draw-rack";
import { CROWN_Y, SACK_BASE_Y, drawStem, hungSigma, stemLength } from "./draw-stems";
import { FACE_X, FACE_Y, drawBalance, faceLabel } from "./draw-scale";
import {
  MAP_FOOTNOTE, MAP_FOOT_X, MAP_FOOT_SIZE, MAP_FOOT_Y, MAP_INSET,
  drawCarvedStar, drawFurrows, drawHandleStar, drawMapFrame, drawTicks,
} from "./draw-map";
import { drawBellows } from "./draw-bellows";
import { drawLever, LEVER, LEVER_LABELS } from "./draw-lever";
import {
  B,
  FONTS,
  SKETCH,
  Wash,
  borderInk,
  constructCircle,
  constructCross,
  constructGrid,
  constructLine,
  coralCallout,
  coralLine,
  engraveText,
  offsetBlock,
  sketchHandle,
  titleHighlight,
} from "@/viz/plate/engine/index.js";

/** The frozen layout — world 1920 × 1080. P84–P90 draw against these (extend here if a
 *  figure needs more). Deviations from the design are recorded in the card header. */
const LAYOUT = {
  border: [70, 44, 1850, 1016],        // the plate's outer frame (corners)
  head: [120, 90],                     // Title + Question header
  axis: [200, 900, 1700, 930],         // floor axis band, engraved -4..6
  rack: [240, 150, 1660, 480],         // racking frame
  railY: 300,
  board: [1380, 160, 1660, 290],       // spare meshes board
  wheel: [1560, 225, 60],              // mesh dial centre and radius
  balance: [1690, 380, 1815, 570],     // the balance inside SAFE
  map: MAP_INSET,
  bellows: [1230, 640, 55],
  lever: [240, 945, 620, 990],
  legend: [120, 148, 355, 130],        // KaTeX equations in upper-left clearing
} as const;

/** The three coordinate maps. μ −4…6 spans x 200…1700 on the rail and axis (150 px per unit)
 *  and x 1560…1800 on the map star band (24 px per unit); σ MESHES[4]…MESHES[0] runs down
 *  y 630…820 (top coarse, bottom fine). Round trips are exact to printer precision. */
const MU_LO = -4;
const MU_HI = 6;
const xForMu = (mu: number) => 200 + ((mu - MU_LO) / (MU_HI - MU_LO)) * 1500;
const muForX = (x: number) => MU_LO + ((x - 200) / 1500) * (MU_HI - MU_LO);
const starX = (mu: number) => 1560 + ((mu - MU_LO) / (MU_HI - MU_LO)) * 240;
const muForStarX = (x: number) => MU_LO + ((x - 1560) / 240) * (MU_HI - MU_LO);
const starY = (sigma: number) =>
  820 - ((sigma - MESHES[0]) / (MESHES[MESHES.length - 1] - MESHES[0])) * 190;
const sigForY = (y: number) =>
  MESHES[0] + ((820 - y) / 190) * (MESHES[MESHES.length - 1] - MESHES[0]);

/** The day being weighed — the same fixture literals checks.ts pins (P80's seeds). */
const dataFor = (outlier: boolean): readonly number[] =>
  outlier ? makeData(28, 3, true) : makeData(18, 3);

const freshSeen = (): Seen => ({ coarseSeen: false, fineSeen: false, starDragged: false, bellowsPressed: false });

/** The axis's engraved labels, on every second tick (−4 … 6), centred by engraveText's
 *  default alignment; baseline 926 sits inside the band [900, 930]. */
const AXIS_LABELS: readonly (readonly [number, string])[] =
  [[200, "−4"], [500, "−2"], [800, "0"], [1100, "2"], [1400, "4"], [1700, "6"]];

export default function MaximumLikelihoodScene() {
  const lesson = useMemo(() => findLesson("maximum-likelihood"), []);
  const steps = lesson?.steps ?? [];
  // Pinned: a re-render must not remount the stage — PlateStage keys its mount effect on
  // the mount's identity, and a remount would lose the reader's place mid-story.
  const mount: PlateMount = useMemo(() => (host: PlateHost) => {
    let ink: B.Ink | null = null;
    let seen = freshSeen();
    let ctrl = { mu: START.mu, sigma: MESHES[START.meshIndex], outlier: START.outlier };
    // auto guards the programmatic writes (the registration feed, every arrival, and every
    // mirror between the three views) so they never raise a seen flag — only the reader's
    // hand counts. Mirror writes bracket themselves in auto = true.
    let auto = true;
    let settled = true;

    const carriage = createPoint(host.sheet, {
      // y locked to ±1 px around the rail: horizontal slide only. A zero-height band would
      // report aria-valuenow "NaN"; this stays a valid 50 and drifts at most 1 px.
      bounds: [200, LAYOUT.railY - 1, 1700, LAYOUT.railY + 1],
      label: "where the sieve hangs",
      valueText: (w: readonly number[]) => `centre ${muForX(w[0]).toFixed(1)}`,
      init: [xForMu(START.mu), LAYOUT.railY],
      draw: false, // P85 draws the carriage and sieve — it is the handle's picture
    });
    const wheel = createDial(host.sheet, {
      centre: [LAYOUT.wheel[0], LAYOUT.wheel[1]],
      radius: LAYOUT.wheel[2],
      // min/max pinned to the mesh extremes: Home lands exactly on the finest detent, End
      // exactly on the coarsest — both witnessed failures reachable by keyboard alone.
      min: MESHES[0],
      max: MESHES[MESHES.length - 1],
      from: (-3 * Math.PI) / 4, // the sweep runs over the top of the board, finer left, coarser right
      to: (3 * Math.PI) / 4,
      label: "mesh fineness",
      valueText: (v: number) => `mesh spread ${v.toFixed(2)}`,
      init: MESHES[START.meshIndex],
      draw: false,
    });
    const star = createPoint(host.sheet, {
      bounds: [1560, 630, 1800, 820],
      label: "centre and spread at once",
      valueText: (w: readonly number[]) =>
        `centre ${muForStarX(w[0]).toFixed(1)}, spread ${sigForY(w[1]).toFixed(2)}`,
      init: [starX(START.mu), starY(MESHES[START.meshIndex])], // [1680, 784.375] — printer
      draw: false, // P88 draws the furrow map — the star is carved into it
    });
    // rate 1: a full squeeze takes one second of hold; decay 4: the bellows springs back in a
    // quarter second, so every new squeeze climbs to 1 again and can be counted again.
    const bellows = createHold(host.sheet, {
      at: [LAYOUT.bellows[0], LAYOUT.bellows[1]],
      r: LAYOUT.bellows[2],
      label: "the bellows",
      rate: 1,
      decay: 4,
      valueText: (v: number) => `squeezed ${Math.round(v * 100)} per cent`,
      draw: false, // P89 draws the bellows around this wiring
    });
    const lever = createChoice(host.sheet, {
      options: [
        { id: "heaps", label: "the day's heaps", at: [330, 1010] },
        { id: "sack", label: "the heaps and the stray sack", at: [530, 1010] },
      ],
      label: "which data to weigh",
      init: START.outlier ? "sack" : "heaps",
      draw: false, // P90 draws the lever plate and the pick
    });

    // The yard's dynamic picture — only the lever changes what stands on the floor: the clean
    // day's eighteen mounds are static (cut below); on the sack day ten more heaps rise and
    // the stray sack is called in to stand at 4.6, while the clean day leaves it waiting off-
    // axis. Keyed on ctrl.outlier, so it rebuilds once per flip and never shimmers.
    let oInk: B.Ink | null = null;
    let yardKey = "";
    const recutYard = () => {
      const key = ctrl.outlier ? "1" : "0";
      if (key === yardKey) return;
      yardKey = key;
      oInk = new B.Ink();
      if (ctrl.outlier) {
        drawMounds(oInk, dataFor(true).slice(18, 28).map(xForMu)); // map math values to world x!
        drawCalledSack(oInk);                                       // stood at xForMu(4.6) = 1490
      } else {
        drawWaitingSack(oInk);
      }
      oInk.build();
    };

    // The rack's picture — the carriage rides μ and the lattice follows the hung detent, so the
    // bucket is keyed on the carriage's pixel place and the nearest mesh: it recuts when either
    // moves far enough to change the drawing, and a dial drag crosses only the detents. The wash
    // rebuilds with the bucket so the stain always sits under the bowl's current place; t0 behind
    // zero means it is fully bloomed on arrival — no flicker while the reader drags.
    let rInk: B.Ink | null = null;
    let rWash: Wash | null = null;
    let rackKey = "";
    const recutRack = () => {
      const cx = xForMu(ctrl.mu);
      const key = `${Math.round(cx)}|${nearestMeshIndex(ctrl.sigma)}`;
      if (key === rackKey) return;
      rackKey = key;
      rInk = new B.Ink();
      drawRack(rInk, cx, ctrl.sigma);
      rInk.build();
      const sil = sieveSilhouette(cx);
      const path = new Path2D();
      for (let k = 0; k < sil.length; k++) {
        if (k) path.lineTo(sil[k][0], sil[k][1]);
        else path.moveTo(sil[k][0], sil[k][1]);
      }
      path.closePath();
      rWash = new Wash({ scale: 1 });
      rWash.add({
        polys: [sil], path, color: MESH_WASH, alpha: 0.45,
        origin: [cx, BELLY.rimY - 30], t0: -5, dur: 1, seed: 7,
      });
    };

    // The stems — one rod per heap, its length the heap's chance under the hung sieve. Keyed on
    // the lever's flag, the carriage's pixel place and the hung detent: rods rebuild when any of
    // the three moves far enough to redraw them, and the detent rule keeps weave and rods in step.
    let sInk: B.Ink | null = null;
    let stemKey = "";
    const recutStems = () => {
      const cx = xForMu(ctrl.mu);
      const key = `${ctrl.outlier ? "1" : "0"}|${Math.round(cx)}|${nearestMeshIndex(ctrl.sigma)}`;
      if (key === stemKey) return;
      stemKey = key;
      const sig = hungSigma(ctrl.sigma);
      sInk = new B.Ink();
      const xs = dataFor(ctrl.outlier);
      const n = ctrl.outlier ? 28 : 18; // the day's heaps; the sack day adds ten more (P84)
      for (let i = 0; i < n; i++) {
        drawStem(sInk, xForMu(xs[i]), CROWN_Y, stemLength(xs[i], ctrl.mu, sig));
      }
      if (ctrl.outlier) {
        // the called-in sack's rod — from its mouth's top; xs[28] is the outlier at 4.6
        drawStem(sInk, xForMu(xs[28]), SACK_BASE_Y, stemLength(xs[28], ctrl.mu, sig));
      }
      sInk.build();
    };

    // The balance — beam tips with the shortfall in nats from the day's best; the face engraves
    // the exact log-sum. Keyed on the lever's flag and the engraved number: within a mesh detent
    // nothing moves, so mid-range dial drag never recuts; near the mean the number ticks about
    // once per pixel of carriage travel — the beam follows the product stem by stem.
    let bInk: B.Ink | null = null;
    let scaleLabel = "";
    let scaleKey = "";
    const recutScale = () => {
      const xs = dataFor(ctrl.outlier);
      const ll = logLikelihood(xs, ctrl.mu, hungSigma(ctrl.sigma));
      const best = mle(xs);
      const label = faceLabel(ll);
      const key = `${ctrl.outlier ? "1" : "0"}|${label}`;
      if (key === scaleKey) return;
      scaleKey = key;
      scaleLabel = label;
      bInk = new B.Ink();
      drawBalance(bInk, ll, logLikelihood(xs, best.mu, best.sigma));
      bInk.build();
    };

    // The furrow field — ploughed once per day: contours every half nat around the day's own best,
    // mesh detents ticked in the margin strips, and the day's maximum-likelihood point carved into
    // the field. Keyed on the day alone: nothing inside a day moves, so dial and carriage drag never
    // recut it; the lever flip re-ploughs at the new day's own half-nat rungs from its own best.
    let mInk: B.Ink | null = null;
    let mapKey = "";
    const recutMap = () => {
      const xs = dataFor(ctrl.outlier);
      const key = ctrl.outlier ? "1" : "0";
      if (key === mapKey) return;
      mapKey = key;
      mInk = new B.Ink();
      drawFurrows(mInk, xs);
      drawTicks(mInk);
      const best = mle(xs);
      drawCarvedStar(mInk, starX(best.mu), starY(best.sigma));
      mInk.build();
    };

    // The handle star — rides the control over both axes at once. Keyed on the rounded position:
    // one rebuild per pixel of travel, drawn at the exact floats beneath so the centre dot marks
    // the control to the sub-pixel. Day one it stands ≈ 1.9 px from the clean carve (printer).
    let hInk: B.Ink | null = null;
    let handleKey = "";
    const recutHandle = () => {
      const hx = starX(ctrl.mu);
      const hy = starY(ctrl.sigma);
      const key = `${Math.round(hx)}|${Math.round(hy)}`;
      if (key === handleKey) return;
      handleKey = key;
      hInk = new B.Ink();
      drawHandleStar(hInk, hx, hy);
      hInk.build();
    };

    const feed = () => {
      recutYard();
      recutRack();
      recutStems();
      recutScale();
      recutMap();
      recutHandle();
      host.report({
        met: checkMet({ step: host.step, controls: ctrl, settled, seen }),
        notes: [],
      });
    };

    // The watchers: read the hand's value off the control, write the shared state, mirror
    // the other views under the auto guard, count the hand. Mirrors bracket themselves so a
    // mirrored write never re-enters as a hand — one pass, no recursion.
    const watchCarriage = (w: readonly number[]) => {
      if (!auto) {
        ctrl.mu = muForX(w[0]);
        auto = true;
        star.set([starX(ctrl.mu), starY(ctrl.sigma)]);
        auto = false;
      }
      feed();
    };
    const watchWheel = (v: number) => {
      if (!auto) {
        ctrl.sigma = v;
        if (Math.abs(v - MESHES[MESHES.length - 1]) <= MESH_SLACK) seen.coarseSeen = true;
        if (Math.abs(v - MESHES[0]) <= MESH_SLACK) seen.fineSeen = true;
        auto = true;
        star.set([starX(ctrl.mu), starY(ctrl.sigma)]);
        auto = false;
      }
      feed();
    };
    const watchStar = (w: readonly number[]) => {
      if (!auto) {
        ctrl.mu = muForStarX(w[0]);
        ctrl.sigma = sigForY(w[1]);
        seen.starDragged = true;
        auto = true;
        carriage.set([xForMu(ctrl.mu), LAYOUT.railY]);
        wheel.set(ctrl.sigma);
        auto = false;
      }
      feed();
    };
    // A full press is the rising edge of the hold value to 1: the registration feed (0) and
    // the spring-back after release never count, and every new squeeze counts once. The
    // descent is P81's pinned contract — rate 0.3 on the average-NLL gradient, clipped per
    // press to μ ± 0.5 and σ ± 0.15, σ floored at 0.1 (a floor no reachable state needs; it
    // keeps a wild press from tearing the star out of the world). P89 draws around this and
    // adds nothing here.
    let squeeze = 0;
    const watchBellows = (v: number) => {
      const full = v >= 1 && squeeze < 1;
      squeeze = v;
      if (!full) return;
      const [gm, gs] = gradient(dataFor(ctrl.outlier), ctrl.mu, ctrl.sigma);
      ctrl.mu += Math.max(-0.5, Math.min(0.5, -0.3 * gm));
      ctrl.sigma = Math.max(0.1, ctrl.sigma + Math.max(-0.15, Math.min(0.15, -0.3 * gs)));
      seen.bellowsPressed = true;
      auto = true;
      carriage.set([xForMu(ctrl.mu), LAYOUT.railY]);
      star.set([starX(ctrl.mu), starY(ctrl.sigma)]);
      wheel.set(ctrl.sigma);
      auto = false;
      feed();
    };
    // The pump's picture — squeeze geometry keyed on the whole per cent. The hold emits only on
    // frames where its value moves, so this rebuilds at most once per frame during press or
    // spring-back (60 and 15 rebuilds per squeeze/release; six entries each) and never at rest.
    // onChange fires once at registration with value 0, so the resting pump exists before the
    // first draw. This listener adds no report and no step: the full press still feeds through
    // watchBellows above, which moves the star and recuts every other picture in the same frame.
    let pInk: B.Ink | null = null;
    let pumpKey = -1;
    const watchPump = (v: number) => {
      const k = Math.round(v * 100);
      if (k === pumpKey) return;
      pumpKey = k;
      pInk = new B.Ink();
      drawBellows(pInk, k / 100);
      pInk.build();
    };

    const watchLever = (id: string) => {
      if (!auto) ctrl.outlier = id === "sack";
      feed();
    };

    // The lever's picture — plate, rail, stations and the pick, keyed on the chosen id. A pick
    // lands instantly (choice.js has no spring), so this rebuilds only when the reader changes the
    // day — never per frame — and the day-flip itself rides watchLever above, whose feed() recuts
    // the yard first (P84). onChange fires once at registration with the initial id, so the plate
    // exists before the first draw. This listener adds no report and no step.
    let lInk: B.Ink | null = null;
    let leverKey: string | null = null;
    const watchLeverInk = (id: string) => {
      if (id === leverKey) return;
      leverKey = id;
      lInk = new B.Ink();
      drawLever(lInk, id);
      lInk.build();
    };

    // Tab order is the overlay's DOM order, and the design names it (probability.md 419):
    // carriage, mesh wheel, map point, bellows, lever.
    host.controls.add(carriage); carriage.onChange(watchCarriage);
    host.controls.add(wheel); wheel.onChange(watchWheel);
    host.controls.add(star); star.onChange(watchStar);
    host.controls.add(bellows); bellows.onChange(watchBellows);
    bellows.onChange(watchPump); // the pump's picture rides its own listener — watchBellows untouched
    host.controls.add(lever); lever.onChange(watchLever);
    lever.onChange(watchLeverInk); // the plate's picture rides its own listener — watchLever untouched

    // Every arrival resets the flags before any write, so an arrival never counts as a hand,
    // and writes START into every view of the state (P81's consumer contract): carriage
    // mid-rail, the correct mesh hung, the star at the same place, the lever on the day's
    // heaps. A deep link to any step lands on the design's numbers.
    host.onStep(() => {
      seen = freshSeen();
      auto = true;
      ctrl = { mu: START.mu, sigma: MESHES[START.meshIndex], outlier: START.outlier };
      carriage.set([xForMu(START.mu), LAYOUT.railY]);
      wheel.set(MESHES[START.meshIndex]);
      star.set([starX(START.mu), starY(MESHES[START.meshIndex])]);
      lever.set(START.outlier ? "sack" : "heaps");
      auto = false;
      feed();
    });

    // Settled: the three spring views all sit on their targets. Springs snap silently below
    // 1e-4 with no emit, so the poll reads value and target directly each frame instead of
    // waiting for a last emission; returning false keeps the poll itself from holding the
    // loop awake — every state change invalidates, which wakes the loop anyway.
    const restPoint = (h: { value: readonly number[]; target: readonly number[] }) =>
      Math.abs(h.value[0] - h.target[0]) < 1e-9 && Math.abs(h.value[1] - h.target[1]) < 1e-9;
    host.sheet.onFrame(() => {
      const s = restPoint(carriage) && restPoint(star) && Math.abs(wheel.value - wheel.target) < 1e-9;
      if (s !== settled) { settled = s; feed(); }
      return false;
    });

    // Cut inside the mount: createSheet runs its build before the mount lands, so a scene
    // that waits for build() draws nothing until an orientation flip.
    const cut = () => {
      ink = new B.Ink();
      borderInk(ink, [...LAYOUT.border]);
      drawMapFrame(ink); // the map's frame is static geometry — cut once, like the border
      // The yard's static floor — world units, cut once, refit-safe.
      drawAxis(ink, LAYOUT.axis);
      drawMounds(ink, dataFor(false).map(xForMu)); // map math values to world x so mounds sit under stems!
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
        const sig = hungSigma(ctrl.sigma);
        const cx = xForMu(ctrl.mu);
        const xs = dataFor(ctrl.outlier);
        const best = mle(xs);

        // ---- Layer 1: Off-register chalky colour blocks (strictly UNDER graphite)
        titleHighlight(ctx, LAYOUT.head[0], LAYOUT.head[1], "MAXIMUM", { size: 26, track: 0.12 });

        // Central ±1σ band under the Gaussian density curve
        const bandLo = Math.max(200, xForMu(ctrl.mu - sig));
        const bandHi = Math.min(1500, xForMu(ctrl.mu + sig));
        if (bandHi - bandLo > 8) {
          const bandPts: [number, number][] = [];
          for (let px = bandLo; px <= bandHi; px += 6) {
            bandPts.push([px, CROWN_Y - stemLength(muForX(px), ctrl.mu, sig)]);
          }
          bandPts.push([bandHi, CROWN_Y - stemLength(muForX(bandHi), ctrl.mu, sig)]);
          offsetBlock(
            ctx,
            [...bandPts, [bandHi, CROWN_Y], [bandLo, CROWN_Y]],
            SKETCH.ochre,
            { dx: 5, dy: 4, alpha: 0.3, seed: 3 },
          );
        }

        // Active lever choice off-register block
        const activeLeverAt = ctrl.outlier ? LEVER.sack : LEVER.heaps;
        offsetBlock(
          ctx,
          [
            [activeLeverAt[0] - 58, activeLeverAt[1] - 12],
            [activeLeverAt[0] + 58, activeLeverAt[1] - 12],
            [activeLeverAt[0] + 58, activeLeverAt[1] + 12],
            [activeLeverAt[0] - 58, activeLeverAt[1] + 12],
          ],
          SKETCH.mustard,
          { dx: 4, dy: 3, alpha: 0.42, seed: 13 },
        );

        // ---- Layer 2: Light construction graphite (#a8998a, overshooting guides)
        constructGrid(ctx, [1560, 630, 1800, 820], 48, 47.5, { alpha: 0.25, overshoot: 6 });
        constructCross(ctx, starX(best.mu), starY(best.sigma), { size: 10 });
        constructLine(ctx, [cx, LAYOUT.railY], [cx, LAYOUT.axis[1]], {
          overshoot: 8,
          dashed: true,
          alpha: 0.62,
          w: 1.0,
        });
        constructCross(ctx, cx, LAYOUT.axis[1], { size: 10 });
        constructCircle(ctx, LAYOUT.wheel[0], LAYOUT.wheel[1], LAYOUT.wheel[2] + 8, {
          dashed: true,
          alpha: 0.4,
        });

        // ---- Layer 3: Plotted dark graphite, wash, and lettering
        ink.draw(ctx, Infinity);
        oInk?.draw(ctx, Infinity); // the lever's answer — drawn whole, never grown
        rWash?.draw(ctx, 0);       // fully bloomed (t0 −5) — the stain sits under the bowl
        sInk?.draw(ctx, Infinity); // the stems rise from the crowns up to the Gaussian density curve
        rInk?.draw(ctx, Infinity); // rack and sieve stand crisp over wash and rods
        bInk?.draw(ctx, Infinity); // the balance stands clear of rack, rods and map
        if (scaleLabel) engraveText(ctx, scaleLabel, FACE_X, FACE_Y, { font: FONTS.roman, size: 12 });
        mInk?.draw(ctx, Infinity); // the ploughed field stands over wash and rods
        hInk?.draw(ctx, Infinity); // the handle star rides above everything on the map
        engraveText(ctx, MAP_FOOTNOTE, MAP_FOOT_X, MAP_FOOT_Y, { font: FONTS.roman, size: MAP_FOOT_SIZE });
        pInk?.draw(ctx, Infinity); // the pump stands in its clearing — no rod, rack or map reaches it
        engraveText(ctx, LEVER_LABELS.heaps, LEVER.heaps[0], LEVER.labelY, { font: FONTS.roman, size: LEVER.labelSize });
        engraveText(ctx, LEVER_LABELS.sack, LEVER.sack[0], LEVER.labelY, { font: FONTS.roman, size: LEVER.labelSize });
        lInk?.draw(ctx, Infinity); // the plate stands in its empty corner — axis 50 px above, caption 80 px right
        for (const [x, label] of AXIS_LABELS) {
          engraveText(ctx, label, x, 926, { font: FONTS.roman, size: 15 });
        }
        engraveText(ctx, "MAXIMUM LIKELIHOOD", LAYOUT.head[0], LAYOUT.head[1], { font: FONTS.roman, size: 26, weight: 600, track: 0.12, align: "left" });
        engraveText(ctx, "Which parameters make the data least surprising?", LAYOUT.head[0], LAYOUT.head[1] + 26, { font: FONTS.roman, size: 18, italic: true, weight: 400, align: "left" });

        // ---- Layer 4: Coral Gaussian curve, MLE target ring, callout & tactile sketchHandles
        const gaussPts: [number, number][] = [];
        for (let px = 200; px <= 1500; px += 8) {
          gaussPts.push([px, CROWN_Y - stemLength(muForX(px), ctrl.mu, sig)]);
        }
        coralLine(ctx, gaussPts, { w: 2.5 });

        // Closed-form MLE target ring on the contour map
        const bx = starX(best.mu);
        const by = starY(best.sigma);
        const mleRing: [number, number][] = Array.from({ length: 21 }, (_, q) => {
          const a = (q / 20) * Math.PI * 2;
          return [bx + Math.cos(a) * 11, by + Math.sin(a) * 11];
        });
        coralLine(ctx, mleRing, { w: 1.9 });

        const peakX = Math.max(240, Math.min(1440, cx));
        const peakY = CROWN_Y - stemLength(ctrl.mu, ctrl.mu, sig);
        const noteAt: [number, number] = ctrl.mu < 0 ? [1120, 435] : [275, 435];
        const calloutLines = ctrl.outlier
          ? ["Outlier pulls MLE mean right", `Stray sack at 4.6 shifts μ̂ to ${best.mu.toFixed(2)}.`]
          : ["MLE maximises product of stem heights", `Peak at μ̂ = ${best.mu.toFixed(2)}, σ̂ = ${best.sigma.toFixed(2)}.`];
        coralCallout(ctx, [peakX, peakY], noteAt, calloutLines, { size: 14, curve: -12 });

        sketchHandle(ctx, carriage.value[0], carriage.value[1], { active: carriage.dragging, r: 10 });
        sketchHandle(ctx, wheel.position()[0], wheel.position()[1], { active: wheel.dragging, r: 9.5 });
        sketchHandle(ctx, star.value[0], star.value[1], { active: star.dragging, r: 9 });
        sketchHandle(ctx, LAYOUT.bellows[0], LAYOUT.bellows[1], { active: bellows.dragging, r: 10.5 });
        sketchHandle(ctx, activeLeverAt[0], activeLeverAt[1], { active: lever.dragging, r: 8.5 });

        return false;
      },
    };
  }, []);
  return <PlateStage mount={mount} label="Maximum likelihood" steps={steps} />;
}