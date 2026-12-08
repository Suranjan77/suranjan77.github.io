#!/usr/bin/env python3
"""Mechanical first pass of porting a Divine sketch into a site scene.

    python3 scripts/port-sketch.py sketches/divine/<track>/<slug>.html src/viz/<track>/<slug>/scene.js

Rewrites kit imports, passes gl to prog/tex2D/target, sends captions to
host.caption, scopes canvas listeners and wraps everything from createGL on in
`export function mount(host)`, indenting code but not GLSL template bodies.
Then prints every line that still needs a hand fix (DOM lookups, window
listeners, location, innerWidth...). The beats, reporting and lesson text are
written by hand: see CONTRIBUTING.md.
"""
import re, sys

src, out = sys.argv[1], sys.argv[2]
html = open(src).read()
m = re.search(r'<script type="module">\n(.*?)</script>', html, re.S)
js = m.group(1)
title = re.search(r'<title>(.*?)</title>', html).group(1)
tag = re.search(r'Codex · ([^<]*)<', html)
tag = tag.group(1).strip() if tag else '?'
rel = src[src.index('sketches/'):]

js = js.replace("'../kit/", "'../../divine/kit/")
js = re.sub(r'\brunPage\b', 'runScene', js)
js = re.sub(r'runScene\(\s*\{', 'runScene(host, {', js)
js = re.sub(r"createCaptions\(\s*'#cap'\s*,", 'createCaptions(host.caption,', js)
js = re.sub(r"createCaptions\(\s*\{", 'createCaptions(host.caption, {', js)
# gl-first signatures
js = re.sub(r'\bprog\((?!gl\b)', 'prog(gl, ', js)
js = re.sub(r'\btex2D\((?!gl\b)', 'tex2D(gl, ', js)
js = re.sub(r'\btarget\((?!gl\b)(?=[^)]*\))', 'target(gl, ', js)
js = re.sub(r'\bdrawFS\(\)', 'drawFS(gl)', js)
js = re.sub(r'\bbindVAO\(\)', 'bindVAO(gl)', js)
js = re.sub(r"createGL\(\s*'#c'\s*(,\s*)?", lambda mm: 'createGL(host.canvas, ' if mm.group(1) else 'createGL(host.canvas, {}, host.scope', js)
js = re.sub(r"createGL\(host\.canvas, (\{[^)]*\})\)", r'createGL(host.canvas, \1, host.scope)', js)
js = re.sub(r"createSpark\(\s*'#c'\s*", 'createSpark(canvas', js)
js = re.sub(r"createLens\(\s*'#c'\s*", 'createLens(canvas', js)
js = re.sub(r"createBead\(\s*'#c'\s*", 'createBead(canvas', js)
js = re.sub(r'^(\s*)canvas\.addEventListener\(', r'\1host.scope.on(canvas, ', js, flags=re.M)

lines = js.split('\n')
# split at the createGL line: before = module scope, after = mount body
idx = next(i for i, l in enumerate(lines) if 'createGL(' in l and 'import' not in l)
pre, body = lines[:idx], lines[idx:]

# indent body lines that are not inside a template literal
out_body, in_tpl = [], False
for l in body:
    out_body.append(l if (in_tpl or not l.strip()) else '  ' + l)
    # count unescaped backticks
    n = len(re.findall(r'(?<!\\)`', l))
    if n % 2: in_tpl = not in_tpl

head = [f'// {title}' + ('' if title[-1:] in '.?!' else '.'), f'// Ported from {rel} (codex tag: {tag}).']
res = '\n'.join(head + pre).rstrip() + '\n\n' + \
    "/** @param {import('../../divine/host').DivineHost} host */\nexport function mount(host) {\n" + \
    '\n'.join(out_body).rstrip() + '\n}\n'
open(out, 'w').write(res)

flags = [r'document\.', r'window\.', r'(?<![.\w])addEventListener\(', r'location', r"'#", r'innerWidth|innerHeight', r'getElementById', r'querySelector']
for i, l in enumerate(res.split('\n'), 1):
    for f in flags:
        if re.search(f, l):
            print(f'{i}: {l.strip()[:160]}')
            break
