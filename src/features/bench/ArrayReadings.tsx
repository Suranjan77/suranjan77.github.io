"use client";

import { useState } from "react";
import { series, questions } from "./arrays";
import { Says } from "./parts";
import styles from "./array-readings.module.css";

export function FindSlot({ answers, onChange }: { answers: number[]; onChange: (answers: number[]) => void }) {
  const [attempt, setAttempt] = useState<number | null>(null);
  const [review, setReview] = useState(false);
  const index = Math.min(questions.length - 1, Math.max(0, answers.length - Number(review)));
  const question = questions[index];
  const chosen = attempt ?? answers.at(-1) ?? 0;
  const complete = answers.length === questions.length;
  const correct = review || complete;

  function choose(slot: number) {
    setAttempt(slot);
    if (slot === question.slot) {
      onChange([...answers, slot]);
      setReview(true);
    }
  }

  return <div className={styles.lesson}>
    <header className="bn-job">
      <h2>The first four minutes of a walk</h2>
      <p>Sam starts the stopwatch on a fitness watch. From <strong>0:00 to 1:00</strong>, Sam takes <strong>{series[0]} steps</strong>.</p>
    </header>
    <p>The watch saves each minute’s count in a row of boxes called an <strong>array</strong>. The first box holds {series[0]} and its position, or <strong>index</strong>, is 0.</p>
    <p className={styles.prompt} aria-live="polite">{question.prompt}</p>
    <div className="bn-stage">
      <div className={styles.slots} role="group" aria-label="Step counts in time order">
        {series.map((steps, slot) => <button key={slot} type="button" data-spot={slot}
          aria-label={`Index ${slot}, ${steps} steps`} aria-pressed={chosen === slot}
          onClick={() => correct ? setAttempt(slot) : choose(slot)}>
          <span>Index {slot}</span>
          <svg viewBox="0 0 100 64" data-tf-only="" aria-hidden="true"><g data-tf={700} data-values={[steps, +(chosen === slot), slot].join(" ")} /></svg>
          <b>{steps}</b>
          <small>steps</small>
        </button>)}
      </div>
      <Says>{correct && chosen === question.slot ? question.explanation
        : correct ? <><code>steps[{chosen}]</code> gives {series[chosen]} steps for minute {chosen + 1}.</>
        : attempt === null ? question.approach
        : <>Index {attempt} holds {series[attempt]} steps for minute {attempt + 1}. {question.hint}</>}</Says>
    </div>
    {correct && <div className={styles.review}>
      {complete
        ? <button type="button" className="bk-link" onClick={() => { onChange([]); setReview(false); setAttempt(null); }}>Try again</button>
        : <button type="button" className="bk-btn is-small" onClick={() => { setReview(false); setAttempt(null); }}>Next question</button>}
    </div>}
  </div>;
}
