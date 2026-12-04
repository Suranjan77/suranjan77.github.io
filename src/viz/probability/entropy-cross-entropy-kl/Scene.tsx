"use client";

import { useEffect, useRef } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid } from "@/viz/kit/controls";
import { useElementWidth, useThrottledValue } from "@/viz/kit/hooks";
import { formatNumber, linearScale } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { Handle } from "@/viz/kit/svg";
import { useUrlState, vectorParam } from "@/viz/kit/useUrlState";
import { crossEntropy, entropy, FLOOR, kl, normalise, oneHot, outcomes, perplexity, setProbability, surprisal } from "./model";

const BITS_MAX = 6;

/** Geometry for a chart `w` units wide (700 on desktop, 440 on phones). */
function geometry(w: number) {
  const narrow = w < 600;
  const CHART = { left: 56, right: w - 10, top: 40, bottom: 300 };
  return {
    narrow,
    W: w,
    H: narrow ? 550 : 520,
    CHART,
    y: linearScale([0, 1], [CHART.bottom, CHART.top]),
    groupW: (CHART.right - CHART.left) / outcomes.length,
    BAR: narrow ? 26 : 34,
    bitsX: linearScale([0, BITS_MAX], [CHART.left, CHART.right]),
  };
}

const P0 = [0.5, 0.2, 0.15, 0.1, 0.05];
const Q0 = [0.3, 0.3, 0.2, 0.1, 0.1];

