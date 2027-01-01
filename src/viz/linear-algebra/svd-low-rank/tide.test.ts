import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { decompose, inspect, size } from "./experiment";
import { inputFor, jobs } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/svd-low-rank.wasm"));
const scene = () => run(new WebAssembly.Instance(built).exports as unknown as Exports, 2100);
const view = [0, 0, 1000, 500];

it("each replay starts outside its target and has a solvable route", () => {
  for (let replay = 0; replay < 4; replay++) {
    for (const job of jobs(replay)) {
      expect(job.won(job.start.motif, job.start.rank, false)).toBe(false);
      const ranks = Array.from({ length: size + 1 }, (_, rank) => rank);
      expect(ranks.some(rank => job.won(job.start.motif, rank, true))).toBe(true);
      if (job.start.motif === 2) expect(ranks.some(rank => job.won(2, rank, false))).toBe(false);
    }
  }
});

it("pixel picks expose the experiment's rank-one change in either layout and mode", () => {
  for (const motif of [0, 1, 2]) {
    const result = decompose(motif);
    for (const narrow of [false, true]) for (const mode of [0, 1]) for (const rank of [0, 1, 2, 7, 15, 16, 32]) {
      const values = inputFor(motif, rank, mode, 1000, narrow, false);
      const output = scene().frame([...values, ...view], 0);
      const marks = marksOf(output);
      expect(marks).toHaveLength(8);
      const expected = inspect(result, rank);
      expect(marks[0].v).toBeCloseTo(expected.before[1000], 4);
      expect(marks[1].v).toBeCloseTo(expected.delta[1000], 4);
      expect(marks[2].v).toBeCloseTo(expected.image[1000], 4);
      expect(marks[3].v).toBeCloseTo(expected.cost.factored, 4);
      if (rank === 0) {
        expect(marks[4].v).toBe(0);
        expect(marks[5].v).toBe(0);
      } else {
        expect(marks[4].v).toBeCloseTo(result.factors.u[rank - 1][1000 >> 5], 4);
        expect(marks[5].v).toBeCloseTo(result.factors.v[rank - 1][1000 % 32], 4);
      }
    }
  }
});
