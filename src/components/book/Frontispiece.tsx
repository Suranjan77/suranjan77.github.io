"use client";

import { useEffect } from "react";
import { useView } from "@/viz/kit/useView";

// Both coordinates have mean zero. The least-squares line passes through the origin.
const points = [-3.1, -4, -1, -3, -.5, -1.5, 1, -.5, 2, 1, 3.5, 2, 4.1]
  .map((y, i) => ({ x: i - 6, y }));
const best = points.reduce((sum, p) => sum + p.x * p.y, 0) / points.reduce((sum, p) => sum + p.x ** 2, 0);
const start = .2;
const snap = (value: number) => Math.max(-16, Math.min(16, Math.round(value * 20))) / 20;
const px = (x: number) => 300 + 40 * x;
const py = (y: number) => 152 - 24 * y;
const handleX = 6.7;

function readLine(params: URLSearchParams) {
  const value = Number(params.get("slope") || start);
  return { slope: Number.isFinite(value) ? snap(value) : start };
}

export default function Frontispiece() {
  const [{ slope }, change] = useView(readLine);
  const error = points.reduce((sum, p) => sum + (p.y - slope * p.x) ** 2, 0) / points.length;
  const fitted = slope === snap(best);
  useEffect(() => {
    if (fitted) window.dispatchEvent(new Event("notebook:fit"));
  }, [fitted]);
  return (
    <figure className="bk-frontis">
      <figcaption>
        <span>Predicting a value</span>
        <span className="bk-figure-number">Regression</span>
      </figcaption>
      <svg viewBox="0 0 600 304" role="img" aria-label={`Thirteen points trend upwards. The green line predicts y = ${slope} times x. Dashed distances show each prediction error.`}>
        <defs>
          <pattern id="notebook-dots" width="20" height="24" x="0" y="8" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r="1.2" fill="#998a73" opacity=".45" />
          </pattern>
        </defs>
        <rect width="600" height="304" fill="url(#notebook-dots)" />
        <path d="M16 152H586l-7 -4m7 4-7 4 M300 291V12l-4 7m4-7 4 7" fill="none" stroke="#867666" strokeWidth="1.3" />
        <g fontStyle="italic" fontSize="20" fill="#624f3f">
          <text x="585" y="177">x</text><text x="312" y="22">y</text>
        </g>
        {points.map(({ x, y }) => (
          <path key={x} d={`M${px(x)} ${py(y)} V${py(slope * x)}`} stroke="#a44326" strokeWidth="2" strokeDasharray="4 4" />
        ))}
        <line className="bk-prediction" x1={px(-handleX)} y1={py(-handleX * slope)} x2={px(handleX)} y2={py(handleX * slope)} stroke="#28584e" strokeWidth="4" />
        {points.map(({ x, y }) => (
          <g key={x} className="bk-sample" data-x={x} data-y={y} transform={`translate(${px(x)} ${py(y)})`}>
            <circle r="10" fill="#c06033" opacity=".18" />
            <circle r="5.8" fill="#bb552f" stroke="#73321e" strokeWidth="1.5" />
          </g>
        ))}
        <g className="bk-fit-handle" transform={`translate(${px(handleX)} ${py(handleX * slope)})`}>
          <circle r="12" stroke="#28584e" strokeWidth="3" fill="#fff9ed" />
          <circle r="5" fill="#28584e" />
          <circle r="26" fill="transparent" style={{ cursor: "ns-resize", touchAction: "none" }}
            onPointerDown={event => event.currentTarget.setPointerCapture(event.pointerId)}
            onPointerMove={event => {
              const node = event.currentTarget;
              if (!node.hasPointerCapture(event.pointerId)) return;
              const bounds = node.ownerSVGElement!.getBoundingClientRect();
              const y = (event.clientY - bounds.top) * 304 / bounds.height;
              change({ slope: snap((152 - y) / (24 * handleX)) });
            }}
          />
        </g>
      </svg>
      <div className="bk-fit-controls">
        <label>Tilt the line
          <input type="range" min="-0.8" max="0.8" step="0.05" value={slope}
            aria-valuetext={`Slope ${slope}`} onChange={event => change({ slope: event.target.valueAsNumber })} />
        </label>
        <button type="button" className="bk-btn" onClick={() => change({ slope: fitted ? start : snap(best) })}>
          {fitted ? "Reset" : "Best fit"}
        </button>
      </div>
      <output className="bk-fit-result">
        <span>y = {slope.toFixed(2)}x</span>
        <span>Mean squared error <strong>{error.toFixed(2)}</strong></span>
      </output>
      <p>{fitted ? "This tilt gives the smallest average squared gap for a line through the centre. Some predictions still miss." : "Each dashed gap is a prediction error. A smaller mean squared error means the line fits the dots more closely."}</p>
    </figure>
  );
}
