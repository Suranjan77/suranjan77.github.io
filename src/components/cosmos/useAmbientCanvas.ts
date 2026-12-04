"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { readPalette, type VizPalette } from "@/viz/kit/tokens";

export interface AmbientFrame {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  /** Seconds since the previous frame (capped). 0 on a static frame. */
  dt: number;
  /** Seconds since the animation started. */
  time: number;
  palette: VizPalette;
  /** True when drawing a single frame for reduced motion. */
  still: boolean;
}

/**
 * Shared plumbing for the decorative canvases ported from Forever AI
 * Components (MIT): DPR-aware sizing, resize, pause while hidden or off
 * screen, a single still frame under prefers-reduced-motion, colours read
 * from the site's tokens, and full cleanup.
 *
 * `setup` runs on mount and whenever the canvas resizes; `draw` runs each frame.
 */
export function useAmbientCanvas(
  setup: (size: { width: number; height: number }) => void,
  draw: (frame: AmbientFrame) => void,
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const setupRef = useRef(setup);
  const drawRef = useRef(draw);
  useLayoutEffect(() => {
    setupRef.current = setup;
    drawRef.current = draw;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let palette = readPalette(canvas);
    let width = 0;
    let height = 0;
    let raf = 0;
    let last = 0;
    let time = 0;
    let onScreen = true;

    const paint = (dt: number, still: boolean) => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawRef.current({ ctx, width, height, dt, time, palette, still });
    };

    const tick = (now: number) => {
      raf = 0;
      if (media.matches || document.hidden || !onScreen) {
        last = 0;
        return;
      }
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      time += dt;
      paint(dt, false);
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (media.matches) {
        paint(0, true);
        return;
      }
      if (!raf && !document.hidden && onScreen) raf = requestAnimationFrame(tick);
    };

    const resize = new ResizeObserver(([entry]) => {
      width = Math.max(1, Math.round(entry.contentRect.width));
      height = Math.max(1, Math.round(entry.contentRect.height));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      palette = readPalette(canvas);
      setupRef.current({ width, height });
      paint(0, media.matches);
      start();
    });
    resize.observe(canvas);

    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) start();
    });
    visibility.observe(canvas);

    const onVisibility = () => {
      if (!document.hidden) start();
    };
    const onMotionChange = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      start();
    };
    document.addEventListener("visibilitychange", onVisibility);
    media.addEventListener("change", onMotionChange);

    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      visibility.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      media.removeEventListener("change", onMotionChange);
    };
  }, []);

  return canvasRef;
}
