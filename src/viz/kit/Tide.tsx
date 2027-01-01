"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Figure } from "./Lesson";
import { isAble } from "./scene/able";
import "./tide.css";

/**
 * What the Tidefall figures share. A lesson keeps one experiment. In Tidefall its picture and its gestures come from
 * `Tidefall.tsx`, beside the Explorer, with a composition of its own. Nothing here knows about any lesson.
 */

function onMode(refresh: () => void) {
  window.addEventListener("tidefall", refresh);
  return () => window.removeEventListener("tidefall", refresh);
}
const tidefall = () => document.documentElement.hasAttribute("data-tidefall") && isAble();

/** True in Tidefall. False on the server, in Notebook and in embeds. Call it below the experiment state, never above. */
export function useTidefall(): boolean {
  return useSyncExternalStore(onMode, tidefall, () => false);
}

const stillness = "(prefers-reduced-motion: reduce)";
export const isStill = () => typeof matchMedia === "undefined" || matchMedia(stillness).matches;

/**
 * Numbers that travel to their new values after a press. Pass `direct` while a hand is on the picture, so that it
 * follows the pointer exactly. A change in how many numbers there are, or reduced motion, goes straight to the end.
 */
export function useGlide(target: readonly number[], { ms = 620, direct = false }: { ms?: number; direct?: boolean } = {}): readonly number[] {
  const [shown, show] = useState(target);
  const at = useRef(target);
  const key = target.join(" ");
  useEffect(() => {
    const to = key === "" ? [] : key.split(" ").map(Number), from = at.current;
    const put = (next: readonly number[]) => { at.current = next; show(next); };
    let frame = 0;
    if (direct || from.length !== to.length || isStill()) { frame = requestAnimationFrame(() => put(to)); return () => cancelAnimationFrame(frame); }
    if (from.every((n, i) => n === to[i])) return;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / ms)), eased = t * t * (3 - 2 * t);
      put(t === 1 ? to : to.map((n, i) => from[i] + (n - from[i]) * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [key, ms, direct]);
  return direct || shown.length !== target.length ? target : shown;
}

/** Painted surfaces, for `fill={grain.oak}`. Lay a flat colour underneath: a painting may fail to load. */
const surfaces = { oak: 64, parchment: 65, grass: 66, earth: 67, water: 68, ceramic: 69, brick: 70, walnut: 71 } as const;
export type Surface = keyof typeof surfaces;
export const grain = Object.fromEntries(Object.keys(surfaces).map(name => [name, `url(#tide-${name})`])) as Record<Surface, string>;

/** The picture in Tidefall. `size` is as for Figure. Name only the surfaces this picture uses. */
export function Tide({ size, label, use = [], children, className }: {
  size: readonly [number, number]; label: string; use?: readonly Surface[]; children: ReactNode; className?: string;
}) {
  const tile = size[0] < 500 ? 150 : 320;
  return <Figure size={size} label={label} className={"tide" + (className ? " " + className : "")}>
    <defs>{use.map(name => <pattern key={name} id={`tide-${name}`} patternUnits="userSpaceOnUse" width={tile} height={tile}>
      <image href={`/tidefall/paint/${surfaces[name]}.webp`} width={tile} height={tile} preserveAspectRatio="none" />
    </pattern>)}</defs>
    {children}
  </Figure>;
}

/** One painted object, centred on (x, y). It decorates a shape that already works without it. */
export function Art({ id, x = 0, y = 0, w, h = w, turn = 0, opacity }: { id: number; x?: number; y?: number; w: number; h?: number; turn?: number; opacity?: number }) {
  return <image href={`/tidefall/paint/${id}.webp`} x={-w / 2} y={-h / 2} width={w} height={h} opacity={opacity} aria-hidden="true"
    pointerEvents="none" transform={`translate(${x} ${y})${turn ? ` rotate(${turn})` : ""}`} />;
}
