// Bütün dokular Canvas ile çalışma anında üretilir; harici görsel dosyası yoktur.
import * as THREE from 'three';

const cache = new Map();
export const FONT = '"Paytone One", "Baloo 2", system-ui, sans-serif';

function make(key, w, h, draw, o = {}) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (o.repeat !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  cache.set(key, t);
  return t;
}
// Tekrarlanabilir rastgelelik
export function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const speckle = (g, w, h, n, a, r = rng(7)) => {
  for (let i = 0; i < n; i++) { g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
};

export const Tex = {
  marble(key, base, vein, line, tiles = 2) {
    return make('marble' + key, 1024, 1024, (g, w, h) => {
      const r = rng(key.length * 31 + 5), s = w / tiles;
      for (let ty = 0; ty < tiles; ty++) for (let tx = 0; tx < tiles; tx++) {
        g.save(); g.beginPath(); g.rect(tx * s, ty * s, s, s); g.clip();
        g.fillStyle = base; g.fillRect(tx * s, ty * s, s, s);
        g.fillStyle = `rgba(${(tx + ty) % 2 ? '255,255,255' : '0,0,0'},.05)`; g.fillRect(tx * s, ty * s, s, s);
        for (let i = 0; i < 9; i++) {
          g.strokeStyle = vein; g.globalAlpha = 0.08 + r() * 0.3; g.lineWidth = 0.6 + r() * 3.2; g.beginPath();
          let x = tx * s + r() * s, y = ty * s; g.moveTo(x, y);
          while (y < (ty + 1) * s) { x += (r() - 0.45) * 60; y += 14 + r() * 34; g.lineTo(x, y); }
          g.stroke();
        }
        g.globalAlpha = 1; g.restore();
        g.strokeStyle = line; g.lineWidth = 5; g.strokeRect(tx * s, ty * s, s, s);
      }
    });
  },
  checker(key, a, b) {
    return make('checker' + key, 1024, 1024, (g, w) => {
      const n = 4, s = w / n, r = rng(9);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const dark = (x + y) % 2; g.fillStyle = dark ? b : a; g.fillRect(x * s, y * s, s, s);
        g.save(); g.beginPath(); g.rect(x * s, y * s, s, s); g.clip();
        g.strokeStyle = dark ? 'rgba(255,255,255,.10)' : 'rgba(60,40,80,.10)';
        for (let i = 0; i < 5; i++) { g.lineWidth = 1 + r() * 3; g.beginPath(); g.moveTo(x * s + r() * s, y * s); g.bezierCurveTo(x * s + r() * s, y * s + s * .3, x * s + r() * s, y * s + s * .6, x * s + r() * s, y * s + s); g.stroke(); }
        g.restore(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.strokeRect(x * s, y * s, s, s);
      }
    });
  },
  deck(key = 'deck', cols = ['#b9793f', '#c4854a', '#a96b35', '#bf7d42']) {
    return make(key, 1024, 1024, (g, w, h) => {
      const r = rng(3), n = 8, s = h / n;
      for (let i = 0; i < n; i++) {
        g.fillStyle = cols[i % cols.length]; g.fillRect(0, i * s, w, s);
        for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(70,30,8,${0.05 + r() * 0.14})`; g.lineWidth = 1 + r() * 2; const y = i * s + r() * s; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + r() * 10 - 5, w * .6, y + r() * 10 - 5, w, y); g.stroke(); }
        g.fillStyle = 'rgba(40,16,4,.75)'; g.fillRect(0, i * s, w, 5);
        const j = r() * w; g.fillRect(j, i * s, 5, s);
        g.fillStyle = 'rgba(30,14,6,.6)'; for (const dx of [-16, 20]) for (const dy of [.25, .75]) { g.beginPath(); g.arc(j + dx, i * s + s * dy, 3.4, 0, 7); g.fill(); }
      }
    });
  },
  carpet() {
    return make('carpet', 512, 512, (g, w, h) => {
      g.fillStyle = '#a3142a'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#8a0f22'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2) g.fillRect(x * 128, y * 128, 128, 128);
      g.strokeStyle = '#e2a93b'; g.lineWidth = 5;
      for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
        const cx = x * 256 + 128, cy = y * 256 + 128;
        g.beginPath(); g.moveTo(cx, cy - 92); g.lineTo(cx + 92, cy); g.lineTo(cx, cy + 92); g.lineTo(cx - 92, cy); g.closePath(); g.stroke();
        for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.beginPath(); g.ellipse(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34, 22, 9, a, 0, 7); g.stroke(); }
      }
      speckle(g, w, h, 9000, 0.05);
    });
  },
  damask(key, base, ink) {
    return make('damask' + key, 512, 512, (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h); g.fillStyle = ink; g.globalAlpha = 0.5;
      const motif = (cx, cy) => {
        for (const s of [1, -1]) {
          for (const [dx, dy, rx, ry, a] of [[22, 0, 12, 34, .5], [30, -44, 9, 26, -.6], [26, 46, 9, 26, .8], [48, 8, 7, 20, 1.1]]) { g.beginPath(); g.ellipse(cx + dx * s, cy + dy, rx, ry, a * s, 0, 7); g.fill(); }
        }
        g.beginPath(); g.ellipse(cx, cy, 9, 58, 0, 0, 7); g.fill(); g.beginPath(); g.arc(cx, cy - 74, 11, 0, 7); g.fill();
      };
      motif(128, 128); motif(384, 128 + 256); motif(384, 128 - 256); motif(128, 128 + 256 * 2);
      g.globalAlpha = 1;
    });
  },
  wood(key, base, dark) {
    return make('wood' + key, 512, 512, (g, w, h) => {
      const r = rng(11); g.fillStyle = base; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) { g.strokeStyle = dark; g.globalAlpha = 0.06 + r() * 0.2; g.lineWidth = 1 + r() * 4; const x = r() * w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + r() * 40 - 20, h * .3, x + r() * 40 - 20, h * .7, x, h); g.stroke(); }
      g.globalAlpha = 1;
    });
  },
  metal(key, base) {
    return make('metal' + key, 512, 512, (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h); speckle(g, w, h, 5000, 0.035);
      g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
      g.strokeStyle = 'rgba(255,255,255,.10)'; g.lineWidth = 3; g.strokeRect(9, 9, w - 18, h - 18);
      g.fillStyle = 'rgba(200,220,255,.35)'; for (const x of [34, w - 34]) for (const y of [34, h - 34]) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); }
    });
  },
  // Mavi-beyaz porselen: lale, dalga ve bulut bantları
  porcelain() {
    return make('porcelain', 1024, 512, (g, w, h) => {
      g.fillStyle = '#f6f4ec'; g.fillRect(0, 0, w, h); const B = '#1d3fa8', L = '#5f86dd';
      const band = (y, hh) => { g.fillStyle = B; g.fillRect(0, y, w, hh); };
      band(0, 14); band(h - 14, 14); band(70, 6); band(h - 84, 6);
      g.strokeStyle = B; g.lineWidth = 6;
      for (let x = 0; x < w; x += 64) { g.beginPath(); g.arc(x + 32, 70, 26, Math.PI, 0); g.stroke(); g.beginPath(); g.arc(x + 32, 70, 12, Math.PI, 0); g.stroke(); }
      for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, h - 20); g.lineTo(x + 32, h - 76); g.lineTo(x + 64, h - 20); g.stroke(); g.fillStyle = L; g.beginPath(); g.arc(x + 32, h - 34, 8, 0, 7); g.fill(); }
      const flower = (cx, cy, s) => {
        for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.fillStyle = k % 2 ? L : B; g.beginPath(); g.ellipse(cx + Math.cos(a) * s, cy + Math.sin(a) * s, s * .78, s * .4, a, 0, 7); g.fill(); }
        g.fillStyle = '#e2a93b'; g.beginPath(); g.arc(cx, cy, s * .4, 0, 7); g.fill();
      };
      for (let i = 0; i < 4; i++) {
        const cx = i * 256 + 128; flower(cx, 250, 46);
        g.strokeStyle = B; g.lineWidth = 7; g.beginPath(); g.moveTo(cx + 60, 250); g.bezierCurveTo(cx + 100, 160, cx + 150, 340, cx + 196, 250); g.stroke();
        for (const [dx, dy, a] of [[100, 214, .8], [128, 262, -.6], [156, 292, .7]]) { g.fillStyle = L; g.beginPath(); g.ellipse((cx + dx) % w, dy, 24, 10, a, 0, 7); g.fill(); }
      }
    });
  },
  windows(key, lit) {
    return make('win' + key, 256, 512, (g, w, h) => {
      const r = rng(key.length + 21); g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      for (let y = 8; y < h; y += 26) for (let x = 8; x < w; x += 24) { if (r() < 0.45) { g.fillStyle = lit[Math.floor(r() * lit.length)]; g.globalAlpha = 0.35 + r() * 0.65; g.fillRect(x, y, 13, 15); } }
      g.globalAlpha = 1;
    });
  },
  glow() {
    return make('glow', 128, 128, (g) => {
      const d = g.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(.25, 'rgba(255,255,255,.55)'); d.addColorStop(.6, 'rgba(255,255,255,.13)'); d.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = d; g.fillRect(0, 0, 128, 128);
    }, { repeat: false });
  },
  shadowBlob() {
    return make('blob', 128, 128, (g) => {
      const d = g.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, 'rgba(0,0,0,.62)'); d.addColorStop(.5, 'rgba(0,0,0,.34)'); d.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = d; g.fillRect(0, 0, 128, 128);
    }, { repeat: false });
  },
  aoStrip() { // duvar dibi karartması (ortam gölgesi hissi)
    return make('ao', 8, 64, (g) => {
      const d = g.createLinearGradient(0, 0, 0, 64); d.addColorStop(0, 'rgba(0,0,0,0)'); d.addColorStop(1, 'rgba(0,0,0,.55)');
      g.fillStyle = d; g.fillRect(0, 0, 8, 64);
    }, { repeat: false });
  },
  arrows(key, bg, fg) {
    return make('arrows' + key, 256, 256, (g, w, h) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg;
      g.beginPath(); g.moveTo(40, 40); g.lineTo(150, 128); g.lineTo(40, 216); g.lineTo(100, 216); g.lineTo(212, 128); g.lineTo(100, 40); g.closePath(); g.fill();
    });
  },
  // Metinli etiket: tabela, sticker, kamyon yazısı
  label(text, o = {}) {
    const { w = 512, h = 256, bg = '#ffc629', fg = '#14213d', size = 90, border = '#14213d', font = FONT, sub, stripes } = o;
    return make('label' + text + JSON.stringify(o), w, h, (g) => {
      if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
      if (stripes) { g.save(); g.beginPath(); g.rect(0, 0, w, 34); g.rect(0, h - 34, w, 34); g.clip(); g.fillStyle = fg; for (let x = -60; x < w + 60; x += 60) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 30, h); g.lineTo(x + 30 + h, 0); g.lineTo(x + h, 0); g.fill(); g.beginPath(); g.moveTo(x - h, h); g.lineTo(x + 30 - h, h); g.lineTo(x + 30, 0); g.lineTo(x, 0); g.fill(); } g.restore(); }
      if (border) { g.strokeStyle = border; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12); }
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      const lines = text.split('\n'); g.font = `${size}px ${font}`;
      lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.02 - (sub ? size * .28 : 0), w - 40));
      if (sub) { g.font = `${size * .42}px ${font}`; g.fillText(sub, w / 2, h - size * .62, w - 40); }
    }, { repeat: false });
  },
  // Müze tabloları: her biri ayrı bir şaka
  painting(i) {
    return make('paint' + i, 384, 384, (g, w, h) => {
      const r = rng(i * 77 + 3);
      if (i % 4 === 0) { // Çay bardaklı natürmort
        g.fillStyle = '#20324f'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a3b1d'; g.fillRect(0, 270, w, 120);
        g.fillStyle = '#b3201c'; g.beginPath(); g.moveTo(140, 110); g.quadraticCurveTo(160, 190, 140, 270); g.lineTo(244, 270); g.quadraticCurveTo(224, 190, 244, 110); g.fill();
        g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(120, 276, 144, 10); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(160, 130, 10, 110);
      } else if (i % 4 === 1) { // Bıyıklı robot portresi
        g.fillStyle = '#d9843b'; g.fillRect(0, 0, w, h); g.fillStyle = '#8fa3b8'; g.fillRect(102, 90, 180, 170); g.fillRect(60, 290, 264, 100);
        g.fillStyle = '#ffd23f'; for (const x of [150, 234]) { g.beginPath(); g.arc(x, 150, 26, 0, 7); g.fill(); } g.fillStyle = '#2a1a12'; g.beginPath(); g.ellipse(150, 215, 52, 20, .25, 0, 7); g.ellipse(234, 215, 52, 20, -.25, 0, 7); g.fill();
      } else if (i % 4 === 2) { // Soyut
        g.fillStyle = '#f2e8d5'; g.fillRect(0, 0, w, h); for (let k = 0; k < 14; k++) { g.fillStyle = ['#e63946', '#ffb703', '#219ebc', '#14213d', '#2a9d8f'][k % 5]; g.globalAlpha = .85; const s = 30 + r() * 110; if (k % 2) g.fillRect(r() * w - 30, r() * h - 30, s, s * .5); else { g.beginPath(); g.arc(r() * w, r() * h, s * .5, 0, 7); g.fill(); } } g.globalAlpha = 1;
      } else { // Dalgalar ve kurye kamyonu
        g.fillStyle = '#f0c987'; g.fillRect(0, 0, w, h); g.fillStyle = '#e6502d'; g.beginPath(); g.arc(280, 100, 46, 0, 7); g.fill();
        for (let k = 0; k < 5; k++) { g.fillStyle = k % 2 ? '#2a5b9c' : '#4f8fd0'; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, 200 + k * 36 + Math.sin(x / 36 + k) * 22); g.lineTo(w, h); g.fill(); }
        g.fillStyle = '#ffc629'; g.fillRect(110, 168, 92, 54); g.fillStyle = '#14213d'; g.fillRect(202, 186, 34, 36);
      }
    }, { repeat: false });
  },
  city() { return Tex.windows('city', ['#ffd58a', '#ffb347', '#fff1c4', '#ff8f6b']); },
};
