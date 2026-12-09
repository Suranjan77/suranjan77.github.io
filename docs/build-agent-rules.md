# Rules for every build-agent task

The build agent (local Qwen via opencode, or another agent) gets one task file from
`docs/build-tasks/<id>.md` and writes its report to `docs/build-tasks/<id>-report.md`.

You are working in the repository at `E:\repo\suranjan77.github.io`.
You are given ONE task file. Do exactly that task and nothing else.

## Hard rules

1. Edit ONLY the files the task names under "Files you may edit". Never create
   other files except your report.
2. Never run git. Never install packages. Never download anything.
3. Never edit anything in `src/viz/plate/` (the kit) unless the task names the file.
4. Make the smallest change that does the task. Do not reformat, rename or
   "tidy" code the task did not ask about.
5. Before you change code, read the lines around it with the read tool. Use
   the edit tool with an exact `oldString` copied from the file.
6. After the change, run the check command in the task. If it fails, read the
   error, fix, and run it again. Try at most 4 times.
7. Then write the report file the task names, in this format:

```
TASK: <id>
STATUS: done | failed
CHANGED: <file>:<line range> — <one line what>
CHECK: <the command> → <exit code and the last 3 lines of output>
NOTES: <anything the lead must know, or "none">
```

## How the plates work (only what you need)

- A hero sketch is one HTML page in `sketches/plates/`. It imports `../../src/viz/plate/sheet.js`
  and calls `createSheet({ build(L), draw(ctx, t, L) })`.
- `createSheet` calls `build` and `draw` DURING the `await createSheet(...)`.
  So any `let`/`const` that `build` or `draw` uses must be declared ABOVE the
  `const sheet = await createSheet(` line, or the page crashes with
  "Cannot access 'X' before initialization".
- The world is 1920×1080 units (landscape) or 1080×1920 (portrait, phones; not worked on in this version).
- A lesson plate in the site is a `Scene.tsx` that mounts through `src/viz/plate/PlateStage.tsx`
  (see `src/viz/plate/README.md`); its check is the one the task names.
- `t` is seconds since the plate began cutting. `draw` returns `true` while
  something is still being cut.
- The page must end with `sheet.hook({...})` and `sheet.ready()`.

## The check tool

```
node sketches/divine/tools/shot.mjs sketches/plates/<page>.html sketches/plates/reports/shots/<name> --p=0.5
```

It opens the page in a browser, waits for `window.sketch.ready`, saves a PNG,
and prints `CONSOLE:` errors. Success = the output contains `wrote` and does
NOT contain `[pageerror]` or `never reported ready`.
