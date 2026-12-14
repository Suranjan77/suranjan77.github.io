import { describe, expect, it } from "vitest";
import { lineContacts } from "./model";

describe("first contact", () => {
  it("retains every minimum for flat contacts and keeps the Euclidean foot fixed", () => {
    expect(lineContacts([2, 1], 0, 0, Infinity).points).toEqual([[1, 0], [3, 0]]);
    expect(lineContacts([2, 2], 0, 0, Infinity).points).toEqual([[0, 0], [4, 0]]);
    expect(lineContacts([2, 2], 0, 0, 2).points).toEqual([[2, 0], [2, 0]]);
    expect(lineContacts([2, 2], 0, 1, Infinity).points).toEqual([[1, 1], [3, 1]]);
  });

  it("breaks a max-norm tie on either side of zero and retains a diagonal L1 tie", () => {
    expect(lineContacts([2, 1], 0.001, 0, Infinity).points[0][0]).toBeGreaterThan(2);
    expect(lineContacts([2, 1], -0.001, 0, Infinity).points[0][0]).toBeLessThan(2);
    expect(lineContacts([0, 1], 1, 0, 1).points).toEqual([[0, 0], [1, 1]]);
  });
});

it("finds a fresh positive-slope max-norm contact at the square corner", () => {
  const contact = lineContacts([1, 2], 0.5, -0.75, Infinity);
  expect(contact.radius).toBe(1.5);
  expect(contact.points).toEqual([[2.5, 0.5], [2.5, 0.5]]);
});
