"use client";

/*
 * A copy button whose icon morphs into a drawn check mark.
 * Adapted from "Copy confirm" (ui-microinteractions/04) in Forever AI
 * Components by isas1, MIT licence: https://github.com/isas1/forever-ai-components
 *
 * Changes: copies for real (no idle demo), announces the result to screen
 * readers, site colours.
 */
import { useEffect, useRef, useState } from "react";
import { flushUrl } from "@/viz/kit/urlStore";

/** Copies `text` / `getText()`, or the page's current address (with its step and settings) when omitted. */
export default function CopyButton({
  text,
  getText,
  label,
  embedTitle,
}: {
  text?: string;
  getText?: () => string;
  label: string;
  embedTitle?: string;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      flushUrl();
      const value = text ?? getText?.() ?? (() => {
        const url = new URL(window.location.href);
        if (embedTitle) {
          url.searchParams.set("embed", "1");
          const frame = document.createElement("iframe");
          frame.src = url.href;
          frame.title = embedTitle;
          frame.width = "100%";
          frame.height = "840";
          frame.style.border = "0";
          frame.loading = "lazy";
          return frame.outerHTML;
        }
        url.searchParams.delete("embed");
        return url.toString();
      })();
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 1600);
  };

  const copied = state === "copied";
  return (
    <button
      type="button"
      onClick={copy}
      className={`inline-flex min-h-10 items-center gap-2 rounded-pill px-4 text-sm transition-colors ${
        copied ? "bg-accent text-void" : "hairline text-ink-muted hover:text-ink hover:glow"
      }`}
    >
      <span className="relative grid size-4 place-items-center" aria-hidden="true">
        <svg viewBox="0 0 24 24" className={`absolute size-4 transition-all duration-200 ${copied ? "scale-50 opacity-0" : "opacity-100"}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="9" y="9" width="11" height="11" rx="2" />
          <path d="M5 15V5a2 2 0 0 1 2-2h10" />
        </svg>
        <svg viewBox="0 0 24 24" className={`absolute size-4 transition-all duration-200 ${copied ? "opacity-100" : "scale-50 opacity-0"}`} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 13l4 4L19 7" pathLength={1} strokeDasharray="1" strokeDashoffset={copied ? 0 : 1} style={{ transition: "stroke-dashoffset 0.35s ease 0.05s" }} />
        </svg>
      </span>
      <span>{copied ? "Copied" : label}</span>
      <span className="sr-only" aria-live="polite">
        {state === "copied" ? "Copied to the clipboard" : state === "failed" ? "Could not copy; select the text instead" : ""}
      </span>
    </button>
  );
}
