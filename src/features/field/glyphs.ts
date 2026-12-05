"use client";

/**
 * Text as particle targets: draws a phrase on an offscreen canvas and samples
 * its lit pixels, so an equation can condense out of the field. Client only.
 */

export interface GlyphOptions {
  /** CSS font-family; the phrase is drawn italic in it. */
  family: string;
  /** Cap on the drawn width in CSS pixels; the font shrinks to fit. */
  maxWidth: number;
  /** Font size in CSS pixels before fitting. */
  size?: number;
  /** Most points to return. */
  limit?: number;
}

const cache = new Map<string, Float32Array>();

/**
 * Returns (x, y) pairs in CSS pixels around the phrase's centre. Sampling is
 * on a grid finer for small text, so thin strokes stay legible.
 */
export function sampleText(text: string, { family, maxWidth, size = 44, limit = 1800 }: GlyphOptions): Float32Array {
  const key = `${text}|${family}|${Math.round(maxWidth)}|${size}|${limit}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return new Float32Array();
  let px = size;
  ctx.font = `italic 400 ${px}px ${family}`;
  const natural = ctx.measureText(text).width;
  if (natural > maxWidth) px = Math.max(14, (px * maxWidth) / natural);
  ctx.font = `italic 400 ${px}px ${family}`;
  const width = Math.ceil(ctx.measureText(text).width) + 8;
  const height = Math.ceil(px * 1.5);
  canvas.width = width;
  canvas.height = height;
  ctx.font = `italic 400 ${px}px ${family}`;
  ctx.fillStyle = "#fff";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 4, height / 2);

  const data = ctx.getImageData(0, 0, width, height).data;
  const step = px < 30 ? 1 : 2;
  const found: number[] = [];
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      if (data[(y * width + x) * 4 + 3] > 140) found.push(x - width / 2, y - height / 2);
    }
  }
  // Thin evenly to the limit, keeping the outline's spread.
  const total = found.length / 2;
  const keep = Math.min(total, limit);
  const out = new Float32Array(keep * 2);
  for (let i = 0; i < keep; i++) {
    const j = Math.floor((i * total) / keep);
    out[2 * i] = found[2 * j];
    out[2 * i + 1] = found[2 * j + 1];
  }
  cache.set(key, out);
  return out;
}
