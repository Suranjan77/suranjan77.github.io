"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";

const World = dynamic(() => import("./World"), { ssr: false });
function subscribe(update: () => void) {
  window.addEventListener("tidefall", update);
  return () => window.removeEventListener("tidefall", update);
}

export default function WorldSlot() {
  const active = useSyncExternalStore(subscribe, () => document.documentElement.hasAttribute("data-tidefall"), () => false);
  return active ? <World /> : null;
}
