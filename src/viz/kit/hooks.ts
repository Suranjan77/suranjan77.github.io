"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const reducedQuery = "(prefers-reduced-motion: reduce)";

function subscribeReduced(callback: () => void) {
  const media = window.matchMedia(reducedQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

/** True when the visitor asked for reduced motion. False during server render. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(reducedQuery).matches,
    () => false,
  );
}

export interface CanvasSize {
  width: number;
  height: number;
  dpr: number;
}

/**
 * A canvas that tracks its CSS size, with a backing store at devicePixelRatio
 * (capped at 2). `draw` runs after every resize and whenever `redraw` is called;
 * it gets a context already scaled to CSS pixels.
 */
export function useCanvas2D(draw: (ctx: CanvasRenderingContext2D, size: CanvasSize) => void) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef<CanvasSize>({ width: 0, height: 0, dpr: 1 });
  const drawRef = useRef(draw);
  useLayoutEffect(() => {
    drawRef.current = draw;
  });

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || sizeRef.current.width === 0) return;
    const { dpr } = sizeRef.current;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawRef.current(ctx, sizeRef.current);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = Math.max(1, Math.round(entry.contentRect.width));
      const height = Math.max(1, Math.round(entry.contentRect.height));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      sizeRef.current = { width, height, dpr };
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      redraw();
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [redraw]);

  return { canvasRef, sizeRef, redraw };
}

/**
 * requestAnimationFrame loop that pauses while the tab is hidden or the
 * element is off screen. `frame` gets the time step in seconds (capped) and
 * returns false to stop the loop. Nothing runs while `active` is false.
 */
export function useAnimationLoop(
  frame: (dt: number, time: number) => boolean | void,
  active: boolean,
  target?: React.RefObject<Element | null>,
) {
  const frameRef = useRef(frame);
  useLayoutEffect(() => {
    frameRef.current = frame;
  });
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const element = target?.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "64px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, [target]);

  useEffect(() => {
    if (!active || !visible) return;
    let raf = 0;
    let last = 0;
    let stopped = false;
    const tick = (now: number) => {
      if (stopped) return;
      if (document.hidden) {
        last = 0;
        raf = requestAnimationFrame(tick);
        return;
      }
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      if (frameRef.current(dt, now / 1000) === false) return;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
    };
  }, [active, visible]);

  return visible;
}

/** Calls `callback` at most once per `ms`, trailing; for aria-live readouts. */
export function useThrottledValue<T>(value: T, ms = 400): T {
  const [throttled, setThrottled] = useState(value);
  const lastRef = useRef(0);
  useEffect(() => {
    const now = Date.now();
    const wait = Math.max(0, ms - (now - lastRef.current));
    const id = window.setTimeout(() => {
      lastRef.current = Date.now();
      setThrottled(value);
    }, wait);
    return () => window.clearTimeout(id);
  }, [value, ms]);
  return throttled;
}

/**
 * The CSS width of an element, kept up to date. Charts drawn in SVG use it
 * to pick a narrower layout on phones, where scaling a wide viewBox down
 * would shrink every label.
 */
export function useElementWidth(ref: React.RefObject<Element | null>): number {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}
