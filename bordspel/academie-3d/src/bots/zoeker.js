// De "zoeker"-bot: probeert elke hoofdactie door de rest van de partij K keer uit te spelen met
// vuistregels. Leert niets vooraf en is dus in elk spel op dezelfde manier te gebruiken.
import { Motor, kloon } from '../engine/motor.js';
import { Vuist } from './vuist.js';
import { verhul } from './denker.js';

export class Zoeker {
  constructor(R, { K = 24, eps = 0.15, kans = Math.random } = {}) {
    this.R = R;
    this.K = K;
    this.kans = kans;
    this.vuist = new Vuist(R, { kans });
    this.spel = new Vuist(R, { eps, ruis: 1.2, kans });
  }

  opzet(s, p) { return this.vuist.opzet(s, p); }

  uitspelen(s, i, p) {
    const c = verhul(this.R, kloon(s), p, this.kans);
    const M = new Motor(this.R, c);
    M.doe(i, this.vuist.extra(s, i));
    while (c.fase === 'spel') {
      const j = this.spel.kies(c);
      M.doe(j, this.spel.extra(c, j));
    }
    let ander = -1e9;
    for (let j = 0; j < c.n; j++) if (j !== p) ander = Math.max(ander, c.eind[j].totaal);
    return c.eind[p].totaal - (c.n > 1 ? ander : 0);
  }

  // Eerst alle opties kort proberen, daarna de helft beste verder uitdiepen (halveren).
  kies(s) {
    const d = s.dec;
    if (d.k !== 'hoofd') return this.vuist.kies(s);
    let over = d.opt.map((_, i) => ({ i, t: 0, n: 0 }));
    let per = Math.max(2, Math.round(this.K / 3));
    while (over.length > 1) {
      for (const o of over) for (let k = 0; k < per; k++) { o.t += this.uitspelen(s, o.i, d.p); o.n++; }
      over.sort((a, b) => b.t / b.n - a.t / a.n);
      if (over.length <= 2) break;
      over = over.slice(0, Math.ceil(over.length / 2));
      per = Math.round(per * 1.6);
    }
    return over[0].i;
  }

  extra(s, i) { return this.vuist.extra(s, i); }
}
