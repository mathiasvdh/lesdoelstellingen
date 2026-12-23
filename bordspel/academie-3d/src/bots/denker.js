// De "denker"-bot: probeert elke optie uit op een kopie, laat de beurt afwerken met de vuistregels
// en beoordeelt de toestand die dan ontstaat met het waardenet.
import { Motor, kloon } from '../engine/motor.js';
import { Vuist } from './vuist.js';
import { AANTAL, kenmerken, puntenNu } from './kenmerken.js';

// Verberg wat deze speler niet kan weten: de volgorde van de stapels en de handen van anderen.
export function verhul(R, s, p, kans) {
  const los = s.stapel;
  const plaatsen = [];
  for (let j = 0; j < s.n; j++) {
    if (j === p) continue;
    const h = s.sp[j].hand;
    for (let i = 0; i < h.length; i++) { los.push(h[i]); plaatsen.push([j, i]); }
  }
  for (let i = los.length - 1; i > 0; i--) {
    const j = Math.floor(kans() * (i + 1));
    const x = los[i]; los[i] = los[j]; los[j] = x;
  }
  for (const [j, i] of plaatsen) s.sp[j].hand[i] = los.pop();
  const bl = s.bStapel;
  const bp = [];
  for (let j = 0; j < s.n; j++) {
    if (j === p) continue;
    const b = s.sp[j].bonus;
    for (let i = 0; i < b.length; i++) { bl.push(b[i]); bp.push([j, i]); }
  }
  for (let i = bl.length - 1; i > 0; i--) {
    const j = Math.floor(kans() * (i + 1));
    const x = bl[i]; bl[i] = bl[j]; bl[j] = x;
  }
  for (const [j, i] of bp) s.sp[j].bonus[i] = bl.pop();
  s.rng = (kans() * 4294967296) >>> 0;
  return s;
}

export class Denker {
  // proef: aantal keer dat elke hoofdoptie wordt uitgeprobeerd (toeval uitmiddelen)
  // temp: spreiding bij het kiezen (0 = altijd de beste), eps: kans op een willekeurige hoofdactie
  // lam: hoe zwaar het resultaat van de sterkste tegenstander meetelt
  // slordig: kans op een willekeurige keuze bij de kleine beslissingen
  constructor(R, net, { proef = 2, temp = 0, eps = 0, lam = 0.5, kans = Math.random, fijn = true, slordig = 0 } = {}) {
    this.R = R;
    this.net = net;
    this.proef = proef;
    this.temp = temp;
    this.eps = eps;
    this.lam = lam;
    this.kans = kans;
    this.fijn = fijn; // ook deelkeuzes met het net beoordelen
    this.vuist = new Vuist(R, { kans });
    this.slordig = slordig;
    this.x = new Float32Array(AANTAL);
  }

  opzet(s, p) { return this.opzetMetNet(s, p); }

  waarde(s, p) {
    if (s.fase === 'einde') {
      let ander = -1e9;
      for (let j = 0; j < s.n; j++) if (j !== p) ander = Math.max(ander, s.eind[j].totaal);
      if (s.n === 1) ander = 0;
      return s.eind[p].totaal - this.lam * ander + (s.eind[p].totaal > ander ? 1 : 0);
    }
    const [ik, ander] = puntenNu(this.R, s, p);
    const y = this.net.vooruit(kenmerken(this.R, s, p, this.x));
    return ik + y[0] * 50 - this.lam * (ander + y[1] * 50);
  }

  // Werk de lopende beurt af met de vuistregels, tot iemand een nieuwe hoofdactie moet kiezen.
  rondAf(M) {
    const s = M.s;
    let k = 0;
    while (s.fase === 'spel' && s.dec.k !== 'hoofd') {
      M.doe(this.vuist.kies(s));
      if (++k > 400) break;
    }
  }

  probeer(s, i, extra, p, n) {
    let t = 0;
    for (let k = 0; k < n; k++) {
      const c = verhul(this.R, kloon(s), p, this.kans);
      const M = new Motor(this.R, c);
      M.doe(i, extra);
      this.rondAf(M);
      t += this.waarde(c, p);
    }
    return t / n;
  }

  kies(s) {
    const d = s.dec;
    const n = d.opt.length;
    if (n === 1) return 0;
    if (d.k === 'hoofd') {
      if (this.eps && this.kans() < this.eps) return Math.floor(this.kans() * n);
      this.laatste = d.opt.map((_, i) => this.probeer(s, i, this.vuist.extra(s, i), d.p, this.proef));
    } else if (this.fijn && FIJN.has(d.k)) {
      this.laatste = d.opt.map((_, i) => this.probeer(s, i, this.vuist.extra(s, i), d.p, 1));
    } else if (this.slordig && d.k !== 'betaal' && this.kans() < this.slordig) return Math.floor(this.kans() * n);
    else return this.vuist.kies(s);
    return this.trek(this.laatste, d.k === 'hoofd' ? this.temp : 0);
  }

  trek(w, temp) {
    let b = 0;
    for (let i = 1; i < w.length; i++) if (w[i] > w[b]) b = i;
    if (!temp) return b;
    const e = w.map((v) => Math.exp((v - w[b]) / temp));
    let u = this.kans() * e.reduce((x, y) => x + y, 0);
    for (let i = 0; i < e.length; i++) { u -= e[i]; if (u <= 0) return i; }
    return b;
  }

  extra(s, i) { return this.vuist.extra(s, i); }

  // Opzet: alle verdelingen van kaarten en ideeën beoordelen met het net.
  opzetMetNet(s, p) {
    const o = s.sp[p].opzet;
    const k5 = [0, 1, 2, 3, 4];
    let best = null;
    let bw = -1e9;
    const proef = kloon(s);
    proef.fase = 'spel';
    for (const q of proef.sp) { q.blok = 8; q.opzet = null; }
    const q = proef.sp[p];
    const bonus = [];
    for (let m = 0; m < 32; m++) {
      const kr = k5.filter((i) => m & (1 << i)).map((i) => o.kaarten[i]);
      for (let f = 0; f < 32; f++) {
        const idee = k5.map((i) => (f >> i) & 1);
        if (kr.length + idee.reduce((a, b) => a + b, 0) !== 5) continue;
        q.hand = kr;
        q.idee = idee;
        q.bonus = [o.bonus[0]];
        const w = this.waarde(proef, p) + (this.temp ? this.kans() * this.temp : 0);
        if (w > bw) { bw = w; best = { kaarten: kr, idee }; }
      }
    }
    for (const b of o.bonus) bonus.push([this.vuist.bonusVooruit(s, p, b, best.kaarten), b]);
    bonus.sort((a, b) => b[0] - a[0]);
    return { ...best, bonus: bonus[0][1] };
  }
}

const FIJN = new Set(['steen', 'leg', 'trek', 'ruilKaart', 'ruilIdee', 'ruilBoek', 'citeer', 'kostBoek', 'kostIdee', 'boekkost', 'extra', 'bonus', 'soort', 'kies1', 'weg', 'herhaal', 'verplaats', 'bewaren', 'wil', 'begin', 'blauw']);
