// Yazı tipleri, fizik motoru ve menü görselleri: hepsi yerelden yüklenir veya çalışma anında üretilir.
import * as THREE from 'three';
import { initPhysics } from '../engine/PhysicsWorld.js';
import { buildDiorama } from '../world/LevelBuilder.js';
import { createItem } from '../entities/FragileItems.js';
import { THEMES, THEME_KEYS } from '../data/levels.js';
import { ITEM_KEYS } from '../data/items.js';
import { disposeTree } from '../world/Kit.js';

export class AssetManager {
  constructor(pipe) { this.pipe = pipe; this.cards = {}; }
  async load(progress, env) {
    const tick = () => new Promise(r => setTimeout(r, 0));
    progress(.05, 'Bıyık taranıyor…'); await Promise.all(['84px "Paytone One"', '600 20px "Baloo 2"', '800 20px "Baloo 2"', '700 16px "Courier Prime"'].map(f => document.fonts.load(f, 'ŞĞİığş₺A').catch(() => { })));
    progress(.2, 'Yerçekimi kuruluyor…'); await initPhysics(); progress(.45, 'Cam eşyalar paketleniyor…'); await tick();
    for (const k of ITEM_KEYS) createItem(k); progress(.6, 'Kedi uyandırılıyor…'); await tick();
    for (let i = 0; i < THEME_KEYS.length; i++) { this._card(THEMES[THEME_KEYS[i]], env); progress(.6 + (i + 1) * .09, ['Halı seriliyor…', 'Güneş batırılıyor…', 'Robotlar parlatılıyor…', 'Konfeti dolduruluyor…'][i]); await tick(); }
  }
  // Bölüm kartı için küçük 3B diorama resmi
  _card(theme, env) {
    const r = this.pipe.renderer, sc = new THREE.Scene(), g = buildDiorama(theme), W = 640, H = 400; sc.background = new THREE.Color(theme.sky.mid); sc.environment = env._env(theme); sc.environmentIntensity = .7; sc.add(g, new THREE.HemisphereLight(theme.hemi[0], theme.hemi[1], theme.hemi[2] * 1.2)); const d = new THREE.DirectionalLight(theme.dir[0], theme.dir[1] * 1.1); d.position.set(4, 7, 5); d.castShadow = true; const c = d.shadow.camera; c.left = c.bottom = -5; c.right = c.top = 5; sc.add(d);
    const it = createItem({ lobby: 'cay', terrace: 'pasta', museum: 'vazo', ballroom: 'kupa' }[theme.id]); it.scale.setScalar(1.45); it.position.set(0, 0, 1.1); sc.add(it); const cam = new THREE.PerspectiveCamera(33, W / H, .1, 50); cam.position.set(4.2, 4.1, 9); cam.lookAt(0, .95, 0);
    r.setPixelRatio(1); r.setSize(W, H, false); r.render(sc, cam); const o = document.createElement('canvas'); o.width = W; o.height = H; o.getContext('2d').drawImage(r.domElement, 0, 0, W, H); this.cards[theme.id] = o.toDataURL('image/jpeg', .88); d.dispose(); disposeTree(g); this.pipe.resize();
  }
}
