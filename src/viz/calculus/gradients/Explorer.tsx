"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import CopyButton from "@/components/cosmos/CopyButton";
import { cancelPendingUrl, replaceUrl, useHydrated } from "@/viz/kit/urlStore";
import ContourMap from "./ContourMap";
import ProfileAndJoin from "./ProfileAndJoin";
import {
  clampPin,
  defaultInputs,
  describeSlice,
  evaluate,
  formatNum,
  formatSigned,
  normalizeAngle,
  readInputs,
  writeInputs,
  type GradientInputs,
} from "./experiment";
import "./explorer.css";

function readView(): GradientInputs {
  return readInputs(window.location.search);
}

export default function Explorer({ equation }: { equation?: ReactNode }) {
  const hydrated = useHydrated();
  const [local, setInputs] = useState<GradientInputs | null>(null);
  const initial = useMemo(() => readInputs(hydrated ? window.location.search : ""), [hydrated]);
  const inputs = local ?? initial;
  const latest = useRef<GradientInputs | null>(null);
  const ev = evaluate(inputs);
  const readingSentence = describeSlice(inputs, ev);

  useEffect(() => {
    const restore = () => {
      cancelPendingUrl();
      const restored = readView();
      latest.current = restored;
      setInputs(restored);
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  function change(patch: Partial<GradientInputs>) {
    const next: GradientInputs = {
      ...(latest.current ?? inputs),
      ...patch,
    };
    next.x = clampPin(next.x);
    next.y = clampPin(next.y);
    next.angle = normalizeAngle(next.angle);
    latest.current = next;
    setInputs(next);
    replaceUrl((url) => writeInputs(url.searchParams, next));
  }

  const zeroGrad = ev.gradNorm < 1e-6;

  return (
    <div data-scene-ready={hydrated ? "true" : undefined}>
      <p className="grad-question">
        Which way is steepest? Follow the gradient’s shadow as you rotate the cut.
      </p>

      <div className="grad-toolbar">
        <div className="grad-surface-group" role="group" aria-label="Surface">
          <button
            type="button"
            aria-pressed={inputs.surface === "bowl"}
            onClick={() => change({ surface: "bowl" })}
          >
            Bowl · x² + 2y²
          </button>
          <button
            type="button"
            aria-pressed={inputs.surface === "saddle"}
            onClick={() => change({ surface: "saddle" })}
          >
            Saddle · x² − y²
          </button>
        </div>
        <div className="grad-toolbar-right">
          <button
            type="button"
            aria-pressed={inputs.showGradient}
            onClick={() => change({ showGradient: !inputs.showGradient })}
          >
            Show ∇f overlay
          </button>
          <button type="button" onClick={() => change(defaultInputs)}>
            Reset
          </button>
        </div>
      </div>

      <div className="grad-spread">
        <div className="grad-visuals">
          <ContourMap inputs={inputs} ev={ev} onChange={change} />
          <div className="grad-projection">
            <div className="grad-control-head"><strong>Gradient projected onto u</strong><b>{formatSigned(ev.directionalSlope)}</b></div>
            <svg viewBox="0 0 320 158" aria-label="Gradient projected onto the direction of the cut" role="img">
              <path d="M22 148H298 M22 143v10 M160 143v10 M298 143v10" stroke="#665549"/>
              {!zeroGrad && <g transform="translate(160 148) scale(138 -138)">
                <path d="M-1 0 A1 1 0 0 0 1 0" stroke="#ab9880" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" fill="none"/>
                <path d={`M0 0 L${ev.directionalSlope/ev.gradNorm} ${Math.sqrt(Math.max(0,1-(ev.directionalSlope/ev.gradNorm)**2))}`} fill="none" stroke="#873c28" strokeWidth="3" vectorEffect="non-scaling-stroke"/>
                <path d={`M${ev.directionalSlope/ev.gradNorm} 0 V${Math.sqrt(Math.max(0,1-(ev.directionalSlope/ev.gradNorm)**2))}`} stroke="#665549" strokeDasharray="3 3" vectorEffect="non-scaling-stroke"/>
                <circle cx={ev.directionalSlope/ev.gradNorm} cy={Math.sqrt(Math.max(0,1-(ev.directionalSlope/ev.gradNorm)**2))} r=".033" fill="#873c28"/>
                <path d={`M0 0 H${ev.directionalSlope/ev.gradNorm}`} stroke="#315b50" strokeWidth="6" vectorEffect="non-scaling-stroke"/>
              </g>}
            </svg>
            <div className="grad-control-head"><span>{formatSigned(-ev.gradNorm)}</span><span>0</span><span>{formatSigned(ev.gradNorm)}</span></div>
            <small>{zeroGrad ? "No preferred direction here." : "The radius is ‖∇f‖. Its shadow reaches the right end only when the cut points along ∇f."}</small>
          </div>
          <ProfileAndJoin inputs={inputs} ev={ev} />
        </div>

        <section className="grad-working" aria-label="Cut controls and slope readings">
          <div className="grad-reading" role="status">
            <p className="grad-reading-kicker">Directional slope at p = ({formatNum(inputs.x)}, {formatNum(inputs.y)})</p>
            <div className="grad-sum-formula">
              <span>
                <small>East rise · uₓ</small>
                <b className="grad-red">
                  {formatNum(ev.fx)} × {formatNum(ev.ux, 4)} ≈ {formatSigned(ev.eastContribution)}
                </b>
              </span>
              <span className="grad-op">+</span>
              <span>
                <small>North rise · uᵧ</small>
                <b className="grad-green">
                  {formatNum(ev.fy)} × {formatNum(ev.uy, 4)} ≈ {formatSigned(ev.northContribution)}
                </b>
              </span>
              <span className="grad-op">≈</span>
              <span>
                <small>Slice slope Dᵤf</small>
                <strong className="grad-result">{formatSigned(ev.directionalSlope)}</strong>
              </span>
            </div>
            <p className="grad-summary-sentence">{readingSentence}</p>
          </div>

          <div className="grad-control-card">
            <div className="grad-control-head">
              <label htmlFor="grad-angle">
                <strong>Turn the cut</strong> (direction u)
              </label>
              <span className="grad-angle-val">{formatNum(inputs.angle, 2)}°</span>
            </div>
            <input
              id="grad-angle"
              className="grad-slider"
              type="range"
              min={0}
              max={360}
              step={0.01}
              value={Number(inputs.angle.toFixed(2))}
              aria-valuetext={`${formatNum(inputs.angle, 2)} degrees`}
              onChange={(e) => change({ angle: e.currentTarget.valueAsNumber })}
            />
            <div className="grad-presets" role="group" aria-label="Compare cut directions">
              <button type="button" onClick={() => change({ angle: 0 })}>
                East (0°)
              </button>
              <button type="button" onClick={() => change({ angle: 90 })}>
                North (90°)
              </button>
              <button
                type="button"
                disabled={zeroGrad}
                onClick={() => ev.steepestAngle !== null && change({ angle: ev.steepestAngle })}
              >
                Steepest
              </button>
              <button
                type="button"
                disabled={zeroGrad}
                onClick={() => ev.levelAngle !== null && change({ angle: ev.levelAngle })}
              >
                Level (0)
              </button>
              <button
                type="button"
                onClick={() => change({ angle: normalizeAngle(inputs.angle + 180) })}
              >
                Reverse (+180°)
              </button>
            </div>
          </div>

          <div className="grad-pin-card">
            <div className="grad-pin-head">
              <strong>Pin coordinates</strong>
              <button type="button" className="grad-link-btn" onClick={() => change({ x: 0, y: 0 })}>
                Move to (0, 0)
              </button>
            </div>
            <div className="grad-coords">
              <label>
                <span>x</span>
                <input
                  type="number"
                  min={-2.2}
                  max={2.2}
                  step={0.1}
                  value={inputs.x}
                  aria-label="Pin x coordinate"
                  onChange={(e) => {
                    const n = e.currentTarget.valueAsNumber;
                    if (Number.isFinite(n)) change({ x: n });
                  }}
                />
              </label>
              <label>
                <span>y</span>
                <input
                  type="number"
                  min={-2.2}
                  max={2.2}
                  step={0.1}
                  value={inputs.y}
                  aria-label="Pin y coordinate"
                  onChange={(e) => {
                    const n = e.currentTarget.valueAsNumber;
                    if (Number.isFinite(n)) change({ y: n });
                  }}
                />
              </label>
            </div>
            <div className="grad-partials">
              <span>
                <i className="grad-swatch grad-east-pattern" aria-hidden="true" />
                ∂f/∂x = <b>{formatNum(ev.fx)}</b>
              </span>
              <span>
                <i className="grad-swatch grad-north-pattern" aria-hidden="true" />
                ∂f/∂y = <b>{formatNum(ev.fy)}</b>
              </span>
              <span>
                ‖∇f‖ = <b>{formatNum(ev.gradNorm)}</b>
              </span>
            </div>
          </div>
        </section>
      </div>

      <details className="grad-reference">
        <summary>Exact equations &amp; zero-gradient points</summary>
        <div className="grad-detail-grid">
          <div>
            <p>
              For a unit direction <b>u</b> = (cos θ, sin θ), the slice height is f(p + t·u). Its
              derivative at t = 0 is the dot product of the two axis slopes with the direction:
            </p>
            <div className="grad-equation" tabIndex={0} aria-label="Directional derivative formula">
              {equation ?? <code>Dᵤf(p) = ∇f(p) · u = (∂f/∂x)uₓ + (∂f/∂y)uᵧ</code>}
            </div>
          </div>
          <div>
            <p>
              Because ∇f · u = ‖∇f‖ cos φ, the slope peaks at ‖∇f‖ when u aligns with ∇f, vanishes
              when u is perpendicular to ∇f (tangent to the contour), and negates when u reverses.
            </p>
            <p>
              At (0, 0), both the bowl (x² + 2y²) and the saddle (x² − y²) have ∇f = (0, 0), so
              every first derivative vanishes. Zero gradient alone does not distinguish a minimum
              from a saddle.
            </p>
          </div>
        </div>
      </details>

      <details className="grad-reference">
        <summary>How AI uses the gradient</summary>
        <p>
          Training neural networks minimises a loss L(w) over many parameters. The gradient ∇L
          points in the steepest uphill direction, so gradient descent steps along −∇L to decrease
          loss locally. Saliency maps also inspect ∂output/∂input to see which pixels or features
          most strongly change a prediction.
        </p>
        <p>
          These two quadratic surfaces are exact analytic models; real loss landscapes are
          high-dimensional and non-convex, so the gradient is a local linear guide rather than a
          global map.
        </p>
      </details>

      <details className="grad-reference site-chrome">
        <summary>Embed this view</summary>
        <CopyButton
          label="Copy embed code"
          getText={() => {
            const embed = new URL(window.location.href);
            embed.search = "?embed=1";
            embed.hash = "";
            writeInputs(embed.searchParams, inputs);
            return `<iframe src="${embed.href.replaceAll("&", "&amp;")}" title="Partial derivatives and gradients" width="100%" height="820" style="border:0" loading="lazy"></iframe>`;
          }}
        />
      </details>
    </div>
  );
}
