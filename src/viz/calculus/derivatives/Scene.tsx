"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { pointerToStage, viewFor, type StageView } from "@/features/field/optics/stage";
import { useLesson } from "@/features/lesson/context";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { DerivativesLightForm, type DerivativesLightState } from "./form";
import { curveIds, curves, secantError, secantSlope, type CurveId } from "./model";

const EQUATIONS = [
  "(f(x + h) − f(x)) / h",
  "f′(x) = lim_{h→0} (f(x+h) − f(x)) / h",
  "x ↦ f′(x)",
  "f′(x*) = 0  (turning point)",
  "left slope 0 ≠ right slope 1",
] as const;

export default function DerivativesScene() {
  const { step, report } = useLesson();
  const [curveId, setCurveId] = useState<CurveId>("cubic");
  const [x, setX] = useState(0.5);
  const [h, setH] = useState(1.1);
  const [met, setMet] = useState(false);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);
  const dragModeRef = useRef<"x" | "h" | null>(null);

  useEffect(() => {
    setMet(false);
    if (step === 0) { setCurveId("cubic"); setX(0.3); setH(1.15); }
    else if (step === 1) { setCurveId("cubic"); setX(0.75); setH(0.9); }
    else if (step === 2) { setCurveId("cubic"); setX(-1.4); setH(0.01); }
    else if (step === 3) { setCurveId("cubic"); setX(0.4); setH(0.01); }
    else { setCurveId("relu"); setX(0.6); setH(0.01); }
  }, [step]);

  const curve = curves[curveId];
  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.5, 2.4) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<DerivativesLightState>({ step, curveId, x, h, traced: [] });
  stateRef.current = { step, curveId, x, h, traced: [] };

  const field = useField();
  const form = useMemo(
    () => (field ? new DerivativesLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { step, curveId, x, h, traced: [] };
  }, [form, step, curveId, x, h]);
  useFieldForm(form, stageElRef);

  const measure = useCallback(() => {
    const el = stageElRef.current;
    if (el) setStageRect(el.getBoundingClientRect());
  }, []);
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (ro && stageElRef.current) ro.observe(stageElRef.current);
    return () => {
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
  }, [measure]);

  // Step discovery check
  useEffect(() => {
    if (met) return;
    if (step === 1 && h <= 0.04) setMet(true);
    if (step === 3 && Math.abs(curve.df(x)) < 0.06) setMet(true);
    if (step === 4 && curveId === "relu" && Math.abs(x) < 0.08) setMet(true);
  }, [step, h, x, curve, curveId, met]);

  useEffect(() => {
    report({ met, notes: [] });
  }, [report, met]);

  const xFromPointer = useCallback((clientX: number, clientY: number) => {
    const v = viewRef.current;
    if (!v) return x;
    const [wx] = pointerToStage(v, clientX, clientY);
    const t = Math.max(0.02, Math.min(0.98, (wx + 2.85) / 5.4));
    return curve.x[0] + t * (curve.x[1] - curve.x[0]);
  }, [curve, x]);

  const mSec = secantSlope(curve, x, h);
  const mTrue = curve.df(x);
  const err = secantError(curve, x, h);
  const atKink = curve.kink !== undefined && Math.abs(x - curve.kink) < 0.08;

  return (
    <HudSceneLayout
      label="Derivatives as slopes optical bench"
      description={`Grazing tangent laser at x = ${x.toFixed(2)} with slope ${mTrue.toFixed(2)}`}
      surface={
        <div
          ref={stageElRef}
          onPointerDown={(e) => {
            const px = xFromPointer(e.clientX, e.clientY);
            dragModeRef.current = h > 0.08 && Math.abs(px - (x + h)) < Math.abs(px - x) ? "h" : "x";
            (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
            if (dragModeRef.current === "h") setH(Math.max(0.005, Math.min(2.0, px - x)));
            else setX(Math.round(px * 50) / 50);
          }}
          onPointerMove={(e) => {
            if (!dragModeRef.current) return;
            const px = xFromPointer(e.clientX, e.clientY);
            if (dragModeRef.current === "h") setH(Math.max(0.005, Math.min(2.0, px - x)));
            else {
              setX(Math.round(px * 50) / 50);
              if (step === 0 || step === 2) setMet(true);
            }
          }}
          onPointerUp={() => { dragModeRef.current = null; }}
          className="relative h-full w-full cursor-ew-resize select-none touch-none"
        >
          {/* Floating equation pill — matches pilot */}
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {EQUATIONS[step] ?? EQUATIONS[0]}
              {atKink
                ? "  ·  kink: 0 vs 1"
                : `  ·  f′(${x.toFixed(2)}) = ${mTrue.toFixed(2)}${h > 0.04 ? ` · secant ${mSec.toFixed(2)} (err ${err.toFixed(2)})` : ""}`}
            </span>
          </div>

          {/* Minimal floating curve pills & h → 0 button (zero slider dock!) */}
          <div className="pointer-events-auto absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-hairline/60 bg-paper/55 px-2.5 py-1 backdrop-blur-md">
            {curveIds.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setCurveId(id);
                  setX(id === "relu" ? 0 : 0.5);
                }}
                className={`rounded-full px-2.5 py-0.5 text-xs transition-colors ${
                  curveId === id ? "bg-accent text-void" : "text-ink-muted hover:text-ink"
                }`}
              >
                {curves[id].label}
              </button>
            ))}
            {h > 0.03 ? (
              <button
                type="button"
                onClick={() => setH(0.005)}
                className="ml-1 rounded-full border border-accent/60 px-2.5 py-0.5 font-mono text-[11px] text-accent hover:bg-accent/15"
              >
                h → 0
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setH(0.95)}
                className="ml-1 rounded-full border border-hairline/60 px-2.5 py-0.5 font-mono text-[11px] text-ink-muted hover:text-ink"
              >
                open h
              </button>
            )}
          </div>
        </div>
      }
    />
  );
}
