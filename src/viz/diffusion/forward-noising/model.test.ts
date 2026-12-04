import { describe, expect, it } from "vitest";
import { alphaBar } from "@/viz/kit/math/diffusion";
import { coordinateStats, halfwayTime, journey, makeCloud, makePicture, noise, noisePicture } from "./model";

describe("forward noising", () => {
  const cloud = makeCloud(4000, 3);

  it("leaves the data untouched at t = 0", () => {
    const x = noise(cloud, "linear", 0);
    for (let k = 0; k < 20; k++) expect(x[k]).toBeCloseTo(cloud.x0[k], 6);
  });

  it("turns the data into a standard Gaussian at t = 1", () => {
    for (const schedule of ["linear", "cosine"] as const) {
      const x = noise(cloud, schedule, 1);
      for (const axis of [0, 1] as const) {
        const { mean, variance } = coordinateStats(x, axis);
        expect(Math.abs(mean)).toBeLessThan(0.06);
        expect(variance).toBeCloseTo(1, 1);
      }
    }
  });

  it("mixes variances as ᾱ·Var(x₀) + (1 − ᾱ)", () => {
    const v0 = coordinateStats(cloud.x0, 0).variance;
    const t = 0.35;
    const a = alphaBar("cosine", t);
    const vt = coordinateStats(noise(cloud, "cosine", t), 0).variance;
    expect(vt).toBeCloseTo(a * v0 + (1 - a), 1);
  });

  it("follows one point from data to noise", () => {
    const path = journey([1, -1], [0.2, 0.5], "linear", 20);
    expect(path[0]).toEqual([1, -1]);
    expect(path[20][0]).toBeCloseTo(0.2, 1);
    expect(path[20][1]).toBeCloseTo(0.5, 1);
  });

  it("reaches equal signal and noise later with the cosine schedule", () => {
    const lin = halfwayTime("linear");
    const cos = halfwayTime("cosine");
    expect(alphaBar("linear", lin)).toBeCloseTo(0.5, 6);
    expect(cos).toBeGreaterThan(lin);
    expect(cos).toBeCloseTo(0.5, 1);
  });

  it("noises a picture pixel by pixel", () => {
    const pic = makePicture(2, 2, [0, 0.5, 1, 1], 1);
    expect(Array.from(pic.x0)).toEqual([-1, 0, 1, 1]);
    expect(Array.from(noisePicture(pic, "linear", 0))).toEqual([-1, 0, 1, 1]);
    const late = noisePicture(pic, "linear", 1);
    for (let k = 0; k < 4; k++) expect(late[k]).toBeCloseTo(pic.eps[k], 1);
  });
});
