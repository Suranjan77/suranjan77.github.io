import { fieldNotes, lessonAt, signature, type Act } from "./fieldNotes";
import { inView } from "./world";
import { notes } from "./notes";
import { isTrackId } from "@/content/curriculum/slugs";

const controls = "button, input, select, summary, [role=slider], [role=button]";
const marks = ".bk-sample, .bk-prediction, .bk-fit-handle, .att-handle, .vector-grip, .grad-handle, .chart-star";
const readings = ".nb-reading, .grad-reading, .vector-formula, .vector-cos, .bayes-reading, .lab-reading, .bk-fit-result, .att-strip";
const sections = "h1, h2, h3, h4, p, th, td, dt, dd, li, figcaption, legend, output, .bk-rule, code, .katex, .nb-visual, .bk-part-h";
const ignore = ".pip-rover,.pip-aside,.pip-effects,.pip-target,dialog,[contenteditable],textarea";
const tidy = (s?: string | null) => s?.replace(/\s+/g," ").trim() ?? "";
const read = (selector: string) => tidy(document.querySelector(selector)?.textContent);
const number = (selector: string) => document.querySelector<HTMLInputElement>(selector)?.valueAsNumber;
const label = (el: Element) => tidy(el.getAttribute("aria-label"));
const short = (s: string, n = 160) => s.length <= n ? s : s.slice(0,n).replace(/\s+\S*$/,"") + "…";

export type Observation = { text: string; act: Act };
export type Change = { control: string; before: string; after: string };

/** Only the values of numeric experiment controls are eligible. No typed text, URLs or fragments. */
export function numericControl(el: Element | null) {
  if (!(el instanceof HTMLInputElement) || !el.matches('input[type=range], input[type=number]') ||
    !el.closest("[data-scene-ready],.bk-frontis") || !Number.isFinite(el.valueAsNumber)) return;
  const name = label(el) || tidy(el.labels?.[0]?.firstChild?.textContent);
  return { name, value: tidy(el.getAttribute("aria-valuetext")) || el.value };
}

export function nameOf(el: Element) {
  if (el.matches("[data-scene-ready]")) return "Experiment";
  if (el.matches(".bk-sample")) return "Sample point";
  if (el.matches(".bk-prediction")) return "Prediction line";
  if (el.matches(".bk-fit-handle")) return "Tilt handle";
  if (el.closest(".bpe-options,.bpe-strip") || el.matches(".bpe-piece")) return "Token pair";
  if (el.matches("button") && el.closest("[data-scene-ready]")?.querySelector(".bpe-strip")) {
    if (el.textContent === "Try aaaa" || el.textContent === "Undo merge") return el.textContent;
    return "Merge control";
  }
  if (el.matches("input,select")) return numericControl(el)?.name || label(el) || "Input";
  if (el.matches(".bk-card,.bk-entry,.bk-entry a")) return tidy(el.querySelector(".bk-h3,.t")?.textContent) || tidy(el.textContent);
  if (el.matches(".katex")) return tidy(el.closest("dd")?.previousElementSibling?.textContent) || "Equation";
  if (el.matches("svg,[role=img]")) return label(el) || "Diagram";
  return label(el) || tidy(el.textContent).replace(/^[←→]\s*|\s*[←→]$/g, "");
}

export function subject(node: EventTarget | null): Element | null {
  if (!(node instanceof Element) || node.closest(ignore)) return null;
  const control = node.closest(controls) ?? node.closest("label")?.control;
  if (control) return control;
  return node.closest(marks) ?? node.closest("a") ?? node.closest(readings) ??
    node.closest(".katex,svg,[role=img],canvas") ?? node.closest(sections);
}

export function subjectAt(x: number, y: number) {
  for (const node of document.elementsFromPoint(x,y)) {
    const el = subject(node);
    if (el) return el;
  }
  return null;
}

export function canInspect(el: Element | null): el is Element {
  return !!el && el.matches(controls + ",a," + marks + "," + readings + ",.katex,svg,[role=img],canvas,figcaption,h1,h2,h3,h4,th,td,dt,dd,p,code,legend,.bk-rule");
}

