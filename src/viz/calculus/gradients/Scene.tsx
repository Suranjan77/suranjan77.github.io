"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { pointerToStage, viewFor, type StageView } from "@/features/field/optics/stage";
import { useLesson } from "@/features/lesson/context";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { GradientsLightForm, type GradientsLightState } from "./form";
import { directionalDerivative, surfaceIds, surfaces, unit, type SurfaceId } from "./model";

const EQUATIONS = [
  "∂f/∂x,  ∂f/∂y  (orthogonal slices)",
  "∇f = (∂f/∂x, ∂f/∂y)ᵀ",
  "∇f ⊥ contour",
  "D_u f = ∇f · u = ‖∇f‖ cos θ",
  "follow ±∇f across every contour",
] as const;

export default function GradientsScene() {
  const { step, report } = useLesson();
  const [surfaceId, setSurfaceId] = useState<SurfaceId>("rolling");
  const [x, setX] = useState(1.2);
  const [y, setY] = useState(0.8);
  const [theta, setTheta] = useState(0.45);
  const [met, setMet] = useState(false);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);
  const dragKindRef = useRef<"pt" | "dir" | null>(null);

  useEffect(() => { setMet(false); }, [step]);
  useEffect(() => { report({ met, notes: [] }); }, [report, met]);

  const surface = surfaces[surfaceId];
  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.2, 2.5) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<GradientsLightState>({ step, surfaceId, x, y, theta });
  stateRef.current = { step, surfaceId, x, y, theta };

  const field = useField();
  const form = useMemo(
    () => (field ? new GradientsLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { step, surfaceId, x, y, theta };
  }, [form, step, surfaceId, x, y, theta]);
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

  const toDomain = useCallback((clientX: number, clientY: number): [number, number] => {
    const v = viewRef.current;
    if (!v) return [x, y];
    const [wx, wy] = pointerToStage(v, clientX, clientY);
    const [x0, x1] = surface.domain.x;
    const [y0, y1] = surface.domain.y;
    return [
      x0 + Math.max(0.03, Math.min(0.97, wx / 4.8 + 0.5)) * (x1 - x0),
      y0 + Math.max(0.03, Math.min(0.97, wy / 4.0 + 0.5)) * (y1 - y0),
    ];
  }, [surface, x, y]);

  const [gx, gy] = surface.grad(x, y);
  const gNorm = Math.hypot(gx, gy);
  const du = directionalDerivative(surface, x, y, unit(theta));

  return (
    <HudSceneLayout
      label="Gradients 3D contour terrain"
      description={`Gradient (${gx.toFixed(2)}, ${gy.toFixed(2)}) at (${x.toFixed(2)}, ${y.toFixed(2)})`}
      surface={
        <div
          ref={stageElRef}
          onPointerDown={(e) => {
            const [dx, dy] = toDomain(e.clientX, e.clientY);
            const u = unit(theta);
            const distToDir = Math.hypot(dx - (x + u[0]), dy - (y + u[1]));
            dragKindRef.current = step >= 3 && distToDir < 0.7 ? "dir" : "pt";
            (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
            if (dragKindRef.current === "dir") setTheta(Math.atan2(dy - y, dx - x));
            else { setX(Math.round(dx * 50) / 50); setY(Math.round(dy * 50) / 50); }
          }}
          onPointerMove={(e) => {
            if (!dragKindRef.current) return;
            const [dx, dy] = toDomain(e.clientX, e.clientY);
            if (dragKindRef.current === "dir") {
              setTheta(Math.atan2(dy - y, dx - x));
              setMet(true);
            } else {
              setX(Math.round(dx * 50) / 50);
              setY(Math.round(dy * 50) / 50);
              if (step !== 3) setMet(true);
            }
          }}
          onPointerUp={() => { dragKindRef.current = null; }}
          className="relative h-full w-full cursor-move select-none touch-none"
        >
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {EQUATIONS[step] ?? EQUATIONS[0]}
              {`  ·  ‖∇f‖ = ${gNorm.toFixed(2)}${step >= 3 ? ` · D_u f = ${du.toFixed(2)}` : ""}`}
            </span>
          </div>

          <div className="pointer-events-auto absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-hairline/60 bg-paper/55 px-2.5 py-1 backdrop-blur-md">
            {surfaceIds.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setSurfaceId(id);
                  const s = surfaces[id];
                  setX(s.start[0]);
                  setY(s.start[1]);
                }}
                className={`rounded-full px-2.5 py-0.5 text-xs transition-colors ${
                  surfaceId === id ? "bg-accent text-void" : "text-ink-muted hover:text-ink"
                }`}
              >
                {surfaces[id].label}
              </button>
            ))}
          </div>
        </div>
      }
    />
  );
}
