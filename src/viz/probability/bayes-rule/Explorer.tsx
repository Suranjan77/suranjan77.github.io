"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import CopyButton from "@/components/cosmos/CopyButton";
import { cancelPendingUrl, replaceUrl, useHydrated } from "@/viz/kit/urlStore";
import {
  counts,
  defaultInputs,
  describeComparison,
  formatCount,
  formatPercent,
  readFrame,
  readInputs,
  writeInputs,
  type BayesCounts,
  type BayesInputs,
  type ReferenceFrame,
} from "./experiment";
import FrameDiagram from "./FrameDiagram";
import "./explorer.css";

type ViewState = {
  inputs: BayesInputs;
  frame: ReferenceFrame;
  pinned: BayesInputs | null;
};

function parseView(searchStr: string): ViewState {
  const params = new URLSearchParams(searchStr);
  const comparison = params.get("compare");
  return {
    inputs: readInputs(params.toString()),
    frame: readFrame(params.toString()),
    pinned: comparison ? readInputs(comparison) : null,
  };
}

function readView(): ViewState {
  return parseView(window.location.search);
}

function writeView(params: URLSearchParams, view: ViewState) {
  writeInputs(params, view.inputs);
  if (view.frame === "affected") params.set("frame", "affected");
  else params.delete("frame");
  if (view.pinned) {
    const comparison = new URLSearchParams();
    writeInputs(comparison, view.pinned);
    params.set("compare", comparison.toString());
  } else {
    params.delete("compare");
  }
}

function Rate({
  label,
  value,
  onChange,
  showNumeric = false,
}: {
  label: string;
  value: number;
  onChange: (rate: number) => void;
  showNumeric?: boolean;
}) {
  const reading = `${formatCount(value)}%`;
  return (
    <div className="bayes-rate">
      <div className="bayes-rate-head">
        <label htmlFor={`rate-${label}`}>{label}</label>
        {showNumeric ? (
          <span className="bayes-rate-num">
            <input
              type="number"
              min={0}
              max={100}
              step={0.1}
              value={value}
              aria-label={`${label} percentage`}
              onChange={(event) => {
                const next = event.currentTarget.valueAsNumber;
                if (Number.isFinite(next)) onChange(Math.min(100, Math.max(0, next)));
              }}
            />
            <span aria-hidden="true">%</span>
          </span>
        ) : (
          <span aria-hidden="true" className="bayes-rate-val">{reading}</span>
        )}
      </div>
      <input
        id={`rate-${label}`}
        type="range"
        min={0}
        max={100}
        step={0.1}
        value={value}
        aria-valuetext={reading}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
      />
    </div>
  );
}

function PinnedCard({
  pinned,
  current,
  frame,
}: {
  pinned: BayesInputs;
  current: BayesInputs;
  frame: ReferenceFrame;
}) {
  const live = counts(current);
  const positive = frame === "positives";
  const tally = counts(pinned);
  const second = frame === "positives" ? tally.falsePositive : tally.falseNegative;
  const denom = frame === "positives" ? tally.positive : tally.affected;
  const ratio = frame === "positives" ? tally.posterior : tally.affectedRatio;
  const ratesDiffer =
    pinned.sensitivity !== current.sensitivity ||
    pinned.falsePositiveRate !== current.falsePositiveRate;

  return (
    <div className="bayes-pinned">
      <div className="bayes-pinned-head">
        <strong>Now · {formatCount(current.prevalence)}% prevalence · test {current.round}</strong>
        <span>{formatCount(live.truePositive)} / ({formatCount(live.truePositive)} + {formatCount(positive ? live.falsePositive : live.falseNegative)}) · <b>{formatPercent(positive ? live.posterior : live.affectedRatio)}</b></span>
      </div>
      <div className="bayes-pinned-head">
        <strong>
          Pinned · {formatCount(pinned.prevalence)}% prevalence · test {pinned.round}
        </strong>
        <span>
          {formatCount(tally.truePositive)} / ({formatCount(tally.truePositive)} + {formatCount(second)}) ·{" "}
          <b>{formatPercent(ratio)}</b>
        </span>
      </div>
      {ratio === null ? (
        <div className="bayes-prop-empty">
          {frame === "positives" ? "No positives" : "No affected observations"}
        </div>
      ) : (
        <div className="bayes-prop-wrap">
          <span className="bayes-prop-caption">Proportion</span>
          <div className="bayes-prop-bar" aria-hidden="true">
            <span className="bayes-affected-pattern" style={{ flexBasis: `${ratio * 100}%` }} />
            <span
              className={frame === "positives" ? "bayes-unaffected-pattern" : "bayes-missed-pattern"}
              style={{ flexBasis: `${(1 - ratio) * 100}%` }}
            />
          </div>
        </div>
      )}
      <div className="bayes-pinned-counts">
        <span>
          {formatCount(tally.truePositive)} affected + · {formatCount(second)}{" "}
          {frame === "positives" ? "unaffected +" : "missed"} · total {formatCount(denom)}
        </span>
      </div>
      {ratesDiffer && (
        <p className="bayes-note">
          Pinned test rates differ · {formatCount(pinned.sensitivity)}% sensitivity ·{" "}
          {formatCount(pinned.falsePositiveRate)}% false-positive rate
        </p>
      )}
    </div>
  );
}

