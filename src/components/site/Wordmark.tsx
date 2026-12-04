/** The site mark: scattered noise resolving into one bright star. */
export function SiteMark({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <circle cx="6" cy="9" r="1.2" fill="var(--color-ink-faint)" />
      <circle cx="9" cy="24" r="1.2" fill="var(--color-ink-faint)" />
      <circle cx="13" cy="15" r="1.5" fill="var(--color-ink-muted)" />
      <circle cx="19" cy="21" r="1.6" fill="var(--color-ink-muted)" />
      <circle cx="18" cy="8" r="1.3" fill="var(--color-ink-faint)" />
      <path d="M24 12.5 L25.3 15.7 L28.5 17 L25.3 18.3 L24 21.5 L22.7 18.3 L19.5 17 L22.7 15.7 Z" fill="var(--accent)" />
    </svg>
  );
}
