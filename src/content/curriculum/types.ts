import type { LessonSlug, TrackId } from "./slugs";

export type Technique = "svg" | "canvas" | "webgl";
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
  glyph: GlyphKind;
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
  /** A guess asked before the task (docs/teaching.md, L3). */
  predict?: StepPrediction;
}

export interface StepPrediction {
  question: string;
  choices: readonly string[];
  /** Index of the right choice. */
  answer: number;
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
  /** Where the idea shows up in modern AI. */
  inAI: string;
  minutes: number;
  tags: readonly string[];
  featured?: boolean;
  /** Filled in when the lesson goes live. */
  maths?: readonly MathLine[];
  steps?: readonly LessonStep[];
  assumptions?: readonly string[];
  references?: readonly Reference[];
}
