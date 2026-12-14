"use client";

/*
 * Search the atlas from anywhere: ⌘K, Ctrl+K or "/".
 * Adapted from "Command Palette" (navigation/10) in Forever AI Components by
 * isas1, MIT licence: https://github.com/isas1/forever-ai-components
 *
 * Changes: a native <dialog> (focus trap, Escape and backdrop for free), real
 * navigation instead of an idle demo, results from the curriculum loaded on
 * demand so static pages stay lean, listbox semantics for screen readers.
 */
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

export interface PaletteEntry {
  title: string;
  href: string;
  /** Track id, for the accent colour. */
  track?: string;
  /** The book's mark on the left: "Pl. VI.", "Part II." or nothing. */
  mark: string;
  /** Small label on the right: a Part's name, "Part", "Page". */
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

export default function CommandPalette({ entries: initialEntries }: { entries?: readonly PaletteEntry[] }) {
  const dialog = useRef<HTMLDialogElement | null>(null);
  const input = useRef<HTMLInputElement | null>(null);
  const router = useRouter();
  const [entries, setEntries] = useState<readonly PaletteEntry[] | null>(initialEntries ?? null);
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const listId = useId();

  const warmIndex = useCallback(() => {
    if (entries) return;
    void import("./paletteEntries").then(({ getPaletteEntries }) => {
      setEntries((prev) => prev ?? getPaletteEntries());
    });
  }, [entries]);

  const results = useMemo(
    () =>
      !entries
        ? []
        : entries
            .map((entry) => ({ entry, score: score(entry, query.trim()) }))
            .filter((r) => r.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 12)
            .map((r) => r.entry),
    [entries, query],
  );

  const open = useCallback(() => {
    warmIndex();
    setQuery("");
    setSelected(0);
    setIsOpen(true);
    dialog.current?.showModal();
    requestAnimationFrame(() => input.current?.focus());
  }, [warmIndex]);

  const close = useCallback(() => {
    dialog.current?.close();
    setIsOpen(false);
  }, []);

  const go = (entry: PaletteEntry | undefined) => {
    if (!entry) return;
    close();
    router.push(entry.href);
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
  }, [close, open]);

  return (
    <>
      <button
        type="button"
        onClick={open}
        onPointerEnter={warmIndex}
        onFocus={warmIndex}
        className="bk-btn is-small"
        aria-haspopup="dialog"
      >
        Search
        <kbd aria-hidden="true">⌘K</kbd>
      </button>
      <dialog
        ref={dialog}
        aria-label="Search the atlas"
        className="bk-search"
        onClose={() => setIsOpen(false)}
        onClick={(event) => {
          if (event.target === dialog.current) close();
        }}
      >
        <p className="bk-label bk-quiet" style={{ margin: "1.4rem 1.4rem 0" }}>
          Index of the atlas
        </p>
        <div className="bk-search-field">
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
            aria-label="Search lessons, topics and pages"
            placeholder="Search lessons, topics and pages"
          />
          <kbd className="bk-label bk-quiet">esc</kbd>
        </div>
        {isOpen && (
          <ul id={listId} role="listbox" aria-label="Results" className="bk-search-list">
            {!entries ? null : results.length === 0 ? (
              <li className="bk-quiet" style={{ padding: "1.5rem 0", textAlign: "center", fontStyle: "italic" }}>
                No lesson by that name.
              </li>
            ) : (
              results.map((entry, i) => (
                <li
                  key={entry.href + entry.title}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === selected}
                  data-track={entry.track}
                  onPointerMove={() => setSelected(i)}
                  onClick={() => go(entry)}
                >
                  <span className="bk-label">{entry.mark}</span>
                  <span className="t" style={entry.planned ? { fontStyle: "italic" } : undefined}>
                    {entry.title}
                  </span>
                  <span className="bk-label bk-quiet">{entry.planned ? "In preparation" : entry.hint}</span>
                </li>
              ))
            )}
          </ul>
        )}
      </dialog>
    </>
  );
}