function CountTable({ tally, frame }: { tally: BayesCounts; frame: ReferenceFrame }) {
  const rows = [
    ["Affected", tally.truePositive, tally.falseNegative, tally.affected],
    ["Unaffected", tally.falsePositive, tally.trueNegative, tally.unaffected],
    ["Total", tally.positive, tally.total - tally.positive, tally.total],
  ] as const;
  return (
    <table className={`bayes-table is-${frame}`}>
      <caption>
        Expected counts in the tested group ({frame === "positives" ? "Positive column highlighted" : "Affected row highlighted"})
      </caption>
      <thead>
        <tr>
          <th scope="col">True class</th>
          <th scope="col">Positive</th>
          <th scope="col">Negative</th>
          <th scope="col">Total</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, positive, negative, total]) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td>{formatCount(positive)}</td>
            <td>{formatCount(negative)}</td>
            <td>{formatCount(total)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function Explorer({ equation }: { equation?: ReactNode }) {
  const hydrated = useHydrated();
  const [local, setView] = useState<ViewState | null>(null);
  const initial = useMemo(() => parseView(hydrated ? window.location.search : ""), [hydrated]);
  const view = local ?? initial;
  const latest = useRef<ViewState | null>(null);
  const { inputs, frame, pinned } = view;
  const tally = counts(inputs);
  const second = frame === "positives" ? tally.falsePositive : tally.falseNegative;
  const denom = frame === "positives" ? tally.positive : tally.affected;
  const activeRatio = frame === "positives" ? tally.posterior : tally.affectedRatio;
  const resultText = formatPercent(activeRatio);
  const readingSentence = describeComparison(inputs, tally, frame);
  const repeatDisabled = inputs.round === 1 && tally.positive === 0;

  useEffect(() => {
    const restore = () => {
      cancelPendingUrl();
      const restored = readView();
      latest.current = restored;
      setView(restored);
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  function change(patch: Partial<ViewState>) {
    const next = { ...(latest.current ?? view), ...patch };
    latest.current = next;
    setView(next);
    replaceUrl((url) => writeView(url.searchParams, next));
  }

  const questionHeading =
    frame === "positives"
      ? inputs.round === 2
        ? "P(affected | +, +)"
        : "Chance of the condition given a positive"
      : "Chance of a positive given the condition (sensitivity)";

  return (
    <div data-scene-ready={hydrated ? "true" : undefined}>
      <p className="bayes-question">
        {inputs.round === 2
          ? frame === "positives" ? "Among those who test positive twice, how many are affected?" : "Among affected first positives, how many test positive again?"
          : frame === "affected" ? "Among those affected, how many does the test detect?"
          : inputs.prevalence === 1 && inputs.sensitivity === 90 && inputs.falsePositiveRate === 5
            ? "Why can a test that detects 90% of affected cases still leave a low chance of the condition after a positive?"
            : "Among positive results, what fraction come from the affected group?"}
      </p>

      <div className="bayes-switch-bar">
        <span className="bayes-switch-label">
          Compare the same <b>{formatCount(tally.truePositive)}</b> cases
        </span>
        <div className="bayes-frame-switch" role="group" aria-label="Reference group">
          <button
            type="button"
            className="bayes-primary"
            aria-pressed={frame === "positives"}
            onClick={() => change({ frame: "positives" })}
          >
            Among positives
          </button>
          <button
            type="button"
            className="bayes-primary"
            aria-pressed={frame === "affected"}
            onClick={() => change({ frame: "affected" })}
          >
            Among affected
          </button>
        </div>
      </div>

      {inputs.round === 2 && (
        <div className="bayes-repeat-banner">
          <p>
            <strong>Repeat test</strong> (independent outcomes given true class, unchanged rates):
            1,000 → {formatCount(tally.firstPositive)} first positives →{" "}
            {formatCount(tally.truePositive)} + {formatCount(tally.falsePositive)} ={" "}
            {formatCount(tally.positive)} double positives.
          </p>
          <button
            type="button"
            onClick={() => change({ inputs: { ...inputs, round: 1 } })}
          >
            Return to one test
          </button>
        </div>
      )}

      <div className="bayes-spread">
        <figure className="bayes-figure">
          <FrameDiagram inputs={inputs} tally={tally} frame={frame} />
          <div className="bayes-reading" role="status">
            <p className="bayes-reading-title">{questionHeading}</p>
            <div className="bayes-fraction">
              <div className="bayes-frac-expr">
                <span className="bayes-frac-num">
                  <b>{formatCount(tally.truePositive)}</b> affected positive
                </span>
                <span className="bayes-frac-den">
                  <b>{formatCount(tally.truePositive)}</b> + <b>{formatCount(second)}</b> ={" "}
                  <b>{formatCount(denom)}</b> {frame === "positives" ? "all positives" : "all affected"}
                </span>
              </div>
              <strong className="bayes-frac-result">
                {activeRatio === null
                  ? resultText
                  : frame === "affected"
                    ? `= ${resultText}`
                    : `≈ ${resultText}`}
              </strong>
            </div>
            <p className="bayes-summary-sentence">{readingSentence}</p>
          </div>
        </figure>

        <section className="bayes-working" aria-label="Controls and comparison">
          <Rate
            label={inputs.round === 2 ? "Original prevalence" : "Prevalence"}
            value={inputs.prevalence}
            showNumeric
            onChange={(prevalence) => change({ inputs: { ...inputs, prevalence } })}
          />
          {pinned && <PinnedCard pinned={pinned} current={inputs} frame={frame} />}
          <p className="bayes-rates-note">
            Same test as prevalence changes · {formatCount(inputs.sensitivity)}% sensitivity ·{" "}
            {formatCount(inputs.falsePositiveRate)}% false-positive rate
          </p>

          <div className="bayes-actions">
            <button
              type="button"
              aria-pressed={pinned !== null}
              onClick={() => change({ pinned: pinned ? null : inputs })}
            >
              {pinned ? "Unpin comparison" : "Pin comparison"}
            </button>
            <button
              type="button"
              onClick={() => change({ inputs: defaultInputs, frame: "positives", pinned: null })}
            >
              Reset
            </button>
          </div>



          <p className="bayes-note">
            Expected counts for {inputs.round === 1 ? "1,000 synthetic observations" : `${formatCount(tally.total)} first positives`}.
            Fractional counts are averages over repetitions. Switching the reference group changes the question, never the test.
          </p>
        </section>
      </div>

      <details className="bayes-reference">
        <summary>Expected counts and Bayes’ rule</summary>
        <div className="bayes-detail-grid">
          <CountTable tally={tally} frame={frame} />
          <div>
            <p>Multiply each class size by its positive rate. Add the two results to form the positive denominator.</p>
            <p>
              {formatCount(tally.affected)} × {formatCount(inputs.sensitivity)}% ={" "}
              {formatCount(tally.truePositive)} affected positives
              <br />
              {formatCount(tally.unaffected)} × {formatCount(inputs.falsePositiveRate)}% ={" "}
              {formatCount(tally.falsePositive)} unaffected positives
            </p>
            <div className="bayes-equation" tabIndex={0} aria-label="Bayes’ rule formula">
              {equation ?? <code>P(H | +) = ps / (ps + (1 − p)f)</code>}
            </div>
            <p>
              <i>H</i> means affected and + means a positive result. <i>p</i> is the affected share
              of the tested group, <i>s</i> is sensitivity, and <i>f</i> is the false-positive rate.{" "}
              {inputs.round === 2 &&
                "The affected share among first positives becomes the prior for the repeat."}
            </p>
          </div>
        </div>
      </details>

      <details className="bayes-reference">
        <summary>Change the test or try a repeat</summary>
        <div className="bayes-detail-grid">
          <div>
            <Rate
              label="Sensitivity"
              value={inputs.sensitivity}
              onChange={(sensitivity) => change({ inputs: { ...inputs, sensitivity } })}
            />
            <Rate
              label="False-positive rate"
              value={inputs.falsePositiveRate}
              onChange={(falsePositiveRate) =>
                change({ inputs: { ...inputs, falsePositiveRate } })
              }
            />
          </div>
          <div className="bayes-actions">
            <button
              type="button"
              disabled={repeatDisabled}
              aria-pressed={inputs.round === 2}
              onClick={() => {
                const round = inputs.round === 1 ? 2 : 1;
                change({ inputs: { ...inputs, round }, frame: "positives" });
              }}
            >
              {inputs.round === 2 ? "Return to one test" : "Retest first positives"}
            </button>
            <p>
              {repeatDisabled
                ? "Cannot retest when no first positives are expected."
                : "Repeating uses the same rates and assumes the two results are independent within each true class."}
            </p>
          </div>
        </div>
      </details>

      <details className="bayes-reference">
        <summary>How AI uses the positive fraction</summary>
        <p>
          Precision is the share of predicted positives that truly belong to the target class. A
          classifier can keep the exact same sensitivity (recall) and false-positive rate yet drop
          sharply in precision wherever the target class is rarer.
        </p>
        <p>This example uses synthetic expected counts and fixed rates.</p>
      </details>

      <details className="bayes-reference site-chrome">
        <summary>Embed this view</summary>
        <CopyButton
          label="Copy embed code"
          getText={() => {
            const embed = new URL(window.location.href);
            embed.search = "?embed=1";
            embed.hash = "";
            writeView(embed.searchParams, view);
            return `<iframe src="${embed.href.replaceAll("&", "&amp;")}" title="Bayes' rule" width="100%" height="780" style="border:0" loading="lazy"></iframe>`;
          }}
        />
      </details>
    </div>
  );
}
