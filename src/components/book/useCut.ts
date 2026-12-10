"use client";

import { useEffect, type RefObject } from "react";

export interface Cut {
  duration: number;
  draw: (ctx: CanvasRenderingContext2D, t: number) => void;
}

/**
 * Engraves a figure into a canvas: loads the engraving (lazily, so the
 * engine never weighs on the first paint), waits until the canvas is on
 * screen, then cuts it line by line in `cut.duration` seconds. With reduced
 * motion the finished figure appears at once. `world` is the figure's
 * coordinate width; the canvas keeps its CSS aspect ratio.
 */
export function useCut(canvas: RefObject<HTMLCanvasElement | null>, load: () => Promise<Cut>, world: number, deps: readonly unknown[] = []) {
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let cut: Cut | null = null;
    let raf = 0;
    let t0 = -1;
    let started = false;
    let finished = false;
    let cancelled = false;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const fit = () => {
      const css = el.getBoundingClientRect();
      const dpr = Math.max(2, Math.min(3, window.devicePixelRatio || 1));
      el.width = Math.round(css.width * dpr);
      el.height = Math.round(css.height * dpr);
      const ctx = el.getContext("2d");
      if (!ctx) return null;
      const s = el.width / world;
      ctx.setTransform(s, 0, 0, s, 0, 0);
      return ctx;
    };

    const frame = (now: number) => {
      if (!cut) return;
      if (t0 < 0) t0 = now;
      const t = (now - t0) / 1000;
      const ctx = el.getContext("2d");
      if (!ctx) return;
      cut.draw(ctx, t);
      if (t < cut.duration) raf = requestAnimationFrame(frame);
      else {
        finished = true;
        el.dataset.cut = "done";
      }
    };

    const start = () => {
      if (started || !cut) return;
      started = true;
      const ctx = fit();
      if (!ctx) return;
      if (still) {
        cut.draw(ctx, Infinity);
        finished = true;
        el.dataset.cut = "done";
      } else raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          io.disconnect();
          start();
        }
      },
      { threshold: 0.25 },
    );

    const ro = new ResizeObserver(() => {
      if (!finished || !cut) return;
      const ctx = fit();
      if (ctx) cut.draw(ctx, Infinity);
    });

    const fonts = document.fonts?.ready ?? Promise.resolve();
    Promise.all([load(), fonts])
      .then(([c]) => {
        if (cancelled) return;
        cut = c;
        io.observe(el);
        ro.observe(el);
      })
      .catch((error: unknown) => console.error("The engraving could not be cut:", error));

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
