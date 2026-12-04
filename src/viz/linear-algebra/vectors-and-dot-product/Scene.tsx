"use client";

import { useEffect, useMemo, useRef } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Segmented, Toggle } from "@/viz/kit/controls";
import { formatNumber } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { ArrowMarker, Handle } from "@/viz/kit/svg";
import { boolParam, useUrlState, vectorParam } from "@/viz/kit/useUrlState";
import { useThrottledValue } from "@/viz/kit/hooks";
import type { Vec2 } from "@/viz/kit/math/vec";
import { analysePair, rankBySimilarity, words } from "./model";

const SIZE = 600;
const C = SIZE / 2;
const UNIT = 104;
const LIMIT = 2.7;

const toX = (x: number) => C + x * UNIT;
const toY = (y: number) => C - y * UNIT;
const fromSvg = (px: number, py: number): Vec2 => [clamp((px - C) / UNIT), clamp((C - py) / UNIT)];
const clamp = (v: number) => Math.round(Math.max(-LIMIT, Math.min(LIMIT, v)) * 100) / 100;

/** A number as a factor in a product: negatives in brackets. */
const term = (v: number) => (v < 0 ? `(${formatNumber(v)})` : formatNumber(v));

const queryOptions = ["cat", "dog", "car", "apple"] as const;

