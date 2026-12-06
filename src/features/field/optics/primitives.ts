/**
 * Batched GPU primitives for the optics kit:
 * - Mist ribbons: screen-aligned additive beams with Gaussian transverse falloff
 * - SDF hairlines: screen-aligned sub-pixel anti-aliased strokes (optional dash)
 * - Glass & additive quads: translucent apparatus panes and glowing surface cells
 *
 * All coordinates are written in the form's CSS-pixel frame (x right, y down,
 * z towards viewer) and converted once into three.js world space (centre origin,
 * y up) so lessons never worry about world-space flips.
 */
import * as THREE from "three";
import type { Vec3 } from "../camera";
import type { Linear } from "../types";
import type { OpticsDraw } from "./types";

const MAX_RIBBONS = 2400;
const MAX_LINES = 2400;
const MAX_QUADS = 512;

const ribbonVertex = /* glsl */ `
  attribute vec3 aOther;
  attribute float aHalfWidth;
  attribute float aSide;
  attribute float aAlong;
  attribute vec3 aColour;
  attribute float aIntensity;
  uniform vec2 uResolution;
  varying float vSide;
  varying float vAlong;
  varying vec3 vColour;
  varying float vIntensity;

  void main() {
    vec4 clipA = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    vec4 clipB = projectionMatrix * modelViewMatrix * vec4(aOther, 1.0);
    vec2 ndcA = clipA.xy / max(abs(clipA.w), 1e-4);
    vec2 ndcB = clipB.xy / max(abs(clipB.w), 1e-4);
    vec2 dir = (ndcB - ndcA) * uResolution;
    float len = length(dir);
    vec2 n = len > 1e-4 ? vec2(-dir.y, dir.x) / len : vec2(0.0, 1.0);
    // Flip normal sign for the B endpoint so both ends expand consistently.
    vec2 offsetNdc = n * (aSide * aHalfWidth * 2.0) / uResolution;
    clipA.xy += offsetNdc * clipA.w;
    gl_Position = clipA;
    vSide = aSide;
    vAlong = aAlong;
    vColour = aColour;
    vIntensity = aIntensity;
  }
`;

const ribbonFragment = /* glsl */ `
  varying float vSide;
  varying float vAlong;
  varying vec3 vColour;
  varying float vIntensity;

  void main() {
    float crossProfile = exp(-4.8 * vSide * vSide);
    float endFade = smoothstep(0.0, 0.04, vAlong) * smoothstep(1.0, 0.96, vAlong);
    float w = crossProfile * endFade * vIntensity;
    if (w < 1e-4) discard;
    gl_FragColor = vec4(vColour * w, 1.0);
  }
`;

const lineVertex = /* glsl */ `
  attribute vec3 aOther;
  attribute float aHalfWidth;
  attribute float aSide;
  attribute float aAlong;
  attribute float aDash;
  attribute vec3 aColour;
  attribute float aAlpha;
  uniform vec2 uResolution;
  uniform float uWidthScale;
  varying float vSide;
  varying float vHalfWidth;
  varying float vAlongPx;
  varying float vDash;
  varying vec3 vColour;
  varying float vAlpha;

  void main() {
    vec4 clipA = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    vec4 clipB = projectionMatrix * modelViewMatrix * vec4(aOther, 1.0);
    vec2 ndcA = clipA.xy / max(abs(clipA.w), 1e-4);
    vec2 ndcB = clipB.xy / max(abs(clipB.w), 1e-4);
    vec2 delta = (ndcB - ndcA) * uResolution * 0.5;
    float segPx = length(delta);
    vec2 n = segPx > 1e-4 ? vec2(-delta.y, delta.x) / segPx : vec2(0.0, 1.0);
    float hw = max(0.5, aHalfWidth * uWidthScale);
    float pad = hw + 1.25;
    vec2 offsetNdc = n * (aSide * pad * 2.0) / uResolution;
    clipA.xy += offsetNdc * clipA.w;
    gl_Position = clipA;
    vSide = aSide * pad;
    vHalfWidth = hw;
    vAlongPx = aAlong * segPx;
    vDash = aDash;
    vColour = aColour;
    vAlpha = aAlpha;
  }
`;

