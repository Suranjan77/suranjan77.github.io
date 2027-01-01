"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Inkling from "@/features/companion/Inkling";
import { readCalm } from "@/features/companion/memory";
import { stillness } from "@/features/companion/stillness";
import "./lesson.css";

export type Tip = { title: string; prompt: string; observe: string };
const Steps = createContext<readonly Tip[]>([]);
/** Hands the examples of a lesson to the line above its picture. */
export function TipSteps({ steps, children }: { steps: readonly Tip[]; children: ReactNode }) {
  return <Steps.Provider value={steps}>{children}</Steps.Provider>;
}

/** Offers in one visit, actions before he offers one, the pause after them, and how long he waits when nothing happens. */
const offers = 2, busy = 6, pause = 3500, idle = 25_000;
const watched = ["click", "change", "keyup"];
// Somebody who sends him away is left alone on the following pages too.
let sentAway = false;

/**
 * The line above a picture: what to do first, and Reset. Thopa waits beside it with a tip. Now and then he offers one
 * himself, in the place of that line, so that nothing is covered and nothing moves. The picture changes only
 * after "Show me".
 */
export function Ask({ children, reset, steps: own, before, after, playing = false, onShow }: {
  children: ReactNode; reset: () => void; steps?: readonly Tip[];
  /** The rounds of a game: its lanterns, its buttons, whether one is being played, and what to do before a tip changes the picture. */
  before?: ReactNode; after?: ReactNode; playing?: boolean; onShow?: () => void;
}) {
  const given = useContext(Steps), steps = own ?? given;
  const [stage, setStage] = useState<"closed" | "offer" | "look" | "see">("closed");
  const [index, setIndex] = useState(Math.min(1, steps.length - 1));
  const [came, setCame] = useState(false);
  const line = useRef<HTMLDivElement>(null), him = useRef<HTMLButtonElement>(null);
  const open = stage !== "closed", tip = steps[index], many = steps.length;
  const opened = useRef(open || playing);
  useEffect(() => { opened.current = open || playing; }, [open, playing]);
  // "Keep Thopa still", from the About page, holds here as well.
  useEffect(() => {
    if (typeof matchMedia === "undefined") return;
    const page = new AbortController();
    stillness(page.signal);
    return () => page.abort();
  }, []);

  useEffect(() => {
    if (!many) return;
    let left = offers, actions = 0, timer = 0;
    const offer = () => {
      if (sentAway || !left || opened.current || document.hidden || document.documentElement.hasAttribute("data-embed") || readCalm()) return;
      left--; actions = 0;
      setCame(true); setStage("offer");
    };
    const wait = () => { clearTimeout(timer); timer = window.setTimeout(offer, actions >= busy ? pause : idle); };
    const act = (event: Event) => {
      if (!opened.current && event.target instanceof Node && !line.current?.contains(event.target)) actions++;
      wait();
    };
    wait();
    for (const type of watched) window.addEventListener(type, act, { passive: true });
    window.addEventListener("scroll", wait, { passive: true });
    return () => {
      clearTimeout(timer);
      for (const type of watched) window.removeEventListener(type, act);
      window.removeEventListener("scroll", wait);
    };
  }, [many]);

  function show() {
    onShow?.();
    const url = new URL(location.href);
    url.search = `?step=${index + 1}`;
    history.pushState(history.state, "", url);
    // The lesson reads its address again, as it does after Back.
    window.dispatchEvent(new PopStateEvent("popstate"));
    setStage("look");
  }
  function close() {
    if (came) sentAway = true;
    setStage("closed"); setCame(false);
    requestAnimationFrame(() => him.current?.focus());
  }

  const face = <svg viewBox="0 0 120 124" aria-hidden="true"><Inkling mood={stage === "offer" && came ? "wave" : stage === "see" ? "proud" : "idle"} accessory="Plain" /></svg>;
  return (
    <div ref={line} className="ls-ask" data-tip={open || undefined} onKeyDown={(event) => { if (open && event.key === "Escape") close(); }}>
      {before}
      {open && <span className="ls-tip-face">{face}</span>}
      <div className="ls-ask-text" role={open ? "status" : undefined}>
        {stage === "closed" && <p role={playing ? "status" : undefined}>{children}</p>}
        {stage === "offer" && <p>Something to try: <strong>{tip.title}</strong></p>}
        {stage === "look" && <p>{tip.prompt}</p>}
        {stage === "see" && <p>{tip.observe}</p>}
      </div>
      <div className="ls-ask-does">
        {!open && after}
        {!open && many > 0 && <button ref={him} type="button" className="ls-tip site-chrome" onClick={() => setStage("offer")} aria-label="Ask Thopa for a tip">{face}<span>Tip</span></button>}
        {stage === "offer" && <button type="button" className="is-main" onClick={show}>Show me</button>}
        {stage === "look" && <button type="button" onClick={() => setStage("see")}>What should I see?</button>}
        {open && stage !== "look" && many > 1 && <button type="button" onClick={() => { setIndex((index + 1) % many); setStage("offer"); }}>Another tip</button>}
        {open && <button type="button" onClick={close} aria-label="Close the tip">×</button>}
        <button type="button" onClick={reset}>Reset</button>
      </div>
    </div>
  );
}
