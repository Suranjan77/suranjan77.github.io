import { describe, expect, it } from "vitest";
import { getLesson } from "./index";
import { train } from "@/viz/llms/tokenisation-bpe/experiment";

const lesson = getLesson("tokenisation-bpe");

describe("tokenisation-bpe curriculum", () => {
  it("retains four entry links and gives each an action and a checkable claim", () => {
    expect(lesson.steps?.map(s=>s.title)).toEqual(["Start from characters","Merge a repeated pair","Reuse the rules","Inspect digits"]);
    for (const step of lesson.steps ?? []) {
      expect(step.prompt.length).toBeGreaterThan(10);
      expect(step.observe.length).toBeGreaterThan(10);
      expect(step.claim?.length).toBeGreaterThan(10);
    }
  });
  it("distinguishes fitting from applying ranked rules", () => {
    expect(lesson.question).toBe("What does a language model actually read?");
    expect(lesson.interaction).toMatch(/merge the most frequent.*learned rules/);
    expect(lesson.assumptions?.join(" ")).toMatch(/Unicode code point.*Spaces participate.*left to right/);
    expect(lesson.steps?.[2].claim).toMatch(/do not retrain/);
  });
  it("matches the worked opening and overlapping example", () => {
    expect(train("low low lower",1).rules[0].seams).toHaveLength(3);
    expect(train("aaaa",1).rules[0].consumed).toEqual([1,3]);
    expect(lesson.steps?.[1].observe).toMatch(/first and third/);
  });
});
