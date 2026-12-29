import { describe, expect, it } from "vitest";
import { deadline, schedule } from "./model";

describe("priority inheritance", () => {
  it("moves Medium after Urgent without losing any work", () => {
    expect(schedule(60, false)).toMatchObject({ release: 64, finish: 84, remaining: -9 });
    expect(schedule(60, true)).toMatchObject({ release: 4, finish: 24, remaining: 51 });
    for (let medium = 0; medium <= 75; medium++) {
      for (const inherited of [true, false]) {
        const { runs, finish } = schedule(medium, inherited);
        let elapsed = 0;
        for (const job of runs) {
          expect(job.start).toBe(elapsed);
          elapsed += job.duration;
          if (job.name === "Urgent") expect(elapsed).toBe(finish);
        }
        expect(elapsed).toBe(medium + 24);
      }
    }
  });

  it("meets the deadline exactly at 51 ms of competing work", () => {
    expect(schedule(51, false).finish).toBe(deadline);
    expect(schedule(52, false).remaining).toBe(-1);
    expect(schedule(52, true).finish).toBe(24);
  });

  it("has identical schedules when Medium needs no time", () => {
    expect(schedule(0, true)).toEqual(schedule(0, false));
  });
});
