import type { GlyphKind } from "@/content/curriculum";

/**
 * One small mark per track, drawn in the track accent (currentColor).
 * bell: a density; basis: two basis vectors and a warped cell; tangent: a curve
 * and its tangent; margin: two classes and a separating band; layers: a small
 * network; noise: scattered dots resolving to one; tokens: a row of boxes;
 * swarm: particles converging.
 */
export default function TrackGlyph({ kind, size = 40, className = "" }: { kind: GlyphKind; size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      width={size}
      height={size}
      aria-hidden="true"
      className={`text-accent ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {glyphs[kind]}
    </svg>
  );
}

const dot = (x: number, y: number, r = 1.8, opacity = 1) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="currentColor" stroke="none" opacity={opacity} />;

const glyphs: Record<GlyphKind, React.ReactNode> = {
  bell: (
    <>
      <path d="M4 32 C12 32 14 8 20 8 C26 8 28 32 36 32" />
      <path d="M14 32 L14 20 M20 32 L20 9 M26 32 L26 20" strokeOpacity="0.4" />
      <path d="M4 34 H36" strokeOpacity="0.5" />
    </>
  ),
  basis: (
    <>
      <path d="M8 32 L30 26 L36 6 L14 12 Z" strokeOpacity="0.45" />
      <path d="M8 32 L30 26" />
      <path d="M8 32 L14 12" />
      {dot(30, 26)}
      {dot(14, 12)}
    </>
  ),
  tangent: (
    <>
      <path d="M4 30 C12 30 16 10 24 10 C30 10 32 18 36 22" />
      <path d="M6 22 L34 4" strokeOpacity="0.55" />
      {dot(19.5, 13.2, 2.4)}
    </>
  ),
  margin: (
    <>
      <path d="M8 34 L32 6" />
      <path d="M2 28 L26 0" strokeOpacity="0.35" strokeDasharray="2 3" />
      <path d="M14 40 L38 12" strokeOpacity="0.35" strokeDasharray="2 3" />
      {dot(8, 12)}
      {dot(14, 6)}
      {dot(6, 20)}
      <circle cx="30" cy="30" r="1.9" />
      <circle cx="34" cy="22" r="1.9" />
      <circle cx="24" cy="34" r="1.9" />
    </>
  ),
  layers: (
    <>
      <path d="M8 10 L20 8 L32 20 M8 10 L20 20 L32 20 M8 30 L20 20 M8 30 L20 32 L32 20 M8 10 L20 32 M8 30 L20 8" strokeOpacity="0.45" />
      {dot(8, 10)}
      {dot(8, 30)}
      {dot(20, 8)}
      {dot(20, 20)}
      {dot(20, 32)}
      {dot(32, 20, 2.4)}
    </>
  ),
  noise: (
    <>
      {dot(6, 8, 1.2, 0.45)}
      {dot(13, 30, 1.2, 0.45)}
      {dot(5, 22, 1.2, 0.45)}
      {dot(12, 15, 1.4, 0.6)}
      {dot(20, 6, 1.2, 0.45)}
      {dot(18, 24, 1.5, 0.7)}
      {dot(25, 14, 1.6, 0.8)}
      <path d="M26 20 L32 22" strokeOpacity="0.5" />
      {dot(33, 22, 3)}
    </>
  ),
  tokens: (
    <>
      <rect x="3" y="15" width="9" height="10" rx="1.5" />
      <rect x="15.5" y="15" width="9" height="10" rx="1.5" />
      <rect x="28" y="15" width="9" height="10" rx="1.5" strokeDasharray="2 2" />
      <path d="M7.5 12 C10 4 18 4 20 12" strokeOpacity="0.5" />
      <path d="M20 12 C22 4 30 4 32.5 12" strokeOpacity="0.5" />
    </>
  ),
  swarm: (
    <>
      <path d="M5 10 L14 16 M6 32 L15 25 M34 6 L26 14 M36 30 L27 25" strokeOpacity="0.45" />
      {dot(5, 10, 1.4, 0.7)}
      {dot(6, 32, 1.4, 0.7)}
      {dot(34, 6, 1.4, 0.7)}
      {dot(36, 30, 1.4, 0.7)}
      <circle cx="20" cy="20" r="5" strokeOpacity="0.6" />
      {dot(20, 20, 2.2)}
    </>
  ),
};
