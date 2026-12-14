"use client";

import { useEffect, useState } from "react";
import CopyButton from "@/components/cosmos/CopyButton";
import { Tex } from "@/viz/kit/Tex";
import { counts, defaultInputs, readInputs, writeInputs, type BayesInputs } from "./experiment";
import Population from "./Population";
import "./explorer.css";

const number = new Intl.NumberFormat("en", { maximumFractionDigits: 12 });
const percentage = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 2 });
type Tally = ReturnType<typeof counts>;

function readView() {
  const params = new URLSearchParams(window.location.search);
  const comparison = params.get("compare");
  const inputs = readInputs(params.toString());
  return {
    inputs,
    filtered: params.has("positives")
      ? params.get("positives") === "1"
      : inputs.round === 2 || ["3", "4", "5"].includes(params.get("step") ?? ""),
    pinned: comparison ? readInputs(comparison) : null,
  };
}

function writeView(params: URLSearchParams, view: ReturnType<typeof readView>) {
  writeInputs(params, view.inputs);
  if (view.filtered) params.set("positives", "1");
  else if (view.inputs.round === 2) params.set("positives", "0");
  else params.delete("positives");
  if (view.pinned) {
    const comparison = new URLSearchParams();
    writeInputs(comparison, view.pinned);
    params.set("compare", comparison.toString());
  } else params.delete("compare");
}

function Rate({ label, value, onChange }: { label: string; value: number; onChange: (rate: number) => void }) {
  const reading = `${number.format(value)}%`;
  return <label className="bayes-rate">
    <span>{label}</span>
    <span aria-hidden="true">{reading}</span>
    <input type="range" min={0} max={100} step={0.1} value={value} aria-valuetext={reading}
      onChange={event => onChange(event.currentTarget.valueAsNumber)} />
  </label>;
}

function PositiveStrip({ tally, label }: { tally: Tally; label: string }) {
  return <div className="bayes-strip">
    <div className="bayes-strip-label"><strong>{label}</strong>
      <span>{number.format(tally.positive)} positives{tally.posterior === null ? "" : ` · ${percentage.format(tally.posterior)} affected`}</span>
    </div>
    {tally.posterior === null ? <div className="bayes-strip-empty">No positives</div> : (
      <div className="bayes-strip-bar" aria-hidden="true">
        <span className="bayes-affected-pattern" style={{ flexBasis: `${tally.posterior * 100}%` }} />
        <span className="bayes-unaffected-pattern" style={{ flexBasis: `${(1 - tally.posterior) * 100}%` }} />
      </div>
    )}
    <div className="bayes-strip-key">
      <span><i className="bayes-affected-pattern" aria-hidden="true" />{number.format(tally.truePositive)} affected</span>
      <span><i className="bayes-unaffected-pattern" aria-hidden="true" />{number.format(tally.falsePositive)} unaffected</span>
    </div>
  </div>;
}

function CountTable({ tally }: { tally: Tally }) {
  const rows = [
    ["Affected", tally.truePositive, tally.falseNegative, tally.affected],
    ["Unaffected", tally.falsePositive, tally.trueNegative, tally.unaffected],
    ["Total", tally.positive, tally.total - tally.positive, tally.total],
  ] as const;
  return <table className="bayes-table">
    <caption>Expected counts in the tested group</caption>
    <thead><tr><th scope="col">True class</th><th scope="col">Positive</th><th scope="col">Negative</th><th scope="col">Total</th></tr></thead>
    <tbody>{rows.map(([label, positive, negative, total]) => <tr key={label}>
      <th scope="row">{label}</th>
      <td>{number.format(positive)}</td><td>{number.format(negative)}</td><td>{number.format(total)}</td>
    </tr>)}</tbody>
  </table>;
}

