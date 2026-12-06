/**
 * Linear-light HDR pipeline for the field engine:
 * 1. Scene renders into a HalfFloatType linear RGB target (cleared to 0).
 * 2. High-flux excess (> threshold) is downsampled & blurred into a soft
 *    hue-preserving glare skirt so caustics and squeezed foci genuinely blaze.
 * 3. Final fullscreen pass applies hue-preserving max-norm tone mapping:
 *      M = max(R, G, B),  L = 1 - exp(-M * exposure),  out = (C / M) * L
 *    so a single dense colour stays pure at its own hue, while complementary
 *    colours sum to R ≈ G ≈ B and emerge as clean pearl white.
 *    The background ground colour is added after tone mapping, followed by a
 *    single sRGB output encoding.
 */
import * as THREE from "three";

const quadVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const glareExtractFragment = /* glsl */ `
  uniform sampler2D tScene;
  uniform float uThreshold;
  varying vec2 vUv;
  void main() {
    vec3 c = texture2D(tScene, vUv).rgb;
    float m = max(max(c.r, c.g), c.b);
    float excess = max(0.0, m - uThreshold);
    // Preserve hue ratio in the glare skirt too.
    vec3 outCol = m > 1e-5 ? (c / m) * excess : vec3(0.0);
    gl_FragColor = vec4(outCol, 1.0);
  }
`;

const blurFragment = /* glsl */ `
  uniform sampler2D tInput;
  uniform vec2 uStep;
  varying vec2 vUv;
  void main() {
    vec3 sum = texture2D(tInput, vUv).rgb * 0.227027;
    sum += texture2D(tInput, vUv + uStep * 1.384615).rgb * 0.316216;
    sum += texture2D(tInput, vUv - uStep * 1.384615).rgb * 0.316216;
    sum += texture2D(tInput, vUv + uStep * 3.230769).rgb * 0.070270;
    sum += texture2D(tInput, vUv - uStep * 3.230769).rgb * 0.070270;
    gl_FragColor = vec4(sum, 1.0);
  }
`;

const compositeFragment = /* glsl */ `
  uniform sampler2D tScene;
  uniform sampler2D tGlare;
  uniform vec3 uGround;
  uniform float uExposure;
  uniform float uGlareStrength;
  varying vec2 vUv;

  void main() {
    vec3 hdr = texture2D(tScene, vUv).rgb;
    vec3 glare = texture2D(tGlare, vUv).rgb;
    vec3 c = hdr + glare * uGlareStrength;

    // Hue-preserving max-norm tone mapping: single dense hues never clip to white.
    float m = max(max(c.r, c.g), c.b);
    float l = 1.0 - exp(-m * uExposure);
    vec3 mapped = m > 1e-5 ? (c / m) * l : vec3(0.0);

    // Slight luminance lift when channels are balanced (complementary white mix)
    // so moderate-density uncertainty reads as pearl white, distinct from slate haze.
    float mn = min(min(c.r, c.g), c.b);
    float balance = m > 1e-5 ? mn / m : 0.0;
    mapped *= 1.0 + 0.16 * balance * balance;

    vec3 finalLinear = clamp(uGround + mapped, 0.0, 1.0);
    gl_FragColor = vec4(finalLinear, 1.0);
    #include <colorspace_fragment>
  }
`;

export class HdrPipeline {
  readonly sceneTarget: THREE.WebGLRenderTarget;
  private glareA: THREE.WebGLRenderTarget;
  private glareB: THREE.WebGLRenderTarget;
  private quadGeo: THREE.PlaneGeometry;
  private ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  private extractMat: THREE.ShaderMaterial;
  private blurMat: THREE.ShaderMaterial;
  private compositeMat: THREE.ShaderMaterial;

  private extractScene = new THREE.Scene();
  private blurScene = new THREE.Scene();
  private compositeScene = new THREE.Scene();

  private glareW = 1;
  private glareH = 1;
  private projector = false;

