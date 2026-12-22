// WebGL çizici, bloom + ACES + ekran efektleri ve kurye yüz kamerası (resim içinde resim).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const ScreenFX = {
  uniforms: { tDiffuse: { value: null }, flash: { value: new THREE.Color(0, 0, 0) }, vig: { value: .32 }, blur: { value: 0 }, tension: { value: 0 }, t: { value: 0 } },
  vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 u; uniform sampler2D tDiffuse; uniform vec3 flash; uniform float vig,blur,tension,t;
    void main(){ vec2 c=u-.5; float r=length(c*vec2(1.15,1.)); vec4 k=texture2D(tDiffuse,u);
      float b=blur*smoothstep(.22,.75,r); if(b>.001){ vec3 s=k.rgb; for(int i=1;i<7;i++) s+=texture2D(tDiffuse,u-c*b*float(i)*.016).rgb; k.rgb=s/7.; }
      float ca=tension*.0035*smoothstep(.2,.7,r); if(ca>.0001){ k.r=texture2D(tDiffuse,u+c*ca*2.).r; k.b=texture2D(tDiffuse,u-c*ca*2.).b; }
      float e=smoothstep(.36,.82,r); k.rgb*=1.-vig*e; k.rgb+=flash*smoothstep(.28,.78,r); k.rgb=mix(k.rgb,vec3(.75,.05,.04),tension*e*(.16+.1*sin(t*9.)));
      gl_FragColor=vec4(k.rgb,1.); }`,
};
export class RenderPipeline {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(52, 1, .1, 420);
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.composer = new EffectComposer(r, rt); this.composer.addPass(new RenderPass(this.scene, this.camera)); this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .3, .5, 1.05); this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass()); this.fx = new ShaderPass(ScreenFX); this.composer.addPass(this.fx);
    this.faceCam = new THREE.PerspectiveCamera(30, 1, .1, 20); this.faceCam.layers.set(1); this.face = null; this.dpr = 1; this.flash = new THREE.Color(0, 0, 0); this.blur = 0; this.tension = 0; this.faceBg = new THREE.Color('#ffb703'); this.onResize = null;
    addEventListener('resize', () => this.resize()); this.resize();
  }
  applyTier(t) { this.dpr = t.dpr; this.bloom.enabled = t.bloom; this.resize(); }
  resize() { const w = innerWidth, h = innerHeight, d = Math.min(this.dpr, Math.max(1, devicePixelRatio) * (this.dpr > 1 ? 1 : this.dpr)); this.renderer.setPixelRatio(d); this.renderer.setSize(w, h, false); this.composer.setPixelRatio(d); this.composer.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.onResize?.(h * d); }
  setFlash(c, k = 1) { this.flash.set(c).multiplyScalar(k); }
  render(dt, t) {
    const u = this.fx.uniforms, r = this.renderer; r.info.reset(); this.flash.multiplyScalar(Math.exp(-4.2 * dt)); u.flash.value.copy(this.flash); u.blur.value += (this.blur - u.blur.value) * (1 - Math.exp(-6 * dt)); u.tension.value += (this.tension - u.tension.value) * (1 - Math.exp(-6 * dt)); u.t.value = t;
    this.composer.render(dt); this.stats = { calls: r.info.render.calls, tris: r.info.render.triangles };
    if (this.face?.visible) this._face();
  }
  // face: { visible, rect: DOMRect, head: Vector3, yaw }
  _face() {
    const r = this.renderer, f = this.face, b = f.rect, c = this.faceCam, s = this.scene; if (!b.width) return;
    const d = 2.35; c.position.set(f.head.x + Math.sin(f.yaw) * d, f.head.y - .12, f.head.z + Math.cos(f.yaw) * d); c.lookAt(f.head.x, f.head.y + .06, f.head.z); c.aspect = b.width / b.height; c.updateProjectionMatrix();
    const fog = s.fog, au = r.shadowMap.autoUpdate; s.fog = null; r.shadowMap.autoUpdate = false; r.setRenderTarget(null); const y = innerHeight - b.bottom; r.setViewport(b.left, y, b.width, b.height); r.setScissor(b.left, y, b.width, b.height); r.setScissorTest(true); r.setClearColor(this.faceBg, 1); r.clear(); const ac = r.autoClear; r.autoClear = false; r.render(s, c); r.autoClear = ac; r.setScissorTest(false); r.setViewport(0, 0, innerWidth, innerHeight); r.setClearColor(0, 1); s.fog = fog; r.shadowMap.autoUpdate = au;
  }
}
