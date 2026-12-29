"use client";

import { useRef } from "react";

/** A small Python editor: line numbers, Tab for four spaces, Enter keeps the indent. Escape, then Tab, leaves it. */
export default function Editor({ code, onChange, line = 0, trouble = false, onRun }: {
  code: string; onChange: (code: string) => void; line?: number; trouble?: boolean; onRun?: () => void;
}) {
  const leaving = useRef(false);
  const lines = Math.max(10, code.split("\n").length);
  function keys(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    const box = e.currentTarget, { selectionStart: from, selectionEnd: to } = box;
    if (e.key === "Escape") { leaving.current = true; return; }
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onRun?.(); return; }
    const type = (text: string) => { e.preventDefault(); document.execCommand("insertText", false, text); };
    const start = code.lastIndexOf("\n", from - 1) + 1;
    if (e.key === "Tab" && !leaving.current) {
      if (!e.shiftKey) type("    ");
      else {
        e.preventDefault();
        const spaces = Math.min(4, code.slice(start).match(/^ */)![0].length);
        if (spaces) {
          onChange(code.slice(0, start) + code.slice(start + spaces));
          requestAnimationFrame(() => box.setSelectionRange(Math.max(start, from - spaces), Math.max(start, to - spaces)));
        }
      }
    } else if (e.key === "Enter") {
      const before = code.slice(start, from);
      type("\n" + before.match(/^ */)![0] + (/:\s*(#.*)?$/.test(before) ? "    " : ""));
    } else if (e.key === "Backspace" && from === to && from > start && /^ +$/.test(code.slice(start, from)) && (from - start) % 4 === 0) {
      e.preventDefault();
      box.setSelectionRange(from - 4, from);
      document.execCommand("delete");
    }
    leaving.current = false;
  }
  return (
    <div className="bn-editor" style={{ "--lines": lines } as React.CSSProperties}>
      {line > 0 && <span className="bn-line" data-trouble={trouble || undefined} style={{ "--at": line } as React.CSSProperties} />}
      <pre aria-hidden="true">{Array.from({ length: lines }, (_, i) => i + 1).join("\n")}</pre>
      <textarea value={code} onChange={(e) => onChange(e.target.value)} onKeyDown={keys} rows={lines} wrap="off"
        spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" aria-label="Your Python program. Tab types spaces: press Escape and then Tab to leave." />
    </div>
  );
}
