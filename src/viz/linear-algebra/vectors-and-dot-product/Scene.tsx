"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { fromFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { useLesson } from "@/features/lesson/context";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { useThrottledValue } from "@/viz/kit/hooks";
import type { Vec2 } from "@/viz/kit/math/vec";
import { VectorsLightForm } from "./form";
import { analysePair, rankBySimilarity, words } from "./model";

const EQUATIONS = [
  "a · b = |a| |b| cos θ",
  "proj_b(a) = (a · b / |b|²) b",
  "cos θ = (a · b) / (|a| |b|)",
  "score(q, w) = cos(q, w)",
] as const;

const stageView = (el: HTMLElement | null): StageView | null => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return viewFor(r.left, r.top, r.width, r.height, 2.5, 2.1);
};

export default function VectorsScene() {
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const { step, report } = useLesson();
  const field = useField();

  const [a, setA] = useState<Vec2>([1.45, 0.85]);
  const [b, setB] = useState<Vec2>([1.3, -0.35]);
  const [normalise, setNormalise] = useState(false);
  const [met, setMet] = useState(false);
  const [notes, setNotes] = useState<readonly string[]>([]);
  const drag = useRef<"a" | "b" | null>(null);
  const signFlipRef = useRef({ pos: false, neg: false });

  const log = useCallback(
    (note: string) => setNotes((cur) => (cur[0] === note ? cur : [note, ...cur.filter((n) => n !== note)].slice(0, 3))),
    [],
  );

  useEffect(() => {
    setMet(false);
    setNotes([]);
    signFlipRef.current = { pos: false, neg: false };
    setNormalise(step === 2);
    if (step === 3) setA([1.5, 0.45]);
  }, [step]);

  const form = useMemo(() => {
    if (!field) return null;
    return new VectorsLightForm(field.capacity, () => stageView(surfaceRef.current), { a: [1.45, 0.85], b: [1.3, -0.35], step: 0, normalise: false });
  }, [field]);

  useLayoutEffect(() => {
    if (form) form.state = { a, b, step, normalise };
  });
  useFieldForm(form, surfaceRef);

  const aUse: Vec2 = normalise ? unit2(a) : a;
  const bUse: Vec2 = normalise ? unit2(b) : b;
  const info = useMemo(() => analysePair(aUse, bUse), [aUse, bUse]);
  const ranked = useMemo(() => rankBySimilarity(a), [a]);

  useEffect(() => {
    if (info.dot > 0.2) signFlipRef.current.pos = true;
    if (info.dot < -0.2) signFlipRef.current.neg = true;
    if (step === 0 && !met && signFlipRef.current.pos && signFlipRef.current.neg) {
      setMet(true);
      log("Past 90° the beam left the cyan front face and lit the coral back face.");
    } else if (step === 1 && !met && Math.abs(info.cosine) < 0.08) {
      setMet(true);
      log("At 90° the vane sits edge-on: shadow and caught light vanish together.");
    } else if (step === 2 && !met && Math.hypot(a[0], a[1]) > 1.8) {
      setMet(true);
      log("With unit power, stretching a leaves cosine similarity untouched.");
    } else if (step === 3 && !met && ranked[0]?.word !== "cat") {
      setMet(true);
      log(`Query now lights "${ranked[0]?.word}" brightest (cos = ${ranked[0]?.cosine.toFixed(2)}).`);
    }
  }, [info, step, met, a, ranked, log]);

  useEffect(() => report({ met, notes }), [met, notes, report]);

  const worldFromPointer = (clientX: number, clientY: number): Vec2 | null => {
    const v = stageView(surfaceRef.current);
    if (!v || !field) return null;
    const p = fromFrame(v, field.unprojectAt(clientX, clientY, toFrame(v, 0, 0, 0)));
    return [Math.max(-2.2, Math.min(2.2, p[0])), Math.max(-1.85, Math.min(1.85, p[1]))];
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.focus({ preventScroll: true });
    const p = worldFromPointer(e.clientX, e.clientY);
    if (!p) return;
    if (step === 3) {
      drag.current = "a";
      setA(p);
      return;
    }
    const da = Math.hypot(p[0] - aUse[0], p[1] - aUse[1]);
    const db = Math.hypot(p[0] - bUse[0], p[1] - bUse[1]);
    drag.current = da <= db ? "a" : "b";
    if (drag.current === "a") setA(p);
    else setB(p);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const p = worldFromPointer(e.clientX, e.clientY);
    if (!p) return;
    if (drag.current === "a") setA(p);
    else setB(p);
  };

  const onPointerUp = () => {
    drag.current = null;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const s = e.shiftKey ? 0.25 : 0.1;
    if (e.key === "ArrowRight") setA(([x, y]) => [Math.min(2.2, x + s), y]);
    else if (e.key === "ArrowLeft") setA(([x, y]) => [Math.max(-2.2, x - s), y]);
    else if (e.key === "ArrowUp") setA(([x, y]) => [x, Math.min(1.85, y + s)]);
    else if (e.key === "ArrowDown") setA(([x, y]) => [x, Math.max(-1.85, y - s)]);
    else if (e.key === "r" || e.key === "R") {
      setA([1.45, 0.85]);
      setB([1.3, -0.35]);
    } else return;
    e.preventDefault();
  };

  // Word label screen positions on Step 4
  const [labelPos, setLabelPos] = useState<{ word: string; x: number; y: number; cos: number }[]>([]);
  useEffect(() => {
    if (step !== 3 || !field || !surfaceRef.current) {
      setLabelPos([]);
      return;
    }
    const r = surfaceRef.current.getBoundingClientRect();
    const v = viewFor(r.left, r.top, r.width, r.height, 2.5, 2.1);
    const qa = unit2(a);
    setLabelPos(
      words.map((w) => {
        const s = field.project(toFrame(v, w.vector[0], w.vector[1], 0));
        const uw = unit2(w.vector);
        return { word: w.word, x: s.x - r.left, y: s.y - r.top, cos: qa[0] * uw[0] + qa[1] * uw[1] };
      }),
    );
  }, [step, field, a]);

  const desc = useThrottledValue(
    step === 3
      ? `Query lamp aimed at "${ranked[0]?.word}" with cosine ${ranked[0]?.cosine.toFixed(2)}.`
      : `Dot product ${info.dot.toFixed(2)}, angle ${Number.isFinite(info.angleDeg) ? Math.round(info.angleDeg) : 0} degrees.`,
  );

  return (
    <HudSceneLayout
      label="Collimated lamp beam shining onto a tilting two-sided solar vane"
      description={desc}
      surfaceRef={surfaceRef}
      surface={
        <div
          tabIndex={0}
          role="application"
          aria-label="Drag the white lamp tip or cyan vane tip to change angle and power"
          className="absolute inset-0 cursor-grab outline-none active:cursor-grabbing"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
        >
          <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2">
            <p className="rounded-pill border border-line bg-void/70 px-3 py-1 font-display text-base italic text-ink backdrop-blur-sm">
              {EQUATIONS[Math.min(step, EQUATIONS.length - 1)]}
            </p>
            <div className="pointer-events-auto flex items-center gap-2">
              <span className="rounded-pill border border-line bg-void/70 px-3 py-1 font-mono text-xs text-ink-muted tabular-nums backdrop-blur-sm">
                {step === 3
                  ? `top match: ${ranked[0]?.word ?? "—"} (${(ranked[0]?.cosine ?? 0).toFixed(2)})`
                  : `a·b = ${info.dot.toFixed(2)} · cos θ = ${Number.isFinite(info.cosine) ? info.cosine.toFixed(2) : "—"}`}
              </span>
              {step === 2 ? (
                <button type="button" className="instrument-button !min-h-7 !px-2.5" aria-pressed={normalise} onClick={() => setNormalise((n) => !n)}>
                  {normalise ? "Unit power: ON" : "Unit power: OFF"}
                </button>
              ) : null}
            </div>
          </div>

          {step === 3
            ? labelPos.map((l) => (
                <span
                  key={l.word}
                  style={{ transform: `translate(${l.x + 10}px, ${l.y - 8}px)` }}
                  className={`pointer-events-none absolute top-0 left-0 font-mono text-xs ${l.cos > 0.7 ? "text-ink" : "text-ink-faint"}`}
                >
                  {l.word}
                </span>
              ))
            : null}

          <p className="pointer-events-none absolute inset-x-3 bottom-2.5 text-center font-mono text-[0.7rem] tracking-wide text-ink-faint">
            {step === 3 ? "drag the white query beam around the ring of words" : "drag the white lamp tip or the cyan vane tip · arrow keys move the lamp"}
          </p>
        </div>
      }
    />
  );
}

function unit2(v: Vec2): Vec2 {
  const n = Math.hypot(v[0], v[1]);
  return n < 1e-6 ? [1, 0] : [v[0] / n, v[1] / n];
}
