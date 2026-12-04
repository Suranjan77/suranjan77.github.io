"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useCanvas2D } from "./hooks";
import { contourSegments, sampleGrid } from "./math/contour";
import { mixRgba, readPalette, rgba, type VizPalette } from "./tokens";

export interface Domain {
  x: readonly [number, number];
  y: readonly [number, number];
}

/** Maths ↔ SVG user units for a field drawn in a w × h viewBox. */
export function fieldScales(domain: Domain, w: number, h: number) {
  const kx = w / (domain.x[1] - domain.x[0]);
  const ky = h / (domain.y[1] - domain.y[0]);
  return {
    w,
    h,
    toX: (x: number) => (x - domain.x[0]) * kx,
    toY: (y: number) => h - (y - domain.y[0]) * ky,
    fromSvg: (px: number, py: number): [number, number] => [
      Math.max(domain.x[0], Math.min(domain.x[1], domain.x[0] + px / kx)),
      Math.max(domain.y[0], Math.min(domain.y[1], domain.y[0] + (h - py) / ky)),
    ],
  };
}

export interface FieldStageProps {
  f: (x: number, y: number) => number;
  domain: Domain;
  /** viewBox size; the stage keeps this aspect ratio. */
  w?: number;
  h?: number;
  /** Number of contour lines. */
  levelCount?: number;
  /** Reshapes normalised values in [0, 1] before colouring and contouring. */
  transform?: (t: number) => number;
  /** Which end of the range is drawn bright. */
  bright?: "high" | "low";
  /** Change to force a redraw when `f` changes identity for the same picture. */
  version?: unknown;
  svgRef: React.RefObject<SVGSVGElement | null>;
  label: string;
  children?: ReactNode;
}

const SAMPLES = 121;

/**
 * A scalar field as a heatmap with contour lines on a canvas, under an SVG
 * overlay in the same coordinates for handles, arrows and paths.
 */
export function FieldStage({ f, domain, w = 600, h = 600, levelCount = 14, transform = Math.sqrt, bright = "high", version, svgRef, label, children }: FieldStageProps) {
  const palette = useRef<VizPalette | null>(null);
  const offscreen = useRef<HTMLCanvasElement | null>(null);

  const { canvasRef, redraw } = useCanvas2D((ctx, size) => {
    const el = canvasRef.current!;
    if (!palette.current) palette.current = readPalette(el);
    const p = palette.current;
    const grid = sampleGrid(f, domain, SAMPLES, SAMPLES);
    let min = Infinity;
    let max = -Infinity;
    for (const v of grid.values) {
      if (v < min) min = v;
      if (v > max) max = v;
    }
    const span = max - min || 1;
    for (let k = 0; k < grid.values.length; k++) grid.values[k] = transform(Math.max(0, Math.min(1, (grid.values[k] - min) / span)));

    // Heatmap at sample resolution, smoothed up to the canvas.
    if (!offscreen.current) {
      offscreen.current = document.createElement("canvas");
      offscreen.current.width = SAMPLES;
      offscreen.current.height = SAMPLES;
    }
    const off = offscreen.current.getContext("2d")!;
    const img = off.createImageData(SAMPLES, SAMPLES);
    for (let k = 0; k < grid.values.length; k++) {
      const t = bright === "high" ? grid.values[k] : 1 - grid.values[k];
      const c = mixRgba(p.void, p.accent, 0.03 + 0.3 * t * t);
      img.data[k * 4] = c.r;
      img.data[k * 4 + 1] = c.g;
      img.data[k * 4 + 2] = c.b;
      img.data[k * 4 + 3] = 255;
    }
    off.putImageData(img, 0, 0);
    ctx.clearRect(0, 0, size.width, size.height);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(offscreen.current, 0, 0, size.width, size.height);

    // Contours.
    const sx = size.width / (SAMPLES - 1);
    const sy = size.height / (SAMPLES - 1);
    ctx.lineWidth = 1;
    for (let l = 1; l <= levelCount; l++) {
      const level = l / (levelCount + 1);
      ctx.strokeStyle = rgba(p.ink, 0.1 + 0.12 * (bright === "high" ? level : 1 - level));
      ctx.beginPath();
      for (const [x0, y0, x1, y1] of contourSegments(grid, level)) {
        ctx.moveTo(x0 * sx, y0 * sy);
        ctx.lineTo(x1 * sx, y1 * sy);
      }
      ctx.stroke();
    }
  });

  useEffect(() => {
    redraw();
    // `f` usually changes identity every render; `version` says when the picture changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [redraw, version, domain.x[0], domain.x[1], domain.y[0], domain.y[1], levelCount, bright]);

  return (
    <div className="relative w-full" style={{ aspectRatio: `${w} / ${h}` }}>
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" aria-hidden="true" />
      <svg ref={svgRef} viewBox={`0 0 ${w} ${h}`} className="absolute inset-0 block h-full w-full touch-none select-none" role="img" aria-label={label}>
        {children}
      </svg>
    </div>
  );
}
