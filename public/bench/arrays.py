"""Observe the counts and blocks the student's functions actually produce."""
import contextlib
import io
import json

FILE = "your_program.py"


def readings(steps_in, counts):
    for minute, expected in enumerate(counts, start=1):
        answer = steps_in(counts.copy(), minute)
        issue = ""
        if type(answer) is not int or answer != expected:
            issue = (f"Minute {minute} returned {repr(answer)[:40]}. "
                     f"Index {minute - 1} holds {expected} steps. "
                     "Check which index your calculation picks.")
        yield {"step": f"Minute {minute}", "result": str(answer)[:40], "issue": issue}


def letters(grow):
    slots = [None, None]
    for i, letter in enumerate("abcde"):
        if i == len(slots):
            slots = grow(slots)
            if not isinstance(slots, list) or len(slots) != 2 * i:
                raise ValueError(f"Before {letter}, return a list with {2 * i} places. I got {repr(slots)[:50]}.")
        slots[i] = letter
        lost = next((j for j in range(i) if slots[j] != "abcde"[j]), None)
        issue = "" if lost is None else (
            f"After adding {letter}, slot {lost} holds {repr(slots[lost])[:30]}. "
            f"Where should {'abcde'[lost]} have gone before I wrote {letter}?")
        yield {"step": f"Add {letter}", "result": " ".join("·" if x is None else str(x)[:8] for x in slots), "issue": issue}


def run(request):
    ask = json.loads(request)
    out = io.StringIO()
    reply = {"rows": []}
    try:
        with contextlib.redirect_stdout(out):
            scope = {"__name__": "your_code"}
            exec(compile(ask["code"], FILE, "exec"), scope)
            name = "steps_in" if ask["job"] == "lookup" else "grow"
            if not callable(scope.get(name)):
                raise ValueError(f"Keep the function named {name}.")
            steps = readings(scope[name], ask["series"]) if name == "steps_in" else letters(scope[name])
            for row in steps:
                reply["rows"].append(row)
                if row["issue"]:
                    break
    except BaseException as error:
        line = getattr(error, "lineno", 0) or 0
        frame = error.__traceback__
        while frame:
            if frame.tb_frame.f_code.co_filename == FILE:
                line = frame.tb_lineno
            frame = frame.tb_next
        reply["error"] = {"line": line, "text": f"{type(error).__name__}: {str(error)[:200]}"}
    reply["said"] = out.getvalue()[:1000]
    return json.dumps(reply)
