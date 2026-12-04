"use client";

/*
 * A card whose surface is lit by a soft spotlight that follows the pointer,
 * revealing a faint grid underneath.
 * Adapted from "Spotlight Hover" (cards/04) in Forever AI Components by
 * isas1, MIT licence: https://github.com/isas1/forever-ai-components
 *
 * Changes: the light is the track accent; no idle wandering animation (the
 * spotlight rests until the pointer arrives); renders as a link.
 */
import Link from "next/link";
import type { ReactNode } from "react";

export default function SpotlightCard({
  href,
  children,
  className = "",
  track,
  dim = false,
  ariaLabel,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  track?: string;
  dim?: boolean;
  ariaLabel?: string;
}) {
  return (
    <Link
      href={href}
      data-track={track}
      aria-label={ariaLabel}
      className={`spotlight-card group relative isolate block overflow-hidden rounded-card hairline bg-surface/70 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-accent-dim focus-visible:border-accent ${
        dim ? "opacity-80" : ""
      } ${className}`}
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
        event.currentTarget.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
      }}
    >
      <span aria-hidden="true" className="spotlight-card__light" />
      <span aria-hidden="true" className="spotlight-card__grid" />
      <span className="relative z-10 block">{children}</span>
    </Link>
  );
}
