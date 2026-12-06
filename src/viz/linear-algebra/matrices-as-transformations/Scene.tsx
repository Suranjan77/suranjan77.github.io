"use client";

/**
 * Matrices as transformations — the Light Pilot.
 *
 * A 2×2 anamorphic lens A (joined by B on step 5) on a 3D optical rail
 * projects a two-class constellation onto a flat 2D screen, with a 1D neuron
 * shadow strip below. The reader pulls the result directly on the screen:
 *   1. Pin two stars and try pulling a third (linearity = rigidity).
 *   2. Turn space until the cyan and coral 1D shadows part cleanly.
 *   3. Stretch/squeeze the letter F (brightness = 1/|det A|, det < 0 mirrors).
 *   4. Collapse space onto a blazing 1D caustic line (det = 0, white overlap).
 *   5. Slide Lens A past Lens B on the 3D rail (AB ≠ BA).
 *   6. Try separating a cyan core inside a coral ring (stubborn white shadow).
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { solveMat2Pins } from "@/features/field/optics/solvers";
import { useLesson } from "@/features/lesson/context";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { useAnimationLoop, useReducedMotion, useThrottledValue } from "@/viz/kit/hooks";
import { apply, det, identity, lerpMat, mul, rotation, scaling, type Mat2 } from "@/viz/kit/math/mat2";
import type { Vec2 } from "@/viz/kit/math/vec";
import { bands, coreRing, letterF, readout, type Dataset } from "./data";
import { buildMatrixLayout, fromFrame, MatrixForm, toFrame, viewFor, type CameraAim, type PinMarker, type StageView, type TensionLine } from "./form";
import { composed, describeDeterminant, FLAT, presets, type Order } from "./model";

const EQUATIONS = [
  "A x = x î′ + y ĵ′",
  "x′ = a x + b y",
  "brightness ∝ 1 / |det A|",
  "det A = 0  ⇒  no A⁻¹",
  "A·B ≠ B·A",
  "flat walls only",
] as const;

const GUIDED: readonly CameraAim[] = [
  { yaw: 0, pitch: 0.06, zoom: 1 },
  { yaw: 0, pitch: 0.06, zoom: 1 },
  { yaw: 0, pitch: 0.06, zoom: 1 },
  { yaw: 0, pitch: 0.06, zoom: 1 },
  { yaw: -0.38, pitch: 0.14, zoom: 0.96 },
  { yaw: 0, pitch: 0.06, zoom: 1 },
];

const PICK_PX = 20;
const PERFECT = 0.99;

type Drag =
  | { kind: "star"; index: number; x0: number; y0: number; travel: number; active: boolean }
  | { kind: "turn"; lx: number; ly: number }
  | { kind: "stretch"; lx: number; ly: number }
  | { kind: "rail"; x0: number }
  | null;

function useNotes(step: number) {
  const [notes, setNotes] = useState<readonly string[]>([]);
  useEffect(() => setNotes([]), [step]);
  const log = useCallback(
    (note: string) => setNotes((cur) => (cur[0] === note ? cur : [note, ...cur.filter((n) => n !== note)].slice(0, 3))),
    [],
  );
  return { notes, log };
}

const stageView = (el: HTMLElement | null): StageView | null => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return viewFor(r.left, r.top, r.width, r.height);
};

const clampScale = (v: number) => Math.max(-2.4, Math.min(2.4, v));
const maxAbs2 = (m: Mat2) => Math.max(Math.abs(m[0]), Math.abs(m[1]), Math.abs(m[2]), Math.abs(m[3]));

export default function MatricesScene() {
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();
  const { step, report } = useLesson();

  const [a, setAState] = useState<Mat2>(identity);
  const aRef = useRef<Mat2>(a);
  const setA = useCallback((next: Mat2) => {
    aRef.current = next;
    setAState(next);
  }, []);

  const [scaleXY, setScaleXY] = useState<[number, number]>([1, 1]);
  const scaleRef = useRef<[number, number]>([1, 1]);
  const [order, setOrder] = useState<Order>("off");
  const [swapT, setSwapT] = useState(0);
  const swapRef = useRef(0);
  const [pins, setPins] = useState<readonly PinMarker[]>([]);
  const pinsRef = useRef<readonly PinMarker[]>([]);
  const [tension, setTension] = useState<TensionLine | null>(null);

  const drag = useRef<Drag>(null);
  const { notes, log } = useNotes(step);
  const [met, setMet] = useState(false);
  const [ordersSeen, setOrdersSeen] = useState<readonly Order[]>([]);
  const [tries, setTries] = useState(0);
  const rotTotalRef = useRef(0);

  const datasets = useMemo(() => ({ bands: bands(), letterF: letterF(), coreRing: coreRing() }), []);
  const dataset: Dataset = step === 2 ? datasets.letterF : step === 5 ? datasets.coreRing : datasets.bands;

  // Reset per observation cleanly
  useEffect(() => {
    setMet(false);
    setPins([]);
    pinsRef.current = [];
    setTension(null);
    setTries(0);
    setOrdersSeen(step === 4 ? ["AB"] : []);
    rotTotalRef.current = 0;
    scaleRef.current = [1, 1];
    setScaleXY([1, 1]);
    if (step === 4) {
      setA(presets.shear.matrix);
      setOrder("AB");
      swapRef.current = 0;
      setSwapT(0);
    } else {
      setA(identity);
      setOrder("off");
      swapRef.current = 0;
      setSwapT(0);
    }
  }, [step, setA]);

  const b = presets.turn.matrix;
  const targetM = step === 4 ? composed(a, b, order) : a;
  const mRef = useRef<Mat2>(targetM);

  // Smoothly animate rail lens swap (AB <-> BA) on step 5
  const swapGoal = order === "BA" ? 1 : 0;
  useAnimationLoop(
    (dt) => {
      if (reduced) {
        swapRef.current = swapGoal;
        setSwapT(swapGoal);
        return false;
      }
      const next = swapRef.current + (swapGoal - swapRef.current) * Math.min(1, dt * 6);
      if (Math.abs(next - swapGoal) < 0.004) {
        swapRef.current = swapGoal;
        setSwapT(swapGoal);
        return false;
      }
      swapRef.current = next;
      setSwapT(next);
      return true;
    },
    Math.abs(swapRef.current - swapGoal) > 0.004,
    surfaceRef,
  );

  const displayM = step === 4 ? lerpMat(composed(a, b, "AB"), composed(a, b, "BA"), swapT) : targetM;
  mRef.current = displayM;

  const d = det(targetM);
  const score = useMemo(() => readout(targetM, dataset), [targetM, dataset]);
  const showStrip = step === 1 || step === 3 || step === 5;
  const showUnitSquare = step === 2;
  const showRail = step === 4;
  const camera = GUIDED[Math.min(step, GUIDED.length - 1)];

  const field = useField();
  const form = useMemo(() => {
    if (!field) return null;
    return new MatrixForm(buildMatrixLayout(field.capacity), () => stageView(surfaceRef.current), { data: datasets.bands, camera: GUIDED[0] });
  }, [field, datasets]);

  useLayoutEffect(() => {
    if (!form) return;
    form.state = {
      a,
      b,
      order,
      swapT,
      m: displayM,
      data: dataset,
      showStrip,
      showUnitSquare,
      showRail,
      pins,
      tension,
      camera,
    };
  });
  useFieldForm(form, surfaceRef);

  // Live notes & challenge checks
  const prevD = useRef(d);
  useEffect(() => {
    const before = prevD.current;
    prevD.current = d;
    if (step === 1 && !met && score.accuracy >= PERFECT) {
      setMet(true);
      log("The shadows parted cleanly into cyan and coral — the neuron is right on every star.");
    } else if (step === 2) {
      if (before >= -FLAT && d < -FLAT) log("det A crossed zero: the F flipped into a mirror image.");
      if (!met && Math.abs(Math.abs(d) - 2) < 0.15) {
        setMet(true);
        log(`det A = ${d.toFixed(2)}: double the area, half the brightness.`);
      }
    } else if (step === 3 && !met && Math.abs(d) < FLAT) {
      setMet(true);
      log("Space collapsed onto a blazing 1D caustic line — mixed cyan and coral turned white.");
    } else if (step === 4 && !met && ordersSeen.includes("AB") && ordersSeen.includes("BA")) {
      setMet(true);
      log("Swapping the lenses on the rail changed the image: A·B ≠ B·A.");
    } else if (step === 5 && !met && (tries >= 3 || rotTotalRef.current > Math.PI * 0.85)) {
      setMet(true);
      log("Every turn and stretch leaves the core's shadow inside the ring's — white stays in the middle.");
    }
  }, [d, score.accuracy, step, met, ordersSeen, tries, log]);

  useEffect(() => report({ met, notes }), [met, notes, report]);

  const swapOrder = useCallback(() => {
    if (step !== 4) return;
    const next: Order = order === "AB" ? "BA" : "AB";
    setOrder(next);
    setOrdersSeen((s) => (s.includes(next) ? s : [...s, next]));
    log(next === "AB" ? "Lens B acts first, then Lens A (A·B)." : "Lens A acts first, then Lens B (B·A).");
  }, [step, order, log]);

  const resetStep = useCallback(() => {
    setPins([]);
    pinsRef.current = [];
    setTension(null);
    scaleRef.current = [1, 1];
    setScaleXY([1, 1]);
    if (step === 4) {
      setA(presets.shear.matrix);
      setOrder("AB");
    } else {
      setA(identity);
    }
    log("Bench reset.");
  }, [step, setA, log]);

  const screenToWorld2 = (clientX: number, clientY: number): Vec2 | null => {
    const view = stageView(surfaceRef.current);
    if (!view || !field) return null;
    const p3 = fromFrame(view, field.unprojectAt(clientX, clientY, toFrame(view, [0, 0, 0])));
    return [p3[0], p3[1]];
  };

  const pickStar = (clientX: number, clientY: number): number => {
    const view = stageView(surfaceRef.current);
    if (!view || !field) return -1;
    let best = -1;
    let bestD = PICK_PX * PICK_PX;
    const curM = mRef.current;
    for (let i = 0; i < dataset.points.length; i++) {
      const [wx, wy] = apply(curM, dataset.points[i]);
      const s = field.project(toFrame(view, [wx, wy, 0]));
      const dx = s.x - clientX;
      const dy = s.y - clientY;
      const dist2 = dx * dx + dy * dy;
      if (dist2 < bestD) {
        bestD = dist2;
        best = i;
      }
    }
    return best;
  };

  const togglePin = (index: number) => {
    const cur = pinsRef.current;
    const exists = cur.findIndex((p) => p.index === index);
    if (exists >= 0) {
      const next = cur.filter((_, k) => k !== exists);
      pinsRef.current = next;
      setPins(next);
      log(`Star unpinned (${next.length}/2 pinned).`);
      return;
    }
    const p = dataset.points[index];
    const t = apply(aRef.current, p);
    const next = [...cur, { index, p, t }].slice(-2);
    pinsRef.current = next;
    setPins(next);
    log(`Star pinned (${next.length}/2 pinned).`);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.focus({ preventScroll: true });
    if (step === 4) {
      drag.current = { kind: "rail", x0: e.clientX };
      return;
    }
    if (step === 2) {
      drag.current = { kind: "stretch", lx: e.clientX, ly: e.clientY };
      return;
    }
    const star = pickStar(e.clientX, e.clientY);
    if (star >= 0 && (step === 0 || step === 1 || step === 3 || step === 5)) {
      drag.current = { kind: "star", index: star, x0: e.clientX, y0: e.clientY, travel: 0, active: false };
      return;
    }
    if (step === 1 || step === 5) {
      drag.current = { kind: "turn", lx: e.clientX, ly: e.clientY };
    }
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const cur = drag.current;
    if (!cur) return;
    if (cur.kind === "rail") {
      if (Math.abs(e.clientX - cur.x0) > 48) {
        swapOrder();
        cur.x0 = e.clientX;
      }
      return;
    }
    if (cur.kind === "stretch") {
      const dx = e.clientX - cur.lx;
      const dy = e.clientY - cur.ly;
      cur.lx = e.clientX;
      cur.ly = e.clientY;
      const sx = clampScale(scaleRef.current[0] + dx / 130);
      const sy = clampScale(scaleRef.current[1] - dy / 130);
      scaleRef.current = [sx, sy];
      setScaleXY([sx, sy]);
      setA(scaling(sx, sy));
      return;
    }
    if (cur.kind === "turn") {
      const dx = e.clientX - cur.lx;
      cur.lx = e.clientX;
      cur.ly = e.clientY;
      const dTheta = dx * 0.008;
      rotTotalRef.current += Math.abs(dTheta);
      setA(mul(rotation(dTheta), aRef.current));
      return;
    }
    if (cur.kind === "star") {
      cur.travel = Math.max(cur.travel, Math.hypot(e.clientX - cur.x0, e.clientY - cur.y0));
      if (cur.travel < 6) return;
      cur.active = true;
      const target = screenToWorld2(e.clientX, e.clientY);
      if (!target) return;
      const pList: Vec2[] = [];
      const tList: Vec2[] = [];
      const wList: number[] = [];
      for (const pin of pinsRef.current) {
        pList.push(pin.p);
        tList.push(pin.t);
        wList.push(120);
      }
      const draggedP = dataset.points[cur.index];
      pList.push(draggedP);
      tList.push(target);
      wList.push(1);
      const solved = solveMat2Pins(aRef.current, pList, tList, wList, 0.015);
      if (solved && maxAbs2(solved) < 5) {
        setA(solved);
        const actual = apply(solved, draggedP);
        if (Math.hypot(actual[0] - target[0], actual[1] - target[1]) > 0.08) {
          setTension({ from: actual, to: target });
        } else {
          setTension(null);
        }
      }
      if (step === 0 && !met && pinsRef.current.length === 2 && cur.travel > 35 && !pinsRef.current.some((p) => p.index === cur.index)) {
        setMet(true);
        log("Two pins locked the entire plane — pulling a third star stretches the filament without moving space.");
      }
    }
  };

  const onPointerUp = () => {
    const cur = drag.current;
    if (cur?.kind === "star" && !cur.active && cur.travel < 6 && step === 0) {
      togglePin(cur.index);
    } else if (cur && step === 5) {
      setTries((n) => n + 1);
    }
    setTension(null);
    drag.current = null;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const k = e.key;
    const mult = e.shiftKey ? 3 : 1;
    if (k === "r" || k === "R") {
      e.preventDefault();
      resetStep();
      return;
    }
    if (step === 4 && (k === " " || k === "Enter" || k === "ArrowLeft" || k === "ArrowRight")) {
      e.preventDefault();
      swapOrder();
      return;
    }
    if (step === 2) {
      const ds = 0.08 * mult;
      let [sx, sy] = scaleRef.current;
      if (k === "ArrowRight") sx = clampScale(sx + ds);
      else if (k === "ArrowLeft") sx = clampScale(sx - ds);
      else if (k === "ArrowUp") sy = clampScale(sy + ds);
      else if (k === "ArrowDown") sy = clampScale(sy - ds);
      else return;
      e.preventDefault();
      scaleRef.current = [sx, sy];
      setScaleXY([sx, sy]);
      setA(scaling(sx, sy));
      return;
    }
    if (k === "ArrowLeft" || k === "ArrowRight") {
      e.preventDefault();
      const dTheta = (k === "ArrowRight" ? 0.1 : -0.1) * mult;
      rotTotalRef.current += Math.abs(dTheta);
      setA(mul(rotation(dTheta), aRef.current));
      if (step === 5) setTries((n) => n + 1);
    }
  };

  const description = useThrottledValue(
    `2×2 optical bench: determinant ${d.toFixed(2)}. ${describeDeterminant(targetM)}${
      showStrip ? ` 1D neuron shadow accuracy ${Math.round(score.accuracy * 100)}%.` : ""
    }`,
  );

  const hint =
    step === 0
      ? "drag any star to pull space · tap up to 2 stars to pin them"
      : step === 1
        ? "drag space or a star to turn the bands until the shadows part"
        : step === 2
          ? "drag horizontally or vertically to stretch, squeeze, or mirror F"
          : step === 3
            ? "drag a star onto the opposite band to collapse space into a caustic line"
            : step === 4
              ? "drag horizontally across the lenses (or press Space) to swap A·B and B·A"
              : "drag to turn or shear the core and ring · watch the shadow bar below";

  return (
    <HudSceneLayout
      label="Optical bench showing a 2×2 linear map reshaping two classes of starlight"
      description={description}
      surfaceRef={surfaceRef}
      surface={
        <div
          tabIndex={0}
          role="application"
          aria-label={hint}
          className="absolute inset-0 cursor-grab outline-none active:cursor-grabbing focus-visible:ring-1 focus-visible:ring-accent/40"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
        >
          {/* Minimal floating formula & status strip (observer layer, outside the law) */}
          <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2">
            <p className="rounded-pill border border-line bg-void/70 px-3 py-1 font-display text-base italic text-ink backdrop-blur-sm">
              {EQUATIONS[Math.min(step, EQUATIONS.length - 1)]}
            </p>
            <div className="pointer-events-auto flex items-center gap-2">
              <span className="rounded-pill border border-line bg-void/70 px-3 py-1 font-mono text-xs text-ink-muted tabular-nums backdrop-blur-sm">
                det = {Math.abs(d) < 0.005 ? "0.00" : d.toFixed(2)}
                {step === 0 ? ` · pins ${pins.length}/2` : ""}
                {step === 2 ? ` · ${scaleXY[0].toFixed(1)}×${scaleXY[1].toFixed(1)}` : ""}
                {step === 1 || step === 5 ? ` · neuron ${Math.round(score.accuracy * 100)}%` : ""}
              </span>
              {step === 4 ? (
                <button type="button" className="instrument-button !min-h-7 !px-3" onClick={swapOrder}>
                  {order === "AB" ? "A·B → swap" : "B·A → swap"}
                </button>
              ) : null}
              <button type="button" className="instrument-button !min-h-7 !px-2.5" onClick={resetStep} title="Reset (R)">
                Reset
              </button>
            </div>
          </div>

          <p className="pointer-events-none absolute inset-x-3 bottom-2.5 text-center font-mono text-[0.7rem] tracking-wide text-ink-faint">
            {hint}
          </p>
        </div>
      }
    />
  );
}
