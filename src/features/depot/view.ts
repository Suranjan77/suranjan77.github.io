import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, HemisphereLight,
  InstancedBufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial, MeshLambertMaterial, OrthographicCamera, Scene, SphereGeometry, SRGBColorSpace,
  Vector3, WebGLRenderer,
} from "three";
import { floorAt, type Floor } from "./floor";
import { inHand, waiting, type Day, type Visit } from "./world";

const INK = "#1c1510", CARD = "#c8a56e", LOOKED = "#3f8a7b", HAND = "#b5442c", PAD = "#dccdab";
const PEOPLE: Record<Visit["kind"], string> = { collect: "#4a3d31", deliver: "#a8742b", courier: "#4d6796" };
const MOST_PEOPLE = 80;

/** The three sides of a box that this camera can see, darker as they turn away. */
function parcelShape(): BufferGeometry {
  const box = new BoxGeometry(0.86, 0.8, 0.86).toNonIndexed();
  const normal = box.getAttribute("normal"), keep: number[] = [];
  for (let i = 0; i < normal.count; i++) if (normal.getX(i) + normal.getY(i) + normal.getZ(i) > 0.5) keep.push(i);
  const shape = new BufferGeometry();
  const position = new Float32Array(keep.length * 3), uv = new Float32Array(keep.length * 2), shade = new Float32Array(keep.length * 3);
  keep.forEach((from, i) => {
    const y = normal.getY(from), x = normal.getX(from), tone = y > 0.5 ? 1 : x > 0.5 ? 0.62 : 0.8;
    position.set([box.getAttribute("position").getX(from), box.getAttribute("position").getY(from) + 0.4, box.getAttribute("position").getZ(from)], i * 3);
    uv.set([box.getAttribute("uv").getX(from), box.getAttribute("uv").getY(from)], i * 2);
    shade.set([tone, tone, tone], i * 3);
  });
  shape.setAttribute("position", new BufferAttribute(position, 3));
  shape.setAttribute("uv", new BufferAttribute(uv, 2));
  shape.setAttribute("color", new BufferAttribute(shade, 3));
  box.dispose();
  return shape;
}
/** An inked edge and a strip of tape. */
function parcelFace(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = "#ead9b8"; ctx.fillRect(26, 0, 12, 64);
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(1, 1, 62, 62);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Draws one depot at any step of its day. Nothing moves unless `show` is called. */
export class DepotView {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new OrthographicCamera(-1, 1, 1, -1, -5000, 5000);
  private shape = parcelShape();
  private face = parcelFace();
  private parcels: InstancedMesh | null = null;
  private pads: InstancedMesh | null = null;
  private bodies: InstancedMesh;
  private heads: InstancedMesh;
  private day: Day | null = null;
  private floor: Floor | null = null;
  private painted: number[] = [];
  private placed = -1;
  /** Whether each parcel that comes or goes is in the depot, as drawn. */
  private here = new Map<number, boolean>();
  /** Set when every parcel has to be sent to the graphics card again, not only the ones that changed. */
  private moved = true;
  private jobAt = -1;
  private lookedTo = -1;
  private person = 1;
  private t = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.renderer.setClearColor(0, 0);
    this.camera.position.set(1, 1.05, 1.25);
    this.camera.lookAt(0, 0, 0);
    this.camera.updateMatrixWorld();
    const sun = new DirectionalLight("#fff", 1.6);
    sun.position.set(-1, 3, 2);
    this.scene.add(sun, new HemisphereLight("#fff", "#cbb48c", 1.8));
    this.bodies = new InstancedMesh(new CylinderGeometry(0.2, 0.34, 0.95, 10), new MeshLambertMaterial(), MOST_PEOPLE);
    this.heads = new InstancedMesh(new SphereGeometry(0.23, 12, 8), new MeshLambertMaterial(), MOST_PEOPLE);
    for (const mesh of [this.bodies, this.heads]) { mesh.frustumCulled = false; this.scene.add(mesh); }
  }

  setDay(day: Day, floor?: Floor) {
    this.clear();
    this.day = day;
    this.floor = floor ?? floorAt(day, 0);
    const count = day.numbers.length;
    const map = count <= 1500 ? this.face : null;
    this.parcels = new InstancedMesh(this.shape, new MeshBasicMaterial({ vertexColors: true, map }), count);
    this.parcels.frustumCulled = false;
    for (let i = 0; i < count; i++) this.parcels.setColorAt(i, this.card(i));
    this.scene.add(this.parcels);
    const { pads } = this.floor;
    if (pads.length) {
      this.pads = new InstancedMesh(new BoxGeometry(1, 0.06, 1), new MeshBasicMaterial({ color: PAD }), pads.length);
      this.pads.frustumCulled = false;
      const m = new Matrix4();
      pads.forEach((p, i) => this.pads!.setMatrixAt(i, m.makeScale(p.w + 0.16, 1, p.d + 0.16).setPosition(p.x + p.w / 2, -0.04, p.z + p.d / 2)));
      this.scene.add(this.pads);
    }
    this.person = Math.max(1, (this.floor.width + this.floor.depth) / 26);
    this.place(0);
    this.resize();
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h || !this.floor) return;
    this.renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    this.renderer.setSize(w, h, false);
    // fit the floor, the tallest stack and the people in front of it
    const { width, depth, height } = this.floor, front = depth + this.person * (this.day!.visits.length ? 4.4 : 0.4);
    const box = [Infinity, -Infinity, Infinity, -Infinity], v = new Vector3();
    for (const x of [0, width]) for (const y of [0, height + this.person * 0.6]) for (const z of [0, front]) {
      v.set(x, y, z).applyMatrix4(this.camera.matrixWorldInverse);
      box[0] = Math.min(box[0], v.x); box[1] = Math.max(box[1], v.x); box[2] = Math.min(box[2], v.y); box[3] = Math.max(box[3], v.y);
    }
    const cx = (box[0] + box[1]) / 2, cy = (box[2] + box[3]) / 2;
    const half = 0.52 * Math.max((box[1] - box[0]) / w, (box[3] - box[2]) / h);
    this.camera.left = cx - half * w; this.camera.right = cx + half * w;
    this.camera.bottom = cy - half * h; this.camera.top = cy + half * h;
    this.camera.updateProjectionMatrix();
    this.show(this.t);
  }

  /** Where a parcel is on the canvas, in CSS pixels. */
  project(x: number, y: number, z: number): { x: number; y: number } {
    const v = new Vector3(x, y, z).project(this.camera);
    return { x: ((v.x + 1) / 2) * this.canvas.clientWidth, y: ((1 - v.y) / 2) * this.canvas.clientHeight };
  }

  show(t: number) {
    const { day, parcels, floor } = this;
    if (!day || !parcels || !floor) return;
    this.t = t;
    const delivered = day.visits.filter((v) => v.kind === "deliver" && v.ends <= t).length;
    if (day.method === "order" && delivered !== this.placed) this.place(t);
    // parcels that come or go
    const at = this.floor!.at, m = new Matrix4();
    for (const v of day.visits) if (v.kind !== "courier") {
      const here = v.kind === "deliver" ? v.ends <= t : v.ends > t, p = v.first;
      if (this.here.get(p) === here) continue;
      this.here.set(p, here);
      parcels.setMatrixAt(p, here ? m.makeTranslation(at[p * 3], at[p * 3 + 1], at[p * 3 + 2]) : m.makeScale(0, 0, 0));
      if (!this.moved) sent(parcels.instanceMatrix, p);
    }
    // what the clerk has looked at for this visitor: only what is new since the last picture
    const job = inHand(day, t), until = Math.min(t, day.looks.length - 1);
    if (!job || job.starts !== this.jobAt || until < this.lookedTo) {
      for (const p of this.painted) this.colour(p, this.card(p));
      this.painted = [];
      this.jobAt = job ? job.starts : -1;
      this.lookedTo = this.jobAt - 1;
    } else if (this.painted.length) this.colour(this.painted.at(-1)!, paint.set(LOOKED));
    let hand = this.painted.at(-1) ?? -1;
    if (job) for (let s = this.lookedTo + 1; s <= until; s++) if (day.looks[s]) {
      hand = day.looks[s] - 1;
      this.colour(hand, paint.set(LOOKED));
      this.painted.push(hand);
    }
    if (job) this.lookedTo = until;
    if (hand >= 0) this.colour(hand, paint.set(HAND));
    this.people(waiting(day, t), job, hand);
    this.render();
  }

  /** Marks parcels by hand, for the first activity. */
  mark(looked: number[], found: number) {
    if (!this.parcels) return;
    for (const p of this.painted) this.colour(p, this.card(p));
    this.painted = [...looked];
    for (const p of looked) this.colour(p, paint.set(p === found ? HAND : LOOKED));
    this.render();
  }

  dispose() {
    this.clear();
    this.shape.dispose(); this.face.dispose();
    for (const mesh of [this.bodies, this.heads]) { mesh.geometry.dispose(); (mesh.material as MeshLambertMaterial).dispose(); mesh.dispose(); }
    this.renderer.dispose();
  }

  private render() {
    this.renderer.render(this.scene, this.camera);
    this.moved = false;
  }
  private card(i: number): Color {
    return paint.set(CARD).multiplyScalar(0.94 + ((i * 7919) % 13) / 100);
  }
  private colour(i: number, colour: Color) {
    this.parcels!.setColorAt(i, colour);
    sent(this.parcels!.instanceColor!, i);
  }
  private place(t: number) {
    const { day, parcels } = this;
    if (!day || !parcels) return;
    if (day.method === "order") {
      this.floor = floorAt(day, t);
      this.placed = day.visits.filter((v) => v.kind === "deliver" && v.ends <= t).length;
    }
    const { at } = this.floor!, all = parcels.instanceMatrix.array as Float32Array;
    for (let i = 0; i < parcels.count; i++) {
      const o = i * 16;
      all[o] = all[o + 5] = all[o + 10] = all[o + 15] = 1;
      all[o + 12] = at[i * 3]; all[o + 13] = at[i * 3 + 1]; all[o + 14] = at[i * 3 + 2];
    }
    parcels.instanceMatrix.clearUpdateRanges();
    parcels.instanceMatrix.needsUpdate = true;
    this.moved = true;
    this.here.clear();
  }
  private people(queue: Visit[], job: Visit | undefined, hand: number) {
    const { width, depth, at } = this.floor!, size = this.person, m = new Matrix4();
    let n = 0;
    const stand = (x: number, y: number, z: number, scale: number, colour: string) => {
      this.bodies.setMatrixAt(n, m.makeScale(scale, scale, scale).setPosition(x, y + scale * 0.48, z));
      this.heads.setMatrixAt(n, m.makeScale(scale, scale, scale).setPosition(x, y + scale * 1.12, z));
      this.bodies.setColorAt(n, paint.set(colour));
      this.heads.setColorAt(n++, paint.set("#e6c8a0"));
    };
    if (hand >= 0) stand(at[hand * 3], at[hand * 3 + 1] + 0.8, at[hand * 3 + 2], size * 1.15, HAND);
    if (job) stand(size * 0.6, 0, depth + size * 0.9, size, PEOPLE[job.kind]);
    const across = Math.max(6, Math.floor(width / (size * 0.78)));
    queue.slice(0, MOST_PEOPLE - 2).forEach((v, i) =>
      stand((0.6 + (i % across) * 0.78) * size, 0, depth + (1.9 + Math.floor(i / across) * 0.8) * size, size * 0.92, PEOPLE[v.kind]));
    for (const mesh of [this.bodies, this.heads]) {
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }
  private clear() {
    for (const mesh of [this.parcels, this.pads]) if (mesh) {
      this.scene.remove(mesh);
      if (mesh === this.pads) mesh.geometry.dispose();
      (mesh.material as MeshBasicMaterial).dispose();
      mesh.dispose();
    }
    this.parcels = this.pads = null;
    this.painted = [];
    this.here.clear();
    this.jobAt = this.lookedTo = this.placed = -1;
    this.t = 0;
  }
}
const paint = new Color();
/** Sends one parcel's numbers to the graphics card, not all of them. */
function sent(attribute: InstancedBufferAttribute, i: number) {
  attribute.addUpdateRange(i * attribute.itemSize, attribute.itemSize);
  attribute.needsUpdate = true;
}