export default function VectorsScene() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    a: vectorParam([1.8, 1.1]),
    b: vectorParam([2.2, -0.3]),
    words: boolParam(false),
  });
  const a = state.a as unknown as Vec2;
  const b = state.b as unknown as Vec2;
  const r = analysePair(a, b);
  const showWords = state.words || step === 3;

  useEffect(() => {
    if (step === 3 && !state.words) set("words", true);
    // Only react to entering the word step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const ranking = useMemo(() => rankBySimilarity(a), [a]);
  const top = new Set(ranking.slice(0, 3).map((w) => w.word));

  const description = useThrottledValue(
    `Vector a is (${formatNumber(a[0])}, ${formatNumber(a[1])}) and b is (${formatNumber(b[0])}, ${formatNumber(b[1])}). ` +
      `Their dot product is ${formatNumber(r.dot)}; the angle between them is ${Number.isFinite(r.angleDeg) ? Math.round(r.angleDeg) : "undefined"} degrees` +
      (showWords ? `; the words most similar to a are ${ranking.slice(0, 3).map((w) => w.word).join(", ")}.` : "."),
  );

  // Line through b, extended across the plane.
  const bLength = Math.hypot(b[0], b[1]) || 1;
  const bHat: Vec2 = [b[0] / bLength, b[1] / bLength];
  const [px, py] = r.projection;
  const arcRadius = 38;
  const angleB = Math.atan2(b[1], b[0]);
  const arcEnd = angleB + r.signedAngle;
  const largeArc = Math.abs(r.signedAngle) > Math.PI ? 1 : 0;
  const sweep = r.signedAngle > 0 ? 0 : 1;
  const arcPath =
    r.normA > 0.05 && r.normB > 0.05
      ? `M ${C + arcRadius * Math.cos(angleB)} ${C - arcRadius * Math.sin(angleB)} A ${arcRadius} ${arcRadius} 0 ${largeArc} ${sweep} ${C + arcRadius * Math.cos(arcEnd)} ${C - arcRadius * Math.sin(arcEnd)}`
      : "";
  const mid = angleB + r.signedAngle / 2;

  const grid = [];
  for (let v = -2.5; v <= 2.5001; v += 0.5) {
    const major = Math.abs(v) < 1e-9;
    grid.push(
      <line key={`x${v}`} x1={toX(v)} y1={0} x2={toX(v)} y2={SIZE} stroke={major ? "var(--color-line-strong)" : "var(--viz-grid)"} />,
      <line key={`y${v}`} x1={0} y1={toY(v)} x2={SIZE} y2={toY(v)} stroke={major ? "var(--color-line-strong)" : "var(--viz-grid)"} />,
    );
  }

  const perpendicular = Math.hypot(a[0] - px, a[1] - py) > 0.04;

  return (
    <SceneLayout
      label="Two draggable vectors with the projection of a onto b"
      description={description}
      stage={
        <svg ref={svgRef} viewBox={`0 0 ${SIZE} ${SIZE}`} className="block aspect-square h-auto w-full touch-none select-none" role="img" aria-label="Vector plane">
          <defs>
            <ArrowMarker id="arrow-a" colour="var(--accent)" />
            <ArrowMarker id="arrow-b" colour="var(--counter)" />
          </defs>
          {grid}
          <line
            x1={toX(-4 * bHat[0])}
            y1={toY(-4 * bHat[1])}
            x2={toX(4 * bHat[0])}
            y2={toY(4 * bHat[1])}
            stroke="var(--counter)"
            strokeOpacity="0.22"
            strokeDasharray="4 6"
          />
          {showWords
            ? words.map((w) => (
                <g key={w.word} opacity={top.has(w.word) ? 1 : 0.55}>
                  <circle cx={toX(w.vector[0])} cy={toY(w.vector[1])} r={top.has(w.word) ? 5 : 3.5} fill={top.has(w.word) ? "var(--color-ink)" : "var(--color-ink-faint)"} />
                  <text x={toX(w.vector[0]) + 9} y={toY(w.vector[1]) + 4} className="font-mono text-[13px] max-sm:text-[19px]" fill={top.has(w.word) ? "var(--color-ink)" : "var(--color-ink-faint)"}>
                    {w.word}
                  </text>
                </g>
              ))
            : null}
          {/* The shadow: a's projection onto b. */}
          <line x1={C} y1={C} x2={toX(px)} y2={toY(py)} stroke="var(--accent)" strokeOpacity="0.4" strokeWidth="10" strokeLinecap="round" />
          {perpendicular ? (
            <line x1={toX(a[0])} y1={toY(a[1])} x2={toX(px)} y2={toY(py)} stroke="var(--accent)" strokeOpacity="0.7" strokeDasharray="3 5" />
          ) : null}
          {arcPath ? (
            <>
              <path d={arcPath} fill="none" stroke="var(--color-ink-muted)" strokeWidth="1.5" />
              <text x={C + (arcRadius + 16) * Math.cos(mid)} y={C - (arcRadius + 16) * Math.sin(mid) + 5} textAnchor="middle" className="font-display text-[18px] max-sm:text-[24px] italic" fill="var(--color-ink-muted)">
                θ
              </text>
            </>
          ) : null}
          <line x1={C} y1={C} x2={toX(b[0])} y2={toY(b[1])} stroke="var(--counter)" strokeWidth="3" markerEnd="url(#arrow-b)" />
          <line x1={C} y1={C} x2={toX(a[0])} y2={toY(a[1])} stroke="var(--accent)" strokeWidth="3" markerEnd="url(#arrow-a)" />
          <text x={toX(b[0]) + 14} y={toY(b[1]) - 12} className="font-display text-[24px] max-sm:text-[30px] italic" fill="var(--counter)">
            b
          </text>
          <text x={toX(a[0]) + 14} y={toY(a[1]) - 12} className="font-display text-[24px] max-sm:text-[30px] italic" fill="var(--accent)">
            a
          </text>
          <Handle
            x={toX(b[0])}
            y={toY(b[1])}
            svgRef={svgRef}
            colour="var(--counter)"
            label="Tip of vector b"
            valueText={`b = (${formatNumber(b[0])}, ${formatNumber(b[1])})`}
            keyStep={UNIT * 0.05}
            r={7}
            onMove={(x, y) => set("b", [...fromSvg(x, y)])}
          />
          <Handle
            x={toX(a[0])}
            y={toY(a[1])}
            svgRef={svgRef}
            label="Tip of vector a"
            valueText={`a = (${formatNumber(a[0])}, ${formatNumber(a[1])})`}
            keyStep={UNIT * 0.05}
            r={7}
            onMove={(x, y) => set("a", [...fromSvg(x, y)])}
          />
        </svg>
      }
      readouts={
        <ReadoutGrid>
          <Readout label="a · b" value={formatNumber(r.dot)} tone="accent" />
          <Readout label="cos θ" value={formatNumber(r.cosine, 3)} />
          <Readout label="|a|" value={formatNumber(r.normA)} />
          <Readout label="|b|" value={formatNumber(r.normB)} />
          <Readout label="θ" value={Number.isFinite(r.angleDeg) ? `${Math.round(r.angleDeg)}°` : "—"} />
          <Readout label="shadow" value={formatNumber(r.shadow)} tone="muted" />
        </ReadoutGrid>
      }
      controls={
        <>
          <p className="rounded-[4px] bg-raised/60 px-3 py-2 font-mono text-xs text-ink-muted">
            a · b = {term(a[0])}×{term(b[0])} + {term(a[1])}×{term(b[1])} = <span className="text-accent">{formatNumber(r.dot)}</span>
          </p>
          <ControlGroup title="Change a">
            <div className="flex flex-wrap gap-2">
              <ActionButton onClick={() => set("a", [clamp(a[0] * 2), clamp(a[1] * 2)])}>Double a</ActionButton>
              <ActionButton onClick={() => set("a", [clamp(a[0] / 2), clamp(a[1] / 2)])}>Halve a</ActionButton>
              <ActionButton onClick={() => set("a", [clamp(-a[0]), clamp(-a[1])])}>Flip a</ActionButton>
            </div>
          </ControlGroup>
          <ControlGroup title="Similarity search">
            <Toggle label="Show word vectors" checked={showWords} onChange={(value) => set("words", value)} />
            {showWords ? (
              <>
                <Segmented
                  label="Point a at a word"
                  value={(queryOptions.find((q) => {
                    const v = words.find((w) => w.word === q)!.vector;
                    return v[0] === a[0] && v[1] === a[1];
                  }) ?? "") as (typeof queryOptions)[number]}
                  options={queryOptions.map((q) => ({ value: q, label: q }))}
                  onChange={(q) => {
                    const target = words.find((w) => w.word === q)!;
                    set("a", [...target.vector]);
                  }}
                />
                <ol className="grid gap-1 text-sm" aria-label="Words ranked by cosine similarity to a">
                  {ranking.slice(0, 5).map((w, i) => (
                    <li key={w.word} className="flex items-center gap-3">
                      <span className="w-4 font-mono text-xs text-ink-faint">{i + 1}</span>
                      <span className="flex-1 text-ink">{w.word}</span>
                      <span className="relative h-1.5 w-20 overflow-hidden rounded-pill bg-raised" aria-hidden="true">
                        <span className="absolute inset-y-0 left-0 bg-accent" style={{ width: `${Math.max(0, w.cosine) * 100}%` }} />
                      </span>
                      <span className="w-12 text-right font-mono text-xs tabular-nums text-ink-muted">{formatNumber(w.cosine, 2)}</span>
                    </li>
                  ))}
                </ol>
              </>
            ) : null}
          </ControlGroup>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </>
      }
      note="Drag the arrow tips, or focus one and use the arrow keys (Shift for bigger steps)."
    />
  );
}
