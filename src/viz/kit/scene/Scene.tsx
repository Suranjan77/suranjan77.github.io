"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Figure } from "../Lesson";
import { isStill } from "../Tide";
import { fail } from "./able";
import { makeLight, type Light, type View } from "./light";
import { marksOf, run, type Exports, type Mark } from "./run";
import "./scene.css";

export type { Mark };

const programs = new Map<string, Promise<WebAssembly.Module>>();
function program(name: string) {
  let made = programs.get(name);
  if (!made) {
    // the site has no versioned names for these files, so ask whether this copy is still the newest
    made = fetch(`/tidefall/lessons/${name}.wasm`, { cache: "no-cache" }).then(reply => { if (!reply.ok) throw new Error(`No lesson ${name}`); return reply.arrayBuffer(); }).then(bytes => WebAssembly.compile(bytes));
    made.catch(() => programs.delete(name));
    programs.set(name, made);
  }
  return made;
}

/**
 * A picture that Blood builds, moves and lights. `lesson` names public/tidefall/lessons/<lesson>.wasm. `input` is every number the
 * picture depends on. Children draw the words and the handles on top, at the marks that Blood gives. They are called once
 * there is something to see.
 */
export function Scene({ lesson, size, input, label, cells, children, className, onRest }: {
  lesson: string; size: readonly [number, number]; input: readonly number[]; label: string;
  /** How many numbers the lesson's world holds. */
  cells?: number;
  children: (marks: readonly Mark[], moving: boolean) => ReactNode; className?: string;
  /** Called each time the picture has come to rest. */
  onRest?: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [view, show] = useState<{ marks: readonly Mark[]; moving: boolean } | null>(null);
  const now = useRef({ size, input }), wake = useRef<() => void>(() => {});
  useLayoutEffect(() => { now.current = { size, input }; });
  const rested = useRef(onRest);
  useLayoutEffect(() => { rested.current = onRest; });
  const atRest = !!view && !view.moving;
  useEffect(() => { if (atRest) rested.current?.(); }, [atRest, view]);
  const key = size.join(" ") + "|" + input.join(" ");
  useEffect(() => { wake.current(); }, [key]);

  useEffect(() => {
    let over = false, light: Light | undefined, handle = 0, last = 0, moving = false, fresh = true, loaded = "", visible = true, late = 0, sharp = 1;
    const frame = box.current!, room = frame.closest<HTMLElement>(".ls-stage") ?? frame, paper = document.createElement("canvas");
    // a canvas cannot be used again once its context has been given back, so each run brings its own
    paper.setAttribute("aria-hidden", "true"); frame.prepend(paper);
    const stop = new AbortController();
    /** The canvas covers the whole stage, so the scene goes on to the edges of the screen while the picture stays in the middle. */
    const spread = (picture: readonly [number, number]): View => {
      const here = frame.getBoundingClientRect(), all = room.getBoundingClientRect(), one = picture[0] / (here.width || 1);
      Object.assign(paper.style, { left: `${all.left - here.left}px`, top: `${all.top - here.top}px`, width: `${all.width}px`, height: `${all.height}px` });
      return [(all.left - here.left) * one, (all.top - here.top) * one, all.width * one, all.height * one];
    };
    (async () => {
      const [module, made] = await Promise.all([program(lesson), makeLight(paper)]);
      light = made;
      if (over) { light.end(); return; }
      const world = run((await WebAssembly.instantiate(module, {})).exports as unknown as Exports, cells);
      const step = (time: number) => {
        handle = 0;
        if (over) return;
        if (light!.lost()) { fail(); return; }
        const gap = last ? (time - last) / 1000 : .016, dt = Math.min(.034, gap); last = time;
        // a slow machine gets a coarser picture, so that it can still follow the hand
        if (gap > .05 && sharp > .3) { if ((late += gap) > .4) { sharp *= gap > .12 ? .5 : .75; late = 0; fresh = true; } } else late = 0;
        const { size: picture, input: values } = now.current, shape = picture.join(" ");
        const narrowed = !!loaded && loaded !== shape;
        if (fresh || moving) {
          if (narrowed) world.reset();
          const view = spread(picture), told = [...values, ...view];
          let ink = world.frame(told, dt);
          if (isStill()) for (let i = 0; i < 1200 && ink[3]; i++) ink = world.frame(told, .016);
          moving = !!ink[3]; fresh = false; loaded = shape;
          const wide = room.clientWidth, high = room.clientHeight, dense = Math.min(2, devicePixelRatio || 1, Math.sqrt(4.5e6 / (wide * high || 1))) * sharp;
          light!.resize(Math.round(wide * dense), Math.round(high * dense));
          light!.load(ink, view);
          show({ marks: marksOf(ink), moving });
        }
        const more = light!.draw(!moving, sharp < 1 ? 10 : 40);
        if ((more || moving) && visible) handle = requestAnimationFrame(step);
      };
      const start = () => { if (!handle && !over && visible) { last = 0; handle = requestAnimationFrame(step); } };
      wake.current = () => { fresh = true; if (!handle) start(); };
      const shape = new ResizeObserver(() => wake.current()); shape.observe(frame); if (room !== frame) shape.observe(room);
      const sight = new IntersectionObserver(entries => { visible = entries.at(-1)!.isIntersecting; start(); }, { rootMargin: "200px" });
      sight.observe(frame); stop.signal.addEventListener("abort", () => { sight.disconnect(); shape.disconnect(); });
      paper.addEventListener("webglcontextlost", () => { if (!over) fail(); }, { signal: stop.signal });
      wake.current();
    })().catch(error => { if (!over) { console.error(error); fail(); } });
    return () => { over = true; wake.current = () => {}; cancelAnimationFrame(handle); stop.abort(); light?.end(); paper.remove(); };
  }, [lesson, cells]);

  return <div ref={box} className={"scene" + (className ? " " + className : "")} data-ready={view ? "true" : undefined} style={{ aspectRatio: `${size[0]} / ${size[1]}` }} data-narrow={size[0] < 500 || undefined}>
    <Figure size={size} label={label} className="tide">{view && children(view.marks, view.moving)}</Figure>
  </div>;
}
