// Ana koordinatör: sabit adımlı döngü, seferin kurulumu/temizliği, olayların dağıtımı.
import * as THREE from 'three';
import { S, GameState } from './GameState.js';
import { RenderPipeline } from './RenderPipeline.js';
import { InputManager } from './InputManager.js';
import { SaveManager } from './SaveManager.js';
import { AssetManager } from './AssetManager.js';
import { PerformanceManager } from './PerformanceManager.js';
import { CameraRig } from './CameraRig.js';
import { ScoreKeeper, NEAR_BONUS, PACKAGE_BONUS } from './ScoreKeeper.js';
import { MenuScene } from './MenuScene.js';
import { DeliveryCinematic } from './DeliveryCinematic.js';
import { PhysicsWorld } from '../engine/PhysicsWorld.js';
import { CollisionManager } from '../engine/CollisionManager.js';
import { ParticleSystem } from '../engine/ParticleSystem.js';
import { NEAR_FALL } from '../engine/StackPhysics.js';
import { Tower, RULE_SECONDS } from '../engine/Tower.js';
import { Player } from '../entities/Player.js';
import { PlayerController } from '../entities/PlayerController.js';
import { Environment } from '../world/Environment.js';
import { buildLevel } from '../world/LevelBuilder.js';
import { EndlessDirector } from '../world/EndlessDirector.js';
import { SoundEngine } from '../audio/SoundEngine.js';
import { LEVELS, ENDLESS, THEMES } from '../data/levels.js';
import { ITEMS, fmt } from '../data/items.js';
import { CAUSE, say, pick } from '../data/messages.js';
import { ACHIEVEMENTS } from '../data/achievements.js';
import { disposeTree } from '../world/Kit.js';
import { TouchControls, isTouch, touchText } from './TouchControls.js';
import { RaceMode } from '../race/RaceMode.js';
import { Room } from '../race/Room.js';
import { CARGO } from '../race/powers.js';
import { ROUNDS } from '../race/rounds.js';
import { ROUND_COUNT } from '../race/Match.js';

const DT = 1 / 120, DEG = 180 / Math.PI, clamp = THREE.MathUtils.clamp;

