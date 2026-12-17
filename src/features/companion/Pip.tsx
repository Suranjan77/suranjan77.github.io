"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type Companion from "./Companion";
import "./pip.css";

/** Where the quiz is. "question" means a student is choosing; "waiting" means their answer is in. */
export type QuizPhase = "join" | "lobby" | "question" | "waiting" | "reveal" | "end";

// Keep the pet and its notebook out of the route's initial script bundle.
/** `room` is the share of the room that answered the last question correctly, for the projector only. */
export default function Pip({ quiz, lesson = false, room }: { quiz?: QuizPhase; lesson?: boolean; room?: number }) {
  const path = usePathname();
  const [Pet, setPet] = useState<typeof Companion | null>(null);
  const active = !!quiz || lesson === /^\/atlas\/[^/]+\/[^/]+\/?$/.test(path);
  useEffect(() => {
    if (!active || document.documentElement.hasAttribute("data-embed") || window.self !== window.top) return;
    let cancelled = false;
    import("./Companion").then(module => {
      if (!cancelled) setPet(() => module.default);
    }).catch(error => {
      // The notebook still works when a pet asset is unavailable, but say why, so a blocked
      // chunk (a school filter or proxy, say) shows up in the console instead of vanishing.
      console.warn("Thopa could not load:", error);
    });
    return () => { cancelled = true; };
  }, [active]);
  if (!active) return null;
  return (
    <div className={quiz ? "pip-slot pip-quiz" : "pip-slot site-chrome"}>
      {Pet && <Pet key={path} path={path} quiz={quiz} room={room} />}
    </div>
  );
}
