# Rules for the local build agent

You are the local build agent (Qwen, 8-bit, via opencode, 64k context). The runner
(`tools/run-cards.ps1`) starts you once per card, with a fresh context. You do **one
card** and stop. The plan behind the cards is
`docs/superpowers/plans/2026-12-10-lesson-compositions.md`. You don't need to read it.

Repository: `E:\repo\suranjan77.github.io` (Windows, Next.js, TypeScript, Vitest).

## Your context is small: keep reading small

- Read this file, then your card. Read only the files listed in the card's **Read**
  section, and only the line ranges given (use `offset` and `limit`).
- Never read whole folders, `node_modules`, `.next`, lock files or the docs, unless
  the card lists them.
- Never run the whole test suite. Run only the card's `CHECK:` command, and run it
  through cmd, as `cmd /c "<the CHECK line>"`: Windows PowerShell 5.1 rejects `&&`.
- If a command prints a long error list, fix the **first** error only, then run it again.
- Write a new file in parts if it is over about 200 lines: write the first part, then
  append with edits.

## What you may change

1. Edit or create **only** the files under the card's **Files** section, plus your
   report. Nothing else, not even to "tidy".
2. Never run git (the runner commits). Never install packages. Never download.
3. The card's tests are given in full. Copy them exactly. **Never change a test to
   make it pass.** If you believe a test is wrong, stop and report `failed` with why.
4. Before editing, read the lines around the change. Use the edit tool with an exact
   `oldString` copied from the file.

## How to work a card

1. Write the test file from the card. Run `CHECK:` and confirm it fails because the
   code doesn't exist yet.
2. Write the code to the card's interface. Run `CHECK:` again.
3. Fix until it passes. **At most 4 attempts** after the first run. Then stop and report
   `failed`.
4. Write the report.

## The report

Write `docs/build/reports/<card id>.md`:

```
CARD: <id>
STATUS: done | failed
CHANGED: <file> — <one line what>   (one line per file)
CHECK: <the command> → <exit code>, <last 3 lines of output>
NOTES: <anything the lead must know, or "none">
```

`STATUS: done` only if the `CHECK:` command exits 0. The runner runs it again before
committing. If you claim `done` and it fails, the whole run stops.

## Words the reader sees

Anything a reader can see is reader-facing: lesson text, canvas text, `aria-label`,
`aria-valuetext`, notes and captions. Use plain lesson words: lesson, step, slider,
handle, dial, shaded, drawn. Never use plate, engraving, ink, wash, roundel, station,
ruler, mark, burnish, observation or roman numerals there. Code names (`PlateStage`,
`plate-*` CSS, `pull`) are not reader-facing; leave them.

## Drawing rules (cards that draw)

- Every line goes through the burin (`B.Ink`, `B.outline`, `B.hatch` from
  `src/viz/plate/engine/index.js`). Use plain `ctx.stroke()` only for ruled borders, axes,
  and the controls' default handles (the kit's own mark). A lesson whose handle is part of
  the picture passes `draw: false` and draws its own with the burin.
- Tone is hatching, never a flat fill. Colour only as a `Wash`, and only on the thing
  the lesson teaches.
- All lettering uses `engraveText`. Keep labels off figures.
- Nothing fades, slides or pops in. A change is drawn line by line.
- The world is 1920 × 1080 units, desktop only.
