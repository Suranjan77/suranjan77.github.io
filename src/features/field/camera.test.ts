import { describe, expect, it } from "vitest";
import { clampPose, easePose, idlePose, LIMITS, project, rigFor, unprojectAt, type Pose } from "./camera";

const FOV = 30;
const H = 900;
const flat: Pose = { pivotX: 640, pivotY: 420, yaw: 0, pitch: 0, zoom: 1 };

describe("camera rig", () => {
  it("is a flat page at rest: one unit is one pixel on z = 0", () => {
    const rig = rigFor(flat, H, FOV);
    for (const p of [
      [0, 0, 0],
      [900, 120, 0],
      [640, 420, 0],
    ] as const) {
      const s = project(rig, p);
      expect(s.x).toBeCloseTo(p[0], 6);
      expect(s.y).toBeCloseTo(p[1], 6);
      expect(s.scale).toBeCloseTo(1, 9);
    }
  });

  it("keeps the pivot where it is on screen from any angle", () => {
    for (const pose of [
      { ...flat, yaw: 0.9 },
      { ...flat, pitch: -0.7 },
      { ...flat, yaw: -2, pitch: 0.4, zoom: 1.8 },
    ]) {
      const s = project(rigFor(pose, H, FOV), [flat.pivotX, flat.pivotY, 0]);
      expect(s.x).toBeCloseTo(flat.pivotX, 6);
      expect(s.y).toBeCloseTo(flat.pivotY, 6);
    }
  });

  it("turns with a right-handed frame and no roll", () => {
    const rig = rigFor({ ...flat, yaw: 0.6, pitch: 0.3 }, H, FOV);
    const len = (v: readonly number[]) => Math.hypot(v[0], v[1], v[2]);
    expect(len(rig.right)).toBeCloseTo(1, 12);
    expect(len(rig.down)).toBeCloseTo(1, 12);
    expect(rig.right[1]).toBe(0);
    // Looking down from above, screen-down points away from the viewer's up (−y).
    expect(rig.down[1]).toBeGreaterThan(0);
  });

  it("swings the camera right with positive yaw, so a point in front slides left", () => {
    const rig = rigFor({ ...flat, yaw: 0.5 }, H, FOV);
    expect(project(rig, [flat.pivotX, flat.pivotY, 200]).x).toBeLessThan(flat.pivotX);
  });

  it("enlarges with zoom", () => {
    const near = project(rigFor({ ...flat, zoom: 2 }, H, FOV), [flat.pivotX + 100, flat.pivotY, 0]);
    expect(near.x).toBeCloseTo(flat.pivotX + 200, 6);
  });

  it("unprojects onto the plane facing the camera, inverting project", () => {
    const rig = rigFor({ ...flat, yaw: -0.8, pitch: 0.5, zoom: 1.3 }, H, FOV);
    const anchor = [700, 300, -120] as const;
    const s = project(rig, anchor);
    const back = unprojectAt(rig, s.x + 40, s.y - 25, anchor);
    const again = project(rig, back);
    expect(again.x).toBeCloseTo(s.x + 40, 6);
    expect(again.y).toBeCloseTo(s.y - 25, 6);
    const v = [back[0] - anchor[0], back[1] - anchor[1], back[2] - anchor[2]];
    expect(v[0] * rig.forward[0] + v[1] * rig.forward[1] + v[2] * rig.forward[2]).toBeCloseTo(0, 6);
  });

  it("hides points behind the eye", () => {
    const rig = rigFor(flat, H, FOV);
    expect(project(rig, [640, 420, rig.distance + 10]).scale).toBe(0);
  });
});

describe("camera motion", () => {
  it("eases towards a pose, taking the short way round in yaw", () => {
    const next = easePose({ ...flat, yaw: 3 }, { ...flat, yaw: -3 }, 0.1, 5);
    expect(next.yaw).toBeGreaterThan(3);
  });

  it("clamps pitch and zoom", () => {
    const c = clampPose({ ...flat, pitch: 4, zoom: 9 });
    expect(c.pitch).toBe(LIMITS.pitch);
    expect(c.zoom).toBe(LIMITS.zoomMax);
  });

  it("rests at the viewport centre, still under reduced motion, with a heading per page", () => {
    const a = idlePose(1280, 800, 10, 12345, true);
    expect(a).toEqual(idlePose(1280, 800, 99, 12345, true));
    expect(a.pivotX).toBe(640);
    expect(idlePose(1280, 800, 0, 777, true).yaw).not.toBe(a.yaw);
  });
});
