// Işıklandırma, sis, yansıma haritası ve havadaki toz. Nokta ışık sayısı sabittir (shader yeniden derlenmesin).
import * as THREE from 'three';
import { SkySystem } from './SkySystem.js';
import { Tex } from './TextureFactory.js';

const POINTS = 4;
export class Environment {
  constructor(scene, renderer) {
    this.scene = scene; this.renderer = renderer; this.sky = new SkySystem(scene); this.envs = {}; this.pm = new THREE.PMREMGenerator(renderer);
    scene.fog = new THREE.Fog('#000', 20, 70);
    this.hemi = new THREE.HemisphereLight('#fff', '#444', 1); this.sun = new THREE.DirectionalLight('#fff', 2);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); const c = this.sun.shadow.camera; c.left = -13; c.right = 13; c.top = 15; c.bottom = -15; c.near = 1; c.far = 48; this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .035; this.sun.shadow.radius = 5;
    this.rim = new THREE.DirectionalLight('#fff', .8); // arkadan kontur ışığı
    this.points = Array.from({ length: POINTS }, () => { const p = new THREE.PointLight('#fff', 0, 13, 1.7); scene.add(p); return p; });
    scene.add(this.hemi, this.sun, this.sun.target, this.rim, this.rim.target); [this.hemi, this.sun, this.rim, ...this.points].forEach(l => l.layers.enable(1));
    // Havada süzülen toz/ışık zerreleri
    const n = 130, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - .5) * 16; p[i * 3 + 1] = Math.random() * 7; p[i * 3 + 2] = (Math.random() - .5) * 34; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.dust = new THREE.Points(g, new THREE.PointsMaterial({ map: Tex.glow(), size: .1, transparent: true, opacity: .6, depthWrite: false, blending: THREE.AdditiveBlending })); this.dust.frustumCulled = false; scene.add(this.dust); this.dp = p;
    this.anchors = []; this.t = 0;
  }
  _env(theme) {
    if (this.envs[theme.id]) return this.envs[theme.id];
    const s = new THREE.Scene(), [a, b, c] = theme.env, add = (w, h, col, k, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .2), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: { value: new THREE.Color(a) }, b: { value: new THREE.Color(b) } }, vertexShader: 'varying float y; void main(){ y=normalize(position).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float y; uniform vec3 a,b; void main(){ gl_FragColor=vec4(mix(b*.5,a*.75,smoothstep(-.4,.7,y)),1.); }' })));
    add(9, 3, c, 6, 0, 11, 5); add(4, 7, c, 3.4, -11, 4, 4); add(4, 7, a, 3.4, 11, 4, -3); add(10, 2, a, 2.6, 0, 5, -12); for (let i = 0; i < 5; i++) add(.8, .8, c, 14, Math.cos(i * 1.25) * 9, 6 + i, Math.sin(i * 1.25) * 9);
    const t = this.pm.fromScene(s, .03).texture; s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return (this.envs[theme.id] = t);
  }
  set(theme, instant = true) {
    this.theme = theme; this.sky.set(theme, instant); this.scene.environment = this._env(theme); this.scene.environmentIntensity = .62;
    this.dirOff = new THREE.Vector3(...theme.dir[2]); if (instant) this._lerp(1); this.dust.material.color.set(theme.dust);
  }
  _lerp(k) {
    const t = this.theme, f = this.scene.fog; f.color.lerp(_c.set(t.fog[0]), k); f.near += (t.fog[1] - f.near) * k; f.far += (t.fog[2] - f.far) * k;
    this.hemi.color.lerp(_c.set(t.hemi[0]), k); this.hemi.groundColor.lerp(_c.set(t.hemi[1]), k); this.hemi.intensity += (t.hemi[2] - this.hemi.intensity) * k;
    this.sun.color.lerp(_c.set(t.dir[0]), k); this.sun.intensity += (t.dir[1] - this.sun.intensity) * k; this.off = (this.off || this.dirOff.clone()).lerp(this.dirOff, k); this.rim.color.lerp(_c.set(t.accent), k); this.renderer.toneMappingExposure += (t.exposure - this.renderer.toneMappingExposure) * k;
  }
  update(dt, pos) {
    if (!this.theme) return; this.t += dt; this._lerp(1 - Math.exp(-2 * dt)); this.sky.update(dt, pos);
    const s = this.sun, q = .5, x = Math.round(pos.x / q) * q, z = Math.round((pos.z - 4) / q) * q; s.target.position.set(x, 0, z); s.position.set(x + this.off.x * 1.4, this.off.y * 1.4, z + this.off.z * 1.4); this.rim.position.set(pos.x - this.off.x, 6, pos.z - 9); this.rim.target.position.set(pos.x, 1.4, pos.z);
    // En yakın ışık kaynaklarını sabit sayıdaki nokta ışığa ata
    const list = this.anchors.map(a => [Math.abs(a.z - pos.z + 2.5) + Math.abs(a.x - pos.x) * .15, a]).sort((a, b) => a[0] - b[0]).slice(0, POINTS).map(e => e[1]);
    for (const p of this.points) if (p.userData.a && !list.includes(p.userData.a)) { p.intensity *= Math.exp(-9 * dt); if (p.intensity < .15) p.userData.a = null; }
    for (const a of list) { let p = this.points.find(p => p.userData.a === a); if (!p) { p = this.points.find(p => !p.userData.a); if (!p) continue; p.userData.a = a; p.position.set(a.x, a.y, a.z); p.color.set(a.color); p.intensity = 0; } const k = a.fn ? a.fn(this.t, p) : 1; p.intensity += (a.i * this.theme.points * 9 * k - p.intensity) * (1 - Math.exp(-7 * dt)); }
    const d = this.dp; for (let i = 0; i < d.length; i += 3) { d[i] += Math.sin(this.t * .4 + i) * .1 * dt; d[i + 1] += .09 * dt; if (d[i + 1] > 7) d[i + 1] = 0; } this.dust.geometry.attributes.position.needsUpdate = true; this.dust.position.z = Math.round(pos.z / 6) * 6 - 6;
  }
  setShadow(size) { const m = this.sun.shadow; if (m.mapSize.x === size) return; m.mapSize.set(size, size); m.map?.dispose(); m.map = null; }
}
const _c = new THREE.Color();
