// Prosedürel arcade müziği: 16'lık adım sıralayıcı. Katmanlar: bas, akor, melodi, davul + kritik dengede gerilim katmanı.
const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10], minor: [0, 2, 3, 5, 7, 8, 10], hijaz: [0, 1, 4, 5, 7, 8, 10] };
// Melodi: dizi dereceleri, '.' = sus, '-' = uzat
const SONGS = {
  menu:     { root: 53, scale: 'major', bpm: 108, prog: [0, 5, 3, 4], swing: .16, lead: 'triangle', mel: ['4.5.7...5.4.2...', '4.5.7.9.7.5.4...', '5.4.2.4.5...7...', '4.2.1.2.4.......'] },
  lobby:    { root: 53, scale: 'major', bpm: 118, prog: [0, 3, 1, 4], swing: .2, lead: 'triangle', mel: ['2.4.7.4.2.4.6...', '3.5.7.5.3...5.4.', '1.3.5.3.1.3.4...', '4.6.8.6.7.......'] },
  terrace:  { root: 55, scale: 'mixo', bpm: 124, prog: [0, 6, 3, 0], swing: 0, lead: 'square', mel: ['0.2.4..4.5.4.2..', '6.4.3..3.4.3.1..', '3.5.7..7.8.7.5..', '4.2.0...4.5.7...'] },
  museum:   { root: 50, scale: 'minor', bpm: 112, prog: [0, 0, 5, 4], swing: .1, lead: 'square', mel: ['0...0.2.3...2...', '0...0.2.4...3.2.', '5...5.7.5...3...', '4.3.4.6.4.......'] },
  ballroom: { root: 52, scale: 'hijaz', bpm: 138, prog: [0, 1, 0, 6], swing: 0, lead: 'sawtooth', mel: ['0.12.1.02.34.3.2', '1.23.2.13.45.4.3', '4.54.3.23.21.0..', '6.54.3.21.2.0...'] },
  endless:  { root: 52, scale: 'hijaz', bpm: 132, prog: [0, 0, 1, 6], swing: 0, lead: 'square', mel: ['0.0.4.0.5.4.2.1.', '0.0.4.0.7.5.4.2.', '1.1.5.1.7.5.4.2.', '6.6.4.2.1.2.0...'] },
};
export class MusicSequencer {
  constructor(ctx, out) { this.ctx = ctx; this.out = out; this.song = null; this.step = 0; this.next = 0; this.tension = 0; this.timer = null; this.duck = ctx.createGain(); this.duck.connect(out); this.filter = ctx.createBiquadFilter(); this.filter.type = 'lowpass'; this.filter.frequency.value = 9000; this.filter.connect(this.duck); this.tg = ctx.createGain(); this.tg.gain.value = 0; this.tg.connect(out); }
  play(id, bpm) { const s = SONGS[id] || SONGS.menu; if (this.id === id && this.timer) return; this.id = id; this.song = s; this.bpm = bpm || s.bpm; this.step = 0; this.next = this.ctx.currentTime + .08; clearInterval(this.timer); this.timer = setInterval(() => this._tick(), 30); this.duck.gain.setTargetAtTime(1, this.ctx.currentTime, .1); }
  stop() { clearInterval(this.timer); this.timer = null; this.id = null; this.duck.gain.setTargetAtTime(0, this.ctx.currentTime, .15); }
  muffle(on) { this.filter.frequency.setTargetAtTime(on ? 500 : 9000, this.ctx.currentTime, .12); }
  setTension(v) { this.tension = v; this.tg.gain.setTargetAtTime(v > .5 ? (v - .5) * 1.5 : 0, this.ctx.currentTime, .15); }
  _f(deg, oct = 0) { const s = SCALES[this.song.scale], n = ((deg % 7) + 7) % 7; return 440 * Math.pow(2, (this.song.root + s[n] + 12 * (Math.floor(deg / 7) + oct) - 69) / 12); }
  _n(type, f, t, d, v, dest = this.filter, a = .005) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(dest); o.start(t); o.stop(t + d + .03); return o; }
  _noise(t, d, v, hp) { const c = this.ctx; if (!this.nb) { this.nb = c.createBuffer(1, c.sampleRate * .4, c.sampleRate); const a = this.nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; f.type = 'highpass'; f.frequency.value = hp; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(f).connect(g).connect(this.duck); s.start(t); s.stop(t + d + .02); }
  _tick() {
    const c = this.ctx; if (this.next < c.currentTime - .5) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .14) { const d = 60 / (this.bpm * (1 + this.tension * .07)) / 4, sw = this.step % 2 ? this.song.swing * d : 0; this._play(this.step, this.next + sw, d); this.next += d; this.step = (this.step + 1) % 128; }
  }
  _play(st, t, d) {
    const S = this.song, bar = Math.floor(st / 16) % 4, i = st % 16, pr = S.prog[bar], second = st >= 64;
    if (i % 8 === 0) this._n('triangle', this._f(pr, -2), t, .26, .34); else if (i % 8 === 4) this._n('triangle', this._f(pr + 4, -3), t, .22, .28); if (i === 14 && second) this._n('triangle', this._f(pr + 2, -2), t, .14, .22);
    if (i % 4 === 2) for (const k of [0, 2, 4]) this._n('square', this._f(pr + k, 0), t, .09, .032);
    if (i % 8 === 0 || (second && i === 10)) { const o = this._n('sine', 130, t, .16, .5, this.duck, .001); o.frequency.exponentialRampToValueAtTime(42, t + .12); } if (i % 8 === 4) { this._noise(t, .11, .13, 1500); } if (i % 2 === 0) this._noise(t, .03, i % 4 === 2 ? .05 : .028, 7500);
    const ch = S.mel[bar][i]; if (ch && ch !== '.' && ch !== '-') { let len = 1; while (S.mel[bar][i + len] === '.' && len < 4) len++; const f = this._f(+ch, 1), v = S.lead === 'triangle' ? .15 : .05; this._n(S.lead, f, t, d * len * 1.1 + .06, v); this._n('sine', f * 2, t, d * len * .7, .02); if (second) this._n(S.lead, this._f(+ch + 2, 1), t, d * len + .04, v * .45); }
    if (this.tension > .5) { this._n('sawtooth', this._f(st % 2 ? 1 : 0, 2) * (1 + this.tension * .02), t, d * .9, .045, this.tg); if (i % 8 === 0) this._n('sawtooth', this._f(0, -2), t, .4, .12, this.tg); }
  }
}
