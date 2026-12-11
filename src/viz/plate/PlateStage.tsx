"use client";

/**
 * Mounts one copperplate plate in a lesson page. The kit's `createSheet` fills
 * the stage (paper, ink, caption); the pull IS the step control — its
 * state is the lesson's state — and `sheet.hook` keeps the `window.sketch`
 * test hook alive so `shot.mjs --p=` self-checks keep working.
 *
 * The mount is the scene's engraving: it receives the sheet and the pull on
 * the host, builds its inks, and returns `{ draw, dispose }` so PlateStage's
 * frame wrapper (world transform, the pull's mark, the frame log) stays in one
 * place. Everything the scene registers runs through one scope, so
 * client-side navigation away disposes it all.
 *
 * Spaces: the pull owns 0..1 (pull.js clamps to it); the lesson owns integer
 * step indices (StageHost's contract, so scenes port cleanly). PlateStage
 * converts at its boundary — onStep listeners always receive an index,
 * setStep(n) takes an index, and the pull starts at (and follows) the lesson's
 * step. Nothing outside this file mixes the two units.
 */
import { useRouter } from "next/navigation";
import type { LessonStep } from "@/content/curriculum";
import { useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLesson } from "@/features/lesson/context";
import { PlateLegendSlot } from "@/features/lesson/lensSlot";
import type { StageHost } from "./host";
import { createScope } from "./scope.js";
import { createPull } from "./pull.js";
import { createSheet, isDebug } from "./sheet.js";
import { createControls } from "./controls/index.js";
import "./fonts.css";

type PlateSheet = Awaited<ReturnType<typeof createSheet>>;
type PlatePull = ReturnType<typeof createPull>;
type PlateControls = ReturnType<typeof createControls>;
type PlateLayout = PlateSheet["layout"];

/**
 * What the site hands a plate scene when it mounts (see PlateStage).
 *
 * Step space: `onStep` listeners always receive the lesson's step INDEX (the
 * `StageHost` contract) and `setStep(n)` takes an index — the pull itself owns
 * 0..1, and PlateStage converts between the two spaces at its boundary.
 */
export interface PlateHost extends StageHost {
  /** The kit's sheet: paper/ink/gl layers, the world layout, hook and ready. */
  readonly sheet: PlateSheet;
  /** The K1 control registry: the lesson places its own controls here. */
  readonly controls: PlateControls;
  /** The pull — the reader's hand, made on first read (a getter). Its value is the observation state. */
  readonly pull: PlatePull;
  /** The plate's caption line: write-on animation, aria-live. */
  caption(text: string): void;
  /** Where on the plate (world [x, y, w, h]) the lesson's equations are written; they shrink to fit. */
  legend(rect: readonly [number, number, number, number]): void;
  /** Where the caption line sits (world [x, y, w, h]); `align` picks the text alignment, default "center". */
  captionBox(rect: readonly [number, number, number, number], align?: "left" | "center" | "right"): void;
}

/** A plate scene: engraves the plate on the sheet. */
export interface PlateScene {
  /** (Re)build the inks for a layout; runs on mount and on orientation flips. */
  build?(layout: PlateLayout): void;
  /** Draw one frame in world units; return true while anything is still cutting. */
  draw?(ctx: CanvasRenderingContext2D, t: number, layout: PlateLayout, dt?: number): boolean;
  dispose?(): void;
}

export type PlateMount = (host: PlateHost) => void | PlateScene;

// The pull owns 0..1 (pull.js clamps); the lesson owns integer step indices.
// Convert at PlateStage's boundary — these are the only two conversions.
const toIndex = (state: number, stepCount: number) => Math.round(state * Math.max(0, stepCount - 1));
const toState = (index: number, stepCount: number) => index / Math.max(1, stepCount - 1);

const DATA = "/data/";
const SKIP_KEYS = "input, textarea, select, [contenteditable=true], dialog";

