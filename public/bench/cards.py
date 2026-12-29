"""The cards a student's program works on.

`cards` is an ordinary Python list. The cards in it write down what the program does to them, so
`==`, `in`, a set and a dictionary all show the work they really do. Thopa then acts it out.
"""

import contextlib
import io
import json
import sys

FILE = "your code"


class Diary:
    """What the program did: every kind of step is counted, and the first ones are written down."""

    def __init__(self, keep):
        self.keep = keep
        self.moves = []
        self.counts = {"same": 0, "put": 0, "open": 0, "hash": 0, "read": 0, "trays": 0}

    def write(self, kind, **what):
        self.counts[kind] += 1
        if len(self.moves) < self.keep:
            self.moves.append({"kind": kind, **what, **your_place()})


diary = Diary(0)


class NotPossible(Exception):
    """Something the cards cannot do, said in plain words."""


def your_place():
    """The line of the student's program that is running, and its small variables, such as i and j."""
    frame = sys._getframe(2)
    while frame is not None:
        if frame.f_code.co_filename == FILE:
            names = []
            for name, value in frame.f_locals.items():
                if type(value) is int:
                    names.append([name, str(value)])
                elif isinstance(value, Card):
                    names.append([name, repr(value) if value._closed else f"{value!r}, number {value._number}"])
            return {"line": frame.f_lineno, "names": names[-4:]}
        frame = frame.f_back
    return {"line": 0, "names": []}


def compared(a, b, same):
    diary.write("same", a=a, b=b, same=same)
    return same


class Number(int):
    """The number on a card. Comparing two of them is the same work as comparing the cards."""

    def __new__(cls, value, place):
        self = super().__new__(cls, value)
        self.place = place
        return self

    def __eq__(self, other):
        if isinstance(other, Number):
            return compared(self.place, other.place, int(self) == int(other))
        return int.__eq__(self, other)

    def __ne__(self, other):
        result = self == other
        return result if result is NotImplemented else not result

    def __lt__(self, other):
        if isinstance(other, Number):
            compared(self.place, other.place, int(self) == int(other))
        return int.__lt__(self, other)

    def __gt__(self, other):
        if isinstance(other, Number):
            compared(self.place, other.place, int(self) == int(other))
        return int.__gt__(self, other)

    def __hash__(self):
        diary.write("hash", card=self.place)
        return int.__hash__(self)


class Card:
    def __init__(self, place, number, closed):
        self.place = place
        self._number = number
        self._closed = closed

    @property
    def number(self):
        if self._closed:
            raise NotPossible("You cannot read these cards. You can only ask whether two are the same: cards[0] == cards[1]")
        diary.write("read", card=self.place)
        return Number(self._number, self.place)

    def __eq__(self, other):
        if isinstance(other, Card):
            return compared(self.place, other.place, self._number == other._number)
        return NotImplemented

    def __hash__(self):
        diary.write("hash", card=self.place)
        return hash(self._number)

    def __lt__(self, other):
        raise NotPossible("The light box only says whether two cards are the same. It cannot say which is bigger.")

    __gt__ = __le__ = __ge__ = __lt__

    def __repr__(self):
        return f"card {self.place}"


class Tray(list):
    def __init__(self, place):
        super().__init__()
        self.place = place

    def append(self, card):
        if isinstance(card, (Card, Number)):
            diary.write("put", card=card.place, tray=self.place)
        super().append(card)


class Trays(list):
    def __getitem__(self, place):
        tray = super().__getitem__(place)
        if isinstance(tray, Tray):
            diary.write("open", tray=tray.place)
        return tray


def new_trays(how_many):
    """An empty row of trays, numbered from 0."""
    diary.counts["trays"] += how_many
    return Trays(Tray(place) for place in range(how_many))


def as_places(answer):
    """The answer as two places, or a description of what came back instead."""
    if answer is None:
        return {"kind": "none"}
    if isinstance(answer, (tuple, list)) and len(answer) == 2:
        places = [a.place if isinstance(a, (Card, Number)) else a for a in answer]
        if all(isinstance(p, int) and not isinstance(p, bool) for p in places):
            return {"kind": "pair", "pair": places}
    return {"kind": "odd", "text": repr(answer)[:80]}


def problem(error):
    """What went wrong, and on which line of the student's program."""
    line = 0
    if isinstance(error, SyntaxError):
        line = error.lineno or 0
        text = error.msg
    else:
        text = str(error)
        step = error.__traceback__
        while step is not None:
            if step.tb_frame.f_code.co_filename == FILE:
                line = step.tb_lineno
            step = step.tb_next
    return {"type": type(error).__name__, "text": text, "line": line}


def no_input(*_):
    raise NotPossible("There is nobody to type an answer here. The cards are in the list called cards.")


def run(request):
    """Run the student's find_twin on one row of cards. Takes and gives JSON."""
    global diary
    ask = json.loads(request)
    diary = Diary(ask["keep"])
    cards = [Card(place, number, ask["closed"]) for place, number in enumerate(ask["numbers"])]
    said = io.StringIO()
    reply = {"answer": None, "error": None}
    try:
        with contextlib.redirect_stdout(said):
            space = {"__name__": "your_code", "new_trays": new_trays, "input": no_input}
            exec(compile(ask["code"], FILE, "exec"), space)
            find_twin = space.get("find_twin")
            if not callable(find_twin):
                raise NotPossible("There is no function called find_twin. Its first line is: def find_twin(cards):")
            answer = find_twin(cards)
        reply["answer"] = as_places(answer)
    except Exception as error:
        reply["error"] = problem(error)
    reply.update(moves=diary.moves, counts=diary.counts, said=said.getvalue()[:2000])
    return json.dumps(reply)
