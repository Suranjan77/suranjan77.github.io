"""Several threads that run a student's `work` at the same time, one step at a time.

`work` is ordinary Python. Before it runs, every use of the shared memory in it becomes a place where another
thread may go on: `count[0] += 1` is a read and then a write, as in the hardware, and `atomic_add` is one step.
So the page can run the same program in every order of steps, and show an order in which it goes wrong.
"""

import ast
import contextlib
import io
import json
import random
import sys

FILE = "your code"
MOST_MOVES = 20_000
ORDERS = 1000   # up to so many orders, all of them are tried
CHANCE = 300    # with more, so many orders are drawn by chance


class NotPossible(Exception):
    """Something the model cannot do, said in plain words."""

    line = 0


def refuse(node, text):
    error = NotPossible(text)
    error.line = getattr(node, "lineno", 0)
    raise error


class Shared:
    """What a student's program holds when it names shared memory without opening a place in it."""

    def __init__(self, name, size):
        self.name, self.size = name, size

    def __len__(self):
        return self.size

    def refuse(self, *_):
        raise NotPossible(f"Look at one place of the shared memory at a time, for example {self.name}[0].")

    __getitem__ = __setitem__ = __iter__ = __eq__ = __add__ = __radd__ = refuse
    __hash__ = None


class Steps(ast.NodeTransformer):
    """Turns each use of shared memory into a step: `yield (kind, name, place, value, line)`."""

    def __init__(self, shared):
        self.shared = shared
        self.inside = 0

    def step(self, node, kind, name=None, place=None, value=None):
        if self.inside:
            refuse(node, "Use the shared memory directly in work, not in a function or a list inside it.")
        none = ast.Constant(None)
        parts = [ast.Constant(kind), ast.Constant(name), place or none, value or none, ast.Constant(node.lineno)]
        return ast.copy_location(ast.Yield(ast.Tuple(parts, ast.Load())), node)

    def is_shared(self, node):
        return isinstance(node, ast.Subscript) and isinstance(node.value, ast.Name) and node.value.id in self.shared

    def visit_Subscript(self, node):
        if self.is_shared(node) and isinstance(node.ctx, ast.Load):
            if isinstance(node.slice, ast.Slice):
                refuse(node, f"Read one place at a time, for example {node.value.id}[0].")
            return self.step(node, "read", node.value.id, self.visit(node.slice))
        if self.is_shared(node):
            refuse(node, "Write one place at a time, on a line of its own.")
        return self.generic_visit(node)

    def visit_Assign(self, node):
        if len(node.targets) == 1 and self.is_shared(node.targets[0]):
            target = node.targets[0]
            return ast.copy_location(ast.Expr(self.step(node, "write", target.value.id, self.visit(target.slice), self.visit(node.value))), node)
        return self.generic_visit(node)

    def visit_AugAssign(self, node):
        if not self.is_shared(node.target):
            return self.generic_visit(node)
        name = node.target.value.id
        place = ast.Name("__place", ast.Load())
        keep = ast.Assign([ast.Name("__place", ast.Store())], self.visit(node.target.slice))
        total = ast.BinOp(self.step(node, "read", name, place), node.op, self.visit(node.value))
        write = ast.Expr(self.step(node, "write", name, ast.Name("__place", ast.Load()), total))
        return [ast.copy_location(keep, node), ast.copy_location(write, node)]

    def visit_Call(self, node):
        name = node.func.id if isinstance(node.func, ast.Name) else ""
        if name == "barrier":
            return self.step(node, "barrier")
        if name == "atomic_add":
            if len(node.args) != 3 or not (isinstance(node.args[0], ast.Name) and node.args[0].id in self.shared):
                refuse(node, f"atomic_add needs three things: the shared memory, the place and the number. For example atomic_add({self.shared[0]}, 0, 1)")
            return self.step(node, "atomic", node.args[0].id, self.visit(node.args[1]), self.visit(node.args[2]))
        return self.generic_visit(node)

    def nested(self, node):
        self.inside += 1
        self.generic_visit(node)
        self.inside -= 1
        return node

    visit_FunctionDef = visit_Lambda = visit_ListComp = visit_SetComp = visit_DictComp = visit_GeneratorExp = nested


