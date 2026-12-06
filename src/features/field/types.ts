/**
 * The contract between the field engine and the forms lessons give it.
 * Pure types: no three.js, no DOM.
 */
import type { Pose, Rig, Vec3 } from "./camera";
import type { OpticsDraw } from "./optics/types";

/** A colour as linear-light RGB in [0, 1]. */
export type Linear = readonly [number, number, number];

export interface FieldPalette {
  accent: Linear;
  counter: Linear;
  ink: Linear;
  muted: Linear;
  faint: Linear;
}

/**
 * One frame's output buffers. A form owns slots 0 … count−1 and must write a
 * target for every one of them each frame, even a slot it frees (that target
 * says where the slot would appear, which the engine uses to pick its source).
 *
 * The law: a form never hides a particle with alpha. A slot it does not need
 * this frame is marked in `free`, and its particle goes back to the nebula.
 *
 * Targets are in CSS pixels of the viewport (x right, y down); z is depth in
 * the same pixel units, 0 on the screen plane and negative into the screen.
 */
export interface FormFrame {
  time: number;
  dt: number;
  width: number;
  height: number;
  palette: FieldPalette;
  /** The camera this frame is seen through, for forms that face it (labels, equations). */
  rig: Rig;
  target: Float32Array;
  colour: Float32Array;
  /** Diameter in CSS pixels at depth 0. */
  size: Float32Array;
  alpha: Float32Array;
  /** Set free[i] = 1 to give slot i's particle back to the nebula this frame; the engine clears it before each write. */
  free: Uint8Array;
}

export interface FieldForm {
  /** How many particles the form needs; at most the engine's capacity. */
  readonly count: number;
  /**
   * Where each slot's particle comes from: 0 (or no array) borrows from the
   * lesson's track cloud; any other value groups slots that gather from the
   * particles nearest where they appear (a wall, an equation).
   */
  readonly source?: Uint8Array;
  /** Spring damping ratio for this form (default 0.68; use 1.0 for critically damped optical motion). */
  readonly damping?: number;
  write(frame: FormFrame): void;
  /** Optional analytical optics pass (mist ribbons, SDF hairlines, glass panes, additive cells). */
  writeOptics?(draw: OpticsDraw, frame: FormFrame): void;
  /**
   * Where the camera should be while this form shows; leave it out (or return
   * null) for the flat page view. The engine eases towards it.
   */
  pose?(width: number, height: number): Pose | null;
}

/** What the engine offers React code. */
export interface FieldHandle {
  /** Particles available to a form on this device. */
  readonly capacity: number;
  /** Replace the active form; null lets the field fall back to noise. */
  setForm(form: FieldForm | null, paletteSource?: Element): void;
  /** Toggle high-contrast Classroom Projector Mode (wider hairlines, lifted exposure). */
  setProjectorMode(on: boolean): void;
  readonly projectorMode: boolean;
  /** A touch: pushes particles near (x, y) in CSS pixels outwards. */
  impulse(x: number, y: number, radius?: number, strength?: number): void;
  /** Where a point of the forms' frame is on screen right now, and how many pixels a unit spans there. */
  project(p: Vec3): { x: number; y: number; scale: number };
  /** The point under screen position (x, y) on the plane facing the camera through `anchor`. */
  unprojectAt(x: number, y: number, anchor: Vec3): Vec3;
  /** The page being shown, so the resting camera can take a heading of its own. */
  setRoute(path: string): void;
}
