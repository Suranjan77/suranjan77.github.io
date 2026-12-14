import { expect, it } from "vitest";
import { encode, train } from "./experiment";

it("counts all seams but consumes disjoint occurrences, including merged and non-BMP symbols", () => {
  const trace = train("aaaa", 2);
  expect(trace.rules[0]).toEqual({pair:["a","a"], seams:[1,2,3], consumed:[1,3]});
  expect(trace.snapshots[1]).toEqual(["aa","aa"]);
  expect(trace.rules[1].seams).toEqual([2]);
  expect(train("😀😀😀", 1).rules[0].seams).toEqual([1,2]);
});
it("learns ranked rules with first-position ties and applies them without fitting again", () => {
  const trace = train("low low lower", 2);
  expect(trace.rules.map(x=>x.pair)).toEqual([["l","o"],["lo","w"]]);
  expect(encode("low zz", trace.rules)).toEqual(["low"," ","z","z"]);
  expect(train(" a a", 1).tokens).toEqual([" a"," a"]);
  expect(train("", 200).tokens).toEqual([]);
  expect(train("e\u0301é", 0).tokens).toHaveLength(3);
});
