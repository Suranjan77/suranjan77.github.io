"use client";

import { useTidefall } from "@/viz/kit/Tide";
import { Post } from "./tide-arrays-post";
import { useState } from "react";
import {
  advanceGrowth, assignmentLine, assignments, freshGrowth, freshPredictions, initialList, letters,
  nextMove, replacement, runAssignment, type Assignment, type BlockWork,
} from "./array-blocks";
import { Says } from "./parts";
import type { ChangeOf } from "./store";
import styles from "./array-blocks.module.css";

export { blockText, freshBlocks, type BlockWork } from "./array-blocks";

type Props = { work: BlockWork; change: ChangeOf<BlockWork> };

function Slots({ caption, capacity, values, mark, copied = false }: {
  caption: string;
  capacity: number;
  values: readonly (string | number)[];
  mark?: number;
  copied?: boolean;
}) {
  return <ol className={styles.slots} role="list" aria-label={caption}>
    {Array.from({ length: capacity }, (_, index) => <li key={index}
      data-empty={index >= values.length || undefined} data-mark={mark === index || undefined}
      data-copied={copied && index < values.length || undefined}>
      <span className="sr-only">Slot {index}{index >= values.length ? ", empty" : ". "}</span>
      <span aria-hidden="true" className={styles.index}>{index}</span>
      {values[index]}
    </li>)}
  </ol>;
}

export function BiggerBlock({ work: { growth }, change }: Props) {
  const { capacity, size, copied, copies } = growth;
  const [preview, setPreview] = useState(false);
  const move = nextMove(growth);
  const copying = copied !== null;
  const active = letters.slice(0, size);
  let action: string;
  let comment: string;
  switch (move.kind) {
    case "append":
      action = `Add ${move.letter}`;
      comment = size === 0
        ? "Slot 0 is empty. Add a there and watch Appends go up while Copies stays at zero."
        : `Slot ${size} is free in the current block. Add ${move.letter} there. The letters already stored can stay where they are.`;
      break;
    case "allocate":
      action = `Make a block of ${move.capacity}`;
      comment = `All ${size} slots are full. Make a block with ${move.capacity} slots to give the next letter a place. The old letters stay in the current block for now.`;
      break;
    case "copy":
      action = `Copy ${move.letter} to slot ${move.index}`;
      comment = preview
        ? `If I switch now, I lose ${active.slice(move.index).join(", ")}. Slot ${move.index} is still empty in the new block. Copy into the highlighted slot before switching.`
        : `The new block holds ${move.index} of the ${size} letters. Copy ${move.letter} into the highlighted slot to keep its index the same.`;
      break;
    case "switch":
      action = `Use the block of ${move.capacity}`;
      comment = `All ${size} letters are in the new block at their original indices. Use it now so the next letter goes into its first free slot.`;
      break;
    case "done":
      action = "Start again";
      comment = `All ${size} letters are here. Growing took 6 copies: 2 to make room for c and 4 to make room for e. Adding into a free slot took zero copies.`;
      break;
  }

  const step = () => {
    setPreview(false);
    change(old => ({growth:move.kind === "done" ? freshGrowth() : advanceGrowth(old.growth)}));
  };
  if (useTidefall()) return <Post mode={1} growth={growth} preview={preview} reset={() => { setPreview(false); change({growth:freshGrowth()}); }}
    ask="Store a to e. When a row fills up, make a row twice as long. Each copy puts one bead on the cord."
    pick={i => { if ((move.kind === "copy" && i === move.index) || (move.kind === "append" && i === size)) step(); }}
    controls={<><button type="button" className="is-main" onClick={step}>{action}</button>
      {move.kind === "copy" && <button type="button" onClick={() => setPreview(true)}>Try switching now</button>}</>}
    says={comment} />;
  return <>
    <header className="bn-job">
      <h2>Moving to twice the space</h2>
      <p>A block is a row of storage slots. The first holds two letters. Add a and b, then move both to a four-slot block to make room for c.</p>
    </header>
    <div className={styles.growth}>
      <div className={styles.tally} aria-label="Work so far">
        <span>Appends <b>{size}</b></span>
        <span>Copies <b>{copies}</b></span>
      </div>
      <figure className={styles.block}>
        <figcaption>{copying ? "Old block" : "Current block"} · {capacity} places</figcaption>
        <Slots caption={copying ? "Old block" : "Current block"} capacity={capacity} values={active}
          mark={move.kind === "copy" ? move.index : move.kind === "append" ? size : undefined} />
      </figure>
      {copying && <figure className={styles.block}>
        <figcaption>New block · {capacity * 2} places</figcaption>
        <Slots caption="New block" capacity={capacity * 2} values={active.slice(0, copied)} copied
          mark={move.kind === "copy" ? move.index : undefined} />
      </figure>}
      <div className="bn-controls">
        <button type="button" className={`bk-btn is-small is-main ${styles.action}`} onClick={step}>{action}</button>
        {move.kind === "copy" && <button type="button" className="bk-link" onClick={() => setPreview(true)}>Try switching now</button>}
      </div>
      <Says>{comment}</Says>
    </div>
  </>;
}

