"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { ActionButton, Segmented, Slider, Toggle } from "@/viz/kit/controls";
import { RegressionLightForm, type RegressionLightState } from "./form";
import { leastSquares, makeLinearData, rSquared, sse, type Line } from "./model";

export default function RegressionScene() {
  const [mode, setMode] = useState<"linear" | "logistic">("linear");
  const [seed, setSeed] = useState(1);
  const points = useMemo(() => makeLinearData(16, seed, 2.0), [seed]);
  const ols = useMemo(() => leastSquares(points), [points]);
  const [line, setLine] = useState<Line>({ slope: 0.2, intercept: -0.3 });
  const [showSquares, setShowSquares] = useState(true);
  const [wAngle, setWAngle] = useState(1.2);
  const [wSharp, setWSharp] = useState(2.2);
  const [bias, setBias] = useState(0);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.3, 2.5) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<RegressionLightState>({ mode, points, line, showSquares, wAngle, wSharp, bias });
  stateRef.current = { mode, points, line, showSquares, wAngle, wSharp, bias };

  const field = useField();
  const form = useMemo(
    () => (field ? new RegressionLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { mode, points, line, showSquares, wAngle, wSharp, bias };
  }, [form, mode, points, line, showSquares, wAngle, wSharp, bias]);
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

  const err = sse(points, line);
  const r2 = rSquared(points, line);

  return (
    <HudSceneLayout
      stage={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {mode === "linear"
                ? `y = ${line.slope.toFixed(2)}x + ${line.intercept.toFixed(2)}  ·  SSE = ${err.toFixed(2)}  ·  R² = ${r2.toFixed(3)}`
                : `P(y=1 | x) = σ(w·x + b)  ·  ‖w‖ = ${wSharp.toFixed(1)}  ·  b = ${bias.toFixed(2)}`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            {mode === "linear"
              ? "Amber squares show rᵢ² · dashed cyan line is the closed-form OLS optimum"
              : "White boundary is P = 0.5 · higher ‖w‖ sharpens the sigmoid penumbra"}
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Mode"
            value={mode}
            onChange={setMode}
            options={[
              { value: "linear", label: "Linear" },
              { value: "logistic", label: "Logistic" },
            ]}
          />
          {mode === "linear" ? (
            <>
              <div className="w-32">
                <Slider label="Slope m" value={line.slope} min={-1.5} max={1.5} step={0.02} onChange={(slope) => setLine((l) => ({ ...l, slope }))} />
              </div>
              <div className="w-32">
                <Slider label="Intercept b" value={line.intercept} min={-1.5} max={1.5} step={0.02} onChange={(intercept) => setLine((l) => ({ ...l, intercept }))} />
              </div>
              <ActionButton onClick={() => setLine({ slope: Number(ols.slope.toFixed(2)), intercept: Number(ols.intercept.toFixed(2)) })}>
                Snap OLS
              </ActionButton>
              <Toggle label="r² squares" checked={showSquares} onChange={setShowSquares} />
            </>
          ) : (
            <>
              <div className="w-32">
                <Slider label="Angle" value={wAngle} min={-Math.PI} max={Math.PI} step={0.05} onChange={setWAngle} />
              </div>
              <div className="w-32">
                <Slider label="Sharpness ‖w‖" value={wSharp} min={0.4} max={6} step={0.1} onChange={setWSharp} />
              </div>
              <div className="w-28">
                <Slider label="Bias b" value={bias} min={-2} max={2} step={0.05} onChange={setBias} />
              </div>
            </>
          )}
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New data</ActionButton>
        </div>
      }
    />
  );
}
