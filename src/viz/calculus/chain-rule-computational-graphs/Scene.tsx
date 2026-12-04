"use client";

import { useEffect, useRef } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Segmented, Slider } from "@/viz/kit/controls";
import { useElementWidth, useThrottledValue } from "@/viz/kit/hooks";
import { formatNumber } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { ArrowMarker } from "@/viz/kit/svg";
import { enumParam, intParam, numberParam, useUrlState } from "@/viz/kit/useUrlState";
import { edges, evaluate, forwardOrder, loss, nodes, numericGrad, PHASES, phaseView, type Activation, type NodeId } from "./model";

interface Place {
  x: number;
  y: number;
  /** Where the value and gradient labels go. */
  lx: number;
  ly: number;
  anchor: "start" | "middle" | "end";
}

const WIDE: { w: number; h: number; at: Record<NodeId, Place> } = {
  w: 820,
  h: 430,
  at: {
    w: { x: 70, y: 100, lx: 70, ly: 146, anchor: "middle" },
    x: { x: 70, y: 260, lx: 70, ly: 306, anchor: "middle" },
    u: { x: 220, y: 180, lx: 220, ly: 230, anchor: "middle" },
    b: { x: 220, y: 340, lx: 220, ly: 386, anchor: "middle" },
    z: { x: 370, y: 260, lx: 370, ly: 310, anchor: "middle" },
    p: { x: 515, y: 260, lx: 515, ly: 310, anchor: "middle" },
    y: { x: 515, y: 90, lx: 515, ly: 136, anchor: "middle" },
    e: { x: 640, y: 180, lx: 640, ly: 230, anchor: "middle" },
    L: { x: 760, y: 180, lx: 760, ly: 230, anchor: "middle" },
  },
};

const TALL: typeof WIDE = {
  w: 440,
  h: 800,
  at: {
    w: { x: 70, y: 60, lx: 70, ly: 112, anchor: "middle" },
    x: { x: 230, y: 60, lx: 230, ly: 112, anchor: "middle" },
    u: { x: 150, y: 200, lx: 192, ly: 192, anchor: "start" },
    b: { x: 360, y: 250, lx: 360, ly: 190, anchor: "middle" },
    z: { x: 150, y: 350, lx: 192, ly: 342, anchor: "start" },
    p: { x: 150, y: 490, lx: 192, ly: 482, anchor: "start" },
    y: { x: 360, y: 520, lx: 360, ly: 460, anchor: "middle" },
    e: { x: 150, y: 620, lx: 192, ly: 612, anchor: "start" },
    L: { x: 150, y: 740, lx: 192, ly: 732, anchor: "start" },
  },
};

const R = 28;
const ACT_LABEL: Record<Activation, string> = { tanh: "tanh", relu: "ReLU", none: "id" };

