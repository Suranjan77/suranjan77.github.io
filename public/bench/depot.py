"""Asks the student's rule for the shelf of every parcel."""
import contextlib
import io
import json

FILE = "your_program.py"
SHELVES = 1000


def shelves_for(shelf, numbers):
    out = []
    for number in numbers:
        answer = shelf(number)
        if type(answer) is not int:
            raise ValueError(f"shelf({number}) gave {repr(answer)[:40]}. A shelf is a whole number.")
        if not 0 <= answer < SHELVES:
            raise ValueError(f"shelf({number}) gave {str(answer)[:40]}. This depot has shelves 0 to {SHELVES - 1}.")
        out.append(answer)
    for number, first in zip(numbers[:200], out):
        again = shelf(number)
        if again != first:
            raise ValueError(f"shelf({number}) gave {first}, then {repr(again)[:20]}. The clerk would look on the wrong shelf.")
    return out


def run(request):
    ask = json.loads(request)
    reply = {}
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            scope = {"__name__": "your_code"}
            exec(compile(ask["code"], FILE, "exec"), scope)
            if not callable(scope.get("shelf")):
                raise ValueError("Keep the function named shelf.")
            reply["shelves"] = shelves_for(scope["shelf"], ask["numbers"])
    except BaseException as error:
        line = getattr(error, "lineno", 0) or 0
        frame = error.__traceback__
        while frame:
            if frame.tb_frame.f_code.co_filename == FILE:
                line = frame.tb_lineno
            frame = frame.tb_next
        said = str(error)[:200]
        reply["error"] = {"line": line, "text": said if type(error) is ValueError else f"{type(error).__name__}: {said}"}
    return json.dumps(reply)
