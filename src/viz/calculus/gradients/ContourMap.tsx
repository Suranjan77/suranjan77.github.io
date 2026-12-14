"use client";

import { useMemo, useRef } from "react";
import {
  buildContours,
  clampPin,
  DOMAIN,
  formatNum,
  normalizeAngle,
  SLICE_HALF_SPAN,
  type GradientEvaluation,
  type GradientInputs,
} from "./experiment";

type Props = {
  inputs: GradientInputs;
  ev: GradientEvaluation;
  onChange: (patch: Partial<GradientInputs>) => void;
};

const VB = 420;
const PAD_L = 42;
const PAD_T = 20;
const PLOT = 348; // strict 1:1 isotropic square!

function toSvgX(x: number): number {
  return PAD_L + ((x - DOMAIN.min) / (DOMAIN.max - DOMAIN.min)) * PLOT;
}

function toSvgY(y: number): number {
  return PAD_T + ((DOMAIN.max - y) / (DOMAIN.max - DOMAIN.min)) * PLOT;
}

function fromSvg(svgX: number, svgY: number): readonly [number, number] {
  const x = DOMAIN.min + ((svgX - PAD_L) / PLOT) * (DOMAIN.max - DOMAIN.min);
  const y = DOMAIN.max - ((svgY - PAD_T) / PLOT) * (DOMAIN.max - DOMAIN.min);
  return [x, y];
}

