"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type Companion from "./Companion";
import "./pip.css";

export type QuizPhase = "join" | "lobby" | "reveal" | "end";

// Keep the pet and its notebook out of the route's initial script bundle.
export default function Pip({ quiz, lesson = false }: { quiz?: QuizPhase; lesson?: boolean }) {
  const path = usePathname();
  const [Pet, setPet] = useState<typeof Companion | null>(null);
  const active = !!quiz || lesson === /^\/atlas\/[^/]+\/[^/]+\/?$/.test(path);
  useEffect(() => {
    if (!active || document.documentElement.hasAttribute("data-embed") || window.self !== window.top) return;
    let cancelled = false;
    import("./Companion").then(module => {
      if (!cancelled) setPet(() => module.default);
    }).catch(() => { /* The notebook still works when a pet asset is unavailable. */ });
    return () => { cancelled = true; };
  }, [active]);
  if (!active) return null;
  return (
    <div className={quiz ? "pip-slot pip-quiz" : "pip-slot site-chrome"}>
      {Pet && <Pet key={quiz ?? path} path={path} quiz={quiz} />}
    </div>
  );
}
