import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { isLessonSlug } from "@/content/curriculum/slugs";
import Inkling, { type Mood } from "./Inkling";
import { fieldNotes, lessonAt, type Act } from "./fieldNotes";
import { fresh, memoryKey, readMemory, remember, visit, type Memory } from "./memory";
import { inhabit, type MotionCommand } from "./motion";
import { positionSpeech } from "./speech";
import { usePageTime } from "./usePageTime";
import type { QuizPhase } from "./Pip";
import type { Reply, Session } from "./reply";

const pats = [
  "Try lifting me to the top edge. I’ve been practising my grip.",
  "Oh. Do that again. For science.",
  "If I spring a leak, please count the droplets. I worry about the little one.",
  "Double-tap for a backflip. The landing is still in beta.",
  "Did I miss a step? Ask me to rewind. Your experiment stays put.",
  "My glasses! Oh, go on then.",
];
const tricks = [
  ["Splat!", "splat"], ["Hang", "hang"], ["Ink trail", "leak"], ["Joke", "joke"],
  ["Rewind", "rewind"], ["Portal", "warp"], ["Lab trick", "science"],
  ["Twins", "twins"],
] as const;
const quizLines = {
  join: "Enter the six digits on your teacher’s screen. My glasses keep fogging up.",
  lobby: "You’re in! I’ll practise my footwork while we wait.",
  reveal: "Have a look at the explanation on the big screen. Which clue mattered most?",
  end: "Pens down. Glasses straight. What will you remember tomorrow?",
};

