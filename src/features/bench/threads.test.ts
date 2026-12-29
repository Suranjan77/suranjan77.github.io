import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import * as P from "./thread-programs";
import { fewestRounds, judgeThreads, memoryAt, orders, race, raceOver, raceRemark, treeOf, visits, type Add, type ThreadReply, type ThreadRequest } from "./threads";

let python: (request: string) => string;
beforeAll(async () => {
  const at = resolve("public/bench/python/314.0.8");
  const { loadPyodide } = await import(/* @vite-ignore */ pathToFileURL(resolve(at, "pyodide.mjs")).href);
  const pyodide = await loadPyodide({ indexURL: at });
  pyodide.runPython(readFileSync("public/bench/threads.py", "utf8"));
  python = pyodide.globals.get("run");
}, 60_000);
type Job = Omit<ThreadRequest, "desk" | "code" | "order" | "explore" | "keep">;
const run = (job: Job, code: string, more: Partial<ThreadRequest> = {}): ThreadReply => JSON.parse(python(JSON.stringify({ desk: "threads", ...job, code, order: null, explore: true, keep: 4000, ...more })));
const verdict = (r: ThreadReply) => judgeThreads(r, () => "wrong");
const good = (r: ThreadReply) => r.orders!.results.filter(Boolean).length;
const count = (body: string) => `def work(me, count):\n${body}`;

describe("two threads and one board, by hand", () => {
  it("loses a count when both read first", () => expect(race([0, 1, 0, 1], 1).board).toBe(1));
  it("has six orders for one count each, and two of them are right", () => {
    const all = orders(2);
    expect(all).toHaveLength(6);
    expect(all.filter((o) => race(o, 1).board === 2)).toEqual([[0, 0, 1, 1], [1, 1, 0, 0]]);
  });
  it("can go down to 2 with three each, and no lower", () => {
    const boards = orders(6).map((o) => race(o, 3).board);
    expect(Math.min(...boards)).toBe(2);
    expect(Math.max(...boards)).toBe(6);
  });
  it("leaves out a move of a thread that has finished", () => {
    const r = race([0, 0, 0, 1, 1], 1);
    expect(r.order).toEqual([0, 0, 1, 1]);
    expect(raceOver(r, 1)).toBe(true);
  });
  it("says what has just happened", () => {
    expect(raceRemark([0, 1], 3)).toContain("Both doors have read 0");
    expect(raceRemark([0, 1, 0, 1], 3)).toContain("This person was not counted");
    expect(raceRemark([0, 1, 0, 0], 3)).toContain("still plans to write 1, from an earlier look");
    expect(raceRemark([0, 1, 1, 1, 1, 0], 3)).toContain("wrote 1 over 2");
  });
});

describe("adding in a tree, by hand", () => {
  const numbers = [5, 2, 8, 3];
  const adds: Add[] = [[0, 2], [1, 3], [4, 5]];
  it("needs two rounds for four numbers", () => {
    const tree = treeOf(numbers, adds);
    expect(tree).toMatchObject({ finished: true, rounds: 2 });
    expect(tree.sums.at(-1)!.value).toBe(18);
  });
  it("needs three rounds with one long total", () => expect(treeOf(numbers, [[0, 1], [4, 2], [5, 3]])).toMatchObject({ finished: true, rounds: 3 }));
  it("uses a number once, and never draws two sums of a round in one place", () => {
    expect(treeOf(numbers, [[0, 2], [0, 1]]).left).toEqual([1, 3, 4]);
    const row = treeOf(numbers, [[0, 3], [1, 2]]).sums.filter((s) => s.round === 1).map((s) => s.x);
    expect(new Set(row).size).toBe(2);
  });
  it("needs one round more for twice the numbers", () => expect([4, 8, 16].map(fewestRounds)).toEqual([2, 3, 4]));
});

describe("one counter, in Python", () => {
  it("shows += as a read and a write", () => {
    const r = run(P.COUNT_JOB, P.COUNT_PLAIN);
    expect(r.moves.slice(0, 3).map((m) => [m.thread, m.kind, m.value])).toEqual([[0, "read", 0], [1, "read", 0], [0, "write", 1]]);
    expect(r.moves.every((m) => m.line === 3)).toBe(true);
    expect(r.orders).toMatchObject({ complete: true });
    expect(r.orders!.results).toHaveLength(70);
    expect(good(r)).toBeGreaterThan(0);
    expect(verdict(r)).toMatchObject({ kind: "missed", title: "Wrong in this order" });
    expect(verdict(r).text.join(" ")).toContain("nothing decides who is first");
  });
  it("is the same written in three lines", () => {
    const r = run(P.COUNT_JOB, count("    for p in range(2):\n        mine = count[0]\n        mine = mine + 1\n        count[0] = mine\n"));
    expect(good(r)).toBe(good(run(P.COUNT_JOB, P.COUNT_PLAIN)));
    expect(r.moves[0].names).toContainEqual(["mine", "1"]);
  });
  it("is right in all six orders with atomic_add", () => {
    const r = run(P.COUNT_JOB, P.COUNT_WAY);
    expect(r.orders!.results).toEqual(Array(6).fill(true));
    expect(r.race).toBeNull();
    expect(verdict(r).kind).toBe("works");
  });
  it("does not start out right", () => expect(verdict(run(P.COUNT_JOB, P.COUNT_START)).kind).toBe("error"));
  it("explains errors in plain words, with the line", () => {
    expect(verdict(run(P.COUNT_JOB, count("    count[1] += 1\n"))).text[0]).toContain("Line 2. IndexError: there is no count[1]");
    expect(verdict(run(P.COUNT_JOB, count("    atomic_add(count[0], 1)\n"))).text[0]).toContain("atomic_add needs three things");
    expect(verdict(run(P.COUNT_JOB, count("    x = [count[0] for i in range(2)]\n"))).text[0]).toContain("directly in work");
    expect(verdict(run(P.COUNT_JOB, count("    count += 1\n"))).text[0]).toContain("one place");
    expect(verdict(run(P.COUNT_JOB, "def work(me):\n    pass\n")).text[0]).toContain("def work(me, count)");
    expect(verdict(run(P.COUNT_JOB, count("    while True:\n        count[0] += 1\n"))).text[0]).toContain("still not finished");
  });
  it("lets the student use other names", () => expect(verdict(run(P.COUNT_JOB, "def work(i, board):\n    for p in range(2):\n        atomic_add(board, 0, 1)\n")).kind).toBe("works"));
});

