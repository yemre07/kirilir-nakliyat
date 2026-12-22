// KULE FİZİĞİ — zincirleme ters sarkaç çözücüsü (three.js bağımlılığı yoktur, Node'da da test edilir).
//
// Her eşya, altındakine göre iki serbestlik derecesine (x ve z yönünde yatma) sahip bir halkadır.
// Her sabit adımda eklem momentleri (yerçekimi, atalet, rüzgâr, sürtünme yayı, sönüm, kurye elleri)
// toplanır ve tam kütle matrisi Cholesky ile çözülür; böylece üstteki eşya alttakini gerçekten iter.
// Bir halka tutunma sınırını aşınca kendisi ve üstündekiler zincirden kopar;
// o andan sonra Rapier'de serbest katı cisim olarak devam ederler (bkz. PhysicsWorld.js).
const G = 9.81, DEG = Math.PI / 180;
export const NEAR_FALL = 74 * DEG;   // "80 dereceye yaklaştı" eşiği
const MAX_LEAN = 89 * DEG;

export class StackPhysics {
  constructor() { this.nodes = []; this.reset(); }

  reset() {
    this.nodes.length = 0;
    this.tray = { x: 0, z: 0, vx: 0, vz: 0, px: 0, pz: 0 };
    this.time = 0; this.lean = 0; this.leanDirX = 0; this.leanDirZ = 0; this.risk = 0; this.leanRate = 0;
    this.config = { stability: 1.0, sway: 1.0, assist: 1.0 };
    this.height = 0; this.ctrl = 0;
  }

  add(def, ref) {
    this.nodes.push({
      def, ref, m: def.mass, h: def.h, r: def.r, com: def.com, slip: def.slip * DEG,
      qx: 0, qz: 0, wx: 0, wz: 0,           // alta göre açı ve hız
      ax: 0, az: 0, pax: 0, paz: 0,         // mutlak yatma (ve önceki adım)
      x: 0, y: 0, z: 0, cx: 0, cy: 0, cz: 0, // taban ve ağırlık merkezi (tepsiye göre)
      vx: 0, vy: 0, vz: 0,
    });
    this._kinematics(0);
  }

  // Gövdeye darbe: kule, itilen yönün tersine savrulur.
  impulse(dx, dz, mag) {
    this.nodes.forEach((n, i) => { const k = mag / (1 + i * 0.55); n.wx -= dx * k; n.wz -= dz * k; });
  }
  // Belirli bir eşyayı doğrudan it (duvara değme gibi).
  push(i, dx, dz, mag) { const n = this.nodes[i]; if (n) { n.wx += dx * mag; n.wz += dz * mag; } }

  _kinematics(dt) {
    let ax = this.tray.x, az = this.tray.z, x = 0, y = 0, z = 0;
    for (const n of this.nodes) {
      ax += n.qx; az += n.qz;
      n.ax = ax; n.az = az; n.x = x; n.y = y; n.z = z;
      const a = Math.hypot(ax, az), s = a > 1e-6 ? Math.sin(a) / a : 1, c = Math.cos(a);
      const ux = ax * s, uz = az * s, cx = x + ux * n.h * n.com, cy = y + c * n.h * n.com, cz = z + uz * n.h * n.com;
      if (dt > 0) { n.vx = (cx - n.cx) / dt; n.vy = (cy - n.cy) / dt; n.vz = (cz - n.cz) / dt; }
      n.cx = cx; n.cy = cy; n.cz = cz;
      x += ux * n.h; y += c * n.h; z += uz * n.h;
    }
    this.height = y;
  }

