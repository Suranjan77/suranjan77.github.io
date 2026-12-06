/**
 * The field engine: one WebGL renderer and one particle system that live for
 * the whole visit. Lessons hand it a form; the particles spring from wherever
 * they are towards the form's targets, and any particle no form claims drifts
 * back into noise.
 *
 * Loaded lazily by FieldProvider, so three.js never weighs on first paint.
 */
import * as THREE from "three";
import { trackIds } from "@/content/curriculum/slugs";
import { hashSeed } from "@/viz/kit/math/rng";
import { readPalette, type Rgba } from "@/viz/kit/tokens";
import { clampPose, easePose, idlePose, project, rigFor, unprojectAt, type Pose, type Rig, type Vec3 } from "./camera";
import { allocate, permute } from "./allocate";
import { createNoiseLayout, NO_CLOUD, writeNoise, type NoiseLayout } from "./noise";
import { HdrPipeline } from "./optics/hdr";
import { OpticsRenderer } from "./optics/primitives";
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
/** How far the nebula draws back while a form shows (a fraction of the height), and how fast (s⁻¹). */
const RECEDE = 0.35;
const RECEDE_RATE = 1.5;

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
    // Soft luminous core accumulated in linear RGB; tone mapping and sRGB
    // encoding happen once in HdrPipeline so additive light stays conserved.
    float a = (smoothstep(1.0, 0.35, d) * 0.72 + smoothstep(0.45, 0.0, d) * 0.38) * vAlpha;
    gl_FragColor = vec4(vColour * a, a);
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
  private hdr: HdrPipeline;
  private optics = new OpticsRenderer();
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

  /** Slots a form frees this frame, and the particles it holds (both by index). */
  private free: Uint8Array;
  private owned: Uint8Array;
  private recede = 0;

  private noise: NoiseLayout;
  private form: FieldForm | null = null;
  private palette: FieldPalette;
  private basePalette: FieldPalette;
  private trackColours: Linear[];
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
    this.free = new Uint8Array(n);
    this.owned = new Uint8Array(n);
    this.noise = createNoiseLayout(n);
    this.rig = rigFor(idlePose(window.innerWidth, window.innerHeight, 0, 0, true), Math.max(1, window.innerHeight), FOV);
    for (let i = 0; i < n; i++) {
      // Deterministic spread of spring constants: arrivals stagger, forms flow in.
      const u = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      this.stiffness[i] = STIFFNESS * (0.5 + Math.abs(u));
    }

    this.basePalette = paletteOf(document.documentElement);
    this.palette = this.basePalette;
    const root = readPalette(document.documentElement);
    this.trackColours = trackIds.map((id) => linear(root.track[id] ?? root.accent));
    const ground = root.ground;
    const groundColor = new THREE.Color().setRGB(ground.r / 255, ground.g / 255, ground.b / 255, THREE.SRGBColorSpace);
    this.renderer.setClearColor(groundColor);
    this.hdr = new HdrPipeline(groundColor);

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
    this.points.renderOrder = 2;
    this.scene.add(this.optics.group);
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
    const next = form && form.count <= this.capacity ? form : null;
    this.palette = next && paletteSource ? paletteOf(paletteSource) : this.basePalette;
    if (next && next !== this.form) {
      const track = trackIds.indexOf(paletteSource?.closest("[data-track]")?.getAttribute("data-track") as (typeof trackIds)[number]);
      this.borrow(next, track);
    }
    // Letting go needs nothing more: every particle keeps its own home in the nebula.
    this.form = next;
  }

  /**
   * Gives `form` its particles (the law: they come from somewhere you can
   * see). Asks the form where its slots will appear, picks the particles (its
   * track's cloud first, the nearest haze for shapes like a wall), and
   * reorders every per-particle array so they sit in the form's slots.
   */
  private borrow(form: FieldForm, track: number) {
    const n = this.capacity;
    this.free.fill(0, 0, form.count);
    form.write(this.frameFor(0, 0));
    const slotScreen = new Float32Array(2 * form.count);
    const at: [number, number, number] = [0, 0, 0];
    for (let k = 0; k < form.count; k++) {
      at[0] = this.target[3 * k];
      at[1] = this.target[3 * k + 1];
      at[2] = this.target[3 * k + 2];
      const s = project(this.rig, at);
      slotScreen[2 * k] = s.x;
      slotScreen[2 * k + 1] = s.y;
    }
    const particleScreen = new Float32Array(2 * n);
    const home = new Float32Array(3 * n);
    const { hx, hy, hz, cloud } = this.noise;
    for (let i = 0; i < n; i++) {
      at[0] = this.pos[3 * i];
      at[1] = this.pos[3 * i + 1];
      at[2] = this.pos[3 * i + 2];
      const s = project(this.rig, at);
      // A particle behind the eye has no place on screen; push it far out.
      particleScreen[2 * i] = s.scale > 0 ? s.x : 1e6;
      particleScreen[2 * i + 1] = s.scale > 0 ? s.y : 1e6;
      home[3 * i] = hx[i];
      home[3 * i + 1] = hy[i];
      home[3 * i + 2] = hz[i];
    }
    const perm = allocate({ count: form.count, capacity: n, source: form.source, slotScreen, particleScreen, home, cloud, track });

    const f3 = new Float32Array(3 * n);
    const f1 = new Float32Array(n);
    const u1 = new Uint8Array(n);
    for (const values of [this.pos, this.vel, this.colour]) permute(values, perm, 3, f3);
    for (const values of [this.size, this.alpha, this.noise.hx, this.noise.hy, this.noise.hz, this.noise.phase, this.noise.rate, this.noise.size, this.noise.glow, this.noise.tintAmount]) permute(values, perm, 1, f1);
    permute(this.noise.cloud, perm, 1, u1);
  }

  private frameFor(time: number, dt: number): FormFrame {
    return {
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
      free: this.free,
    };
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

  setProjectorMode(on: boolean): void {
    this.hdr.setProjectorMode(on);
    this.optics.setProjectorMode(on);
  }

  get projectorMode(): boolean {
    return this.hdr.projectorMode;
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
    this.hdr.dispose();
    this.optics.dispose();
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
    this.hdr.resize(this.width * dpr, this.height * dpr);
    this.optics.setViewport(this.width, this.height);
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
    const owned = this.owned;
    owned.fill(0);
    this.optics.beginFrame();
    if (form) {
      this.free.fill(0, 0, used);
      const formFrame = this.frameFor(time, dt);
      form.write(formFrame);
      form.writeOptics?.(this.optics, formFrame);
      for (let i = 0; i < used; i++) owned[i] = this.free[i] ? 0 : 1;
    }
    this.optics.commit();
    // The nebula draws back while a form shows, so the form reads first; nothing dims.
    const goal = form ? RECEDE : 0;
    this.recede = this.reduced ? goal : this.recede + (goal - this.recede) * (1 - Math.exp(-RECEDE_RATE * dt));
    writeNoise(this.noise, owned, this.capacity, this.width, this.height, time, this.reduced ? 0 : 1, this.target, this.sizeTarget, this.alphaTarget, this.recede);
    const { faint, ink } = this.basePalette;
    const { glow, cloud, tintAmount } = this.noise;
    for (let i = 0; i < this.capacity; i++) {
      if (owned[i]) continue;
      const g = glow[i];
      const o = i * 3;
      const t = cloud[i] === NO_CLOUD ? null : this.trackColours[cloud[i]];
      const k = t ? tintAmount[i] : 0;
      for (let c = 0; c < 3; c++) {
        const base = faint[c] + (ink[c] - faint[c]) * g;
        this.colourTarget[o + c] = t ? base + (t[c] - base) * k : base;
      }
    }
  }

  private frame = () => {
    this.timer.update();
    const dt = Math.min(0.1, this.timer.getDelta());
    const time = this.timer.getElapsed();

    // Spare the battery while only noise is on screen.
    this.sinceRender += dt;
    const settling = Math.abs((this.form ? RECEDE : 0) - this.recede) > 0.002;
    if (!this.form && !this.posing && !settling && this.sinceRender < 1 / IDLE_FPS) return;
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
      const zeta = this.form?.damping ?? ZETA;
      stepSprings(this.pos, this.vel, this.target, this.stiffness, n, step, { zeta });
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

    this.hdr.render(this.renderer, this.scene, this.camera);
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
      this.hdr.resize(this.width, this.height);
      this.points.material.uniforms.uDpr.value = 1;
    }
  }
}
