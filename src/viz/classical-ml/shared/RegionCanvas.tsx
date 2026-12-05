"use client";

import { useEffect, useRef } from "react";
import { useCanvas2D } from "@/viz/kit/hooks";
import { mixRgba, readPalette, type Rgba, type VizPalette } from "@/viz/kit/tokens";

/** What a classifier says about one point of the plane. */
export interface Region {
  /** Predicted class: 0, 1 or 2. */
  c: number;
  /** How sure, from 0 (a coin toss) to 1 (certain). */
  strength: number;
}

/** Class colours used by every classical-ML scene: the track accent, its counter colour, then ink. */
export const CLASS_COLOURS = ["var(--accent)", "var(--counter)", "var(--color-ink)"] as const;
export const classColour = (c: number) => CLASS_COLOURS[c] ?? CLASS_COLOURS[2];
const paletteColour = (p: VizPalette, c: number): Rgba => [p.accent, p.counter, p.ink][c] ?? p.ink;

/**
 * Paints the decision regions of a classifier under an SVG plane. `region`
 * is evaluated on a coarse grid over [−reach, reach]² and stretched to fit;
 * redraws whenever `version` changes.
 */
export function RegionCanvas({ region, version, reach = 3, resolution = 90 }: { region: (x: number, y: number) => Region | null; version: string; reach?: number; resolution?: number }) {
  const palette = useRef<VizPalette | null>(null);
  const offscreen = useRef<HTMLCanvasElement | null>(null);

  const { canvasRef, redraw } = useCanvas2D((ctx, size) => {
    ctx.clearRect(0, 0, size.width, size.height);
    const el = canvasRef.current!;
    if (!palette.current) palette.current = readPalette(el);
    const p = palette.current;
    if (!offscreen.current) {
      offscreen.current = document.createElement("canvas");
      offscreen.current.width = resolution;
      offscreen.current.height = resolution;
    }
    const off = offscreen.current.getContext("2d")!;
    const img = off.createImageData(resolution, resolution);
    for (let j = 0; j < resolution; j++) {
      const y = reach - (2 * reach * (j + 0.5)) / resolution;
      for (let i = 0; i < resolution; i++) {
        const x = -reach + (2 * reach * (i + 0.5)) / resolution;
        const r = region(x, y);
        const colour = r ? mixRgba(p.void, paletteColour(p, r.c), 0.06 + 0.3 * r.strength) : p.void;
        const k = (j * resolution + i) * 4;
        img.data[k] = colour.r;
        img.data[k + 1] = colour.g;
        img.data[k + 2] = colour.b;
        img.data[k + 3] = 255;
      }
    }
    off.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(offscreen.current, 0, 0, size.width, size.height);
  });

  useEffect(() => {
    redraw();
  }, [redraw, version]);

  return <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" aria-hidden="true" />;
}