function Reference({ names, values }: { names: readonly string[]; values: number[] }) {
  return <div>
    <div className={styles.pointers} aria-hidden="true">
      {names.map((name) => <code key={name}>{name}<span>↓</span></code>)}
    </div>
    <Slots caption={`List ${names.join(" and ")} ${names.length > 1 ? "point" : "points"} to`}
      capacity={values.length} values={values} mark={names.includes("b") ? 0 : undefined} />
  </div>;
}

function ReferenceResult({ way, guess }: { way: Assignment; guess: number | null }) {
  const { a, b, shared } = runAssignment(way);
  return <figure className={styles.result}>
    <figcaption>{shared ? "One list" : "Two lists"}</figcaption>
    <div className={styles.references}>
      {shared ? <Reference names={["a", "b"]} values={a} /> : <>
        <Reference names={["a"]} values={a} />
        <Reference names={["b"]} values={b} />
      </>}
    </div>
    <p>You picked <b>{guess}</b>. Now <code>a[0]</code> is <b>{a[0]}</b>.</p>
    <p>{shared
      ? <>Both arrows lead to one list, so writing <code>b[0]</code> changes the slot <code>a[0]</code> reads.</>
      : <>Each arrow leads to a different list. Writing <code>b[0]</code> changes only the list that <code>b</code> points to.</>}</p>
  </figure>;
}

export function TwoNames({ work: { predictions, revealed }, change }: Props) {
  const ready = assignments.every((way) => predictions[way] !== null);
  const [way, setWay] = useState<Assignment>("alias");
  const reset = () => { change({predictions:freshPredictions(),revealed:false}); setWay("alias"); };
  const result = runAssignment(way);
  if (useTidefall()) return <Post mode={2} copy={way === "copy"} edited={revealed} reset={reset}
    ask={<>Start with <code>a = [4, 7]</code>. Follow the cords. What will <code>a[0]</code> read after <code>b[0] = 9</code>?</>}
    controls={<>{assignments.map(method => <button type="button" key={method} aria-pressed={way === method} onClick={() => setWay(method)}>
      {assignmentLine[method]}{predictions[method] !== null && " · "+predictions[method]}</button>)}
      {!revealed && ([initialList[0], replacement] as const).map(value => <button type="button" key={value} aria-pressed={predictions[way] === value}
        onClick={() => change(old => ({predictions:{...old.predictions,[way]:value}}))}>a[0] = {value}</button>)}
      <button type="button" className="is-main" disabled={!ready} onClick={() => revealed ? reset() : change({revealed:true})}>{revealed ? "Predict again" : "Run both"}</button></>}
    says={revealed ? <>You picked {predictions[way]}. Now a[0] reads {result.a[0]}. {result.shared ? "Both cords lead to the edited row." : "Only b leads to the edited row."} Select the other program to compare.</>
      : ready ? "Run both to compare your picks with the two results." : <>Pick a value for {assignmentLine[way]}, then select the other program and make its prediction.</>} />;

  return <>
    <header className="bn-job">
      <h2>Sharing a list or copying it</h2>
      <p>The first item in list <code>a</code> is <code>a[0]</code>. Predict its value after each program changes the first item in <code>b</code>.</p>
    </header>
    <div className={styles.compare}>
      {assignments.map((way) => <div key={way} className={styles.program}>
        <pre className="bn-code"><code>{`a = [${initialList.join(", ")}]\n`}
          <span data-other>{assignmentLine[way]}</span>{`\nb[0] = ${replacement}`}</code></pre>
        {revealed ? <ReferenceResult way={way} guess={predictions[way]} /> :
          <fieldset className={styles.guess}>
            <legend>With <code>{assignmentLine[way]}</code>, what does <code>a[0]</code> show after the edit?</legend>
            <div className={styles.picks}>
              {([initialList[0], replacement] as const).map((value) => <label key={value}>
                <input type="radio" name={`array-prediction-${way}`} checked={predictions[way] === value}
                  onChange={() => change((old) => ({ predictions: { ...old.predictions, [way]: value } }))} /> {value}
              </label>)}
            </div>
          </fieldset>}
      </div>)}
    </div>
    <p className={styles.runNote} aria-live="polite">{revealed
      ? <>Follow each arrow from <code>b</code> to the highlighted slot. If that list has both arrows, <code>a[0]</code> reads the change too.</>
      : ready ? "Run both to compare your predictions with the lists each program produces."
      : "Pick a value in each program. Compare the middle lines to decide where each name points."}</p>
    <div className="bn-controls">
      <button type="button" className={`bk-btn is-small is-main ${styles.action}`} disabled={!ready}
        onClick={() => change((old) => old.revealed
          ? { predictions: freshPredictions(), revealed: false }
          : assignments.every((way) => old.predictions[way] !== null) ? { revealed: true } : {})}>
        {revealed ? "Predict again" : "Run both"}
      </button>
    </div>
  </>;
}
