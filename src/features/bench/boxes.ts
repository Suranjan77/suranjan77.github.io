/** Mystery boxes: programs that show only how many steps they took. The student names how the steps grow. */

export const GROWTHS = ["O(1)", "O(log n)", "O(n)", "O(n²)"] as const;
export type Growth = (typeof GROWTHS)[number];
export type Box = { id: string; growth: Growth; explanation: string; steps: (n: number) => number; code: string };
export type Run = { n: number; steps: number };

export const BOXES: Box[] = [
  { id: "A", growth: "O(n)", explanation: "Each card needs 100 steps. Twice as many cards means twice as many groups of 100.", steps: (n) => 100 * n, code: "for card in cards:\n    polish(card)      # 100 steps for each card" },
  { id: "B", growth: "O(n²)", explanation: "Each card meets every earlier card. Doubling a large pile roughly doubles both the number of cards and the partners per card, so there are about four times as many pairs.", steps: (n) => (n * (n - 1)) / 2, code: "for i in range(n):\n    for j in range(i):\n        compare(cards[i], cards[j])" },
  { id: "C", growth: "O(log n)", explanation: "Each round costs 20 steps and halves the cards left. Doubling the starting size adds just one extra round, or 20 steps.", steps: (n) => 20 * (Math.floor(Math.log2(n)) + 1), code: "while n > 0:\n    look_in_the_middle()   # 20 steps\n    n = n // 2" },
  { id: "D", growth: "O(1)", explanation: "The program spends 5,000 steps getting ready and only uses the first card. Extra cards add no work.", steps: () => 5000, code: "warm_up()              # 5,000 steps\nreturn cards[0]" },
  { id: "E", growth: "O(n)", explanation: "The first 4,000 steps happen once. Each card adds 3 more. Compare 100,000 and 200,000 cards to see the per-card work outweigh the fixed cost.", steps: (n) => 3 * n + 4000, code: "warm_up()              # 4,000 steps\nfor card in cards:\n    look(card)         # 3 steps" },
];

/** Two of the student's own runs where one n is twice the other, the largest such pair. */
export function doubled(runs: readonly Run[]): [Run, Run] | null {
  const sorted = [...runs].sort((a, b) => b.n - a.n);
  for (const big of sorted) {
    const half = runs.find((r) => r.n * 2 === big.n);
    if (half) return [half, big];
  }
  return null;
}

const says: Record<Growth, string> = {
  "O(1)": "they would stay the same", "O(log n)": "there would be only a few more", "O(n)": "they would double", "O(n²)": "there would be four times as many",
};
const show = (n: number) => n.toLocaleString("en-GB");

/** The answer to a guess, with the reader's own numbers and not with the solution. */
export function answer(box: Box, runs: readonly Run[], guess: Growth): string {
  const pair = doubled(runs);
  if (!pair) return "We cannot tell yet. Try a number, and then twice that number.";
  const [half, big] = pair;
  if (guess === box.growth) return `${box.growth} fits. At ${show(half.n)} and ${show(big.n)} cards you measured ${show(half.steps)} and ${show(big.steps)} steps. See the rule below.`;
  if (!half.steps) return "The first run took zero steps. Try 100 and 200 cards to compare growth.";
  const ratio = big.steps / half.steps;
  const small = box.growth === "O(n)" && ratio < 1.9 ? " A fixed cost can hide the pattern. Try much larger numbers." : " Compare the change with another pattern.";
  return `Twice the cards, and ${show(half.steps)} steps became ${show(big.steps)}: × ${ratio.toFixed(1)}. With ${guess} ${says[guess]}.${small}`;
}
