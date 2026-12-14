import { createBurin, THREE } from "@/viz/plate/burin3d.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { MAX_TURN_DEG, det3, mv3, type Mat3, type Vec3 } from "./model";

export const BLOCK_CAM = {
  elev: 0.4,
  fov: 24,
  baseYaw: -0.52,
  washAlpha: 0.42,
} as const;

export interface BlockPose {
  readonly yaw: number;
  readonly offset: readonly [number, number, number];
  readonly distance: number;
  readonly target: readonly [number, number, number];
  readonly inverted: boolean;
  readonly det: number;
}

export interface BlockRig {
  update(A: Mat3, turnDeg: number, rect: readonly [number, number, number, number]): void;
  render(): void;
  dispose(): void;
}

const CORNERS: readonly Vec3[] = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [1, 1, 0],
  [0, 0, 1],
  [1, 0, 1],
  [0, 1, 1],
  [1, 1, 1],
];

const SHADOW_K: readonly [number, number, number] = [0.705, -1, -0.385];

const FIELDS = `vec3 fields(vec3 p, vec2 uv){
  vec3 q=abs(p-0.5); float u,v;
  if(q.x>=q.y && q.x>=q.z){ u=p.y; v=p.z; } else if(q.y>=q.z){ u=p.z; v=p.x; } else { u=p.x; v=p.y; }
  return vec3(u, 0.5*u+0.866*v, -0.5*u+0.866*v) / uPeriod;
}`;

const TONE = "float toneAdd(vec3 p, vec2 uv){ return 0.16*(1.0-p.y) - 0.04; }";

export function computeBlockPose(A: Mat3, turnDeg: number, viewAspect: number): BlockPose {
  const clampedDeg = Math.max(-MAX_TURN_DEG, Math.min(MAX_TURN_DEG, turnDeg));
  const yaw = BLOCK_CAM.baseYaw + (clampedDeg * Math.PI) / 180;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cen = mv3(A, [0.5, 0.5, 0.5]);

  let minY = Infinity;
  for (const c of CORNERS) {
    minY = Math.min(minY, mv3(A, c)[1]);
  }
  const offset: readonly [number, number, number] = [-cen[0], -minY, -cen[2]];

  const pts: [number, number, number][] = [];
  for (const c of CORNERS) {
    const w = mv3(A, c);
    const lx = w[0] + offset[0];
    const ly = w[1] + offset[1];
    const lz = w[2] + offset[2];
    const x = lx * cy + lz * sy;
    const z = -lx * sy + lz * cy;
    pts.push([x, ly, z], [x + ly * SHADOW_K[0], 0, z + ly * SHADOW_K[2]]);
  }

  let minX = Infinity,
    minPy = Infinity,
    minZ = Infinity;
  let maxX = -Infinity,
    maxPy = -Infinity,
    maxZ = -Infinity;
  for (const [x, y, z] of pts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minPy) minPy = y;
    if (y > maxPy) maxPy = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  const target: readonly [number, number, number] = [
    (minX + maxX) / 2,
    (minPy + maxPy) / 2,
    (minZ + maxZ) / 2,
  ];

  const ce = Math.cos(BLOCK_CAM.elev);
  const se = Math.sin(BLOCK_CAM.elev);
  let hw = 0;
  let hh = 0;
  let hd = 0;
  for (const [vx, vy, vz] of pts) {
    const x = vx - target[0];
    const y = vy - target[1];
    const z = vz - target[2];
    hw = Math.max(hw, Math.abs(x));
    hh = Math.max(hh, Math.abs(y * ce - z * se));
    hd = Math.max(hd, Math.abs(y * se + z * ce));
  }

  const extra = 0.86;
  const th = Math.tan((BLOCK_CAM.fov * Math.PI) / 360);
  const aspect = Math.max(0.2, viewAspect);
  const distance = Math.max(hh / (extra * th), hw / (extra * th * aspect)) + hd;
  const det = det3(A);

  return {
    yaw,
    offset,
    distance,
    target,
    inverted: det < 0,
    det,
  };
}

export function createBlockRig(
  sheet: unknown,
  viewRect: readonly [number, number, number, number],
): BlockRig | null {
  try {
    const burin = createBurin(sheet);
    const { scene } = burin;

    const cam = new THREE.PerspectiveCamera(BLOCK_CAM.fov, viewRect[2] / viewRect[3], 0.5, 60);
    const view = burin.view(cam, [...viewRect]);

    const common = {
      glsl: FIELDS,
      toneGLSL: TONE,
      period: [0.05, 0.05, 0.062],
      wash: PIGMENT["linear-algebra"],
      washAlpha: 0,
      thr: [0.0, 0.5, 0.8],
      wMax: 1.8,
      wMin: 0.5,
      minSpacing: 5,
      tone: { bias: 0.0, gain: 0.82 },
      seed: 3,
    };
    const matOut = burin.material({ ...common, side: THREE.FrontSide });
    const matIn = burin.material({
      ...common,
      washAlpha: BLOCK_CAM.washAlpha,
      tone: { bias: -0.26, gain: 0.82 },
      side: THREE.BackSide,
      flipFacing: true,
    });

    const geo = new THREE.BoxGeometry(1, 1, 1);
    geo.translate(0.5, 0.5, 0.5);
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(geo, matOut);
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
    scene.add(group);

    burin.shadow({ center: [0, 1, 0], radius: 3.6, res: 2048 });
    const catcherMesh = burin.catcher(3.2, 0, { period: 0.05, wMax: 1.9, shadowGain: 0.68 });
    catcherMesh.material.uniforms.uThr.value.set(0.04, 0.5, 0.9);
    burin.edges.width = 1.5;

    const m4 = new THREE.Matrix4();
    const ce = Math.cos(BLOCK_CAM.elev);
    const se = Math.sin(BLOCK_CAM.elev);

    return {
      update(A: Mat3, turnDeg: number, rect: readonly [number, number, number, number]) {
        view.rect = [...rect];
        const pose = computeBlockPose(A, turnDeg, rect[2] / rect[3]);

        mesh.material = pose.inverted ? matIn : matOut;
        matIn.uniforms.uWashA.value = pose.inverted ? BLOCK_CAM.washAlpha : 0;
        matOut.uniforms.uWashA.value = 0;

        group.rotation.y = pose.yaw;
        m4.set(
          A[0], A[1], A[2], pose.offset[0],
          A[3], A[4], A[5], pose.offset[1],
          A[6], A[7], A[8], pose.offset[2],
          0, 0, 0, 1,
        );
        mesh.matrix.copy(m4);
        mesh.matrixWorldNeedsUpdate = true;
        group.updateMatrixWorld(true);

        const [tx, ty, tz] = pose.target;
        cam.position.set(tx, ty + pose.distance * se, tz + pose.distance * ce);
        cam.lookAt(tx, ty, tz);
        cam.updateMatrixWorld();
      },
      render() {
        burin.render();
      },
      dispose() {
        geo.dispose();
        matOut.dispose();
        matIn.dispose();
        burin.dispose();
      },
    };
  } catch {
    return null;
  }
}
