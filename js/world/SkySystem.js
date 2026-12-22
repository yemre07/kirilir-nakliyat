// Gökyüzü kubbesi: renk geçişi, güneş, yıldızlar + şehir silüeti ve bulutlar.
import * as THREE from 'three';
import { Tex, rng } from './TextureFactory.js';

export class SkySystem {
  constructor(scene) {
    this.group = new THREE.Group(); scene.add(this.group);
    this.u = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, stars: { value: 0 }, sun: { value: 0 }, t: { value: 0 } };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(260, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 top,mid,low; uniform float stars,sun,t;
        float h(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
        void main(){ vec3 n=normalize(d); float y=n.y; vec3 c=mix(low,mid,smoothstep(-.02,.28,y)); c=mix(c,top,smoothstep(.2,.75,y)); c=mix(c,low*.55,smoothstep(.0,-.25,y));
          vec3 s=normalize(vec3(-.34,.12,-1.)); float a=max(0.,dot(n,s)); c+=sun*(vec3(1.,.62,.3)*pow(a,24.)*.75+vec3(1.,.86,.6)*smoothstep(.9965,.9975,a)*2.2);
          vec3 q=floor(n*150.); float k=h(q); c+=stars*step(.9965,k)*smoothstep(.12,.5,y)*(.5+.5*sin(t*2.+k*900.))*vec3(.9,.95,1.);
          gl_FragColor=vec4(c,1.); }` }));
    this.dome.renderOrder = -10; this.dome.frustumCulled = false; this.group.add(this.dome);
    // Silüet: pencereleri yanan gökdelenler
    this.city = new THREE.Group(); const r = rng(42), geo = new THREE.BoxGeometry(1, 1, 1), mats = ['#2a1a4e', '#4a2a68', '#7a3f74'].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .9, fog: false, emissive: '#ffffff', emissiveMap: Tex.city(), emissiveIntensity: .7 }));
    const o = new THREE.Object3D(); mats.forEach((m, k) => {
      const inst = new THREE.InstancedMesh(geo, m, 46); for (let i = 0; i < 46; i++) { const ring = 66 + k * 30, a = r() * 6.283, h = 16 + r() * (24 + k * 16), w = 6 + r() * 7; o.position.set(Math.cos(a) * (ring + r() * 14), h / 2 - 26, Math.sin(a) * (ring + r() * 14)); o.scale.set(w, h, w); o.rotation.y = r() * .6; o.updateMatrix(); inst.setMatrixAt(i, o.matrix); } inst.frustumCulled = false; this.city.add(inst);
    });
    this.clouds = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.glow(), color: i % 2 ? '#ffb48a' : '#ff8fa8', transparent: true, opacity: .3, depthWrite: false, fog: false })); const a = r() * 6.28; s.position.set(Math.cos(a) * 170, 26 + r() * 46, Math.sin(a) * 170); s.scale.set(70 + r() * 60, 9 + r() * 9, 1); this.city.add(s); this.clouds.push(s); }
    this.group.add(this.city); this.a = null; this.b = null; this.k = 1;
  }
  set(theme, instant = true) { const s = theme.sky; this.target = s; this.city.visible = !!s.city; if (instant) this._apply(1); }
  _apply(k) { const s = this.target; if (!s) return; for (const n of ['top', 'mid', 'low']) this.u[n].value.lerp(_c.set(s[n]), k); this.u.stars.value += (s.stars - this.u.stars.value) * k; this.u.sun.value += (s.sun - this.u.sun.value) * k; }
  update(dt, pos) { this.u.t.value += dt; this._apply(1 - Math.exp(-2 * dt)); this.group.position.set(pos.x * .9, 0, pos.z); for (const c of this.clouds) c.position.applyAxisAngle(_y, dt * .004); }
}
const _c = new THREE.Color(), _y = new THREE.Vector3(0, 1, 0);