/** Use the same displayed readings as the experiment. A printed zero never establishes an exact equality. */
export function observation(path: string): Observation | undefined {
  const slug = lessonAt(path);
  const act = signature(path);
  if (path === "/") {
    const slope = number(".bk-fit-controls input");
    const error = read(".bk-fit-result strong");
    if (slope === undefined || !error) return;
    const fitted = read(".bk-fit-controls button") === "Reset";
    return { act: fitted ? "weigh" : act, text: `At slope ${slope}, the mean squared error is ${error}. ` +
      (fitted ? "That’s the best available tilt. I still see gaps." : "Each dashed gap gets squared before we average them.") };
  }
  if (!slug || !document.querySelector("[data-scene-ready]")) return;
  switch (slug) {
    case "vectors-and-dot-product": {
      const ranking = read(".vector-working [aria-live]");
      if (ranking) return { act: "weigh", text: ranking };
      const length = number('.vector-control input[aria-label="Length of a"]');
      const angle = number('.vector-control input[aria-label="Angle θ"]');
      const dot = read(".vector-formula span:last-child b");
      const shadow = read(".vector-formula span:first-child b");
      const base = read(".vector-formula span:nth-child(3) b");
      if (length === 0) return { act: "spring", text: "Zero length! The dot product is 0. With no direction for a, cosine is undefined." };
      if (angle === 90) return { act, text: "At 90° there’s no shadow along b. The dot product is zero, however long the arrows are." };
      return { act, text: `Shadow ${shadow} times length ${base} gives a dot product of about ${dot}. Cosine is ${read(".vector-cos strong")}.` };
    }
    case "gradients": {
      const slope = read(".grad-result");
      // This sentence is computed from the unrounded projection, including the exact level preset.
      return { act: slope === "0" ? "weigh" : act, text: read(".grad-summary-sentence") };
    }
    case "bayes-rule": {
      const num = read(".bayes-frac-num b");
      const den = read(".bayes-frac-den b:last-of-type");
      const ratio = read(".bayes-frac-result");
      if (ratio === "Undefined") return { act: "scan", text: read(".bayes-summary-sentence") };
      const affected = !!document.querySelector('.bayes-frame-switch button:last-child[aria-pressed="true"]');
      const repeat = !!document.querySelector(".bayes-repeat-banner");
      const group = affected ? (repeat ? "affected first positives" : "affected cases") : (repeat ? "double positives" : "positives");
      return { act, text: `Expected counts give ${num} out of ${den} ${group} ${ratio}. ` +
        (affected ? "We’re measuring sensitivity." : "The denominator includes false positives.") };
    }
    case "svd-low-rank": {
      const rank = number('.svd input[aria-label="Layers kept"]');
      const cost = number('.svd input[aria-label="Storage budget"]');
      if (rank === undefined || cost === undefined) return;
      const diagram = document.querySelector(".svd .lab-diagram");
      const pixel = diagram ? label(diagram) : "";
      return { act, text: `${rank} × 65 = ${cost.toLocaleString("en")} numbers. ` +
        (cost > 1024 ? "That’s more than the original 1,024. " : "") + pixel };
    }
    case "self-attention": {
      const output = read(".att .lab-reading h2");
      const source = read(".att .lab-reading p");
      const transfer = read(".att-value small");
      if (!source || !output) return;
      return { act: source.includes("masked") ? "signal" : act, text: `${output}. ${source.includes("masked") ? source : transfer} ` +
        (source.includes("masked") ? "Its weight is zero." : "Value edits leave the weights alone.") };
    }
    case "tokenisation-bpe": {
      // Both strips and the pair labels may contain the visitor’s own text.
      const count = document.querySelectorAll(".bpe-strip [data-end=true]").length;
      const seams = document.querySelectorAll(".bpe-count").length;
      const joins = document.querySelectorAll(".bpe-join").length;
      const usable = [...document.querySelectorAll(".bpe-join")].filter(e => e.textContent === "∪").length;
      return { act, text: `${count} training tokens. ` + (joins ? `I count ${seams} matching seams and ${usable} usable joins. Two joins can’t share a symbol.` : "No adjacent pair to merge.") };
    }
    default: {
      const sentence = read(".nb-reading p");
      return sentence ? { act, text: short(sentence, 225) } : { act, text: notes[slug][0] };
    }
  }
}

