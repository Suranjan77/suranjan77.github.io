import { describe, expect, it } from "vitest";
import { laneLoads } from "./model";

describe("work queues", () => {
  it("compares consecutive shares with dispatch to an available worker", () => {
    const jobs = [10, 9, 2, 2, 8, 7, 1, 1];
    expect(laneLoads(jobs, [], 4)).toEqual([0, 0, 0, 0]);
    expect(laneLoads(jobs, [0, 0, 1, 1, 2, 2, 3, 3], 4)).toEqual([19, 4, 15, 2]);
    expect(laneLoads(jobs, [0, 1, 2, 3, 2, 3, 1, 3], 4)).toEqual([10, 10, 10, 10]);
  });
});
