import { findLesson, lessonPath, lessons, tracks } from "@/content/curriculum";
import { notes } from "./notes";
import type { Memory } from "./memory";

const directory = [
  "Pick a question, change one input and watch what happens to the maths.",
  "Think of this as a lab bench. Every lesson has its own experiment, ready to go.",
  "Press / to search for a technique. I tried shouting its name. The keyboard works better.",
];
const home = [
  "A model learns by adjusting its predictions to reduce an error.",
  "Picture a ruler balanced on a pin. Tilt it to get closer to the dots on both sides.",
  "Tilt the line towards the rising dots, then compare your error with Best fit.",
];

export function notebook(path: string, memory: Memory) {
  const [, , trackId, slug] = path.split("/");
  const lesson = findLesson(slug);
  const track = tracks.find(t => t.id === trackId);
  const favourite = tracks.map(t => ({
    track: t, count: lessons.filter(l => l.track === t.id).reduce((n, l) => n + (memory.visits[l.slug] ?? 0), 0),
  })).sort((a, b) => b.count - a.count)[0];
  const topic = track ?? (favourite.count > 1 ? favourite.track : undefined);
  const choices = lessons.filter(l => l.status === "live" && l !== lesson && (!topic || l.track === topic.id));
  const least = Math.min(...choices.map(l => memory.visits[l.slug] ?? 0));
  const next = choices.filter(l => (memory.visits[l.slug] ?? 0) === least);
  const last = memory.last && findLesson(memory.last);
  const tips = lesson ? notes[lesson.slug] : path === "/" ? home : track ? [
    track.tagline + ".",
    notes[choices[0].slug][1],
    "Open “" + choices[0].title + "”. " + notes[choices[0].slug][2],
  ] : path === "/about" ? [
    "Your browser runs the experiments. My optional notebook stays on this device.",
    "A shared link is a recipe. Someone else can open it to recreate your experiment.",
    "Look under Privacy to see what goes into a shared link.",
  ] : path === "/atlas" ? directory : [
    "This page is missing. My glasses are innocent this time.",
    "It’s like a page number that points past the end of a book.",
    "Choose Browse all lessons, or ask me to surprise you.",
  ];
  const link = (item: typeof lessons[number]) => ({ title: item.title, href: lessonPath(item) });
  return {
    tips,
    why: lesson?.inAI,
    previous: last && last !== lesson ? link(last) : null,
    topic: topic?.title,
    favourite: favourite.count > 1 ? favourite.track.title : null,
    suggestions: next.map(link),
  };
}
