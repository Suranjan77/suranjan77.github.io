"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { keepWin, useWon } from "@/features/tidefall/progress";

export type Round = {
  name: string;
  /** What to achieve, in one sentence that names things in the picture. */
  goal: ReactNode;
  /** Sets the picture up. The round must not be won yet. */
  start: () => void;
  /** Whether it is won now. Ask the lesson's own calculation, never the drawing. */
  won: boolean;
  /** Set when this try has failed: what went wrong, in one sentence. Leave it out where the player may keep adjusting. */
  lost?: ReactNode;
  /** Why that worked: the idea of the lesson, seen in what the player just did. */
  why: ReactNode;
};

/**
 * Rounds to play in a lesson's picture. `make` gets the number of the replay, so that a second try can have another target.
 * Until the player starts one, and after "Look around", the lesson is free to explore, and links and tips work as ever.
 * A round is judged when the picture has come to rest and no hand holds it: pass `rest` to <Scene onRest>.
 */
export function useGame(lesson: string, make: (replay: number) => readonly Round[]) {
  const [at, setAt] = useState<number | null>(null), [replay, setReplay] = useState(0), [end, setEnd] = useState<"won" | "lost" | null>(null);
  const bits = useWon()[lesson] ?? 0;
  const rounds = make(replay), round = at === null ? null : rounds[at];
  const ready = useRef(false), held = useRef(false), waiting = useRef(false), over = useRef(false);
  const judge = useRef(() => {});
  useEffect(() => {
    if (round && !round.won) ready.current = true;
    judge.current = () => {
      if (!round || at === null) return;
      if (held.current) { waiting.current = true; return; }
      // it has to be won by playing, and a try that failed stays failed until the next one
      if (over.current || !ready.current || !(round.won || round.lost)) return;
      over.current = true;
      setEnd(round.won ? "won" : "lost");
      if (round.won) keepWin(lesson, at);
    };
  });
  useEffect(() => {
    const down = () => { held.current = true; };
    const up = () => { held.current = false; if (waiting.current) { waiting.current = false; setTimeout(() => judge.current()); } };
    window.addEventListener("pointerdown", down, true);
    for (const end of ["pointerup", "pointercancel"]) window.addEventListener(end, up, true);
    return () => { window.removeEventListener("pointerdown", down, true); for (const end of ["pointerup", "pointercancel"]) window.removeEventListener(end, up, true); };
  }, []);

  function play(next: number, again = replay) {
    ready.current = waiting.current = over.current = false;
    setAt(next); setReplay(again); setEnd(null);
    make(again)[next].start();
  }
  const leave = () => { setAt(null); setEnd(null); };
  const won = end === "won", lost = end === "lost";
  const lit = (i: number) => !!(bits >> i & 1);
  const first = rounds.findIndex((_, i) => !lit(i));

  return {
    /** The round being played, or null while exploring. */
    at, won, lost, replay,
    /** Give this to the scene. */
    rest: () => judge.current(),
    // The rest is for <Lesson game>.
    leave, again: at === null ? undefined : () => play(at),
    lanterns: <ol className="game-lanterns" aria-label="Rounds">{rounds.map((r, i) => <li key={r.name}><button type="button" aria-current={at === i ? "step" : undefined} data-lit={lit(i) || undefined}
      aria-label={`Round ${i + 1}: ${r.name}${lit(i) ? ", won" : ""}`} onClick={() => play(i)}><i aria-hidden="true" /><span>{r.name}</span></button></li>)}</ol>,
    words: !round ? null : won ? <><strong>Won.</strong> {round.why}</> : lost ? <><strong>Not this time.</strong> {round.lost}</> : round.goal,
    buttons: <>
      {!round && <button type="button" className="game-go" onClick={() => play(Math.max(0, first))}>{first > 0 ? "Next round" : "Play"}</button>}
      {round && won && at! + 1 < rounds.length && <button type="button" className="game-go" onClick={() => play(at! + 1)}>Next round</button>}
      {round && end && <button type="button" className={lost ? "game-go" : undefined} onClick={() => play(at!, replay + 1)}>{won ? "Again" : "Try again"}</button>}
      {round && !end && <button type="button" onClick={leave}>Look around</button>}
    </>,
  };
}
export type Game = ReturnType<typeof useGame>;
