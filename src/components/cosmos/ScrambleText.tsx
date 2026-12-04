"use client";

/*
 * Text that resolves out of scrambled glyphs, left to right.
 * Adapted from "Scramble Decode" (text-effects/01) in Forever AI Components by
 * isas1, MIT licence: https://github.com/isas1/forever-ai-components
 *
 * Changes from the tile: DOM spans instead of a canvas, so the real text is
 * always in the page (selectable, read by screen readers, no layout shift:
 * each real letter keeps its width while a scrambled glyph sits over it);
 * decodes once instead of looping; skipped under prefers-reduced-motion.
 */
import { useEffect, useRef, useState } from "react";

const GLYPHS = "abcdefghijklmnopqrstuvwxyz∑∂∇λμσθ∫≈±01";

export default function ScrambleText({
  text,
  delay = 150,
  /** Seconds between one letter locking and the next. */
  stagger = 0.045,
  /** Seconds each letter spends scrambling before it locks. */
  settle = 0.38,
}: {
  text: string;
  delay?: number;
  stagger?: number;
  settle?: number;
}) {
  const [glyphs, setGlyphs] = useState<(string | null)[]>(() => Array.from(text, () => null));
  const raf = useRef(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let start = 0;
    let seed = 1;
    const random = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    const chars = Array.from(text);
    const total = (chars.length - 1) * stagger + settle;
    const frame = (now: number) => {
      if (!start) start = now + delay;
      const t = (now - start) / 1000;
      if (t < 0) {
        setGlyphs(chars.map((c) => (c === " " ? null : GLYPHS[Math.floor(random() * GLYPHS.length)])));
        raf.current = requestAnimationFrame(frame);
        return;
      }
      setGlyphs(
        chars.map((c, i) => {
          if (c === " ") return null;
          const lock = i * stagger + settle;
          return t >= lock ? null : GLYPHS[Math.floor(random() * GLYPHS.length)];
        }),
      );
      if (t < total) raf.current = requestAnimationFrame(frame);
    };
    raf.current = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf.current);
  }, [text, delay, stagger, settle]);

  const chars = Array.from(text);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {chars.map((char, i) => {
          const glyph = glyphs[i];
          return (
            <span key={i} className="relative inline-block whitespace-pre">
              <span className={glyph ? "opacity-0" : "transition-opacity duration-150"}>{char}</span>
              {glyph ? (
                <span className="absolute inset-0 flex items-end justify-center text-accent/80 italic">{glyph}</span>
              ) : null}
            </span>
          );
        })}
      </span>
    </>
  );
}
