"use client";

/**
 * Linear and logistic regression — The bench of tree rounds.
 *
 * Upper left: naturalist's inspection bench with carved tree rounds, inlaid wood residual
 * squares drawn to scale on equal-unit axes, a bevelled brass straightedge with ivory knobs,
 * and chalk step-marks from downhill walks.
 * Upper right: brass weighing pan piling every residual square, plus Step downhill / Least squares.
 * Middle right: magnified witness of the rust-rimmed far round and its squared arithmetic.
 * Lower band: nest shelf with bare and hatched egg baskets, graded hatch-likelihood hachure,
 * heavy p = 1/2 boundary, inlaid brass weight arrow, and surprise rings (−ln p).
 */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import type { Vec2 } from "@/viz/kit/math/vec";
import PlateStage, { type PlateHost, type PlateMount } from "@/viz/plate/PlateStage";
import { createPoint } from "@/viz/plate/controls/index.js";
import { B, borderInk, engraveText, FONTS, Wash } from "@/viz/plate/engine/index.js";
import { START, angleDiffDeg, checkMet, freshSeen, recordArea, type Seen } from "./checks";
import { drawBenchDynamic, drawBenchFrame, drawBenchLabels } from "./draw-bench";
import { drawInsetDynamic, drawInsetFrame, drawInsetLabels, insetReadout } from "./draw-inset";
import { drawPanFrame, drawPanLabels, drawPanPile, panReadout } from "./draw-pan";
import { drawShelfDynamic, drawShelfFrame, drawShelfLabels, shelfReadout } from "./draw-shelf";
import {
  LAYOUT,
  arrowTipToWeight,
  benchToWorld,
  weightToArrowTip,
  worldToBench,
} from "./layout";
import {
  BENCH_ROUNDS,
  LAMBDA,
  LINEAR_GD_RATE,
  LOGISTIC_GD_RATE,
  SHELF_BASKETS,
  descendLinear,
  descendLogistic,
  fitLine,
  knobsFromLine,
  lineFromKnobs,
  logisticFit,
  squaredError,
  weightPolar,
  withOutlier,
  type Classifier,
  type Line,
} from "./model";

function syncButton(
  btn: HTMLButtonElement,
  rect: readonly [number, number, number, number],
  layout: { ox: number; oy: number; scale: number },
) {
  const [x0, y0, x1, y1] = rect;
  btn.style.left = `${layout.ox + x0 * layout.scale}px`;
  btn.style.top = `${layout.oy + y0 * layout.scale}px`;
  btn.style.width = `${(x1 - x0) * layout.scale}px`;
  btn.style.height = `${(y1 - y0) * layout.scale}px`;
}

function makeOverlayButton(label: string, onClick: () => void): HTMLButtonElement {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = label;
  btn.setAttribute("aria-label", label);
  btn.style.position = "absolute";
  btn.style.background = "transparent";
  btn.style.border = "0";
  btn.style.padding = "0";
  btn.style.margin = "0";
  btn.style.color = "transparent";
  btn.style.cursor = "pointer";
  btn.style.pointerEvents = "auto";
  btn.addEventListener("click", onClick);
  return btn;
}

