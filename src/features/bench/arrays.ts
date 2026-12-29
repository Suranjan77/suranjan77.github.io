export const series = [43, 35, 51, 47];
export const questions = [
  { slot: 1, prompt: "Select the box for the second minute (1:00 to 2:00).", hint: "The second minute is one slot to the right of index 0.",
    approach: "Index 0 holds minute 1. Follow the boxes to the right as time passes.",
    explanation: "From 1:00 to 2:00 Sam took 35 steps. Minute 2 is at index 1. In Python, steps[1] gives 35." },
  { slot: 3, prompt: "Which slot holds 47 steps? Select it.", hint: "Look for 47 inside a box, then read its index above.",
    approach: "Find the reading inside a box first. Its label tells you the index you would use to read it again.",
    explanation: "47 is the value. Its index is 3 because three counts come before it." },
  { slot: 2, prompt: "Which box does steps[2] read? Select it.", hint: "The number in brackets is the index. Look for index 2.",
    approach: "Python uses the number in brackets to choose a slot. Read the label above each count.",
    explanation: "steps[2] gives 51, the third minute’s count. Here the index is one less than the minute number." },
];
export const indexStart = `def steps_in(steps, minute):
    index = minute - ____
    return steps[index]`;
export const indexWay = indexStart.replace("____", "1");
export const growStart = `def grow(old):
    size = len(old)
    new = [None] * (2 * size)
    return new`;
export const copyLine = "new[:size] = old";
export const growWay = growStart.replace("    return", `    ${copyLine}\n    return`);

export type ArrayRequest = { desk: "arrays"; job: "lookup" | "grow"; code: string; series: number[] };
export type ArrayReply = {
  rows: { step: string; result: string; issue: string }[];
  error?: { line: number; text: string };
  said: string;
};
