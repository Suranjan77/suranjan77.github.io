"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { fromFrame, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { useLesson } from "@/features/lesson/context";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { useThrottledValue } from "@/viz/kit/hooks";
import { mul, rotation, scaling, type Mat2 } from "@/viz/kit/math/mat2";
import { SvdLightForm } from "./form";
import { energyKept, observatory, stagesOf, storage, svd } from "./model";

const EQUATIONS = [
  "A = U Σ Vᵀ",
  "σ₁ ≥ σ₂ ≥ 0",
  "A₁ = σ₁ u₁ v₁ᵀ",
  "A_k = Σ_{i≤k} σ_i u_i v_iᵀ",
] as const;

const stageView = (el: HTMLElement | null): StageView | null => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return viewFor(r.left, r.top, r.width, r.height, 2.5, 2.1);
};

export default function SvdScene() {
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const { step, report } = useLesson();
  const field = useField();

  const decomp = useMemo(() => svd(observatory(40, 54)), []);
  const [a, setA] = useState<Mat2>([1.45, 0.55, 0.35, 0.85]);
  const [stage, setStage] = useState(0);
  const [rank, setRank] = useState(1);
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
    if (step === 0) setStage(0);
    if (step === 2) setRank(1);
    if (step === 3) setRank(6);
  }, [step]);

  const form = useMemo(() => {
    if (!field) return null;
    return new SvdLightForm(field.capacity, () => stageView(surfaceRef.current), { step: 0, a, stage: 0, rank: 1, decomp });
  }, [field, a, decomp]);

  useLayoutEffect(() => {
    if (form) form.state = { step, a, stage, rank, decomp };
  });
  useFieldForm(form, surfaceRef);

  const st = useMemo(() => stagesOf(a), [a]);
  const energy = useMemo(() => energyKept(decomp, rank), [decomp, rank]);
  const mem = useMemo(() => storage(decomp.rows, decomp.cols, rank), [decomp, rank]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragging.current = true;
    handleDrag(e.clientX, e.clientY);
  };

  const handleDrag = (clientX: number, clientY: number) => {
    const v = stageView(surfaceRef.current);
    if (!v || !field) return;
    const p = fromFrame(v, field.unprojectAt(clientX, clientY, toFrame(v, 0, 0, 0)));
    if (step === 0) {
      const s = Math.max(0, Math.min(3, ((p[0] + 1.6) / 3.2) * 3));
      setStage(s);
      if (s > 2.6 && !met) {
        setMet(true);
        log("Rotate (Vᵀ) → stretch on axes (Σ) → rotate into place (U).");
      }
    } else if (step === 1) {
      const s1 = Math.max(0.2, Math.min(2.1, Math.abs(p[0]) + 0.3));
      const s2 = Math.max(0.02, Math.min(1.8, Math.abs(p[1])));
      setA(mul(rotation(st.thetaU), mul(scaling(s1, s2), rotation(-st.thetaV))));
      if (s2 < 0.12 && !met) {
        setMet(true);
        log("σ₂ → 0: the ellipse flattens into a rank-1 line.");
      }
    } else {
      const k = Math.max(1, Math.min(20, Math.round(((p[0] + 1.4) / 2.8) * 19) + 1));
      setRank(k);
      if ((step === 2 && k >= 3) || (step === 3 && energy >= 0.95)) {
        if (!met) {
          setMet(true);
          log(`Rank ${k} keeps ${(energy * 100).toFixed(1)}% of the image energy.`);
        }
      }
    }
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) handleDrag(e.clientX, e.clientY);
  };
  const onPointerUp = () => {
    dragging.current = false;
  };

  useEffect(() => report({ met, notes }), [met, notes, report]);

  const desc = useThrottledValue(
    step <= 1
      ? `SVD geometry: σ₁ = ${st.sigma[0].toFixed(2)}, σ₂ = ${st.sigma[1].toFixed(2)}.`
      : `Rank-${rank} reconstruction keeping ${(energy * 100).toFixed(1)}% of energy (${mem.factored} of ${mem.full} numbers).`,
  );

  return (
    <HudSceneLayout
      label="SVD optical bench: starred-ring decomposition and rank-k projector plate"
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
            <div className="pointer-events-auto flex items-center gap-2">
              {step === 0 ? (
                <button type="button" className="instrument-button !min-h-7 !px-2.5" onClick={() => setStage((s) => (s >= 2.9 ? 0 : Math.min(3, Math.floor(s) + 1)))}>
                  Stage {stage < 0.5 ? "I" : stage < 1.5 ? "Vᵀ" : stage < 2.5 ? "ΣVᵀ" : "UΣVᵀ"} →
                </button>
              ) : null}
              <span className="rounded-pill border border-line bg-void/70 px-3 py-1 font-mono text-xs text-ink-muted tabular-nums backdrop-blur-sm">
                {step <= 1 ? `σ₁=${st.sigma[0].toFixed(2)} · σ₂=${st.sigma[1].toFixed(2)}` : `rank k=${rank} · ${(energy * 100).toFixed(1)}% energy`}
              </span>
            </div>
          </div>
          <p className="pointer-events-none absolute inset-x-3 bottom-2.5 text-center font-mono text-[0.7rem] tracking-wide text-ink-faint">
            {step === 0
              ? "drag horizontally across the stage to scrub I → Vᵀ → ΣVᵀ → UΣVᵀ"
              : step === 1
                ? "drag to pull σ₁ and σ₂ · pull vertically toward zero for rank 1"
                : "drag horizontally across the singular-value lamp bank to vary rank k"}
          </p>
        </div>
      }
    />
  );
}