export default function RegressionScene() {
  const lesson = useMemo(() => findLesson("regression"), []);
  const steps = lesson?.steps ?? [];

  const mount: PlateMount = useMemo(() => (host: PlateHost) => {
    let rounds: Vec2[] = withOutlier(BENCH_ROUNDS, START[0].outlier);
    let line: Line = { ...START[0].line };
    let trail: Line[] = [];
    let classifier: Classifier = { w: [...START[0].classifier.w] as Vec2, b: START[0].classifier.b };
    let showRings = START[0].showRings;
    let seen: Seen = freshSeen(squaredError(rounds, line));
    let syncingKnobs = false;

    const knobBounds = (xBench: number): [number, number, number, number] => {
      const [wx] = benchToWorld([xBench, 0]);
      const [, yTop] = benchToWorld([xBench, 4.75]);
      const [, yBot] = benchToWorld([xBench, 0.25]);
      return [wx - 18, yTop, wx + 18, yBot];
    };

    const outlierBounds: [number, number, number, number] = [
      benchToWorld([0.5, 4.75])[0],
      benchToWorld([0.5, 4.75])[1],
      benchToWorld([11.5, 0.25])[0],
      benchToWorld([11.5, 0.25])[1],
    ];

    const arrowBounds: [number, number, number, number] = [
      LAYOUT.shelfOrigin[0] - 240,
      LAYOUT.shelfOrigin[1] - 122,
      LAYOUT.shelfOrigin[0] + 240,
      LAYOUT.shelfOrigin[1] + 122,
    ];

    const [initL, initR] = knobsFromLine(line, LAYOUT.knobX[0], LAYOUT.knobX[1]);
    const edgeValueText = () =>
      `the straightedge: slope ${line.slope.toFixed(2)}, intercept ${line.intercept.toFixed(2)}; total area ${squaredError(rounds, line).toFixed(2)}`;

    const leftKnob = createPoint(host.sheet, {
      bounds: knobBounds(LAYOUT.knobX[0]),
      label: "left straightedge knob",
      valueText: edgeValueText,
      init: benchToWorld(initL),
      grab: 54,
      draw: false,
    });

    const rightKnob = createPoint(host.sheet, {
      bounds: knobBounds(LAYOUT.knobX[1]),
      label: "right straightedge knob",
      valueText: edgeValueText,
      init: benchToWorld(initR),
      grab: 54,
      draw: false,
    });

    const outlierHandle = createPoint(host.sheet, {
      bounds: outlierBounds,
      label: "the far round",
      valueText: (pt: readonly number[]) => {
        const [gx, ay] = worldToBench([pt[0], pt[1]]);
        return `the far round: ${gx.toFixed(1)} girth, ${Math.round(ay * 10)} years`;
      },
      init: benchToWorld(START[0].outlier),
      grab: 52,
      draw: false,
    });

    const arrowTip = createPoint(host.sheet, {
      bounds: arrowBounds,
      label: "weight arrow tip",
      valueText: () => {
        const { angleDeg, length } = weightPolar(classifier);
        const halfX = Math.abs(classifier.w[0]) > 1e-4 ? -classifier.b / classifier.w[0] : 0;
        return `the arrow: ${Math.round(angleDeg)} degrees, length ${length.toFixed(2)}; half-way where x is ${halfX.toFixed(1)}`;
      },
      init: weightToArrowTip(classifier.w),
      grab: 56,
      draw: false,
    });

    // Tab order: left knob, right knob, outlier, arrow tip.
    host.controls.add(leftKnob);
    host.controls.add(rightKnob);
    host.controls.add(outlierHandle);
    host.controls.add(arrowTip);

    // Static frames — cut once at mount and on orientation flip.
    let frameInk: B.Ink | null = null;
    let benchInk: B.Ink | null = null;
    let benchWash: Wash | null = null;
    let shelfInk: B.Ink | null = null;
    let shelfWash: Wash | null = null;

    const rebuildFrame = () => {
      frameInk = new B.Ink();
      borderInk(frameInk, [LAYOUT.border[0], LAYOUT.border[1], LAYOUT.border[2], LAYOUT.border[3]]);
      drawBenchFrame(frameInk);
      drawPanFrame(frameInk);
      drawInsetFrame(frameInk);
      drawShelfFrame(frameInk);
      frameInk.build();
    };

    const rebuildBench = () => {
      benchInk = new B.Ink();
      benchWash = new Wash({ scale: 1 });
      drawBenchDynamic(benchInk, benchWash, { rounds, line, trail });
      drawPanPile(benchInk, benchWash, rounds, line);
      drawInsetDynamic(benchInk, benchWash, rounds[8], line);
      benchInk.build();
      host.sheet.invalidate();
    };

    const rebuildShelf = () => {
      shelfInk = new B.Ink();
      shelfWash = new Wash({ scale: 1 });
      drawShelfDynamic(shelfInk, shelfWash, { baskets: SHELF_BASKETS, classifier, showRings });
      shelfInk.build();
      host.sheet.invalidate();
    };

    // Live region for pan, inset, and shelf readouts.
    const live = document.createElement("div");
    live.className = "sr-only regression-readout";
    live.setAttribute("aria-live", "polite");
    host.overlay.appendChild(live);
    let lastSpoken = "";

    const announce = () => {
      const pan = panReadout(rounds, line).spoken;
      const inset = insetReadout(rounds[8], line).spoken;
      const shelf = shelfReadout(SHELF_BASKETS, classifier, showRings).spoken;
      const text = host.step >= 3 ? shelf : `${pan}. ${inset}`;
      if (text !== lastSpoken) {
        lastSpoken = text;
        live.textContent = text;
        host.describe(text);
      }
    };

    const isSettled = () =>
      !leftKnob.dragging &&
      !rightKnob.dragging &&
      !outlierHandle.dragging &&
      !arrowTip.dragging &&
      Math.hypot(leftKnob.value[0] - leftKnob.target[0], leftKnob.value[1] - leftKnob.target[1]) < 1e-2 &&
      Math.hypot(rightKnob.value[0] - rightKnob.target[0], rightKnob.value[1] - rightKnob.target[1]) < 1e-2 &&
      Math.hypot(outlierHandle.value[0] - outlierHandle.target[0], outlierHandle.value[1] - outlierHandle.target[1]) < 1e-2 &&
      Math.hypot(arrowTip.value[0] - arrowTip.target[0], arrowTip.value[1] - arrowTip.target[1]) < 1e-2;

    const feed = () => {
      const note =
        host.step >= 3
          ? shelfReadout(SHELF_BASKETS, classifier, showRings).spoken
          : `SSE = ${squaredError(rounds, line).toFixed(2)} · slope ${line.slope.toFixed(2)}`;
      host.report({
        met: checkMet({
          step: host.step,
          controls: { line, outlier: rounds[8], classifier },
          settled: isSettled(),
          seen,
        }),
        notes: [note],
      });
      announce();
    };

    const setLineKnobs = (nextLine: Line, instant = true) => {
      line = { ...nextLine };
      const [kL, kR] = knobsFromLine(line, LAYOUT.knobX[0], LAYOUT.knobX[1]);
      syncingKnobs = true;
      leftKnob.set(benchToWorld(kL), instant);
      rightKnob.set(benchToWorld(kR), instant);
      syncingKnobs = false;
    };

    // Action buttons synced to the four engraved button plaques.
    const btnLinearStep = makeOverlayButton("Step downhill", () => {
      trail = [...trail.slice(-10), { ...line }];
      const next = descendLinear(rounds, line, LINEAR_GD_RATE, 4);
      seen.linearGdSteps += 1;
      setLineKnobs(next, true);
      recordArea(seen, squaredError(rounds, line));
      rebuildBench();
      feed();
    });

    const btnLeastSquares = makeOverlayButton("Least squares", () => {
      trail = [...trail.slice(-10), { ...line }];
      const best = fitLine(rounds);
      seen.usedLeastSquares = true;
      setLineKnobs(best, true);
      recordArea(seen, squaredError(rounds, line));
      rebuildBench();
      feed();
    });

    const btnLogisticStep = makeOverlayButton("Step downhill on the shelf", () => {
      classifier = descendLogistic(SHELF_BASKETS, classifier, LOGISTIC_GD_RATE, 3, LAMBDA);
      showRings = true;
      seen.logisticGdSteps += 1;
      arrowTip.set(weightToArrowTip(classifier.w), true);
      rebuildShelf();
      feed();
    });

    const btnBestFit = makeOverlayButton("Best fit", () => {
      classifier = logisticFit(SHELF_BASKETS, LAMBDA);
      showRings = true;
      seen.usedBestFit = true;
      arrowTip.set(weightToArrowTip(classifier.w), true);
      rebuildShelf();
      feed();
    });

    const buttons: readonly [HTMLButtonElement, readonly [number, number, number, number]][] = [
      [btnLinearStep, LAYOUT.btnLinearStep],
      [btnLeastSquares, LAYOUT.btnLeastSquares],
      [btnLogisticStep, LAYOUT.btnLogisticStep],
      [btnBestFit, LAYOUT.btnBestFit],
    ];
    for (const [b] of buttons) host.overlay.appendChild(b);

    const placeButtons = () => {
      const L = host.sheet.layout as unknown as { ox: number; oy: number; scale: number };
      for (const [b, rect] of buttons) syncButton(b, rect, L);
    };

    // Wire control listeners.
    const onKnobMove = () => {
      if (syncingKnobs) return;
      const pL = worldToBench([leftKnob.value[0], leftKnob.value[1]]);
      const pR = worldToBench([rightKnob.value[0], rightKnob.value[1]]);
      line = lineFromKnobs([LAYOUT.knobX[0], pL[1]], [LAYOUT.knobX[1], pR[1]]);
      recordArea(seen, squaredError(rounds, line));
      rebuildBench();
      feed();
    };
    leftKnob.onChange(onKnobMove);
    rightKnob.onChange(onKnobMove);

    outlierHandle.onChange((pt: readonly number[]) => {
      const nextOutlier = worldToBench([pt[0], pt[1]]);
      rounds = withOutlier(BENCH_ROUNDS, nextOutlier);
      // On Step 3 ("The far round"), the straightedge stays on the least-squares fit
      // so the whole bench leans toward the dragged round in real time.
      if (host.step === 2) {
        setLineKnobs(fitLine(rounds), true);
      }
      recordArea(seen, squaredError(rounds, line));
      rebuildBench();
      feed();
    });

    arrowTip.onChange((pt: readonly number[]) => {
      const w = arrowTipToWeight([pt[0], pt[1]]);
      classifier = { w, b: classifier.b };
      const startW = START[host.step]?.classifier.w ?? START[3].classifier.w;
      if (angleDiffDeg(w, startW) >= 18) seen.turnedArrow = true;
      rebuildShelf();
      feed();
    });

    // Step arrival resets controls to that step's START instantly (never plays the moment).
    host.onStep((step) => {
      const st = START[step] ?? START[0];
      rounds = withOutlier(BENCH_ROUNDS, st.outlier);
      trail = [];
      showRings = st.showRings;
      classifier = { w: [...st.classifier.w] as Vec2, b: st.classifier.b };
      seen = freshSeen(squaredError(rounds, st.line));
      setLineKnobs(st.line, true);
      outlierHandle.set(benchToWorld(st.outlier), true);
      arrowTip.set(weightToArrowTip(classifier.w), true);
      rebuildBench();
      rebuildShelf();
      feed();
    });

    let wasRest = true;
    host.sheet.onFrame(() => {
      const rest = isSettled();
      if (rest !== wasRest) {
        wasRest = rest;
        feed();
      }
      return false;
    });

    rebuildFrame();
    rebuildBench();
    rebuildShelf();
    placeButtons();
    host.legend(LAYOUT.legend);
    host.ready();

    return {
      build() {
        rebuildFrame();
        rebuildBench();
        rebuildShelf();
        placeButtons();
      },
      draw(ctx: CanvasRenderingContext2D) {
        placeButtons();
        if (benchWash) benchWash.draw(ctx, Infinity);
        if (shelfWash) shelfWash.draw(ctx, Infinity);
        if (frameInk) frameInk.draw(ctx, Infinity);
        if (benchInk) benchInk.draw(ctx, Infinity);
        if (shelfInk) shelfInk.draw(ctx, Infinity);

        engraveText(ctx, "LINEAR AND LOGISTIC REGRESSION", LAYOUT.head[0], LAYOUT.head[1], {
          font: FONTS.roman,
          size: 26,
          weight: 600,
          track: 0.12,
          align: "left",
        });
        engraveText(ctx, "How do you fit a line to numbers — or a boundary to classes?", LAYOUT.head[0], LAYOUT.head[1] + 24, {
          font: FONTS.roman,
          size: 17,
          italic: true,
          weight: 400,
          align: "left",
        });
        drawBenchLabels(ctx);
        drawPanLabels(ctx, rounds, line);
        drawInsetLabels(ctx, rounds[8], line);
        drawShelfLabels(ctx, SHELF_BASKETS, classifier, showRings);
        return false;
      },
      dispose() {
        live.remove();
        for (const [b] of buttons) b.remove();
      },
    };
  }, []);

  return <PlateStage mount={mount} label="Linear and logistic regression" steps={steps} />;
}
