"use client";

import { useState } from "react";
import { Expected } from "./tide-arrays-ledger";
import { letters } from "./array-blocks";
import { growStart, growWay, indexStart, indexWay, series, type ArrayReply } from "./arrays";
import { PythonStatus } from "./CodeDesk";
import Editor from "./Editor";
import { Hints, Says } from "./parts";
import { gapLine } from "./programs";
import { usePython } from "./usePython";
import styles from "./array-readings.module.css";

export default function ArrayDesk({ job, code, onCode }: {
  job: "lookup" | "grow"; code: string; onCode: (code: string) => void;
}) {
  const lookup = job === "lookup";
  const start = lookup ? indexStart : growStart;
  const way = lookup ? indexWay : growWay;
  const python = usePython();
  const busy = python.state === "loading" || python.state === "running";
  const [result, setResult] = useState<{ code: string; reply: ArrayReply }>();
  const reply = result?.code === code ? result.reply : undefined;
  const [warning, setWarning] = useState("");
  const [step, setStep] = useState(0);
  const row = reply?.rows[step];
  const last = reply && step === reply.rows.length - 1;
  const success = last && !reply.error && !row?.issue;
  function edit(next: string) {
    onCode(next);
    setResult(undefined);
    setWarning("");
  }
  async function run() {
    if (busy) return;
    const gap = gapLine(code);
    if (gap) {
      const hint = lookup ? "The first minute uses index 0. Check what to subtract from every minute." : "Copy the old readings into the first half of the larger block before returning it.";
      setWarning(`Line ${gap} still has a gap. ${hint}`);
      return;
    }
    setWarning("");
    setResult(undefined);
    try {
      const results = await python.run({ desk: "arrays", job, code, series });
      if (!results) { setWarning("The run stopped before it returned results. If it keeps stopping, check that any loops can finish, then run again."); return; }
      setResult({ code, reply: results[0] });
      setStep(Math.max(0, results[0].rows.length - 1));
    } catch { setWarning("Python couldn’t finish this run. Press Run it to try again."); }
  }
  return <>
    <header className="bn-job">
      <h2>{lookup ? "Looking up steps by stopwatch time" : "Keeping all five letters"}</h2>
      <p>{lookup ? <>Minute 1 runs from 0:00 to 1:00 and saved 43 steps at index 0. Fill in <code>____</code> so <code>steps_in</code> converts any minute in the list to its index.</>
        : <>The first two slots hold a and b. Run the program to see whether those letters survive when <code>grow</code> makes room for c.</>}</p>
    </header>
    <div className="bn-columns is-code">
      <div>
        <Editor code={code} onChange={edit} onRun={run} trouble={!!reply?.error || !!warning} line={reply?.error?.line || (warning ? gapLine(code) : 0)} />
        <div className="bn-controls">
          <button type="button" className="bk-btn is-small is-main" disabled={busy} onClick={run}>Run it</button>
          {python.state === "running" && <button type="button" className="bk-link" onClick={python.stop}>Stop</button>}
          {code !== start && <button type="button" className="bk-link" onClick={() => edit(start)}>Reset program</button>}
        </div>
        {warning && <p role="alert">{warning}</p>}
        <PythonStatus state={python.state} start={python.start} />
        <Hints onUse={edit} hints={[
          ["Hint 1: in words", lookup ? "Minute numbers start at 1. Slot indices start at 0." : "The new list already has space. It needs the old letters in the same slots before it can replace the old list."],
          ["Hint 2: an example", lookup ? "Minute 3 is in slot 2. What number makes 3 − ____ equal 2?" : "new[:2] = old fills slots 0 and 1. Use size in place of 2 so it still works when the old block has four slots."],
          ["Hint 3: one whole way", way, way],
        ]} />
      </div>
      <div className={styles.results}>
        <div>
          <Says>{reply?.error ? <>The run stopped. {reply.error.line ? `Check line ${reply.error.line}. ` : ""}{reply.error.text}
            {" "}{reply.error.text.startsWith("IndexError:") && lookup
              ? `The next check was for minute ${reply.rows.length + 1}. Index ${reply.rows.length} holds its count.`
              : reply.error.text.startsWith("IndentationError:") ? "Line up the instructions inside the function. Keep the return line inside it."
              : reply.error.text.startsWith("NameError:") ? "Match the spelling of the name to one already defined in this function."
              : lookup ? "Check that steps_in returns a single count for the requested minute."
              : "Check that grow returns a list twice as long, with the original entries at the front."}</>
            : row?.issue ? <>{row.issue}{" "}{lookup
              ? <>Edit the index calculation so minute {step + 1} reads slot {step}, then run again.</>
              : <>Check the copy before <code>return new</code>. Use the old entries to fill the first <code>size</code> slots in order. Rerun to check both resizes.</>}</>
            : success ? (lookup ? "All four counts match. Each minute reads the slot one position earlier than its minute number." : "All five letters survived. Growing before c and e kept the earlier letters at their original indices.")
            : row ? (lookup
              ? <>Minute {step + 1} reads index {step}, which holds {row.result} steps.</>
              : step === 2 || step === 4
                ? <>The block grew to {step === 2 ? 4 : 8} slots. The first {step} letters kept their positions when {letters[step]} went into slot {step}.</>
                : <>Slot {step} was free, so {letters[step]} could go there without moving earlier letters.</>)
            : lookup ? "Run it to check all four minutes against the watch’s saved counts." : "Run it to see the slots after each append. The check stops at the first mismatch."}</Says>
        </div>
        {lookup && <code className={styles.series}>steps = [{series.join(", ")}]</code>}
        {reply?.said && <pre>{reply.said}</pre>}
        {row && <>
          <Expected lookup={lookup} step={step} />
          <table>
            <thead><tr><th scope="col" style={{whiteSpace:"nowrap",paddingRight:6}}>{lookup ? "Input" : "Append"}</th><th scope="col">Expected</th><th scope="col">Python returned</th></tr></thead>
            <tbody>{reply.rows.map((r, k) => <tr key={r.step} data-selected={k === step || undefined}>
              <th scope="row"><button className="bk-link" type="button" aria-pressed={k === step} onClick={() => setStep(k)}>{r.step}</button></th>
              <td>{lookup ? <>{series[k]} steps</> : <>{letters.slice(0, k + 1).join(" ")} in order</>}</td>
              <td><code>{r.result}</code></td>
            </tr>)}</tbody>
          </table>
          <p className="bn-note">{lookup ? "Select a row to see why that minute reads its slot." : "Each · is an empty slot. Select a row to see what happened during that append."}</p>
        </>}
      </div>
    </div>
  </>;
}