  // inp: { ax, az (taşıyıcı ivmesi), ay (dikey ivme), ctrl (-1..1), windX, windZ, grip }
  step(dt, inp) {
    const N = this.nodes.length, cfg = this.config, tr = this.tray;
    this.time += dt;
    tr.px = tr.x; tr.pz = tr.z;
    for (const n of this.nodes) { n.pax = n.ax; n.paz = n.az; }

    // Tepsi: oyuncu isteği + kuryenin içgüdüsel düzeltmesi. Kritik sönümlü yay ile izler.
    const top = N ? this.nodes[0] : null;
    const asX = top ? clamp(-0.10 * cfg.assist * top.ax, -0.12, 0.12) : 0;
    const asZ = top ? clamp(-0.22 * cfg.assist * top.az, -0.2, 0.2) : 0;
    this.ctrl += (inp.ctrl - this.ctrl) * Math.min(1, dt * 8);
    // El kuvveti eğimle büyür: küçük düzeltmeler yumuşak, kurtarışlar güçlü.
    // Kule zaten o yöne yatıyorsa (aşırı düzeltme) kuvvet yarıya iner.
    const b0 = N ? this.nodes[0] : null, m0 = b0 ? (this.nodes[N - 1].ax + b0.ax) * 0.5 : 0;
    this.power = (0.34 + 0.66 * clamp(Math.abs(m0) / (42 * DEG), 0, 1)) * (this.ctrl * m0 > 0 ? 0.55 : 1);
    const w = 8;
    tr.vx += ((this.ctrl * this.power * 8 * DEG + asX - tr.x) * w * w - 2 * w * tr.vx) * dt;
    tr.vz += ((asZ - tr.z) * w * w - 2 * w * tr.vz) * dt;
    tr.x += tr.vx * dt; tr.z += tr.vz * dt;
    if (!N) { this.lean = Math.hypot(tr.x, tr.z); this.risk = 0; this.height = 0; return -1; }

    this._solveAxis(dt, 'x', inp); this._solveAxis(dt, 'z', inp);
    this._kinematics(dt);

    // Ölçümler
    let best = 0, bi = 0, joint = 0;
    this.nodes.forEach((n, i) => {
      const a = Math.hypot(n.ax, n.az); if (a > best) { best = a; bi = i; }
      joint = Math.max(joint, Math.hypot(n.qx, n.qz) / (n.slip + (i === 0 ? RIM : 0)));
    });
    const b = this.nodes[bi];
    this.leanRate = (best - this.lean) / dt; this.lean = best;
    this.leanDirX = b.ax / (best || 1); this.leanDirZ = b.az / (best || 1);
    // Risk = açı + dışa doğru açısal hız (momentum) + eklem kayma payı
    const predicted = best + Math.max(0, this.leanRate) * 0.28;
    const target = Math.max(clamp(predicted / (82 * DEG), 0, 1), clamp((joint - 0.45) / 0.55, 0, 1));
    this.risk += (target - this.risk) * Math.min(1, dt * 9);

    // Kopma denetimi (alttan üste)
    for (let i = 0; i < N; i++) {
      const n = this.nodes[i];
      if (Math.hypot(n.qx, n.qz) > (n.slip + (i === 0 ? RIM : 0)) * (inp.grip ?? 1) || Math.hypot(n.ax, n.az) > MAX_LEAN) return i;
    }
    return -1;
  }

