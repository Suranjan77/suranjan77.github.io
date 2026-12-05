/**
 * The field engine: one WebGL renderer and one particle system that live for
 * the whole visit. Lessons hand it a form; the particles spring from wherever
 * they are towards the form's targets, and any particle no form claims drifts
 * back into noise.
 *
 * Loaded lazily by FieldProvider, so three.js never weighs on first paint.
 */
import * as THREE from "three";
import { hashSeed } from "@/viz/kit/math/rng";
import { readPalette, type Rgba } from "@/viz/kit/tokens";
import { clampPose, easePose, idlePose, project, rigFor, unprojectAt, type Pose, type Rig, type Vec3 } from "./camera";
import { createNoiseLayout, writeNoise, type NoiseLayout } from "./noise";
import { easeTowards, radialImpulse, stepSprings } from "./physics";
import type { FieldForm, FieldHandle, FieldPalette, FormFrame, Linear } from "./types";

const FOV = 30;
/** Base spring constant (s⁻²) and damping ratio: a little under critical, so the field feels elastic. */
const STIFFNESS = 42;
const ZETA = 0.68;
/** How fast colour, size and brightness follow their targets (s⁻¹). */
const STYLE_RATE = 5;
/** Frame rate while only noise is showing, to spare batteries. */
const IDLE_FPS = 30;
/** How fast the camera follows its target pose (s⁻¹): unhurried between pages, brisk in a lesson. */
const GLIDE_RATE = 0.9;
const LESSON_RATE = 5;

