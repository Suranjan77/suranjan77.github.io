import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { drawProfile } from "./draw-profile";
import { targetIds } from "./model";

describe("drawProfile", () => {
  it("engraves the frame, double rule, and perpendicular stamp ticks for every target", () => {
    for (const id of targetIds) {
      const ink = new B.Ink();
      drawProfile(ink, id);
      expect(ink.groups()).toEqual(["field-frame", "profile-double", "profile-ticks"]);
      expect(ink.count("profile-ticks")).toBeGreaterThanOrEqual(15);
    }
  });
});
