import type { LessonSlug, TrackId } from "./slugs";

export type Technique = "svg" | "canvas" | "webgl" | "session";
export type LessonStatus = "live" | "planned";
export type GlyphKind =
  | "bell"
  | "basis"
  | "tangent"
  | "margin"
  | "layers"
  | "noise"
  | "tokens"
  | "swarm";

export interface Track {
  id: TrackId;
  order: number;
  title: string;
  /** One line under the title. */
  tagline: string;
  /** A short paragraph for the track page. */
  intro: string;
  /** Drawn by scripts/render-book.mjs. The four computing topics have their own script. */
  glyph?: GlyphKind;
}

export interface Reference {
  label: string;
  href: string;
}

export interface LessonStep {
  title: string;
  /** What to do. */
  prompt: string;
  /** What to notice once you have done it. */
  observe: string;
  /** The one-sentence checkable claim the caption poses and the codex states. */
  claim?: string;
}

export interface MathLine {
  label: string;
  /** TeX source, rendered at build time with KaTeX. */
  tex: string;
}

export interface Lesson {
  slug: LessonSlug;
  track: TrackId;
  /** Position inside the track (1-based). */
  order: number;
  title: string;
  /** Plain-language context shown before the first question, including on direct links. */
  purpose: string;
  /** The question the lesson answers. */
  question: string;
  summary: string;
  /** The one interaction that teaches the idea. */
  interaction: string;
  technique: Technique;
  prerequisites: readonly LessonSlug[];
  status: LessonStatus;
  /** Delivery phase (1 = foundation pilots). */
  phase: 1 | 2 | 3 | 4 | 5 | 6;
  /** Where the idea is used outside the lesson. In maths and AI lessons, that is in AI. */
  inAI: string;
  minutes: number;
  tags: readonly string[];
  featured?: boolean;
  /** A programming session has several parts and its own page layout. Other lessons are one picture. */
  parts?: readonly (readonly [id: string, name: string])[];
  /** Filled in when the lesson goes live. */
  maths?: readonly MathLine[];
  steps?: readonly LessonStep[];
  /** The plate's explanation, one paragraph per string: rendered once, server-side, in the codex. */
  codex?: readonly string[];
  assumptions?: readonly string[];
  references?: readonly Reference[];
}