const vertexShader = /* glsl */ `
  attribute vec3 aColour;
  attribute float aSize;
  attribute float aAlpha;
  uniform float uDpr;
  uniform float uDist;
  varying vec3 vColour;
  varying float vAlpha;
  void main() {
    vColour = aColour;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float depth = -mv.z;
    // Motes that drift right up to the lens fade out rather than balloon.
    vAlpha = aAlpha * smoothstep(uDist * 0.12, uDist * 0.4, depth);
    gl_PointSize = clamp(aSize * uDpr * uDist / max(depth, 1.0), 1.5, 48.0 * uDpr);
    gl_Position = projectionMatrix * mv;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vColour;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    // A solid core with a soft rim: small points still light whole pixels.
    float a = (smoothstep(1.0, 0.45, d) * 0.8 + smoothstep(0.5, 0.0, d) * 0.4) * vAlpha;
    gl_FragColor = vec4(vColour * a, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function linear(c: Rgba): Linear {
  const colour = new THREE.Color().setRGB(c.r / 255, c.g / 255, c.b / 255, THREE.SRGBColorSpace);
  return [colour.r, colour.g, colour.b];
}

function paletteOf(element: Element): FieldPalette {
  const p = readPalette(element);
  return { accent: linear(p.accent), counter: linear(p.counter), ink: linear(p.ink), muted: linear(p.inkMuted), faint: linear(p.inkFaint) };
}

/** Particles this device should run: fewer on small screens and weak CPUs. */
export function chooseCapacity(width: number, cores: number): number {
  if (width < 640 || cores <= 2) return 9000;
  if (width < 1100 || cores <= 4) return 14000;
  return 20000;
}

export class FieldEngine implements FieldHandle {
  readonly capacity: number;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 1, 1, 10000);
  private points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private timer = new THREE.Timer();

  private pos: Float32Array;
  private vel: Float32Array;
  private target: Float32Array;
  private stiffness: Float32Array;
  private colour: Float32Array;
  private colourTarget: Float32Array;
  private size: Float32Array;
  private sizeTarget: Float32Array;
  private alpha: Float32Array;
  private alphaTarget: Float32Array;
  /** World-space copy of pos for the GPU (y up, origin at the screen centre). */
  private world: Float32Array;

  private noise: NoiseLayout;
  private form: FieldForm | null = null;
  private palette: FieldPalette;
  private basePalette: FieldPalette;
  private width = 1;
  private height = 1;
  private reduced = false;
  private reducedQuery: MediaQueryList;
  private sinceRender = 0;
  private slowFrames = 0;
  private route = 0;
  private pose: Pose | null = null;
  private rig: Rig;
  private posing = false;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
    this.capacity = chooseCapacity(window.innerWidth, navigator.hardwareConcurrency || 4);
    const n = this.capacity;
    this.pos = new Float32Array(n * 3);
    this.vel = new Float32Array(n * 3);
    this.target = new Float32Array(n * 3);
    this.world = new Float32Array(n * 3);
    this.stiffness = new Float32Array(n);
    this.colour = new Float32Array(n * 3);
    this.colourTarget = new Float32Array(n * 3);
    this.size = new Float32Array(n);
    this.sizeTarget = new Float32Array(n);
    this.alpha = new Float32Array(n);
    this.alphaTarget = new Float32Array(n);
    this.noise = createNoiseLayout(n);
    this.rig = rigFor(idlePose(window.innerWidth, window.innerHeight, 0, 0, true), Math.max(1, window.innerHeight), FOV);
    for (let i = 0; i < n; i++) {
      // Deterministic spread of spring constants: arrivals stagger, forms flow in.
      const u = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      this.stiffness[i] = STIFFNESS * (0.5 + Math.abs(u));
    }

    this.basePalette = paletteOf(document.documentElement);
    this.palette = this.basePalette;
    const ground = readPalette(document.documentElement).ground;
    this.renderer.setClearColor(new THREE.Color().setRGB(ground.r / 255, ground.g / 255, ground.b / 255, THREE.SRGBColorSpace));

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(this.world, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute("aColour", new THREE.BufferAttribute(this.colour, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute("aSize", new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute("aAlpha", new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    this.points = new THREE.Points(
      geometry,
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: { uDpr: { value: 1 }, uDist: { value: 1000 } },
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.points.frustumCulled = false;
    this.scene.add(this.points);

    this.reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    this.reduced = this.reducedQuery.matches;
    this.reducedQuery.addEventListener("change", this.onReducedChange);
    window.addEventListener("resize", this.onResize);
    this.timer.connect(document);
    this.onResize();

    // Start in noise, already in place.
    this.writeTargets(0, 0);
    this.pos.set(this.target);
    this.colour.set(this.colourTarget);
    this.size.set(this.sizeTarget);
    this.alpha.set(this.alphaTarget);
    this.renderer.setAnimationLoop(this.frame);
  }

  setForm(form: FieldForm | null, paletteSource?: Element): void {
    this.form = form && form.count <= this.capacity ? form : null;
    this.palette = form && paletteSource ? paletteOf(paletteSource) : this.basePalette;
  }

  project(p: Vec3) {
    return project(this.rig, p);
  }

  unprojectAt(x: number, y: number, anchor: Vec3): Vec3 {
    return unprojectAt(this.rig, x, y, anchor);
  }

  setRoute(path: string): void {
    this.route = hashSeed(path);
  }

  impulse(x: number, y: number, radius = 140, strength = 420): void {
    if (this.reduced) return;
    radialImpulse(this.pos, this.vel, this.capacity, x, y, radius, strength);
  }

  dispose(): void {
    this.renderer.setAnimationLoop(null);
    window.removeEventListener("resize", this.onResize);
    this.reducedQuery.removeEventListener("change", this.onReducedChange);
    this.timer.dispose();
    this.points.geometry.dispose();
    this.points.material.dispose();
    this.renderer.dispose();
  }

  private onReducedChange = (event: MediaQueryListEvent) => {
    this.reduced = event.matches;
  };

  private onResize = () => {
    this.width = Math.max(1, window.innerWidth);
    this.height = Math.max(1, window.innerHeight);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.width, this.height, false);
    // One world unit is one CSS pixel on the plane z = 0.
    const dist = this.height / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    this.camera.aspect = this.width / this.height;
    this.camera.near = Math.max(1, dist * 0.05);
    this.camera.far = dist * 6;
    this.pose = null;
    this.placeCamera(0);
    this.points.material.uniforms.uDpr.value = dpr;
    this.points.material.uniforms.uDist.value = dist;
  };

  private writeTargets(time: number, dt: number) {
    const form = this.form;
    const used = form ? form.count : 0;
    if (form) {
      const frame: FormFrame = {
        time,
        dt,
        width: this.width,
        height: this.height,
        palette: this.palette,
        rig: this.rig,
        target: this.target,
        colour: this.colourTarget,
        size: this.sizeTarget,
        alpha: this.alphaTarget,
      };
      form.write(frame);
    }
    writeNoise(this.noise, used, this.capacity, this.width, this.height, time, this.reduced ? 0 : 1, this.target, this.sizeTarget, this.alphaTarget);
    // Noise is dimmer while a form is showing, so the form reads first.
    const { faint, ink, accent, counter } = this.palette;
    const dim = form ? 0.45 : 1;
    const { glow, tint, tintAmount } = this.noise;
    for (let i = used; i < this.capacity; i++) {
      const g = glow[i];
      const o = i * 3;
      const t = tint[i] === 1 ? accent : tint[i] === 2 ? counter : null;
      const k = t ? tintAmount[i] : 0;
      for (let c = 0; c < 3; c++) {
        const base = faint[c] + (ink[c] - faint[c]) * g;
        this.colourTarget[o + c] = t ? base + (t[c] - base) * k : base;
      }
      this.alphaTarget[i] *= dim;
    }
  }

  private frame = () => {
    this.timer.update();
    const dt = Math.min(0.1, this.timer.getDelta());
    const time = this.timer.getElapsed();

    // Spare the battery while only noise is on screen.
    this.sinceRender += dt;
    if (!this.form && !this.posing && this.sinceRender < 1 / IDLE_FPS) return;
    const step = this.sinceRender;
    this.sinceRender = 0;

    this.placeCamera(step, time);
    this.writeTargets(time, step);
    const n = this.capacity;
    if (this.reduced) {
      this.pos.set(this.target);
      this.vel.fill(0);
      this.colour.set(this.colourTarget);
      this.size.set(this.sizeTarget);
      this.alpha.set(this.alphaTarget);
    } else {
      stepSprings(this.pos, this.vel, this.target, this.stiffness, n, step, { zeta: ZETA });
      easeTowards(this.colour, this.colourTarget, n * 3, step, STYLE_RATE);
      easeTowards(this.size, this.sizeTarget, n, step, STYLE_RATE);
      easeTowards(this.alpha, this.alphaTarget, n, step, STYLE_RATE);
    }

    const hw = this.width / 2;
    const hh = this.height / 2;
    for (let i = 0; i < n; i++) {
      const o = i * 3;
      this.world[o] = this.pos[o] - hw;
      this.world[o + 1] = hh - this.pos[o + 1];
      this.world[o + 2] = this.pos[o + 2];
    }
    const geometry = this.points.geometry;
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.aColour.needsUpdate = true;
    geometry.attributes.aSize.needsUpdate = true;
    geometry.attributes.aAlpha.needsUpdate = true;

    this.renderer.render(this.scene, this.camera);
    if (this.form) this.adapt(step);
  };

  /**
   * Eases the camera towards the form's pose, or towards the resting pose of
   * the page, and puts the three.js camera there.
   */
  private placeCamera(dt: number, time = 0) {
    const asked = this.form?.pose?.(this.width, this.height) ?? null;
    const goal = clampPose(asked ?? idlePose(this.width, this.height, time, this.route, this.reduced));
    const current = this.pose;
    this.pose = !current || this.reduced ? goal : easePose(current, goal, dt, asked ? LESSON_RATE : GLIDE_RATE);
    // Keep full frame rate while the camera is still travelling.
    this.posing = Boolean(current) && (Math.abs(goal.yaw - this.pose.yaw) > 0.002 || Math.abs(goal.pitch - this.pose.pitch) > 0.002 || Math.abs(goal.zoom - this.pose.zoom) > 0.002) && Boolean(asked);
    this.rig = rigFor(this.pose, this.height, FOV);

    const hw = this.width / 2;
    const hh = this.height / 2;
    const { eye, pivotX, pivotY } = this.rig;
    this.camera.position.set(eye[0] - hw, hh - eye[1], eye[2]);
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(pivotX - hw, hh - pivotY, 0);
    // Shift the picture so the pivot stays at its own spot on screen.
    this.camera.setViewOffset(this.width, this.height, hw - pivotX, hh - pivotY, this.width, this.height);
    this.camera.updateProjectionMatrix();
  }

  /** Drops to pixel ratio 1 if frames keep running long: same picture, a quarter of the fill. */
  private adapt(frameSeconds: number) {
    if (this.renderer.getPixelRatio() <= 1) return;
    this.slowFrames = frameSeconds > 1 / 40 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 1);
    if (this.slowFrames > 45) {
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(this.width, this.height, false);
      this.points.material.uniforms.uDpr.value = 1;
    }
  }
}
