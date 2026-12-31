"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { usePathname } from "next/navigation";

function subscribe(update: () => void) {
  window.addEventListener("tidefall", update);
  return () => window.removeEventListener("tidefall", update);
}

function active() {
  return document.documentElement.hasAttribute("data-tidefall");
}

function switchView() {
  const enabled = document.documentElement.toggleAttribute("data-tidefall");
  try {
    if (enabled) sessionStorage.setItem("tidefall", "on");
    else sessionStorage.removeItem("tidefall");
  } catch { /* The current document can still change mode without storage. */ }
  window.dispatchEvent(new Event("tidefall"));
}

export default function ModeSwitch({ children }: { children: ReactNode }) {
  const path = usePathname();
  const enabled = useSyncExternalStore(subscribe, active, () => false);
  useEffect(() => {
    if (!enabled) return;
    const life = new AbortController();
    void import("./browser").then(({ mount }) => mount(life.signal)).catch(() => {
      // A failed request leaves every landmark as an ordinary subject link.
    });
    return () => life.abort();
  }, [enabled, path]);

  const label = enabled ? "Switch to Notebook" : "Switch to Tidefall";
  return <>
    {!enabled && children}
    <button type="button" className="tf-switch" onClick={switchView} aria-label={label} title={label}>
      <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" aria-hidden="true">
        {enabled ? <path d="M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15" />
          : <><circle cx="12" cy="12" r="10"/><path d="M17 6.8 14 14l-7 3 3-7Z"/><path d="m10 10 4 4"/></>}
      </svg>
      <span>{enabled ? "Notebook" : "Tidefall"}</span>
    </button>
  </>;
}
