// Klavye + fare. Oyun mantığı yalnızca read() çıktısını kullanır.
const MOVE = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
export class InputManager {
  constructor(canvas) {
    this.canvas = canvas; this.keys = new Set(); this.jumpQ = false; this.mouse = 0; this.enabled = false; this.sensitivity = 1; this.actions = {}; this.lockWanted = false; this.touch = null;
    addEventListener('keydown', e => {
      if (e.target instanceof HTMLInputElement && e.target.type !== 'range') return;
      if (this.enabled && (MOVE[e.code] || e.code === 'Space')) e.preventDefault();
      if (e.repeat) return; this.keys.add(e.code); if (e.code === 'Space') this.jumpQ = true;
      this.actions[e.code]?.(e);
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => { this.reset(); this.actions.blur?.(); });
    addEventListener('mousemove', e => { if (this.enabled && !this.touch) this.mouse = Math.max(-1, Math.min(1, this.mouse + (e.movementX || 0) * .0062 * this.sensitivity)); });
    document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && this.lockWanted) { this.lockWanted = false; this.actions.unlocked?.(); } });
    canvas.addEventListener('click', () => { if (this.enabled) this.lock(); }); canvas.addEventListener('mousedown', (e) => { if (this.enabled && document.pointerLockElement) this.actions[e.button === 2 ? 'fire2' : 'fire']?.(); }); canvas.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('wheel', e => { if (this.enabled && document.pointerLockElement && performance.now() - (this._wh || 0) > 130) { this._wh = performance.now(); this.actions.wheel?.(e.deltaY > 0 ? 1 : 0); } }, { passive: true });
  }
  on(code, fn) { this.actions[code] = fn; }
  // Fare imleci oyunda gizlenir; tarayıcı izin vermezse oyun yine de çalışır.
  lock() { if (this.touch || document.pointerLockElement) return; try { const p = this.canvas.requestPointerLock?.(); p?.then?.(() => { this.lockWanted = true; }, () => { }); } catch { } }
  unlock() { this.lockWanted = false; if (document.pointerLockElement) document.exitPointerLock(); }
  reset() { this.keys.clear(); this.jumpQ = false; this.mouse = 0; this.touch?.reset(); }
  read(dt) {
    let mx = 0, mz = 0; for (const k of this.keys) if (MOVE[k]) { mx += MOVE[k][0]; mz += MOVE[k][1]; } mx = Math.sign(mx); mz = Math.sign(mz); const T = this.touch; if (T && (T.x || T.y)) { mx = T.x; mz = T.y; }
    const q = (this.keys.has('KeyE') ? 1 : 0) - (this.keys.has('KeyQ') ? 1 : 0) + (T ? T.bal : 0); this.mouse *= Math.exp(-2.6 * dt);
    return { mx, mz, sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || !!T?.run, jumpHeld: this.keys.has('Space') || !!T?.jump, jump: false, ctrl: Math.max(-1, Math.min(1, q + this.mouse * .8)) };
  }
  takeJump() { const j = this.jumpQ; this.jumpQ = false; return j; }
}
