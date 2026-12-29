"use client";

import dynamic from "next/dynamic";
import { catalogue } from "./catalogue";

import { useState } from "react";
import type { Case } from "./Choose";
import { NameIt, number } from "./parts";
import Session, { argued } from "./Session";
import { nothingArgued, useWork, type Argued, type ChangeOf } from "./store";
import { COUNT_JOB, COUNT_PLAIN, COUNT_START, COUNT_WAY, NUMBERS, ORDER_START, SUM_JOB, SUM_START, SUM_WAY, votesJob, VOTES_START, VOTES_WAY } from "./thread-programs";
import type { Add, ThreadReply } from "./threads";

// A bookmarked programming task can open without downloading either manual simulation.
const loading = () => <p role="status">Loading the simulation…</p>;
const RaceByHand = dynamic(() => import("./RaceByHand").then(module => module.RaceByHand), { loading });
const SumByHand = dynamic(() => import("./RaceByHand").then(module => module.SumByHand), { loading });
const Choose = dynamic(() => import("./Choose"), { loading: () => <p role="status">Loading the comparison…</p> });
const InOrder = dynamic(() => import("./InOrder"));
const LastSeat = dynamic(() => import("./LastSeat"));
const ThreadDesk = dynamic(() => import("./ThreadDesk"), {
  loading: () => <p role="status">Loading the code editor…</p>,
});

/** A student's thread experiments. */
export type ThreadWork = Argued & { boards: Record<string, number[]>; countCode: string; sold: string[]; trees: Record<string, Add[]>; sumCode: string; votesCode: string; lines: number[] };
export type ThreadChange = ChangeOf<ThreadWork>;
const fresh = (): ThreadWork => ({ boards: {}, countCode: COUNT_START, sold: [], trees: {}, sumCode: SUM_START, votesCode: VOTES_START, lines: ORDER_START, ...nothingArgued });


const LINES = 100_000_000, TYPES = 20, BLOCK = 10_000;
const logs: Case = {
  title: "Counting errors in a log file",
  job: "Workers on a graphics processor (GPU) count 20 types of errors, one error per log line. A group of workers, called a block, handles 10,000 lines.",
  sizes: [{ n: LINES / 100, name: "1 million lines" }, { n: LINES, name: "100 million lines" }],
  ways: [
    { id: "plain", name: "count[type] += 1", facts: () => [<><strong>can lose counts</strong> silently</>, <>nobody waits</>], against: [
      "It is the shortest program, and it has no queue. A few lost lines in 100 million: who will notice?",
      "I ran it twice and the total was nearly right. Is that not enough?",
    ] },
    { id: "atomic", name: "atomic_add for each line", facts: (n) => [<><strong>right</strong> in every order</>, <><strong>{number(n)}</strong> additions, at 20 counters</>], against: [
      "It is right. But you send every thread to the same 20 counters. What do they do while one is writing?",
      "And with a million types in place of 20? Is the queue still so long?",
    ] },
    { id: "own", name: "Each block counts for itself first", facts: (n) => [<><strong>correct</strong> with safe updates and waits</>, <><strong>{number((n / BLOCK) * TYPES)}</strong> additions, at 20 counters</>], against: [
      "More code, more places for a mistake. What did you forget to set to zero?",
      "Who tells you that everybody has finished counting before you add up?",
      "With 40 lines and 20 types, does counting at home still help?",
    ] },
  ],
  note: "An atomic addition safely updates one counter. For a million lines, 100 blocks sending 20 totals each need 2,000 shared additions.",
  interpret: (choice, n) => choice === "plain" ? `The counters should add up to ${number(n)}. If two workers read the same value before either writes, both write the same increment and one line disappears.`
    : choice === "atomic" ? `Each of the ${number(n)} lines contributes one safe update. Workers updating the same error type still have to take turns.`
      : `Here ${number(n / BLOCK)} blocks each send 20 subtotals, so only ${number(n / BLOCK * TYPES)} updates go to the final counters. Each block still needs safe counting and a wait before sending its totals.`,
  twistTitle: "The job changes",
  twists: ["There are a million error types, not 20.", "An estimate is enough: one percent wrong is fine.", "The file has only 40 lines.", "The lines arrive one at a time, all day."],
  reconsider: ["If errors are spread across many types, fewer workers update the same counter. A full private set now needs a million counters per block.", "Lost updates depend on how the workers overlap. Check whether the chosen method can keep its error within one percent.", "A single group would count only 40 lines. Compare up to 20 totals to merge with 40 direct updates and the setup for the group.", "If each update finishes before the next line arrives, there is no competing worker. If you group lines together, consider when the reader needs to see the totals."],
  paper: {
    question: "A GPU program counts 100 million log lines by error type, and there are 20 types. Three versions are discussed: count[type] += 1; one atomicAdd for each line; and private counters for each block. Compare them and recommend one.",
    conditions: "Explain your choice before opening the comparison.",
    points: [
      "With +=, several threads can read the same value and write the same result, losing updates.",
      "An atomic addition protects each update. Workers updating the same counter have to take turns.",
      "Each block can safely combine its counts and make only 20 atomic additions to the shared totals. That reduces shared updates but uses extra memory.",
      "For this large file, start each block’s counters at zero. Wait for setup, use atomic additions inside the block, then wait for counting to finish before merging. Check that the totals add up to 100 million.",
    ],
  },
};

