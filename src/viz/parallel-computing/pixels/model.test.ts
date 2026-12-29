import { describe, expect, it } from "vitest";
import { cacheReads, pixelOrder } from "./model";

describe("two photo walks", () => {
  it("reads the same pixels in different orders and shows separate trip counts", () => {
    const rows = pixelOrder(2, 4, false);
    const columns = pixelOrder(2, 4, true);
    expect(rows).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(columns).toEqual([0, 4, 1, 5, 2, 6, 3, 7]);
    expect(cacheReads(rows, 4).filter((read) => !read.hit)).toHaveLength(2);
    expect(cacheReads(columns, 4).filter((read) => !read.hit)).toHaveLength(8);
  });

  it("evicts the previous cache line as soon as a different line is read", () => {
    expect(cacheReads([0, 1, 4, 2], 4).map((read) => read.hit)).toEqual([false, true, false, false]);
  });
});
