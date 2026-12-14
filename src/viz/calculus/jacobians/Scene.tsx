"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { pointerToStage, viewFor, type StageView } from "@/features/field/optics/stage";
import { useLesson } from "@/features/lesson/context";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { det } from "@/viz/kit/math/mat2";
import { JacobiansLightForm, type JacobiansLightState } from "./form";
import { mapIds, maps, type MapId, type Vec } from "./model";

const EQUATIONS = [
  "F(x, y) warps straight lines into curves",
  "F(p + δ) ≈ F(p) + J(p) δ",
  "columns of J = where edges go",
  "area scale = |det J|",
  "saturated tanh ⇒ det J → 0",
] as const;

export default function JacobiansScene() {
  const { step, report } = useLesson();
  const [mapId, setMapId] = useState<MapId>("square");
  const [p, setP] = useState<Vec>([0.85, 0.55]);
  const [eps, setEps] = useState(0.5);
  const [met, setMet] = useState(false);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  useEffect(() => {
    setMet(false);
    if (step === 0) { setMapId("square"); setEps(0.55); setP([0.85, 0.55]); }
    else if (step === 1) { setMapId("square"); setEps(0.5); }
    else if (step === 2) { setMapId("square"); setEps(0.14); }
    else if (step === 3) { setMapId("swirl"); setEps(0.25); setP([0.9, 0.4]); }
    else { setMapId("layer"); setEps(0.28); setP([0.3, 0.2]); }
  }, [step]);

  const m = maps[mapId];
  const J = m.J(p[0], p[1]);
  const d = det(J);

  useEffect(() => {
    if (met) return;
    if (step === 1 && eps <= 0.16) setMet(true);
    if (step === 4 && mapId === "layer" && Math.abs(d) < 0.25) setMet(true);
  }, [step, eps, mapId, d, met]);
  useEffect(() => { report({ met, notes: [] }); }, [report, met]);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.8, 2.2) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<JacobiansLightState>({ mapId, p, eps });
  stateRef.current = { mapId, p, eps };

  const field = useField();
  const form = useMemo(
    () => (field ? new JacobiansLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { mapId, p, eps };
  }, [form, mapId, p, eps]);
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
    const [wx, wy] = pointerToStage(v, clientX, clientY);
    const nx = Math.max(-m.input * 0.88, Math.min(m.input * 0.88, ((wx + 1.85) / 1.38) * m.input));
    const ny = Math.max(-m.input * 0.88, Math.min(m.input * 0.88, (wy / 1.38) * m.input));
    setP([Math.round(nx * 50) / 50, Math.round(ny * 50) / 50]);
    if (step === 0 || step === 2 || step === 3) setMet(true);
  }, [m, step]);

  return (
    <HudSceneLayout
      label="Jacobians caustic glass and magnifying loupe"
      description={`det J = ${d.toFixed(3)} at (${p[0].toFixed(2)}, ${p[1].toFixed(2)})`}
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
          className="relative h-full w-full cursor-move select-none touch-none"
        >
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {EQUATIONS[step] ?? EQUATIONS[0]}
              {`  ·  det J = ${d.toFixed(2)}  ·  ε = ${eps.toFixed(2)}`}
            </span>
          </div>

          <div className="pointer-events-auto absolute bottom-3 left-1/2 flex w-max max-w-full -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-hairline/60 bg-paper/55 px-2.5 py-1 backdrop-blur-md">
            {mapIds.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setMapId(id)}
                className={`rounded-full px-2.5 py-0.5 text-xs transition-colors ${
                  mapId === id ? "bg-accent text-void" : "text-ink-muted hover:text-ink"
                }`}
              >
                {maps[id].label}
              </button>
            ))}
            <span className="mx-1 h-3 w-px bg-hairline" />
            {([0.6, 0.25, 0.08] as const).map((eVal) => (
              <button
                key={eVal}
                type="button"
                onClick={() => setEps(eVal)}
                className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                  Math.abs(eps - eVal) < 0.05 ? "bg-counter/25 text-ink" : "text-ink-muted hover:text-ink"
                }`}
              >
                {`ε=${eVal}`}
              </button>
            ))}
          </div>
        </div>
      }
    />
  );
}
