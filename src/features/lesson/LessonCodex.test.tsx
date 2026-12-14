import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { getLesson } from "@/content/curriculum";
import LessonCodex from "./LessonCodex";

const lesson = getLesson("matrices-as-transformations")!;
const html = renderToStaticMarkup(<LessonCodex lesson={lesson} prerequisites={[]} next={[]} embed="" />);

describe("LessonCodex — the one codex (C)", () => {
  it("has exactly one section labelled Explanation", () => {
    expect(html.match(/aria-label="Explanation"/g)).toHaveLength(1);
  });
  it("carries every step's claim and the codex paragraphs, server-rendered", () => {
    for (const s of lesson.steps!) expect(html).toContain(s.claim!.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"));
    expect(html).toContain("The floor plan uses column vectors in two dimensions.");
  });
});
