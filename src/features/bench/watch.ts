import type { Case } from "./Choose";
import { growth, type GrowthRule } from "./array-growth";

const number = (n: number) => n.toLocaleString("en-GB");

function facts(rule: GrowthRule) {
  return (n: number) => {
    const { copies, capacity } = growth(n, rule);
    return [`${number(copies)} old readings copied`, `${number(capacity - n)} empty places`];
  };
}

export const watch: Case = {
  title: "Storage for a walk or a hike",
  job: "The watch records heart rate once a second. A 10-minute walk gives 600 readings. Starting with 16 slots, how should the watch grow its storage when it runs out?",
  sizes: [{ n: 600, name: "10 minutes" }, { n: 14400, name: "4 hours" }, { n: 8193, name: "8,193 readings" }, { n: 16385, name: "16,385 readings" }],
  ways: [
    { id: "fixed", name: "Add 100", facts: facts("+100"), against: [
      "I get just 100 new places for each copy of the whole block. What happens as the hike gets longer?",
      "I always copy the same 100 readings, so the work per append stays level. Do you agree?",
    ] },
    { id: "double", name: "Double", facts: facts("×2"), against: [
      "Doubling wastes memory. How many places sit empty just after reading 16,385?",
      "You promised me a cheap append. How many old readings do I move for that one append?",
    ] },
    { id: "triple", name: "Triple", facts: facts("×3"), against: [
      "Look at the space left after four hours. What happens if the watch has room for only 20,000 readings?",
      "If tripling uses more space, why does it leave fewer empty places than doubling at 8,193?",
    ] },
  ],
  note: "Choose a recording length to compare the rules. Copies count every old reading moved along the way. Empty places measure spare space when the recording ends.",
  interpret: (choice, n) => {
    const rule = choice === "fixed" ? "+100" : choice === "double" ? "×2" : "×3";
    const { copies, capacity } = growth(n, rule);
    const lastCopy = copies - growth(n - 1, rule).copies;
    if (lastCopy > 0) {
      return `Reading ${number(n)} just filled the first slot beyond the old limit. That append alone moved ${number(lastCopy)} readings and left ${number(capacity - n)} free slots.`;
    }
    if (rule === "+100") {
      return `The watch moved ${number(copies)} readings to record ${number(n)}. Each resize gives you 100 slots and copies the whole old block. Compare the walk and the hike to see the work add up.`;
    }
    return `This recording used ${number(n)} of ${number(capacity)} slots, with about ${number(Math.round(100 * copies / n) / 100)} copies per reading on average. Try a size just past a resize to see how many copies one reading can trigger.`;
  },
  twistTitle: "A different recording",
  twists: [
    "The coach wants exactly 3,600 readings. Can you avoid copying altogether?",
    "No single append may move more than 500 readings. Does a low average settle that?",
  ],
  reconsider: [
    "If you know the count in advance, think about how many slots to allocate before the first reading arrives.",
    "Compare the old block’s size at a resize with the limit of 500. The whole old block moves during that single append.",
  ],
  paper: {
    question: "A fitness watch adds a heart-rate reading to an array every second. When the array is full, a new one with 100 more places is made and every reading is copied into it. After a few hours, recording is slow. Explain why, recommend a change, and give one drawback of it.",
    conditions: "Explain your choice before opening the comparison.",
    points: [
      "Each growth copies every reading already stored.",
      "The block fills every 100 readings. The copies get longer each time, giving quadratic total work.",
      "Doubling buys twice as many appends between successive grows, keeping the amortised cost constant.",
      "Just after doubling, almost half the places can be empty.",
    ],
  },
};
