import { describe, expect, it } from "vitest";
import { answer, BOXES, doubled } from "./boxes";
import { deal, firstDifference, firstOtherTray, growth, pairsOf, pairsState, remark, traysState, twinsAfter, remaining, type Pair, type Put } from "./model";

const every = (n: number): Pair[] => Array.from({ length: n }, (_, b) => Array.from({ length: b }, (_, a) => [a, b] as Pair)).flat();

describe("two at a time", () => {
  it("counts the pairs of 8, 16 and 32 cards", () => expect([8, 16, 32].map(pairsOf)).toEqual([28, 120, 496]));
  it("deals the worst case in any order: the twins are the last pair left", () => {
    for (const order of [every(8), every(8).reverse()]) {
      expect(pairsState(8, order.slice(0, 27)).found).toBe(false);
      expect(pairsState(8, order).found).toBe(true);
      expect(pairsState(8, order).twins).toEqual(order[27]);
    }
  });
  it("counts a pair tried again, and does not let it finish the job", () => {
    const tries = [...every(8).slice(0, 27), [0, 1] as Pair];
    expect(pairsState(8, tries)).toMatchObject({ comparisons: 28, again: 1, found: false });
  });
  it("agrees with the student's row about where the twins are", () => {
    expect(twinsAfter(8, every(8))).toEqual([6, 7]);
    const early = every(8).slice(0, 5);
    expect(early).not.toContainEqual(twinsAfter(8, early));
    expect(twinsAfter(8, [])).toEqual([6, 7]);
  });
});

describe("what a comparison shows", () => {
  const zero: Pair[] = Array.from({ length: 7 }, (_, i) => [0, i + 1]);
  it("a pair tried again", () => expect(remark(8, [[0, 1], [1, 0]])).toContain("before. That was one more"));
  it("a card that has met every other card", () => {
    expect(remark(8, zero.slice(0, 6))).toBe("Cards 0 and 6 are different. 22 pairs left.");
    expect(remark(8, zero)).toContain("Card 0 has now met every other card");
  });
  it("the last pair, which needs no looking", () => expect(remark(8, every(8).slice(0, 27))).toContain("Only one pair is left"));
  it("two cards that have not met", () => {
    expect(remaining(8, zero)[0]).toEqual([1, 2]);
    expect(remaining(8, every(8))).toEqual([]);
  });
});

describe("trays", () => {
  const { numbers } = deal(32, [10, 31]);
  const byDigit = numbers.map((n, card): Put => ({ card, tray: n % 10 }));
  it("deals different numbers and one pair of twins", () => {
    expect(new Set(numbers).size).toBe(31);
    expect(numbers[10]).toBe(numbers[31]);
  });
  it("finds the twins with far fewer comparisons when each card goes by its last digit", () => {
    const state = traysState(numbers, byDigit);
    expect(state.found).toEqual([10, 31]);
    expect(state.comparisons).toBeLessThan(100);
  });
  it("misses them when one twin goes in the wrong tray", () => {
    const wrong = byDigit.map((p) => (p.card === 31 ? { ...p, tray: (p.tray + 1) % 10 } : p));
    expect(traysState(numbers, wrong)).toMatchObject({ found: null, finished: true });
  });
  it("names the first card that the program put somewhere else", () => {
    const moves = byDigit.map((p) => ({ kind: "put" as const, card: p.card, tray: p.card === 3 ? 0 : p.tray, line: 1 }));
    expect(firstOtherTray([{ card: 3, tray: 7 }], moves)).toEqual({ card: 3, hand: 7, program: 0 });
    expect(firstOtherTray(byDigit.slice(0, 3), moves)).toBeNull();
  });
});

describe("mystery boxes", () => {
  it("gives away nothing but the student's own numbers", () => {
    const b = BOXES[1], runs = [100, 200].map((n) => ({ n, steps: b.steps(n) }));
    expect(answer(b, runs.slice(0, 1), "O(n)")).toContain("twice that number");
    expect(answer(b, runs.slice(0, 1), b.growth)).toContain("twice that number");
    expect(answer(b, runs, "O(n)")).toContain("× 4.0");
    expect(answer(b, runs, "O(n)")).not.toContain("O(n²)");
  });
  it("sends the student to larger numbers when a fixed cost hides the growth", () => {
    const e = BOXES[4], at = (n: number) => ({ n, steps: e.steps(n) });
    expect(answer(e, [at(100), at(200)], "O(1)")).toContain("much larger numbers");
    expect(at(200_000).steps / at(100_000).steps).toBeCloseTo(2, 1);
  });
  it("takes the largest doubling", () => expect(doubled([1, 2, 50, 100].map((n) => ({ n, steps: n })))!.map((r) => r.n)).toEqual([50, 100]));
});

describe("comparing", () => {
  it("does not mind which card is on the left", () => expect(firstDifference([[0, 1], [2, 1]], [[1, 0], [1, 2]])).toBeNull());
  it("finds the first step that differs", () => expect(firstDifference([[0, 1], [0, 2]], [[0, 1], [1, 2]])).toEqual({ step: 2, hand: [0, 2], program: [1, 2] }));
  it("names growth from a ratio", () => expect([4.02, 2, 1.1].map((r) => growth(r).name)).toEqual(["O(n²)", "O(n)", ""]));
});
