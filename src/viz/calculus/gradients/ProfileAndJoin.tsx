"use client";

import { useMemo } from "react";
import {
  formatNum,
  formatSigned,
  sampleProfile,
  SLICE_HALF_SPAN,
  type GradientEvaluation,
  type GradientInputs,
} from "./experiment";

type Props = {
  inputs: GradientInputs;
  ev: GradientEvaluation;
};

const VB_W = 560;
const VB_H = 228;

// Left panel: Height profile f(p + t·u)
const PROF_X = 44;
const PROF_Y = 26;
const PROF_W = 268;
const PROF_H = 166;

// Right panel: Detachable signed component join
const JOIN_X = 352;
const JOIN_Y = 26;
const JOIN_W = 196;
const JOIN_H = 166;

export default function ProfileAndJoin({ inputs, ev }: Props) {
  const zHalf = Math.ceil(ev.gradNorm * SLICE_HALF_SPAN + 2 * SLICE_HALF_SPAN ** 2);
  const zMin = ev.height - zHalf;
  const zMax = ev.height + zHalf;

  const tToX = (t: number) => PROF_X + ((t + SLICE_HALF_SPAN) / (2 * SLICE_HALF_SPAN)) * PROF_W;
  const zToY = (z: number) => PROF_Y + ((zMax - z) / (zMax - zMin)) * PROF_H;

  const curvePath = useMemo(() => {
    const pts = sampleProfile({ surface: inputs.surface, x: inputs.x, y: inputs.y, angle: inputs.angle, showGradient: false }, 73, SLICE_HALF_SPAN);
    return pts
      .map((pt, i) => `${i === 0 ? "M" : "L"}${tToX(pt.t).toFixed(1)},${(PROF_Y + ((zMax - pt.z) / (zMax - zMin)) * PROF_H).toFixed(1)}`)
      .join(" ");
  }, [inputs.surface, inputs.x, inputs.y, inputs.angle, zMin, zMax]);

  // Tangent line clipped to the profile box
  const tanT0 = -SLICE_HALF_SPAN;
  const tanT1 = SLICE_HALF_SPAN;
  const tanY0 = zToY(ev.height + ev.directionalSlope * tanT0);
  const tanY1 = zToY(ev.height + ev.directionalSlope * tanT1);

  // Unit-run rise triangle on the tangent (run = +0.6 for clear fit inside box)
  const runT = 0.6;
  const pinSvgX = tToX(0);
  const pinSvgY = zToY(ev.height);
  const runSvgX = tToX(runT);
  const riseSvgY = zToY(ev.height + ev.directionalSlope * runT);

  // Right panel: Signed Component Join (fixed symmetric scale for current pin)
  const joinMax = Math.max(4.5, Math.abs(ev.fx), Math.abs(ev.fy), ev.gradNorm * 1.15);
  const joinZeroY = JOIN_Y + JOIN_H / 2;
  const valToJoinY = (v: number) => joinZeroY - (v / joinMax) * (JOIN_H / 2 - 12);

  const col1X = JOIN_X + 22;
  const col2X = JOIN_X + 82;
  const col3X = JOIN_X + 144;
  const barW = 28;

  const eastY = valToJoinY(ev.eastContribution);
  const northY = valToJoinY(ev.northContribution);
  const sumY = valToJoinY(ev.directionalSlope);

  return (
    <div className="grad-profile-wrap">
      <div className="grad-panel-head">
        <span>
          <strong>Height along the cut</strong> · signed steps
        </span>
        <span className="grad-muted">Slope at t = 0: {formatSigned(ev.directionalSlope)}</span>
      </div>
      <svg
        className="grad-profile-svg"
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        width={VB_W}
        height={VB_H}
        role="img"
        aria-label={`Height profile along the cut showing tangent slope ${formatSigned(ev.directionalSlope)}, beside signed bars joining east contribution ${formatSigned(ev.eastContribution)} and north contribution ${formatSigned(ev.northContribution)} end to end.`}
      >
        <defs>
          <clipPath id="grad-prof-clip">
            <rect x={PROF_X} y={PROF_Y} width={PROF_W} height={PROF_H} />
          </clipPath>
          <pattern id="grad-pat-east" width="7" height="7" patternUnits="userSpaceOnUse">
            <rect width="7" height="7" fill="#e7af97" />
            <path d="M0,7 L7,0 M-2,2 L2,-2 M5,9 L9,5" stroke="#873c28" strokeWidth="1.15" />
            <path d="M0,0 L7,7 M-2,5 L2,9 M5,-2 L9,2" stroke="#873c28" strokeWidth="1.15" />
          </pattern>
          <pattern id="grad-pat-north" width="7" height="7" patternUnits="userSpaceOnUse">
            <rect width="7" height="7" fill="#c4d2ca" />
            <path d="M0,7 L7,0 M-2,2 L2,-2 M5,9 L9,5" stroke="#315b50" strokeWidth="1.25" />
          </pattern>
        </defs>

        {/* Left panel: Height profile */}
        <rect x={PROF_X} y={PROF_Y} width={PROF_W} height={PROF_H} fill="#fffaf0" stroke="#a59483" strokeWidth="1.1" />
        <text x={PROF_X} y={17} className="grad-svg-meta">
          Height along cut (+u →)
        </text>

        {/* Pin vertical guide t = 0 and horizontal level z = f(p) */}
        <line x1={pinSvgX} y1={PROF_Y} x2={pinSvgX} y2={PROF_Y + PROF_H} stroke="#d4c6b5" strokeWidth="1" strokeDasharray="3 3" />
        <line x1={PROF_X} y1={pinSvgY} x2={PROF_X + PROF_W} y2={pinSvgY} stroke="#d4c6b5" strokeWidth="1" strokeDasharray="3 3" />

        <g clipPath="url(#grad-prof-clip)">
          {/* Tangent slope triangle */}
          <path
            d={`M ${pinSvgX} ${pinSvgY} L ${runSvgX} ${pinSvgY} L ${runSvgX} ${riseSvgY} Z`}
            fill="#edd9b088"
            stroke="none"
          />
          <line x1={pinSvgX} y1={pinSvgY} x2={runSvgX} y2={pinSvgY} stroke="#873c28" strokeWidth="1.1" strokeDasharray="3 2" />
          <line x1={runSvgX} y1={pinSvgY} x2={runSvgX} y2={riseSvgY} stroke="#873c28" strokeWidth="1.4" />

          {/* Tangent line */}
          <line x1={tToX(tanT0)} y1={tanY0} x2={tToX(tanT1)} y2={tanY1} stroke="#873c28" strokeWidth="1.8" strokeDasharray="6 3" />

          {/* True slice curve f(p + t·u) */}
          <path d={curvePath} fill="none" stroke="#382e27" strokeWidth="2.3" />

          {/* Pin dot */}
          <circle cx={pinSvgX} cy={pinSvgY} r="5.5" fill="#382e27" stroke="#fffaf0" strokeWidth="1.8" />
          <circle cx={pinSvgX} cy={pinSvgY} r="2" fill="#dc6a4c" />
        </g>

        {/* Profile ticks */}
        {[-1, 0, 1].map((t) => (
          <g key={`pt-${t}`}>
            <line x1={tToX(t)} y1={PROF_Y + PROF_H} x2={tToX(t)} y2={PROF_Y + PROF_H + 5} stroke="#7c6c5c" />
            <text x={tToX(t)} y={PROF_Y + PROF_H + 18} textAnchor="middle" className="grad-svg-tick">
              {t === 0 ? "0 (pin)" : t > 0 ? "+1" : "−1"}
            </text>
          </g>
        ))}
        <text x={PROF_X - 6} y={pinSvgY + 4} textAnchor="end" className="grad-svg-tick">
          {formatNum(ev.height, 1)}
        </text>
        <text x={PROF_X - 6} y={PROF_Y + 10} textAnchor="end" className="grad-svg-tick">
          {formatNum(zMax, 1)}
        </text>
        <text x={PROF_X - 6} y={PROF_Y + PROF_H} textAnchor="end" className="grad-svg-tick">
          {formatNum(zMin, 1)}
        </text>

        {/* Right panel: Detachable signed component join */}
        <rect x={JOIN_X} y={JOIN_Y} width={JOIN_W} height={JOIN_H} fill="#fffaf0" stroke="#a59483" strokeWidth="1.1" />
        <text x={JOIN_X} y={17} className="grad-svg-meta">
          Steps · ±{formatNum(joinMax, 1)}
        </text>

        {/* Zero baseline */}
        <line x1={JOIN_X} y1={joinZeroY} x2={JOIN_X + JOIN_W} y2={joinZeroY} stroke="#7c6c5c" strokeWidth="1.2" />
        <text x={JOIN_X - 5} y={joinZeroY + 4} textAnchor="end" className="grad-svg-tick">
          0
        </text>

        {/* Column 1: East projected rise (∂f/∂x · u_x) */}
        <rect
          x={col1X}
          y={Math.min(joinZeroY, eastY)}
          width={barW}
          height={Math.abs(eastY - joinZeroY)}
          fill="url(#grad-pat-east)"
          stroke="#873c28"
          strokeWidth="1.4"
        />
        <text x={col1X + barW / 2} y={JOIN_Y + JOIN_H + 17} textAnchor="middle" className="grad-svg-tick">
          East
        </text>

        {/* Column 2: North projected rise (∂f/∂y · u_y) */}
        <rect
          x={col2X}
          y={Math.min(joinZeroY, northY)}
          width={barW}
          height={Math.abs(northY - joinZeroY)}
          fill="url(#grad-pat-north)"
          stroke="#315b50"
          strokeWidth="1.4"
        />
        <text x={col2X + barW / 2} y={JOIN_Y + JOIN_H + 17} textAnchor="middle" className="grad-svg-tick">
          North
        </text>

        {/* Column 3: Sum end-to-end (starts at 0 → eastY → sumY) */}
        <rect
          x={col3X}
          y={Math.min(joinZeroY, eastY)}
          width={barW / 2}
          height={Math.abs(eastY - joinZeroY)}
          fill="url(#grad-pat-east)"
          stroke="#873c28"
          strokeWidth="1.3"
        />
        {/* Connector from tip of east segment to start of north segment */}
        <line
          x1={col3X + barW / 2}
          y1={eastY}
          x2={col3X + barW / 2 + 2}
          y2={eastY}
          stroke="#382e27"
          strokeWidth="1.2"
        />
        <rect
          x={col3X + barW / 2 + 2}
          y={Math.min(eastY, sumY)}
          width={barW / 2}
          height={Math.abs(sumY - eastY)}
          fill="url(#grad-pat-north)"
          stroke="#315b50"
          strokeWidth="1.3"
        />
        {/* Result marker dot at sumY */}
        <line
          x1={col3X - 4}
          y1={sumY}
          x2={col3X + barW + 6}
          y2={sumY}
          stroke="#382e27"
          strokeWidth="1.8"
        />
        <circle cx={col3X + barW + 6} cy={sumY} r="3.5" fill="#382e27" />
        <text x={col3X + barW / 2} y={JOIN_Y + JOIN_H + 17} textAnchor="middle" className="grad-svg-tick">
          Sum
        </text>
      </svg>
    </div>
  );
}
