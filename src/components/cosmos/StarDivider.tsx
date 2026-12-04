"use client";

/*
 * A section divider: a short constellation drawn by one continuous line, its
 * stars blooming as the pen passes, when it scrolls into view.
 * Adapted from "Stroke Draw-On" (svg-animations/01) in Forever AI Components by
 * isas1, MIT licence: https://github.com/isas1/forever-ai-components
 *
 * Changes: horizontal asterism, draws once when visible (no loop), CSS
 * transitions so the site's reduced-motion rule shows it complete at once.
 */
import { useEffect, useRef, useState } from "react";

const POINTS: [number, number][] = [
  [8, 22],
  [64, 12],
  [118, 26],
  [170, 8],
  [236, 20],
  [292, 30],
  [352, 14],
];

const path = POINTS.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");

export default function StarDivider({ className = "" }: { className?: string }) {
  const ref = useRef<SVGSVGElement | null>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setDrawn(true);
        observer.disconnect();
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={`flex items-center gap-4 ${className}`} aria-hidden="true">
      <span className="h-px flex-1 bg-linear-to-r from-transparent to-line-strong" />
      <svg ref={ref} viewBox="0 0 360 38" className="h-6 w-auto overflow-visible">
        <path
          d={path}
          fill="none"
          stroke="var(--accent)"
          strokeOpacity="0.55"
          strokeWidth="1"
          pathLength={1}
          strokeDasharray="1"
          strokeDashoffset={drawn ? 0 : 1}
          style={{ transition: "stroke-dashoffset 2.2s cubic-bezier(0.65,0,0.35,1)" }}
        />
        {POINTS.map(([x, y], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={i === 3 ? 3 : 2}
            fill="var(--color-ink)"
            style={{
              opacity: drawn ? 0.9 : 0,
              transition: `opacity 0.4s ease ${0.25 + (i / POINTS.length) * 1.9}s`,
            }}
          />
        ))}
      </svg>
      <span className="h-px flex-1 bg-linear-to-l from-transparent to-line-strong" />
    </div>
  );
}
