"use client";

import { useEffect, useId, useMemo, useRef } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Slider, Toggle } from "@/viz/kit/controls";
import { useThrottledValue } from "@/viz/kit/hooks";
import { formatNumber, linearScale } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { Handle } from "@/viz/kit/svg";
import { boolParam, intParam, numberParam, useUrlState } from "@/viz/kit/useUrlState";
import { argmin, ENSEMBLE, ensemble, errorCurves, grid, MAX_DEGREE, NOISE, predict, testError, trainError, truth, X_RANGE } from "./model";

const W = 700;
const H = 540;
const LEFT = 52;
const RIGHT = W - 24;
const FIT = { top: 24, bottom: 272, y: [-2.2, 2.2] as [number, number] };
const ERR = { top: 330, bottom: H - 46, min: 1e-3, max: 10 };
const DECADES = [1e-3, 1e-2, 1e-1, 1, 10];

const series = [
  { key: "test", label: "test error", colour: "var(--color-ink)", width: 2.5, dash: undefined },
  { key: "train", label: "training error", colour: "var(--color-ink-muted)", width: 1.6, dash: undefined },
  { key: "bias2", label: "bias²", colour: "var(--counter)", width: 1.8, dash: "6 4" },
  { key: "variance", label: "variance", colour: "var(--accent)", width: 1.8, dash: "6 4" },
] as const;

