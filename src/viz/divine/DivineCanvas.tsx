"use client";

/**
 * Mounts a Divine scene (raw WebGL 2, from sketches/divine) into the page:
 * one canvas, an overlay for scene-made DOM, a caption line and a still
 * fallback. The scene's whole lifetime runs through one scope, so client-side
 * navigation away disposes every frame, listener, worker and the GL context.
 */
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { DivineHost, DivineMount } from "./host";
import { createScope } from "./kit/scope.js";

export interface DivineCanvasProps {
  mount: DivineMount;
  /** Accessible name of the figure. */
  label: string;
  /** Initial screen-reader description. */
  description?: string;
  className?: string;
  step?: number;
  stepCount?: number;
  setStep?(step: number): void;
  report?(status: { met: boolean; notes: readonly string[]; guided?: boolean }): void;
  /** Bumped each time the reader presses Show me. */
  showTick?: number;
  onReady?(): void;
  /** Shown instead of the scene when WebGL 2 is unavailable. */
  fallback?: ReactNode;
  children?: ReactNode;
}

const DATA = "/data/divine/";
const SKIP_KEYS = "input, textarea, select, [contenteditable=true], dialog";

export default function DivineCanvas({ mount, label, description = "", className = "", step = 0, stepCount = 1, setStep, report, showTick = 0, onReady, fallback, children }: DivineCanvasProps) {
  const figureRef = useRef<HTMLElement | null>(null);
  const holderRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const captionRef = useRef<HTMLDivElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [desc, setDesc] = useState(description);
  const router = useRouter();

  // Latest values for the long-lived host (the scene mounts once per `mount`).
  const live = useRef({ step, stepCount, setStep, report, onReady, router });
  useLayoutEffect(() => {
    live.current = { step, stepCount, setStep, report, onReady, router };
  });
  const stepListeners = useRef(new Set<(step: number) => void>());
  const showListeners = useRef(new Set<() => void>());

  useEffect(() => {
    const holder = holderRef.current, overlay = overlayRef.current, caption = captionRef.current, figure = figureRef.current;
    if (!holder || !overlay || !caption || !figure) return;
    // A fresh canvas per mount: a canvas whose context was released cannot get a new one.
    const canvas = document.createElement("canvas");
    canvas.className = "divine-canvas";
    canvas.tabIndex = 0;
    holder.appendChild(canvas);
    const scope = createScope();
    scope.add(() => canvas.remove());
    const listeners = stepListeners.current;
    const shows = showListeners.current;
    let onScreen = true;
    let readyOnce = false;
    if (typeof IntersectionObserver !== "undefined") {
      const io = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; });
      io.observe(figure);
      scope.add(() => io.disconnect());
    }
    const markReady = () => {
      if (readyOnce) return;
      readyOnce = true;
      figure.dataset.divineReady = "true";
      live.current.onReady?.();
    };
    const fetchOk = (name: string) => fetch(DATA + name).then((r) => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r; });

    const host: DivineHost = {
      canvas, overlay, caption, scope,
      reduced: typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches,
      data: (name) => DATA + name,
      json: (name) => scope.guard(fetchOk(name).then((r) => r.json())),
      bin: (name) => scope.guard(fetchOk(name).then((r) => r.arrayBuffer())),
      get step() { return live.current.step; },
      get stepCount() { return live.current.stepCount; },
      onStep(fn) {
        listeners.add(fn);
        scope.add(() => listeners.delete(fn));
        fn(live.current.step);
      },
      onShow(fn) {
        shows.add(fn);
        scope.add(() => shows.delete(fn));
      },
      setStep: (n) => live.current.setStep?.(n),
      report: (status) => live.current.report?.(status),
      describe: (text) => { if (!scope.disposed) setDesc(text); },
      canvasAttrs(attrs) { for (const [k, v] of Object.entries(attrs)) canvas.setAttribute(k, v); },
      onKey(fn) {
        scope.on(window, "keydown", (event: Event) => {
          const e = event as KeyboardEvent;
          if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
          const target = e.target as HTMLElement | null;
          if (target?.closest?.(SKIP_KEYS)) return;
          const inside = !!target && figure.contains(target);
          if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && !inside) return;
          fn(e);
        });
      },
      navigate: (href) => live.current.router.push(href),
      visible: () => onScreen && !document.hidden,
      ready: markReady,
      fail(error) {
        if (scope.disposed) return;
        const unsupported = (error as { unsupported?: boolean } | null)?.unsupported;
        // A warning, not an error: the page still reads without the scene.
        console.warn(unsupported ? "Divine scene unavailable:" : "Divine scene failed:", error);
        setFailed(true);
        markReady();
      },
    };

    let disposeScene: (() => void) | undefined;
    try {
      const result = mount(host);
      disposeScene = result && typeof result === "object" ? result.dispose : undefined;
    } catch (error) {
      host.fail(error);
    }
    // Scenes that wait for data still count as mounted once the stage is up.
    const safety = scope.timeout(markReady, 8000);
    return () => {
      scope.clearTimeout(safety);
      try { disposeScene?.(); } catch { /* ignore */ }
      scope.dispose();
      overlay.replaceChildren();
      caption.textContent = "";
      caption.classList.remove("on");
      delete figure.dataset.divineReady;
    };
  }, [mount]);

  useEffect(() => {
    stepListeners.current.forEach((fn) => fn(step));
  }, [step]);

  useEffect(() => {
    if (showTick > 0) showListeners.current.forEach((fn) => fn());
  }, [showTick]);

  return (
    <figure ref={figureRef} className={`divine-stage ${className}`} aria-label={label}>
      <div ref={holderRef} className="divine-holder" hidden={failed} />
      <div ref={overlayRef} className="divine-overlay" hidden={failed} />
      <div ref={captionRef} className="divine-cap" aria-live="polite" />
      {failed ? (
        <div className="divine-fallback">
          {fallback ?? <p>This scene needs WebGL 2 with float render targets. The observations and the codex still describe it.</p>}
        </div>
      ) : null}
      {children}
      <figcaption className="sr-only" aria-live="polite">
        {desc}
      </figcaption>
    </figure>
  );
}
