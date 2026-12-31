"use client";

/*
 * Search the site from anywhere: ⌘K, Ctrl+K or "/".
 * Adapted from "Command Palette" (navigation/10) in Forever AI Components by
 * isas1, MIT licence: https://github.com/isas1/forever-ai-components
 *
 * Changes: a native <dialog> (focus trap, Escape and backdrop for free), real
 * navigation instead of an idle demo, results from the curriculum loaded on
 * demand so static pages stay lean, listbox semantics for screen readers.
 */
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";

const loadField = () => import("./SearchField");
const SearchField = lazy(loadField);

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
  overview?: boolean;
}

export default function CommandPalette({ entries: initialEntries }: { entries?: readonly PaletteEntry[] }) {
  const dialog = useRef<HTMLDialogElement | null>(null);
  const [entries, setEntries] = useState<readonly PaletteEntry[] | null>(initialEntries ?? null);
  const [isOpen, setIsOpen] = useState(false);
  const warmIndex = useCallback(() => {
    void loadField();
    if (entries) return;
    void import("./paletteEntries").then(({ getPaletteEntries }) => {
      setEntries((prev) => prev ?? getPaletteEntries());
    });
  }, [entries]);

  const open = useCallback(() => {
    warmIndex();
    setIsOpen(true);
    dialog.current?.showModal();
  }, [warmIndex]);

  const close = useCallback(() => {
    dialog.current?.close();
    setIsOpen(false);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && (event.target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName));
      if (document.documentElement.hasAttribute("data-embed")) return;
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
        <kbd aria-hidden="true">/</kbd>
      </button>
      <dialog
        ref={dialog}
        aria-label="Search the site"
        className="bk-search"
        onClose={() => setIsOpen(false)}
        onClick={(event) => {
          if (event.target === dialog.current) close();
        }}
      >
        {isOpen && <Suspense fallback={<p role="status">Loading search…</p>}>
          <SearchField entries={entries} showAll={!!initialEntries} close={close} />
        </Suspense>}
      </dialog>
    </>
  );
}
