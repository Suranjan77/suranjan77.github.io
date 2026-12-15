import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Inkling, { type Mood } from "./Inkling";
import { lessonAt, type Act } from "./fieldNotes";
import { fresh, memoryKey, readCalm, readMemory, remember, visit } from "./memory";
import { inhabit } from "./motion";
import { positionSpeech } from "./speech";
import type { QuizPhase } from "./Pip";

/** An actor and the occasional pencil-sized aside. No dialogue or controls to open. */
export default function Companion({ path, quiz, room }: { path: string; quiz?: QuizPhase; room?: number }) {
  const root = useRef<HTMLDivElement>(null);
  const actor = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLSpanElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const visited = useRef(false);
  const engine = useRef<ReturnType<typeof inhabit> | null>(null);
  const quizzing = !!quiz;
  const [memory, setMemory] = useState(fresh);
  const [mood, setMood] = useState<Mood>("idle");
  const [act, setAct] = useState<Act>();
  const [aside, setAside] = useState("");

  useLayoutEffect(() => {
    if (!root.current || !actor.current || !slot.current) return;
    let timer = 0;
    function hush() {
      clearTimeout(timer);
      setAside("");
      setMood("idle");
    }
    function express(mood: Mood, duration = 1400, text = "") {
      clearTimeout(timer);
      setMood(mood);
      setAside(quizzing ? "" : text);
      timer = window.setTimeout(hush,duration);
    }
    const pet = engine.current = inhabit(root.current, actor.current, slot.current.parentElement!, quizzing, path, {
      comment: (text, mood, duration = 3000) => express(mood,duration,text),
      kit: setAct, hush, express,
      nap(quiet) {
        hush();
        const saved = !quizzing && readMemory();
        if (saved) remember({...saved,quiet});
        setMemory(m => ({...m,quiet}));
        pet.sleep(quiet);
        if (!quiet) express("wave");
      },
    });
    function sync(e?: Event) {
      if (quizzing || (e instanceof StorageEvent && e.key && e.key!==memoryKey)) return;
      pet.pace(readCalm());
      const saved = readMemory();
      const slug = lessonAt(path);
      if (saved && slug && !visited.current) remember(visit(saved,slug));
      visited.current = true;
      if (e || saved?.quiet) {
        hush();
        pet.sleep(!!saved?.quiet);
      }
      if (e || saved) setMemory(saved || fresh());
    }
    sync();
    window.addEventListener("storage",sync);
    window.addEventListener("pip:memory",sync);
    return () => {
      clearTimeout(timer);
      pet.destroy();
      engine.current = null;
      window.removeEventListener("storage",sync);
      window.removeEventListener("pip:memory",sync);
    };
    // The pet persists across quiz phases; only the stage directions change.
  }, [path, quizzing]);

  useLayoutEffect(() => {
    if (quiz) engine.current?.stage(quiz, room);
  }, [quiz, room]);

  useLayoutEffect(() => {
    const note = caption.current, pet = actor.current;
    if (!note || !pet) return;
    const mark = document.querySelector(".pip-target")?.getBoundingClientRect();
    const pos = positionSpeech(pet.getBoundingClientRect(),note.offsetWidth,note.offsetHeight,
      {top:0,bottom:innerHeight,left:0,right:innerWidth},mark);
    note.style.left = pos.x+"px";
    note.style.top = pos.y+"px";
  }, [aside]);

  return <>
    <span ref={slot} hidden />
    {createPortal(<>
      <div className="pip-rover" ref={root} data-quiz={!!quiz}>
        <div className="pip-body" ref={actor} tabIndex={0} role="button"
          aria-label={memory.quiet ? "Wake Thopa" : "Pet Thopa. Escape to nap. Drag onto something to inspect it."}
          aria-keyshortcuts="Enter Space Escape">
          <Inkling mood={memory.quiet ? "sleep" : mood} accessory={memory.accessory} treat="π" act={act} />
        </div>
      </div>
      {aside && <div ref={caption} className="pip-aside">{aside}</div>}
    </>,document.body)}
  </>;
}
