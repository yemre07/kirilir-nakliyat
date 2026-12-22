// Merkezî durum makinesi: yalnızca tanımlı geçişlere izin verir.
export const S = { LOADING: 'LOADING', MENU: 'MENU', PLAYING: 'PLAYING', PAUSED: 'PAUSED', LEVEL_COMPLETE: 'LEVEL_COMPLETE', GAME_OVER: 'GAME_OVER' };
const NEXT = {
  LOADING: ['MENU'], MENU: ['PLAYING'], PLAYING: ['PAUSED', 'LEVEL_COMPLETE', 'GAME_OVER', 'PLAYING', 'MENU'],
  PAUSED: ['PLAYING', 'MENU'], LEVEL_COMPLETE: ['MENU', 'PLAYING'], GAME_OVER: ['PLAYING', 'MENU'],
};
export class GameState {
  constructor() { this.current = S.LOADING; this.listeners = new Set(); }
  is(...s) { return s.includes(this.current); }
  onChange(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  go(next) {
    if (!NEXT[this.current].includes(next)) { console.warn(`Geçersiz durum geçişi: ${this.current} -> ${next}`); return false; }
    const prev = this.current; this.current = next; this.listeners.forEach(f => f(next, prev)); return true;
  }
}
