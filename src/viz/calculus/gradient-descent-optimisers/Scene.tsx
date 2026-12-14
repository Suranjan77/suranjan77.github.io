"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { pointerToStage, viewFor, type StageView } from "@/features/field/optics/stage";
import { useLesson } from "@/features/lesson/context";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import type { Vec } from "@/viz/kit/math/landscapes";
import { OptimisersLightForm, type OptimisersLightState } from "./form";
import { terrainIds, terrains, type OptimiserId, type TerrainId } from "./model";

const EQUATIONS = [
  "θ ← θ − η ∇L  (zig-zags across ravine)",
  "v ← βv + ∇L  (momentum cancels side-to-side)",
  "RMSProp & Adam rescale each coordinate",
  "Rosenbrock curved banana valley",
  "minibatch noise knocks comets off the saddle",
] as const;

export default function OptimisersScene() {
  const { step, report } = useLesson();
  const [terrainId, setTerrainId] = useState<TerrainId>("ravine");
  const [start, setStart] = useState<Vec>(terrains.ravine.start);
  const [progress, setProgress] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [noise, setNoise] = useState(0);
  const [enabled, setEnabled] = useState<Record<OptimiserId, boolean>>({ sgd: true, momentum: false, rmsprop: false, adam: false });
  const [met, setMet] = useState(false);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  useEffect(() => {
    setMet(false);
    if (step === 0) {
      setTerrainId("ravine"); setStart(terrains.ravine.start); setNoise(0);
      setEnabled({ sgd: true, momentum: false, rmsprop: false, adam: false });
    } else if (step === 1) {
      setTerrainId("ravine"); setStart(terrains.ravine.start); setNoise(0);
      setEnabled({ sgd: true, momentum: true, rmsprop: false, adam: false });
    } else if (step === 2) {
      setTerrainId("ravine"); setStart(terrains.ravine.start); setNoise(0);
      setEnabled({ sgd: true, momentum: true, rmsprop: true, adam: true });
    } else if (step === 3) {
      setTerrainId("rosenbrock"); setStart(terrains.rosenbrock.start); setNoise(0);
      setEnabled({ sgd: true, momentum: true, rmsprop: true, adam: true });
    } else {
      setTerrainId("saddle"); setStart(terrains.saddle.start); setNoise(0.25);
      setEnabled({ sgd: true, momentum: true, rmsprop: true, adam: true });
    }
    setProgress(0);
    setPlaying(true);
  }, [step]);

  useEffect(() => { report({ met, notes: [] }); }, [report, met]);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.4, 2.5) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<OptimisersLightState>({ terrainId, start, progress, noise, enabled });
  stateRef.current = { terrainId, start, progress, noise, enabled };

  const field = useField();
  const form = useMemo(
    () => (field ? new OptimisersLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { terrainId, start, progress, noise, enabled };
  }, [form, terrainId, start, progress, noise, enabled]);
  useFieldForm(form, stageElRef);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      // A frame may have begun before the effect recorded its start time.
      const dt = Math.max(0, now - last) / 1000;
      last = now;
      setProgress((p) => {
        const next = p + dt * 0.4;
        if (next >= 1) {
          setPlaying(false);
          setMet(true);
          return 1;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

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
    const l = terrains[terrainId].landscape;
    const [x0, x1] = l.domain.x;
    const [y0, y1] = l.domain.y;
    const nx = x0 + Math.max(0.05, Math.min(0.95, wx / 5.2 + 0.5)) * (x1 - x0);
    const ny = y0 + Math.max(0.05, Math.min(0.95, wy / 4.2 + 0.5)) * (y1 - y0);
    setStart([Math.round(nx * 20) / 20, Math.round(ny * 20) / 20]);
    setProgress(1);
    setPlaying(false);
  }, [terrainId]);

  return (
    <HudSceneLayout
      label="Optimisers 3D comet race"
      description="SGD, Momentum, RMSProp and Adam racing across a 3D loss landscape"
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
              {"  ·  White SGD · Amber Mom · Cyan RMS · Mint Adam"}
            </span>
          </div>

          <div className="pointer-events-auto absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-hairline/60 bg-paper/55 px-2.5 py-1 backdrop-blur-md">
            <button
              type="button"
              onClick={() => { setProgress(0); setPlaying(true); }}
              className="rounded-full bg-accent px-3 py-0.5 text-xs text-void"
            >
              Race
            </button>
            {terrainIds.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setTerrainId(id);
                  setStart(terrains[id].start);
                  setProgress(0);
                  setPlaying(true);
                }}
                className={`rounded-full px-2.5 py-0.5 text-xs ${terrainId === id ? "bg-counter/25 text-ink" : "text-ink-muted hover:text-ink"}`}
              >
                {terrains[id].landscape.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => { setNoise((n) => (n > 0 ? 0 : 0.25)); setProgress(0); setPlaying(true); }}
              className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] ${noise > 0 ? "bg-accent/25 text-accent" : "text-ink-muted hover:text-ink"}`}
            >
              {noise > 0 ? "Noise ON" : "Noise OFF"}
            </button>
          </div>
        </div>
      }
    />
  );
}
