/**
 * The field's camera rig, as pure maths. The camera orbits a pivot (a point
 * on screen, usually the centre of a lesson's stage) at a yaw and pitch, and
 * the picture is shifted so the pivot stays where it is on screen. At yaw 0,
 * pitch 0 and zoom 1, one unit is one CSS pixel on the plane z = 0 and the
 * field looks exactly like a flat page.
 *
 * Coordinates here are the forms' frame: CSS pixels of the viewport, x right,
 * y down, z towards the viewer. The engine converts to three.js's world
 * (origin at the screen centre, y up) only for rendering.
 */

export type Vec3 = readonly [number, number, number];

export interface Pose {
  /** The point the camera orbits, in viewport CSS pixels. */
  pivotX: number;
  pivotY: number;
  /** Turn about the vertical axis, radians; positive swings the camera to the right. */
  yaw: number;
  /** Tilt, radians; positive lifts the camera to look down on the pivot. */
  pitch: number;
  /** Magnification; 1 keeps one unit to one pixel at the pivot's depth. */
  zoom: number;
}

export interface Rig {
  /** Camera position, in the forms' frame. */
  eye: Vec3;
  /** Unit vectors in the forms' frame: screen right, screen down, and into the screen. */
  right: Vec3;
  down: Vec3;
  forward: Vec3;
  /** Focal length in CSS pixels. */
  focal: number;
  pivotX: number;
  pivotY: number;
  /** Distance from the eye to the pivot. */
  distance: number;
}

export const LIMITS = { pitch: 1.25, zoomMin: 0.55, zoomMax: 2.4 };

/** Focal length for a vertical field of view, so the plane z = 0 is one unit per pixel at zoom 1. */
export const focalFor = (height: number, fovDegrees: number) => height / 2 / Math.tan((fovDegrees * Math.PI) / 360);

export function clampPose(pose: Pose): Pose {
  return {
    ...pose,
    pitch: Math.max(-LIMITS.pitch, Math.min(LIMITS.pitch, pose.pitch)),
    zoom: Math.max(LIMITS.zoomMin, Math.min(LIMITS.zoomMax, pose.zoom)),
  };
}

export function rigFor(pose: Pose, height: number, fovDegrees: number): Rig {
  const focal = focalFor(height, fovDegrees);
  const distance = focal / pose.zoom;
  const cy = Math.cos(pose.yaw);
  const sy = Math.sin(pose.yaw);
  const cp = Math.cos(pose.pitch);
  const sp = Math.sin(pose.pitch);
  // From the pivot towards the eye, in the forms' frame (y down, so "up" is −y).
  const back: Vec3 = [sy * cp, -sp, cy * cp];
  const eye: Vec3 = [pose.pivotX + back[0] * distance, pose.pivotY + back[1] * distance, back[2] * distance];
  const forward: Vec3 = [-back[0], -back[1], -back[2]];
  // Right is horizontal (no roll); down completes the frame.
  const right: Vec3 = [cy, 0, -sy];
  const down: Vec3 = cross(right, forward);
  return { eye, right, down, forward, focal, pivotX: pose.pivotX, pivotY: pose.pivotY, distance };
}

export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/**
 * Where a point lands on screen, and how many screen pixels one unit spans
 * there. Points at or behind the eye report scale 0.
 */
export function project(rig: Rig, p: Vec3): { x: number; y: number; scale: number } {
  const v: Vec3 = [p[0] - rig.eye[0], p[1] - rig.eye[1], p[2] - rig.eye[2]];
  const depth = dot(v, rig.forward);
  if (depth <= 1e-6) return { x: rig.pivotX, y: rig.pivotY, scale: 0 };
  const k = rig.focal / depth;
  return { x: rig.pivotX + dot(v, rig.right) * k, y: rig.pivotY + dot(v, rig.down) * k, scale: k };
}

/** The point under screen position (x, y) on the plane facing the camera through `anchor`. */
export function unprojectAt(rig: Rig, x: number, y: number, anchor: Vec3): Vec3 {
  const v: Vec3 = [anchor[0] - rig.eye[0], anchor[1] - rig.eye[1], anchor[2] - rig.eye[2]];
  const depth = Math.max(1e-6, dot(v, rig.forward));
  const a = ((x - rig.pivotX) * depth) / rig.focal;
  const b = ((y - rig.pivotY) * depth) / rig.focal;
  return [
    rig.eye[0] + rig.forward[0] * depth + rig.right[0] * a + rig.down[0] * b,
    rig.eye[1] + rig.forward[1] * depth + rig.right[1] * a + rig.down[1] * b,
    rig.eye[2] + rig.forward[2] * depth + rig.right[2] * a + rig.down[2] * b,
  ];
}

/** Moves `current` towards `target` with an exponential ease; yaw takes the short way round. */
export function easePose(current: Pose, target: Pose, dt: number, rate: number): Pose {
  const k = 1 - Math.exp(-rate * dt);
  let dYaw = target.yaw - current.yaw;
  dYaw = Math.atan2(Math.sin(dYaw), Math.cos(dYaw));
  return {
    pivotX: target.pivotX,
    pivotY: target.pivotY,
    yaw: current.yaw + dYaw * k,
    pitch: current.pitch + (target.pitch - current.pitch) * k,
    zoom: current.zoom + (target.zoom - current.zoom) * k,
  };
}

/**
 * Where the camera rests between pages: a slow sway, plus a heading that
 * belongs to the page, so moving between pages glides through the nebula.
 */
export function idlePose(width: number, height: number, time: number, route: number, still: boolean): Pose {
  const heading = (((route % 997) / 997) * 2 - 1) * 0.22;
  const tilt = ((((route >> 3) % 499) / 499) * 2 - 1) * 0.1;
  const sway = still ? 0 : 1;
  return {
    pivotX: width / 2,
    pivotY: height / 2,
    yaw: heading + sway * 0.06 * Math.sin(time * 0.045),
    pitch: tilt + sway * 0.035 * Math.sin(time * 0.031 + 1.3),
    zoom: 1,
  };
}
