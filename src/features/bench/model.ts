/** The rules of the cards: what a student did by hand, what a program did, and how the two compare. */

export type Pair = readonly [number, number];
export type Move = (
  | { kind: "same"; a: number; b: number; same: boolean }
  | { kind: "put"; card: number; tray: number }
  | { kind: "open"; tray: number }
  | { kind: "hash" | "read"; card: number }
) & { line: number; names?: [string, string][] };
export type Counts = Record<"same" | "put" | "open" | "hash" | "read" | "trays", number>;
export type Answer = { kind: "none" } | { kind: "pair"; pair: [number, number] } | { kind: "odd"; text: string };
export type Reply = {
  answer: Answer | null;
  error: { type: string; text: string; line: number } | null;
  moves: Move[];
  counts: Counts;
  said: string;
};
export type Deck = { numbers: number[]; twins: Pair | null };

export const pairsOf = (n: number) => (n * (n - 1)) / 2;
export const key = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
export const samePair = (p: Pair, q: Pair) => key(...p) === key(...q);

/** The same cards every time for the same seed, so a link always shows the same row. */
export function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `n` different numbers, except that the twins are equal. */
export function deal(n: number, twins: Pair | null, seed = n, low = 100, high = 999): Deck {
  const next = random(seed);
  const used = new Set<number>();
  const numbers = Array.from({ length: n }, () => {
    let value: number;
    do value = low + Math.floor(next() * (high - low + 1));
    while (used.has(value));
    used.add(value);
    return value;
  });
  if (twins) numbers[twins[1]] = numbers[twins[0]];
  return { numbers, twins };
}

/* ---- by hand, two at a time ---- */

/** Pairs in the order they were tried. The twins are always the last pair left: the worst case. */
export function pairsState(n: number, tries: readonly Pair[]) {
  const tried = new Set(tries.map((p) => key(...p)));
  const found = tried.size === pairsOf(n) && tries.length > 0;
  return { tried, found, comparisons: tries.length, again: tries.length - tried.size, twins: found ? tries[tries.length - 1] : null };
}

/** Where the twins turn out to be: the pair found, or the first pair that was never tried. */
export function twinsAfter(n: number, tries: readonly Pair[]): Pair {
  const { tried, twins } = pairsState(n, tries);
  if (twins) return twins[0] < twins[1] ? twins : [twins[1], twins[0]];
  for (let b = n - 1; b > 0; b--) for (let a = b - 1; a >= 0; a--) if (!tried.has(key(a, b))) return [a, b];
  return [0, 1];
}

/** The pairs that have not been compared, card by card. */
export function remaining(n: number, tries: readonly Pair[]): Pair[] {
  const { tried } = pairsState(n, tries), left: Pair[] = [];
  for (let b = 1; b < n; b++) for (let a = 0; a < b; a++) if (!tried.has(key(a, b))) left.push([a, b]);
  return left;
}

/** What the last comparison has just shown: a repeat, a card that is finished with, half way, or the last pair. */
export function remark(n: number, tries: readonly Pair[]): string {
  const last = tries[tries.length - 1];
  if (!last) return "Each comparison draws a line between two cards.";
  const { tried } = pairsState(n, tries);
  const all = pairsOf(n), left = all - tried.size;
  if (tries.slice(0, -1).some((p) => samePair(p, last))) return `You compared cards ${Math.min(...last)} and ${Math.max(...last)} before. That was one more comparison, and ${left} pairs are still left.`;
  if (left === 1) return "Only one pair is left, and all the others were different.";
  const done = last.find((c) => {
    for (let o = 0; o < n; o++) if (o !== c && !tried.has(key(c, o))) return false;
    return true;
  });
  if (done !== undefined) return `Different. Card ${done} has now met every other card, so you can leave it out. ${left} pairs left.`;
  return `Cards ${last[0]} and ${last[1]} are different. ${left} pairs left.`;
}

/* ---- by hand, with trays ---- */

export type Put = { card: number; tray: number };
export function traysState(numbers: readonly number[], puts: readonly Put[], howMany = 10) {
  const trays: number[][] = Array.from({ length: howMany }, () => []);
  const compared: Pair[] = [];
  let found: Pair | null = null;
  let last = 0;
  for (const { card, tray } of puts) {
    if (found) break;
    last = 0;
    for (const other of trays[tray]) {
      compared.push([other, card]);
      last++;
      if (numbers[other] === numbers[card]) {
        found = [other, card];
        break;
      }
    }
    trays[tray].push(card);
  }
  const placed = new Set(puts.map((p) => p.card));
  return { trays, compared, comparisons: compared.length, last, found, placed, finished: !!found || placed.size === numbers.length };
}

/* ---- the program ---- */

export const comparisons = (moves: readonly Move[]): Pair[] =>
  moves.flatMap((m) => (m.kind === "same" ? [[m.a, m.b] as const] : []));

/** Every kind of step a program is charged for: comparing, putting away, opening a tray, going to a place. */
export const steps = (c: Counts) => c.same + c.put + c.open + c.hash;