def prepare(code, needs, shared):
    """The student's `work` as a function that stops at every step."""
    tree = ast.parse(code, FILE)
    works = [node for node in tree.body if isinstance(node, ast.FunctionDef) and node.name == "work"]
    if not works:
        raise NotPossible(f"There is no function called work. Its first line is: def work({', '.join(needs)}):")
    work = works[-1]
    names = [a.arg for a in work.args.args]
    if len(names) != len(needs):
        refuse(work, f"The first line of work is: def work({', '.join(needs)}):")
    steps = Steps(names[1:1 + shared])
    body = []
    for statement in work.body:
        done = steps.visit(statement)
        body += done if isinstance(done, list) else [done]
    # A `work` with no step at all is still a thread.
    body.insert(0, ast.If(ast.Constant(False), [ast.Expr(ast.Yield(ast.Constant(None)))], []))
    work.body = body
    ast.fix_missing_locations(tree)
    return compile(tree, FILE, "exec"), names


class Thread:
    def __init__(self, work, given):
        self.life = work(*given)
        self.next = None        # the step that comes next
        self.waiting = False    # at the barrier
        self.finished = False

    def go(self, value=None):
        try:
            self.next = self.life.send(value)
        except StopIteration:
            self.next, self.finished = None, True

    def names(self, hide):
        """Its own variables: what this thread carries in its hands."""
        found = []
        frame = self.life.gi_frame
        for name, value in (frame.f_locals.items() if frame else ()):
            small = type(value) in (int, float) or (type(value) is list and len(value) <= 4)
            if small and name not in hide and not name.startswith("__"):
                found.append([name, str(value)])
        return found[-3:]


def play(ask, program, names, choose, keep):
    """One run. `choose(able)` says which thread goes on."""
    shared = {name: [*box["values"]] for name, box in ask["shared"].items()}
    written = {name: [box["written"]] * len(box["values"]) for name, box in ask["shared"].items()}
    space = {"__name__": "your_code"}
    exec(program, space)
    threads = []
    for me in range(ask["threads"]):
        given = [me, *(Shared(name, len(shared[name])) for name in shared)]
        given += [list(box["own"][me]) if "own" in box else list(box["all"]) for box in ask["data"].values()]
        threads.append(Thread(space["work"], given))
    real = dict(zip(names[1:], shared))     # the student may call them something else
    out = {"moves": [], "count": 0, "visits": 0, "race": None, "error": None, "stuck": False, "order": []}
    epoch, touched = 0, {}
    who = 0

    def touch(kind, name, place, line):
        """Two threads, one place, nothing that decides who is first, and one of them writes: a data race."""
        for other, was, other_line in touched.get((name, place), ()):
            clash = "write" in (kind, was) or {kind, was} == {"read", "atomic"}
            if clash and other != who and not out["race"]:
                out["race"] = {"name": name, "place": place, "threads": [other, who], "kinds": [was, kind], "lines": [other_line, line]}
        seen = touched.setdefault((name, place), [])
        if (who, kind, line) not in seen:
            seen.append((who, kind, line))

    try:
        for who, thread in enumerate(threads):
            thread.go()
        while True:
            able = [i for i, t in enumerate(threads) if not t.finished and not t.waiting]
            if not able:
                out["stuck"] = any(t.waiting for t in threads)
                break
            # Arriving at a barrier changes nothing that others can see, so it is not a choice.
            early = [i for i in able if threads[i].next[0] == "barrier"] if ask.get("order") is None else []
            who = early[0] if early else choose(able)
            if who is None:
                break
            thread = threads[who]
            kind, called, place, value, line = thread.next
            name = real.get(called)
            unwritten = False
            before = None
            if kind == "barrier":
                thread.waiting = True
            else:
                box = shared[name]
                if type(place) is not int or not 0 <= place < len(box):
                    thread.life.throw(IndexError(f"there is no {called}[{place}]. The places go from 0 to {len(box) - 1}."))
                touch(kind, name, place, line)
                before = box[place]
                unwritten = kind != "write" and not written[name][place]
                if kind == "write":
                    box[place] = value
                elif kind == "atomic":
                    box[place] = before + value
                written[name][place] = written[name][place] or kind != "read"
                out["visits"] += 1
            out["count"] += 1
            if len(out["moves"]) < keep:
                move = {"thread": who, "kind": kind, "name": name, "place": place, "value": None if kind == "barrier" else shared[name][place], "line": line, "unwritten": unwritten}
                out["moves"].append(move)
            else:
                move = None
            out["order"].append(who)
            if kind == "barrier":
                if all(t.waiting for t in threads):
                    epoch, touched = epoch + 1, {}
                    for who, t in enumerate(threads):
                        t.waiting = False
                        t.go()
            else:
                thread.go(before)
            if move is not None:
                move["names"] = thread.names(names)
            if out["count"] >= MOST_MOVES:
                raise NotPossible(f"The threads have made {MOST_MOVES:,} steps and are still not finished.")
    except Exception as error:
        out["error"] = {**problem(error), "thread": who}
    out["shared"] = shared
    out["next"] = [None if t.finished else {"kind": "waiting" if t.waiting else t.next[0], "name": real.get(t.next[1]), "place": t.next[2], "line": t.next[4]} if t.next else None for t in threads]
    out["finished"] = all(t.finished for t in threads)
    out["ok"] = not out["error"] and out["finished"] and bool(eval(ask["check"], {"__builtins__": {"sum": sum}}, shared))
    return out


