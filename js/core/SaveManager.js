// localStorage kaydı: rekorlar, para, itibar, kozmetik, başarımlar, ayarlar.
import { DEFAULT_LOOK, COSMETICS } from '../data/cosmetics.js';
const KEY = 'kirilir-nakliyat-3d/v1';
const fresh = () => ({ name: '', money: 0, rep: 50, deliveries: 0, perfect: 0, broken: 0, prestige: false, levels: {}, endless: { dist: 0, time: 0, broken: 0 }, ach: {}, owned: Object.fromEntries(Object.entries(COSMETICS).map(([k, v]) => [k, v.items.filter(i => !i.price).map(i => i.id)])), look: { ...DEFAULT_LOOK }, settings: { music: .6, sfx: .85, muted: false, quality: 'auto', shake: 1, sens: 1, assist: 1 } });
const merge = (a, b) => { for (const k in b) a[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? merge(a[k] || {}, b[k]) : b[k]; return a; };
export class SaveManager {
  constructor() { this.d = fresh(); try { const s = localStorage.getItem(KEY); if (s) merge(this.d, JSON.parse(s)); } catch (e) { console.warn('Kayıt okunamadı, sıfırdan başlanıyor.', e); } }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch (e) { console.warn('Kayıt yazılamadı', e); } }
  reset() { const s = this.d.settings; this.d = fresh(); Object.assign(this.d.settings, s); this.save(); }
  get repTitle() { const r = this.d.rep; return r >= 90 ? 'Efsane Kurye' : r >= 70 ? 'Güvenilir Kurye' : r >= 45 ? 'Şüpheli Kurye' : r >= 20 ? 'Sakar Kurye' : 'Sigorta Kâbusu'; }
}
