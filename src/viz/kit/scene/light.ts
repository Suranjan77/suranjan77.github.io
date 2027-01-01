import * as code from "./shaders";

/**
 * Draws what a Blood lesson hands over: solids, free skins, and nothing else. It knows no lesson. While things move it draws one
 * good frame at a time. Once they rest it keeps adding frames with the light moved a little, until the shadows are as soft
 * as real ones, and then it stops.
 */
const SOLID = 16, CORNER = 12, HEAD = 12, SUN = 2048, SKY = 768, TILES = 14;
/** What the canvas shows, in the units of the picture: left, top, width and height. */
export type View = readonly [number, number, number, number];
type Vec = readonly [number, number, number];

const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec): Vec => { const n = Math.hypot(...a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
const halton = (i: number, base: number) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / base)) { f /= base; r += f * (i % base); } return r; };

/** Corners that every solid is stretched from: which corner it belongs to, and which way its edge is rounded. */
function shapes(around = 36): Float32Array[] {
  const build = (quad: (put: (...p: number[]) => void) => void) => { const out: number[] = []; quad((...p) => out.push(...p)); return new Float32Array(out); };
  const strip = (nu: number, nv: number, f: (u: number, v: number) => number[]) => build(put => {
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) put(...f(i + a, j + b));
  });
  const turn = (i: number) => [Math.cos(i / around * 2 * Math.PI), Math.sin(i / around * 2 * Math.PI)];
  const side = [[-1, -45], [-1, -22.5], [-1, 0], [1, 0], [1, 22.5], [1, 45]].map(([s, a]) => [s, Math.tan(a * Math.PI / 180)]);
  const block = build(put => { for (let axis = 0; axis < 3; axis++) for (const face of [-1, 1]) for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
    const [su, tu] = side[i + a], [sv, tv] = side[j + b], n = Math.hypot(tu, tv, 1), place = (x: number, y: number, z: number) => axis === 0 ? [z, x, y] : axis === 1 ? [y, z, x] : [x, y, z];
    put(...place(su, sv, face), ...place(tu / n, tv / n, face / n));
  } });
  // up the side of a drum: the middle of its cap, the rounded edge, the wall, the other edge, and the middle again
  const wall = [[0, -1, 0, -1], [1, -1, 0, -1], [1, -1, .38, -.92], [1, -1, .71, -.71], [1, -1, .92, -.38], [1, -1, 1, 0], [1, 1, 1, 0], [1, 1, .92, .38], [1, 1, .71, .71], [1, 1, .38, .92], [1, 1, 0, 1], [0, 1, 0, 1]];
  const drum = strip(around, wall.length - 1, (i, j) => { const [c, s] = turn(i), [q, y, r, n] = wall[j]; return [c * q, y, s * q, c * r, n, s * r]; });
  const ball = strip(around, 18, (i, j) => { const [c, s] = turn(i), t = j / 18 * Math.PI, p = [c * Math.sin(t), -Math.cos(t), s * Math.sin(t)]; return [...p, ...p]; });
  const grain = strip(9, 6, (i, j) => { const a = i / 9 * 2 * Math.PI, t = j / 6 * Math.PI, p = [Math.cos(a) * Math.sin(t), -Math.cos(t), Math.sin(a) * Math.sin(t)]; return [...p, ...p]; });
  const ring = strip(around * 2, 14, (i, j) => { const c = Math.cos(i / around * Math.PI), s = Math.sin(i / around * Math.PI), t = j / 14 * 2 * Math.PI; return [c, 0, s, c * Math.cos(t), Math.sin(t), s * Math.cos(t)]; });
  const wedge = build(put => {
    const p = [[-1, 1], [1, 1], [0, -1]], out = [[0, 1], [2, -1], [-2, -1]];
    for (const z of [-1, 1]) for (const [x, y] of p) put(x, y, z, 0, 0, z);
    p.forEach((a, i) => { const b = p[(i + 1) % 3]; for (const [q, z] of [[a, -1], [b, -1], [b, 1], [a, -1], [b, 1], [a, 1]] as const) put(q[0], q[1], z, out[i][0], out[i][1], 0); });
  });
  const cone = build(put => { for (let i = 0; i < around; i++) { const [a, b] = turn(i), [c, d] = turn(i + 1), [e, f] = turn(i + .5);
    put(a, 1, b, a, -.5, b); put(c, 1, d, c, -.5, d); put(0, -1, 0, e, -.5, f); put(0, 1, 0, 0, 1, 0); put(a, 1, b, 0, 1, 0); put(c, 1, d, 0, 1, 0); } });
  return [block, drum, ball, ring, wedge, cone, grain];
}