export class Game {
  constructor(canvas) {
    this.state = new GameState(); this.save = new SaveManager(); this.pipe = new RenderPipeline(canvas); this.scene = this.pipe.scene; this.input = new InputManager(canvas); this.audio = new SoundEngine(this.save.d.settings); this.env = new Environment(this.scene, this.pipe.renderer); this.assets = new AssetManager(this.pipe); this.rig = new CameraRig(this.pipe.camera);
    this.acc = 0; this.last = 0; this.time = 0; this.timeScale = 1; this.hitstop = 0; this.running = false; this.sess = null; this.menu = null; this.ui = null; this.frameNo = 0; this.head = new THREE.Vector3(); this.room = new Room(this);
    if (isTouch()) { document.body.classList.add('touch'); this.touch = this.input.touch = new TouchControls(document.getElementById('touch'), this.input, { pause: () => this.pause(), power: () => this.usePower() }); }
  }
  get race() { return this.sess?.race || null; }
  usePower() { const r = this.race; if (r && this.input.enabled) r.fire(); }
  // Telefonda tam ekran + yatay (desteklemeyen tarayıcı sessizce geçer)
  goFull() { if (!this.touch || document.fullscreenElement) return; try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.then(() => screen.orientation?.lock?.('landscape').catch(() => { }), () => { }); } catch { } }
  async init(progress) {
    await this.assets.load(progress, this.env);
    this.physics = new PhysicsWorld(this.scene); this.col = new CollisionManager(this.physics); this.fx = new ParticleSystem(this.scene); this.pc = new PlayerController(); this.player = new Player(this.scene, this.save.d.look); this.tower = new Tower(this.scene, this.physics, this.fx);
    this.pipe.onResize = (h) => this.fx.setPixelScale(h, 52); this.perf = new PerformanceManager(t => { this.pipe.applyTier(t); this.env.setShadow(t.shadow); this.fx.quality = t.particles; }); this.applySettings(); this.pipe.resize();
    this.tower.onDetach = (l) => this._onDetach(l); this.tower.onBreak = (t, p, mine) => { if (mine) this._onBreak(t, p); else this.audio.play(ITEMS[t].sound, { x: p.x, z: p.z, vol: .6 }); }; this.tower.onBounce = (e, dv) => { const p = e.body.translation(); this.audio.play(e.def.sound === 'burger' ? 'pop' : e.def.sound === 'trophy' ? 'metal' : 'thud', { x: p.x, z: p.z, vol: Math.min(1, dv / 5) }); };
    this.tower.onRescue = (t, p, air) => { this.audio.play('save'); this.fx.text(air ? 'HAVADA KAPTIN!' : '5 SANİYE KURALI!', p, { color: '#3ddc97' }); if (air) this.fx.sparkle(p, '#3ddc97', 40, 5); this.sess.score.rescued++; this.achieve('bessaniye'); }; this.tower.onExpire = (e) => { const p = e.body.translation(); this.fx.text('SÜRE DOLDU!', { x: p.x, y: 1, z: p.z }, { color: '#ff6b6b' }); };
    this._bindWorld(); this._bindKeys();
  }
  applySettings() { const s = this.save.d.settings; this.audio.s = s; this.audio.apply(); this.rig.shakeK = s.shake; this.input.sensitivity = s.sens; if (this.perf && this.perf.modeSet !== s.quality) { this.perf.modeSet = s.quality; this.perf.setMode(s.quality); } if (this.tower) this.tower.stack.config.assist = s.assist; }
  _bindKeys() {
    const i = this.input; i.on('KeyR', () => { if (this.state.is(S.PLAYING, S.GAME_OVER) && this.sess && !this.race) this.restart(); }); i.on('KeyM', () => { this.save.d.settings.muted = !this.save.d.settings.muted; this.save.save(); this.audio.apply(); this.ui.toast(this.save.d.settings.muted ? 'Ses kapalı' : 'Ses açık'); });
    i.on('KeyF', () => this.usePower()); i.on('fire', () => this.usePower()); const R = (f) => () => { const r = this.race; if (r && this.input.enabled) f(r); };
    for (let n = 1; n <= 4; n++) i.on('Digit' + n, R(r => r.sel ? r.pick(n - 1) : n < 3 && r.swap(n - 1))); i.on('KeyX', R(r => r.swap())); i.on('KeyC', R(r => r.cancel())); i.on('wheel', (d) => R(r => r.sel ? r.pick(null, d) : r.swap())()); i.on('fire2', R(r => r.sel ? r.cancel() : r.swap()));
    i.on('Escape', () => { if (this.race?.sel && !this.ui.cur) this.race.cancel(); else if (this.race && this.ui.cur) this.ui.back(() => this.resume()); else if (this.state.is(S.PLAYING)) this.pause(); else if (this.state.is(S.PAUSED)) this.ui.back(() => this.resume()); else this.ui.back(); }); i.on('unlocked', () => { if (this.state.is(S.PLAYING) && !this.sess?.cine) this.pause(); }); i.on('blur', () => { if (this.state.is(S.PLAYING) && !this.sess?.cine && !this.race) this.pause(); });
    const skip = () => { if (this.sess?.cine && this.sess.cineT > .6) this.sess.cine.finish(); }; i.on('Enter', skip); i.on('Space', skip); i.on('F3', (e) => { e.preventDefault(); this.ui.hud.toggleDebug(); });
  }
  // Engellerin gördüğü dar arayüz
  _bindWorld() {
    const g = this; this.world = { player: this.pc, fx: this.fx, sfx: (n, x, z, vol) => this.audio.play(n, { x, z, vol }), danger: (v) => { if (g.sess) g.sess.danger = Math.max(g.sess.danger, v); }, addWind: (x) => { if (g.sess) g.sess.wind += x; }, carry: (x, z) => { g.pc.push.x = x; g.pc.push.z = z; }, bump: (o) => g.bump(o), alarm: () => { g.pipe.setFlash('#ff1030', .9); if (g.sess) g.sess.panic = Math.min(1, g.sess.panic + .3); } };
    this.onShapeHit = (s, h, v) => { s.onHit?.(h, v); if (!s.onHit && v > 5.6) this.bump({ dx: h.nx, dz: h.nz, power: 1.5, cause: 'wall', sfx: 'thud' }); };
  }

  // ————— Akış —————
  toMenu() { this.endSession(); if (!this.state.is(S.MENU)) this.state.go(S.MENU); this.input.enabled = false; this.input.unlock(); this.menu = new MenuScene(this.scene, this.env); this.pc.reset(0, .6); this.tower.load(['akvaryum', 'cay', 'kure', 'burger'], { stability: 1.2, sway: 1.1, assist: 1 }); this.rig.pos.set(-3, 5, 12); this.rig.look.set(0, 2, 0); this.audio.playMusic('menu'); this.audio.ambience(null); this.audio.muffle(false); this.ui.show('main'); this.fx.clear(); }
  startLevel(id) { this._start(LEVELS.find(l => l.id === id), false); }
  startEndless() { this._start(ENDLESS, true); }
  startRace(cfg) { cfg.th = Object.values(THEMES)[cfg.theme]; const R = ROUNDS[cfg.round - 1]; this._start({ id: 'race', name: R.name, items: CARGO[cfg.cargo], stability: 1.5, sway: .5, bpm: 132 + cfg.round * 2 }, false, cfg); }
  _closeRace() { const s = this.sess; if (!s?.race || s.closed) return false; s.closed = true; s.race.over = true; s.race.sel = null; this.ui.note.clear(); this.input.enabled = false; this.input.unlock(); this.touch?.show(false); this.ui.hud.stop(); this.ui.rhud.stop(); this.state.go(S.LEVEL_COMPLETE); this.audio.playMusic('menu'); return true; }
  // Tur sonucu
  endRace(res) { if (!this._closeRace()) return; const me = res.table.find(r => r.id === this.room.me); if (me?.pts > 0) { this.save.d.money += me.pts * 20; this.save.save(); } this.ui.res = res; this.ui.show('raceres'); this.audio.play('cash'); }
  // Maç sonu: kürsü
  endMatch(res) { this._closeRace(); this.ui.res = res; this.ui.show('final'); this.audio.play(res.table[0]?.id === this.room.me ? 'fanfare' : 'cheer'); }
  restart() { if (this.race) return; const d = this.sess.def, e = this.sess.endless; this._start(d, e); }
  _start(def, endless, race) {
    if (!this.state.go(S.PLAYING)) return; this.endSession(); this.menu?.dispose(); this.menu = null; this.ui.hideAll(); this.input.reset(); this.input.enabled = true; this.input.lock(); this.touch?.show(true, race); if (!race) this.goFull();
    const s = this.sess = { def, endless, score: new ScoreKeeper(def), chunks: [], danger: 0, wind: 0, panic: 0, near: false, nearCool: 0, combo: 0, comboT: 0, comboItems: 0, cine: null, cineT: 0, over: 0, intro: 1.5, tut: 0, stepT: 0, sprintT: 0, moveT: 0, lateSaid: false, eventT: 24, quake: 0, warn: 0, bossCool: 6, spillCool: 0, maxZ: 0, segment: 0, finishZ: 0, trigger: null };
    this.timeScale = 1; this.hitstop = 0; this.pc.reset(0, -4.5); this.player.yaw = Math.PI; if (race) { this.env.set(race.th); s.race = new RaceMode(this, race); s.chunks = s.race.chunks; s.chunks.forEach(c => this.col.addChunk(c)); s.trigger = s.race.finishZ; const m = s.race.me; this.pc.reset(m.x0, m.z0); this._anchors(); } else if (endless) { s.dir = new EndlessDirector(this.scene, (Date.now() % 99991) + 1, (c) => { s.chunks.push(c); this.col.addChunk(c); this._anchors(); }, (c) => { this.col.removeChunk(c); s.chunks.splice(s.chunks.indexOf(c), 1); c.dispose(); this._anchors(); }); this.env.set(s.dir.themeAt(0)); s.dir.update(0); }
    else { this.env.set(THEMES[def.theme]); s.chunks = buildLevel(def, THEMES[def.theme], this.scene); s.chunks.forEach(c => this.col.addChunk(c)); const f = s.chunks.at(-1); s.trigger = f.trigger; s.finish = f; this._anchors(); }
    this.tower.load(def.items, { stability: def.stability, sway: def.sway, assist: this.save.d.settings.assist }); s.items0 = def.items.length; this.rig.snap(this.pc.pos, this.tower.stack.height); this.rig.pos.add(new THREE.Vector3(-3.5, 1.5, -6)); this.pipe.bloom.strength = this.env.theme.bloom;
    this.audio.playMusic(endless || race ? 'endless' : def.theme, def.bpm); this.audio.ambience(this.env.theme.id); this.audio.muffle(false); this.ui.hud.start(s, this); if (race) { this.ui.rhud.start(s.race, ROUND_COUNT); s.race.begin(); return; } this.ui.note.boss(say('start')); this.audio.play('phone', { vol: .7 });
  }
  _anchors() { this.env.anchors = this.sess ? this.sess.chunks.flatMap(c => c.lights) : []; }
  endSession() {
    this.touch?.show(false); this.ui?.rhud.stop(); if (this.sess) { this.sess.race?.dispose(); this.sess.chunks.forEach(c => c.dispose()); this.sess = null; } this.menu?.dispose(); this.menu = null; if (!this.physics) return; this.tower.clear(); this.col.clear(); this.physics.reset(); this.physics.onImpact = (e, dv) => this.tower._impact(e, dv); this.fx.clear(); this.player.drops.forEach(d => d.removeFromParent()); this.player.drops = []; this.env.anchors = []; this.ui?.hud.stop(); this.ui?.note.clear(); this.pipe.blur = this.pipe.tension = 0; this.pipe.flash.set(0, 0, 0); this.pc.push.x = this.pc.push.z = 0; this.acc = 0; }
  pause() { if (this.race) { if (this.ui.cur) return this.resume(); if (this.race.over) return; this.input.reset(); this.input.enabled = false; this.input.unlock(); this.ui.show('racepause'); return; } if (!this.state.go(S.PAUSED)) return; this.input.enabled = false; this.input.unlock(); this.touch?.show(false); this.audio.muffle(true); this.audio.play('back'); this.ui.show('pause'); }
  resume() { if (!this.state.go(S.PLAYING)) return; this.input.reset(); this.input.enabled = true; this.input.lock(); this.touch?.show(true, this.race); this.audio.muffle(false); this.ui.hideAll(); this.acc = 0; }

  // ————— Olaylar —————
  bump({ dx, dz, power, cause, sfx, launch, spill, raw }) {
    const s = this.sess; if (!s || s.cine || s.over) return; if (s.race && cause === 'wall') spill = 0; else if (s.race && !raw) { s.race.hurt(s.race.me, { dx, dz, power, cause, sfx, launch, spill }); return; }
    // Darbe gücüne göre üstten 1-2 eşya fırlar. Son eşya yalnızca sert darbede düşer.
    let n = spill ?? (power >= 3.6 && this.tower.count > 3 ? 2 : power >= 1.9 ? 1 : 0); if (spill === undefined && power < 3 && (this.tower.count <= 1 || this.save.d.settings.assist >= 2)) n = 0;
    if (n && s.spillCool <= 0 && this.tower.spill(n, dx, dz, this.pc, this.player.yaw)) { s.spillCool = 1; if (!this._caughtTip) { this._caughtTip = true; this.ui.hud.hint('Eşya havada! Yere değmeden <b>altına koş</b>, geri kap.'); } }
    this.pc.knock(dx, dz, power * 1.25); if (launch) this.pc.launch(launch); this.tower.stack.impulse(dx, dz, s.race ? Math.min(.8, power * .2) : Math.min(2.9, power * .62)); this.rig.shake(.22 + power * .09); s.panic = Math.min(1, s.panic + .2 + power * .05); this.player.squashV -= 2;
    const p = this.pc.pos; if (sfx) this.audio.play(sfx, { x: p.x, z: p.z }); this.audio.play(power > 3 ? 'scream' : 'oops', { gap: .5, vol: .8 }); if (CAUSE[cause]) this.fx.text(pick(CAUSE[cause]), { x: p.x + dx * .8, y: 2.7, z: p.z + .4 }, { color: '#ffd23f', size: .52 }); this.fx.sparkle({ x: p.x - dx * .3, y: 1, z: p.z - dz * .3 }, '#fff3c4', 14, 4, .2);
    if (cause === 'cat') this.achieve('kedi'); if (cause === 'punch') this.achieve('boks');
  }
  _onDetach(list) { const s = this.sess; if (!s) return; s.near = false; this.audio.play('fall'); this.audio.play('panic', { vol: .9 }); s.panic = 1; if (list.some(n => n.ref.type === 'hoparlor')) this.audio.play('speakerSolo'); this.hitstop = Math.max(this.hitstop, .05); }
  _onBreak(type, pos) {
    const s = this.sess, d = ITEMS[type]; if (!s) return; s.score.addBroken(type); this.audio.play(d.sound, { x: pos.x, z: pos.z, gap: .02 }); this.hitstop = Math.max(this.hitstop, .085); this.rig.shake(.5); this.pipe.setFlash('#ff2a1a', .85); s.panic = 1;
    const msg = `${d.value.toLocaleString('tr-TR')} ₺ - ${pick(d.msgs)}`; this.fx.text(`-${fmt(d.value)}`, { x: pos.x, y: Math.max(1.1, pos.y + .8), z: pos.z }, { color: '#ff5a4d', size: .6, life: 1.8 }); this.ui.note.disaster(msg); if (s.race) return;
    s.combo = s.comboT > 0 ? s.combo + 1 : 1; s.comboT = 2.4; if (s.combo >= 2) { s.score.comboMax = Math.max(s.score.comboMax, s.combo); this.audio.play('combo', { gap: .6 }); this.rig.shake(.5); this.ui.note.combo(s.combo); this.player.squashV += 4; } if (s.combo >= 3) this.achieve('kombo');
    if (type === 'akvaryum') this.achieve('nemo'); if (s.score.broken.filter(t => t === 'cay').length >= Math.max(1, s.def.items.filter(t => t === 'cay').length) && type === 'cay') this.achieve('bardak'); if (s.bossCool <= 0) { s.bossCool = 9; setTimeout(() => { if (this.sess === s) { this.ui.note.boss(say('break')); this.audio.play('phone', { vol: .6 }); } }, 900); }
  }
  _nearMiss() { const s = this.sess, p = this.pc.pos; s.score.near++; s.nearCool = 3.5; this.audio.play('save'); this.fx.sparkle({ x: p.x, y: 2.6, z: p.z }, '#ffd23f', 70, 6, .2); this.pipe.setFlash('#ffc629', .5); this.ui.note.nearMiss(NEAR_BONUS); if (s.score.near >= 5) this.achieve('olum'); if (s.bossCool <= 0 && Math.random() < .5) { s.bossCool = 10; this.ui.note.boss(say('save')); } }
  achieve(id) { const d = this.save.d; if (d.ach[id]) return; d.ach[id] = Date.now(); this.save.save(); this.ui.note.achievement(ACHIEVEMENTS.find(a => a.id === id)); this.audio.play('buy'); }

  // ————— Döngü —————
  start() {
    if (this.running) return; this.running = true;
    // Sekme arkadayken tarayıcı kareleri durdurur. Çevrimiçi yarış herkes için donmasın diye simülasyonu işçi saatiyle sürdür.
    try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),40)'], { type: 'text/javascript' }))); w.onmessage = () => { if (document.hidden && this.room.online && this.race) { const n = performance.now(), dt = Math.min(.1, (n - (this._bg || n)) / 1000); this._bg = n; this.last = n; if (dt > 0) this.tick(dt); } else this._bg = 0; }; } catch (e) { console.warn('Arka plan saati yok', e); }
    this.last = performance.now(); this.pipe.renderer.setAnimationLoop((t) => this._frame(t)); }
  _frame(t) { const raw = Math.max(0, (t - this.last) / 1000); this.last = t; this.perf.frame(raw); this.tick(Math.min(raw, .1)); this.pipe.render(Math.min(raw, .1), this.time); }
  // dt saniyelik simülasyon + görsel güncelleme (test ortamı bunu doğrudan da çağırabilir)
  tick(dt) {
    this.time += dt; this.frameNo++; if (this.state.is(S.PAUSED)) { this.input.takeJump(); return; }
    let sdt = dt; if (this.race) this.hitstop = 0; if (this.hitstop > 0) { this.hitstop -= dt; sdt = dt * .04; } const st = this.tower.stack, slow = this.sess && !this.sess.over && st.count !== 0 && !this.race && st.lean > 66 / DEG && this.tower.count ? .62 : 1; this.timeScale += (slow - this.timeScale) * (1 - Math.exp(-9 * dt)); sdt *= this.timeScale;
    this.acc = Math.min(this.acc + sdt, .12); while (this.acc >= DT) { this.acc -= DT; this._step(); } this._visual(sdt, dt, this.acc / DT);
  }
  _step() {
    const s = this.sess, pc = this.pc, st = this.tower.stack; this.n = (this.n || 0) + 1; let inp;
    if (this.menu) { inp = { mx: 0, mz: 0, ctrl: this.menu.input(st) }; } else inp = this.input.enabled ? this.input.read(DT) : { mx: 0, mz: 0, ctrl: 0 };
    if (s) {
      s.danger = Math.max(0, s.danger - DT * 2.4); s.wind = 0; pc.push.x = pc.push.z = 0; pc.surface = 'normal'; const locked = s.cine || s.over || s.race?.locked; if (locked) { inp.mx = inp.mz = inp.ctrl = 0; inp.sprint = false; this.input.takeJump(); } else inp.jump = this.input.takeJump(); s.race?.pre(inp, s, DT);
      for (const c of s.chunks) { const vis = c.z0 > pc.pos.z - 46 && c.z1 < pc.pos.z + 18; if (s.race) { if (vis !== c.vis) { c.vis = vis; c.group.visible = vis; c.hazards.forEach(h => h.group.visible = vis); } c.update(DT, this.world); } else { if (vis !== c.vis) { c.vis = vis; c.group.visible = vis; c.hazards.forEach(h => h.group.visible = vis); c.pickups.forEach(p => { if (p.mesh) p.mesh.visible = vis; }); } if (vis) c.update(DT, this.world); } if (pc.ground && pc.pos.y < .05) for (const z of c.zones) if (((pc.pos.x - z.x) / z.rx) ** 2 + ((pc.pos.z - z.z) / z.rz) ** 2 < 1) pc.surface = 'ice'; }
      this.col.dynamic = s.chunks.filter(c => c.vis || s.race).flatMap(c => c.hazards.flatMap(h => h.shapes)); pc.push.x += s.wind * 2.4;
    }
    const wasIce = pc.slipAmt < .3; if (!this.menu) pc.step(DT, inp, this.col, this.onShapeHit); else pc.prev = { ...pc.pos };
    if (s?.race) s.race.step(DT); if (!this.sess || this.sess !== s) return;
    if (pc.jumped) { this.player.jump(); this.audio.play('jump'); this.fx.dust(pc.pos, '#e8dcc6', 5, .35); } if (pc.landed) { this.player.land(pc.landed); this.audio.play('land', { vol: Math.min(1, pc.landed / 8) }); this.fx.dust(pc.pos, '#e8dcc6', 9, .45, 1.8); this.rig.shake(Math.min(.22, pc.landed * .022)); st.impulse(-pc.vel.x * .02, -pc.vel.z * .02, pc.landed * .09); }
    if (s && pc.surface === 'ice' && wasIce && pc.speed > 2) { this.audio.play('slip', { gap: .9 }); s.panic = Math.min(1, s.panic + .12); } if (s && pc.pos.y < -.75) this._fellInPool();
    // Kuleye giden kuvvetler
    const k = s?.race?.me.grace > 0 ? .06 : .27, shaky = pc.sprinting && pc.ground ? .5 : 0, ctrl = inp.ctrl; this.tower.step(DT, { ax: pc.acc.x * k + Math.sin(this.n * .11) * shaky, az: pc.acc.z * k, ay: clamp(pc.acc.y * .5, -6, 14), ctrl, windX: s ? s.wind * 3.1 : 0, windZ: 0, grip: pc.stun > 0 && !s?.race ? .92 : 1 }, pc, this.player.yaw);
    if (s?.quake > 0) { s.quake -= DT; if (this.n % 14 === 0) st.impulse(Math.random() - .5, Math.random() - .5, .55); if (this.n % 10 === 0) this.rig.shake(.1); }
    if (this.n % 2 === 0) { this.tower.syncPhysics(pc, this.player.yaw); this.physics.step(1 / 60, pc, (p) => { this.audio.play('wetstep', { x: p.x, z: p.z }); this.fx.splash(p, '#7fd4ff', 4, 1); }); }
    if (s && !s.cine) { if (this.n % 6 === 0 && st.nodes.length) this._wallTouch(); this._rules(DT, inp); }
  }
  _wallTouch() { const st = this.tower.stack, p = this.pc.pos, b = this.tower.baseY(p); st.nodes.forEach((n, i) => { const h = this.col.itemHit(p.x + n.cx, b + n.cy, p.z + n.cz, n.r * .8); if (h) { st.push(i, h.nx, h.nz, Math.min(1.1, .25 + h.d * 3)); this.audio.play('clink', { gap: .25, vol: .7 }); } }); }
  _fellInPool() { const pc = this.pc, s = this.sess; this.audio.play('splash'); this.fx.splash({ x: pc.pos.x, y: 0, z: pc.pos.z }, '#8fe0ff', 60, 6); pc.pos.x = clamp(pc.safe.x, -4.6, 4.6); pc.pos.z = pc.safe.z; pc.pos.y = .3; Object.assign(pc.vel, { x: 0, y: 6, z: 0 }); pc.prev = { ...pc.pos }; pc.ground = false; pc.acc.x = pc.acc.y = pc.acc.z = 0; if (!s.over && !s.cine) { this.bump({ dx: Math.random() - .5, dz: .6, power: 3, cause: 'pool' }); this.achieve('havuz'); } }
  // Oyun kuralları: süre, ucuz atlatma, panik, toplama, teslimat, yenilgi
  _rules(dt, inp) {
    const s = this.sess, pc = this.pc, st = this.tower.stack, sc = s.score, p = pc.pos; if (s.over) { s.over += dt; if (s.over > 3.1 && !s.ended) { s.ended = true; this._finishRun(false); } return; }
    s.spillCool -= dt; if (s.race) { this._raceRules(dt); return; }
    if (s.intro > 0) s.intro -= dt; else sc.time += dt; s.comboT -= dt; s.nearCool -= dt; s.bossCool -= dt; if (s.comboT <= 0) s.combo = 0; sc.dist = Math.max(sc.dist, -p.z - 4.5); if (pc.speed > .5) { s.moveT += dt; if (pc.sprinting) s.sprintT += dt; }
    if (st.nodes.length) { if (st.lean > NEAR_FALL && s.nearCool <= 0) { if (!s.near) this.audio.play('gasp'); s.near = true; } if (s.near && st.lean < .66) { s.near = false; this._nearMiss(); } if (st.lean > 1 && this.n % 40 === 0 && Math.random() < .5) this.audio.play('creak', { gap: .3 }); if (st.lean > 1.15) this.audio.play('panic', { gap: 1.6, vol: .7 }); }
    const quick = clamp(Math.hypot(pc.acc.x, pc.acc.z) / 30, 0, 1), tgt = clamp(Math.max(st.lean * DEG / 82, s.danger * .75) + quick * .25 + (sc.left < 15 ? .15 : 0), 0, 1); s.panic += tgt > s.panic ? (tgt - s.panic) * Math.min(1, dt * 3.4) : -Math.min(s.panic - tgt, dt * .27);
    this.tower.updateLoose(pc); for (const c of s.chunks) if (c.vis) for (const k of c.pickups) if (k.mesh && Math.hypot(k.x - p.x, k.z - p.z) < .85 && p.y < 1.4) { disposeTree(k.mesh); k.mesh = null; sc.packages++; this.audio.play('pickup'); this.fx.sparkle({ x: k.x, y: .8, z: k.z }, '#ffd23f', 40, 4); this.fx.text(`+${fmt(PACKAGE_BONUS)}`, { x: k.x, y: 1.6, z: k.z }, { color: '#ffd23f' }); if (!s.endless && sc.packages === sc.packTotal) this.achieve('paket'); }
    if (sc.overtime > 0 && !s.lateSaid) { s.lateSaid = true; this.ui.note.boss(say('late')); this.ui.note.big('SÜRE DOLDU!', 'Bahşiş eriyor, müşteri şikâyet yazıyor.', 'bad'); this.audio.play('alarm'); }
    if (s.endless) this._endless(dt); else { p.z = Math.min(p.z, -.5); this._tutorial(); if (p.z < s.trigger && Math.abs(p.x) < 4.7 && this.tower.count && pc.ground && !this.physics.loose.length) { this._deliver(); return; } }
    if (!this.tower.count && !this.physics.loose.length) this._gameOver(s.endless ? 'TEPSİ BOMBOŞ!' : 'TESLİM EDİLECEK BİR ŞEY KALMADI!'); else if (sc.overtime > 50) this._gameOver('MÜŞTERİ VAZGEÇTİ!');
  }
  _raceRules(dt) {
    const s = this.sess, pc = this.pc, st = this.tower.stack; if (!s.race.locked) s.score.time += dt; s.comboT -= dt; s.nearCool -= dt; if (s.comboT <= 0) s.combo = 0; const tgt = clamp(Math.max(this.tower.count ? st.lean * DEG / 82 : 0, s.danger * .6), 0, 1); s.panic += tgt > s.panic ? (tgt - s.panic) * Math.min(1, dt * 3.4) : -Math.min(s.panic - tgt, dt * .4);
    if (s.race.me.fin) pc.pos.z = Math.min(pc.pos.z, s.trigger); else { pc.pos.z = Math.min(pc.pos.z, -.5); } this.tower.updateLoose(s.race.me.fin ? { ...pc, pos: { x: 99, y: 0, z: 99 } } : pc);
  }
  _endless(dt) {
    const s = this.sess, d = s.dir, p = this.pc.pos; d.update(p.z); p.z = Math.min(p.z, d.minZ); const seg = Math.max(0, Math.floor(-p.z / 50)); if (seg > s.segment) { s.segment = seg; const th = d.themeAt(seg); this.env.set(th, false); this.pipe.bloom.strength = th.bloom; this.audio.ambience(th.id); const cf = this.tower.stack.config; cf.stability = Math.max(1.0, cf.stability - .015); cf.sway = Math.min(1.5, cf.sway + .06); this.audio.play('go'); let sub = th.name; if (this.tower.count < 6) { const t = d.nextItem(this.tower.types()); this.tower.add(t); s.score.itemsTotal++; sub += ` · Yeni eşya: ${ITEMS[t].name}`; } this.ui.note.big(`${seg * 50} METRE!`, sub, 'good'); if (seg >= 6) this.achieve('maraton'); }
    s.eventT -= dt; if (s.eventT < 0) { s.eventT = 22 + Math.random() * 14; const e = Math.floor(Math.random() * 3); if (e === 0) { this.ui.note.big('DEPREM TATBİKATI!', 'Tatbikat ama gerçekten sallanıyor.', 'warn'); this.audio.play('alarm'); setTimeout(() => { if (this.sess === s) { s.quake = 1.9; this.audio.play('quake'); } }, 1500); } else if (e === 1) { this.ui.note.big('BAHŞİŞ YAĞMURU!', '+3 ucuz atlatma değerinde teselli.', 'good'); s.score.packages++; this.audio.play('cash'); for (let i = 0; i < 3; i++) this.fx.confetti({ x: i * 2 - 2, y: 5, z: p.z - 3 }, 40, 2, 2); } else { this.ui.note.boss('Müdür: "Neredesin? Ben niye sonsuz bir koridordayım?"'); this.audio.play('phone'); } }
  }
  _tutorial() { const s = this.sess; if (s.def.id !== 1) return; const z = -this.pc.pos.z, H = [[0, 'move', '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> ile yürü. Ani dönüşler kuleyi savurur.'], [9, 'bal', 'Kule yatınca <kbd>Q</kbd> / <kbd>E</kbd> ile <b>ters tarafa</b> bastır. Fare ince ayar yapar.'], [31, 'ice', 'Su birikintisi kaydırır. Etrafından dolaş ya da düz geç.'], [47, 'robot', 'Robot kızınca ünlem çıkar. Kenara çekil veya <kbd>Boşluk</kbd> ile üstünden atla.'], [64, 'jump', 'Bavulların üstünden <kbd>Boşluk</kbd> ile zıpla.'], [80, 'cat', 'Kırmızı şerit yanarsa bekle: kedi geliyor.'], [96, 'door', 'Kapı ritmini izle, yeşil ışıkta geç.'], [114, 'sprint', '<kbd>Shift</kbd> hızlandırır ama kuleyi sallar.'], [132, 'end', 'Eşyaları sarı yükleme alanına götür.']]; if (H[s.tut] && z >= H[s.tut][0]) { this.ui.hud.hint(this.touch ? touchText(H[s.tut][2]) : H[s.tut][2]); s.tut++; } }
  _deliver() {
    const s = this.sess, sc = s.score; s.remaining = this.tower.types(); s.result = sc.finalize(true, s.remaining); s.cineT = 0; this.audio.play('cheer'); this.touch?.show(false); this.ui.hud.stop(); this.ui.note.big(sc.broken.length ? 'TESLİM EDİLDİ!' : 'KUSURSUZ TESLİMAT!', sc.broken.length ? 'Sağ kalanlar kamyona.' : 'Kimse buna inanmayacak.', 'good'); this.pipe.blur = this.pipe.tension = 0;
    s.cine = new DeliveryCinematic({ truck: s.finish.truck, garage: s.finish.garageNode, tower: this.tower, player: this.pc, fx: this.fx, audio: this.audio, rig: this.rig, world: this.world, onDone: () => this._finishRun(true) });
  }
  _gameOver(why) { const s = this.sess; if (s.over || s.cine) return; s.over = .001; s.why = why; this.audio.stopMusic(); this.audio.play('trombone'); this.touch?.show(false); this.ui.note.big(why, s.endless ? `${Math.floor(s.score.dist)} metre dayandın.` : this.touch ? 'Fiş yazdırılıyor…' : 'R: hemen yeniden dene', 'bad'); this.ui.hud.dim(); this.tower.dropAll(this.pc, this.player.yaw); }
  _finishRun(success) {
    const s = this.sess, d = this.save.d; if (!s || s.closed) return; s.closed = true; const r = s.result || s.score.finalize(success, []); const wallet = Math.max(0, r.net) + (r.net <= 0 ? 250 : 0); d.money += wallet; d.broken += r.broken.length; r.wallet = wallet; r.why = s.why; r.endless = s.endless; r.def = s.def;
    if (s.endless) { const e = d.endless; r.record = r.dist > e.dist; e.dist = Math.max(e.dist, Math.floor(r.dist)); e.time = Math.max(e.time, r.time); e.broken = Math.max(e.broken, r.broken.length); r.near = s.score.near * NEAR_BONUS; r.net = Math.round(r.dist * 60) + r.near + r.pack; r.wallet = r.net; d.money += r.net - wallet; }
    else {
      const G = 'FCBAS', o = d.levels[s.def.id] || {}; r.record = success && (!o.grade || G.indexOf(r.grade) > G.indexOf(o.grade) || r.net > (o.net ?? -1e9)); if (success) { d.levels[s.def.id] = { grade: !o.grade || G.indexOf(r.grade) > G.indexOf(o.grade) ? r.grade : o.grade, net: Math.max(r.net, o.net ?? -1e9), time: Math.min(r.time, o.time ?? 1e9), packs: Math.max(r.packages, o.packs || 0) }; d.deliveries++; }
      const old = d.rep; let rp = success ? (r.broken.length === 0 ? 8 : 3 - r.broken.length * 3) : -8; if (r.late) rp -= 4; if (r.grade === 'S') rp += 4; d.rep = clamp(d.rep + rp, 0, 100); r.rep = d.rep - old; if (success && !r.broken.length) { d.perfect++; this.achieve('dengeci'); } if (r.grade === 'S') { d.prestige = true; this.achieve('kariyer'); } if (success && s.moveT > 1 && s.sprintT / s.moveT > .5) this.achieve('hizli'); if (r.delivered.includes('vazo')) this.achieve('muze');
    }
    this.save.save(); this.input.enabled = false; this.input.unlock(); this.state.go(success ? S.LEVEL_COMPLETE : S.GAME_OVER); this.ui.receipt(r); if (success) this.audio.playMusic('menu');
  }

  _visual(sdt, dt, a) {
    const pc = this.pc, s = this.sess, st = this.tower.stack, pp = pc.prev, pos = { x: pp.x + (pc.pos.x - pp.x) * a, y: pp.y + (pc.pos.y - pp.y) * a, z: pp.z + (pc.pos.z - pp.z) * a }; pc.stepLift *= Math.exp(-14 * dt); pos.y -= pc.stepLift; const lean = this.tower.count ? st.lean : 0, risk = this.tower.count ? st.risk : 0, panic = this.menu ? clamp(lean * DEG / 82, 0, 1) : s ? s.panic : 0;
    const bob = Math.abs(Math.sin(this.player.phase)) * .03 * clamp(pc.speed / 4, 0, 1) * (pc.ground ? 1 : 0) + Math.max(-.16, this.player.squash * .35); this.tower.sync(a, pos, this.player.yaw, bob, sdt); this.physics.sync();
    const mode = s?.race?.me.fin ? 'victory' : s?.cine ? (s.cineT > .5 ? 'victory' : null) : s?.over ? 'gameover' : null, look = this.view?.look || (this.menu && Math.sin(this.time * .5) > .55 ? this.pipe.camera.position : this.tower.count ? this.tower.topPos : s?.over ? this.pipe.camera.position : new THREE.Vector3(pos.x, 2, pos.z - 4));
    this.player.update(sdt, { pos, vel: pc.vel, ground: pc.ground, vy: pc.vel.y, slip: pc.slipAmt, lean, leanX: st.leanDirX, leanZ: st.leanDirZ, panic, mode, acc: pc.acc, trayPos: mode === 'gameover' || mode === 'victory' ? null : this.tower.trayPos, trayQuat: this.tower.trayQuat, look, faceYaw: this.menu ? .25 + Math.sin(this.time * .4) * .2 : s?.cine ? .5 : s?.over || s?.race?.me.fin ? 0 : undefined });
    this.tower.tray.visible = !(mode && s.cineT !== undefined && (mode === 'victory' || mode === 'gameover')); if (mode && !s.trayDrop) { s.trayDrop = true; if (mode === 'gameover') this.audio.play('metal'); this.fx.sparkle(this.tower.trayPos, '#dfe8f5', 14, 2); }
    if (this.menu) this.menu.update(dt, this.rig, this.player);
    else if (s) {
      s.race?.visual(sdt, dt, a, pos);
      if (s.cine) { s.cineT += dt; s.cine.update(dt); } else if (s.over || s.race?.me.fin) this.rig.cinematic(dt, new THREE.Vector3(pos.x + 1.1, 1.75, pos.z + 3.9), new THREE.Vector3(pos.x, 1.1, pos.z), 44, 2); else this.rig.follow(dt, pos, pc.vel, st.height, risk, pc.sprinting && pc.speed > 4.6);
      if (s.finish?.truck && !s.cine) animIdleTruck(s.finish.truck, this.time, this.fx, pos.z); this._steps(sdt, pos); this.pipe.blur = pc.sprinting && pc.speed > 5 && !s.cine ? 1 : 0; this.pipe.tension = s.cine || s.over ? 0 : clamp((risk - .5) * 2, 0, 1); if (risk > .72 && !s.over && this.tower.count && Math.random() < dt * 24) this.fx.add.emit(pos.x + (Math.random() - .5) * 1.4, 1 + Math.random() * 2, pos.z + (Math.random() - .5), { color: '#ff5a2a', life: .4, vy: 1.6, size: .14, a: .7 });
    }
    this.fx.update(sdt); this.env.update(dt, this.menu ? { x: 0, z: 0 } : pos); this.audio.listener.x = pos.x; this.audio.listener.z = pos.z; this.audio.update(dt, { playing: !!s && !s.over && !s.cine, risk, panic });
    this.player.headPos(this.head); this.pipe.face = s && !s.cine && !s.over && this.ui.hud.faceVisible ? { visible: true, rect: this.ui.hud.faceRect(), head: this.head, yaw: this.player.yaw } : null; if (this.pipe.face) this.pipe.faceBg.set(panic > .7 ? '#e63946' : panic > .4 ? '#ff8a1f' : '#ffc629');
    if (s?.race && !s.closed) { this.ui.rhud.update(s.race.hud(), this.time, this.touch, this.room.weak); }
    if (s && !s.cine && !s.closed) this.ui.hud.update(dt, { s, stack: st, risk, panic, count: this.tower.count, loose: this.physics.loose, rule: RULE_SECONDS, dist: s.endless ? s.score.dist : Math.max(0, -(s.trigger - pc.pos.z)), total: s.endless ? 1 : -(s.trigger + 4.5), touch: this.touch, fps: this.perf.fps, stats: this.pipe.stats, tier: this.perf.info.name, bodies: this.physics.counts() });
  }
  _steps(dt, pos) { const k = Math.floor(this.player.phase / Math.PI); if (k !== this.stepK && this.pc.ground && this.pc.speed > .8) { this.audio.play(this.pc.surface === 'ice' ? 'wetstep' : 'step', { vol: .5 + this.pc.speed * .05, f: { terrace: 420, lobby: 620 }[this.env.theme.id] || 900 }); if (this.pc.sprinting) this.fx.dust(pos, '#d9cbb2', 2, .28); if (this.pc.surface === 'ice') this.fx.splash(pos, '#bfe9ff', 6, 1.6); } this.stepK = k; }
}
function animIdleTruck(T, t, fx, pz) { const u = T.userData.truck; if (Math.abs(T.position.z - pz) > 45) return; const on = Math.sin(t * 7) > 0; u.blink.forEach(b => b.material.color.setRGB(on ? 4 : .4, on ? 1.5 : .16, on ? .1 : 0)); u.open = Math.min(1, u.open + .02); u.doors.forEach(d => d.rotation.y = d.userData.s * u.open * 2); u.body.position.y = Math.sin(t * 38) * .008; if (Math.random() < .12) fx.soft.emit(T.position.x + 1.1, .5, T.position.z + 2.3, { color: '#9a94a2', life: 1.1, vx: .2, vy: .6, vz: .8, size: .22, grow: .9, drag: 1, a: .35 }); }
