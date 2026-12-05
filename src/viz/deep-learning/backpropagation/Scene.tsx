"use client";

import { useEffect, useId, useRef } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Segmented } from "@/viz/kit/controls";
import { useThrottledValue } from "@/viz/kit/hooks";
import { formatNumber } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { ArrowMarker } from "@/viz/kit/svg";
import { enumParam, intParam, useUrlState, vectorParam } from "@/viz/kit/useUrlState";
import { accuracy, backward, batchLoss, forward, INITIAL, PARAM_NAMES, train, update, XOR, type Params } from "./model";

const W = 700;
const H = 480;
const IN_X = 90;
const HID_X = 340;
const OUT_X = 570;
const ROW = [110, 290] as const;
const OUT_Y = 200;
const R = 30;
const STRIP = 400;

const views = ["forward", "backward"] as const;
type View = (typeof views)[number];
const cases = ["0", "1", "2", "3"] as const;

const weightColour = (w: number) => (w >= 0 ? "var(--accent)" : "var(--counter)");
const weightWidth = (w: number) => 1 + 4 * Math.min(1, Math.abs(w) / 3);

export default function BackpropagationScene() {
  const markerId = useId();
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    params: vectorParam([...INITIAL], 3),
    example: enumParam<(typeof cases)[number]>("1", cases),
    view: enumParam<View>("forward", views),
    epochs: intParam(0, 0, 1e7),
  });

  const appliedStep = useRef(0);
  useEffect(() => {
    if (step === appliedStep.current) return;
    appliedStep.current = step;
    set("view", step >= 2 && step <= 3 ? "backward" : "forward");
    if (step === 1) set("example", "3");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const params = state.params as unknown as Params;
  const ex = XOR[Number(state.example)];
  const f = forward(params, ex.x, ex.y);
  const b = backward(params, f, ex.y);
  const back = state.view === "backward";
  const [w11, w12, w21, w22, b1, b2, v1, v2, c] = params;

  const setParams = (p: Params, epochs = 0) => {
    set("params", p.map((v) => Math.round(v * 1000) / 1000));
    if (epochs) set("epochs", state.epochs + epochs);
  };

  const inputEdges = [
    { from: 0, to: 0, w: w11, g: b.grads[0], name: PARAM_NAMES[0] },
    { from: 1, to: 0, w: w12, g: b.grads[1], name: PARAM_NAMES[1] },
    { from: 0, to: 1, w: w21, g: b.grads[2], name: PARAM_NAMES[2] },
    { from: 1, to: 1, w: w22, g: b.grads[3], name: PARAM_NAMES[3] },
  ];
  const outputEdges = [
    { from: 0, w: v1, g: b.grads[6], name: PARAM_NAMES[6] },
    { from: 1, w: v2, g: b.grads[7], name: PARAM_NAMES[7] },
  ];

  const description = useThrottledValue(
    back
      ? `Backward pass for input (${ex.x.join(", ")}), target ${ex.y}. The output's blame ∂L/∂s is ${formatNumber(b.dS, 3)}; the hidden units receive ${formatNumber(b.dZ[0], 3)} and ${formatNumber(b.dZ[1], 3)}. Largest weight gradient: ${PARAM_NAMES[b.grads.reduce((best, g, i, all) => (Math.abs(g) > Math.abs(all[best]) ? i : best), 0)]}.`
      : `Forward pass for input (${ex.x.join(", ")}), target ${ex.y}. Hidden units output ${formatNumber(f.h[0], 3)} and ${formatNumber(f.h[1], 3)}; the network says P(1) = ${formatNumber(f.p, 3)}, a loss of ${formatNumber(f.loss, 3)}. ${Math.round(accuracy(params) * 4)} of 4 XOR cases right.`,
  );

  const label = (x: number, y: number, text: string, colour = "var(--color-ink)", anchor: "start" | "middle" | "end" = "middle") => (
    <text x={x} y={y} textAnchor={anchor} className="font-mono text-[13px] tabular-nums" fill={colour} paintOrder="stroke" stroke="var(--color-void)" strokeWidth={4}>
      {text}
    </text>
  );

  return (
    <SceneLayout
      label="A 2-2-1 neural network with its forward values or backward gradients"
      description={description}
      stage={
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full select-none" role="img" aria-label="Network diagram: two inputs, two tanh hidden units, one sigmoid output">
          <defs>
            <ArrowMarker id={`${markerId}-fwd`} colour="var(--color-ink-faint)" />
            <ArrowMarker id={`${markerId}-back`} colour="var(--color-ink)" />
          </defs>
          <text x={20} y={26} className="font-mono text-[12px]" fill="var(--color-ink-muted)">
            {back ? "backward: ∂L/∂(each weight), blame flowing right to left" : "forward: values flowing left to right · edge width = |weight|"}
          </text>

          {/* Edges. */}
          {inputEdges.map((e) => {
            const [x1, y1, x2, y2] = [IN_X + R, ROW[e.from], HID_X - R, ROW[e.to]];
            const t = 0.3;
            return (
              <g key={e.name}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={weightColour(e.w)} strokeOpacity={back ? 0.35 : 0.8} strokeWidth={weightWidth(e.w)} />
                {label(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t - 8, back ? `${formatNumber(e.g, 3)}` : `${e.name} ${formatNumber(e.w)}`, back ? "var(--color-ink)" : "var(--color-ink-muted)")}
              </g>
            );
          })}
          {outputEdges.map((e) => {
            const [x1, y1, x2, y2] = [HID_X + R, ROW[e.from], OUT_X - R, OUT_Y];
            return (
              <g key={e.name}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={weightColour(e.w)} strokeOpacity={back ? 0.35 : 0.8} strokeWidth={weightWidth(e.w)} />
                {label((x1 + x2) / 2, (y1 + y2) / 2 - 10, back ? `${formatNumber(e.g, 3)}` : `${e.name} ${formatNumber(e.w)}`, back ? "var(--color-ink)" : "var(--color-ink-muted)")}
              </g>
            );
          })}
          {/* Direction of travel. */}
          <line
            x1={back ? OUT_X - 60 : HID_X + 70}
            y1={H - 112}
            x2={back ? HID_X + 70 : OUT_X - 60}
            y2={H - 112}
            stroke={back ? "var(--color-ink)" : "var(--color-ink-faint)"}
            strokeWidth="1.5"
            markerEnd={`url(#${markerId}-${back ? "back" : "fwd"})`}
          />

          {/* Input nodes. */}
          {[0, 1].map((i) => (
            <g key={`in${i}`}>
              <circle cx={IN_X} cy={ROW[i]} r={R} fill="var(--color-surface)" stroke="var(--color-line-strong)" strokeWidth="1.5" />
              {label(IN_X, ROW[i] + 5, String(ex.x[i]))}
              {label(IN_X, ROW[i] + R + 20, `x${i === 0 ? "₁" : "₂"}`, "var(--color-ink-faint)")}
            </g>
          ))}
          {/* Hidden nodes. */}
          {[0, 1].map((i) => {
            const shade = back ? Math.min(1, Math.abs(b.dZ[i]) * 4) : (f.h[i] + 1) / 2;
            return (
              <g key={`h${i}`}>
                <circle cx={HID_X} cy={ROW[i]} r={R} style={{ fill: `color-mix(in oklab, ${back ? "var(--color-ink)" : "var(--accent)"} ${(8 + 40 * shade).toFixed(0)}%, var(--color-surface))` }} stroke="var(--color-line-strong)" strokeWidth="1.5" />
                {label(HID_X, ROW[i] + 5, back ? formatNumber(b.dZ[i], 3) : formatNumber(f.h[i], 2))}
                {label(HID_X, ROW[i] + R + 20, back ? `∂L/∂z${i ? "₂" : "₁"}` : `tanh · ${PARAM_NAMES[4 + i]} ${formatNumber(i ? b2 : b1)}`, "var(--color-ink-faint)")}
                {back ? label(HID_X, ROW[i] + R + 38, `${PARAM_NAMES[4 + i]}: ${formatNumber(b.grads[4 + i], 3)}`, "var(--color-ink-muted)") : null}
              </g>
            );
          })}
          {/* Output node and loss. */}
          <circle cx={OUT_X} cy={OUT_Y} r={R} style={{ fill: `color-mix(in oklab, var(--accent) ${(8 + 45 * f.p).toFixed(0)}%, var(--color-surface))` }} stroke="var(--color-line-strong)" strokeWidth="1.5" />
          {label(OUT_X, OUT_Y + 5, back ? formatNumber(b.dS, 3) : formatNumber(f.p, 2))}
          {label(OUT_X, OUT_Y + R + 20, back ? "∂L/∂s = p − y" : `σ · c ${formatNumber(c)}`, "var(--color-ink-faint)")}
          {back ? label(OUT_X, OUT_Y + R + 38, `c: ${formatNumber(b.grads[8], 3)}`, "var(--color-ink-muted)") : null}
          <line x1={OUT_X + R} y1={OUT_Y} x2={OUT_X + R + 26} y2={OUT_Y} stroke="var(--color-line-strong)" />
          {label(OUT_X + R + 30, OUT_Y - 8, `y = ${ex.y}`, "var(--color-ink-muted)", "start")}
          {label(OUT_X + R + 30, OUT_Y + 12, `L = ${formatNumber(f.loss, 3)}`, "var(--counter)", "start")}

          {/* All four XOR cases. */}
          <line x1={20} y1={STRIP - 22} x2={W - 20} y2={STRIP - 22} stroke="var(--viz-grid)" />
          {XOR.map((item, k) => {
            const q = forward(params, item.x, item.y).p;
            const x0 = 30 + k * ((W - 60) / 4);
            const width = (W - 60) / 4 - 16;
            const current = String(k) === state.example;
            const right = (q >= 0.5 ? 1 : 0) === item.y;
            return (
              <g key={k}>
                <rect x={x0 - 6} y={STRIP - 10} width={width + 12} height={70} rx={10} fill="none" stroke={current ? "var(--accent)" : "transparent"} />
                <text x={x0} y={STRIP + 8} className="font-mono text-[12px]" fill="var(--color-ink-muted)">
                  ({item.x.join(", ")}) → {item.y}
                </text>
                <rect x={x0} y={STRIP + 18} width={width} height={10} rx={5} fill="var(--color-raised, var(--color-surface))" stroke="var(--viz-grid)" />
                <rect x={x0} y={STRIP + 18} width={width * q} height={10} rx={5} fill="var(--accent)" />
                <line x1={x0 + width / 2} y1={STRIP + 14} x2={x0 + width / 2} y2={STRIP + 32} stroke="var(--color-ink-faint)" />
                <text x={x0} y={STRIP + 48} className="font-mono text-[12px]" fill={right ? "var(--color-ink)" : "var(--counter)"}>
                  p = {formatNumber(q, 2)} {right ? "✓" : "✗"}
                </text>
              </g>
            );
          })}
        </svg>
      }
      readouts={
        <ReadoutGrid>
          <Readout label="loss, this case" value={formatNumber(f.loss, 3)} tone="counter" />
          <Readout label="mean loss, all 4" value={formatNumber(batchLoss(params), 3)} tone="accent" />
          <Readout label="XOR cases right" value={`${Math.round(accuracy(params) * 4)} / 4`} />
          <Readout label="epochs trained" value={String(state.epochs)} tone="muted" />
        </ReadoutGrid>
      }
      controls={
        <>
          <Segmented
            label="Input case"
            value={state.example}
            options={XOR.map((item, k) => ({ value: cases[k], label: item.x.join(" ") }))}
            onChange={(value) => set("example", value)}
          />
          <Segmented
            label="Show"
            value={state.view}
            options={[
              { value: "forward", label: "Forward values" },
              { value: "backward", label: "Gradients" },
            ]}
            onChange={(value) => set("view", value)}
          />
          <ControlGroup title="Learn">
            <div className="flex flex-wrap gap-2">
              <ActionButton variant="primary" onClick={() => setParams(update(params, b.grads, 1))}>
                Update on this case
              </ActionButton>
              <ActionButton onClick={() => setParams(train(params, 100), 100)}>Train 100 epochs</ActionButton>
            </div>
          </ControlGroup>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </>
      }
      note="Edges in the accent colour are positive weights, those in the contrast colour negative; width shows size. In the gradient view each edge shows ∂L/∂w for the chosen case: how much the loss would rise per unit increase of that weight. An update moves every weight against its gradient (learning rate 1)."
    />
  );
}
