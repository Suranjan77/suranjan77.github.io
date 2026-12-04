"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Lights up a star's full prerequisite chain while it is hovered or focused,
 * by toggling classes on the server-rendered SVG. Shows the lesson's name in
 * a caption below the chart.
 */
export default function StarChartHighlighter({
  prerequisites,
  titles,
}: {
  prerequisites: Record<string, string[]>;
  titles: Record<string, string>;
}) {
  const anchor = useRef<HTMLParagraphElement | null>(null);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const root = anchor.current?.closest(".star-chart");
    if (!root) return;

    const chainOf = (slug: string) => {
      const seen = new Set<string>([slug]);
      const stack = [...(prerequisites[slug] ?? [])];
      while (stack.length) {
        const next = stack.pop()!;
        if (seen.has(next)) continue;
        seen.add(next);
        stack.push(...(prerequisites[next] ?? []));
      }
      return seen;
    };

    const apply = (slug: string | null) => {
      setActive(slug);
      const chain = slug ? chainOf(slug) : null;
      root.classList.toggle("is-tracing", Boolean(chain));
      root.querySelectorAll<SVGElement>("[data-star]").forEach((el) => {
        el.classList.toggle("is-lit", Boolean(chain?.has(el.dataset.star!)));
      });
      root.querySelectorAll<SVGElement>("line[data-from]").forEach((el) => {
        el.classList.toggle("is-lit", Boolean(chain?.has(el.dataset.to!) && chain.has(el.dataset.from!)));
      });
    };

    const enter = (event: Event) => {
      const star = (event.target as Element).closest<SVGElement>("[data-star]");
      if (star) apply(star.dataset.star!);
    };
    const leave = (event: Event) => {
      const star = (event.target as Element).closest("[data-star]");
      if (star) apply(null);
    };

    root.addEventListener("pointerover", enter);
    root.addEventListener("pointerout", leave);
    root.addEventListener("focusin", enter);
    root.addEventListener("focusout", leave);
    return () => {
      root.removeEventListener("pointerover", enter);
      root.removeEventListener("pointerout", leave);
      root.removeEventListener("focusin", enter);
      root.removeEventListener("focusout", leave);
    };
  }, [prerequisites]);

  const count = active ? countChain(active, prerequisites) : 0;

  return (
    <p ref={anchor} className="mt-4 min-h-6 text-center text-sm text-ink-muted" aria-live="polite">
      {active ? (
        <>
          <span className="text-ink">{titles[active]}</span>
          {count > 0 ? ` builds on ${count} earlier lesson${count === 1 ? "" : "s"}, traced in light.` : " starts from scratch."}
        </>
      ) : (
        "Hover or focus a star to trace what it builds on."
      )}
    </p>
  );
}

function countChain(slug: string, prerequisites: Record<string, string[]>) {
  const seen = new Set<string>();
  const stack = [...(prerequisites[slug] ?? [])];
  while (stack.length) {
    const next = stack.pop()!;
    if (seen.has(next)) continue;
    seen.add(next);
    stack.push(...(prerequisites[next] ?? []));
  }
  return seen.size;
}