export default function Explorer() {
  const [view, setView] = useState(readView);
  const { inputs, filtered, pinned } = view;
  const tally = counts(inputs);
  const result = tally.posterior === null ? "Undefined" : percentage.format(tally.posterior);
  const embed = new URL(window.location.href);
  embed.search = "?embed=1";
  embed.hash = "";
  writeView(embed.searchParams, view);

  useEffect(() => {
    const restore = () => setView(readView());
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  function change(patch: Partial<ReturnType<typeof readView>>) {
    const next = { ...view, ...patch };
    const url = new URL(window.location.href);
    writeView(url.searchParams, next);
    window.history.replaceState(window.history.state, "", url);
    setView(next);
  }

  return <div data-scene-ready="true">
    <p className="bayes-question">Why can a positive test still leave a low chance of the condition?</p>
    <div className="bayes-spread">
      <section className="bayes-working" aria-label="Test and result">
        <p>Filter the results to see how many positives come from each group.</p>
        <div className="bayes-actions">
          <button type="button" className="bayes-primary" aria-pressed={filtered}
            onClick={() => change({ filtered: !filtered })}>Keep positives</button>
          <button type="button" onClick={() => change({ inputs: defaultInputs, filtered: false, pinned: null })}>Reset</button>
        </div>
        <div className="bayes-reading" role="status">
          <p>Chance of the condition given a positive</p>
          <div className="bayes-fraction">
            <div>
              <span><b>{number.format(tally.truePositive)}</b> affected positives</span>
              <span><b>{number.format(tally.positive)}</b> all positives</span>
            </div>
            <strong>{tally.posterior === null ? result : <>≈ {result}</>}</strong>
          </div>
          {tally.posterior === null && <p>No positive results are expected, so there is no positive group to condition on.</p>}
        </div>
        <Rate label={inputs.round === 2 ? "Original prevalence" : "Prevalence"} value={inputs.prevalence}
          onChange={prevalence => change({ inputs: { ...inputs, prevalence } })} />
        <p className="bayes-rates-note">Same test as prevalence changes · {inputs.sensitivity}% sensitivity · {inputs.falsePositiveRate}% false-positive rate</p>
        {filtered && <PositiveStrip tally={tally} label="Positive group · enlarged" />}
        <div className="bayes-actions">
          <button type="button" aria-pressed={pinned !== null} onClick={() => change({ pinned: pinned ? null : inputs, filtered: pinned ? filtered : true })}>
            {pinned ? "Remove pinned mix" : "Pin positive mix"}
          </button>
        </div>
        {pinned && <>
          <PositiveStrip tally={counts(pinned)} label={`Pinned · ${pinned.prevalence}% prevalence · test ${pinned.round}`} />
          {(pinned.sensitivity !== inputs.sensitivity || pinned.falsePositiveRate !== inputs.falsePositiveRate) &&
            <p className="bayes-note">Pinned test rates · {pinned.sensitivity}% sensitivity · {pinned.falsePositiveRate}% false-positive rate</p>}
        </>}
      </section>
      <figure className="bayes-figure">
        <h2>{inputs.round === 1 ? "1,000 observations" : "Retest the first positives"}</h2>
        <figcaption>{inputs.round === 1
          ? `${number.format(tally.affected)} affected · ${number.format(tally.unaffected)} unaffected`
          : `${number.format(tally.total)} of the original 1,000 are tested again, on the same grid scale.`}</figcaption>
        <Population tally={tally} filtered={filtered} />
        <div className="bayes-strip-key bayes-population-key">
          <span><i className="bayes-affected-pattern" aria-hidden="true" />Affected</span>
          <span><i className="bayes-unaffected-pattern" aria-hidden="true" />Unaffected</span>
          {filtered && <span><i className="bayes-faint" aria-hidden="true" />Tested negative</span>}
        </div>
        <p className="bayes-note">The grid uses one slot per expected observation. Part of a slot represents a fractional expectation.</p>
      </figure>
    </div>

    <details className="bayes-reference">
      <summary>Expected counts and Bayes’ rule</summary>
      <div className="bayes-detail-grid">
        <CountTable tally={tally} />
        <div>
          <p>Multiply each class size by its positive rate. Add the two results to get the denominator.</p>
          <p>{number.format(tally.affected)} × {inputs.sensitivity}% = {number.format(tally.truePositive)} affected positives<br />
            {number.format(tally.unaffected)} × {inputs.falsePositiveRate}% = {number.format(tally.falsePositive)} unaffected positives</p>
          <div className="bayes-equation" tabIndex={0} aria-label="Bayes’ rule formula">
            <Tex tex={String.raw`P(H\mid+) = \frac{ps}{ps+(1-p)f}`} display />
          </div>
          <p><i>H</i> means affected and + means a positive result. <i>p</i> is the affected share of the tested group. <i>s</i> is sensitivity and <i>f</i> is the false-positive rate. {inputs.round === 2 && "The affected share among first positives becomes the prior for the repeat."}</p>
        </div>
      </div>
    </details>
    <details className="bayes-reference">
      <summary>Change the test or try a repeat</summary>
      <div className="bayes-detail-grid">
        <div>
          <Rate label="Sensitivity" value={inputs.sensitivity}
            onChange={sensitivity => change({ inputs: { ...inputs, sensitivity } })} />
          <Rate label="False-positive rate" value={inputs.falsePositiveRate}
            onChange={falsePositiveRate => change({ inputs: { ...inputs, falsePositiveRate } })} />
        </div>
        <div className="bayes-actions">
          <button type="button" aria-pressed={inputs.round === 2} onClick={() => {
            const round = inputs.round === 1 ? 2 : 1;
            change({ inputs: { ...inputs, round }, filtered: true });
          }}>Retest first positives</button>
          <p>Repeating uses the same rates and assumes the two results are independent within each true class.</p>
        </div>
      </div>
    </details>
    <details className="bayes-reference">
      <summary>How AI uses the positive fraction</summary>
      <p>Precision is the share of predicted positives that really belong to the target class. A classifier can keep the same sensitivity and false-positive rate but have lower precision where the target class is rarer.</p>
      <p>This example uses synthetic expected counts and fixed rates.</p>
    </details>
    <details className="bayes-reference site-chrome">
      <summary>Embed this view</summary>
      <CopyButton label="Copy embed code" text={`<iframe src="${embed.href.replaceAll("&", "&amp;")}" title="Bayes' rule" width="100%" height="820" style="border:0" loading="lazy"></iframe>`} />
    </details>
  </div>;
}