let pictures: Promise<[ImageBitmap, ImageBitmap]> | null = null;
const loadPictures = () => pictures ??= Promise.all(["colour", "relief"].map(async name => {
  const reply = await fetch(`/tidefall/stuff/${name}.webp`);
  if (!reply.ok) throw new Error(`No ${name}`);
  return createImageBitmap(await reply.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
})) as Promise<[ImageBitmap, ImageBitmap]>;

export type Light = Awaited<ReturnType<typeof makeLight>>;
export async function makeLight(canvas: HTMLCanvasElement, outdoors = false) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: "high-performance" })!;
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) throw new Error("This browser cannot draw the scene");
  gl.getExtension("OES_texture_float_linear");
  const images = await loadPictures();

  function program(vertex: string, fragment: string) {
    const made = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!; gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(made, shader);
    }
    gl.linkProgram(made);
    if (!gl.getProgramParameter(made, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getAttachedShaders(made)!.map(s => gl.getShaderInfoLog(s)).join("\n") + gl.getProgramInfoLog(made));
    const at = new Map<string, WebGLUniformLocation | null>();
    return { made, at: (name: string) => { if (!at.has(name)) at.set(name, gl.getUniformLocation(made, name)); return at.get(name)!; } };
  }
  type Program = ReturnType<typeof program>;
  const casts = [program(code.depthSolid, code.depthPaint), program(code.depthSkin, code.depthPaint)];
  const views = [program(code.viewSolid, code.paint), program(code.viewSkin, code.paint)];
  const copy = program(code.whole, code.copy), develop = program(code.whole, code.develop);

  function texture(target: number, format: number, w: number, h: number, layers = 0) {
    const made = gl.createTexture()!; gl.bindTexture(target, made);
    if (layers) gl.texStorage3D(target, 1, format, w, h, layers); else gl.texStorage2D(target, 1, format, w, h);
    const filter = format === gl.RGBA16F ? gl.LINEAR : gl.NEAREST;
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(target, k, v);
    return made;
  }
  const tiles = images.map(image => {
    const made = gl.createTexture()!, side = image.width, A = gl.TEXTURE_2D_ARRAY; gl.bindTexture(A, made);
    gl.texStorage3D(A, 10, gl.RGBA8, side, side, TILES);
    // unpack straight from the tall picture, one tile per layer
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, side); gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, side);
    gl.texSubImage3D(A, 0, 0, 0, 0, side, side, TILES, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, 0);
    gl.generateMipmap(A); gl.texParameteri(A, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const sharp = gl.getExtension("EXT_texture_filter_anisotropic"); if (sharp) gl.texParameterf(A, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return made;
  });
  const sunMap = texture(gl.TEXTURE_2D, gl.DEPTH_COMPONENT24, SUN, SUN), skyMap = texture(gl.TEXTURE_2D_ARRAY, gl.DEPTH_COMPONENT24, SKY, SKY, 4);
  const shades = [0, 1, 2, 3, 4].map(i => {
    const made = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, made);
    if (i) gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, skyMap, 0, i - 1); else gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, sunMap, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    return made;
  });

  const things = gl.createBuffer()!, skins = gl.createBuffer()!;
  const solids = shapes(outdoors ? 12 : 36).map(shape => {
    const vao = gl.createVertexArray()!; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, shape, gl.STATIC_DRAW);
    for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
    for (let i = 2; i < 6; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); }
    return { vao, corners: shape.length / 6, from: 0, count: 0 };
  });
  const skin = gl.createVertexArray()!; gl.bindVertexArray(skin); gl.bindBuffer(gl.ARRAY_BUFFER, skins);
  [[3, 0], [3, 12], [2, 24], [4, 32]].forEach(([n, from], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, CORNER * 4, from); });
  const none = gl.createVertexArray()!;

  type Target = { frame: WebGLFramebuffer; map: WebGLTexture };
  let wide = 0, high = 0, sharp: WebGLFramebuffer, buffers: WebGLRenderbuffer[] = [], one: Target, sum: Target, before: Target, maps: WebGLTexture[] = [];
  function target(): Target {
    const map = texture(gl.TEXTURE_2D, gl.RGBA16F, wide, high), frame = gl.createFramebuffer()!; maps.push(map);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, map, 0);
    return { frame, map };
  }
  function resize(w: number, h: number) {
    if (w === wide && h === high) return;
    maps.forEach(m => gl.deleteTexture(m)); buffers.forEach(b => gl.deleteRenderbuffer(b)); maps = [];
    canvas.width = wide = w; canvas.height = high = h;
    sharp = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, sharp);
    buffers = ([[gl.RGBA16F, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]] as const).map(([format, slot]) => {
      const made = gl.createRenderbuffer()!; gl.bindRenderbuffer(gl.RENDERBUFFER, made);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, format, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, slot, gl.RENDERBUFFER, made);
      return made;
    });
    one = target(); sum = target(); before = target(); taken = 0; seenMoving = false;
  }

  let view: View = [0, 0, 1, 1], head = new Float32Array(HEAD), corners = 0, taken = 0, seenMoving = false;
  /** Takes the numbers of one moment. */
  function load(ink: Float32Array, sees: View) {
    view = sees; head = ink.slice(0, HEAD); taken = 0;
    if (outdoors) {
      const i = ink.length - 3 * head[2];
      for (const p of views) {
        gl.useProgram(p.made);
        gl.uniform4f(p.at("uLand"), ink[i], ink[i+1], ink[i+2], 1 + ink[i+5]);
        const depth = ink[ink.length-2];
        gl.uniform4f(p.at("uWalker"), ink[i+12], ink[i+13], ink[i+14], depth > 0 ? ink[i+13] - .76*ink[i+14] + 34 - depth : 1e4);
        const lamps = Math.min(24, head[2]-6);
        gl.uniform1i(p.at("uLamps"), lamps);
        if (lamps) gl.uniform3fv(p.at("uLantern[0]"), ink, i+15, lamps*3);
      }
    }
    const count = head[0], sorted = new Float32Array(count * SOLID), from = HEAD, kinds = solids.map(() => 0);
    for (let i = 0; i < count; i++) kinds[ink[from + i * SOLID + 11]]++;
    let at = 0; solids.forEach((shape, k) => { shape.from = at; shape.count = 0; at += kinds[k]; });
    for (let i = 0; i < count; i++) {
      const row = ink.subarray(from + i * SOLID, from + (i + 1) * SOLID), shape = solids[row[11]];
      sorted.set(row, (shape.from + shape.count++) * SOLID);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, things); gl.bufferData(gl.ARRAY_BUFFER, sorted, gl.DYNAMIC_DRAW);
    corners = head[1]; gl.bindBuffer(gl.ARRAY_BUFFER, skins); gl.bufferData(gl.ARRAY_BUFFER, ink.subarray(from + count * SOLID, from + count * SOLID + corners * CORNER), gl.DYNAMIC_DRAW);
  }
  function everything(using: readonly Program[], ready: (p: Program) => void) {
    const groundFirst = outdoors && using === views;
    if (groundFirst && corners) { gl.useProgram(using[1].made); ready(using[1]); gl.bindVertexArray(skin); gl.drawArrays(gl.TRIANGLES, 0, corners); }
    gl.useProgram(using[0].made); ready(using[0]);
    for (const shape of solids) if (shape.count) {
      gl.bindVertexArray(shape.vao); gl.bindBuffer(gl.ARRAY_BUFFER, things);
      for (let i = 0; i < 4; i++) gl.vertexAttribPointer(i + 2, 4, gl.FLOAT, false, SOLID * 4, shape.from * SOLID * 4 + i * 16);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, shape.corners, shape.count);
    }
    if (!groundFirst && corners) { gl.useProgram(using[1].made); ready(using[1]); gl.bindVertexArray(skin); gl.drawArrays(gl.TRIANGLES, 0, corners); }
  }
  /** Looks at the whole scene from the light. */
  function from(way: Vec): { matrix: Float32Array; deep: number; w: number; h: number } {
    const side = unit(cross(Math.abs(way[1]) > .95 ? [1, 0, 0] : [0, 1, 0], way)), up = cross(way, side), [left, top, w, h] = view, pad = 40;
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const x of [left - pad, left + w + pad]) for (const y of [top - pad, top + h + pad]) for (const z of [head[6], head[7]]) [side, up, way].forEach((axis, i) => { const n = dot(axis, [x, y, z]); lo[i] = Math.min(lo[i], n); hi[i] = Math.max(hi[i], n); });
    const m = new Float32Array(16);
    [side, up, way].forEach((axis, i) => { const k = 2 / (hi[i] - lo[i]) * (i === 2 ? -1 : 1); for (let j = 0; j < 3; j++) m[j * 4 + i] = axis[j] * k; m[12 + i] = -(hi[i] + lo[i]) / 2 * k; });
    m[15] = 1;
    return { matrix: m, deep: hi[2] - lo[2], w: hi[0] - lo[0], h: hi[1] - lo[1] };
  }

  /** Draws one frame, or adds one to a picture that rests. Returns false when there is nothing left to improve. */
  function draw(resting: boolean, settled = 40): boolean {
    if (!wide || gl.isContextLost() || resting && taken >= settled) return false;
    if (resting && !seenMoving) resting = false;
    const i = resting ? taken + 1 : 0, sun = unit([head[8], head[9], head[10]]);
    const aSide = unit(cross([0, 1, 0], sun)), aUp = cross(sun, aSide), r = i ? .075 * Math.sqrt(halton(i, 2)) : 0, t = halton(i, 3) * 2 * Math.PI;
    const way = unit([0, 1, 2].map(k => sun[k] + aSide[k] * r * Math.cos(t) + aUp[k] * r * Math.sin(t)) as unknown as Vec);
    // four pieces of sky, spread over everything above and in front
    const sky = [0, 1, 2, 3].map(k => {
      const u = (k + (i ? halton(i, 5) : .5)) / 4, v = (halton(k + 1, 2) + (i ? halton(i, 7) : 0)) % 1, tall = Math.sqrt(1 - u * .96), a = v * 2 * Math.PI, wide_ = Math.sqrt(1 - tall * tall);
      const p: Vec = [wide_ * Math.cos(a), -tall, wide_ * Math.sin(a)], lean = .72, c = Math.cos(lean), s = Math.sin(lean);
      return unit([p[0], p[1] * c + p[2] * s * -1, -p[1] * s + p[2] * c]);
    });
    const lights = [way, ...sky].map(from);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    lights.forEach((light, k) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, shades[k]); gl.viewport(0, 0, k ? SKY : SUN, k ? SKY : SUN); gl.clear(gl.DEPTH_BUFFER_BIT);
      everything(casts, p => gl.uniformMatrix4fv(p.at("uLight"), false, light.matrix));
    });
    gl.disable(gl.POLYGON_OFFSET_FILL);

    gl.bindFramebuffer(gl.FRAMEBUFFER, sharp); gl.viewport(0, 0, wide, high); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    [[gl.TEXTURE_2D_ARRAY, tiles[0]], [gl.TEXTURE_2D_ARRAY, tiles[1]], [gl.TEXTURE_2D_ARRAY, skyMap], [gl.TEXTURE_2D, sunMap]].forEach(([kind, map], k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(kind as number, map as WebGLTexture); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const eye = unit([-head[5], -head[4], 1]);
    everything(views, p => {
      gl.uniform2f(p.at("uCorner"), view[0], view[1]); gl.uniform2f(p.at("uSize"), view[2], view[3]); gl.uniform2f(p.at("uLean"), head[5], head[4]); gl.uniform2f(p.at("uDeep"), head[6] - 60, head[7] + 60);
      gl.uniform2f(p.at("uJitter"), i ? (halton(i, 2) - .5) * 1.4 / wide : 0, i ? (halton(i, 3) - .5) * 1.4 / high : 0);
      ["uColour", "uRelief", "uSky", "uSunMap"].forEach((name, k) => gl.uniform1i(p.at(name), k));
      gl.uniformMatrix4fv(p.at("uSunAt"), false, lights[0].matrix); gl.uniform3f(p.at("uSun"), ...way); gl.uniform3f(p.at("uEye"), ...eye);
      sky.forEach((s, k) => { gl.uniformMatrix4fv(p.at(`uSkyAt[${k}]`), false, lights[k + 1].matrix); gl.uniform3f(p.at(`uSkyWay[${k}]`), ...s); });
      gl.uniform4f(p.at("uSunBox"), 1 / lights[0].w, 1 / lights[0].h, lights[0].deep, 0);
      gl.uniform1f(p.at("uSoft"), i ? 2 : 7); gl.uniform1f(p.at("uGrain"), view[2] < 500 ? 120 : 230); gl.uniform1f(p.at("uTurnDots"), i * 2.4);
    });
    const screen = (into: WebGLFramebuffer | null, use: Program, map: WebGLTexture, other = map, share = 0) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, into); gl.disable(gl.DEPTH_TEST); gl.useProgram(use.made); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, map); gl.uniform1i(use.at("uFrom"), 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, other); gl.uniform1i(use.at("uOther"), 1); gl.uniform1f(use.at("uShare"), share); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, sharp); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, one.frame); gl.blitFramebuffer(0, 0, wide, high, 0, 0, wide, high, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    if (!resting) {
      gl.disable(gl.BLEND); screen(before.frame, copy, one.map); screen(null, develop, one.map); seenMoving = true;
    } else {
      gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 1 / i); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); screen(sum.frame, copy, one.map); taken = i;
      // the first few are grainy, so the last moving frame stays until the average is good, and then gives way
      const t = Math.min(1, Math.max(0, (i - settled * .2) / (settled * .6))); gl.disable(gl.BLEND); screen(null, develop, sum.map, before.map, seenMoving ? 1 - t * t * (3 - 2 * t) : 0);
    }
    return !resting || taken < settled;
  }
  return { load, draw, resize, lost: () => gl.isContextLost(), end: () => gl.getExtension("WEBGL_lose_context")?.loseContext() };
}
