# Task 01: fix the crash in the matrices plate

Read `sketches/plates/qwen/RULES.md` first and obey it.

## Files you may edit

- `sketches/plates/matrices.html`
- your report: `sketches/plates/qwen/reports/01.md`

## The bug

Running the check prints:

```
[pageerror] Cannot access 'DMAX' before initialization
```

`build(L)` inside `createSheet({...})` (around line 85) does `DMAX = null;`.
But `let DMAX = null;` is declared much lower, around line 244, after
`const sheet = await createSheet(` (line 81). `build` runs during that await,
so `DMAX` is still in its temporal dead zone.

## Steps

1. Read lines 40–50 and lines 240–248 of `sketches/plates/matrices.html`.
2. Delete the line `let DMAX = null;` (around line 244). Delete only that line.
3. On line 44, which starts `let yawFree = 0, washA = 0,`, add a new line
   directly below it: `let DMAX = null;`
4. Check that `DMAX` is now declared exactly once:
   search the file for `let DMAX` — there must be one match, near line 45.
5. Run the check:

```
node sketches/divine/tools/shot.mjs sketches/plates/matrices.html sketches/plates/reports/shots/q01-matrices --p=0.6
```

6. If the output has another `[pageerror] Cannot access 'X' before
   initialization`, fix it the same way: move that variable's `let` line up
   next to line 44. Then run the check again.
7. Write the report.

## Done when

The check output contains `wrote sketches/plates/reports/shots/q01-matrices-p0.6.png`
and no `[pageerror]` and no `never reported ready`.
