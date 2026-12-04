"use client";

import { useCallback, useRef, type ReactNode } from "react";

/** Converts pointer client coordinates into the SVG's user (viewBox) space. */
export function useSvgPoint(svgRef: React.RefObject<SVGSVGElement | null>) {
  return useCallback(
    (clientX: number, clientY: number): [number, number] | null => {
      const svg = svgRef.current;
      const matrix = svg?.getScreenCTM();
      if (!svg || !matrix) return null;
      const point = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
      return [point.x, point.y];
    },
    [svgRef],
  );
}

export interface HandleProps {
  /** Position in SVG user units. */
  x: number;
  y: number;
  svgRef: React.RefObject<SVGSVGElement | null>;
  /** Receives the new position in SVG user units. */
  onMove(x: number, y: number): void;
  label: string;
  valueText: string;
  /** Keyboard step in user units (Shift moves ten times as far). */
  keyStep?: number;
  /** Visible radius; the hit area is larger. */
  r?: number;
  colour?: string;
  /** Restrict dragging to one axis. */
  axis?: "x" | "y" | "both";
  children?: ReactNode;
}

/**
 * A draggable point that also works from the keyboard: focus it and use the
 * arrow keys. The hit area is at least 44px wide on touch screens.
 */
export function Handle({
  x,
  y,
  svgRef,
  onMove,
  label,
  valueText,
  keyStep = 4,
  r = 9,
  colour = "var(--accent)",
  axis = "both",
  children,
}: HandleProps) {
  const toSvg = useSvgPoint(svgRef);
  const dragging = useRef(false);

  const move = (clientX: number, clientY: number) => {
    const point = toSvg(clientX, clientY);
    if (!point) return;
    onMove(axis === "y" ? x : point[0], axis === "x" ? y : point[1]);
  };

  return (
    <g
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuetext={valueText}
      className="group cursor-grab touch-none outline-none active:cursor-grabbing"
      onPointerDown={(event) => {
        event.preventDefault();
        (event.currentTarget as Element).setPointerCapture(event.pointerId);
        dragging.current = true;
        (event.currentTarget as SVGGElement).focus({ preventScroll: true });
      }}
      onPointerMove={(event) => {
        if (dragging.current) move(event.clientX, event.clientY);
      }}
      onPointerUp={(event) => {
        dragging.current = false;
        (event.currentTarget as Element).releasePointerCapture(event.pointerId);
      }}
      onPointerCancel={() => {
        dragging.current = false;
      }}
      onKeyDown={(event) => {
        const step = keyStep * (event.shiftKey ? 10 : 1);
        let dx = 0;
        let dy = 0;
        if (event.key === "ArrowLeft") dx = -step;
        else if (event.key === "ArrowRight") dx = step;
        else if (event.key === "ArrowUp") dy = -step;
        else if (event.key === "ArrowDown") dy = step;
        else return;
        event.preventDefault();
        event.stopPropagation();
        if (axis === "x") dy = 0;
        if (axis === "y") dx = 0;
        onMove(x + dx, y + dy);
      }}
    >
      <circle cx={x} cy={y} r={Math.max(22, r * 2.4)} fill="transparent" />
      <circle
        cx={x}
        cy={y}
        r={r + 6}
        fill="none"
        stroke={colour}
        strokeOpacity={0}
        strokeWidth={2}
        className="transition-[stroke-opacity] group-hover:[stroke-opacity:0.35] group-focus-visible:[stroke-opacity:1]"
      />
      <circle cx={x} cy={y} r={r} fill={colour} stroke="var(--color-void)" strokeWidth={2} />
      {children}
    </g>
  );
}

/** Arrowhead markers. Use markerEnd={`url(#${id})`} on a line. */
export function ArrowMarker({ id, colour }: { id: string; colour: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" fill={colour} />
    </marker>
  );
}
