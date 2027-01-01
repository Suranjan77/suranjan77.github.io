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

const warm = () => { void import("./portal").then(({ prepare }) => prepare()).catch(() => { /* The switch also works without a journey. */ }); };
let travelling = false;
/** Changing worlds is a journey. Visitors who ask for less motion, or whose browser cannot draw it, step across at once. */
export async function journey(button: HTMLElement) {
  if (travelling) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || typeof WebGL2RenderingContext === "undefined") return switchView();
  travelling = true;
  const into = !active(), sign = (button.querySelector("svg") ?? button).getBoundingClientRect();
  let crossed = false;
  const cross = () => { if (crossed) return; crossed = true; switchView(); if (into && document.querySelector(".tf-valley")) scrollTo({ top: 0, behavior: "instant" }); };
  const since = { at: 0 };
  try {
    const { travel } = await import("./portal");
    await travel({
      x: sign.left + sign.width / 2, y: sign.top + sign.height / 2, into, cross: () => { cross(); since.at = performance.now(); },
      // The far end opens only when there is something to see through it.
      arrived: () => {
        const land = into && document.querySelector<HTMLElement>(".tf-scene");
        return land ? "ready" in land.dataset || "static" in land.dataset : performance.now() - since.at > 350;
      },
    });
  } catch { cross(); } finally { travelling = false; }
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
    <button type="button" className="tf-switch" onClick={e => void journey(e.currentTarget)} onPointerEnter={warm} onFocus={warm} aria-label={label} title={label}>
      <svg viewBox="0 0 32 32" width="30" height="30" fill="none" strokeLinecap="round" aria-hidden="true">
        {enabled ? <path d="M16 9Q10 5 4 7v18q6-2 12 1 6-3 12-1V7q-6-2-12 2v17" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/>
          : <><circle cx="16" cy="16" r="14.6" fill="#0d2b2f" stroke="#1c1712" strokeWidth="1.6"/>
            <g className="tf-eddy"><path d="M16 3.6a12.4 12.4 0 0 1 11 18" stroke="#e9b64c" strokeWidth="2.4"/><path d="M26.7 22.3A12.4 12.4 0 0 1 5.3 22" stroke="#3aa79a" strokeWidth="2.4"/><path d="M4.6 20.6A12.4 12.4 0 0 1 14 3.8" stroke="#ef8fac" strokeWidth="2.4"/>
              <path d="M16 8a8 8 0 0 1 7 11.8" stroke="#f6dc98" strokeWidth="1.7"/><path d="M22 21.3a8 8 0 0 1-13.4-2" stroke="#7fd0c2" strokeWidth="1.7"/><path d="M8.2 17.6A8 8 0 0 1 14 8.3" stroke="#f9c3d2" strokeWidth="1.7"/></g>
            <circle cx="16" cy="16" r="3.4" fill="#fff3c9"/></>}
      </svg>
      <span>{enabled ? "Notebook" : "Tidefall"}</span>
    </button>
  </>;
}
