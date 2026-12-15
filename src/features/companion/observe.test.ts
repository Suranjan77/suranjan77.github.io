// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { lessonSlugs } from "@/content/curriculum/slugs";
import { fieldNotes, lessonAt, signature } from "./fieldNotes";
import { moment } from "./moments";
import { inspect, liveReply, locate, nameOf, numericControl, observation, subject } from "./observe";

const vectors = "/atlas/linear-algebra/vectors-and-dot-product";
const attention = "/atlas/llms/self-attention";
const bpe = "/atlas/llms/tokenisation-bpe";
const find = (s: string) => document.querySelector(s)!;
function scene(content: string) {
  document.body.innerHTML = `<main><article><div data-scene-ready="true">${content}</div></article></main>`;
}
afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe("a notebook full of experiments", () => {
  it("has a real hint and a local punchline for every slug", () => {
    expect(Object.keys(fieldNotes).sort()).toEqual([...lessonSlugs].sort());
    expect(new Set(lessonSlugs.map(slug => fieldNotes[slug].quip)).size).toBe(lessonSlugs.length);
    for (const slug of lessonSlugs) {
      const path = `/atlas/topic/${slug}`;
      expect(lessonAt(path)).toBe(slug);
      expect(signature(path)).toBe(fieldNotes[slug].act);
      expect(fieldNotes[slug].find.length).toBeGreaterThan(2);
    }
    expect(lessonAt("/about")).toBeUndefined();
    expect(observation(attention)).toBeUndefined();
  });

  it("prefers a live slider over an identically named guide and treats a query as text", () => {
    scene('<input type="range" aria-label="Widen the curve · σ"/>');
    find("article").insertAdjacentHTML("afterbegin",'<a href="?step=2">Widen the curve</a>');
    vi.spyOn(Element.prototype,"getClientRects").mockReturnValue([new DOMRect(20,20,100,40)] as unknown as DOMRectList);
    const path = "/atlas/probability/maximum-likelihood";
    expect(locate(path)?.el).toBe(find("input"));
    expect(locate(path,'"] * , div[onclick="')).toBeUndefined();
  });

  it("explains a real sample without mutating its source or the experiment", () => {
    document.body.innerHTML = `<figure class="bk-frontis"><svg><g class="bk-sample" data-x="-2" data-y="-0.5"><circle/></g></svg>
      <div class="bk-fit-controls"><label>Tilt the line<input type="range" min="-1" max="1" step=".05" value=".2"></label><button>Best fit</button></div>
      <div class="bk-fit-result"><strong>3.16</strong></div></figure>`;
    const before = document.body.innerHTML;
    const dot = subject(find("circle"))!;
    expect(dot).toBe(find(".bk-sample"));
    expect(inspect(dot,"/").text).toMatch(/predicts -0.4.+gap of -0.1/);
    expect(observation("/")?.text).toContain("mean squared error is 3.16");
    expect(document.body.innerHTML).toBe(before);
  });
});

describe("Pip reads the actual result", () => {
  it("distinguishes a perpendicular nonzero vector from a zero vector", () => {
    scene('<div class="vector-control"><input type="range" aria-label="Length of a" value="1"><input type="range" aria-label="Angle θ" value="90"></div>');
    const length = find("input") as HTMLInputElement;
    expect(observation(vectors)?.text).toContain("90°");
    expect(moment("vectors-and-dot-product",length)?.gesture).toBe("steady");
    length.value = "0";
    expect(observation(vectors)?.text).toContain("cosine is undefined");
    expect(moment("vectors-and-dot-product",length)?.gesture).toBe("compress");
  });

  it("uses the gradient explanation even when a nonzero slope prints as zero", () => {
    scene('<strong class="grad-result">0</strong><p class="grad-summary-sentence">A small rise.</p>');
    expect(observation("/atlas/calculus/gradients")?.text).toBe("A small rise.");
  });

  it("keeps the selected denominator when conditional probabilities change", () => {
    scene(`<div class="bayes-frame-switch"><button>Among positives</button><button aria-pressed="true">Among affected</button></div>
      <div class="bayes-frac-num"><b>9</b></div><div class="bayes-frac-den"><b>9</b><b>1</b><b>10</b></div>
      <div class="bayes-frac-result">= 90%</div><p class="bayes-summary-sentence">No affected observations.</p>`);
    const path = "/atlas/probability/bayes-rule";
    expect(observation(path)?.text).toMatch(/9 out of 10 affected cases = 90%.*sensitivity/);
    find(".bayes-frac-result").textContent = "Undefined";
    expect(observation(path)?.text).toBe("No affected observations.");
  });

  it("catches the storage crossover and reports the selected pixel", () => {
    scene(`<div class="svd">
      <input type="range" aria-label="Layers kept" value="16">
      <input type="range" aria-label="Storage budget" max="2080" value="1040">
      <svg class="lab-diagram" aria-label="Row 9, column 16."/></div>`);
    expect(observation("/atlas/linear-algebra/svd-low-rank")?.text).toMatch(/16 × 65 = 1,040.*more than.*1,024.*Row 9/);
    expect(moment("svd-low-rank",find("input"))?.gesture).toBe("topple");
  });

  it("reports the last numerical edit, and distinguishes a masked source", () => {
    scene(`<div class="att"><section class="lab-reading"><h2>◆ Output (2, 1)</h2><p>Rain contributes.</p></section>
      <div class="att-value"><small>Moving Rain by 1 moves ◆ by 0.5.</small><input type="range" aria-label="Value x" value="4"></div></div>`);
    const el = find("input");
    expect(numericControl(el)).toEqual({name:"Value x",value:"4"});
    expect(liveReply(attention,{control:"Value x",before:"2",after:"4"})?.text)
      .toMatch(/Value x went from 2 to 4.*Output \(2, 1\).*0\.5.*weights alone/);
    find("p").textContent = "Glass is masked. Its key and value have no effect on this query.";
    expect(observation(attention)?.text).toContain("Its weight is zero");
    expect(moment("self-attention",el)?.gesture).toBe("shutters");
  });

  it("counts seams and non-overlapping joins without exposing text, token labels or pairs", () => {
    scene(`<div class="nb-visual">
      <input value="private-example"><div class="bpe-strip" aria-label="private-example">
      <span data-end="true">private-example</span><b class="bpe-count"></b><b class="bpe-join">∪</b>
      <b class="bpe-count"></b><b class="bpe-join">×</b></div>
      <div class="bpe-options"><button>private-example</button></div></div>
      <button class="preset">Try aaaa</button><button class="merge">Merge private-example</button>`);
    expect(numericControl(find("input"))).toBeUndefined();
    expect(observation(bpe)?.text).toMatch(/2 matching seams and 1 usable join/);
    for (const el of document.querySelectorAll("input,button,.bpe-strip")) {
      expect(nameOf(el)).not.toContain("private-example");
      expect(inspect(el,bpe).text).not.toContain("private-example");
    }
    expect(nameOf(find(".preset"))).toBe("Try aaaa");
  });
});