  constructor(groundLinear: THREE.Color) {
    const opts: THREE.RenderTargetOptions = {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
      generateMipmaps: false,
    };
    this.sceneTarget = new THREE.WebGLRenderTarget(1, 1, opts);
    this.glareA = new THREE.WebGLRenderTarget(1, 1, opts);
    this.glareB = new THREE.WebGLRenderTarget(1, 1, opts);

    this.quadGeo = new THREE.PlaneGeometry(2, 2);

    this.extractMat = new THREE.ShaderMaterial({
      vertexShader: quadVertex,
      fragmentShader: glareExtractFragment,
      uniforms: {
        tScene: { value: this.sceneTarget.texture },
        uThreshold: { value: 1.35 },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.blurMat = new THREE.ShaderMaterial({
      vertexShader: quadVertex,
      fragmentShader: blurFragment,
      uniforms: {
        tInput: { value: null },
        uStep: { value: new THREE.Vector2(1, 0) },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.compositeMat = new THREE.ShaderMaterial({
      vertexShader: quadVertex,
      fragmentShader: compositeFragment,
      uniforms: {
        tScene: { value: this.sceneTarget.texture },
        tGlare: { value: this.glareA.texture },
        uGround: { value: groundLinear.clone() },
        uExposure: { value: 1.05 },
        uGlareStrength: { value: 0.42 },
      },
      depthTest: false,
      depthWrite: false,
    });

    this.extractScene.add(new THREE.Mesh(this.quadGeo, this.extractMat));
    this.blurScene.add(new THREE.Mesh(this.quadGeo, this.blurMat));
    this.compositeScene.add(new THREE.Mesh(this.quadGeo, this.compositeMat));
  }

  setProjectorMode(on: boolean): void {
    this.projector = on;
    this.compositeMat.uniforms.uExposure.value = on ? 1.55 : 1.05;
    this.compositeMat.uniforms.uGlareStrength.value = on ? 0.55 : 0.42;
  }

  get projectorMode(): boolean {
    return this.projector;
  }

  resize(pixelWidth: number, pixelHeight: number): void {
    const w = Math.max(1, Math.round(pixelWidth));
    const h = Math.max(1, Math.round(pixelHeight));
    this.sceneTarget.setSize(w, h);
    this.glareW = Math.max(1, Math.round(w / 4));
    this.glareH = Math.max(1, Math.round(h / 4));
    this.glareA.setSize(this.glareW, this.glareH);
    this.glareB.setSize(this.glareW, this.glareH);
  }

  /**
   * Renders `scene` through `camera` into the linear HDR target, computes the
   * glare skirt, and composites to the default framebuffer with max-norm tone
   * mapping and sRGB output.
   */
  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): void {
    renderer.setRenderTarget(this.sceneTarget);
    renderer.setClearColor(0x000000, 0);
    renderer.clear(true, false, false);
    renderer.render(scene, camera);

    // 1. Extract high-flux excess into quarter-res glareA.
    renderer.setRenderTarget(this.glareA);
    renderer.render(this.extractScene, this.ortho);

    // 2. Separable 9-tap Gaussian blur (two passes for a smooth observatory halo).
    for (let pass = 0; pass < 2; pass++) {
      const spread = pass === 0 ? 1.0 : 2.0;
      this.blurMat.uniforms.tInput.value = this.glareA.texture;
      this.blurMat.uniforms.uStep.value.set(spread / this.glareW, 0);
      renderer.setRenderTarget(this.glareB);
      renderer.render(this.blurScene, this.ortho);

      this.blurMat.uniforms.tInput.value = this.glareB.texture;
      this.blurMat.uniforms.uStep.value.set(0, spread / this.glareH);
      renderer.setRenderTarget(this.glareA);
      renderer.render(this.blurScene, this.ortho);
    }

    // 3. Hue-preserving max-norm tone map + sRGB output to canvas.
    renderer.setRenderTarget(null);
    renderer.render(this.compositeScene, this.ortho);
  }

  dispose(): void {
    this.sceneTarget.dispose();
    this.glareA.dispose();
    this.glareB.dispose();
    this.quadGeo.dispose();
    this.extractMat.dispose();
    this.blurMat.dispose();
    this.compositeMat.dispose();
  }
}
