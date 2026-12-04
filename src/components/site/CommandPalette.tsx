"use client";

/*
 * Search the atlas from anywhere: ⌘K, Ctrl+K or "/".
 * Adapted from "Command Palette" (navigation/10) in Forever AI Components by
 * isas1, MIT licence: https://github.com/isas1/forever-ai-components
 *
 * Changes: a native <dialog> (focus trap, Escape and backdrop for free), real
 * navigation instead of an idle demo, results from the curriculum, listbox
 * semantics for screen readers.
 */
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";

export interface PaletteEntry {
  title: string;
  href: string;
  /** Track id, for the accent colour. */
  track?: string;
  /** Small label on the right: a track name, "Track", "Page". */
  hint: string;
  keywords: string;
  planned?: boolean;
}

function score(entry: PaletteEntry, query: string): number {
  if (!query) return 1;
  const title = entry.title.toLowerCase();
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  let total = 0;
  for (const word of words) {
    if (title.startsWith(word)) total += 6;
    else if (title.includes(word)) total += 4;
    else if (entry.keywords.includes(word)) total += 2;
    else return 0;
  }
  return total - (entry.planned ? 0.5 : 0);
}

export default function CommandPalette({ entries }: { entries: readonly PaletteEntry[] }) {
  const dialog = useRef<HTMLDialogElement | null>(null);
  const input = useRef<HTMLInputElement | null>(null);
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const listId = useId();

  const results = useMemo(
    () =>
      entries
        .map((entry) => ({ entry, score: score(entry, query.trim()) }))
        .filter((r) => r.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 12)
        .map((r) => r.entry),
    [entries, query],
  );

  const open = () => {
    setQuery("");
    setSelected(0);
    dialog.current?.showModal();
    requestAnimationFrame(() => input.current?.focus());
  };
  const close = () => dialog.current?.close();
  const go = (entry: PaletteEntry | undefined) => {
    if (!entry) return;
    close();
    if (entry.href.startsWith("/play")) window.location.href = entry.href;
    else router.push(entry.href);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && (event.target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName));
      if ((event.key === "k" && (event.metaKey || event.ctrlKey)) || (event.key === "/" && !typing)) {
        event.preventDefault();
        if (dialog.current?.open) close();
        else open();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={open}
        className="inline-flex min-h-9 items-center gap-2 rounded-pill hairline px-3 text-sm text-ink-muted transition-colors hover:text-ink hover:glow"
        aria-haspopup="dialog"
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <span className="hidden sm:inline">Search</span>
        <kbd className="hidden rounded-[4px] bg-raised px-1.5 font-mono text-[0.7rem] text-ink-faint md:inline">⌘K</kbd>
      </button>
      <dialog
        ref={dialog}
        aria-label="Search the atlas"
        className="m-auto mt-[12vh] w-[min(36rem,calc(100vw-2rem))] rounded-card hairline bg-surface p-0 text-ink shadow-2xl backdrop:bg-void/70 backdrop:backdrop-blur-sm"
        onClick={(event) => {
          if (event.target === dialog.current) close();
        }}
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <svg viewBox="0 0 24 24" className="size-4 shrink-0 text-ink-faint" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            ref={input}
            value={query}
            onChange={(event) => {
              setQuery(event.currentTarget.value);
              setSelected(0);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setSelected((s) => Math.min(results.length - 1, s + 1));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setSelected((s) => Math.max(0, s - 1));
              } else if (event.key === "Enter") {
                event.preventDefault();
                go(results[selected]);
              }
            }}
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={results[selected] ? `${listId}-${selected}` : undefined}
            placeholder="Search lessons, tracks and pages"
            className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-ink-faint"
          />
          <kbd className="rounded-[4px] bg-raised px-1.5 font-mono text-[0.7rem] text-ink-faint">esc</kbd>
        </div>
        <ul id={listId} role="listbox" aria-label="Results" className="max-h-[50vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-ink-faint">Nothing charted by that name yet.</li>
          ) : (
            results.map((entry, i) => (
              <li
                key={entry.href}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === selected}
                data-track={entry.track}
                onPointerMove={() => setSelected(i)}
                onClick={() => go(entry)}
                className={`flex cursor-pointer items-center gap-3 rounded-[4px] px-3 py-2.5 text-sm ${i === selected ? "bg-raised" : ""}`}
              >
                <span className={`size-2 shrink-0 rounded-pill ${entry.planned ? "border border-accent" : "bg-accent"}`} aria-hidden="true" />
                <span className={`min-w-0 flex-1 truncate ${entry.planned ? "text-ink-muted" : "text-ink"}`}>{entry.title}</span>
                <span className="label-mono shrink-0 text-ink-faint">{entry.planned ? "Charted" : entry.hint}</span>
              </li>
            ))
          )}
        </ul>
      </dialog>
    </>
  );
}
