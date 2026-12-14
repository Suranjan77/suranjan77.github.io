"use client";

import { formatCount, type BayesCounts, type BayesInputs, type ReferenceFrame } from "./experiment";

type Props = {
  inputs: BayesInputs;
  tally: BayesCounts;
  frame: ReferenceFrame;
};

const VB_W = 560;
const VB_H = 228;
const X0 = 12;
const W = 536;

export default function FrameDiagram({ inputs, tally, frame }: Props) {
  const sourceScale = tally.total > 0 ? tally.total : 1000;
  const detailScale = tally.detailScale;

  const affW = (tally.affected / sourceScale) * W;
  const tpSrcW = (tally.truePositive / sourceScale) * W;
  const unaffW = (tally.unaffected / sourceScale) * W;
  const fpSrcW = (tally.falsePositive / sourceScale) * W;

  const tpDetW = detailScale > 0 ? (tally.truePositive / detailScale) * W : 0;
  const secondCount = frame === "positives" ? tally.falsePositive : tally.falseNegative;
  const secondDetW = detailScale > 0 ? (secondCount / detailScale) * W : 0;
  const activeTotal = frame === "positives" ? tally.positive : tally.affected;
  const activeDetW = tpDetW + secondDetW;

  const strip1Y = 26;
  const stripH = 18;
  const strip2Y = 66;
  const detailY = 126;
  const detailH = 38;
  const bracketY = 178;

  const tpLabel = formatCount(tally.truePositive);
  const secondLabel = formatCount(secondCount);
  const totalLabel = formatCount(activeTotal);
  const scaleLabel = formatCount(detailScale);

  // Place piece count labels inside if wide enough, otherwise externally with a fine leader.
  const tpInside = tpDetW >= Math.max(60, tpLabel.length * 14);
  const secondInside = secondDetW >= Math.max(60, secondLabel.length * 14);
  const bracketMid = X0 + Math.max(activeDetW / 2, 18);

  return (
    <div className="bayes-diagram" role="img" aria-label={
      frame === "positives"
        ? `Source strips for ${formatCount(tally.affected)} affected and ${formatCount(tally.unaffected)} unaffected observations, magnified to show ${tpLabel} affected positives joined with ${secondLabel} unaffected positives out of ${totalLabel} positives.`
        : `Source strips for ${formatCount(tally.affected)} affected and ${formatCount(tally.unaffected)} unaffected observations, magnified on the same scale to show ${tpLabel} affected positives joined with ${secondLabel} missed affected cases out of ${totalLabel} affected.`
    }>
      <div className="bayes-source-legend">
        <div className="bayes-source-row">
          <span className="bayes-swatch bayes-affected-pattern" aria-hidden="true" />
          <span>
            <strong>Affected</strong> · {formatCount(tally.affected)} × {formatCount(inputs.sensitivity)}% = <b>{tpLabel}</b> positive
            <span className="bayes-muted"> ({formatCount(tally.falseNegative)} missed)</span>
          </span>
        </div>
        <div className={`bayes-source-row${frame === "affected" ? " is-dim" : ""}`}>
          <span className="bayes-swatch bayes-unaffected-pattern" aria-hidden="true" />
          <span>
            <strong>Unaffected</strong> · {formatCount(tally.unaffected)} × {formatCount(inputs.falsePositiveRate)}% = <b>{formatCount(tally.falsePositive)}</b> positive
            <span className="bayes-muted"> ({formatCount(tally.trueNegative)} negative)</span>
          </span>
        </div>
      </div>

      <div className="bayes-scales">Upper strips · {formatCount(sourceScale)} &nbsp; / &nbsp; Joined strip · {scaleLabel} observations</div>
      <svg
        className="bayes-svg"
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        width={VB_W}
        height={VB_H}
        aria-hidden="true"
      >
        <defs>
          <pattern id="bayes-pat-tp" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="#e7af97" />
            <path d="M0,8 L8,0 M-2,2 L2,-2 M6,10 L10,6" stroke="#873c28" strokeWidth="1.25" />
            <path d="M0,0 L8,8 M-2,6 L2,10 M6,-2 L10,2" stroke="#873c28" strokeWidth="1.25" />
          </pattern>
          <pattern id="bayes-pat-fp" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="#c4d2ca" />
            <path d="M0,8 L8,0 M-2,2 L2,-2 M6,10 L10,6" stroke="#315b50" strokeWidth="1.35" />
          </pattern>
          <pattern id="bayes-pat-fn" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="#f5e7d8" />
            <path d="M0,4 L8,4" stroke="#873c28" strokeWidth="1.15" strokeDasharray="3 3" />
          </pattern>
        </defs>

        {/* Common population scale header */}
        <text x={X0} y={16} className="bayes-svg-meta">
          {inputs.round === 1 ? "Population scale: 0 to 1,000" : `First-positive scale: 0 to ${formatCount(sourceScale)}`}
        </text>
        <text x={X0 + W} y={16} textAnchor="end" className="bayes-svg-meta">
          {formatCount(sourceScale)}
        </text>

        {/* Source Strip 1: Affected */}
        <g>
          <rect x={X0} y={strip1Y} width={W} height={stripH} fill="none" stroke="#d4c6b5" strokeWidth="1" />
          {affW > 0 && (
            <rect x={X0 + tpSrcW} y={strip1Y} width={Math.max(0, affW - tpSrcW)} height={stripH} fill="#f6ece0" stroke="#a59483" strokeWidth="1" />
          )}
          {tpSrcW > 0 && (
            <rect x={X0} y={strip1Y} width={tpSrcW} height={stripH} fill="url(#bayes-pat-tp)" stroke="#873c28" strokeWidth="1.2" />
          )}
          <text x={X0 + Math.max(affW, 0) + 8} y={strip1Y + 13} className="bayes-svg-small">
            {affW < W - 120 ? `${formatCount(tally.affected)} affected` : ""}
          </text>
        </g>

        {/* Source Strip 2: Unaffected */}
        <g opacity={frame === "affected" ? 0.35 : 1}>
          <rect x={X0} y={strip2Y} width={W} height={stripH} fill="none" stroke="#d4c6b5" strokeWidth="1" />
          {unaffW > 0 && (
            <rect x={X0 + fpSrcW} y={strip2Y} width={Math.max(0, unaffW - fpSrcW)} height={stripH} fill="#f6ece0" stroke="#a59483" strokeWidth="1" />
          )}
          {fpSrcW > 0 && (
            <rect x={X0} y={strip2Y} width={fpSrcW} height={stripH} fill="url(#bayes-pat-fp)" stroke="#315b50" strokeWidth="1.2" />
          )}
        </g>

        {/* Fine construction lines connecting source cuts to magnified detail pieces */}
        {tally.truePositive > 0 && detailScale > 0 && (
          <g stroke="#873c28" strokeWidth="1" strokeDasharray="3 3" opacity="0.65">
            <line x1={X0} y1={strip1Y + stripH} x2={X0} y2={detailY} />
            <line x1={X0 + tpSrcW} y1={strip1Y + stripH} x2={X0 + tpDetW} y2={detailY} />
          </g>
        )}

        {frame === "positives" && tally.falsePositive > 0 && detailScale > 0 && (
          <g stroke="#315b50" strokeWidth="1" strokeDasharray="3 3" opacity="0.65">
            <line x1={X0} y1={strip2Y + stripH} x2={X0 + tpDetW} y2={detailY} />
            <line x1={X0 + fpSrcW} y1={strip2Y + stripH} x2={X0 + tpDetW + secondDetW} y2={detailY} />
          </g>
        )}

        {frame === "affected" && tally.falseNegative > 0 && detailScale > 0 && (
          <g stroke="#873c28" strokeWidth="1" strokeDasharray="2 3" opacity="0.55">
            <line x1={X0 + tpSrcW} y1={strip1Y + stripH} x2={X0 + tpDetW} y2={detailY} />
            <line x1={X0 + affW} y1={strip1Y + stripH} x2={X0 + tpDetW + secondDetW} y2={detailY} />
          </g>
        )}

        {/* Detail scale background track */}
        <rect
          x={X0}
          y={detailY}
          width={W}
          height={detailH}
          fill="#fffaf0"
          stroke="#c2b4a3"
          strokeWidth="1"
          strokeDasharray="4 4"
        />

        {/* Hinge: Affected positives (fixed at X0) */}
        {tpDetW > 0 && (
          <rect
            x={X0}
            y={detailY}
            width={tpDetW}
            height={detailH}
            fill="url(#bayes-pat-tp)"
            stroke="#873c28"
            strokeWidth="1.6"
          />
        )}

        {/* Adjoining piece: either Unaffected positives or Missed affected */}
        {secondDetW > 0 && (
          <rect
            x={X0 + tpDetW}
            y={detailY}
            width={secondDetW}
            height={detailH}
            fill={frame === "positives" ? "url(#bayes-pat-fp)" : "url(#bayes-pat-fn)"}
            stroke={frame === "positives" ? "#315b50" : "#873c28"}
            strokeWidth="1.6"
            strokeDasharray={frame === "affected" ? "4 3" : undefined}
          />
        )}

        {/* Empty state message inside detail track */}
        {activeTotal === 0 && (
          <text x={X0 + W / 2} y={detailY + detailH / 2 + 5} textAnchor="middle" className="bayes-svg-empty">
            {frame === "positives" ? "No positives" : "No affected observations"}
          </text>
        )}

        {/* In-bar numeric tags where space permits */}
        {tpDetW > 0 && tpInside && (
          <g>
            <rect x={X0 + tpDetW / 2 - 20} y={detailY + 9} width={40} height={20} rx={3} fill="#fffaf0ee" />
            <text x={X0 + tpDetW / 2} y={detailY + 24} textAnchor="middle" className="bayes-svg-count bayes-svg-red">
              {tpLabel}
            </text>
          </g>
        )}

        {secondDetW > 0 && secondInside && (
          <g>
            <rect x={X0 + tpDetW + secondDetW / 2 - 24} y={detailY + 9} width={48} height={20} rx={3} fill="#fffaf0ee" />
            <text
              x={X0 + tpDetW + secondDetW / 2}
              y={detailY + 24}
              textAnchor="middle"
              className={`bayes-svg-count ${frame === "positives" ? "bayes-svg-green" : "bayes-svg-red"}`}
            >
              {secondLabel}
            </text>
          </g>
        )}

        {[[tpDetW, tpInside, tpLabel, X0 + tpDetW / 2],
          [secondDetW, secondInside, secondLabel, X0 + tpDetW + secondDetW / 2]
        ].map(([size, inside, label, x], i) => {
          if (!size || inside) return null;
          const anchor = i ? Math.min(W - 48, Number(x) + 132) : 58;
          return <g key={i}>
            <path d={`M${x},126 L${anchor},110`} fill="none" stroke="#873c28" strokeWidth="2"/>
            <circle cx={Number(x)} cy={126} r="3" fill="#873c28"/>
            <text x={anchor} y={106} textAnchor="middle" className="bayes-locator">{label}</text>
          </g>;
        })}
        {/* Denominator bracket spanning the active joined pieces */}
        {activeDetW > 0 && (
          <g stroke="#382e27" strokeWidth="1.6" fill="none">
            <path
              d={`M ${X0} ${bracketY - 8} L ${X0} ${bracketY} L ${X0 + activeDetW} ${bracketY} L ${X0 + activeDetW} ${bracketY - 8}`}
            />
            <line x1={bracketMid} y1={bracketY} x2={bracketMid} y2={bracketY + 8} />
          </g>
        )}

        {/* Bracket summary label */}
        <text
          x={activeDetW > 0 ? Math.min(Math.max(bracketMid, 125), VB_W - 125) : X0 + W / 2}
          y={bracketY + 26}
          textAnchor="middle"
          className="bayes-svg-bracket"
        >
          {frame === "positives"
            ? `All positives: ${tpLabel} + ${secondLabel} = ${totalLabel}`
            : `All affected: ${tpLabel} + ${secondLabel} = ${totalLabel}`}
        </text>
      </svg>

      <div className="bayes-piece-key">
        <span>
          <i className="bayes-affected-pattern" aria-hidden="true" />
          <b>{tpLabel}</b> affected and positive
        </span>
        {frame === "positives" ? (
          <span>
            <i className="bayes-unaffected-pattern" aria-hidden="true" />
            <b>{secondLabel}</b> unaffected positive
          </span>
        ) : (
          <span>
            <i className="bayes-missed-pattern" aria-hidden="true" />
            <b>{secondLabel}</b> missed affected
          </span>
        )}
      </div>
    </div>
  );
}
