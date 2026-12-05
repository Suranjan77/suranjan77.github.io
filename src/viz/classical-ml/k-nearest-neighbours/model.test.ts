import { describe, expect, it } from "vitest";
import { makeBlobs, type LabelledPoint } from "../shared/data";
import { accuracy, classify, distance, metrics, nearest, trainingAccuracy, unitBall } from "./model";

describe("k-nearest neighbours", () => {
  it("measures distance three ways", () => {
    expect(distance("l2", 0, 0, 3, 4)).toBe(5);
    expect(distance("l1", 0, 0, 3, -4)).toBe(7);
    expect(distance("linf", 1, 1, -2, 5)).toBe(4);
  });

  it("draws each unit ball on the unit sphere of its own distance", () => {
    for (const m of metrics) for (const [x, y] of unitBall(m)) expect(distance(m, 0, 0, x, y)).toBeCloseTo(1, 12);
  });

  const points: LabelledPoint[] = [
    { x: 0.5, y: 0, c: 0 },
    { x: 0, y: 1.1, c: 1 },
    { x: -1.2, y: 0, c: 1 },
    { x: 0.8, y: 0.8, c: 2 },
  ];

  it("finds neighbours nearest first, with the k-th one on the ball", () => {
    expect(nearest(points, 0, 0, 3, "l2")).toEqual([0, 1, 3]);
    const vote = classify(points, 0, 0, 3, "l2");
    expect(vote.radius).toBeCloseTo(Math.hypot(0.8, 0.8), 12);
    for (const i of vote.neighbours) expect(distance("l2", 0, 0, points[i].x, points[i].y)).toBeLessThanOrEqual(vote.radius + 1e-12);
  });

  it("lets the distance decide who counts as a neighbour", () => {
    // (0.8, 0.8) is nearer than (0, 1.1) under L∞ but further under L1.
    expect(nearest(points, 0, 0, 2, "linf")).toEqual([0, 3]);
    expect(nearest(points, 0, 0, 2, "l1")).toEqual([0, 1]);
  });

  it("breaks a tied vote in favour of the nearest neighbour", () => {
    const vote = classify(points, 0, 0, 2, "l2");
    expect(vote.votes).toEqual([1, 1, 0]);
    expect(vote.label).toBe(0);
    expect(classify(points, 0, 0, 3, "l2").label).toBe(0);
    expect(classify(points, -0.4, 0.4, 3, "l2").label).toBe(1);
  });

  const train = makeBlobs(2, 30);
  const test = makeBlobs(502, 100);

  it("memorises the training set at k = 1", () => {
    for (const m of metrics) expect(trainingAccuracy(train, 1, m)).toBe(1);
  });

  it("predicts unseen points best at a middling k", () => {
    const at = (k: number) => accuracy(train, test, k, "l2");
    expect(at(15)).toBeGreaterThan(at(1) + 0.05);
    expect(at(15)).toBeGreaterThan(at(75));
    expect(trainingAccuracy(train, 15, "l2")).toBeLessThan(1);
  });
});