const lineFragment = /* glsl */ `
  uniform float uAlphaBoost;
  varying float vSide;
  varying float vHalfWidth;
  varying float vAlongPx;
  varying float vDash;
  varying vec3 vColour;
  varying float vAlpha;

  void main() {
    float dist = abs(vSide) - vHalfWidth;
    float edge = 1.0 - smoothstep(-0.5, 0.85, dist);
    if (vDash > 0.5) {
      float cycle = mod(vAlongPx, 10.0);
      edge *= step(cycle, 5.5);
    }
    float a = clamp(vAlpha * uAlphaBoost, 0.0, 1.0) * edge;
    if (a < 1e-3) discard;
    gl_FragColor = vec4(vColour * a, a);
  }
`;

const quadVertex = /* glsl */ `
  attribute vec3 aColour;
  attribute float aAlpha;
  varying vec3 vColour;
  varying float vAlpha;
  void main() {
    vColour = aColour;
    vAlpha = aAlpha;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const quadFragment = /* glsl */ `
  varying vec3 vColour;
  varying float vAlpha;
  void main() {
    gl_FragColor = vec4(vColour * vAlpha, vAlpha);
  }
`;

function buildQuadIndices(maxQuads: number): Uint16Array {
  const idx = new Uint16Array(maxQuads * 6);
  for (let i = 0; i < maxQuads; i++) {
    const v = i * 4;
    const o = i * 6;
    idx[o] = v;
    idx[o + 1] = v + 1;
    idx[o + 2] = v + 2;
    idx[o + 3] = v;
    idx[o + 4] = v + 2;
    idx[o + 5] = v + 3;
  }
  return idx;
}

export class OpticsRenderer implements OpticsDraw {
  readonly group = new THREE.Group();

  private hw = 0;
  private hh = 0;

  // Ribbons
  private ribbonCount = 0;
  private rPos = new Float32Array(MAX_RIBBONS * 4 * 3);
  private rOther = new Float32Array(MAX_RIBBONS * 4 * 3);
  private rHw = new Float32Array(MAX_RIBBONS * 4);
  private rSide = new Float32Array(MAX_RIBBONS * 4);
  private rAlong = new Float32Array(MAX_RIBBONS * 4);
  private rCol = new Float32Array(MAX_RIBBONS * 4 * 3);
  private rInt = new Float32Array(MAX_RIBBONS * 4);
  private ribbonMesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

  // Lines
  private lineCount = 0;
  private lPos = new Float32Array(MAX_LINES * 4 * 3);
  private lOther = new Float32Array(MAX_LINES * 4 * 3);
  private lHw = new Float32Array(MAX_LINES * 4);
  private lSide = new Float32Array(MAX_LINES * 4);
  private lAlong = new Float32Array(MAX_LINES * 4);
  private lDash = new Float32Array(MAX_LINES * 4);
  private lCol = new Float32Array(MAX_LINES * 4 * 3);
  private lAlpha = new Float32Array(MAX_LINES * 4);
  private lineMesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

  // Quads (translucent glass panes + additive surface patches)
  private glassCount = 0;
  private gPos = new Float32Array(MAX_QUADS * 4 * 3);
  private gCol = new Float32Array(MAX_QUADS * 4 * 3);
  private gAlpha = new Float32Array(MAX_QUADS * 4);
  private glassMesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

  private addQuadCount = 0;
  private aqPos = new Float32Array(MAX_QUADS * 4 * 3);
  private aqCol = new Float32Array(MAX_QUADS * 4 * 3);
  private aqAlpha = new Float32Array(MAX_QUADS * 4);
  private addQuadMesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

  constructor() {
    // 1. Ribbons
    const rGeo = new THREE.BufferGeometry();
    rGeo.setIndex(new THREE.BufferAttribute(buildQuadIndices(MAX_RIBBONS), 1));
    rGeo.setAttribute("position", new THREE.BufferAttribute(this.rPos, 3).setUsage(THREE.DynamicDrawUsage));
    rGeo.setAttribute("aOther", new THREE.BufferAttribute(this.rOther, 3).setUsage(THREE.DynamicDrawUsage));
    rGeo.setAttribute("aHalfWidth", new THREE.BufferAttribute(this.rHw, 1).setUsage(THREE.DynamicDrawUsage));
    rGeo.setAttribute("aSide", new THREE.BufferAttribute(this.rSide, 1).setUsage(THREE.DynamicDrawUsage));
    rGeo.setAttribute("aAlong", new THREE.BufferAttribute(this.rAlong, 1).setUsage(THREE.DynamicDrawUsage));
    rGeo.setAttribute("aColour", new THREE.BufferAttribute(this.rCol, 3).setUsage(THREE.DynamicDrawUsage));
    rGeo.setAttribute("aIntensity", new THREE.BufferAttribute(this.rInt, 1).setUsage(THREE.DynamicDrawUsage));
    rGeo.setDrawRange(0, 0);
    this.ribbonMesh = new THREE.Mesh(
      rGeo,
      new THREE.ShaderMaterial({
        vertexShader: ribbonVertex,
        fragmentShader: ribbonFragment,
        uniforms: { uResolution: { value: new THREE.Vector2(1, 1) } },
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    );
    this.ribbonMesh.frustumCulled = false;
    this.ribbonMesh.renderOrder = 1;

    // 2. Hairlines
    const lGeo = new THREE.BufferGeometry();
    lGeo.setIndex(new THREE.BufferAttribute(buildQuadIndices(MAX_LINES), 1));
    lGeo.setAttribute("position", new THREE.BufferAttribute(this.lPos, 3).setUsage(THREE.DynamicDrawUsage));
    lGeo.setAttribute("aOther", new THREE.BufferAttribute(this.lOther, 3).setUsage(THREE.DynamicDrawUsage));
    lGeo.setAttribute("aHalfWidth", new THREE.BufferAttribute(this.lHw, 1).setUsage(THREE.DynamicDrawUsage));
    lGeo.setAttribute("aSide", new THREE.BufferAttribute(this.lSide, 1).setUsage(THREE.DynamicDrawUsage));
    lGeo.setAttribute("aAlong", new THREE.BufferAttribute(this.lAlong, 1).setUsage(THREE.DynamicDrawUsage));
    lGeo.setAttribute("aDash", new THREE.BufferAttribute(this.lDash, 1).setUsage(THREE.DynamicDrawUsage));
    lGeo.setAttribute("aColour", new THREE.BufferAttribute(this.lCol, 3).setUsage(THREE.DynamicDrawUsage));
    lGeo.setAttribute("aAlpha", new THREE.BufferAttribute(this.lAlpha, 1).setUsage(THREE.DynamicDrawUsage));
    lGeo.setDrawRange(0, 0);
    this.lineMesh = new THREE.Mesh(
      lGeo,
      new THREE.ShaderMaterial({
        vertexShader: lineVertex,
        fragmentShader: lineFragment,
        uniforms: {
          uResolution: { value: new THREE.Vector2(1, 1) },
          uWidthScale: { value: 1 },
          uAlphaBoost: { value: 1 },
        },
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    );
    this.lineMesh.frustumCulled = false;
    this.lineMesh.renderOrder = 3;

    // 3. Glass quads (subtle translucent fill)
    const gGeo = new THREE.BufferGeometry();
    gGeo.setIndex(new THREE.BufferAttribute(buildQuadIndices(MAX_QUADS), 1));
    gGeo.setAttribute("position", new THREE.BufferAttribute(this.gPos, 3).setUsage(THREE.DynamicDrawUsage));
    gGeo.setAttribute("aColour", new THREE.BufferAttribute(this.gCol, 3).setUsage(THREE.DynamicDrawUsage));
    gGeo.setAttribute("aAlpha", new THREE.BufferAttribute(this.gAlpha, 1).setUsage(THREE.DynamicDrawUsage));
    gGeo.setDrawRange(0, 0);
    this.glassMesh = new THREE.Mesh(
      gGeo,
      new THREE.ShaderMaterial({
        vertexShader: quadVertex,
        fragmentShader: quadFragment,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.NormalBlending,
        side: THREE.DoubleSide,
      }),
    );
    this.glassMesh.frustumCulled = false;
    this.glassMesh.renderOrder = 0;

    // 4. Additive quads (lit surface strips, shadow bars, photometers)
    const aqGeo = new THREE.BufferGeometry();
    aqGeo.setIndex(new THREE.BufferAttribute(buildQuadIndices(MAX_QUADS), 1));
    aqGeo.setAttribute("position", new THREE.BufferAttribute(this.aqPos, 3).setUsage(THREE.DynamicDrawUsage));
    aqGeo.setAttribute("aColour", new THREE.BufferAttribute(this.aqCol, 3).setUsage(THREE.DynamicDrawUsage));
    aqGeo.setAttribute("aAlpha", new THREE.BufferAttribute(this.aqAlpha, 1).setUsage(THREE.DynamicDrawUsage));
    aqGeo.setDrawRange(0, 0);
    this.addQuadMesh = new THREE.Mesh(
      aqGeo,
      new THREE.ShaderMaterial({
        vertexShader: quadVertex,
        fragmentShader: quadFragment,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    );
    this.addQuadMesh.frustumCulled = false;
    this.addQuadMesh.renderOrder = 2;

    this.group.add(this.glassMesh, this.ribbonMesh, this.addQuadMesh, this.lineMesh);
  }

  setViewport(cssWidth: number, cssHeight: number): void {
    this.hw = cssWidth / 2;
    this.hh = cssHeight / 2;
    this.ribbonMesh.material.uniforms.uResolution.value.set(cssWidth, cssHeight);
    this.lineMesh.material.uniforms.uResolution.value.set(cssWidth, cssHeight);
  }

  setProjectorMode(on: boolean): void {
    this.lineMesh.material.uniforms.uWidthScale.value = on ? 1.65 : 1.0;
    this.lineMesh.material.uniforms.uAlphaBoost.value = on ? 1.9 : 1.0;
  }

  beginFrame(): void {
    this.ribbonCount = 0;
    this.lineCount = 0;
    this.glassCount = 0;
    this.addQuadCount = 0;
  }

  ribbon(a: Vec3, b: Vec3, widthA: number, widthB: number, colour: Linear, intensity: number): void {
    if (this.ribbonCount >= MAX_RIBBONS || intensity <= 1e-4) return;
    const base = this.ribbonCount * 4;
    const ax = a[0] - this.hw;
    const ay = this.hh - a[1];
    const az = a[2];
    const bx = b[0] - this.hw;
    const by = this.hh - b[1];
    const bz = b[2];
    const hwA = widthA * 0.5;
    const hwB = widthB * 0.5;

    // 4 corners: (A, -1), (A, +1), (B, +1), (B, -1)
    // At B, aOther = A, so (ndcB - ndcA) flips sign: negate side so quad never twists.
    const pos = this.rPos;
    const oth = this.rOther;
    const setV = (k: number, px: number, py: number, pz: number, ox: number, oy: number, oz: number, hw: number, side: number, along: number) => {
      const vi = base + k;
      const o3 = vi * 3;
      pos[o3] = px; pos[o3 + 1] = py; pos[o3 + 2] = pz;
      oth[o3] = ox; oth[o3 + 1] = oy; oth[o3 + 2] = oz;
      this.rHw[vi] = hw;
      this.rSide[vi] = side;
      this.rAlong[vi] = along;
      this.rCol[o3] = colour[0]; this.rCol[o3 + 1] = colour[1]; this.rCol[o3 + 2] = colour[2];
      this.rInt[vi] = intensity;
    };
    setV(0, ax, ay, az, bx, by, bz, hwA, -1, 0);
    setV(1, ax, ay, az, bx, by, bz, hwA, 1, 0);
    setV(2, bx, by, bz, ax, ay, az, hwB, -1, 1);
    setV(3, bx, by, bz, ax, ay, az, hwB, 1, 1);
    this.ribbonCount++;
  }

  line(a: Vec3, b: Vec3, width: number, colour: Linear, alpha: number, dashed = false): void {
    if (this.lineCount >= MAX_LINES || alpha <= 1e-4) return;
    const base = this.lineCount * 4;
    const ax = a[0] - this.hw;
    const ay = this.hh - a[1];
    const az = a[2];
    const bx = b[0] - this.hw;
    const by = this.hh - b[1];
    const bz = b[2];
    const hw = width * 0.5;
    const d = dashed ? 1 : 0;

    const pos = this.lPos;
    const oth = this.lOther;
    const setV = (k: number, px: number, py: number, pz: number, ox: number, oy: number, oz: number, side: number, along: number) => {
      const vi = base + k;
      const o3 = vi * 3;
      pos[o3] = px; pos[o3 + 1] = py; pos[o3 + 2] = pz;
      oth[o3] = ox; oth[o3 + 1] = oy; oth[o3 + 2] = oz;
      this.lHw[vi] = hw;
      this.lSide[vi] = side;
      this.lAlong[vi] = along;
      this.lDash[vi] = d;
      this.lCol[o3] = colour[0]; this.lCol[o3 + 1] = colour[1]; this.lCol[o3 + 2] = colour[2];
      this.lAlpha[vi] = alpha;
    };
    setV(0, ax, ay, az, bx, by, bz, -1, 0);
    setV(1, ax, ay, az, bx, by, bz, 1, 0);
    setV(2, bx, by, bz, ax, ay, az, -1, 1);
    setV(3, bx, by, bz, ax, ay, az, 1, 1);
    this.lineCount++;
  }

  quad(p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3, colour: Linear, alpha: number, additive = false): void {
    if (alpha <= 1e-4) return;
    const count = additive ? this.addQuadCount : this.glassCount;
    if (count >= MAX_QUADS) return;
    const pos = additive ? this.aqPos : this.gPos;
    const col = additive ? this.aqCol : this.gCol;
    const alp = additive ? this.aqAlpha : this.gAlpha;
    const base = count * 4;
    const pts = [p0, p1, p2, p3];
    for (let k = 0; k < 4; k++) {
      const vi = base + k;
      const o3 = vi * 3;
      const p = pts[k];
      pos[o3] = p[0] - this.hw;
      pos[o3 + 1] = this.hh - p[1];
      pos[o3 + 2] = p[2];
      col[o3] = colour[0];
      col[o3 + 1] = colour[1];
      col[o3 + 2] = colour[2];
      alp[vi] = alpha;
    }
    if (additive) this.addQuadCount++;
    else this.glassCount++;
  }

  commit(): void {
    const sync = (mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>, count: number) => {
      mesh.geometry.setDrawRange(0, count * 6);
      if (count > 0) {
        for (const attr of Object.values(mesh.geometry.attributes)) {
          (attr as THREE.BufferAttribute).needsUpdate = true;
        }
      }
    };
    sync(this.ribbonMesh, this.ribbonCount);
    sync(this.lineMesh, this.lineCount);
    sync(this.glassMesh, this.glassCount);
    sync(this.addQuadMesh, this.addQuadCount);
  }

  dispose(): void {
    for (const mesh of [this.ribbonMesh, this.lineMesh, this.glassMesh, this.addQuadMesh]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
}