def in_turn():
    last = [-1]

    def choose(able):
        last[0] = next((i for i in able if i > last[0]), able[0])
        return last[0]
    return choose


def by_chance(seed):
    return random.Random(seed).choice


def explore(ask, program, names):
    """Run it in every order, or in many. Gives the results and the first order that goes wrong."""
    results, bad = [], None
    path = []               # [choice, how many choices there were]
    complete = False
    while len(results) < ORDERS:
        at = [0]

        def choose(able):
            if at[0] == len(path):
                path.append([0, len(able)])
            choice = able[path[at[0]][0]]
            at[0] += 1
            return choice

        run = play(ask, program, names, choose, 0)
        results.append(run["ok"])
        bad = bad or (None if run["ok"] else run["order"])
        if run["error"] and not run["order"]:
            break
        while path and path[-1][0] + 1 == path[-1][1]:
            path.pop()
        if not path:
            complete = True
            break
        path[-1][0] += 1
    if not complete:
        # Too many orders for all of them. The first ones are very alike, so draw some by chance.
        results = []
        for seed in range(CHANCE):
            run = play(ask, program, names, by_chance(seed), 0)
            results.append(run["ok"])
            bad = bad or (None if run["ok"] else run["order"])
    return results, complete, bad


def problem(error):
    line = 0
    if isinstance(error, SyntaxError):
        return {"type": type(error).__name__, "text": error.msg, "line": error.lineno or 0}
    step = error.__traceback__
    while step is not None:
        if step.tb_frame.f_code.co_filename == FILE:
            line = step.tb_lineno
        step = step.tb_next
    return {"type": type(error).__name__, "text": str(error), "line": line or getattr(error, "line", 0)}


def follow(order):
    steps = iter(order)
    return lambda able: next((s for s in steps if s in able), None)


def run(request):
    """Takes and gives JSON. With an `order` it follows that order and stops where the order stops."""
    ask = json.loads(request)
    said = io.StringIO()
    reply = {"moves": [], "count": 0, "visits": 0, "race": None, "error": None, "stuck": False, "order": [], "shared": {n: b["values"] for n, b in ask["shared"].items()}, "next": [], "finished": False, "ok": False, "orders": None}
    try:
        needs = ["me", *ask["shared"], *ask["data"]]
        with contextlib.redirect_stdout(said):
            program, names = prepare(ask["code"], needs, len(ask["shared"]))
            if ask.get("order") is not None:
                reply.update(play(ask, program, names, follow(ask["order"]), ask["keep"]))
            else:
                reply.update(play(ask, program, names, in_turn(), ask["keep"]))
                said.truncate(2000)
                if ask["explore"] and not reply["error"]:
                    with contextlib.redirect_stdout(io.StringIO()):
                        results, complete, bad = explore(ask, program, names)
                        if reply["ok"] and bad:
                            reply.update(play({**ask, "order": bad}, program, names, follow(bad), ask["keep"]))
                    reply["orders"] = {"results": results, "complete": complete}
    except Exception as error:
        reply["error"] = {**problem(error), "thread": 0}
    reply["said"] = said.getvalue()[:2000]
    return json.dumps(reply, default=str)