function polylinePath(pts: ReadonlyArray<readonly [number, number]>): string {
  return pts
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${toSvgX(x).toFixed(1)},${toSvgY(y).toFixed(1)}`)
    .join(" ");
}

export default function ContourMap({ inputs, ev, onChange }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const dragMode = useRef<"pin" | "cut" | null>(null);

  const backgroundPaths = useMemo(
    () =>
      buildContours(inputs.surface, 0).background.map((curve) => ({
        level: curve.level,
        d: polylinePath(curve.points),
      })),
    [inputs.surface],
  );
  const activePaths = useMemo(
    () => buildContours(inputs.surface, ev.height).active.map((curve) => polylinePath(curve.points)),
    [inputs.surface, ev.height],
  );

  const px = toSvgX(inputs.x);
  const py = toSvgY(inputs.y);

  // Cutting line endpoints from -SLICE_HALF_SPAN to +SLICE_HALF_SPAN
  const c0x = toSvgX(inputs.x - SLICE_HALF_SPAN * ev.ux);
  const c0y = toSvgY(inputs.y - SLICE_HALF_SPAN * ev.uy);
  const c1x = toSvgX(inputs.x + SLICE_HALF_SPAN * ev.ux);
  const c1y = toSvgY(inputs.y + SLICE_HALF_SPAN * ev.uy);

  // Draggable cut handle at +0.95 along u
  const handleDist = 1.05;
  const hx = toSvgX(inputs.x + handleDist * ev.ux);
  const hy = toSvgY(inputs.y + handleDist * ev.uy);

  // Resultant gradient arrow (capped at 1.4 math units for display, direction exact)
  const gradDrawLen = ev.gradNorm > 1e-6 ? Math.min(1.4, ev.gradNorm * 0.28) : 0;
  const gx = ev.gradNorm > 1e-6 ? toSvgX(inputs.x + (ev.fx / ev.gradNorm) * gradDrawLen) : px;
  const gy = ev.gradNorm > 1e-6 ? toSvgY(inputs.y + (ev.fy / ev.gradNorm) * gradDrawLen) : py;

  function clientToMath(clientX: number, clientY: number): readonly [number, number] | null {
    const el = svgRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const svgX = ((clientX - rect.left) / rect.width) * VB;
    const svgY = ((clientY - rect.top) / rect.height) * VB;
    return fromSvg(svgX, svgY);
  }

  function onPointerDown(mode: "pin" | "cut", e: React.PointerEvent) {
    e.stopPropagation();
    dragMode.current = mode;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: React.PointerEvent) {
    if (!dragMode.current) return;
    const pt = clientToMath(e.clientX, e.clientY);
    if (!pt) return;
    if (dragMode.current === "pin") {
      onChange({ x: clampPin(pt[0]), y: clampPin(pt[1]) });
    } else {
      const dx = pt[0] - inputs.x;
      const dy = pt[1] - inputs.y;
      if (Math.hypot(dx, dy) > 0.08) {
        onChange({ angle: normalizeAngle((Math.atan2(dy, dx) * 180) / Math.PI) });
      }
    }
  }

  function onPointerUp(e: React.PointerEvent) {
    if (!dragMode.current) return;
    dragMode.current = null;
    try {
      (e.currentTarget as Element).releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
  }

  function onMapClick(e: React.MouseEvent<SVGSVGElement>) {
    if (dragMode.current) return;
    const pt = clientToMath(e.clientX, e.clientY);
    if (!pt) return;
    if (pt[0] >= DOMAIN.min && pt[0] <= DOMAIN.max && pt[1] >= DOMAIN.min && pt[1] <= DOMAIN.max) {
      onChange({ x: clampPin(pt[0]), y: clampPin(pt[1]) });
    }
  }

  const ticks = [-3, -2, -1, 0, 1, 2, 3];

  return (
    <div className="grad-map-wrap">
      <div className="grad-panel-head">
        <span>
          <strong>Contour map</strong> · {inputs.surface === "bowl" ? "f(x, y) = x² + 2y²" : "f(x, y) = x² − y²"}
        </span>
        <span className="grad-muted">Drag the pin or turn the coral ring</span>
      </div>
      <svg
        ref={svgRef}
        className="grad-map-svg"
        viewBox={`0 0 ${VB} ${VB}`}
        width={VB}
        height={VB}
        role="img"
        aria-label={`Isotropic contour map of ${inputs.surface === "bowl" ? "x squared plus 2 y squared" : "x squared minus y squared"} with pin at (${formatNum(inputs.x)}, ${formatNum(inputs.y)}) and directed cut at ${formatNum(inputs.angle, 1)} degrees.`}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClick={onMapClick}
      >
        <defs>
          <clipPath id="grad-map-clip">
            <rect x={PAD_L} y={PAD_T} width={PLOT} height={PLOT} />
          </clipPath>
          <marker id="grad-arrow-cut" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,1 L9,5 L0,9 z" fill="#315b50" />
          </marker>
          <marker id="grad-arrow-vec" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,1 L9,5 L0,9 z" fill="#9a5c14" />
          </marker>
        </defs>

        {/* Plot paper ground */}
        <rect x={PAD_L} y={PAD_T} width={PLOT} height={PLOT} fill="#fffaf0" stroke="#a59483" strokeWidth="1.2" />

        {/* Coordinate axes */}
        <line x1={PAD_L} y1={toSvgY(0)} x2={PAD_L + PLOT} y2={toSvgY(0)} stroke="#d4c6b5" strokeWidth="1" />
        <line x1={toSvgX(0)} y1={PAD_T} x2={toSvgX(0)} y2={PAD_T + PLOT} stroke="#d4c6b5" strokeWidth="1" />

        {/* Clipped contours and geometric constructions */}
        <g clipPath="url(#grad-map-clip)">
          {/* Background contours */}
          {backgroundPaths.map((curve, idx) => (
            <path
              key={`bg-${idx}`}
              d={curve.d}
              fill="none"
              stroke={curve.level === 0 ? "#9c8d7d" : "#cbbca9"}
              strokeWidth={curve.level === 0 ? 1.25 : 1}
              strokeDasharray={curve.level < 0 ? "4 3" : undefined}
            />
          ))}

          {/* Active contour through the pin */}
          {activePaths.map((d, idx) => (
            <path
              key={`act-${idx}`}
              d={d}
              fill="none"
              stroke="#6a5b4d"
              strokeWidth="1.6"
              strokeDasharray="6 4"
            />
          ))}

          {/* Local east & north axis reference stubs at pin */}
          <line x1={px} y1={py} x2={px + 28} y2={py} stroke="#873c28" strokeWidth="1.3" opacity="0.55" />
          <line x1={px} y1={py} x2={px} y2={py - 28} stroke="#315b50" strokeWidth="1.3" opacity="0.55" />

          {/* Optional resultant gradient overlay */}
          {inputs.showGradient && ev.gradNorm > 1e-6 && (
            <g>
              <line
                x1={px}
                y1={py}
                x2={gx}
                y2={py}
                stroke="#873c28"
                strokeWidth="1.2"
                strokeDasharray="3 3"
                opacity="0.7"
              />
              <line
                x1={gx}
                y1={py}
                x2={gx}
                y2={gy}
                stroke="#315b50"
                strokeWidth="1.2"
                strokeDasharray="3 3"
                opacity="0.7"
              />
              <line
                x1={px}
                y1={py}
                x2={gx}
                y2={gy}
                stroke="#9a5c14"
                strokeWidth="2.6"
                markerEnd="url(#grad-arrow-vec)"
              />
              <text
                x={gx + (gx >= px ? 8 : -8)}
                y={gy + (gy <= py ? -6 : 14)}
                textAnchor={gx >= px ? "start" : "end"}
                className="grad-svg-vec-label"
              >
                ∇f
              </text>
            </g>
          )}

          {/* Directed cutting line */}
          <line
            x1={c0x}
            y1={c0y}
            x2={c1x}
            y2={c1y}
            stroke="#315b50"
            strokeWidth="2.2"
            markerEnd="url(#grad-arrow-cut)"
          />

          {/* +u label near positive end of cut */}
          <text
            x={c1x + ev.ux * 10}
            y={c1y - ev.uy * 10 + 4}
            textAnchor="middle"
            className="grad-svg-u-label"
          >
            +u
          </text>

          {/* Draggable coral ring handle to turn the cut */}
          <g
            className="grad-handle"
            onPointerDown={(e) => onPointerDown("cut", e)}
            onClick={(e) => e.stopPropagation()}
          >
            <circle cx={hx} cy={hy} r="24" fill="transparent" />
            <circle cx={hx} cy={hy} r="8" fill="#fffaf0" stroke="#382e27" strokeWidth="1.6" />
            <circle cx={hx} cy={hy} r="4" fill="#dc6a4c" />
          </g>

          {/* Draggable pin at p = (x, y) */}
          <g
            className="grad-handle"
            onPointerDown={(e) => onPointerDown("pin", e)}
            onClick={(e) => e.stopPropagation()}
          >
            <circle cx={px} cy={py} r="24" fill="transparent" />
            <circle cx={px} cy={py} r="7" fill="#382e27" stroke="#fffaf0" strokeWidth="2" />
            <circle cx={px} cy={py} r="2.5" fill="#dc6a4c" />
          </g>

          {/* Pin coordinates tag */}
          <text
            x={px + (inputs.x > 1.2 ? -10 : 10)}
            y={py + (inputs.y > 1.5 ? 20 : -11)}
            textAnchor={inputs.x > 1.2 ? "end" : "start"}
            className="grad-svg-pin-label"
          >
            p = ({formatNum(inputs.x)}, {formatNum(inputs.y)})
          </text>
        </g>

        {/* Axis ticks and labels */}
        {ticks.map((t) => (
          <g key={`tx-${t}`}>
            <line x1={toSvgX(t)} y1={PAD_T + PLOT} x2={toSvgX(t)} y2={PAD_T + PLOT + 5} stroke="#7c6c5c" />
            <text x={toSvgX(t)} y={PAD_T + PLOT + 19} textAnchor="middle" className="grad-svg-tick">
              {t < 0 ? `−${Math.abs(t)}` : t}
            </text>
          </g>
        ))}
        {ticks.map((t) => (
          <g key={`ty-${t}`}>
            <line x1={PAD_L - 5} y1={toSvgY(t)} x2={PAD_L} y2={toSvgY(t)} stroke="#7c6c5c" />
            <text x={PAD_L - 9} y={toSvgY(t) + 4} textAnchor="end" className="grad-svg-tick">
              {t < 0 ? `−${Math.abs(t)}` : t}
            </text>
          </g>
        ))}
        <text x={PAD_L + PLOT / 2} y={VB - 6} textAnchor="middle" className="grad-svg-axis">
          x (east)
        </text>
        <text
          x={14}
          y={PAD_T + PLOT / 2}
          textAnchor="middle"
          transform={`rotate(-90 14 ${PAD_T + PLOT / 2})`}
          className="grad-svg-axis"
        >
          y (north)
        </text>
      </svg>
    </div>
  );
}
