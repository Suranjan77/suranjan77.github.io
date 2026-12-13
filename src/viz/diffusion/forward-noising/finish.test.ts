import { describe, expect, it } from "vitest";
import { alphaBar, snr } from "@/viz/kit/math/diffusion";
import { START, checkMet, freshSeen } from "./checks";
import {
  CLOUD_SEED,
  CLOUD_SIZE,
  ROSE_SEED,
  ROSE_SIZE,
  halfwayTime,
  journey,
  makeCloud,
  makePicture,
  makeRoseWindow,
  noise,
  noisePicture,
  pickTrackedIndices,
} from "./model";

describe("forward-noising finish", () => {
  it("the folder hangs together: model, checks and five steps all answer", () => {
    expect(typeof makeCloud).toBe("function");
    expect(typeof noise).toBe("function");
    expect(typeof journey).toBe("function");
    expect(typeof makePicture).toBe("function");
    expect(typeof noisePicture).toBe("function");
    expect(typeof halfwayTime).toBe("function");
    expect(START).toHaveLength(5);
    expect(typeof checkMet).toBe("function");
  });

  it("the design's math holds end to end across beds, rose window and ledger", () => {
    const cloud = makeCloud(CLOUD_SIZE, CLOUD_SEED);
    const tracked = pickTrackedIndices(cloud);
    expect(tracked).toHaveLength(6);

    // Closed-form mix matches ᾱ weights and returns home at t = 0
    const mid = noise(cloud, "cosine", 0.5);
    const aMid = alphaBar("cosine", 0.5);
    expect(mid[0]).toBeCloseTo(Math.sqrt(aMid) * cloud.x0[0] + Math.sqrt(1 - aMid) * cloud.eps[0], 6);
    const home = noise(cloud, "cosine", 0);
    expect(home[0]).toBeCloseTo(cloud.x0[0], 6);

    // Cosine keeps more signal than linear in the middle and has higher SNR
    expect(snr("cosine", 0.5)).toBeGreaterThan(snr("linear", 0.5));
    expect(halfwayTime("cosine")).toBeGreaterThan(halfwayTime("linear"));

    // Rose window noises cleanly pixel by pixel
    const rose = makePicture(ROSE_SIZE, ROSE_SIZE, makeRoseWindow(ROSE_SIZE), ROSE_SEED);
    expect(noisePicture(rose, "linear", 0)[0]).toBeCloseTo(rose.x0[0], 6);

    // No step is met on arrival
    START.forEach((s, step) => {
      expect(checkMet({ step, controls: { ...s }, settled: true, seen: freshSeen() })).toBe(false);
    });
  });
});
