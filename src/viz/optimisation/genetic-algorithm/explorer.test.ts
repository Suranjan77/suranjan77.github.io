import { expect, it } from "vitest";
import { bitMaskScore, breedMasks, maskPopulation, maskTournament, runMaskGenerations } from "./model";

it("preserves crossover provenance and changes a shared zero only by mutation", () => {
  const [a, b] = maskPopulation;
  const mutation = Array.from({ length: 8 }, (_, i) => i === 4);
  const child = breedMasks(a, b, 2, mutation);
  expect(child.inherited).toBe("11110000");
  expect(child.child).toBe("11111000");
  expect(child.after - child.before).toBeCloseTo(.85);
  expect(breedMasks(b, a, 2, []).inherited).toBe("00000000");
});

it("replays logged random choices and handles zero and full mutation", () => {
  const [one, two] = runMaskGenerations(2, 0, true, 5);
  expect(one.births.every(birth => birth.child === birth.inherited)).toBe(true);
  expect(two.previous).toEqual(one.population);
  expect(one.population[one.dropped!]).toBe(maskPopulation[one.eliteIndex!]);
  expect(Math.max(...one.population.map(bitMaskScore))).toBeGreaterThanOrEqual(Math.max(...maskPopulation.map(bitMaskScore)));
  expect(maskTournament(["11000000", "00110000"], [1, 0])).toBe(0);
  expect(runMaskGenerations(1, 0, true, 5)[0]).toEqual(one);
  const [full] = runMaskGenerations(1, 1, false, 5);
  expect(full.births[0].draws).toEqual(one.births[0].draws);
  expect([...full.births[0].child].every((bit, i) => bit !== full.births[0].inherited[i])).toBe(true);
});
