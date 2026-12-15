import { findLesson, lessonPath, lessons, trackPath, tracks, type Lesson, type LessonSlug } from "@/content/curriculum";
import type { Accessory, Mood } from "./Inkling";
import { evaluateMath } from "./math";
import { formatTime, type Memory } from "./memory";
import { notebook } from "./notebook";
import { notes } from "./notes";
import { fieldNotes, lessonAt } from "./fieldNotes";
import type { QuizPhase } from "./Pip";
import { dependentsOf, findComparison, findTopic, prerequisitesOf } from "./search";

type MotionCommand = "walk" | "trick" | "come" | "warp" | "rewind" | "hang" |
  "ball" | "splat" | "leak" | "twins" | "science" | "inspect" | "point" | "joke" | "reading";

export type Reply = {
  text: string;
  mood?: Mood;
  link?: { title: string; href: string };
  help?: number;
  accessory?: Accessory;
  snack?: string;
  action?: "sleep" | "wake" | MotionCommand;
  target?: string;
};

/** Ephemeral in-memory chat context for the current tab (never persisted). */
export type Session = {
  focusSlug?: LessonSlug;
  explainedSlug?: LessonSlug;
  stepCursor: number;
  suggestionCursor: number;
  assumptionCursor: number;
  deeperCount: number;
};

export const freshSession = (): Session => ({
  stepCursor: 0,
  suggestionCursor: 0,
  assumptionCursor: 0,
  deeperCount: 0,
});

const outfitLines: Record<Accessory, string> = {
  Plain: "Just my spectacles, then.",
  Scarf: "Warm enough to tackle absolute zero.",
  Crown: "I hereby declare myself ruler of the margins.",
};

const quizTips: Record<QuizPhase, string> = {
  join: "Type the six digits on your teacher’s screen. You’ll get an animal nickname. Keep your real name to yourself.",
  lobby: "You’re in. You can change your nickname while your teacher gets the round started.",
  question: "Read every choice before you tap. The timer is on your teacher’s screen too.",
  waiting: "Answer sent. While the others decide, think about why the other choices are wrong.",
  reveal: "Look at the explanation on the big screen. Which clue mattered most?",
  end: "Pens down, glasses straight. What’s one question you’d like another go at?",
};

function firstSentences(text: string, maxChars = 210): string {
  if (text.length <= maxChars) return text;
  const sentences = text.match(/[^.!?]+[.!?]+/g);
  if (!sentences) return text.slice(0, maxChars - 1).trimEnd() + "…";
  let out = "";
  for (const s of sentences) {
    const candidate = out ? `${out} ${s.trim()}` : s.trim();
    if (candidate.length > maxChars && out) break;
    out = candidate;
    if (out.length >= maxChars * 0.65) break;
  }
  return out || text.slice(0, maxChars - 1).trimEnd() + "…";
}

function linkFor(lesson: Lesson, currentSlug?: string): { title: string; href: string } | undefined {
  return lesson.slug !== currentSlug ? { title: lesson.title, href: lessonPath(lesson) } : undefined;
}

