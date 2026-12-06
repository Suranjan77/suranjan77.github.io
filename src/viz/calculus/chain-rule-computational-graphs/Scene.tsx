"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { useLesson } from "@/features/lesson/context";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { ChainRuleLightForm, NODE_POS, type ChainRuleLightState } from "./form";
import { evaluate, nodes, numericGrad, PHASES, phaseView, type Activation, type Params } from "./model";

const EQUATIONS = [
  "forward: u = wx → z = u+b → p = σ(z) → L = (p−y)²",
  "backward seed: ∂L/∂L = 1",
  "local slopes multiply along every edge",
  "∂L/∂w = 2e · σ′(z) · x",
  "dead ReLU (z < 0) ⇒ σ′(z) = 0",
] as const;

export default function ChainRuleScene() {
  const { step, report } = useLesson();
  const [params, setParams] = useState<Params>({ x: 1.2, w: 0.8, b: -0.3, y: 0.5 });
  const [act, setAct] = useState<Activation>("tanh");
  const [phase, setPhase] = useState(5);
  const [met, setMet] = useState(false);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMet(false);
    if (step === 0) { setAct("tanh"); setParams({ x: 1.2, w: 0.8, b: -0.3, y: 0.5 }); setPhase(1); }
    else if (step === 1) { setAct("tanh"); setPhase(6); }
    else if (step === 2) { setAct("tanh"); setPhase(8); }
    else if (step === 3) { setAct("tanh"); setPhase(PHASES); }
    else { setAct("relu"); setParams({ x: 1.2, w: -0.8, b: -0.3, y: 0.5 }); setPhase(PHASES); setMet(true); }
  }, [step]);

  useEffect(() => { report({ met, notes: [] }); }, [report, met]);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.6, 2.0) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<ChainRuleLightState>({ params, act, phase });
  stateRef.current = { params, act, phase };

  const field = useField();
  const form = useMemo(
    () => (field ? new ChainRuleLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { params, act, phase };
  }, [form, params, act, phase]);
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

  const ev = useMemo(() => evaluate(params, act), [params, act]);
  const pv = useMemo(() => phaseView(phase), [phase]);
  const numDw = useMemo(() => numericGrad(params, act, "w"), [params, act]);

  return (
    <HudSceneLayout
      label="Computational graph optical circuit"
      description={`Loss ${ev.value.L.toFixed(3)}, gradient dL/dw = ${ev.grad.w.toFixed(3)}`}
      surface={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {EQUATIONS[step] ?? EQUATIONS[0]}
              {phase === PHASES ? `  ·  ∂L/∂w = ${ev.grad.w.toFixed(3)} (num ${numDw.toFixed(3)})` : `  ·  phase ${phase}/${PHASES}`}
            </span>
          </div>

          {view && stageRect && nodes.map((n) => {
            const [wx, wy] = NODE_POS[n.id];
            const px = (view.cx - stageRect.left) + wx * view.unit;
            const py = (view.cy - stageRect.top) - wy * view.unit;
            const valued = pv.valued.has(n.id);
            const graded = pv.graded.has(n.id);
            return (
              <div
                key={n.id}
                style={{ left: `${px}px`, top: `${py}px` }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-center"
              >
                <div className="font-display text-sm font-semibold text-ink">{n.symbol}</div>
                {valued && <div className="font-mono text-[10px] text-ink-soft/90">{ev.value[n.id].toFixed(2)}</div>}
                {graded && <div className="font-mono text-[10px] text-accent">∇ {ev.grad[n.id].toFixed(2)}</div>}
              </div>
            );
          })}

          <div className="pointer-events-auto absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-hairline/60 bg-paper/55 px-2.5 py-1 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setPhase((p) => Math.max(0, p - 1))}
              className="rounded-full px-2.5 py-0.5 text-xs text-ink-muted hover:text-ink"
            >
              Prev
            </button>
            <button
              type="button"
              onClick={() => {
                setPhase((p) => Math.min(PHASES, p + 1));
                setMet(true);
              }}
              className="rounded-full bg-accent px-3 py-0.5 text-xs text-void"
            >
              Step
            </button>
            <button
              type="button"
              onClick={() => { setPhase(PHASES); setMet(true); }}
              className="rounded-full px-2.5 py-0.5 text-xs text-ink-muted hover:text-ink"
            >
              Run all
            </button>
            <span className="mx-1 h-3 w-px bg-hairline" />
            {(["tanh", "relu"] as const).map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => {
                  setAct(a);
                  if (a === "relu") setParams((p) => ({ ...p, w: -0.8 }));
                  else setParams((p) => ({ ...p, w: 0.8 }));
                }}
                className={`rounded-full px-2.5 py-0.5 text-xs ${act === a ? "bg-counter/25 text-ink" : "text-ink-muted hover:text-ink"}`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>
      }
    />
  );
}