export default function Companion({ path, quiz }: { path: string; quiz?: QuizPhase }) {
  const root = useRef<HTMLDivElement>(null);
  const actor = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLSpanElement>(null);
  const speech = useRef<HTMLDivElement>(null);
  const motion = useRef<ReturnType<typeof inhabit> | null>(null);
  const [memory, setMemory] = useState(fresh);
  const enabled = useRef(false);
  const [mood, setMood] = useState<Mood>("idle");
  const [act, setAct] = useState<Act>();
  const [prompt, setPrompt] = useState(0);
  const [focusInput, setFocusInput] = useState(false);
  const [bubble, setBubble] = useState<Reply | null>(null);
  const [listening, setListening] = useState(false);
  const [treat, setTreat] = useState("π");
  const [error, setError] = useState(false);
  const timer = useRef(0);
  const request = useRef(0);
  const patsGiven = useRef(0);
  const visited = useRef(false);
  const prior = useRef<Memory["last"]>(undefined);
  const session = useRef<Session>({ stepCursor: 0, suggestionCursor: 0, assumptionCursor: 0, deeperCount: 0 });
  const seconds = usePageTime(listening);
  const slug = lessonAt(path);

  function save(next: Memory) {
    setMemory(next);
    if (!quiz && enabled.current && !remember(next)) {
      enabled.current = false;
      setError(true);
    }
  }

  function hush() {
    request.current++;
    clearTimeout(timer.current);
    setListening(false);
    setBubble(null);
    setMood("idle");
  }

  function leave() {
    if (speech.current?.contains(document.activeElement)) actor.current?.focus({ preventScroll: true });
    hush();
    motion.current?.resume();
  }

  function say(result: Reply, listen: boolean, duration?: number) {
    hush();
    setBubble(result);
    setMood(result.mood ?? "idle");
    setListening(listen);
    if (result.snack) setTreat(result.snack);
    if (!listen || !speech.current?.contains(document.activeElement)) {
      timer.current = window.setTimeout(listen ? leave : hush, duration ?? (listen ? 24000 : 3100));
    }
  }

  function nap(quiet: boolean) {
    save({ ...memory, quiet });
    hush();
    motion.current?.sleep(quiet);
    say({ text: quiet ? "Wake me with a pat." : "I was inspecting my eyelids.", mood: quiet ? "sleep" : "wave" }, false);
  }

  function pat(keyboard: boolean, aside?: string) {
    if (memory.quiet) { nap(false); return; }
    const index = patsGiven.current++;
    const intro = path === "/" ? "I’m Pip. Tap a coral dot to play catch, or pick me up and let go." :
      slug ? "I’m Pip. Drop me on a control or ask what changed." :
      "I’m Pip. Drag me onto a link for a peek inside, or ask me about the atlas.";
    const text = quiz ? quizLines[quiz] : aside ?? (index === 0 ? intro :
      slug && index % 4 === 1 ? fieldNotes[slug].quip : pats[(index - 1) % pats.length]);
    setPrompt(index);
    setFocusInput(keyboard);
    say({ text, mood: "love" }, true);
    if (quiz) {
      clearTimeout(timer.current);
      timer.current = window.setTimeout(leave, 5200);
    }
  }

  useLayoutEffect(() => {
    if (listening && focusInput && !quiz) {
      speech.current?.querySelector("input")?.focus({ preventScroll: true });
      setFocusInput(false);
    }
  }, [listening, focusInput, quiz]);

  // Stable physics listeners call the latest React state without restarting a walk.
  const handlers = useRef({ pat, pause: () => nap(true), hush, leave });
  useLayoutEffect(() => {
    handlers.current = { pat, pause: () => nap(true), hush, leave };
  });

  useLayoutEffect(() => {
    if (!root.current || !actor.current || !slot.current) return;
    const engine = inhabit(root.current, actor.current, slot.current.parentElement!, !!quiz, path, {
      comment: (text, mood, duration) => say({ text, mood }, false, duration),
      explain: text => say({ text, mood: "think" }, true),
      kit: setAct,
      pat: (keyboard,aside) => handlers.current.pat(keyboard,aside),
      hush: () => handlers.current.hush(),
      pause: () => handlers.current.pause(),
    });
    motion.current = engine;
    if (!quiz) {
      const saved = readMemory();
      enabled.current = !!saved;
      if (saved) {
        const slug = path.split("/")[3];
        if (!visited.current) prior.current = saved.last;
        save(!visited.current && isLessonSlug(slug) ? visit(saved, slug) : saved);
        if (saved.quiet) engine.sleep(true);
        visited.current = true;
      }
    }
    return () => {
      request.current++;
      clearTimeout(timer.current);
      engine.destroy();
    };
  }, [path, quiz]);

  useEffect(() => {
    if (quiz) return;
    function sync(event: Event) {
      if (event instanceof StorageEvent && event.key !== null && event.key !== memoryKey) return;
      const saved = readMemory();
      enabled.current = !!saved;
      prior.current = saved?.last;
      setMemory(saved ?? fresh());
      setError(false);
      handlers.current.hush();
      motion.current?.sleep(!!saved?.quiet);
    }
    window.addEventListener("storage", sync);
    window.addEventListener("pip:memory", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pip:memory", sync);
    };
  }, [quiz]);

  // Keep the tail attached to Pip, including near a viewport edge or a phone keyboard.
  useLayoutEffect(() => {
    const note = speech.current, pet = actor.current;
    if (!note || !pet) return;
    function align() {
      const viewport = window.visualViewport;
      const top = viewport?.offsetTop ?? 0;
      const bottom = top + (viewport?.height ?? innerHeight);
      const left = viewport?.offsetLeft ?? 0;
      const right = left + (viewport?.width ?? innerWidth);
      note!.style.setProperty("--available", Math.max(90,bottom-top-16)+"px");
      note!.style.setProperty("--available-width", Math.max(180,right-left-18)+"px");
      const mark = document.querySelector(".pip-target")?.getBoundingClientRect();
      const p = positionSpeech(pet!.getBoundingClientRect(), note!.offsetWidth, note!.offsetHeight, { top, bottom, left, right }, mark);
      note!.style.left = p.x + "px";
      note!.style.top = p.y + "px";
      note!.style.setProperty("--tail", p.offset + "px");
      note!.dataset.tail = p.tail;
    }
    align();
    const observer = new ResizeObserver(align);
    observer.observe(note);
    window.visualViewport?.addEventListener("resize", align);
    window.visualViewport?.addEventListener("scroll", align);
    window.addEventListener("resize", align);
    window.addEventListener("scroll", align, { passive:true, capture:true });
    return () => {
      observer.disconnect();
      window.visualViewport?.removeEventListener("resize", align);
      window.visualViewport?.removeEventListener("scroll", align);
      window.removeEventListener("resize", align);
      window.removeEventListener("scroll", align, true);
    };
  }, [bubble]);

  useEffect(() => {
    if (!listening) return;
    function outside(e: Event) {
      if (e.target instanceof Node && !speech.current?.contains(e.target) && !root.current?.contains(e.target)) handlers.current.leave();
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape" && !e.defaultPrevented) handlers.current.leave();
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [listening]);

  function play(command: MotionCommand, target?: string) {
    if (speech.current?.contains(document.activeElement)) actor.current?.focus({ preventScroll: true });
    hush();
    motion.current?.resume(command,target);
  }

  async function ask(text: string) {
    if (quiz || !text.trim()) return;
    const id = ++request.current;
    clearTimeout(timer.current);
    try {
      const { reply } = await import("./reply");
      if (id !== request.current) return;
      const result = reply(text, path, { ...memory, last: prior.current ?? memory.last }, seconds, undefined, session.current);
      if (result.action === "sleep" || result.action === "wake") { nap(result.action === "sleep"); return; }
      if (result.accessory) save({ ...memory, accessory: result.accessory });
      if (enabled.current && result.help !== undefined) {
        save({ ...memory, help: memory.help.map((n, i) => n + Number(i === result.help)) });
      }
      const command = result.action;
      if (command === "inspect" || command === "reading" || command === "point" || command === "joke" || command === "science") {
        play(command,result.target);
        return;
      }
      say(result, !command);
      if (command) {
        clearTimeout(timer.current);
        timer.current = window.setTimeout(() => play(command), 760);
      }
    } catch {
      if (id === request.current) say({ text: "I can’t reach my notes just now. Try again in a moment." }, true);
    }
  }

  return (
    <>
      <span ref={slot} hidden />
      {createPortal(<>
        <div className="pip-rover" ref={root} data-quiz={!!quiz}>
          <div className="pip-body" ref={actor} tabIndex={0} role="button"
            aria-expanded={listening}
            aria-label={memory.quiet ? "Wake Pip" : quiz ? "Pip, the notebook pet" : "Pip, the notebook pet. Enter to chat, Escape to nap. Drag me onto something to inspect it."}
            aria-keyshortcuts="Enter Space Escape">
            <Inkling mood={memory.quiet ? "sleep" : mood} accessory={memory.accessory} treat={treat} act={act} />
          </div>
        </div>
        {bubble && <div ref={speech} className="pip-speech" data-chat={listening}
          onFocus={() => clearTimeout(timer.current)}
          onBlur={e => {
            if (listening && !e.currentTarget.contains(e.relatedTarget)) {
              clearTimeout(timer.current);
              timer.current = window.setTimeout(leave, 9000);
            }
          }}>
          {listening && !quiz && <button type="button" className="pip-close" aria-label="Close Pip’s reply" onClick={leave}>×</button>}
          <p role="status">{bubble.text}</p>
          {bubble.link && <a href={bubble.link.href}>{bubble.link.title} →</a>}
          {error && <small>Storage unavailable. I’ll keep going without it.</small>}
          {listening && !quiz && <>
          <div className="pip-suggestions">
            <button type="button" onClick={() => play("inspect")}>Inspect</button>
            {path === "/" ? <button type="button" onClick={() => play("ball")}>Play ball</button> :
              <button type="button" onClick={() => play("point")}>Show me</button>}
            <button type="button" onClick={() => play(tricks[prompt % tricks.length][1])}>{tricks[prompt % tricks.length][0]}</button>
            <button type="button" aria-label="Let Pip nap" title="Let Pip nap" onClick={() => nap(true)}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7">
                <path d="M16 13A8 8 0 0 1 7 3a7.5 7.5 0 1 0 9 10Z"/><path d="M14 3v5m-2.5-2.5h5"/>
              </svg>
            </button>
          </div>
          <form onSubmit={e => {
            e.preventDefault();
            const input = e.currentTarget.querySelector("input")!;
            const text = input.value;
            input.value = "";
            void ask(text);
          }}>
            <input aria-label="Reply to Pip" autoComplete="off" spellCheck={false} maxLength={150}
              placeholder={slug || path === "/" ? "Ask “what changed?”" : "Try “explain this”"} />
            <button type="submit" aria-label="Send to Pip">↵</button>
          </form></>}
        </div>}
      </>, document.body)}
    </>
  );
}
