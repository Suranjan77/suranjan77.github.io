import { number } from "./parts";
import type { Case } from "./Choose";
import { TillMeasure } from "./tide-counting-measures";

const costs = (n: number, steps: (size: number) => number, places: (size: number) => number) => [
  <TillMeasure key="steps" value={steps(n)} before={steps(5000)} unit="steps" />,
  <TillMeasure key="places" value={places(n)} before={places(5000)} unit="extra places" />,
];

/** The shop's till. */
export const till: Case = {
  title: "Catching repeat scans at the till",
  job: "A shop’s till must notice when the same barcode is scanned twice in one day. Compare the number of checks and the space each method needs at 5,000 and 20,000 scans.",
  sizes: [{ n: 5000, name: "5,000 codes" }, { n: 20000, name: "20,000 codes" }],
  ways: [
    { id: "pairs", name: "Compare every pair", facts: n => costs(n, size => size * (size - 1) / 2, () => 0), against: [
      "With 20,000 codes I make nearly 200 million pair checks. Why not spend the memory on a set?",
      "Four times as many codes means four times as many pairs. Does that fit the two totals?",
    ] },
    { id: "trays", name: "Ten trays by last digit", facts: n => costs(n, size => size * (size - 1) / 20, size => size + 10), against: [
      "Ten trays, a tenth of the work. Fine. And when the shop doubles again?",
      "Why ten? I would take 20,000 trays. What would that cost you?",
    ] },
    { id: "set", name: "A set", facts: n => costs(n, size => 2 * size, size => 2 * size), against: [
      "Memory costs money. Comparing every pair needs no extra storage. What do we gain by paying for a set?",
      "One look on average, you say. What about a bad day, when many codes land in the same place?",
      "The old way is already written, and it works. Why touch it?",
    ] },
  ],
  note: "Steps count the work of checking and keeping barcodes for one day with no repeats. The tray estimate assumes the last digits are evenly spread. Extra places are storage beyond the input.",
  interpret: (choice, n) => {
    const checks = number(n * (n - 1) / 2);
    if (choice === "pairs") return `No extra storage, but the last scan alone needs ${number(n - 1)} checks. Across the day that adds up to ${checks}.`;
    if (choice === "trays") return `Each tray holds about ${number(n / 10)} codes. Checking just one tray saves roughly nine checks in ten, but all ${number(n)} codes still need storage.`;
    return `A set calculates a number called a hash to locate each barcode. At about two steps per scan that’s ${number(2 * n)} steps, compared with ${checks} pair checks. The saving costs extra memory.`;
  },
  reconsider: [
    "Even the smaller day has 5,000 codes. Neither the trays nor the set fits in 1,000 extra places. Checking pairs uses the least storage.",
    "Every scan now goes to the same tray. It has to check all earlier codes, just like the pair search.",
    "With 40 codes there are only 40 × 39 ÷ 2 = 780 pairs. A simple scan may be good enough if memory is limited.",
    "A set can detect repeats, but it does not preserve scan order. Keep the original sequence if the manager needs it.",
  ],
  twistTitle: "The shop changes",
  twists: [
    "The till is old. It has room for only 1,000 more codes.",
    "Every code in this shop ends in 0.",
    "The shop is small now: 40 codes a day.",
    "The manager wants the day’s codes in order at closing time.",
  ],
  paper: {
    question: "A shop’s till checks each barcode against every barcode already scanned that day, one by one, before storing it. With 5,000 barcodes a day it was fast enough. The shop now scans 20,000. Explain what happens to the total work, and recommend a change.",
    conditions: "Explain your choice before opening the comparison.",
    points: [
      "Each new barcode is compared with every one stored, so the total work is O(n²).",
      "Four times the barcodes means about sixteen times the work.",
      "Store the barcodes in a set (a hash table) instead.",
      "Each check then takes O(1) on average, for the cost of more memory.",
    ],
  },
};
