import { expect, test } from "vitest";
import { memoryTrace } from "./intervention";

test("an output shutter does not erase stored memory, but a forget intervention does", () => {
  expect(memoryTrace(0.5, 3, 0)[3].c).toBe(0.125);
  expect(memoryTrace(0.5, 3, 1)[3]).toMatchObject({ c: 0.125, h: 0, o: 0 });
  expect(memoryTrace(0.5, 3, 1)[4].h).toBe(Math.tanh(0.0625));
  expect(memoryTrace(0.5, 3, 2)[4]).toMatchObject({ c: 0, h: 0, o: 1 });
  expect(memoryTrace(1, 3, 0)[7].c).toBe(1);
  expect(memoryTrace(0.5, 2, 3)[3].c).toBe(0.25);
});
