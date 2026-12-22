// Bir seferin muhasebesi: bahşiş, bonuslar, hasar ve performans notu.
import { ITEMS } from '../data/items.js';
export const NEAR_BONUS = 1500, PACKAGE_BONUS = 2500, COMPLAINT = 4000;

export class ScoreKeeper {
  constructor(def) { this.def = def; this.time = 0; this.limit = def.time || Infinity; this.baseTip = def.tip || 0; this.near = 0; this.packages = 0; this.packTotal = (def.chunks || []).filter(c => c[1].pkg).length; this.broken = []; this.delivered = []; this.sprintDist = 0; this.dist = 0; this.catHits = 0; this.comboMax = 0; this.itemsTotal = def.items.length; this.rescued = 0; }
  get left() { return this.limit - this.time; }
  get overtime() { return Math.max(0, -this.left); }
  // Bahşiş süre aşımında saniyede %2 erir
  get tip() { return Math.max(0, Math.round(this.baseTip * (1 - this.overtime * .02))) + this.near * NEAR_BONUS + this.packages * PACKAGE_BONUS; }
  addBroken(type) { this.broken.push(type); }
  finalize(success, remaining) {
    this.delivered = success ? [...remaining] : []; const sum = (l) => l.reduce((a, t) => a + ITEMS[t].value, 0), brokenValue = sum(this.broken), deliveredValue = sum(this.delivered), total = brokenValue + deliveredValue || 1;
    const fee = Math.round(deliveredValue * .3), base = success ? Math.max(0, Math.round(this.baseTip * (1 - this.overtime * .02))) : 0, speed = success && this.left > 0 && isFinite(this.left) ? Math.round(this.left) * 150 : 0, near = this.near * NEAR_BONUS, pack = this.packages * PACKAGE_BONUS, late = this.overtime > 0 ? -COMPLAINT : 0, ratio = brokenValue / total;
    let grade = 'F'; if (success) { if (!this.broken.length) grade = this.overtime > 0 ? 'B' : this.left >= this.limit * .3 ? 'S' : 'A'; else if (ratio <= .25 && !this.overtime) grade = 'B'; else if (ratio < .9) grade = 'C'; }
    return { success, grade, time: this.time, limit: this.limit, broken: [...this.broken], delivered: this.delivered, fee, base, speed, near, nearCount: this.near, pack, packages: this.packages, packTotal: this.packTotal, late, brokenValue, net: fee + base + speed + near + pack + late - brokenValue, dist: this.dist };
  }
}
