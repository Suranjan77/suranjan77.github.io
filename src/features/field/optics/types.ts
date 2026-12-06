/**
 * Pure types for the optics kit (`src/features/field/optics/`).
 * No three.js, no DOM — forms and unit tests import only from here.
 */
import type { Vec3 } from "../camera";
import type { Linear } from "../types";

/**
 * Imperative draw list handed to `FieldForm.writeOptics` each frame.
 * All coordinates are in the form's CSS-pixel frame (x right, y down, z towards
 * viewer), matching `FormFrame.target`. Colours are linear RGB in [0, 1].
 */
export interface OpticsDraw {
  /**
   * Analytical mist ribbon (beam, ray, chord, trajectory segment) with Gaussian
   * transverse falloff accumulated in linear HDR. Zero latency.
   */
  ribbon(
    a: Vec3,
    b: Vec3,
    widthA: number,
    widthB: number,
    colour: Linear,
    intensity: number,
  ): void;

  /**
   * Sub-pixel anti-aliased SDF hairline (glass rim, rail, reticle, tension
   * filament, waist caliper). Width is in CSS pixels (boosted in Projector Mode).
   */
  line(
    a: Vec3,
    b: Vec3,
    width: number,
    colour: Linear,
    alpha: number,
    dashed?: boolean,
  ): void;

  /**
   * Translucent glass pane or screen quad in the form's frame (p0→p1→p2→p3
   * around the perimeter). Drawn in linear space before additive light.
   */
  quad(
    p0: Vec3,
    p1: Vec3,
    p2: Vec3,
    p3: Vec3,
    colour: Linear,
    alpha: number,
    additive?: boolean,
  ): void;
}

/**
 * Maximum share of the device's photon pool any lesson may claim, so at least
 * 35% of the resting nebula and track clouds stay alive even on phones.
 */
export const MAX_BORROW_SHARE = 0.65;

export function maxLessonBudget(capacity: number): number {
  return Math.floor(capacity * MAX_BORROW_SHARE);
}
