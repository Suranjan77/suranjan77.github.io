/** A small engraved ornament that divides sections: two tapering rules and a lozenge. */
export default function Fleuron({ className = "bk-fleuron" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 240 16" aria-hidden="true" focusable="false">
      <path d="M2 8 Q 52 6.1 105 8 Q 52 9.9 2 8Z" fill="currentColor" />
      <path d="M238 8 Q 188 6.1 135 8 Q 188 9.9 238 8Z" fill="currentColor" />
      <path d="M120 1.6 L128.4 8 L120 14.4 L111.6 8Z" fill="none" stroke="currentColor" strokeWidth=".9" />
      <path d="M120 5 L124 8 L120 11 L116 8Z" fill="currentColor" />
      <circle cx="107.5" cy="8" r="1.2" fill="currentColor" />
      <circle cx="132.5" cy="8" r="1.2" fill="currentColor" />
    </svg>
  );
}

/** The heavy rule with a hairline under it. */
export function Rule({ className = "" }: { className?: string }) {
  return <div className={`bk-rule ${className}`} aria-hidden="true" />;
}