export default function ChainRuleScene() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const width = useElementWidth(svgRef);
  const layout = width > 0 && width < 520 ? TALL : WIDE;
  const narrow = layout === TALL;
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    x: numberParam(1.5, -2, 2, 2),
    w: numberParam(0.8, -2, 2, 2),
    b: numberParam(-0.3, -2, 2, 2),
    y: numberParam(0.2, -1, 1, 2),
    act: enumParam<Activation>("tanh", ["tanh", "relu", "none"]),
    phase: intParam(0, 0, PHASES),
  });

  useEffect(() => {
    const nf = forwardOrder.length;
    if (step === 4) {
      set("act", "relu");
      set("x", 1);
      set("w", 0.5);
      set("b", -1.5);
      set("phase", PHASES);
    } else {
      if (state.act === "relu") set("act", "tanh");
      set("phase", [0, nf + 1, nf + 3, PHASES][step] ?? 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const params = { x: state.x, w: state.w, b: state.b, y: state.y };
  const ev = evaluate(params, state.act);
  const view = phaseView(state.phase);
  const nf = forwardOrder.length;
  const fd = numericGrad(params, state.act, "w");
  const nudge = 0.1;
  const actual = loss({ ...params, w: params.w + nudge }, state.act) - ev.value.L;

  const stepText =
    state.phase === 0
      ? "Inputs set. Press Next to run the forward pass."
      : state.phase <= nf
        ? `Forward: computed ${nodes.find((n) => n.id === forwardOrder[state.phase - 1])!.meaning.replace("act", ACT_LABEL[state.act])}.`
        : state.phase === nf + 1
          ? "Backward: seed ∂L/∂L = 1 at the output."
          : state.phase < PHASES
            ? "Backward: multiply the incoming gradient by each local slope and pass it on."
            : "Every input now holds ∂L/∂input.";

  const description = useThrottledValue(
    `${stepText} Loss ${formatNumber(ev.value.L, 4)}. ${view.graded.has("w") ? `∂L/∂w = ${formatNumber(ev.grad.w, 4)}, and the finite-difference check gives ${formatNumber(fd, 4)}.` : ""}`,
  );

  const P = layout.at;
  const edgeLine = (from: NodeId, to: NodeId) => {
    const a = P[from];
    const c = P[to];
    const dx = c.x - a.x;
    const dy = c.y - a.y;
    const d = Math.hypot(dx, dy);
    const ra = nodes.find((n) => n.id === from)!.input ? 30 : R + 2;
    return { x1: a.x + (dx / d) * ra, y1: a.y + (dy / d) * ra, x2: c.x - (dx / d) * (R + 6), y2: c.y - (dy / d) * (R + 6), mx: (a.x + c.x) / 2, my: (a.y + c.y) / 2 };
  };
  const fs = narrow ? 20 : 15;

  return (
    <SceneLayout
      label="A computational graph for one neuron's squared error, stepped forward and backward"
      description={description}
      stage={
        <svg ref={svgRef} viewBox={`0 0 ${layout.w} ${layout.h}`} className="block h-auto w-full select-none" role="img" aria-label="Computational graph of L = (act(w·x + b) − y)², with values and gradients at each node">
          <defs>
            <ArrowMarker id="cg-line" colour="var(--color-line-strong)" />
            <ArrowMarker id="cg-accent" colour="var(--accent)" />
            <ArrowMarker id="cg-counter" colour="var(--counter)" />
          </defs>
          <text x={16} y={layout.h - 14} className="font-mono" style={{ fontSize: narrow ? 17 : 13 }} fill="var(--color-ink-muted)">
            {narrow ? "" : `L = (${ACT_LABEL[state.act]}(w·x + b) − y)²`}
          </text>
          {edges.map((e) => {
            const key = `${e.from}>${e.to}`;
            const lit = view.active.has(key);
            const back = lit && view.direction === "backward";
            const g = edgeLine(e.from, e.to);
            return (
              <g key={key}>
                <line
                  x1={back ? g.x2 : g.x1}
                  y1={back ? g.y2 : g.y1}
                  x2={back ? g.x1 : g.x2}
                  y2={back ? g.y1 : g.y2}
                  stroke={back ? "var(--counter)" : lit ? "var(--accent)" : "var(--color-line-strong)"}
                  strokeWidth={lit ? 3 : 1.5}
                  markerEnd={`url(#${back ? "cg-counter" : lit ? "cg-accent" : "cg-line"})`}
                />
                {back ? (
                  <g>
                    <rect x={g.mx - 40} y={g.my - 14} width={80} height={24} rx={12} fill="var(--color-void)" stroke="var(--counter)" strokeOpacity="0.5" />
                    <text x={g.mx} y={g.my + 3} textAnchor="middle" className="font-mono" style={{ fontSize: narrow ? 15 : 12 }} fill="var(--counter)">
                      × {formatNumber(ev.local[key], 3)}
                    </text>
                  </g>
                ) : null}
              </g>
            );
          })}
          {nodes.map((n) => {
            const at = P[n.id];
            const valued = view.valued.has(n.id);
            const graded = view.graded.has(n.id);
            const fresh = view.direction === "forward" && n.id === forwardOrder[state.phase - 1];
            const symbol = n.id === "p" ? ACT_LABEL[state.act] : n.symbol;
            return (
              <g key={n.id}>
                {n.input ? (
                  <rect x={at.x - 28} y={at.y - 22} width={56} height={44} rx={10} fill="var(--color-surface)" stroke={graded ? "var(--counter)" : "var(--color-line-strong)"} strokeWidth={graded ? 2 : 1} />
                ) : (
                  <circle cx={at.x} cy={at.y} r={R} fill="var(--color-surface)" stroke={fresh ? "var(--accent)" : graded ? "var(--counter)" : "var(--color-line-strong)"} strokeWidth={fresh || graded ? 2.5 : 1} />
                )}
                <text x={at.x} y={at.y + 6} textAnchor="middle" className={n.input ? "font-display italic" : "font-mono"} style={{ fontSize: n.input ? fs + 6 : symbol.length > 2 ? fs - 2 : fs + 4 }} fill="var(--color-ink)">
                  {symbol}
                </text>
                <text x={at.lx} y={at.ly} textAnchor={at.anchor} className="font-mono" style={{ fontSize: fs - 1 }} fill={valued ? "var(--color-ink)" : "var(--color-ink-faint)"}>
                  {n.id === "L" || !n.input ? `${n.id} ` : ""}
                  {valued ? `= ${formatNumber(ev.value[n.id], 3)}` : "= ?"}
                </text>
                {graded ? (
                  <text x={at.lx} y={at.ly + fs + 4} textAnchor={at.anchor} className="font-mono" style={{ fontSize: fs - 1 }} fill="var(--counter)">
                    ∂L {formatNumber(ev.grad[n.id], 3)}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
      }
      readouts={
        <>
          <p className="rounded-card bg-raised/60 px-3 py-2 text-sm text-ink" aria-hidden="true">
            {stepText}
          </p>
          <ReadoutGrid>
            <Readout label="loss L" value={formatNumber(ev.value.L, 4)} tone="accent" />
            <Readout label="step" value={`${state.phase} / ${PHASES}`} tone="muted" />
            <Readout label="∂L/∂w, backward" value={view.graded.has("w") ? formatNumber(ev.grad.w, 4) : "?"} tone="counter" />
            <Readout label="∂L/∂w, nudging" value={formatNumber(fd, 4)} />
            <Readout label={`ΔL if w += ${nudge}`} value={view.graded.has("w") ? formatNumber(ev.grad.w * nudge, 4) : "?"} tone="muted" />
            <Readout label="ΔL, actually" value={formatNumber(actual, 4)} tone="muted" />
          </ReadoutGrid>
        </>
      }
      controls={
        <>
          <div className="flex flex-wrap gap-2">
            <ActionButton variant="primary" disabled={state.phase >= PHASES} onClick={() => set("phase", state.phase + 1)}>
              {state.phase < nf ? "Next: forward" : "Next: backward"}
            </ActionButton>
            <ActionButton disabled={state.phase <= 0} onClick={() => set("phase", state.phase - 1)}>
              Back
            </ActionButton>
            <ActionButton onClick={() => set("phase", PHASES)}>Run all</ActionButton>
            <ActionButton onClick={() => set("phase", 0)}>Restart</ActionButton>
          </div>
          <Segmented
            label="Activation"
            value={state.act}
            options={[
              { value: "tanh", label: "tanh" },
              { value: "relu", label: "ReLU" },
              { value: "none", label: "None" },
            ]}
            onChange={(value) => set("act", value)}
          />
          <ControlGroup title="Inputs">
            <Slider label="x (input)" value={state.x} min={-2} max={2} step={0.05} onChange={(v) => set("x", v)} />
            <Slider label="w (weight)" value={state.w} min={-2} max={2} step={0.05} onChange={(v) => set("w", v)} />
            <Slider label="b (bias)" value={state.b} min={-2} max={2} step={0.05} onChange={(v) => set("b", v)} />
            <Slider label="y (target)" value={state.y} min={-1} max={1} step={0.05} onChange={(v) => set("y", v)} />
          </ControlGroup>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </>
      }
      note="White numbers are forward values; blue numbers are gradients ∂L/∂node. On the way back, each edge multiplies the gradient by its local slope. Change an input after the run: every number updates at once."
    />
  );
}
