"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { fromFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { useLesson } from "@/features/lesson/context";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { useThrottledValue } from "@/viz/kit/hooks";
import type { Vec2 } from "@/viz/kit/math/vec";
import { NormsLightForm } from "./form";
import { formatP, lineThrough, lpNorm, minNormOnLine, projectOntoLine } from "./model";

const EQUATIONS = [
  "‖x‖∞ ≤ ‖x‖₂ ≤ ‖x‖₁",
  "{ x : ‖x‖_p = 1 }",
  "(b − proj_a b) ⊥ a",
  "min ‖w‖₁  s.t.  n·w = c",
] as const;

const stageView = (el: HTMLElement | null): StageView | null => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return viewFor(r.left, r.top, r.width, r.height, 2.4, 2.0);
};

export default function NormsScene() {
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const { step, report } = useLesson();
  const field = useField();

  const [p, setP] = useState<number>(2);
  const [x, setX] = useState<Vec2>([1.1, 0.85]);
  const [lineDir, setLineDir] = useState<Vec2>([1.4, 0.55]);
  const [constraintA, setConstraintA] = useState<Vec2>([-0.4, 1.35]);
  const [constraintB, setConstraintB] = useState<Vec2>([1.55, 0.45]);
  const [met, setMet] = useState(false);
  const [notes, setNotes] = useState<readonly string[]>([]);
  const drag = useRef<"x" | "cA" | "cB" | null>(null);

  const log = useCallback(
    (note: string) => setNotes((cur) => (cur[0] === note ? cur : [note, ...cur.filter((n) => n !== note)].slice(0, 3))),
    [],
  );

  useEffect(() => {
    setMet(false);
    setNotes([]);
    if (step === 3) setP(1);
    else if (step === 0 || step === 1) setP(2);
  }, [step]);

  const form = useMemo(() => {
    if (!field) return null;
    return new NormsLightForm(field.capacity, () => stageView(surfaceRef.current), {
      step: 0,
      p: 2,
      x: [1.1, 0.85],
      lineDir: [1.4, 0.55],
      constraintA: [-0.4, 1.35],
      constraintB: [1.55, 0.45],
    });
  }, [field]);

  useLayoutEffect(() => {
    if (form) form.state = { step, p, x, lineDir, constraintA, constraintB };
  });
  useFieldForm(form, surfaceRef);

  const worldFromPointer = (clientX: number, clientY: number): Vec2 | null => {
    const v = stageView(surfaceRef.current);
    if (!v || !field) return null;
    const pt = fromFrame(v, field.unprojectAt(clientX, clientY, toFrame(v, 0, 0, 0)));
    return [Math.max(-2.1, Math.min(2.1, pt[0])), Math.max(-1.75, Math.min(1.75, pt[1]))];
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = worldFromPointer(e.clientX, e.clientY);
    if (!pt) return;
    if (step === 3) {
      const da = Math.hypot(pt[0] - constraintA[0], pt[1] - constraintA[1]);
      const db = Math.hypot(pt[0] - constraintB[0], pt[1] - constraintB[1]);
      drag.current = da <= db ? "cA" : "cB";
      if (drag.current === "cA") setConstraintA(pt);
      else setConstraintB(pt);
    } else {
      drag.current = "x";
      setX(pt);
    }
    if (!met) {
      setMet(true);
      log(step === 3 ? "With L1, the first-arrival flash snaps onto an axis where one weight is zero." : "Wavefront updated.");
    }
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const pt = worldFromPointer(e.clientX, e.clientY);
    if (!pt) return;
    if (drag.current === "x") setX(pt);
    else if (drag.current === "cA") setConstraintA(pt);
    else if (drag.current === "cB") setConstraintB(pt);
  };

  const onPointerUp = () => {
    drag.current = null;
  };

  useEffect(() => report({ met, notes }), [met, notes, report]);

  const hit = useMemo(() => {
    const { n, c } = lineThrough(constraintA, constraintB);
    return minNormOnLine(n, c, p);
  }, [constraintA, constraintB, p]);

  const proj = useMemo(() => projectOntoLine(x, lineDir), [x, lineDir]);
  const desc = useThrottledValue(
    step === 2
      ? `Orthogonal residual length ${proj.distance.toFixed(2)}.`
      : step === 3
        ? `Minimum L${formatP(p)} solution at (${hit[0].toFixed(2)}, ${hit[1].toFixed(2)}).`
        : `L${formatP(p)} norm is ${lpNorm(x, p).toFixed(2)}.`,
  );

  return (
    <HudSceneLayout
      label="Optical wavefronts showing L1, L2 and L-infinity norms and orthogonal projection"
      description={desc}
      surfaceRef={surfaceRef}
      surface={
        <div
          tabIndex={0}
          role="application"
          className="absolute inset-0 cursor-grab outline-none active:cursor-grabbing"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2">
            <p className="rounded-pill border border-line bg-void/70 px-3 py-1 font-display text-base italic text-ink backdrop-blur-sm">
              {EQUATIONS[Math.min(step, EQUATIONS.length - 1)]}
            </p>
            <div className="pointer-events-auto flex items-center gap-1.5">
              {step !== 2 ? (
                <>
                  {[1, 2, Infinity].map((val) => (
                    <button
                      key={String(val)}
                      type="button"
                      className="instrument-button !min-h-7 !px-2.5"
                      aria-pressed={p === val}
                      onClick={() => {
                        setP(val);
                        setMet(true);
                        log(`Switched medium to L${formatP(val)}.`);
                      }}
                    >
                      L{formatP(val)}
                    </button>
                  ))}
                </>
              ) : (
                <button
                  type="button"
                  className="instrument-button !min-h-7 !px-2.5"
                  onClick={() => setLineDir(([dx, dy]) => [dx * Math.cos(0.4) - dy * Math.sin(0.4), dx * Math.sin(0.4) + dy * Math.cos(0.4)])}
                >
                  Tilt line
                </button>
              )}
              <span className="rounded-pill border border-line bg-void/70 px-3 py-1 font-mono text-xs text-ink-muted tabular-nums backdrop-blur-sm">
                {step === 2 ? `d = ${proj.distance.toFixed(2)}` : step === 3 ? `w* = (${hit[0].toFixed(2)}, ${hit[1].toFixed(2)})` : `‖x‖ = ${lpNorm(x, p).toFixed(2)}`}
              </span>
            </div>
          </div>
          <p className="pointer-events-none absolute inset-x-3 bottom-2.5 text-center font-mono text-[0.7rem] tracking-wide text-ink-faint">
            {step === 3
              ? "drag either handle of the constraint line · switch L1 and L2 to see corner-locking"
              : "drag the point across the wavefront medium · switch L1, L2, L∞ above"}
          </p>
        </div>
      }
    />
  );
}
