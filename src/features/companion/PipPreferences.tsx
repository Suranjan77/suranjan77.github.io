"use client";

import { useEffect, useState } from "react";
import { fresh, readMemory, remember } from "./memory";

export default function PipPreferences() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const sync = () => setEnabled(!!readMemory());
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  function toggle() {
    const ok = remember(enabled ? null : fresh());
    setFailed(!ok);
    if (!ok) return;
    setEnabled(!enabled);
    window.dispatchEvent(new Event("pip:memory"));
  }
  return <>
    <button type="button" className="bk-btn" disabled={enabled === null} onClick={toggle}>
      {enabled ? "Forget everything" : "Remember on this device"}
    </button>
    {failed && <p role="alert">Your browser blocked storage. Thopa couldn’t change this setting.</p>}
  </>;
}