export default function BiasVarianceScene() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const clipId = useId();
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    degree: intParam(1, 0, MAX_DEGREE),
    n: intParam(20, 10, 60),
    many: boolParam(false),
    ridge: boolParam(false),
    loglam: numberParam(-2, -6, 1, 2),
    seed: intParam(0, 0, 1e6),
  });

  const appliedStep = useRef(0);
  useEffect(() => {
    if (step === appliedStep.current) return;
    appliedStep.current = step;
    const presets: Record<number, [number, boolean, boolean]> = {
      0: [1, false, false],
      1: [3, false, false],
      2: [1, true, false],
      3: [MAX_DEGREE, true, false],
      4: [MAX_DEGREE, true, true],
    };
    const preset = presets[step];
    if (!preset) return;
    set("degree", preset[0]);
    set("many", preset[1]);
    set("ridge", preset[2]);
    if (step === 4) set("loglam", -2);
    if (step === 0) set("n", 20);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const lambda = state.ridge ? 10 ** state.loglam : 0;
  const curves = useMemo(() => errorCurves(state.seed, state.n, lambda), [state.seed, state.n, lambda]);
  const run = useMemo(() => ensemble(state.seed, state.n, state.degree, lambda), [state.seed, state.n, state.degree, lambda]);
  const sample = run.samples[0];
  const fit = run.fits[0];
  const best = argmin(curves.test);

  const x = linearScale(X_RANGE, [LEFT, RIGHT]);
  const y = linearScale(FIT.y, [FIT.bottom, FIT.top]);
  const deg = linearScale([0, MAX_DEGREE], [LEFT, RIGHT]);
  const logE = linearScale([Math.log10(ERR.min), Math.log10(ERR.max)], [ERR.bottom, ERR.top]);
  const ey = (v: number) => logE(Math.log10(Math.min(ERR.max, Math.max(ERR.min, v))));

  const curvePath = (values: readonly number[]) => values.map((v, j) => `${j ? "L" : "M"} ${x(grid[j]).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const fitPath = (f: typeof fit) => curvePath(grid.map((v) => predict(f, v)));
  const errPath = (values: readonly number[]) => values.map((v, d) => `${d ? "L" : "M"} ${deg(d).toFixed(1)} ${ey(v).toFixed(1)}`).join(" ");

  const sampleTrain = trainError(fit, sample);
  const sampleTest = testError(fit);

  const description = useThrottledValue(
    `Degree ${state.degree} polynomial fitted to ${state.n} noisy points${lambda ? ` with ridge penalty λ = ${formatNumber(lambda, 4)}` : ""}. ` +
      `This sample: training error ${formatNumber(sampleTrain, 3)}, test error ${formatNumber(sampleTest, 3)}. ` +
      `Over ${ENSEMBLE} training sets: bias² ${formatNumber(run.bias2, 3)}, variance ${formatNumber(run.variance, 3)}, noise ${formatNumber(NOISE * NOISE, 3)}. Lowest average test error at degree ${best}.`,
  );

  return (
    <SceneLayout
      label="Polynomial fits to noisy data, and training and test error against the degree"
      description={description}
      stage={
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full touch-none select-none" role="img" aria-label="Upper plot: data, true curve and fitted polynomials. Lower plot: errors against polynomial degree on a log scale.">
          <defs>
            <clipPath id={clipId}>
              <rect x={LEFT} y={FIT.top} width={RIGHT - LEFT} height={FIT.bottom - FIT.top} />
            </clipPath>
          </defs>

          {/* Upper plot: the data and the fits. */}
          {[-1, -0.5, 0, 0.5, 1].map((t) => (
            <g key={`x${t}`}>
              <line x1={x(t)} y1={FIT.top} x2={x(t)} y2={FIT.bottom} stroke="var(--viz-grid)" />
              <text x={x(t)} y={FIT.bottom + 16} textAnchor="middle" className="font-mono text-[11px]" fill="var(--color-ink-faint)">
                {t < 0 ? `−${-t}` : t}
              </text>
            </g>
          ))}
          {[-2, -1, 0, 1, 2].map((t) => (
            <g key={`y${t}`}>
              <line x1={LEFT} y1={y(t)} x2={RIGHT} y2={y(t)} stroke={t === 0 ? "var(--color-line-strong)" : "var(--viz-grid)"} />
              <text x={LEFT - 8} y={y(t) + 4} textAnchor="end" className="font-mono text-[11px]" fill="var(--color-ink-faint)">
                {t < 0 ? `−${-t}` : t}
              </text>
            </g>
          ))}
          <g clipPath={`url(#${clipId})`}>
            {state.many
              ? run.fits.map((f, r) => <path key={r} d={fitPath(f)} fill="none" stroke="var(--accent)" strokeOpacity="0.28" strokeWidth="1.2" />)
              : null}
            <path d={curvePath(grid.map(truth))} fill="none" stroke="var(--color-ink)" strokeOpacity="0.7" strokeWidth="2" strokeDasharray="7 5" />
            {state.many ? (
              <path d={curvePath(run.mean)} fill="none" stroke="var(--counter)" strokeWidth="2.6" />
            ) : (
              <path d={fitPath(fit)} fill="none" stroke="var(--accent)" strokeWidth="2.6" />
            )}
            {sample.x.map((v, i) => (
              <circle key={i} cx={x(v)} cy={y(sample.y[i])} r={3.6} fill="var(--color-ink)" fillOpacity={state.many ? 0.45 : 0.95} />
            ))}
          </g>
          <text x={LEFT + 6} y={FIT.top + 14} className="font-mono text-[11px]" fill="var(--color-ink-muted)">
            {state.many ? `${ENSEMBLE} training sets · their average in bold` : "one training set"} · dashed: the true curve
          </text>

          {/* Lower plot: errors against the degree. */}
          {DECADES.map((v) => (
            <g key={v}>
              <line x1={LEFT} y1={logE(Math.log10(v))} x2={RIGHT} y2={logE(Math.log10(v))} stroke="var(--viz-grid)" />
              <text x={LEFT - 8} y={logE(Math.log10(v)) + 4} textAnchor="end" className="font-mono text-[11px]" fill="var(--color-ink-faint)">
                {v >= 1 ? v : v.toString().replace(/^0/, "")}
              </text>
            </g>
          ))}
          {Array.from({ length: MAX_DEGREE + 1 }, (_, d) => (
            <text key={d} x={deg(d)} y={ERR.bottom + 16} textAnchor="middle" className="font-mono text-[11px]" fill={d === best ? "var(--color-ink)" : "var(--color-ink-faint)"}>
              {d}
            </text>
          ))}
          <text x={RIGHT} y={ERR.bottom + 34} textAnchor="end" className="font-mono text-[11px]" fill="var(--color-ink-faint)">
            polynomial degree · average over {ENSEMBLE} training sets
          </text>
          <line x1={LEFT} y1={ey(NOISE * NOISE)} x2={RIGHT} y2={ey(NOISE * NOISE)} stroke="var(--color-ink-faint)" strokeDasharray="2 4" />
          <text x={LEFT + 6} y={ey(NOISE * NOISE) + 13} className="font-mono text-[10px]" fill="var(--color-ink-faint)">
            noise σ²
          </text>
          <line x1={deg(state.degree)} y1={ERR.top} x2={deg(state.degree)} y2={ERR.bottom} stroke="var(--accent)" strokeOpacity="0.4" />
          {series.map((s) => (
            <path key={s.key} d={errPath(curves[s.key])} fill="none" stroke={s.colour} strokeWidth={s.width} strokeDasharray={s.dash} strokeLinejoin="round" />
          ))}
          {series.map((s) => (
            <circle key={s.key} cx={deg(state.degree)} cy={ey(curves[s.key][state.degree])} r={3.4} fill={s.colour} />
          ))}
          {series.map((s, k) => (
            <g key={s.key} transform={`translate(${LEFT + 6 + k * 132}, ${ERR.top - 14})`}>
              <line x1={0} y1={-4} x2={18} y2={-4} stroke={s.colour} strokeWidth={s.width} strokeDasharray={s.dash} />
              <text x={24} y={0} className="font-mono text-[11px]" fill="var(--color-ink-muted)">
                {s.label}
              </text>
            </g>
          ))}
          <Handle
            svgRef={svgRef}
            x={deg(state.degree)}
            y={ERR.bottom}
            axis="x"
            r={8}
            keyStep={deg(1) - deg(0)}
            label="Polynomial degree"
            valueText={`degree ${state.degree}, average test error ${formatNumber(curves.test[state.degree], 3)}`}
            onMove={(px) => set("degree", Math.max(0, Math.min(MAX_DEGREE, Math.round(deg.invert(px)))))}
          />
        </svg>
      }
      readouts={
        <ReadoutGrid>
          <Readout label="training error (this set)" value={formatNumber(sampleTrain, 3)} />
          <Readout label="test error (this set)" value={formatNumber(sampleTest, 3)} />
          <Readout label="bias²" value={formatNumber(run.bias2, 3)} tone="counter" />
          <Readout label="variance" value={formatNumber(run.variance, 3)} tone="accent" />
        </ReadoutGrid>
      }
      controls={
        <>
          <Slider label="Polynomial degree" value={state.degree} min={0} max={MAX_DEGREE} step={1} onChange={(v) => set("degree", v)} format={(v) => String(v)} />
          <Slider label="Training points" value={state.n} min={10} max={60} step={5} onChange={(v) => set("n", v)} format={(v) => String(v)} />
          <ControlGroup title="Data">
            <Toggle label={`Show ${ENSEMBLE} training sets`} checked={state.many} onChange={(v) => set("many", v)} />
            <ActionButton onClick={() => set("seed", state.seed + 1)}>New data</ActionButton>
          </ControlGroup>
          <ControlGroup title="Regularise">
            <Toggle label="Ridge penalty on the coefficients" checked={state.ridge} onChange={(v) => set("ridge", v)} />
            {state.ridge ? (
              <Slider label="Penalty λ" value={state.loglam} min={-6} max={1} step={0.25} onChange={(v) => set("loglam", v)} format={(v) => formatNumber(10 ** v, v < -2 ? 6 : 3)} hint="log scale" />
            ) : null}
          </ControlGroup>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </>
      }
      note="Every training set is drawn from the same curve with the same noise. The lower chart averages each degree over many training sets, so its test error is what you should expect on fresh data; the readouts for “this set” follow the single set shown on top."
    />
  );
}