export default function EntropyScene() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const width = useElementWidth(svgRef);
  const { narrow, W, H, CHART, y, groupW, BAR, bitsX } = geometry(width > 0 && width < 520 ? 440 : 700);
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({ p: vectorParam(P0, 3), q: vectorParam(Q0, 3) });
  const p = normalise(state.p);
  const q = normalise(state.q.map((v) => Math.max(FLOOR, v)));

  useEffect(() => {
    if (step === 3) set("p", oneHot(0));
    else if (step === 0) set("p", P0);
    // Step 4 is the classification-loss view; the others start from a soft p.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const hp = entropy(p);
  const hpq = crossEntropy(p, q);
  const dkl = kl(p, q);
  const reverse = kl(q, p.map((v) => Math.max(v, 1e-12)));
  const bits = surprisal(q);

  const description = useThrottledValue(
    `Truth p and model q over five next words. Entropy H(p) is ${formatNumber(hp)} bits; cross-entropy H(p, q) is ${formatNumber(hpq)} bits; the KL gap is ${formatNumber(dkl)} bits. ` +
      outcomes.map((w, i) => `${w}: p ${formatNumber(p[i], 2)}, q ${formatNumber(q[i], 2)}`).join("; ") +
      ".",
  );

  return (
    <SceneLayout
      label="Two distributions over the next word and the bits between them"
      description={description}
      stage={
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full touch-none select-none" role="img" aria-label="Bars for p and q, and the cross-entropy bar">
          <text x={CHART.left} y={22} className="font-mono text-[13px]" fill="var(--color-ink-muted)">
            the cat sat on the …
          </text>
          <text x={CHART.left - 8} y={CHART.bottom + 42} textAnchor="end" className="font-mono text-[11px]" fill="var(--color-ink-faint)">
            −log₂q
          </text>
          <g aria-hidden="true">
            {[0, 0.25, 0.5, 0.75, 1].map((t) => (
              <g key={t}>
                <line x1={CHART.left} y1={y(t)} x2={CHART.right} y2={y(t)} stroke="var(--viz-grid)" />
                <text x={CHART.left - 10} y={y(t) + 4} textAnchor="end" className="font-mono text-[11px]" fill="var(--color-ink-faint)">
                  {t}
                </text>
              </g>
            ))}
          </g>
          {outcomes.map((word, i) => {
            const cx = CHART.left + groupW * (i + 0.5);
            const px = cx - BAR - 3;
            const qx = cx + 3;
            return (
              <g key={word}>
                <rect x={px} y={y(p[i])} width={BAR} height={CHART.bottom - y(p[i])} fill="var(--accent)" fillOpacity="0.75" rx="2" />
                <rect x={qx} y={y(q[i])} width={BAR} height={CHART.bottom - y(q[i])} fill="var(--counter)" fillOpacity="0.75" rx="2" />
                <text x={cx} y={CHART.bottom + 22} textAnchor="middle" className="font-mono text-[14px]" fill="var(--color-ink)">
                  {word}
                </text>
                <text x={cx} y={CHART.bottom + 42} textAnchor="middle" className="font-mono text-[12px]" fill="var(--color-ink-muted)">
                  {formatNumber(bits[i], 2)}
                </text>
                <Handle
                  svgRef={svgRef}
                  x={px + BAR / 2}
                  y={y(p[i])}
                  axis="y"
                  r={6}
                  keyStep={(CHART.bottom - CHART.top) * 0.02}
                  label={`Truth p of “${word}”`}
                  valueText={formatNumber(p[i], 2)}
                  onMove={(_x, py) => set("p", setProbability(p, i, y.invert(py)).map((v) => Math.round(v * 1000) / 1000))}
                />
                <Handle
                  svgRef={svgRef}
                  x={qx + BAR / 2}
                  y={y(q[i])}
                  axis="y"
                  r={6}
                  colour="var(--counter)"
                  keyStep={(CHART.bottom - CHART.top) * 0.02}
                  label={`Model q of “${word}”`}
                  valueText={formatNumber(q[i], 2)}
                  onMove={(_x, py) => set("q", setProbability(q, i, y.invert(py), FLOOR).map((v) => Math.round(v * 1000) / 1000))}
                />
              </g>
            );
          })}
          {/* Cross-entropy = entropy + KL, as one bar of bits. */}
          <g>
            <text x={CHART.left} y={392} className="font-mono text-[12px]" fill="var(--color-ink-muted)">
              {narrow ? "average bits per word, coding p with q" : "average bits per word when reality is p but you code with q"}
            </text>
            <rect x={bitsX(0)} y={404} width={bitsX(Math.min(hp, BITS_MAX)) - bitsX(0)} height={30} fill="var(--accent)" fillOpacity="0.75" />
            <rect
              x={bitsX(Math.min(hp, BITS_MAX))}
              y={404}
              width={Math.max(0, bitsX(Math.min(hpq, BITS_MAX)) - bitsX(Math.min(hp, BITS_MAX)))}
              height={30}
              fill="var(--counter)"
              fillOpacity="0.75"
            />
            {hpq > BITS_MAX ? (
              <text x={CHART.right} y={424} textAnchor="end" className="font-mono text-[12px]" fill="var(--color-void)">
                → {formatNumber(hpq)}
              </text>
            ) : null}
            {Array.from({ length: BITS_MAX + 1 }, (_, b) => (
              <g key={b}>
                <line x1={bitsX(b)} y1={436} x2={bitsX(b)} y2={442} stroke="var(--color-line-strong)" />
                <text x={bitsX(b)} y={456} textAnchor={b === BITS_MAX ? "end" : "middle"} className="font-mono text-[11px]" fill="var(--color-ink-faint)">
                  {b === BITS_MAX ? `${b} bits` : b}
                </text>
              </g>
            ))}
            <g className="font-mono text-[12px]">
              <rect x={CHART.left} y={474} width={12} height={12} fill="var(--accent)" />
              <text x={CHART.left + 18} y={485} fill="var(--color-ink)">
                H(p) = {formatNumber(hp)} : unavoidable surprise
              </text>
              <rect x={narrow ? CHART.left : CHART.left + 340} y={narrow ? 502 : 474} width={12} height={12} fill="var(--counter)" />
              <text x={narrow ? CHART.left + 18 : CHART.left + 358} y={narrow ? 513 : 485} fill="var(--color-ink)">
                KL(p‖q) = {formatNumber(dkl)} : cost of a wrong q
              </text>
            </g>
          </g>
        </svg>
      }
      readouts={
        <ReadoutGrid>
          <Readout label="H(p)" value={`${formatNumber(hp, 3)} bits`} tone="accent" />
          <Readout label="KL(p ‖ q)" value={`${formatNumber(dkl, 3)} bits`} tone="counter" />
          <Readout label="H(p, q)" value={`${formatNumber(hpq, 3)} bits`} />
          <Readout label="KL(q ‖ p)" value={Number.isFinite(reverse) && reverse < 1e3 ? `${formatNumber(reverse, 3)} bits` : "∞"} tone="muted" />
          <Readout label="perplexity 2^H(p,q)" value={formatNumber(perplexity(p, q), 2)} />
        </ReadoutGrid>
      }
      controls={
        <>
          <ControlGroup title="Set the model q">
            <div className="flex flex-wrap gap-2">
              <ActionButton variant="primary" onClick={() => set("q", [...p].map((v) => Math.max(FLOOR, v)))}>
                Copy p into q
              </ActionButton>
              <ActionButton onClick={() => set("q", normalise([1, 1, 1, 1, 1]))}>Uniform q</ActionButton>
              <ActionButton onClick={() => set("q", normalise([0.01, 0.02, 0.02, 0.05, 0.9]))}>Confident and wrong</ActionButton>
            </div>
          </ControlGroup>
          <ControlGroup title="Set the truth p">
            <div className="flex flex-wrap gap-2">
              <ActionButton onClick={() => set("p", P0)}>Soft</ActionButton>
              <ActionButton onClick={() => set("p", normalise([1, 1, 1, 1, 1]))}>Uniform</ActionButton>
              <ActionButton onClick={() => set("p", oneHot(0))}>One-hot: “mat”</ActionButton>
            </div>
          </ControlGroup>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </>
      }
      note="Drag the top of any bar (amber p is the truth, blue q is the model), or focus one and use ↑/↓. The other bars rescale so each side still sums to one."
    />
  );
}
