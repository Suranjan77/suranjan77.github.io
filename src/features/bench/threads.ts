/** Threads that share memory: the hand-played race, the tree of additions, and what a program did. */

/* ---- by hand: two threads and one board ---- */

export type Racer = { hand: number | null; done: number };
export type Race = { board: number; racers: [Racer, Racer]; order: number[] };

/** Each move is a read, or the write that follows it. Adding one happens in the head. */
export function race(order: readonly number[], times: number): Race {
  let board = 0;
  const racers: [Racer, Racer] = [{ hand: null, done: 0 }, { hand: null, done: 0 }];
  const made: number[] = [];
  for (const who of order) {
    const r = racers[who];
    if (r.done === times) continue;
    if (r.hand === null) r.hand = board;
    else {
      board = r.hand + 1;
      r.hand = null;
      r.done++;
    }
    made.push(who);
  }
  return { board, racers, order: made };
}
export const raceOver = (r: Race, times: number) => r.racers.every((x) => x.done === times);

/** Every order in which two threads can make `steps` moves each. */
export function orders(steps: number): number[][] {
  const all: number[][] = [];
  const go = (path: number[], a: number, b: number) => {
    if (a + b === 0) all.push(path);
    if (a) go([...path, 0], a - 1, b);
    if (b) go([...path, 1], a, b - 1);
  };
  go([], steps, steps);
  return all;
}

export const DOORS = ["Door A", "Door B"] as const;
/** What a move has just shown. */
export function raceRemark(order: readonly number[], times: number): string {
  if (!order.length) return "Let either door read the board. Then decide who goes next.";
  const now = race(order, times), who = order[order.length - 1], me = now.racers[who], other = now.racers[1 - who];
  const name = DOORS[who], rival = DOORS[1 - who];
  if (me.hand !== null) {
    return other.hand === me.hand ? `Both doors have read ${me.hand}. Each of them is now going to write ${me.hand + 1}.`
      : other.hand !== null ? `${name} read ${me.hand}. ${rival} still plans to write ${other.hand + 1}, from an earlier look.` : `${name} read ${me.hand} and will write ${me.hand + 1}. The board does not change yet.`;
  }
  const before = race(order.slice(0, -1), times).board;
  if (now.board === before) return `${name} wrote ${now.board}, but the board already said ${now.board}. This person was not counted.`;
  if (now.board < before) return `${name} wrote ${now.board} over ${before}. It used an old number, so the count went backwards.`;
  return other.hand !== null ? `${name} wrote ${now.board}. ${rival} read ${other.hand} before that, and still has the old number in mind.` : `${name} wrote ${now.board}. Whoever reads next sees the new number.`;
}

/* ---- by hand: many numbers become one ---- */

export type Add = readonly [one: number, two: number];
/** One number in the tree: where it stands, its row (the round it was made in) and what it was made from. */
export type Sum = { value: number; round: number; x: number; from?: readonly [number, number]; used: boolean };
/** Additions that do not need each other's result share a round. `adds` names two sums by their place in the list. */
export function treeOf(numbers: readonly number[], adds: readonly Add[]) {
  const sums: Sum[] = numbers.map((value, x) => ({ value, round: 0, x, used: false }));
  for (const [a, b] of adds) {
    const one = sums[a], two = sums[b];
    if (!one || !two || a === b || one.used || two.used) continue;
    one.used = two.used = true;
    const round = Math.max(one.round, two.round) + 1, middle = (one.x + two.x) / 2;
    // Halfway between the two, unless another sum of this round is already there.
    const free = (x: number) => sums.every((s) => s.round !== round || Math.abs(s.x - x) > .9);
    const x = [middle, one.x, two.x, middle - 1, middle + 1].find((at) => at >= 0 && at < numbers.length && free(at)) ?? middle;
    sums.push({ value: one.value + two.value, round, x, from: [a, b], used: false });
  }
  const left = sums.flatMap((s, i) => (s.used ? [] : [i]));
  return { sums, left, finished: left.length === 1, rounds: Math.max(...sums.map(s => s.round)) };
}
export const fewestRounds = (n: number) => Math.ceil(Math.log2(n));

/* ---- a program ---- */