export function liveReply(path: string, change?: Change): Observation | undefined {
  const result = observation(path);
  if (!result || !change || change.before === change.after) return result;
  return { ...result, text: `${change.control} went from ${change.before} to ${change.after}. ${result.text}` };
}

function linkNote(el: Element) {
  const href = el.getAttribute("href") ?? "";
  const slug = lessonAt(href);
  if (slug) return { act: fieldNotes[slug].act, text: `${short(nameOf(el),65)}. ${notes[slug][0]}` };
  const track = href.split("/")[2];
  if (href.startsWith("/atlas/") && isTrackId(track)) {
    const copy = tidy(el.querySelector(".tag")?.textContent);
    return { act: signature(href), text: copy || `A whole shelf of ${nameOf(el).toLowerCase()} experiments. You can open any of them.` };
  }
  if (href === "/atlas") return { act: "orbit", text: "The atlas! Follow any point on its map to see the ideas behind it." } as const;
  if (href === "/") return { act: "pendulum", text: "Back to my tightrope. The green line makes predictions. I make adjustments to my balance." } as const;
  if (href.startsWith("/about") || href === "#pip") return { act: "scan", text: "There’s a section called Meet Thopa. That’s where you can switch my local memory on or erase it." } as const;
  return { act: "scan", text: href.startsWith("#") ? "A shortcut to a section of this notebook." : "A reference for the curious. I’ll leave the page turning to you." } as const;
}

export function inspect(el: Element, path: string): Observation {
  const slug = lessonAt(path);
  const act = signature(path);
  if (el.matches("a")) return linkNote(el);
  if (el.matches(".bk-sample")) {
    const x = Number(el.getAttribute("data-x")), y = Number(el.getAttribute("data-y"));
    const slope = number(".bk-fit-controls input");
    if (slope !== undefined) return { act:"toss", text:`At x = ${x}, I see y = ${y}. The line predicts ${+(x*slope).toFixed(3)}, leaving a signed gap of ${+(y-x*slope).toFixed(3)}.` };
  }
  if (el.matches(".bk-fit-handle")) return { act:"pendulum", text:"Pull this green handle up or down. The slope changes and every dashed gap gets measured again." };
  if (el.matches(".bk-search-trigger")) return { act: "scan", text: "Search by name or abbreviation. Press / anywhere outside an input. I tried shouting. This works better." };
  if (el.matches(".bk-nav-menu summary")) return { act: "stack", text: "Eight topics under one little flap. Pick whichever shelf looks interesting." };
  if (el.matches("#pip button")) return { act: "signal", text: "This switch controls my notebook on this device. I’ll never write down our conversation." };
  if (el.matches("summary")) {
    const heading = short(nameOf(el),64);
    if (/embed/i.test(heading)) return { act:"stack", text:"This gives you a snippet for putting the live experiment on another page. I stay here." };
    return { act: "scan", text: `“${heading}” ${el.closest("details")?.open ? "is open" : "unfolds here"}. ${slug ? notes[slug][0] : "I like a good footnote."}` };
  }
  if (el.matches("button")) {
    const name = nameOf(el);
    if (/reset/i.test(name)) return { act:"spring", text:"This brings the experiment back to its starting values. Rewinding me only undoes my acrobatics." };
    if (/^copy (view|embed)/i.test(name)) return { act:"stack", text:"A copy carries the experiment settings with it. My notebook stays on this device." };
    if (/^best fit/i.test(name)) return { act:"weigh", text:"This chooses the available tilt with the smallest mean squared error. It’s quite steep for a creature my size." };
    if (/pin (copy|comparison|output|current|pixel)/i.test(name)) return { act:"stack", text:"Keep a copy for comparison, then change one thing. Watch what moves away from the copy." };
    if (slug && el.closest("[data-scene-ready]")) {
      if (slug === "tokenisation-bpe") return observation(path)!;
      const role = el.closest("fieldset")?.querySelector("legend")?.textContent || el.parentElement?.getAttribute("aria-label");
      const state = el.matches(":disabled") ? " is unavailable right now" : el.matches('[aria-pressed=true]') ? " is selected" : "";
      const tip = fieldNotes[slug];
      return { act, text: `${role ? short(role,42)+" · " : ""}${short(name,54)}${state}. ${name.includes(tip.find) ? tip.clue : notes[slug][0]}` };
    }
  }
  const input = numericControl(el);
  if (input) {
    const explanation = slug && input.name.includes(fieldNotes[slug].find) ? fieldNotes[slug].clue : observation(path)?.text;
    return { act, text: `${input.name} is set to ${input.value}. ${explanation ?? "Use the arrow keys for small changes."}` };
  }
  if (el.matches("input,textarea")) return { act:"merge", text:"You can try your own text here. I keep my paws off the words. A copied example link includes them." };
  if (slug && (el.matches("h1, .katex, dt, dd, code, select") || el.closest(".katex"))) return { act, text:notes[slug][0] };
  if (el.closest("#privacy")) return { act:"signal", text:"My optional memory stays on this device. Your messages never go in it." };
  if (el.closest("#pip")) return { act:"scan", text:"That’s my biography. The diagram of my most embarrassing landing has been redacted." };
  if (el.closest(".bk-frontis, [data-scene-ready]")) {
    const live = observation(path);
    if (live) return live;
  }
  if (slug) return { act, text:notes[slug][0] };
  if (el.matches(".bk-rule")) return { act:"pendulum", text:"A perfectly good rule. A perfectly terrible place to practise somersaults." };
  if (el.closest(".star-chart")) return { act:"orbit", text:"These lines connect related lessons. Focus a dot to see the ideas it builds on." };
  const heading = el.closest("section,header,main")?.querySelector("h1,h2,h3");
  return { act, text: heading ? `I’ve landed in “${short(tidy(heading.textContent),58)}”. ${path === "/" ? "Try a coral dot on the graph. I’m practising my catch." : "Try dropping me on a link for a peek inside."}`
    : "Blank paper! An excellent landing pad. Try a link, graph or control next." };
}

