import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { comparisons, deal, judge, pairsOf, steps, type Pair, type Reply } from "./model";
import { oneLine, PAIRS_START, PAIRS_WAY, RIVALS, TRAYS_START, TRAYS_WAY } from "./programs";

/** The real Python of the page, with the real cards.py. */
let python: (request: string) => string;
beforeAll(async () => {
  const at = resolve("public/bench/python/314.0.8");
  const { loadPyodide } = await import(/* @vite-ignore */ pathToFileURL(resolve(at, "pyodide.mjs")).href);
  const pyodide = await loadPyodide({ indexURL: at });
  pyodide.runPython(readFileSync("public/bench/cards.py", "utf8"));
  python = pyodide.globals.get("run");
}, 60_000);

const run = (code: string, numbers: number[], closed = true, keep = 4000): Reply => JSON.parse(python(JSON.stringify({ code, numbers, closed, keep })));
const at = (n: number, twins: Pair | null) => deal(n, twins);
const verdict = (code: string, n: number, twins: Pair | null, closed = true) => {
  const deck = at(n, twins);
  return judge(deck, run(code, deck.numbers, closed));
};
const f = (body: string) => `def find_twin(cards):\n${body}`;
const rows = (n: number): (Pair | null)[] => [null, ...Array.from({ length: n }, (_, b) => Array.from({ length: b }, (_, a) => [a, b] as Pair)).flat()];

describe("programs that work", () => {
  it("find the twins wherever they are", () => {
    for (const twins of rows(8)) {
      expect(verdict(PAIRS_WAY, 8, twins).kind).toBe("works");
      expect(verdict(TRAYS_WAY, 8, twins, false).kind).toBe("works");
    }
  });
  it("write down every comparison with its line", () => {
    const { moves, counts } = run(PAIRS_WAY, at(8, null).numbers);
    expect(counts.same).toBe(28);
    expect(comparisons(moves).slice(0, 4)).toEqual([[1, 0], [2, 0], [2, 1], [3, 0]]);
    expect(moves.every((m) => m.line === 4)).toBe(true);
  });
  it("tell what i and j were at each step", () => {
    const { moves } = run(PAIRS_WAY, at(8, null).numbers);
    expect(moves[3].names).toEqual([["i", "3"], ["j", "0"]]);
    expect(run(oneLine("list"), at(8, null).numbers, false).moves[0].names).toEqual([["card", expect.stringMatching(/^card 1, number \d+$/)]]);
  });
  it("may work in another order, or name the cards and not the places", () => {
    expect(verdict(f("    for i in range(len(cards)):\n        for j in range(i + 1, len(cards)):\n            if cards[i] == cards[j]:\n                return [cards[i], cards[j]]"), 8, [2, 5]).kind).toBe("works");
  });
  it("count comparisons of the numbers too, in a loop, a list, a dictionary or a sort", () => {
    const numbers = at(8, null).numbers;
    expect(run(f("    for i in range(len(cards)):\n        for j in range(i):\n            if cards[i].number == cards[j].number:\n                return j, i"), numbers, false).counts.same).toBe(28);
    expect(run(f("    seen = []\n    for c in cards:\n        if c.number in seen: return 0, 0\n        seen.append(c.number)"), numbers, false).counts.same).toBe(28);
    expect(run(f("    seen = {}\n    for c in cards:\n        if c.number in seen: return seen[c.number], c.place\n        seen[c.number] = c.place"), at(8, [2, 5]).numbers, false).answer).toEqual({ kind: "pair", pair: [2, 5] });
    expect(run(f("    sorted(cards, key=lambda c: c.number)"), numbers, false).counts.same).toBeGreaterThan(6);
  });
});

describe("programs that do not", () => {
  it("stop at the first broken rule", () => {
    const self = verdict(f("    for i in range(len(cards)):\n        for j in range(len(cards)):\n            if cards[i] == cards[j]:\n                return i, j"), 8, [2, 5]);
    expect(self).toMatchObject({ kind: "broken", at: 1 });
    const past = verdict(f("    for i in range(len(cards)):\n        for j in range(i):\n            cards[i] == cards[j]"), 8, [0, 1]);
    expect(past).toMatchObject({ kind: "broken", at: 1 });
  });
  it("say which pair was never compared", () => {
    for (const { code } of RIVALS) expect(verdict(code, 8, [0, 7])).toMatchObject({ kind: "missed", text: [expect.stringContaining("0 and 7")] });
  });
  it("explain an error with its line", () => {
    expect(verdict(f("    return cards[8] == cards[0]"), 8, [2, 5])).toMatchObject({ kind: "error", text: [expect.stringContaining("Line 2. IndexError"), expect.stringContaining("0 to 7")] });
    expect(verdict("def find_twin(cards)\n    pass", 8, [2, 5]).text[0]).toContain("Line 1. SyntaxError");
    expect(verdict("x = 1", 8, [2, 5]).text[0]).toContain("no function called find_twin");
    expect(verdict(f("    return cards[0].number"), 8, [2, 5]).text[0]).toContain("cannot read these cards");
    expect(verdict(f("    return cards[0] < cards[1]"), 8, [2, 5]).text[0]).toContain("which is bigger");
  });
  it("reject an answer that is not two places", () => {
    expect(verdict(f("    return True"), 8, [2, 5]).kind).toBe("wrong");
    expect(verdict(f("    return 1, 2"), 8, [2, 5]).kind).toBe("wrong");
  });
  it("cannot be handed in as they start", () => {
    expect(verdict(PAIRS_START, 8, [2, 5]).kind).toBe("error");
    expect(verdict(TRAYS_START, 8, [2, 5], false).kind).toBe("error");
  });
});

describe("each program to beat", () => {
  it("fails on some rows and works on others", () => {
    for (const { code } of RIVALS) {
      const results = rows(8).map((twins) => verdict(code, 8, twins).kind);
      expect(results).toContain("works");
      expect(results).toContain("missed");
    }
  });
});

describe("doubling", () => {
  const ratios = (code: string, closed = false) => {
    const work = [100, 200, 400, 800].map((n) => steps(run(code, deal(n, null, n, 1000, 999_999).numbers, closed, 0).counts));
    return work.slice(1).map((w, i) => w / work[i]);
  };
  it("costs four times as much two at a time", () => {
    expect(run(PAIRS_WAY, deal(800, null, 1, 1000, 999_999).numbers, true, 0).counts.same).toBe(pairsOf(800));
    expect(ratios(PAIRS_WAY, true).at(-1)).toBeCloseTo(4, 1);
  });
  it("still heads for four times with ten trays, and only twice with a tray for each card", () => {
    expect(ratios(TRAYS_WAY).at(-1)).toBeGreaterThan(3.3);
    expect(ratios(TRAYS_WAY.replace("new_trays(10)", "new_trays(len(cards))").replace("% 10", "% len(cards)")).at(-1)).toBeLessThan(2.3);
  });
  it("shows the loop hidden in one word", () => {
    const { counts, moves } = run(oneLine("list"), at(8, null).numbers, false);
    expect(counts.same).toBe(28);
    expect(moves.every((m) => m.line === 4)).toBe(true);
    expect(run(oneLine("set"), at(8, null).numbers, false).counts).toMatchObject({ same: 0, hash: 16 });
    expect(ratios(oneLine("set")).at(-1)).toBeCloseTo(2, 1);
  });
});
