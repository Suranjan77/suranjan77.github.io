import { fieldNotes, type Act } from "./fieldNotes";
import { nameOf } from "./observe";
import type { LessonSlug } from "@/content/curriculum/slugs";

export type Gesture = "divide" | "shutters" | "compress" | "steady" | "topple";
type Moment = { gesture?: Gesture; act?: Act; aside: string };

const value = (name: string) => document.querySelector<HTMLInputElement>(
  `[data-scene-ready] input[aria-label="${name}"]`,
)?.valueAsNumber;

/** Reactions to an experiment the reader actually performed. No inference from rounded results. */
export function moment(slug: LessonSlug | undefined, el: Element): Moment | undefined {
  if (!slug || !el.closest("[data-scene-ready]")) return;
  const name = nameOf(el);
  const note = fieldNotes[slug];
  const featured = name.includes(note.find);
  switch (slug) {
    case "vectors-and-dot-product":
      if (value("Length of a") === 0) return {
        gesture:"compress", aside:"Zero length. I’ve lost my sense of direction too.",
      };
      if (value("Angle θ") === 90) return {
        gesture:"steady", aside:"Two perfectly good arrows. Not a speck of shadow along b.",
      };
      break;
    case "gradients":
      if (featured) return { gesture:"steady", aside:"Level at the pin. I’ll check again before I take another step." };
      if (name.startsWith("Reverse")) return { act:"pendulum", aside:"Same cut, opposite way. I was going backwards anyway." };
      break;
    case "bayes-rule":
      if (el.closest(".bayes-frame-switch")) return {
        act:"weigh", aside:"Same true positives. Different people in the denominator.",
      };
      break;
    case "svd-low-rank": {
      const rank = value("Layers kept");
      if (rank === 0) return { gesture:"compress", aside:"Zero layers. Even my outline is over budget." };
      if (rank !== undefined && rank >= 16) return {
        gesture:"topple", act:"stack",
        aside:`I packed ${(rank*65).toLocaleString("en")} numbers into a job for 1,024. Oof.`,
      };
      break;
    }
    case "self-attention":
      if (document.querySelector(".att .lab-reading p")?.textContent?.includes("is masked")) {
        return { gesture:"shutters", aside:"Masked. I can wave all I like and the output won’t see it." };
      }
      if (name.startsWith("Key ")) return { act:"weigh", aside:"Key changed. I’m watching the shares." };
      if (name.startsWith("Value ")) return { act:"merge", aside:"The values get to move. The weights sit this one out." };
      break;
    case "rnn-lstm":
      if (featured) return { gesture:"shutters", aside:note.quip };
      break;
    case "tokenisation-bpe":
      if (featured) return { gesture:"divide", aside:"Three seams, two joins. My middle pair needs an extra letter." };
      if (name === "Merge control") return { gesture:"divide", aside:note.quip };
      break;
    case "multi-head-positional":
    case "random-forests":
    case "reverse-sampling":
    case "autoencoders-vae":
      if (featured) return { gesture:"divide", aside:note.quip };
      break;
    case "forward-noising":
      if (el instanceof HTMLInputElement && el.value === el.max) return { gesture:"compress", aside:note.quip };
      break;
  }
  if (featured && el.matches("button")) return { act:note.act, aside:note.quip };
}
