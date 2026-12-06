"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { pointerToStage, viewFor, type StageView } from "@/features/field/optics/stage";
import { useLesson } from "@/features/lesson/context";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { TaylorLightForm, type TaylorLightState } from "./form";
import { etaLimit, fnIds, makeFns, regime, type FnId } from "./model";

const EQUATIONS = [
  "f(x) ≈ f(a) + f′(a)(x − a)",
  "f(x) ≈ f(a) + f′(a)(x−a) + ½ f″(a)(x−a)²",
  "x_{k+1} = (1 − ηλ) x_k",
  "diverges once η ≥ 2/λ",
  "curvature f″(a) changes from place to place",
] as const;

export default function TaylorScene() {
  const { step, report } = useLesson();
  const [fnId, setFnId] = useState<FnId>("bumpy");
  const [a, setA] = useState(1.2);
  const [order, setOrder] = useState<0 | 1 | 2>(1);
  const [lambda] = useState(1.4);
  const [eta, setEta] = useState(0.5);
  const [steps, setSteps] = useState(0);
  const [met, setMet] = useState(false);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  useEffect(() => {
    setMet(false);
    if (step === 0) { setFnId("bumpy"); setOrder(1); setSteps(0); setA(1.1); }
    else if (step === 1) { setFnId("bumpy"); setOrder(2); setSteps(0); setA(1.1); }
    else if (step === 2) { setFnId("quadratic"); setOrder(2); setEta(0.45); setSteps(8); setA(1.85); }
    else if (step === 3) { setFnId("quadratic"); setOrder(2); setEta(1.55); setSteps(8); setA(1.25); }
    else { setFnId("bumpy"); setOrder(2); setEta(0.55); setSteps(8); setA(1.65); }
  }, [step]);

  const fns = useMemo(() => makeFns(lambda), [lambda]);
  const fn = fns[fnId];
  const curv = fn.d2(a);
  const maxSafe = curv > 1e-3 ? etaLimit(curv) : Infinity;
  const reg = curv > 1e-3 ? regime(eta, curv) : "slow";

  useEffect(() => {
    if (met) return;
    if (step === 3 && reg === "diverging") setMet(true);
  }, [step, reg, met]);
  useEffect(() => { report({ met, notes: [] }); }, [report, met]);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.6, 2.3) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<TaylorLightState>({ step, fnId, a, order, lambda, eta, steps });
  stateRef.current = { step, fnId, a, order, lambda, eta, steps };

  const field = useField();
  const form = useMemo(
    () => (field ? new TaylorLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { step, fnId, a, order, lambda, eta, steps };
  }, [form, step, fnId, a, order, lambda, eta, steps]);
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

  const setFromPointer = useCallback((clientX: number, clientY: number) => {
    const v = viewRef.current;
    if (!v) return;
    const [wx] = pointerToStage(v, clientX, clientY);
    setA(Math.round(Math.max(-2.7, Math.min(2.7, (wx / 3.1) * 3)) * 50) / 50);
    setMet(true);
  }, []);

  return (
    <HudSceneLayout
      label="Taylor headlight and curvature stability bench"
      description={`Order ${order} Taylor fit at a = ${a.toFixed(2)}, curvature ${curv.toFixed(2)}`}
      surface={
        <div
          ref={stageElRef}
          onPointerDown={(e) => {
            draggingRef.current = true;
            (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
            setFromPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => { if (draggingRef.current) setFromPointer(e.clientX, e.clientY); }}
          onPointerUp={() => { draggingRef.current = false; }}
          className="relative h-full w-full cursor-ew-resize select-none touch-none"
        >
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {EQUATIONS[step] ?? EQUATIONS[0]}
              {`  ·  f″(a) = ${curv.toFixed(2)}  ·  2/λ = ${Number.isFinite(maxSafe) ? maxSafe.toFixed(2) : "∞"}${step >= 2 ? ` · ${reg}` : ""}`}
            </span>
          </div>

          <div className="pointer-events-auto absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-hairline/60 bg-paper/55 px-2.5 py-1 backdrop-blur-md">
            {fnIds.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setFnId(id)}
                className={`rounded-full px-2.5 py-0.5 text-xs ${fnId === id ? "bg-accent text-void" : "text-ink-muted hover:text-ink"}`}
              >
                {fns[id].label}
              </button>
            ))}
            <span className="mx-1 h-3 w-px bg-hairline" />
            {([0, 1, 2] as const).map((ord) => (
              <button
                key={ord}
                type="button"
                onClick={() => setOrder(ord)}
                className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${order === ord ? "bg-counter/25 text-ink" : "text-ink-muted hover:text-ink"}`}
              >
                {`ord ${ord}`}
              </button>
            ))}
            {step >= 2 && (
              <>
                <span className="mx-1 h-3 w-px bg-hairline" />
                {([
                  { label: "safe η", v: 0.45 },
                  { label: "bounce η", v: 1.25 },
                  { label: "η > 2/λ", v: 1.55 },
                ] as const).map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setEta(opt.v)}
                    className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                      Math.abs(eta - opt.v) < 0.08 ? "bg-accent/25 text-accent" : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </>
            )}
          </div>
        </div>
      }
    />
  );
}
