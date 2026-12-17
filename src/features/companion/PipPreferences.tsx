"use client";

import { useEffect, useState } from "react";
import { fresh, readCalm, readMemory, readMotion, remember, writeCalm, writeMotion } from "./memory";

export default function PipPreferences() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);
  const [calm, setCalm] = useState(false);
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    const sync = () => { setEnabled(!!readMemory()); setCalm(readCalm()); setMoving(readMotion()); };
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  function pace(next: boolean) {
    const ok = writeCalm(next);
    setFailed(!ok);
    if (!ok) return;
    setCalm(next);
    window.dispatchEvent(new Event("pip:memory"));
  }
  function move(next: boolean) {
    const ok = writeMotion(next);
    setFailed(!ok);
    if (!ok) return;
    setMoving(next);
    window.dispatchEvent(new Event("pip:motion"));
  }
  function toggle() {
    const ok = remember(enabled ? null : { ...fresh(), calm });
    setFailed(!ok);
    if (!ok) return;
    setEnabled(!enabled);
    window.dispatchEvent(new Event("pip:memory"));
  }
  return <>
    <button type="button" className="bk-btn" disabled={enabled === null} onClick={toggle}>
      {enabled ? "Forget everything" : "Remember on this device"}
    </button>
    <label style={{ display: "block", marginTop: ".7rem" }}>
      <input type="checkbox" checked={calm} disabled={enabled === null} onChange={e => pace(e.target.checked)} />
      {" "}Calmer Thopa: fewer, slower tricks
    </label>
    <label style={{ display: "block", marginTop: ".4rem" }}>
      <input type="checkbox" checked={moving} disabled={enabled === null} onChange={e => move(e.target.checked)} />
      {" "}Let Thopa move even when this device asks for reduced motion
    </label>
    {failed && <p role="alert">Your browser blocked storage. Thopa couldn’t change this setting.</p>}
  </>;
}
