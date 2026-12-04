/*
 * A loader of three counter-rotating arcs and a pulsing core.
 * Adapted from "Orbit Spinner" (svg-animations/08) in Forever AI Components by
 * isas1, MIT licence: https://github.com/isas1/forever-ai-components
 *
 * Changes: CSS animations instead of SMIL (so the site's reduced-motion rule
 * stops them), colours from the track accent, no blur filter.
 */
export default function OrbitLoader({ label = "Loading the visualisation", size = 72 }: { label?: string; size?: number }) {
  return (
    <div role="status" className="grid place-items-center gap-3 py-16 text-center">
      <svg width={size} height={size} viewBox="0 0 200 200" aria-hidden="true" className="overflow-visible">
        <g fill="none" stroke="var(--color-line)">
          <circle cx="100" cy="100" r="78" />
          <circle cx="100" cy="100" r="56" />
          <circle cx="100" cy="100" r="34" />
        </g>
        <g className="orbit-spin" style={{ animationDuration: "6.2s" }}>
          <circle cx="100" cy="100" r="78" fill="none" stroke="var(--accent)" strokeWidth="3.4" strokeLinecap="round" strokeDasharray="150 340" />
        </g>
        <g className="orbit-spin" style={{ animationDuration: "3.4s", animationDirection: "reverse" }}>
          <circle cx="100" cy="100" r="56" fill="none" stroke="var(--counter)" strokeWidth="4" strokeLinecap="round" strokeDasharray="118 234" />
        </g>
        <g className="orbit-spin" style={{ animationDuration: "2s" }}>
          <circle cx="100" cy="100" r="34" fill="none" stroke="var(--accent)" strokeOpacity="0.7" strokeWidth="4.6" strokeLinecap="round" strokeDasharray="64 150" />
        </g>
        <circle cx="100" cy="100" r="5" fill="var(--color-ink)" className="orbit-pulse" />
      </svg>
      <span className="label-mono text-ink-faint">{label}</span>
    </div>
  );
}
