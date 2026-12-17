import { isLessonSlug, type LessonSlug } from "@/content/curriculum/slugs";
import type { Accessory } from "./Inkling";

export const memoryKey = "noise-to-meaning.pip.v1";
export type Memory = {
  visits: Partial<Record<LessonSlug, number>>;
  last?: LessonSlug;
  help: number[];
  accessory: Accessory;
  quiet: boolean;
  /** Fewer, slower tricks. */
  calm: boolean;
};

export const fresh = (): Memory => ({ visits: {}, help: [0, 0, 0], accessory: "Plain", quiet: false, calm: false });

export function readMemory(): Memory | null {
  try {
    const raw = JSON.parse(localStorage.getItem(memoryKey) ?? "null");
    if (!raw || typeof raw !== "object") return null;
    const memory = fresh();
    for (const [slug, count] of Object.entries(raw.visits ?? {})) {
      if (isLessonSlug(slug) && typeof count === "number" && Number.isSafeInteger(count) && count > 0) memory.visits[slug] = count;
    }
    if (isLessonSlug(raw.last)) memory.last = raw.last;
    memory.help = memory.help.map((_, i) => Number.isSafeInteger(raw.help?.[i]) && raw.help[i] > 0 ? raw.help[i] : 0);
    if (raw.accessory === "Scarf" || raw.accessory === "Crown") memory.accessory = raw.accessory;
    memory.quiet = raw.quiet === true;
    memory.calm = raw.calm === true;
    return memory;
  } catch { return null; }
}

export function visit(memory: Memory, slug: LessonSlug): Memory {
  return { ...memory, last: slug, visits: { ...memory.visits, [slug]: (memory.visits[slug] ?? 0) + 1 } };
}

export function remember(memory: Memory | null) {
  try {
    if (memory) localStorage.setItem(memoryKey, JSON.stringify(memory));
    else localStorage.removeItem(memoryKey);
    return true;
  } catch { return false; }
}

// Without Memory, "calmer" lasts for this tab only.
const calmKey = "noise-to-meaning.pip.calm";
export function readCalm() {
  const saved = readMemory();
  if (saved) return saved.calm;
  try { return sessionStorage.getItem(calmKey) === "1"; } catch { return false; }
}
export function writeCalm(calm: boolean) {
  const saved = readMemory();
  if (saved) return remember({ ...saved, calm });
  try {
    if (calm) sessionStorage.setItem(calmKey,"1");
    else sessionStorage.removeItem(calmKey);
    return true;
  } catch { return false; }
}

export function formatTime(seconds: number) {
  return seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

// "Move anyway": this device asks for reduced motion (often a lab or remote-desktop default),
// but the reader wants Thopa to move. A device setting, kept apart from Memory.
export const motionKey = "noise-to-meaning.pip.motion";
export function readMotion() {
  try { return localStorage.getItem(motionKey) === "1"; } catch { return false; }
}
export function writeMotion(on: boolean) {
  try {
    if (on) localStorage.setItem(motionKey, "1");
    else localStorage.removeItem(motionKey);
    return true;
  } catch { return false; }
}
