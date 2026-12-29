"use client";

import Link from "next/link";
import { useState } from "react";
import { series } from "@/features/bench/arrays";
import styles from "./Watch.module.css";

/** Each reading is a count during one minute, never a cumulative total. */
export default function Watch() {
  const [index, setIndex] = useState(2);
  const minute = index + 1;
  return (
    <figure className={styles.watch}>
      <figcaption>
        <strong>Inside a fitness watch</strong>
        <Link href="/atlas/data-structures/arrays" className="bk-link">Explore arrays</Link>
      </figcaption>
      <p>Each minute the watch saves a step count in an <b>array</b>, a row of numbered slots. Choose a minute to find its slot.</p>
      <div className={styles.diagram}>
        <svg viewBox="0 0 126 178" aria-hidden="true">
          <path d="M29 1h68l6 45v89l-6 42H29l-6-42V46Z" fill="#b4cbb9" stroke="currentColor" strokeWidth="2" />
          <path d="M36 2h54m-55 8h56m-57 8h58m-59 8h60m-60 126h60m-59 8h58m-57 8h56m-55 8h54" stroke="#617e6e" strokeWidth="2" />
          <rect x="112" y="60" width="11" height="25" rx="4" fill="#b7a382" stroke="currentColor" strokeWidth="2" />
          <rect x="6" y="29" width="111" height="120" rx="25" fill="#fff9ed" stroke="currentColor" strokeWidth="2.5" />
          <rect x="12" y="35" width="99" height="108" rx="20" fill="#22493f" stroke="currentColor" strokeWidth="1.6" />
          <g textAnchor="middle" fill="#fff9ed">
            <text x="61" y="61" fontSize="16">Min {minute}</text>
            <text x="61" y="105" fontSize="49" fontWeight="600">{series[index]}</text>
            <text x="61" y="127" fontSize="17">steps</text>
          </g>
        </svg>
        <div role="group" aria-label="Choose a minute" className={styles.slots}>
          {series.map((steps, i) => (
            <button type="button" key={i} aria-pressed={i === index} onClick={() => setIndex(i)}
              aria-label={`Minute ${i + 1}, ${steps} steps at index ${i}`}>
              <span>Min {i + 1}</span>
              <strong>{steps}</strong>
              <span>Index {i}</span>
            </button>
          ))}
        </div>
      </div>
      <output className={styles.reading}>
        <b>Minute {minute} → index {index}</b>
        <span>{index === 0 ? "The first slot has index 0." : `Slot numbers start at 0, so ${minute} − 1 = ${index}.`} The watch reads <b>{series[index]} steps</b>.</span>
      </output>
    </figure>
  );
}
