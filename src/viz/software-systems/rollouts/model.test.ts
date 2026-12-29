import { describe, expect, it } from "vitest";
import { rollout } from "./model";

describe("rolling out a change", () => {
  it("stops a release when the fault appears exactly at the check", () => {
    expect(rollout(10, 12, 12)).toEqual({ first: 10, later: 0, affected: 10, protected: 90 });
  });

  it("exposes the second group if the fault arrives one minute too late", () => {
    expect(rollout(10, 11, 12)).toEqual({ first: 10, later: 90, affected: 100, protected: 0 });
  });

  it("cannot protect tills already updated", () => {
    expect(rollout(100, 30, 1).protected).toBe(0);
    expect(rollout(1, 30, 1).protected).toBe(99);
    expect(rollout(1, 0, 1).protected).toBe(0);
  });
});