describe("one sum, with a barrier", () => {
  it("reads too early without one", () => {
    const v = verdict(run(P.SUM_JOB, P.SUM_START));
    expect(v).toMatchObject({ kind: "broken", title: "Too early" });
  });
  it("still races with only the first one", () => {
    const r = run(P.SUM_JOB, P.SUM_START.replace("numbers[me]\n", "numbers[me]\n    barrier()\n"));
    expect(r.ok).toBe(false);
    expect(verdict(r).kind).toBe("missed");
  });
  it("is right in every order with both", () => {
    const r = run(P.SUM_JOB, P.SUM_WAY);
    expect(r.orders).toMatchObject({ complete: true });
    expect(good(r)).toBe(480);
    expect(r.race).toBeNull();
    expect(r.shared.part[0]).toBe(18);
  });
  it("waits for ever when somebody does not come", () => {
    const v = verdict(run(P.SUM_JOB, P.SUM_WAY.replace("            part[me] += part[me + step]\n        barrier()", "            part[me] += part[me + step]\n            barrier()")));
    expect(v).toMatchObject({ kind: "broken", title: "They wait for ever" });
  });
  it("shows the memory after each move", () => {
    const { moves } = run(P.SUM_JOB, P.SUM_WAY);
    expect(memoryAt(P.SUM_JOB.shared, moves, 0).part[0]).toEqual({ value: 41, written: false });
    expect(memoryAt(P.SUM_JOB.shared, moves, moves.length).part[0]).toEqual({ value: 18, written: true });
  });
  it("counts shared visits without counting barriers or keeping the replay", () => {
    const full = run(P.SUM_JOB, P.SUM_WAY, { explore: false });
    const summary = run(P.SUM_JOB, P.SUM_WAY, { explore: false, keep: 0 });
    expect(summary.moves).toHaveLength(0);
    expect(summary.visits).toBe(visits(full.moves));
    expect(summary.visits).toBeLessThan(summary.count);
  });
});

describe("many counts", () => {
  it("is right both ways, with fewer visits when each counts at home", () => {
    const all = run(P.votesJob(5), P.VOTES_START), own = run(P.votesJob(5), P.VOTES_WAY);
    expect(all.ok && own.ok).toBe(true);
    expect([visits(all.moves), visits(own.moves)]).toEqual([20, 12]);
    expect(all.orders).toMatchObject({ complete: false });
    expect(good(own)).toBe(300);
  });
  it("keeps its 12 visits for a thousand votes", () => {
    const more = { explore: false, keep: 0 };
    expect(run(P.votesJob(1000), P.VOTES_START, more).count).toBe(4000);
    expect(run(P.votesJob(1000), P.VOTES_WAY, more)).toMatchObject({ count: 12, ok: true });
  });
});

describe("the lines in order", () => {
  const go = (lines: number[]) => run(P.ORDER_JOB, P.orderCode(lines));
  it("does not start out right", () => expect(verdict(go(P.ORDER_START)).kind).not.toBe("works"));
  it("is right as zero, wait, count, wait, add up, and in no other order", () => {
    const all = (rest: number[]): number[][] => (rest.length ? rest.flatMap((x) => all(rest.filter((y) => y !== x)).map((p) => [x, ...p])) : [[]]);
    const right = all([0, 1, 2, 3, 4]).filter((lines) => verdict(go(lines)).kind === "works").map((l) => l.map((x) => (x === 4 ? 1 : x)).join());
    expect([...new Set(right)]).toEqual([P.ORDER_WAY.map((x) => (x === 4 ? 1 : x)).join()]);
  }, 60_000);
});

describe("the last seat", () => {
  it("is sold twice by A and B in some orders, and never by C", () => {
    const [a, b, c] = P.SEATS.map(({ code }) => run(P.SEAT_JOB, code));
    for (const r of [a, b]) {
      expect(good(r)).toBeGreaterThan(0);
      expect(good(r)).toBeLessThan(r.orders!.results.length);
    }
    expect(good(c)).toBe(c.orders!.results.length);
  });
  it("goes on one move at a time, in the order the student chooses", () => {
    const r = run(P.SEAT_JOB, P.SEATS[1].code, { order: [0, 1], explore: false });
    expect(r.moves).toHaveLength(2);
    expect(r.next.map((n) => n?.kind)).toEqual(["atomic", "atomic"]);
    expect(run(P.SEAT_JOB, P.SEATS[1].code, { order: [0, 1, 0, 1, 0, 1], explore: false })).toMatchObject({ finished: true, ok: false, shared: { sold: [1, 1] } });
  });
});