function play(command: string, outfit: Accessory): Reply | undefined {
  if (/^(?:come (?:over |back )?(?:here|to me)|come over|come back|over here|follow me)\b/.test(command)) {
    return { text: "Coming! One foot in front of the… other ink.", mood: "wave", action: "come" };
  }
  if (/^(?:walk|balance|tiptoe)(?: (?:along|across|on))? (?:the |that |a )?line\b/.test(command) || command === "walk") {
    return { text: "Eyes on the line. Spectacles on the bridge. Here goes.", mood: "wave", action: "walk" };
  }
  if (/^(?:wake(?: up)?|rise and shine)\b/.test(command)) {
    return { text: "I was awake the entire time. My glasses can vouch for me.", mood: "wave", action: "wake" };
  }
  if (/^(?:(?:take|have) (?:a )?nap|(?:go to )?sleep|nap|good ?night)\b/.test(command)) {
    return { text: "I’ll be deep in thought. Horizontally.", mood: "sleep", action: "sleep" };
  }
  if (/^(?:(?:can i |let me )?(?:pat|pet)(?: you| pip| your head)?|head pats?|good pip)$/.test(command)) {
    return { text: "Oh. That was quite nice. Purely scientifically.", mood: "love" };
  }
  if (/^(?:feed|eat|snack|here'?s|have|want|take|(?:can i )?give (?:you|pip)|i brought)\b/.test(command)
    && /^(?:feed(?: (?:you|pip))?|snack)$|\b(?:snack|treat|pi|pie|sigma|infinity|cookie|biscuit)\b|[πσς∞]/.test(command)) {
    if (/\b(?:infinity|infinite)\b|∞/.test(command)) return { text: "This might take a while.", mood: "snack", snack: "∞" };
    if (/\bsigma\b|[σς]/.test(command)) return { text: "The sum of all snacks. Magnificent.", mood: "snack", snack: "Σ" };
    return { text: "Exactly the right amount of pie.", mood: "snack", snack: "π" };
  }
  if (/^(?:change|wear|put on|take off|try on|dress|switch|new|outfit|scarf|crown|plain)\b/.test(command)
    && /\b(?:outfit|scarf|crown|plain|clothes|dress)\b/.test(command)) {
    const accessory = /^(?:take off)|\bplain\b/.test(command) ? "Plain"
      : /\bscarf\b/.test(command) ? "Scarf"
      : /\bcrown\b/.test(command) ? "Crown"
      : outfit === "Plain" ? "Scarf" : outfit === "Scarf" ? "Crown" : "Plain";
    return { text: outfitLines[accessory], mood: "wave", accessory };
  }
  if (/^(?:(?:do |show (?:me )?|perform )(?:a |us a |your (?:best )?)?)?trick\b|^(?:do a flip|cartwheel)\b/.test(command)) {
    return { text: "A flawless landing, if you grade the bounce.", mood: "trip", action: "trick" };
  }
}

function fieldwork(command: string): Reply | undefined {
  if (/^(?:(?:play|catch|kick|bounce|fetch|throw|bat|juggle|dribble|play with) (?:me )?(?:the |a |that |one )?(?:red |coral |orange |data )?(?:ball|dot|point)s?|ball|play catch|keepy uppy)\b/.test(command)) {
    return { action: "ball", mood: "wave", text: "Borrowing a dot. I promise to put it back." };
  }
  if (/^(?:hang(?:ing)?(?: out)?|swing|dangle|go upside down|upside down|bat mode)\b/.test(command)) {
    return { action: "hang", mood: "trip", text: "Feet secure. Glasses… less so." };
  }
  if (/^(?:splat|splash|(?:get )?splashed|splatter|explode|puddle|melt|make a splash|turn into (?:a )?(?:puddle|ink)|fall apart|dissolve)\b/.test(command)) {
    return { action: "splat", mood: "trip", text: "Stand back. I’m mostly liquid." };
  }
  if (/^(?:leak(?:ing)?|drip|trail|spill|leave (?:an? )?(?:ink )?trail|run ink|ink trail)\b/.test(command)) {
    return { action: "leak", mood: "curious", text: "Is the cap on? I don’t seem to have a cap." };
  }
  if (/^(?:twins|split(?: in(?:to)? (?:two|half))?|clone yourself|duplicate yourself|make a copy of yourself|double trouble)$/.test(command)) {
    return { action: "twins", mood: "wave", text: "One of us has to be the responsible one. Bagsy the other one." };
  }
  if (/^(?:science|do science|lab trick|do a science trick|do an experiment|show me (?:a )?science trick|your speciality)$/.test(command)) {
    return { action: "science", mood: "think", text: "Let me get my apparatus." };
  }
  if (/^(?:joke|tell (?:me |us )?(?:a |another )?joke|make me laugh|something funny|pun|another joke|be funny)\b/.test(command)) {
    return { action: "joke", mood: "curious", text: "My best material is peer reviewed. By me." };
  }
  if (/^(?:read(?: the)? (?:result|graph|room)|what (?:just )?(?:changed|happened)|what (?:did i|have i) (?:just )?(?:do|change)|what (?:can|do) you see|what are you looking at|explain (?:my|this|the) (?:result|output|change)|right now|what about now|what moved)\b/.test(command)) {
    return { action: "reading", mood: "think", text: "Let me check the reading." };
  }
  if (/^(?:inspect(?: something| this)?|look|magnify|investigate|examine|inspect mode)$/.test(command)) {
    return { action: "inspect", mood: "think", text: "What caught your eye?" };
  }
  const point = command.match(/^(?:(?:point (?:out|to|at)|where(?:'s| is)|inspect|look at|show me where) (?:the )?(.+)|show me|point it out|show me what to try)$/);
  if (point && !/\b(?:use[ds]?|applied|applications?|in ai)\b/.test(point[1] ?? "")) {
    return { action: "point", target: point[1], mood: "wave", text: "I’ll point. You’re in charge of the controls." };
  }
}

type Intent =
  | "why"
  | "analogy"
  | "try"
  | "step"
  | "deeper"
  | "explain"
  | "controls"
  | "maths"
  | "assumptions"
  | "prereqs"
  | "dependents"
  | "open"
  | "none";

function detectIntent(command: string): { intent: Intent; stepNumber?: number } {
  const stepNum = command.match(/\bstep\s+(\d+)\b/);
  if (stepNum) return { intent: "step", stepNumber: Number(stepNum[1]) };

  if (/\b(?:prereq(?:uisite)?s?|what (?:should|do) i know before|before this|background (?:needed|for)|need to know first)\b/.test(command)) {
    return { intent: "prereqs" };
  }
  if (/\b(?:what (?:uses|builds on|comes after|follows) (?:this|it)|where does (?:this|it) lead|follow ?ups?)\b/.test(command)) {
    return { intent: "dependents" };
  }
  if (/\b(?:assumptions?|caveats?|limitations?|simplif(?:y|ies|ied|ication)|edge cases?)\b/.test(command)) {
    return { intent: "assumptions" };
  }
  if (/\b(?:controls?|how (?:do|can) i (?:use|interact|play|manipulate)|what can i (?:drag|click|adjust|move))\b/.test(command)) {
    return { intent: "controls" };
  }
  if (/\b(?:formula|formulas|equation|equations|math|maths|notation|symbols?)\b/.test(command)) {
    return { intent: "maths" };
  }
  if (/\b(?:analog(?:y|ies)|metaphor|like i(?:'m| am) five|eli5|real (?:life|world) comparison|simpler terms|in plain english)\b/.test(command)) {
    return { intent: "analogy" };
  }
  if (/\b(?:next step|another (?:hint|step|thing to try|experiment)|what else (?:should|can) i try|walk me through|guided steps?)\b/.test(command)) {
    return { intent: "step" };
  }
  if (/\b(?:try|what (?:should|can) i (?:do|change)|where (?:should|do) i start|give me (?:a )?hint|experiment to try)\b/.test(command)) {
    return { intent: "try" };
  }
  if (/^(?:why|tell me why)$|\b(?:what(?:'s| is) the point|why (?:does (?:this|it) matter|is (?:this|it) (?:useful|important)|(?:do|would) (?:i|we) (?:need|use) (?:this|it))|(?:use|used|uses|useful|applied) (?:this )?in ai|(?:where|how) (?:does|do) (?:ai|models) use (?:this|it)|real[- ]world use|in ai)\b/.test(command)) {
    return { intent: "why" };
  }
  if (/^(?:more|tell me more|go on|elaborate|deeper|more detail|keep going|continue)$|\b(?:tell me more|more detail|in more depth|elaborate)\b/.test(command)) {
    return { intent: "deeper" };
  }
  if (/\b(?:explain|explanation|one line|summari[sz]e|summary|what (?:is|are|does)|(?:how|why) does (?:this|it) work|what'?s going on|define|meaning of)\b/.test(command)) {
    return { intent: "explain" };
  }
  if (/^(?:take me to|open|go to|show me|find|search for|jump to)\b/.test(command)) {
    return { intent: "open" };
  }
  return { intent: "none" };
}

function answerForLesson(
  lesson: Lesson,
  intent: Intent,
  currentSlug: string | undefined,
  session?: Session,
  stepNumber?: number,
): Reply {
  const link = linkFor(lesson, currentSlug);
  const tips = notes[lesson.slug];

  if (session && session.focusSlug !== lesson.slug) {
    session.focusSlug = lesson.slug;
    session.stepCursor = 0;
    session.assumptionCursor = 0;
    session.deeperCount = 0;
    session.explainedSlug = undefined;
  }

  switch (intent) {
    case "why":
      return { text: lesson.inAI, mood: "think", link };

    case "analogy":
      return { text: tips[1], mood: "think", help: currentSlug === lesson.slug ? 1 : undefined, link };

    case "try":
      return { text: tips[2], mood: "think", help: currentSlug === lesson.slug ? 2 : undefined, link };

    case "step": {
      const steps = lesson.steps;
      if (!steps?.length) return { text: tips[2], mood: "think", link };
      const idx = stepNumber !== undefined
        ? Math.max(0, Math.min(steps.length - 1, stepNumber - 1))
        : (session ? session.stepCursor++ : 0) % steps.length;
      const step = steps[idx];
      return {
        text: `Step ${idx + 1} of ${steps.length} (${step.title}): ${step.prompt} ${step.observe}`,
        mood: "think",
        link,
      };
    }

    case "controls":
      return { text: lesson.interaction, mood: "think", link };

    case "maths": {
      if (!lesson.maths?.length) {
        return { text: tips[0], mood: "think", link };
      }
      const labels = lesson.maths.map((m) => m.label);
      const list = labels.length === 1
        ? labels[0]
        : `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
      return {
        text: `The equations for ${lesson.title} cover ${list}. Open the working on the page to inspect the symbols alongside the drawing.`,
        mood: "think",
        link,
      };
    }

    case "assumptions": {
      const assumptions = lesson.assumptions;
      if (!assumptions?.length) {
        return { text: "Every model simplifies something, though I haven’t jotted down separate caveats for this one.", mood: "think", link };
      }
      const idx = (session ? session.assumptionCursor++ : 0) % assumptions.length;
      return { text: assumptions[idx], mood: "think", link };
    }

    case "prereqs": {
      const prereqs = prerequisitesOf(lesson);
      if (!prereqs.length) {
        return { text: `${lesson.title} stands on its own — no prerequisites needed. Jump straight in.`, mood: "wave", link };
      }
      const names = prereqs.map((p) => p.title).join(" and ");
      return {
        text: `It helps to have met ${names} first, though you can still poke around here right away.`,
        mood: "think",
        link: { title: prereqs[0].title, href: lessonPath(prereqs[0]) },
      };
    }

    case "dependents": {
      const deps = dependentsOf(lesson);
      if (!deps.length) {
        return { text: `${lesson.title} is an endpoint of its own thread. Ask me to recommend another experiment in the atlas.`, mood: "think", link };
      }
      const names = deps.slice(0, 3).map((d) => d.title).join(", ");
      const more = deps.length > 3 ? ` (and ${deps.length - 3} more)` : "";
      return {
        text: `${lesson.title} feeds directly into ${names}${more}.`,
        mood: "wave",
        link: { title: deps[0].title, href: lessonPath(deps[0]) },
      };
    }

    case "deeper": {
      const step = session ? session.deeperCount++ : 0;
      if (step === 0) return { text: firstSentences(lesson.summary), mood: "think", link };
      if (step === 1) return { text: firstSentences(lesson.inAI), mood: "think", link };
      if (lesson.codex?.length) return { text: firstSentences(lesson.codex[0]), mood: "think", link };
      return { text: tips[2], mood: "think", link };
    }

    case "open":
      return {
        text: `${lesson.title}: ${tips[0]}`,
        mood: "wave",
        link: { title: lesson.title, href: lessonPath(lesson) },
      };

    case "explain":
    default: {
      if (session && session.explainedSlug === lesson.slug) {
        return {
          text: firstSentences(lesson.summary),
          mood: "think",
          help: currentSlug === lesson.slug ? 0 : undefined,
          link,
        };
      }
      if (session) session.explainedSlug = lesson.slug;
      return {
        text: tips[0],
        mood: "think",
        help: currentSlug === lesson.slug ? 0 : undefined,
        link,
      };
    }
  }
}

export function reply(
  text: string,
  path: string,
  memory: Memory,
  seconds: number,
  quiz?: QuizPhase,
  session?: Session,
): Reply {
  const command = text.normalize("NFKC").toLowerCase().replace(/[’‘]/g, "'")
    .replace(/[^\p{L}\p{N}'∞]+/gu, " ").trim()
    .replace(/^(?:(?:(?:hi|hello|hey) )?pip |please |(?:can|could|would|will) you )+/, "")
    .replace(/ (?:please|pip)$/, "");

  if (!quiz && /^(rewind|time travel|travel (back )?(in|through) time|turn back time|undo that)/.test(command)) {
    return { text: "I’d like a second opinion from a few seconds ago.", mood: "think", action: "rewind" };
  }
  if (!quiz && /^(warp|teleport|portal|disappear|travel through space)/.test(command)) {
    return { text: "There’s a shortcut on the other side of the paper.", mood: "wave", action: "warp" };
  }
  if (!quiz) {
    const action = fieldwork(command);
    if (action) return action;
  }
  const antics = play(command, memory.accessory);
  if (antics) return antics;

  if (quiz) return { text: quizTips[quiz], mood: "think" };

  if (/^(?:time|page time)$|\bhow long (?:have|was|were|did) (?:i|we)\b|\btime (?:on|have (?:i|we)|did (?:i|we) spend|spent)\b/.test(command)) {
    return { text: `You’ve spent ${formatTime(seconds)} with this page visible. I kept one eye on the clock and one on my glasses.`, mood: "think" };
  }
  if (!command || /^(?:(?:hi|hello|hey|hiya|good morning|good afternoon|good evening)(?: there)?|who are you|what are you|how are you)$/.test(command)) {
    return { text: "I’m Thopa. I live in the margins and occasionally fall out of them.", mood: "wave" };
  }
  if (/^(?:thanks|thank you|thx|cheers|ta|much appreciated)(?: pip)?$/.test(command)) {
    return { text: "Anytime. That’s what margins are for.", mood: "love" };
  }
  if (/^(?:good job|well done|nice|brilliant|clever(?: pip)?|you(?:'re| are) (?:smart|clever|cute|great|awesome|helpful)|i love you|love you)$/.test(command)) {
    return { text: "Flattery will get you everywhere, provided it’s reproducible.", mood: "love" };
  }
  if (/^(?:bye|goodbye|see ya|see you|later)$/.test(command)) {
    return { text: "I’ll be here in the margins whenever you want another look.", mood: "wave" };
  }
  if (/\b(?:are you (?:alive|sentient|real|conscious)|do you have (?:feelings|a soul|a brain)|are you an? ai)\b/.test(command)) {
    return {
      text: "I’m made of SVG curves, teal ink, and an alarming amount of curiosity. I’d say that’s close enough to alive.",
      mood: "curious",
    };
  }
  if (/\b(?:how do you feel|what are you (?:thinking|doing|up to)|are you bored)\b/.test(command)) {
    const slug = lessonAt(path);
    return {
      text: slug ? fieldNotes[slug].quip : path === "/" ? "I’ve got my balance. Now I’m wondering what you’ll do to the line." :
        "I’ve been inspecting the margins. Room for one small experiment and about half a sandwich.",
      mood: "curious",
    };
  }
  if (/\b(?:what can you do|your (?:commands|abilities|skills)|how do you work|what do you know)\b/.test(command)) {
    return {
      text: "Drop me on a graph or a link. Ask “what changed?”, “point to reset”, “why?”, or try some maths. For wet science, try “play ball”, “hang upside down”, “leak” or “splat”.",
      mood: "wave",
    };
  }
  if (/\b(?:privacy|track(?:ing|ed)?|analytics|cookies|save my (?:words|data|messages)|send my)\b/.test(command)) {
    return {
      text: "Everything I say is worked out right here in your browser. I never send or save your words. Optional notebook memory stays on this device.",
      mood: "think",
      link: { title: "Meet Thopa & Privacy", href: "/about#pip" },
    };
  }

  // Quick notebook calculator (safe recursive-descent parser, no eval).
  const calc = evaluateMath(text);
  if (calc) {
    if (calc.ok) {
      return { text: `${calc.expression} = ${calc.formatted}. Checked it twice behind my spectacles.`, mood: "think" };
    }
    if (calc.reason === "infinity") {
      return { text: "That heads off to infinity. Even my spectacles can’t focus that far.", mood: "think" };
    }
    return { text: "That came out undefined — like dividing zero by zero or taking the square root of a grudge.", mood: "think" };
  }

  const page = path.replace(/\/$/, "") || "/";
  const currentSlug = page.split("/")[3];
  const currentLesson = currentSlug ? findLesson(currentSlug) : undefined;
  const book = notebook(page, memory);

  if (/\b(?:last|previous) (?:lesson|experiment|visuali[sz]ation|page)\b|\b(?:where was i|where were we|go back|take me back|return to (?:the )?(?:last|previous))\b/.test(command)) {
    return book.previous
      ? { text: "Found your place. My glasses were on the right way up this time.", link: book.previous, mood: "wave" }
      : { text: "I don’t have an earlier experiment in my notebook yet.", mood: "think" };
  }

  if (/\b(?:my (?:visits|progress|stats|notebook|history)|what have i (?:visited|seen|explored)|how many have i)\b/.test(command)) {
    const visitedCount = Object.keys(memory.visits).length;
    const totalLive = lessons.filter((l) => l.status === "live").length;
    if (visitedCount > 0) {
      const fav = book.favourite ? ` Your favourite corner so far is ${book.favourite}.` : "";
      return {
        text: `My notebook has ${visitedCount} of ${totalLive} experiments marked down.${fav}`,
        mood: "wave",
      };
    }
    return {
      text: "My notebook is blank right now — I only remember visits if you turn on local Memory under About.",
      mood: "think",
      link: { title: "Meet Thopa", href: "/about#pip" },
    };
  }

  if (/\b(?:how many (?:lessons|experiments|topics|tracks)|what (?:tracks|topics|subjects) (?:are there|do you have)|list (?:all )?(?:tracks|topics))\b/.test(command)) {
    const totalLive = lessons.filter((l) => l.status === "live").length;
    const names = tracks.map((t) => t.title).join(", ");
    return {
      text: `There are ${totalLive} live experiments across ${tracks.length} tracks: ${names}.`,
      mood: "wave",
      link: { title: "Browse the atlas", href: "/atlas" },
    };
  }

  if (/\b(?:surprise me|recommend|suggest(?:ion)?|what (?:should|can) i (?:see|explore|look at|try) next|what(?:'s| is) next|(?:another|next|related) (?:lesson|experiment|visuali[sz]ation))\b/.test(command)) {
    const idx = session ? session.suggestionCursor++ % Math.max(1, book.suggestions.length) : 0;
    const link = book.suggestions[idx];
    return link
      ? { text: book.topic ? `I found this one in ${book.topic}. Even through a smudge on my glasses.` : "Here’s an experiment that caught my eye.", link, mood: "wave" }
      : { text: "I’ve run out of experiments to suggest here. The atlas has more to explore.", mood: "think" };
  }

  // Concept / lesson comparison ("X vs Y", "difference between X and Y").
  const comparison = findComparison(text);
  if (comparison) {
    if (comparison.length === 1) {
      const only = comparison[0];
      if (session) session.focusSlug = only.slug;
      return {
        text: firstSentences(only.summary),
        mood: "think",
        link: linkFor(only, currentSlug),
      };
    }
    const [a, b] = comparison;
    const target = a.slug !== currentSlug ? a : b;
    if (session) session.focusSlug = target.slug;
    return {
      text: `${a.title}: ${notes[a.slug][0]} ${b.title}: ${notes[b.slug][0]}`,
      mood: "think",
      link: linkFor(target, currentSlug),
    };
  }

  const { intent, stepNumber } = detectIntent(command);

  // Check if the prompt explicitly refers to the current page ("this", "here").
  const refersToCurrent = /\b(?:this|here)\b/.test(command) && !/\b(?:about|for|of|to)\s+(?!this\b|it\b|here\b)[a-z]{3,}/.test(command);

  // Search across all lessons and tracks when the user names a concept or topic.
  if (!refersToCurrent) {
    const topicMatch = findTopic(text);
    if (topicMatch) {
      if (topicMatch.kind === "lesson") {
        return answerForLesson(topicMatch.lesson, intent === "none" ? "explain" : intent, currentSlug, session, stepNumber);
      }
      const liveInTrack = lessons.filter((l) => l.track === topicMatch.track.id && l.status === "live");
      return {
        text: `${topicMatch.track.title} (${liveInTrack.length} experiments): ${topicMatch.track.tagline}.`,
        mood: "wave",
        link: { title: topicMatch.track.title, href: trackPath(topicMatch.track.id) },
      };
    }
  }

  // Resolve target lesson: explicit "this"/"here" resets to current page; otherwise use session focus if set.
  const targetLesson = refersToCurrent
    ? currentLesson
    : (session?.focusSlug ? findLesson(session.focusSlug) : undefined) ?? currentLesson;

  if (targetLesson && intent !== "none") {
    return answerForLesson(targetLesson, intent, currentSlug, session, stepNumber);
  }

  // Non-lesson pages (home, track page, about, atlas, 404).
  if (intent === "why") {
    return { text: book.why ?? "Ask me on an experiment and I can tell you where it turns up in AI.", mood: "think" };
  }

  const favourite = memory.help.indexOf(Math.max(...memory.help));
  const hint = intent === "analogy" ? 1 : intent === "try" || intent === "step" ? 2 : intent === "explain" || intent === "deeper" ? 0 : -1;
  const help = hint >= 0 ? hint : /^(?:help(?: me)?|i(?:'m| am) stuck)$/.test(command) ? Math.max(0, favourite) : -1;
  if (help >= 0) {
    if (targetLesson) {
      return answerForLesson(targetLesson, help === 1 ? "analogy" : help === 2 ? "try" : "explain", currentSlug, session);
    }
    return { text: book.tips[help], mood: "think", help };
  }

  return {
    text: "I have notes for this page. Ask for an explanation, an analogy or something to try — or ask about any topic in the atlas, or quick maths. I also do tricks, with variable landings.",
    mood: "think",
  };
}