export default function PlateStage({ mount, label, description = "", steps }: { mount: PlateMount; label: string; description?: string; steps?: readonly LessonStep[] }) {
  const { step, stepCount, setStep, markReady, report, status } = useLesson();
  const setLegendSlot = useContext(PlateLegendSlot);
  const legendRef = useRef<HTMLDivElement | null>(null);
  const legendRect = useRef<readonly number[] | null>(null);
  const capRef = useRef<HTMLDivElement | null>(null);
  const capRect = useRef<readonly number[] | null>(null);
  const capAlign = useRef<"left" | "center" | "right">("center");
  const router = useRouter();
  const figureRef = useRef<HTMLElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const inkRef = useRef<HTMLCanvasElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [desc, setDesc] = useState(description);

  // Latest values for the long-lived host (the scene mounts once per `mount`).
  const live = useRef({ step, stepCount, setStep, report, onReady: markReady, router, steps });
  useLayoutEffect(() => {
    live.current = { step, stepCount, setStep, report, onReady: markReady, router, steps };
  });
  const stepListeners = useRef(new Set<(state: number) => void>());
  const sceneRef = useRef<PlateScene | null>(null);
  const sheetRef = useRef<PlateSheet | null>(null);
  const pullRef = useRef<PlatePull | null>(null);
  // The last step index the scene was told about: shared by the sheet's pull
  // handler and the step effect, so a change is announced exactly once.
  const lastIndexRef = useRef(0);

  useEffect(() => {
    const figure = figureRef.current;
    const overlay = overlayRef.current;
    const ink = inkRef.current;
    const cap = capRef.current;
    if (!figure || !overlay || !ink) return;
    const scope = createScope();
    const listeners = stepListeners.current;
    let cancelled = false;
    // The caption is the step's challenge (its prompt): one source, the lesson's.
    const applyCaption = () => {
      const text = live.current.steps?.[live.current.step]?.prompt;
      if (text && sheetRef.current) sheetRef.current.caption(text);
    };
    // The legend box follows the plate's fit; its contents shrink to the box.
    let legendKey = "";
    const placeLegend = () => {
      const el = legendRef.current, r = legendRect.current, L = sheetRef.current?.layout as unknown as { ox: number; oy: number; scale: number } | undefined;
      if (!el || !r || !L) return;
      const key = `${L.ox}|${L.oy}|${L.scale}|${r.join(",")}|${el.scrollWidth}|${el.scrollHeight}`;
      if (key === legendKey) return;
      legendKey = key;
      el.hidden = false;
      Object.assign(el.style, { left: `${L.ox + r[0] * L.scale}px`, top: `${L.oy + r[1] * L.scale}px`, width: `${r[2]}px`, height: `${r[3]}px` });
      const inner = el.firstElementChild as HTMLElement | null;
      const fit = inner ? Math.min(1, r[2] / Math.max(1, inner.scrollWidth), r[3] / Math.max(1, inner.scrollHeight)) : 1;
      el.style.transform = `scale(${L.scale * fit})`;
      el.style.width = `${r[2] / fit}px`;
      el.style.height = `${r[3] / fit}px`;
    };
    // The caption's box follows the plate's fit; without one it keeps its band.
    let capKey = "";
    const placeCaption = () => {
      const el = capRef.current, r = capRect.current, L = sheetRef.current?.layout as unknown as { ox: number; oy: number; scale: number } | undefined;
      if (!el || !r || !L) return;
      const key = `${L.ox}|${L.oy}|${L.scale}|${r.join(",")}|${capAlign.current}`;
      if (key === capKey) return;
      capKey = key;
      Object.assign(el.style, { left: `${L.ox + r[0] * L.scale}px`, top: `${L.oy + r[1] * L.scale}px`, width: `${r[2] * L.scale}px`, right: "auto", bottom: "auto", textAlign: capAlign.current });
    };
    let readyOnce = false;
    let frameErrorLogged = false;
    lastIndexRef.current = toIndex(live.current.step, live.current.stepCount);
    let disposeScene: (() => void) | undefined;
    let controls: PlateControls | undefined;
    // The ruler this host run made on first read. Kept after cleanup, so a stale
    // host answers with its own (ended) pull instead of re-cutting a fresh one.
    let runPull: PlatePull | null = null;
    const markReadyOnce = () => {
      if (readyOnce) return;
      readyOnce = true;
      figure.dataset.plateReady = "true";
      live.current.onReady?.();
    };
    let onScreen = true;
    if (typeof IntersectionObserver !== "undefined") {
      const io = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; });
      io.observe(figure);
      scope.add(() => io.disconnect());
    }
    // Scenes that wait for data still count as mounted once the stage is up.
    const safety = scope.timeout(markReadyOnce, 8000);

    const fetchOk = (name: string) => fetch(DATA + name).then((r) => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r; });

    createSheet({
      // The sheet lives inside this figure: it never takes over the page.
      host: figure,
      // The 3D burin needs the gl canvas; a 2D scene just never touches it.
      gl: true,
      // The engraving fills the screen with its own ruled border as the only frame: no
      // pressed plate mark around it, and a band kept clear below for the caption.
      alignY: 0.5,
      mark: false,
      inset: 14,
      bottom: 56,
      label,
      back: "",
      build(layout: PlateLayout) { sceneRef.current?.build?.(layout); },
      draw(ctx: CanvasRenderingContext2D, t: number, layout: PlateLayout, dt: number) {
        const _t0 = performance.now();
        let busy = false;
        // A bad frame must not kill the loop; the first error is still reported in development.
        try { busy = !!sceneRef.current?.draw?.(ctx, t, layout, dt); } catch (error) {
          if (!frameErrorLogged && isDebug()) { frameErrorLogged = true; console.error("Plate frame failed:", error); }
        }
        // The controls' marks and the pull's mark are cut last, on top of the engraving.
        controls?.draw(ctx);
        pullRef.current?.draw(ctx);
        placeLegend();
        placeCaption();
        // Frame log for shot.mjs, which prints the median/p95.
        if (isDebug()) {
          const w = window as Window & { __ft?: number[] };
          (w.__ft ||= []).push(performance.now() - _t0);
          if (w.__ft!.length > 600) w.__ft!.shift();
        }
        return busy;
      },
    }).then((sheet) => {
      if (cancelled) { sheet.stop(); return; }
      sheetRef.current = sheet;
      applyCaption();
      // The registry from K1: lessons place their own controls here, before the
      // scene mounts. Drawn and disposed by PlateStage.
      controls = createControls(sheet, overlay);
      sheet.hook({
        // The hook is the test's hand: with a ruler it moves the mark; without
        // one it drives the lesson's step directly.
        set: (p: number) => {
          const ruler = pullRef.current;
          if (ruler) ruler.set(p);
          else live.current.setStep?.(toIndex(p, live.current.stepCount));
          sheet.invalidate();
        },
        get: () => pullRef.current ? pullRef.current.value : toState(live.current.step, live.current.stepCount),
      });
      sheet.ready();

      const host: PlateHost = {
        canvas: ink,
        overlay,
        scope,
        reduced: sheet.reduced,
        data: (name) => DATA + name,
        json: (name) => scope.guard(fetchOk(name).then((r) => r.json())),
        bin: (name) => scope.guard(fetchOk(name).then((r) => r.arrayBuffer())),
        get step() { return live.current.step; },
        get stepCount() { return live.current.stepCount; },
        onStep(fn) {
          listeners.add(fn);
          scope.add(() => listeners.delete(fn));
          fn(live.current.step); // an index — the lesson's own unit
        },
        // With a ruler the mark carries the step on to the lesson; without one,
        // the host asks the lesson directly.
        setStep(n) {
          const ruler = pullRef.current;
          if (ruler) ruler.set(toState(n, live.current.stepCount));
          else live.current.setStep?.(n);
        },
        report: (status) => live.current.report?.(status),
        describe: (text) => { if (!scope.disposed) setDesc(text); },
        canvasAttrs(attrs) { for (const [k, v] of Object.entries(attrs)) ink.setAttribute(k, v); },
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
        ready: markReadyOnce,
        fail(error) {
          if (scope.disposed) return;
          // A warning, not an error: the page still reads without the scene.
          console.warn("Plate scene failed:", error);
          setFailed(true);
          markReadyOnce();
        },
        caption: (text) => { if (!scope.disposed) sheet.caption(text); },
        legend(rect) { legendRect.current = rect; legendKey = ""; sheet.invalidate(); },
        captionBox(rect, align = "center") {
          capRect.current = rect;
          capAlign.current = align;
          capKey = "";
          placeCaption();
          sheet.invalidate();
        },
        sheet,
        controls,
        // The ruler is made on first read: a lesson that never asks for host.pull
        // never gets one, and its steps come from the lesson itself.
        get pull(): PlatePull {
          if (runPull) return runPull;
          // The pull is the step control: a surveyor's mark along the foot of the
          // plate. Scenes that need another path place their own control instead.
          const ruler = createPull(sheet, {
            label,
            // A deep link lands on the lesson's step: the mark starts where the
            // lesson already is.
            init: toState(live.current.step, live.current.stepCount),
            path: (p: number) => {
              const [x0, , x1, y1] = sheet.layout.plate as unknown as [number, number, number, number];
              return [x0 + 120 + p * Math.max(240, x1 - x0 - 240), y1 - 90];
            },
            grab: 70,
            valueText: (p: number) => {
              const n = live.current.stepCount, i = toIndex(p, n), title = live.current.steps?.[i]?.title;
              return `Step ${i + 1} of ${n}${title ? `: ${title}` : ""}`;
            },
          });
          runPull = ruler;
          pullRef.current = ruler;
          // The pull drives the lesson: every state the mark passes reports it — as
          // an index, the lesson's own unit (the target, not the sprung value: the
          // step is where the reader goes).
          // Two views of one state: when the target crosses into another step the lesson
          // follows (once), then every scene listener hears the index (once).
          ruler.onChange(() => {
            const idx = toIndex(ruler.target, live.current.stepCount);
            if (idx === lastIndexRef.current) return;
            lastIndexRef.current = idx;
            if (idx !== live.current.step) live.current.setStep?.(idx);
            for (const fn of listeners) fn(idx);
          });
          return ruler;
        },
      };

      try {
        const result = mount(host);
        if (result && typeof result === "object") {
          sceneRef.current = result;
          disposeScene = result.dispose;
        }
      } catch (error) {
        host.fail(error);
      }
    }).catch((error) => {
      // createSheet itself failed (no 2D context, say): the page still reads without the plate.
      if (cancelled) return;
      console.warn("Plate sheet failed:", error);
      setFailed(true);
      markReadyOnce();
    });

    return () => {
      cancelled = true;
      scope.clearTimeout(safety);
      try { disposeScene?.(); } catch { /* ignore */ }
      controls?.dispose();
      scope.dispose();
      // The kit owns the frame loop: end the pull's spring and the sheet's
      // cycle, so an SPA-navigated-away plate page leaves nothing running.
      runPull?.dispose();
      sheetRef.current?.stop();
      sceneRef.current = null;
      sheetRef.current = null;
      pullRef.current = null;
      overlay.replaceChildren();
      legendRect.current = null;
      if (legendRef.current) legendRef.current.hidden = true;
      capRect.current = null;
      capAlign.current = "center";
      cap?.removeAttribute("style");
      delete figure.dataset.plateReady;
    };
  }, [mount, label]);

  // The lesson's step changed (Back/Next, dots): the pull is another view of the
  // same state, so move it to the matching pull state — and report the index.
  // A drag already put the pull on this step: leave it under the reader's hand.
  // Otherwise (Back/Next/dots) spring the mark there; the pull's change handler
  // then notifies the scene listeners.
  // Without a ruler the lesson's step is the only state: tell the scene listeners
  // the index directly, once.
  useEffect(() => {
    const pull = pullRef.current;
    if (pull) {
      if (toIndex(pull.target as number, live.current.stepCount) === step) return;
      pull.set(toState(step, live.current.stepCount), false);
      return;
    }
    if (step !== lastIndexRef.current) {
      lastIndexRef.current = step;
      for (const fn of stepListeners.current) fn(step);
    }
  }, [step, steps]);

  // The caption on the plate: the step's challenge; once met, a tick and what the
  // reader just saw; a note along the way stands for a few seconds, then the
  // challenge returns.
  const note = status?.notes[0];
  const met = !!status?.met;
  useEffect(() => {
    const sheet = sheetRef.current, prompt = steps?.[step]?.prompt;
    if (!sheet || !prompt) return;
    if (met) { sheet.caption(`✓ ${note ?? steps?.[step]?.observe ?? prompt}`); return; }
    if (!note) { sheet.caption(prompt); return; }
    sheet.caption(note);
    const id = window.setTimeout(() => sheetRef.current?.caption(prompt), 5000);
    return () => window.clearTimeout(id);
  }, [step, steps, note, met]);

  return (
    <figure ref={figureRef} className="plate-stage" aria-label={label}>
      <canvas data-layer="paper" aria-hidden="true" />
      <canvas data-layer="gl" aria-hidden="true" />
      <canvas data-layer="ink" ref={inkRef} tabIndex={0} aria-label={label} />
      <div data-layer="overlay" ref={overlayRef} className="plate-overlay" />
      <div data-layer="cap" className="plate-cap" aria-hidden="true" ref={capRef} />
      <div data-layer="legend" className="plate-legend" ref={(el) => { legendRef.current = el; setLegendSlot(el); }} hidden />
      <div data-layer="nogl" className="plate-nogl" hidden>
        This lesson needs WebGL 2. The explanation still describes it.
      </div>
      {failed ? <div className="plate-fallback">The explanation still describes it.</div> : null}
      <figcaption className="sr-only" aria-live="polite">{steps?.[step]?.claim ?? desc}</figcaption>
    </figure>
  );
}