export type Verdict = {
  kind: "works" | "broken" | "missed" | "wrong" | "error";
  /** The move at which the replay stops: the first one that breaks a rule, or the end. */
  at: number;
  title: string;
  text: string[];
};

const list = (p: Pair) => `${Math.min(...p)} and ${Math.max(...p)}`;
const times = (n: number) => `${n.toLocaleString("en-GB")} ${n === 1 ? "comparison" : "comparisons"}`;

/** Did the program do the job? A different order of work is not a mistake, only a broken rule is. */
export function judge(deck: Deck, reply: Reply): Verdict {
  const { moves, answer, error, counts } = reply;
  const n = deck.numbers.length;
  const end = moves.length;
  if (error) {
    const where = error.line ? `Line ${error.line}. ` : "";
    const help: Record<string, string> = {
      IndexError: `Check which list you indexed. The card positions run from 0 to ${n - 1}.${counts.trays === 10 ? " The trays use 0 to 9." : ""}`,
      NameError: "Check the spelling of the name on this line and where you first give it a value.",
      SyntaxError: "Check the punctuation on this line and the previous one. A loop or condition needs a colon at the end.",
      TypeError: "Check the values you’re using. A position is a number, while cards[i] gives the card at that position.",
      IndentationError: "Python reads the spaces at the start of a line. Lines that belong together start at the same place.",
      TabError: "Python reads the spaces at the start of a line. Lines that belong together start at the same place.",
      RecursionError: "The function keeps calling itself, and never stops.",
    };
    return {
      kind: "error", at: end, title: "The program stopped",
      text: [`${where}${error.type === "NotPossible" ? "" : `${error.type}: `}${error.text}`, ...(help[error.type] ? [help[error.type]] : [])],
    };
  }
  const self = moves.findIndex((m) => m.kind === "same" && m.a === m.b);
  if (self >= 0 && !(answer?.kind === "pair" && deck.twins && samePair(answer.pair, deck.twins))) {
    const m = moves[self] as Extract<Move, { kind: "same" }>;
    return { kind: "broken", at: self + 1, title: "One card, twice", text: [`At step ${self + 1} the code compared card ${m.a} with itself. A card always equals itself. Stop the inner loop before it reaches the current position.`] };
  }
  if (!answer || answer.kind === "odd") {
    const got = answer?.kind === "odd" ? answer.text : "nothing";
    return { kind: "wrong", at: end, title: "The result needs two positions", text: [`The code returned ${got}. Return the two places, for example: return j, i`] };
  }
  if (answer.kind === "none") {
    if (!deck.twins) return { kind: "works", at: end, title: "No match, and that is right", text: [`These cards are all different. It took ${times(counts.same)}.`] };
    const met = moves.findIndex((m) => m.kind === "same" && samePair([m.a, m.b], deck.twins!));
    if (met >= 0) return { kind: "broken", at: met + 1, title: "It walked past the match", text: [`At step ${met + 1} the two equal cards were side by side, cards ${list(deck.twins)}. Return the two positions as soon as the equality test succeeds.`] };
    return { kind: "missed", at: end, title: "It missed the match", text: [`It stopped after ${times(counts.same)}. The code never compared cards ${list(deck.twins)}.`] };
  }
  if (!deck.twins || !samePair(answer.pair, deck.twins)) {
    return { kind: "wrong", at: end, title: "Those two are not equal", text: [`The code said cards ${list(answer.pair)}. ${answer.pair[0] === answer.pair[1] ? "That is one card, twice." : "They are different. Check that the return line is inside the matching condition."}`] };
  }
  return { kind: "works", at: end, title: "It found the match", text: [`Cards ${list(deck.twins)}, after ${times(counts.same)}.`] };
}

/** The first place where the hand and the program did something else, for two at a time. */
export function firstDifference(hand: readonly Pair[], program: readonly Pair[]) {
  for (let i = 0; i < Math.min(hand.length, program.length); i++) {
    if (!samePair(hand[i], program[i])) return { step: i + 1, hand: hand[i], program: program[i] };
  }
  return null;
}

/** The first card that the program put somewhere else than the hand did. */
export function firstOtherTray(hand: readonly Put[], moves: readonly Move[]) {
  const where = new Map(hand.map((p) => [p.card, p.tray]));
  for (const m of moves) {
    if (m.kind === "put" && where.has(m.card) && where.get(m.card) !== m.tray) return { card: m.card, hand: where.get(m.card)!, program: m.tray };
  }
  return null;
}

/** What doubling did, in words, from the last ratio. */
export function growth(ratio: number) {
  if (ratio >= 3.5 && ratio < 4.5) return { name: "O(n²)", text: "Twice the cards, about four times the work." };
  if (ratio > 1.6 && ratio < 2.4) return { name: "O(n)", text: "Twice the cards, about twice the work." };
  return { name: "", text: `On the last doubling, the step count changed by a factor of ${ratio.toFixed(2)}.` };
}
