"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Figure } from "@/viz/kit/Lesson";
import { isStill } from "@/viz/kit/Tide";
import { fail } from "@/viz/kit/scene/able";
import { marksOf, run, type Exports, type Mark } from "@/viz/kit/scene/run";
import { brush, type Brush, type Cels } from "./brush";
import { paint } from "./gl";
import "@/viz/kit/scene/scene.css";
import "./painted.css";

export type { Mark };
/** Everything a lesson needs to draw one picture. `ink` is what its Blood program wrote, `marks` the places in it. */
export type Look = Brush & { marks: readonly Mark[]; ink: Float32Array; input: readonly number[]; time: number; phone: boolean };

/**
 * A lesson whose picture is one whole painting with living things in it. `scene` names public/tidefall/scenes/<scene>,
 * `lesson` the Blood program that moves things. `draw` lays them on the painting, far things first. The painting itself
 * never moves. Words and handles are drawn on top, at the marks.
 */
export function Painted({ scene, lesson, size, input, label, draw, children, onRest, cells }: {
  scene: string; lesson: string; size: readonly [number, number]; input: readonly number[]; label: string;
  draw: (look: Look) => void; children: (marks: readonly Mark[], moving: boolean) => ReactNode; onRest?: () => void;
  /** How many numbers the lesson's world holds. */
  cells?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [view, show] = useState<{ marks: readonly Mark[]; moving: boolean }>();
  const now = useRef({ size, input, draw, onRest }), wake = useRef(() => {});
  useLayoutEffect(() => { now.current = { size, input, draw, onRest }; });
  useEffect(() => { if (view && !view.moving) now.current.onRest?.(); }, [view]);
  const key = size[0] + "|" + input.join(" ");
  useLayoutEffect(() => wake.current(), [key]);

  useEffect(() => {
    const frame = box.current!, room = frame.closest<HTMLElement>(".ls-stage") ?? frame;
    const stop = new AbortController(), { signal } = stop, canvas = document.createElement("canvas");
    let handle = 0, last = 0, time = 0, wide = 0, visible = true, fresh = true;
    let area: readonly [number, number, number, number] = [0, 0, 1, 1];
    canvas.setAttribute("aria-hidden", "true");
    frame.prepend(canvas);
    (async () => {
      const art = paint(canvas, signal), home = `scenes/${scene}/`;
      const [module, cels] = await Promise.all([
        fetch(`/tidefall/lessons/${lesson}.wasm`, { signal, cache: "no-cache" }).then(r => r.arrayBuffer()).then(bytes => WebAssembly.instantiate(bytes, {})),
        fetch(`/tidefall/${home}cels.json`, { signal }).then(r => r.json() as Promise<Cels>),
        art.load(home + "plate"), art.load(home + "cels"),
      ]);
      if (signal.aborted) return;
      const world = run(module.instance.exports as unknown as Exports, cells), tools = brush(art, home, cels);
      const step = (ms: number) => {
        handle = 0;
        if (signal.aborted || !visible) return;
        const { size: [width], input, draw } = now.current, still = isStill(), turned = width !== wide;
        const dt = still ? 0 : last ? Math.min(.05, (ms - last) / 1000) : .016;
        if (turned || still) world.reset();
        if (fresh || turned) {
          const a = frame.getBoundingClientRect(), b = room.getBoundingClientRect(), one = width / (a.width || 1);
          Object.assign(canvas.style, { left: `${b.left - a.left}px`, top: `${b.top - a.top}px`, width: `${b.width}px`, height: `${b.height}px` });
          const dense = Math.min(2, devicePixelRatio || 1, Math.sqrt(5e6 / (b.width * b.height || 1)));
          const wanted = [Math.round(b.width * dense), Math.round(b.height * dense)];
          if (canvas.width !== wanted[0] || canvas.height !== wanted[1]) [canvas.width, canvas.height] = wanted;
          area = [(b.left - a.left) * one, (b.top - a.top) * one, b.width * one, b.height * one];
          wide = width;
        }
        time = still ? 0 : time + dt; last = ms;
        const ink = world.frame(input, dt), marks = marksOf(ink), moving = !!ink[3];
        art.begin(...area, time);
        draw({ ...tools, area, marks, ink, input, time, phone: width < 500 });
        art.flush();
        // Waves and birds go on without waking the page or judging a round again.
        if (fresh || moving) show({ marks, moving });
        fresh = moving;
        if (!still) handle = requestAnimationFrame(step);
      };
      wake.current = () => { fresh = true; if (!handle && visible) { last = 0; handle = requestAnimationFrame(step); } };
      const shape = new ResizeObserver(() => wake.current());
      shape.observe(room); shape.observe(frame);
      const sight = new IntersectionObserver(seen => { visible = !!seen.at(-1)?.isIntersecting; if (visible) wake.current(); });
      sight.observe(frame);
      signal.addEventListener("abort", () => { shape.disconnect(); sight.disconnect(); });
      matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", () => wake.current(), { signal });
      canvas.addEventListener("webglcontextlost", () => { if (!signal.aborted) fail(); }, { signal });
      wake.current();
    })().catch(error => { if (!signal.aborted) { console.error(error); fail(); } });
    return () => { stop.abort(); cancelAnimationFrame(handle); canvas.remove(); wake.current = () => {}; };
  }, [scene, lesson, cells]);

  return <div ref={box} className="scene" data-ready={view ? "true" : undefined} data-narrow={size[0] < 500 || undefined} style={{ aspectRatio: size.join(" / ") }}>
    <Figure size={size} label={label} className="tide">{view && children(view.marks, view.moving)}</Figure>
  </div>;
}
