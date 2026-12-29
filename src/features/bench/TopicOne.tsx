"use client";

import dynamic from "next/dynamic";
import { catalogue } from "./catalogue";

import { PairsByHand, TraysByHand } from "./ByHand";
import { deal, pairsOf, pairsState, twinsAfter } from "./model";
import { PAIRS_START, PAIRS_WAY, TRAYS_START, TRAYS_WAY } from "./programs";
import Session, { argued } from "./Session";
import { fresh, useWork, type Work } from "./store";
import { till } from "./till";

const Choose = dynamic(() => import("./Choose"), { loading: () => <p role="status">Loading the comparison…</p> });
const MysteryBoxes = dynamic(() => import("./MysteryBoxes"));
const BreakIt = dynamic(() => import("./BreakIt"));
const OneWord = dynamic(() => import("./OneWord"));
const CodeDesk = dynamic(() => import("./CodeDesk"), {
  loading: () => <p role="status">Loading the code editor…</p>,
});

function asText(work: Work) {
  const lines: string[] = [];
  for (const n of [4, 8, 16, 32]) {
    const tries = work.pairs[n] ?? [];
    if (tries.length) lines.push(`By hand, ${n} cards, two at a time: ${tries.length} comparisons${pairsState(n, tries).found ? ", found" : ""} (${pairsOf(n)} distinct pairs).`);
    if (work.puts[n]?.length) lines.push(`By hand, ${n} cards, with trays: ${work.puts[n].length} cards put away.`);
  }
  for (const d of work.doubled) lines.push("", `${d.name}, when the cards double:`, ...d.rows.map((r) => `  ${r.n} cards: ${r.steps.toLocaleString("en-GB")} steps`));
  if (work.pairsCode !== PAIRS_START) lines.push("", "My program, two at a time:", "", work.pairsCode);
  if (work.traysCode !== TRAYS_START) lines.push("", "My program, with trays:", "", work.traysCode);
  return [...lines, ...argued(till, work)];
}

const goals = {
  pairs: "A game checks its shop catalogue for duplicate items as it loads. Counting comparisons explains why a bigger shop can make players wait.",
  "pairs-code": "A duplicate search needs to cover every pair. Two loops can do that without comparing a card with itself or checking a pair twice.",
  break: "Testing a search means looking for matches it misses. A single unchecked pair can let a duplicate slip through.",
  boxes: "Measuring how the step count changes when the input doubles helps predict whether a program can handle a much larger job.",
  trays: "Grouping numbers by their last digit cuts down the search for duplicates. Two equal numbers always land in the same group.",
  "trays-code": "A program can use the last digit of a number to go straight to the right tray. That saves checking cards in the other nine.",
  word: "Python’s “in” checks whether an item is already stored. Choosing a set instead of a list can save thousands of comparisons.",
  choose: "A busy checkout needs to catch repeat scans quickly. A method that saves checks may need more memory to store barcodes.",
} satisfies Record<(typeof catalogue.TopicOne.parts)[number][0], string>;

const lesson = catalogue.TopicOne;

export default function TopicOne() {
  const { work, change, clear } = useWork("bench-" + lesson.slug, fresh, "bench-dsa-1");
  const doubled = (name: string) => (rows: { n: number; steps: number }[]) => change((w) => ({ doubled: [...w.doubled.filter((d) => d.name !== name), { name, rows }] }));
  const hand = work.pairs[8] ?? [], puts = work.puts[8] ?? [];

  return (
    <Session title={lesson.title} goals={goals} parts={lesson.parts} chapters={lesson.chapters} file={lesson.slug + ".txt"} text={() => asText(work)} onClear={clear}>
      {(part, go) => <>
        {part === "pairs" && <PairsByHand work={work} change={change} go={go} />}
        {part === "pairs-code" && <CodeDesk kind="pairs" title="Checking each pair once in Python" job="The eight cards are numbered 0 to 7 by position. For card 3, the earlier positions are 0, 1 and 2. Fill both gaps so the program compares each card with all earlier cards."
          deck={deal(8, twinsAfter(8, hand))} hand={hand} code={work.pairsCode} onCode={(pairsCode) => change({ pairsCode })} start={PAIRS_START}
          hints={[
            ["Hint 1: in words", "i is the card in your hand.\nj goes through every card that lies before it.\nThen the two cards i and j are compared."],
            ["Hint 2: an example", "If i is 3, the cards before it are 0, 1 and 2.\nrange(3) gives 0, 1 and 2.\nSo for any i it is range( ? )"],
            ["Hint 3: one whole way", PAIRS_WAY, PAIRS_WAY],
          ]}
          onDoubled={doubled("Two at a time")}
          afterDoubling={<p>A complete pair search checks 800 × 799 ÷ 2 = 319,600 pairs. A smaller count may mean the loop skipped some pairs. Test another placement in the next step, Find a missed pair.</p>} />}
        {part === "break" && <BreakIt work={work} change={change} />}
        {part === "boxes" && <MysteryBoxes work={work} change={change} />}
        {part === "trays" && <TraysByHand work={work} change={change} go={go} />}
        {part === "trays-code" && <CodeDesk kind="trays" title="Looking up a tray in Python" job="There are ten trays numbered 0 to 9. For example, 47 belongs in tray 7. Fill both gaps to pick the tray and compare the new card with each card already there."
          deck={deal(8, [2, 7], 48)} handPuts={puts} code={work.traysCode} onCode={(traysCode) => change({ traysCode })} start={TRAYS_START}
          hints={[
            ["Hint 1: in words", "Use the last digit as the tray number.\nThen loop over the cards stored in that tray."],
            ["Hint 2: the last digit", "card.number is the number on the card.\n347 % 10 is 7: what is left after taking away all the tens."],
            ["Hint 3: one whole way", TRAYS_WAY, TRAYS_WAY],
          ]}
          onDoubled={doubled("With trays")}
          afterDoubling={<p>Ten evenly filled trays cut the comparisons to about a tenth. The trays also fill up as the input grows, so twice as many cards can still take nearly four times the work.</p>} />}
        {part === "word" && <OneWord work={work} change={change} go={go} />}
        {part === "choose" && <Choose of={till} work={work} change={change} />}
      </>}
    </Session>
  );
}
