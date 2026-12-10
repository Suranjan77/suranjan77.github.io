"use client";

import { useRef } from "react";
import type { GlyphKind, TrackId } from "@/content/curriculum";
import { useCut } from "./useCut";

/** The washes, as in src/viz/plate/sheet.js PIGMENT (docs/plates-direction.md §3). */
export const PIGMENT: Record<TrackId, string> = {
  probability: "#c8912e",
  "linear-algebra": "#b4505a",
  calculus: "#6f8a3a",
  "classical-ml": "#c4512f",
  "deep-learning": "#3f4f7a",
  diffusion: "#4f8f80",
  llms: "#3f5fa8",
  optimisation: "#a35a2e",
};

/** A Part's emblem, engraved in front of the reader when it comes into view. */
export default function Emblem({ kind, track, label, className = "bk-emblem" }: { kind: GlyphKind; track: TrackId; label: string; className?: string }) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  useCut(canvas, () => import("./emblems").then(({ engraveEmblem }) => engraveEmblem(kind, PIGMENT[track])), 100, [kind, track]);
  return <canvas ref={canvas} className={className} role="img" aria-label={label} />;
}