function asText(work: ThreadWork) {
  const lines: string[] = [];
  for (const [n, boards] of Object.entries(work.boards)) lines.push(`By hand, ${n} at each door, the board said: ${boards.join(", ")}`);
  for (const [n, rounds] of Object.entries(work.trees)) lines.push(`Adding ${n} numbers: ${rounds.length} additions made`);
  if (work.countCode !== COUNT_START) lines.push("", "My counter:", "", work.countCode);
  if (work.sumCode !== SUM_START) lines.push("", "My sum:", "", work.sumCode);
  if (work.votesCode !== VOTES_START) lines.push("", "My votes:", "", work.votesCode);
  return [...lines, ...argued(logs, work)];
}

const MORE = [5, 50, 500, 1000];
function MoreVotes({ reply, measure }: { reply: ThreadReply; measure: (jobs: ReturnType<typeof votesJob>[]) => Promise<ThreadReply[] | null> }) {
  const [rows, setRows] = useState<ThreadReply[] | null>(null);
  const [measuring, setMeasuring] = useState(false);
  const [measureFailed, setMeasureFailed] = useState(false);
  return <div className="bn-more">
    <p>The counters read {reply.shared.count.join(", ")}. {reply.visits} visits for 20 votes, compared with 20 visits if you update once per vote.</p>
    <p>{reply.visits <= 12 ? "Sending one subtotal per choice takes at most 12 visits: four workers with three choices each. Test whether the count stays low with more votes." : "Try adding up each worker’s votes in a private list, then updating the shared counters once per choice."}</p>
    {!rows && <button type="button" className="bk-btn is-small" disabled={measuring} onClick={async () => {
      setMeasuring(true);
      setMeasureFailed(false);
      try {
        const results = await measure(MORE.map(votesJob));
        if (results) setRows(results);
        else setMeasureFailed(true);
      } catch { setMeasureFailed(true); }
      finally { setMeasuring(false); }
    }}>{measuring ? "Counting visits…" : "Give them more votes"}</button>}
    {measureFailed && <p role="status">The larger run stopped before it finished. Try it again.</p>}
    {rows && <>
      <table className="bn-growth"><thead><tr><th scope="col">Votes</th><th scope="col">Your visits</th><th scope="col">Totals in this run</th></tr></thead>
        <tbody>{rows.map((result, i) => <tr key={MORE[i]}><th scope="row">{number(MORE[i] * 4)}</th><td>{number(result.visits)}</td><td>{result.ok ? "Right" : "Wrong"}</td></tr>)}</tbody></table>
      <p role="status">{rows.some((result) => !result.ok) ? "At least one larger tally failed. Check that every private vote is counted and each subtotal goes to the right shared counter."
        : rows.every((result) => result.visits === rows[0].visits) ? "The totals are right and your visit count stays the same as votes increase. Compare this with an update for each vote, where visits equal votes."
          : "Compare your visits with the vote count in each row. If visits still rise, look for shared updates inside the loop over votes."}</p>
    </>}
  </div>;
}

