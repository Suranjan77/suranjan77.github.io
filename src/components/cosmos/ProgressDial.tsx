/*
 * A ring that fills clockwise from twelve o'clock to show known progress.
 * Adapted from "Upload Progress" (progress-status/04) in Forever AI Components
 * by isas1, MIT licence: https://github.com/isas1/forever-ai-components
 *
 * Changes: driven by a real value instead of the tile's auto-cycling rAF loop
 * (so there is nothing to pause when the tab is hidden, and nothing moves on
 * its own under reduced motion); the two half-masks stay still and only the
 * wedges turn; colours and fonts from the site's tokens; sized from its
 * container; no file glyph, completion tick or ids.
 */
export default function ProgressDial({ value, label, width = "48%" }: { value: number; label: string; width?: string }) {
  const p = Math.max(0, Math.min(1, value));
  const pct = Math.round(p * 100);
  const deg = p * 360;
  const band = "clamp(6px, 2.4cqw, 11px)";

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className="@container relative aspect-square"
      style={{ width }}
    >
      {/* Track ring with a soft accent glow. */}
      <div className="absolute inset-0 rounded-full border-solid" style={{ borderWidth: band, borderColor: "var(--color-line)", boxShadow: "0 0 46px -6px var(--accent-dim)" }} />
      <div className="absolute inset-0 overflow-hidden rounded-full" aria-hidden="true">
        {/* Right half: a left semicircle turned 0–180° into view. */}
        <div className="absolute inset-0" style={{ clipPath: "inset(0 0 0 50%)" }}>
          <div className="absolute inset-0 rounded-full" style={{ clipPath: "inset(0 50% 0 0)", background: "var(--accent)", transform: `rotate(${Math.min(deg, 180)}deg)` }} />
        </div>
        {/* Left half: a right semicircle turned 0–180° into view after the halfway mark. */}
        <div className="absolute inset-0" style={{ clipPath: "inset(0 50% 0 0)", opacity: p > 0.5 ? 1 : 0 }}>
          <div className="absolute inset-0 rounded-full" style={{ clipPath: "inset(0 0 0 50%)", background: "var(--accent)", transform: `rotate(${Math.max(deg - 180, 0)}deg)` }} />
        </div>
      </div>
      {/* The hole that leaves a band of ring. */}
      <div className="absolute rounded-full bg-void" style={{ inset: band }} aria-hidden="true" />
      {/* Leading dot riding the head of the arc. */}
      <div className="absolute inset-0" style={{ transform: `rotate(${deg}deg)` }} aria-hidden="true">
        <div className="absolute left-1/2 top-0 -translate-x-1/2 rounded-full" style={{ width: band, height: band, background: "var(--color-ink)", boxShadow: "0 0 12px 1px var(--accent-glow)" }} />
      </div>
      <div className="absolute inset-[18%] grid place-content-center gap-1 text-center" aria-hidden="true">
        <span className="font-mono text-[clamp(18px,13cqw,40px)] leading-none tabular-nums text-ink">
          {pct}
          <span className="text-[0.45em] text-ink-faint">%</span>
        </span>
        <span className="label-mono hidden text-ink-faint @min-[110px]:block">{label}</span>
      </div>
    </div>
  );
}
