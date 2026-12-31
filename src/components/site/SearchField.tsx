"use client";

import { matchScore } from "@/content/match";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { PaletteEntry } from "./CommandPalette";

export default function SearchField({ entries, showAll, close }: {
  entries: readonly PaletteEntry[] | null;
  showAll: boolean;
  close: () => void;
}) {
  const input = useRef<HTMLInputElement | null>(null);
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const listId = useId();

  useEffect(() => { input.current?.focus(); }, []);

  const results = useMemo(
    () =>
      !entries
        ? []
        : entries
            .filter(entry => query.trim() || showAll || entry.overview)
            .map((entry) => ({ entry, score: matchScore(entry.title, entry.keywords, query) }))
            .filter((r) => r.score > 0)
            .sort((a, b) => b.score - a.score)
            .map((r) => r.entry),
    [entries, query, showAll],
  );

  useEffect(() => {
    const option = document.getElementById(`${listId}-${selected}`);
    option?.scrollIntoView({ block: "nearest" });
  }, [listId, selected, results]);

  const go = (entry: PaletteEntry | undefined) => {
    if (!entry) return;
    close();
    router.push(entry.href);
  };

  return <>
    <p className="bk-label bk-quiet" style={{ margin: "1.4rem 1.4rem 0" }}>
      Find a lesson or example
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
            setSelected((s) => Math.max(0, Math.min(results.length - 1, s + 1)));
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
        placeholder="Try undo or vectors"
      />
      <button type="button" className="search-close" onClick={close}>Close</button>
    </div>
    <ul id={listId} role="listbox" aria-label="Results" className="bk-search-list">
      {!entries ? <li role="status">Loading lessons…</li> : results.length === 0 ? (
        <li className="bk-quiet" style={{ padding: "1.5rem 0", textAlign: "center", fontStyle: "italic" }}>
          No matches. Try a shorter term such as “array” or “vector”.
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
            {entry.mark && <span className="bk-label">{entry.mark}</span>}
            <span className="t" style={entry.planned ? { fontStyle: "italic" } : undefined}>
              {entry.title}
            </span>
            <span className="bk-label bk-quiet">{entry.planned ? "In preparation" : entry.hint}</span>
          </li>
        ))
      )}
    </ul>
  </>;
}