const goals = {
  sum: "Several workers can add up ticket sales at the same time. Pairing independent sums reduces the number of rounds needed to get one total.",
  "sum-code": "Workers adding numbers together must wait until the values they need are ready. Reading an old value can spoil the entire sum.",
  race: "Two people updating one counter can both read the same number and overwrite each other’s work. That can leave someone out of the total.",
  "count-code": "Two workers can interrupt each other between reading and writing a counter. Making each addition a single step keeps the count correct in every order.",
  seat: "Two sellers could both see the last seat as available. A booking system must make sure only one seller can claim it.",
  votes: "Workers take turns updating a shared vote count. Counting privately first can shorten the queue without changing the result.",
  order: "One worker could erase votes another has already counted. Waiting between steps keeps the final tally accurate.",
  choose: "Workers counting errors can queue up at the same counters. Combining totals in groups can shorten the queue without losing any errors.",
} satisfies Record<(typeof catalogue.ThreadSession.parts)[number][0], string>;

const lesson = catalogue.ThreadSession;

export default function ThreadSession() {
  const { work, change, clear } = useWork("bench-" + lesson.slug, fresh, "bench-hpc-6");
  return (
    <Session title={lesson.title} goals={goals} parts={lesson.parts} chapters={lesson.chapters} file={lesson.slug + ".txt"} text={() => asText(work)} onClear={clear}>
      {(part, go) => <>
        {part === "race" && <RaceByHand work={work} change={change} go={go} />}
        {part === "count-code" && <ThreadDesk title="Four arrivals, one counter" job={<>Two workers each count two people. Both run this Python function and share <code>count[0]</code>, starting at 0. Fill the gap with one addition and test whether the total always reaches 4.</>}
          of={COUNT_JOB} code={work.countCode} onCode={(countCode) => change({ countCode })} start={COUNT_START}
          wrong={(s) => `Four people came, and the board says ${s.count[0]}.`}
          tryNext="In the replay, look for two reads before either worker writes. Try atomic_add(count, 0, 1) to keep the read and write together."
          hints={[
            ["Hint 1: in words", "count[0] is the number on the board.\nHow do you add one to a number in Python?"],
            ["Hint 2: the first try", COUNT_PLAIN + "\n# Run it. How many steps is += really?", COUNT_PLAIN],
            ["Hint 3: one step", "# atomic_add(where, place, how much) reads, adds\n# and writes in one step. Nobody can come between.\n\n" + COUNT_WAY, COUNT_WAY],
          ]}
          after={(r) => <p>The board reached {r.shared.count[0]} in the replay. <code>count[0] += 1</code> visits the board twice, to read and write. <code>atomic_add</code> combines those into one visit, so the next worker starts from the updated value.</p>}
          below={<NameIt title="The same in CUDA">
            <pre className="bn-code">{"count[0] += 1;              // read, add, write: a data race\natomicAdd(&count[0], 1);    // one step"}</pre>
            <p>On a real GPU we counted 51,463,168 numbers in 256 counters. With <code>atomicAdd</code> every one was counted. With <code>+=</code> the counters found 586,853: about one in ninety. Another run gives another number.</p>
          </NameIt>} />}
        {part === "seat" && <LastSeat work={work} change={change} />}
        {part === "sum" && <SumByHand work={work} change={change} go={go} />}
        {part === "sum-code" && <ThreadDesk title="Waiting between rounds of addition" job={<>Four workers replace old numbers in <code>part</code> with {NUMBERS.join(", ")}. The first round should give 5 + 8 = 13 and 2 + 3 = 5. The next gives 13 + 5 = 18. Run the code, then add <code>barrier()</code> where all four must wait for each other.</>}
          of={SUM_JOB} code={work.sumCode} onCode={(sumCode) => change({ sumCode })} start={SUM_START}
          wrong={(s) => `The sum should be 18. Place 0 says ${s.part[0]}.`}
          tryNext="Even after all four starting values are ready, the next round can read an unfinished subtotal. Try a barrier at the end of each round, outside the if."
          hints={[
            ["Hint 1: in words", "All four workers must write their starting values before anyone adds.\nWhere does the first round of addition finish?"],
            ["Hint 2: how many", "Two places need a barrier():\nafter every worker has written its number,\nand at the end of each round.\n\nEvery worker must reach it, also the ones with nothing to add.\nSo it stands outside the if."],
            ["Hint 3: one whole way", SUM_WAY, SUM_WAY],
          ]}
          after={(r) => <p>The replay ends with {r.shared.part[0]} at <code>part[0]</code>. The first wait makes sure the four starting values are ready. The wait after each addition makes sure the next round reads the finished subtotals.</p>}
          below={<NameIt title="The same in CUDA">
            <pre className="bn-code">{"part[threadIdx.x] = mine;\n__syncthreads();\nfor (int half = T / 2; half > 0; half /= 2) {\n    if (threadIdx.x < half) part[threadIdx.x] += part[threadIdx.x + half];\n    __syncthreads();\n}"}</pre>
            <p>On a real GPU, without the barriers, 2,507 of 3,072 sums came out wrong in one run. Which step let a thread read an unfinished sum?</p>
          </NameIt>} />}
        {part === "votes" && <ThreadDesk title="Counting 20 votes in 12 shared updates" job={<>Four workers count votes for choices 0, 1 and 2. Each <code>atomic_add</code> safely updates one shared counter. Keep the totals at 9, 7 and 4 with just three updates per worker, one for each choice.</>}
          of={votesJob(5)} code={work.votesCode} onCode={(votesCode) => change({ votesCode })} start={VOTES_START}
          wrong={(s) => `There are 20 votes. The counters say ${s.count.join(", ")}.`}
          tryNext="Check the choices one at a time against 9, 7 and 4. Each vote must enter one private subtotal, and each subtotal must go to the corresponding shared counter."
          hints={[
            ["Hint 1: in words", "Give each worker a private Python list of three zeros.\nCount there first, then add each total to its shared counter."],
            ["Hint 2: with gaps", "mine is a list that only one worker can see.", "def work(me, count, votes):\n    mine = [0, 0, 0]\n    for vote in votes:\n        mine[____] += 1\n    for vote in range(3):\n        atomic_add(count, vote, ____)\n"],
            ["Hint 3: one whole way", VOTES_WAY, VOTES_WAY],
          ]}
          after={(r, measure) => <MoreVotes reply={r} measure={measure} />}
          below={<NameIt title="How private counts reduce shared updates">
            <dl className="bn-terms">
              <dt>Atomic operation</dt><dd>Read, add and write as one step. It is right, but threads that want the same place take turns.</dd>
              <dt>Privatisation</dt><dd>Each thread or block counts in a copy of its own, and the copies are added up at the end. It needs a little memory, and copies that start at zero.</dd>
              <dt>On a real GPU</dt><dd>51 million numbers in 256 counters: 4.90 ms with one shared set of counters, 0.88 ms with a private set for each block. With only 16 counters: 6.83 ms and 0.98 ms.</dd>
            </dl>
            <p>Why might fewer counters make the shared queue longer?</p>
          </NameIt>} />}
        {part === "order" && <InOrder work={work} change={change} />}
        {part === "choose" && <Choose of={logs} work={work} change={change} />}
      </>}
    </Session>
  );
}
