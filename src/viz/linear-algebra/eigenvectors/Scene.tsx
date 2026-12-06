"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { fromFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { useLesson } from "@/features/lesson/context";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { useThrottledValue } from "@/viz/kit/hooks";
import { eig2 } from "@/viz/kit/math/mat2";
import { EigenLightForm } from "./form";
import { alignment, direction, presetIds, presets, type PresetId } from "./model";

const EQUATIONS = [
  "S¹ ↦ A(S¹)",
  "A v = λ v",
  "det(A − λI) = 0",
  "v_{k+1} = A v_k / ‖A v_k‖",
] as const;

const stageView = (el: HTMLElement | null): StageView | null => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return viewFor(r.left, r.top, r.width, r.height, 2.5, 2.1);
};

export default function EigenvectorsScene() {
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const { step, report } = useLesson();
  const field = useField();

  const [preset, setPreset] = useState<PresetId>("symmetric");
  const [theta, setTheta] = useState(0.95);
  const [passes, setPasses] = useState(1);
  const [met, setMet] = useState(false);
  const [notes, setNotes] = useState<readonly string[]>([]);
  const dragging = useRef(false);

  const log = useCallback(
    (note: string) => setNotes((cur) => (cur[0] === note ? cur : [note, ...cur.filter((n) => n !== note)].slice(0, 3))),
    [],
  );

  useEffect(() => {
    setMet(false);
    setNotes([]);
    if (step === 3) setPasses(1);
  }, [step]);

  const m = presets[preset].matrix;
  const form = useMemo(() => {
    if (!field) return null;
    return new EigenLightForm(field.capacity, () => stageView(surfaceRef.current), { m, theta: 0.95, step: 0, passes: 1 });
  }, [field, m]);

  useLayoutEffect(() => {
    if (form) form.state = { m, theta, step, passes };
  });
  useFieldForm(form, surfaceRef);

  const al = useMemo(() => alignment(m, direction(theta)), [m, theta]);
  const eigen = useMemo(() => eig2(m), [m]);

  useEffect(() => {
    if ((step === 0 || step === 1) && !met && Number.isFinite(al) && Math.abs(al) > 0.985) {
      setMet(true);
      log(al > 0 ? "Alignment flare! v and Av lie on the exact same ray (λ > 0)." : "Antiparallel flare! Av flipped straight back across the origin (λ < 0).");
    } else if (step === 3 && !met && passes >= 6) {
      setMet(true);
      log("After 6 cavity round-trips, every ray locked onto the dominant eigenvector.");
    }
  }, [al, step, met, passes, log]);

  useEffect(() => report({ met, notes }), [met, notes, report]);

  const updateAngle = (clientX: number, clientY: number) => {
    const v = stageView(surfaceRef.current);
    if (!v || !field) return;
    const p = fromFrame(v, field.unprojectAt(clientX, clientY, toFrame(v, 0, 0, 0)));
    setTheta(Math.atan2(p[1], p[0]));
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragging.current = true;
    updateAngle(e.clientX, e.clientY);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) updateAngle(e.clientX, e.clientY);
  };
  const onPointerUp = () => {
    dragging.current = false;
  };

  const eigLabel =
    eigen.kind === "real"
      ? `λ₁=${eigen.values[0].toFixed(2)}, λ₂=${eigen.values[1].toFixed(2)}`
      : `λ = ${eigen.re.toFixed(2)} ± ${eigen.im.toFixed(2)}i`;

  const desc = useThrottledValue(`Eigenvectors (${presets[preset].label}): ${eigLabel}. Alignment ${Number.isFinite(al) ? al.toFixed(2) : "—"}.`);

  return (
    <HudSceneLayout
      label="Polar lighthouse sweep and Fox-Li laser cavity showing eigenvectors"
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
            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
              {presetIds.map((id) => (
                <button
                  key={id}
                  type="button"
                  className="instrument-button !min-h-7 !px-2.5"
                  aria-pressed={preset === id}
                  onClick={() => {
                    setPreset(id);
                    if (step === 2) {
                      setMet(true);
                      log(`Switched lens to ${presets[id].label}.`);
                    }
                  }}
                >
                  {presets[id].label}
                </button>
              ))}
              {step === 3 ? (
                <button type="button" className="instrument-button !min-h-7 !px-2.5" onClick={() => setPasses((p) => (p >= 12 ? 1 : p + 1))}>
                  Bounce ({passes})
                </button>
              ) : null}
              <span className="rounded-pill border border-line bg-void/70 px-3 py-1 font-mono text-xs text-ink-muted tabular-nums backdrop-blur-sm">
                {eigLabel}
              </span>
            </div>
          </div>
          <p className="pointer-events-none absolute inset-x-3 bottom-2.5 text-center font-mono text-[0.7rem] tracking-wide text-ink-faint">
            {step === 3
              ? "press Bounce to run another Fox–Li cavity round-trip · try Rotation to see endless circulation"
              : "drag round the circle to sweep the white lighthouse beam until it flares on an eigenvector"}
          </p>
        </div>
      }
    />
  );
}
