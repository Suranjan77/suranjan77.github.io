import type { Memory, ThreadRequest } from "./threads";

type Job = Omit<ThreadRequest, "desk" | "code" | "order" | "explore" | "keep">;
const box = (values: number[], written = true) => ({ values, written });

/* ---- one counter ---- */
export const COUNT_JOB: Job = { threads: 2, shared: { count: box([0]) }, data: {}, check: "count[0] == 4" };
export const COUNT_START = `def work(me, count):
    for person in range(2):
        ____
`;
export const COUNT_PLAIN = `def work(me, count):
    for person in range(2):
        count[0] += 1
`;
export const COUNT_WAY = COUNT_PLAIN.replace("count[0] += 1", "atomic_add(count, 0, 1)");

/* ---- one sum ---- */
export const NUMBERS = [5, 2, 8, 3];
/** The places hold whatever was there before, as on a GPU. */
export const SUM_JOB: Job = { threads: 4, shared: { part: box([41, 7, 88, 13], false) }, data: { numbers: { all: NUMBERS } }, check: "part[0] == 18" };
export const SUM_START = `def work(me, part, numbers):
    part[me] = numbers[me]
    step = 2
    while step > 0:
        if me < step:
            part[me] += part[me + step]
        step = step // 2
`;
export const SUM_WAY = `def work(me, part, numbers):
    part[me] = numbers[me]
    barrier()
    step = 2
    while step > 0:
        if me < step:
            part[me] += part[me + step]
        barrier()
        step = step // 2
`;

/* ---- many counts ---- */
export function votesJob(each: number): Job {
  // The same votes every time: a little uneven, as votes are.
  const own = Array.from({ length: 4 }, (_, t) => Array.from({ length: each }, (_, i) => [0, 2, 0, 1, 0, 2, 1][(t * 3 + i) % 7]));
  const total = [0, 0, 0];
  for (const v of own.flat()) total[v]++;
  return { threads: 4, shared: { count: box([0, 0, 0]) }, data: { votes: { own } }, check: total.map((n, i) => `count[${i}] == ${n}`).join(" and ") };
}
export const VOTES_START = `def work(me, count, votes):
    for vote in votes:
        atomic_add(count, vote, 1)
`;
export const VOTES_WAY = `def work(me, count, votes):
    mine = [0, 0, 0]
    for vote in votes:
        mine[vote] += 1
    for vote in range(3):
        atomic_add(count, vote, mine[vote])
`;

/* ---- the last seat ---- */
export const SEAT_JOB: Job = { threads: 2, shared: { seats: box([1]), sold: box([0, 0]) }, data: {}, check: "sum(sold) == 1" };
export type SeatProgram = { id: string; name: string; code: string };
export const SEATS: SeatProgram[] = [
  { id: "plain", name: "Program A", code: `def work(me, seats, sold):
    if seats[0] > 0:
        seats[0] -= 1
        sold[me] = 1
` },
  { id: "half", name: "Program B", code: `def work(me, seats, sold):
    if seats[0] > 0:
        atomic_add(seats, 0, -1)
        sold[me] = 1
` },
  { id: "whole", name: "Program C", code: `def work(me, seats, sold):
    before = atomic_add(seats, 0, -1)
    if before > 0:
        sold[me] = 1
` },
];
export const emptyMemory = (job: Job): Memory => job.shared;

/* ---- the lines in order: a block's own counters ---- */
export const ORDER_LINES = [
  "for vote in votes:\n    atomic_add(mine, vote, 1)",
  "barrier()   # wait",
  "if me < 3:\n    atomic_add(count, me, mine[me])",
  "if me < 3:\n    mine[me] = 0",
  "barrier()   # wait again",
];
export const ORDER_START = [0, 2, 1, 4, 3];
export const ORDER_WAY = [3, 1, 0, 4, 2];
export const orderCode = (lines: readonly number[]) => "def work(me, count, mine, votes):\n" + lines.map((l) => ORDER_LINES[l].split("\n").map((t) => `    ${t}`).join("\n")).join("\n") + "\n";
export const ORDER_JOB: Job = {
  threads: 4, shared: { count: box([0, 0, 0]), mine: box([6, 2, 9], false) },
  data: { votes: { own: [[0, 2], [0, 1], [0, 2], [1, 0]] } }, check: "count[0] == 4 and count[1] == 2 and count[2] == 2",
};