  _solveAxis(dt, a, inp) {
    const ns = this.nodes, N = ns.length, cfg = this.config;
    const q = 'q' + a, w = 'w' + a, p = a, c = 'c' + a;
    const acc = (a === 'x' ? inp.ax : inp.az) || 0, wind = (a === 'x' ? inp.windX : inp.windZ) || 0;
    const geff = Math.max(1.5, G + (inp.ay || 0));
    const lateral = a === 'x';
    const M = this._M || (this._M = Array.from({ length: 12 }, () => new Float64Array(12)));
    const T = this._T || (this._T = new Float64Array(12)), D = this._D || (this._D = new Float64Array(12));
    for (let i = 0; i < N; i++) {
      const ni = ns[i];
      let W = 0, tau = 0;
      for (let k = i; k < N; k++) {
        const nk = ns[k], dx = nk[c] - ni[p], dy = nk.cy - ni.y;
        W += nk.m;
        tau += nk.m * (geff * dx - acc * dy) + wind * nk.r * nk.h * 3.2 * dy;
      }
      for (let j = i; j < N; j++) {
        const nj = ns[j]; let m = 0;
        for (let k = j; k < N; k++) {
          const nk = ns[k];
          m += nk.m * ((nk[c] - ni[p]) * (nk[c] - nj[p]) + (nk.cy - ni.y) * (nk.cy - nj.y) + (nk.r * nk.r * 0.3 + nk.h * nk.h * 0.083));
        }
        M[i][j] = M[j][i] = m * INERTIA;
      }
      M[i][i] += 0.05 + 0.1 * ni.m;
      // Temas yayı: üstteki yük bastırdıkça tutunma artar; geniş taban ve sürtünme güçlendirir,
      // yüksek ağırlık merkezi zayıflatır. Açı büyüdükçe yumuşar (devrilme noktası).
      let Hc = 0; for (let k = i; k < N; k++) Hc += ns[k].m * (ns[k].cy - ni.y); Hc = Math.max(0.12, Hc / W);
      const grip = (0.62 + 0.5 * ni.def.friction) * Math.pow(ni.r / 0.42, 0.5) * (1.25 - 0.5 * ni.com);
      const K = W * G * Hc * grip * cfg.stability * (i === 0 ? BASE : UPPER) * (lateral ? 1 : 1.25);
      const aq = Math.hypot(ni.qx, ni.qz), so = i === 0 ? SOFT : SOFT * 1.7, soft = 1 / Math.sqrt(1 + (aq / so) * (aq / so));
      // Yay ve sönüm örtük (implicit) çözülür: yüksek kulede de sayısal olarak kararlı kalır.
      const Ks = K * soft, C = DAMP * (i === 0 ? 1 : 1.8) * M[i][i];
      // Tepsi eğimi en alt ekleme yumuşatılarak geçer; yoksa üstteki eşyalar kırbaç gibi savrulur.
      const rel = i === 0 && lateral ? ni[q] + 0.8 * this.tray.x : ni[q];
      tau -= Ks * (rel + dt * ni[w]) + C * ni[w];
      D[i] = dt * C + dt * dt * Ks;
      // Kurye elleri: yanal eksende oyuncu, ileri-geri eksende refleks
      // (M[0][i] ile çarpmak kuleyi kırbaçlamadan bütün olarak döndürür)
      if (lateral) tau += this.ctrl * this.power * CTRL * M[0][i];
      else if (i === 0) tau -= clamp((ns[0].az * 2 + ns[0].wz * 1.6) * cfg.assist, -4, 4) * M[i][i];
      // Doğal salınım: her eşya farklı fazda, dikkat ister
      const t = this.time, s = cfg.sway * (lateral ? 1 : 0.5);
      tau += s * 0.42 * M[0][i] * (Math.sin(t * 1.13 + i * 0.35) + 0.6 * Math.sin(t * 2.31 + i * 0.3 + (lateral ? 0 : 2)));
      T[i] = tau;
    }
    for (let i = 0; i < N; i++) M[i][i] += D[i];
    cholSolve(M, T, N);
    for (let i = 0; i < N; i++) {
      const n = ns[i];
      n[w] = clamp(n[w] + T[i] * dt, -9, 9);
      n[q] += n[w] * dt;
    }
  }

  // i ve üstündekileri ayır; kopan halkaların durumunu döndür.
  detach(i) {
    const out = this.nodes.splice(i);
    for (const n of this.nodes) { n.wx *= 0.35; n.wz *= 0.35; }
    this._kinematics(0);
    return out;
  }
}
const INERTIA = 2.4, BASE = 2.0, UPPER = 7, SOFT = 16 * DEG, DAMP = 1.6, CTRL = 4.4;
const RIM = 26 * DEG; // tepsinin kenarı en alttaki eşyayı tutar

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function cholSolve(A, b, n) {
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = A[i][j];
      for (let k = 0; k < j; k++) s -= A[i][k] * A[j][k];
      A[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-6)) : s / A[j][j];
    }
  }
  for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= A[i][k] * b[k]; b[i] = s / A[i][i]; }
  for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let k = i + 1; k < n; k++) s -= A[k][i] * b[k]; b[i] = s / A[i][i]; }
}
