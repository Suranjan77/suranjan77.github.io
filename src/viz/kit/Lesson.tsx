"use client";

import { useRef, useSyncExternalStore, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Ask, type Tip } from "./Tips";
import type { Game } from "./scene/Game";
import { useHydrated } from "./urlStore";
import "./lesson.css";

export { Choices, Range, useExperiment } from "./experiment";

/**
 * The parts every lesson shares: a ready mark for tests and embeds, one line that says what to do, Reset and
 * the working. It has no opinion about where the picture or the controls go. Each lesson composes its own.
 */
export function Lesson({ ask, reset, className, children, working, tips, game }: {
  /** What to do first, in one sentence. */
  ask: ReactNode; reset: () => void; className?: string; children: ReactNode; working: ReactNode;
  /** Words for the tips when this picture differs from the one they were written for. Same order and same number of tips. */
  tips?: readonly Tip[];
  /** The rounds to play in the picture. The lesson then fills the screen. */
  game?: Game;
}) {
  const hydrated = useHydrated();
  const line = <Ask reset={game?.again ?? reset} steps={tips} before={game?.lanterns} after={game?.buttons} playing={game?.at != null} onShow={game?.leave}>{game?.words ?? ask}</Ask>;
  return (
    <div className={"ls" + (className ? " " + className : "")} data-scene-ready={hydrated ? "true" : undefined}>
      {game ? <div className="ls-stage">{line}{children}</div> : <>{line}{children}</>}
      <details className="nb-working">
        <summary>See the working</summary>
        <div className="nb-stack">{working}</div>
      </details>
    </div>
  );
}

/** What just happened, in everyday words. Put it directly under the picture. */
export function Says({ children }: { children: ReactNode }) {
  return <div className="ls-says" role="status" aria-atomic="true">{children}</div>;
}

/** Controls that are not needed for the main idea. */
export function More({ label = "More to change", children }: { label?: string; children: ReactNode }) {
  return <details className="ls-more"><summary>{label}</summary><div className="ls-more-body">{children}</div></details>;
}

const phone = "(max-width: 700px)";
function onPhoneChange(refresh: () => void) {
  if (typeof matchMedia === "undefined") return () => {};
  const media = matchMedia(phone);
  media.addEventListener("change", refresh);
  return () => media.removeEventListener("change", refresh);
}

/**
 * True on a narrow screen. Draw a picture 1000 units wide for a desktop and 360 for a phone, so that text keeps
 * its size: 19 units and 14 units (the defaults for text inside .ls-figure).
 */
export function useNarrow(): boolean {
  return useSyncExternalStore(onPhoneChange, () => typeof matchMedia !== "undefined" && matchMedia(phone).matches, () => false);
}

/** The picture. `size` is the viewBox: [1000, height] on a desktop, [360, height] on a phone. */
export function Figure({ size, label, children, className }: {
  size: readonly [number, number]; label: string; children: ReactNode; className?: string;
}) {
  return (
    <svg viewBox={`0 0 ${size[0]} ${size[1]}`} role="group" aria-label={label}
      className={"ls-figure" + (className ? " " + className : "")} data-narrow={size[0] < 500 || undefined}>
      {children}
    </svg>
  );
}

export type Point = { x: number; y: number };

/** Where the pointer is, in the units of the picture. */
export function pointIn(svg: SVGSVGElement, event: { clientX: number; clientY: number }): Point | null {
  const matrix = svg.getScreenCTM()?.inverse();
  if (!matrix) return null;
  const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix);
  return { x, y };
}

const arrows: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1],
};

/**
 * Something in the picture that can be dragged or moved with the arrow keys. Up and right are positive steps.
 * Shift makes a step ten times larger. Children are drawn at (x, y). Use it at the top level of a Figure.
 */
export function Handle({ x, y, label, text, now = 0, min, max, hit, onDrag, onStep, onPress, children, axis = "both" }: {
  x: number; y: number;
  /** The name of the thing, and its present value in words. */
  label: string; text: string; now?: number; min?: number; max?: number;
  /** Radius that reacts to a finger. The default is 26 on a desktop picture and 23 on a phone. */
  hit?: number;
  onDrag: (to: Point) => void;
  onStep: (dx: number, dy: number) => void;
  /** Enter, Space or a tap without a drag. */
  onPress?: () => void;
  children?: ReactNode; axis?: "x" | "y" | "both";
}) {
  const grip = useRef<{ dx: number; dy: number; moved: boolean } | null>(null);
  const narrow = useNarrow();
  function down(event: PointerEvent<SVGGElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    const at = pointIn(event.currentTarget.ownerSVGElement!, event);
    if (!at) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    grip.current = { dx: at.x - x, dy: at.y - y, moved: false };
  }
  function move(event: PointerEvent<SVGGElement>) {
    const held = grip.current;
    if (!held || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const at = pointIn(event.currentTarget.ownerSVGElement!, event);
    if (!at) return;
    if (!held.moved && Math.hypot(at.x - held.dx - x, at.y - held.dy - y) < 3) return;
    held.moved = true;
    onDrag({ x: at.x - held.dx, y: at.y - held.dy });
  }
  function up() {
    if (grip.current && !grip.current.moved) onPress?.();
    grip.current = null;
  }
  function key(event: KeyboardEvent<SVGGElement>) {
    if (onPress && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); onPress(); return; }
    const step = arrows[event.key];
    if (!step) return;
    event.preventDefault();
    const size = event.shiftKey ? 10 : 1;
    // With one axis, either pair of arrow keys works.
    const along = (step[0] + step[1]) * size;
    if (axis === "x") onStep(along, 0);
    else if (axis === "y") onStep(0, along);
    else onStep(step[0] * size, step[1] * size);
  }
  return (
    <g className="ls-handle" data-axis={axis} role="slider" tabIndex={0} aria-label={label} aria-valuetext={text}
      aria-valuenow={now} aria-valuemin={min} aria-valuemax={max} aria-orientation={axis === "y" ? "vertical" : undefined}
      transform={`translate(${x} ${y})`} onPointerDown={down} onPointerMove={move} onPointerUp={up}
      onPointerCancel={() => { grip.current = null; }} onKeyDown={key}>
      <circle className="ls-hit" r={hit ?? (narrow ? 23 : 26)} />
      {children}
    </g>
  );
}

/** Something in the picture that can be pressed. Children are drawn at (x, y). */
export function Press({ x = 0, y = 0, label, pressed, onPress, children }: {
  x?: number; y?: number; label: string; pressed?: boolean; onPress: () => void; children: ReactNode;
}) {
  return (
    <g className="ls-press" role="button" tabIndex={0} aria-label={label} aria-pressed={pressed}
      transform={x || y ? `translate(${x} ${y})` : undefined} onClick={onPress}
      onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onPress(); } }}>
      {children}
    </g>
  );
}
