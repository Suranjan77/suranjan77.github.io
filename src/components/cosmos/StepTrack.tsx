"use client";

/*
 * Lesson step progress: nodes joined by segments that fill as you advance,
 * with a drawn check on completed steps.
 * Adapted from "Segmented Stepper" (progress-status/02) in Forever AI
 * Components by isas1, MIT licence: https://github.com/isas1/forever-ai-components
 *
 * Changes: every node is a button that jumps to its step; driven by the lesson,
 * not an autoplay loop; accent colours.
 */
export default function StepTrack({
  titles,
  current,
  onSelect,
}: {
  titles: readonly string[];
  current: number;
  onSelect(index: number): void;
}) {
  return (
    <ol className="flex items-center" aria-label="Steps">
      {titles.map((title, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={title} className="flex min-w-0 flex-1 items-center last:flex-none">
            <button
              type="button"
              onClick={() => onSelect(i)}
              aria-current={active ? "step" : undefined}
              aria-label={`Step ${i + 1}: ${title}`}
              className={`relative grid size-8 shrink-0 place-items-center rounded-pill font-mono text-xs transition-all duration-300 ${
                done
                  ? "bg-accent text-void"
                  : active
                    ? "scale-110 bg-raised text-ink shadow-[inset_0_0_0_2px_var(--accent),0_0_0_5px_var(--accent-dim)]"
                    : "bg-raised text-ink-faint shadow-[inset_0_0_0_1px_var(--color-line-strong)] hover:text-ink"
              }`}
            >
              {done ? (
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                i + 1
              )}
            </button>
            {i < titles.length - 1 ? (
              <span className="mx-1.5 h-0.5 min-w-3 flex-1 overflow-hidden rounded-pill bg-raised" aria-hidden="true">
                <span
                  className="block h-full origin-left bg-accent transition-transform duration-500"
                  style={{ transform: `scaleX(${done ? 1 : 0})` }}
                />
              </span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
