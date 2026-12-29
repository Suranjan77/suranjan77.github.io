export const letters = ["a", "b", "c", "d", "e"] as const;
export type Letter = (typeof letters)[number];
type Capacity = 2 | 4 | 8;

export type Growth = {
  size: number;
  capacity: Capacity;
  /** null until a second block has been allocated. */
  copied: number | null;
  copies: number;
};

export const freshGrowth = (): Growth => ({ size: 0, capacity: 2, copied: null, copies: 0 });

type Move =
  | { kind: "append"; letter: Letter }
  | { kind: "allocate"; capacity: 4 | 8 }
  | { kind: "copy"; letter: Letter; index: number }
  | { kind: "switch"; capacity: 4 | 8 }
  | { kind: "done" };

export function nextMove({ size, capacity, copied }: Growth): Move {
  if (size === letters.length) return { kind: "done" };
  if (size < capacity) return { kind: "append", letter: letters[size] };
  const bigger = capacity === 2 ? 4 : 8;
  if (copied === null) return { kind: "allocate", capacity: bigger };
  if (copied === size) return { kind: "switch", capacity: bigger };
  return { kind: "copy", letter: letters[copied], index: copied };
}

export function advanceGrowth(growth: Growth): Growth {
  const move = nextMove(growth);
  switch (move.kind) {
    case "append": return { ...growth, size: growth.size + 1 };
    case "allocate": return { ...growth, copied: 0 };
    case "copy": return { ...growth, copied: move.index + 1, copies: growth.copies + 1 };
    case "switch": return { ...growth, capacity: move.capacity, copied: null };
    case "done": return growth;
  }
}

export const assignments = ["alias", "copy"] as const;
export type Assignment = (typeof assignments)[number];
export type Prediction = 4 | 9;
export const assignmentLine: Record<Assignment, string> = { alias: "b = a", copy: "b = a.copy()" };
export const initialList = [4, 7] as const;
export const replacement = 9;

export function runAssignment(assignment: Assignment) {
  const a: number[] = [...initialList];
  const b = assignment === "alias" ? a : a.slice();
  b[0] = replacement;
  return { a, b, shared: a === b };
}

export type Predictions = Record<Assignment, Prediction | null>;
export const freshPredictions = (): Predictions => ({ alias: null, copy: null });

export type BlockWork = {
  growth: Growth;
  predictions: Predictions;
  revealed: boolean;
};

export const freshBlocks = (): BlockWork => ({ growth: freshGrowth(), predictions: freshPredictions(), revealed: false });

export function blockText({ growth, predictions, revealed }: BlockWork): string[] {
  const lines: string[] = [];
  if (growth.size > 0) {
    lines.push("A bigger block", `Block of ${growth.capacity}: ${letters.slice(0, growth.size).join(", ")}`);
    if (growth.copied !== null) {
      const copied = letters.slice(0, growth.copied).join(", ");
      lines.push(`New block of ${growth.capacity * 2}: ${copied || "empty"}`);
    }
    lines.push(`${growth.size} appends and ${growth.copies} copies`, "");
  }
  if (assignments.some((way) => predictions[way] !== null)) {
    lines.push("Two names, one block");
    for (const way of assignments) {
      if (predictions[way] === null) continue;
      lines.push(`${assignmentLine[way]}: I predicted a[0] = ${predictions[way]}`);
      if (revealed) {
        const result = runAssignment(way);
        lines.push(`After b[0] = ${replacement}, a = [${result.a.join(", ")}] and b = [${result.b.join(", ")}] (${result.shared ? "one list" : "two lists"})`);
      }
    }
    lines.push("");
  }
  return lines;
}