const normal = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Only search visible page controls. The visitor’s query never becomes a CSS selector. */
export function locate(path: string, requested?: string) {
  const slug = lessonAt(path);
  const hint = slug ? fieldNotes[slug] : undefined;
  const query = normal(requested ?? hint?.find ?? (path === "/" ? "Tilt the line" : "Search"));
  const pool = [...document.querySelectorAll("main :is(button,input,summary,select,a),header :is(a,button,summary)")].filter(el =>
    !el.closest(ignore) && !el.matches(":disabled") && el.getClientRects().length);
  // A guide link can have the same title as a slider. Prefer the live experiment.
  const scene = pool.filter(el => !el.matches("a") && el.closest("[data-scene-ready],.bk-frontis"));
  const find = (options: Element[]) => options.find(el => normal(nameOf(el)) === query) ??
    options.find(el => normal(nameOf(el)).includes(query));
  const match = query && (find(scene) ?? find(pool));
  if (match) return { el:match, tip: requested || !hint ? inspect(match,path) : {act:hint.act,text:hint.clue} };
  if (requested) return;
  const fallback = scene.find(el => el.matches('input[type="range"],[aria-pressed=false]') && inView(el.getBoundingClientRect()))
    ?? scene.find(el => el.matches('input[type="range"],[aria-pressed=false]')) ?? scene[0] ?? pool.find(el => el.matches("main a"));
  if (fallback) return {el:fallback,tip:inspect(fallback,path)};
}

export function localJoke(path: string, turn = 0) {
  const slug = lessonAt(path);
  if (slug && turn%2 === 0) return fieldNotes[slug].quip;
  const jokes = path === "/" ? [
    "I’m a very good fit for this line. My centre of gravity disagrees.",
    "I squared my errors. Now they have corners.",
    "My balance is improving. My sample size is one.",
  ] : [
    "I ran a controlled experiment. I dropped myself twice and controlled absolutely nothing.",
    "I’ve found a leak in the model. Hang on. It’s me.",
    "My first hypothesis was that I could fly. I’ve published a correction.",
    "I did a double-blind study. I took my glasses off.",
  ];
  return jokes[(slug ? Math.floor(turn/2) : turn)%jokes.length];
}