export type ThreadMove = {
  thread: number; kind: "read" | "write" | "atomic" | "barrier"; name: string | null; place: number | null;
  value: number | string | null; line: number; unwritten: boolean; names: [string, string][];
};
export type NextStep = { kind: string; name: string | null; place: number | null; line: number } | null;
export type ThreadReply = {
  moves: ThreadMove[]; count: number; visits: number;
  race: { name: string; place: number; threads: [number, number]; kinds: [string, string]; lines: [number, number] } | null;
  error: { type: string; text: string; line: number; thread: number } | null;
  stuck: boolean; order: number[]; shared: Record<string, (number | string)[]>; next: NextStep[]; finished: boolean; ok: boolean;
  orders: { results: boolean[]; complete: boolean } | null; said: string;
};
export type Memory = Record<string, { values: number[]; written: boolean }>;
export type ThreadRequest = {
  desk: "threads"; code: string; threads: number; shared: Memory;
  data: Record<string, { own: number[][] } | { all: number[] }>;
  order: number[] | null; check: string; explore: boolean; keep: number;
};

export type ThreadVerdict = { kind: "works" | "missed" | "broken" | "error"; at: number; title: string; text: string[] };
const who = (n: number) => `Worker ${n}`;
const did: Record<string, string> = { read: "reads", write: "writes", atomic: "adds to" };

/** The rule behind a wrong answer, if there is one: two threads, one place, and nothing that decides who is first. */
export function raceText(r: NonNullable<ThreadReply["race"]>) {
  const [a, b] = r.threads, [x, y] = r.kinds;
  return `${who(a)} ${did[x]} ${r.name}[${r.place}] and ${who(b)} ${did[y]} it, and nothing decides who is first.`;
}

/** `wrong` says what a wrong result means in this task. */
export function judgeThreads(reply: ThreadReply, wrong: (shared: ThreadReply["shared"]) => string): ThreadVerdict {
  const end = reply.moves.length;
  if (reply.error) {
    const { type, text, line } = reply.error;
    return { kind: "error", at: end, title: "The program stopped", text: [`${line ? `Line ${line}. ` : ""}${type === "NotPossible" ? "" : `${type}: `}${text}`, `Fix ${line ? "the highlighted line" : "the problem in the editor"} and run the program again.`] };
  }
  if (reply.stuck) {
    const waits = reply.next.findIndex((n) => n?.kind === "waiting"), gone = reply.next.findIndex((n) => n === null);
    return { kind: "broken", at: end, title: "They wait for ever", text: [`${who(waits)} reached a barrier after ${who(gone)} finished. Put the wait where every worker reaches it, including workers with nothing to add.`] };
  }
  const early = reply.moves.findIndex((m) => m.unwritten);
  if (early >= 0) {
    const m = reply.moves[early];
    return { kind: "broken", at: early + 1, title: "Too early", text: [`At step ${early + 1} ${who(m.thread)} ${m.kind === "atomic" ? `updated ${m.name}[${m.place}] starting from an old value` : `read ${m.value} from ${m.name}[${m.place}]`} before any thread wrote to that slot.`, "Look for the step that fills this slot. A barrier must come after that step and before anyone uses the value."] };
  }
  const { orders: tried } = reply;
  const bad = tried?.results.filter((ok) => !ok).length ?? 0;
  const how = tried && (tried.complete ? `There are ${tried.results.length} orders for these steps.` : `We tried ${tried.results.length} orders, drawn by chance.`);
  if (!reply.ok) {
    return {
      kind: "missed", at: end, title: bad && bad < tried!.results.length ? "Wrong in this order" : "Wrong",
      text: [wrong(reply.shared), ...(reply.race ? [raceText(reply.race)] : []), ...(tried ? [`${how} ${bad === tried.results.length ? "It is wrong in all of them." : `It is wrong in ${bad} of them, and right in ${tried.results.length - bad}.`}`] : [])],
    };
  }
  const title = tried?.complete ? "Right in every order" : tried ? "Right in all tested orders" : "Right in this order";
  return { kind: "works", at: end, title, text: [tried ? `${how} The answer was right ${tried.results.length === 1 ? "in it" : "in all of them"}.` : "Right.", ...(tried && !tried.complete ? ["The unchecked orders could still give a different result."] : []), ...(reply.race ? [`Look at this access: ${raceText(reply.race)}`] : [])] };
}

/** The shared memory after the first `at` moves. */
export function memoryAt(start: Memory, moves: readonly ThreadMove[], at: number) {
  const now = Object.fromEntries(Object.entries(start).map(([name, box]) => [name, box.values.map((value): { value: number | string; written: boolean } => ({ value, written: box.written }))]));
  for (const m of moves.slice(0, at)) if (m.name && m.place !== null && (m.kind === "write" || m.kind === "atomic")) now[m.name][m.place] = { value: m.value!, written: true };
  return now;
}
/** How often the threads went to the shared memory. */
export const visits = (moves: readonly { kind: string }[]) => moves.filter((m) => m.kind !== "barrier").length;
