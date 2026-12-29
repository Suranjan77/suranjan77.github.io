"use client";

import { catalogue } from "./catalogue";

import { blockText, freshBlocks, type BlockWork } from "./array-blocks";
import { ChooseRule, DrawCarrying, freshGrowth, growthText, type GrowthWork } from "./ArrayGrowth";
import dynamic from "next/dynamic";
import { FindSlot } from "./ArrayReadings";
import { growStart, indexStart, questions } from "./arrays";
import Session, { argued } from "./Session";
import { nothingArgued, useWork, type Argued } from "./store";
import { watch } from "./watch";

const BiggerBlock = dynamic(() => import("./ArrayBlocks").then(module => module.BiggerBlock));
const TwoNames = dynamic(() => import("./ArrayBlocks").then(module => module.TwoNames));
const ArrayDesk = dynamic(() => import("./ArrayDesk"), { loading: () => <p role="status">Loading the code editor…</p> });
const Choose = dynamic(() => import("./Choose"), { loading: () => <p role="status">Loading the comparison…</p> });
type Work = Argued & BlockWork & GrowthWork & { answersBySlot: number[]; lookup: string; grow: string };
const fresh = (): Work => ({
  ...nothingArgued, ...freshBlocks(), ...freshGrowth(), answersBySlot: [], lookup: indexStart, grow: growStart,
});

function asText(work: Work) {
  return [
    ...work.answersBySlot.map((slot, i) => `Index ${slot}. ${questions[i].explanation}`),
    ...(work.lookup !== indexStart ? ["", work.lookup] : []),
    ...blockText(work),
    ...(work.grow !== growStart ? ["", work.grow] : []),
    ...growthText(work),
    ...argued(watch, work),
  ];
}

const goals = {
  strip: "An array gives each reading a numbered slot. That lets a fitness watch find any minute’s step count directly.",
  jump: "A stopwatch counts the first minute as minute 1, but Python uses index 0. Mixing them up gives you the wrong step count.",
  block: "A dynamic array grows as needed. Adding one letter to a full array can mean copying every letter already there.",
  lost: "When an array grows, the program has to copy the old entries before it switches to the new storage. Getting the order wrong loses data.",
  names: "Two names in Python can refer to the same list. Knowing when you need a separate copy prevents an edit from changing the original.",
  draw: "Growing an array in fixed amounts means copying old items again and again. A graph shows how quickly the copies add up.",
  rule: "Growing an array by a larger amount reduces copying but can leave more memory unused. A growth rule has to balance both costs.",
  choose: "A watch has limited memory and may record for hours. A good storage plan leaves room for new readings without constantly copying old ones.",
} satisfies Record<(typeof catalogue.TopicTwo.parts)[number][0], string>;

const lesson = catalogue.TopicTwo;

export default function TopicTwo() {
  const { work, change, clear } = useWork("bench-" + lesson.slug, fresh, "bench-dsa-2");
  return <Session title={lesson.title} goals={goals}
    parts={lesson.parts} chapters={lesson.chapters} file={lesson.slug + ".txt"} text={() => asText(work)} onClear={clear}>
    {(part) => <>
      {part === "strip" && <FindSlot answers={work.answersBySlot} onChange={(answersBySlot) => change({ answersBySlot })} />}
      {part === "jump" && <ArrayDesk job="lookup" code={work.lookup} onCode={(lookup) => change({ lookup })} />}
      {part === "block" && <BiggerBlock work={work} change={change} />}
      {part === "lost" && <ArrayDesk job="grow" code={work.grow} onCode={(grow) => change({ grow })} />}
      {part === "names" && <TwoNames work={work} change={change} />}
      {part === "draw" && <DrawCarrying work={work} change={change} />}
      {part === "rule" && <ChooseRule work={work} change={change} />}
      {part === "choose" && <Choose of={watch} work={work} change={change} />}
    </>}
  </Session>;
}
