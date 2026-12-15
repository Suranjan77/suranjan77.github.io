import { describe, expect, it } from "vitest";
import { fresh } from "./memory";
import { freshSession, reply } from "./reply";
import { pickGlyph, pickMusing } from "./thoughts";
import type { QuizPhase } from "./Pip";

const vectors = "/atlas/linear-algebra/vectors-and-dot-product";

describe("Pip's notebook replies", () => {
  it.each([
    ["rewind", "rewind"],
    ["Pip, can you travel through time?", "rewind"],
    ["teleport", "warp"],
    ["travel through space", "warp"],
  ])("recognises %s outside a quiz", (prompt, action) => {
    expect(reply(prompt, "/", fresh(), 0).action).toBe(action);
    expect(reply(prompt, "/", fresh(), 0, "lobby").action).toBeUndefined();
  });

  it.each([
    ["Pip, could you explain this in one line?", 0, "dot product"],
    ["Why does this work?", 0, "dot product"],
    ["Can you give me an analogy?", 1, "cyclist"],
    ["Explain it like I’m five", 1, "cyclist"],
    ["What should I try here?", 2, "Projection"],
  ])("uses the current experiment for %s", (query, help, clue) => {
    const result = reply(query, `${vectors}/`, fresh(), 0);
    expect(result.help).toBe(help);
    expect(result.text).toContain(clue);
  });

  it("uses the saved preference for general help without updating it", () => {
    const memory = { ...fresh(), help: [0, 3, 1] };
    expect(reply("I'm stuck", vectors, memory, 0)).toMatchObject({ help: 1 });
    expect(reply("explain", vectors, memory, 0)).toMatchObject({ help: 0 });
    expect(memory.help).toEqual([0, 3, 1]);
  });

  it("finds an application, a related visit and the last experiment", () => {
    const memory = { ...fresh(), last: "vectors-and-dot-product" as const };
    const application = reply("Where does AI use this?", vectors, memory, 0);
    expect(application.text).toMatch(/attention/i);
    expect(reply("What's the point?", vectors, memory, 0)).toEqual(application);
    expect(application.help).toBeUndefined();

    const suggestion = reply("Can you recommend another experiment?", vectors, memory, 0);
    expect(suggestion.link?.href).toMatch(/^\/atlas\/linear-algebra\//);
    expect(suggestion.link?.href).not.toBe(vectors);
    expect(reply("go back to the last lesson", "/", memory, 0).link?.href).toBe(vectors);
  });

  it("reports visible time and answers an unfamiliar prompt without echoing it", () => {
    expect(reply("How long have I been here?", "/", fresh(), 86).text).toContain("1m 26s");
    const query = "My name is Personal Detail XYZ";
    const unknown = reply(query, "/", fresh(), 0);
    expect(unknown.text).toContain("analogy");
    expect(unknown.text).not.toContain(query);
  });
});

describe("Pip's playful replies", () => {
  it.each([
    ["Pip, could you hang upside down by your legs?", "hang"],
    ["Play with the point", "ball"],
    ["Kick that coral dot", "ball"],
    ["Get splashed and gather back together", "splat"],
    ["Leave an ink trail", "leak"],
    ["Split into two", "twins"],
    ["Inspect", "inspect"],
    ["What did I just change?", "reading"],
    ["Tell me a joke", "joke"],
    ["Lab trick", "science"],
  ])("recognises %s on the site only", (query,action) => {
    expect(reply(query,vectors,fresh(),0).action).toBe(action);
    expect(reply(query,vectors,fresh(),0,"join").action).toBeUndefined();
  });

  it("can point to a named control and thinks about the current experiment", () => {
    expect(reply("Point to the length of b",vectors,fresh(),0)).toMatchObject({action:"point",target:"length of b"});
    expect(reply("What are you thinking?",vectors,fresh(),0).text).toContain("90°");
    expect(reply("Where is this used in AI?",vectors,fresh(),0).action).toBeUndefined();
  });

  it.each([
    ["Hi Pip!", { mood: "wave" }],
    ["Can I pet you?", { mood: "love" }],
    ["Feed Pip some π", { mood: "snack", snack: "π" }],
    ["Can I give you a snack?", { mood: "snack", snack: "π" }],
    ["Here's some Σ", { mood: "snack", snack: "Σ" }],
    ["Have a snack of ∞", { mood: "snack", snack: "∞" }],
    ["Put on a crown, please", { accessory: "Crown" }],
    ["Change your outfit", { accessory: "Scarf" }],
    ["Take a nap", { action: "sleep" }],
    ["Wake up, Pip!", { action: "wake" }],
    ["Can you show me a trick?", { action: "trick" }],
    ["Walk along the line", { action: "walk" }],
    ["Come here please", { action: "come" }],
  ])("recognises %s", (query, playfulReply) => {
    expect(reply(query, "/", fresh(), 0)).toMatchObject(playfulReply);
  });
});

describe("Pip on the classroom quiz screens", () => {
  it.each<[QuizPhase, string]>([
    ["join", "six digits"],
    ["lobby", "teacher"],
    ["reveal", "big screen"],
    ["end", "another go"],
  ])("limits %s to phase-appropriate replies and play", (phase, clue) => {
    const memory = { ...fresh(), last: "eigenvectors" as const, help: [0, 0, 3] };
    for (const query of ["How do I join?", "Tell me the answer", "Give me an analogy", "Suggest a lesson", "Last lesson"]) {
      const result = reply(query, vectors, memory, 14, phase);
      expect(result.text).toContain(clue);
      expect(result.help).toBeUndefined();
      expect(result.link).toBeUndefined();
    }
    expect(reply("Can I pat you?", vectors, memory, 14, phase).mood).toBe("love");
    expect(reply("What is 2 + 2?", vectors, memory, 14, phase).text).toContain(clue);
    expect(reply("Explain eigenvectors", vectors, memory, 14, phase).link).toBeUndefined();
  });
});

describe("Pip's cross-lesson search, curriculum depth and follow-ups", () => {
  it("finds other lessons by name, acronym, or typo and links to them", () => {
    const bayes = reply("What is Bayes rule?", "/", fresh(), 0);
    expect(bayes.text).toMatch(/true positives/i);
    expect(bayes.link?.href).toBe("/atlas/probability/bayes-rule");

    const attention = reply("Give me an analogy for self attention", "/", fresh(), 0);
    expect(attention.text).toMatch(/catalogue/i);
    expect(attention.link?.href).toBe("/atlas/llms/self-attention");

    const svd = reply("Where is SVD used in AI?", "/", fresh(), 0);
    expect(svd.text).toMatch(/rank|compress|lora|matrix/i);
    expect(svd.link?.href).toBe("/atlas/linear-algebra/svd-low-rank");

    const typo = reply("explain eigenvectrs", "/", fresh(), 0);
    expect(typo.text).toMatch(/eigenvector/i);
    expect(typo.link?.href).toBe("/atlas/linear-algebra/eigenvectors");

    const track = reply("Tell me about probability", "/", fresh(), 0);
    expect(track.text).toMatch(/Probability/i);
    expect(track.link?.href).toBe("/atlas/probability");
  });

  it("remembers the focused topic across follow-up questions in a session", () => {
    const session = freshSession();
    const first = reply("What is backpropagation?", "/", fresh(), 0, undefined, session);
    expect(first.link?.href).toBe("/atlas/deep-learning/backpropagation");

    const analogy = reply("Give me an analogy", "/", fresh(), 0, undefined, session);
    expect(analogy.text).toMatch(/water bill/i);
    expect(analogy.link?.href).toBe("/atlas/deep-learning/backpropagation");

    const deeper = reply("tell me more", "/", fresh(), 0, undefined, session);
    expect(deeper.text.length).toBeGreaterThan(20);
    expect(deeper.link?.href).toBe("/atlas/deep-learning/backpropagation");
  });

  it("gives deeper detail on repeat explain, walks through steps, and cycles suggestions", () => {
    const session = freshSession();
    const firstExplain = reply("explain this", vectors, fresh(), 0, undefined, session);
    const secondExplain = reply("explain this", vectors, fresh(), 0, undefined, session);
    expect(firstExplain.text).not.toBe(secondExplain.text);

    const step2 = reply("step 2", vectors, fresh(), 0, undefined, session);
    expect(step2.text).toContain("Step 2");
    expect(step2.text).toMatch(/Perpendicular/i);

    const nextStep = reply("next step", vectors, fresh(), 0, undefined, session);
    expect(nextStep.text).toContain("Step 1");

    const sug1 = reply("recommend another experiment", vectors, fresh(), 0, undefined, session);
    const sug2 = reply("recommend another experiment", vectors, fresh(), 0, undefined, session);
    expect(sug1.link?.href).toBeDefined();
    expect(sug2.link?.href).toBeDefined();
    expect(sug1.link?.href).not.toBe(sug2.link?.href);
  });

  it("answers prerequisites, dependents, assumptions, controls, equations, and comparisons", () => {
    const prereq = reply("What should I know before this?", "/atlas/linear-algebra/norms-and-projections", fresh(), 0);
    expect(prereq.link?.href).toBe(vectors);

    const noPrereq = reply("prerequisites?", vectors, fresh(), 0);
    expect(noPrereq.text).toMatch(/stands on its own/i);

    const deps = reply("What builds on this?", vectors, fresh(), 0);
    expect(deps.link?.href).toMatch(/^\/atlas\//);

    const assumptions = reply("What are the assumptions?", vectors, fresh(), 0);
    expect(assumptions.text).toMatch(/coordinates|rounded/i);

    const controls = reply("How do I use this?", vectors, fresh(), 0);
    expect(controls.text).toMatch(/Projection|Word search/i);

    const maths = reply("What equations are here?", vectors, fresh(), 0);
    expect(maths.text).toMatch(/Cosine similarity/i);

    const sameLessonCompare = reply("dot product vs cosine", "/", fresh(), 0);
    expect(sameLessonCompare.link?.href).toBe(vectors);

    const twoLessonCompare = reply("compare svm and decision trees", "/", fresh(), 0);
    expect(twoLessonCompare.text).toMatch(/margin/i);
    expect(twoLessonCompare.text).toMatch(/splits|cuts/i);
    expect(twoLessonCompare.link?.href).toMatch(/^\/atlas\/classical-ml\//);
  });

  it("evaluates quick notebook maths safely and answers site/social questions", () => {
    expect(reply("2 + 2 * 3", "/", fresh(), 0).text).toContain("= 8");
    expect(reply("cos(60 deg)", "/", fresh(), 0).text).toContain("= 0.5");
    expect(reply("What is sqrt(16) + log2(8)?", "/", fresh(), 0).text).toContain("= 7");
    expect(reply("20% of 80", "/", fresh(), 0).text).toContain("= 16");
    expect(reply("5!", "/", fresh(), 0).text).toContain("= 120");
    expect(reply("1 / 0", "/", fresh(), 0).text).toMatch(/infinity/i);

    // Non-math hyphenated concepts still route to topic search, not math errors.
    expect(reply("cross-entropy", "/", fresh(), 0).link?.href).toBe("/atlas/probability/entropy-cross-entropy-kl");

    expect(reply("How many lessons are there?", "/", fresh(), 0).link?.href).toBe("/atlas");
    expect(reply("What can you do?", "/", fresh(), 0).text).toMatch(/maths/i);
    expect(reply("Do you track me?", "/", fresh(), 0).link?.href).toBe("/about#pip");
    expect(reply("Thanks!", "/", fresh(), 0).mood).toBe("love");

    const visitedMemory = { ...fresh(), visits: { "bayes-rule": 2, eigenvectors: 1 } };
    expect(reply("What have I visited?", "/", visitedMemory, 0).text).toContain("2 of");
  });

  it("keeps autonomous antics and context musings spontaneous rather than chat commands", () => {
    expect(reply("dance", "/", fresh(), 0).action).toBeUndefined();
    expect(reply("juggle", "/", fresh(), 0).action).toBeUndefined();
    expect(reply("doodle", "/", fresh(), 0).action).toBeUndefined();
    expect(reply("stretch", "/", fresh(), 0).action).toBeUndefined();
    expect(reply("Are you sentient?", "/", fresh(), 0).mood).toBe("curious");
    expect(reply("What are you thinking?", "/", fresh(), 0).mood).toBe("curious");

    expect(["P", "σ", "μ", "H", "KL"]).toContain(pickGlyph("/atlas/probability/bayes-rule"));
    expect(["∇", "∂", "∫", "dx", "≈"]).toContain(pickGlyph("/atlas/calculus/gradients"));
    expect(pickMusing("/atlas/llms/self-attention").length).toBeGreaterThan(10);
    expect(pickMusing("/atlas/probability/bayes-rule").length).toBeGreaterThan(10);
  });
});
