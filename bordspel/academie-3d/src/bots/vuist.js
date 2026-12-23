// De "vuistregel"-bot: vaste, eenvoudige regels voor elke keuze. Snel genoeg om er duizenden
// partijen per seconde mee uit te spelen, dus ook de basis voor de zoekende bot.
import { BEURTEN, BOEKKOST, OPBRENGST, RUIL, besteBetaling, boekenOp, telDoel, telBonus, bonusPunten, tekort } from '../engine/motor.js';
import { kaartGegevens, legWaarde } from './schat.js';

// Eigen beurten tot het einde van het spel, de huidige inbegrepen.
export function beurtenOver(s, p) {
  let t = s.sp[p].blok;
  for (let r = s.ronde + 1; r < 4; r++) t += BEURTEN[r];
  return t;
}

// Hoe nuttig is elk soort idee nu? Kijkt naar wat er ontbreekt voor de kaarten in de hand.
export function behoefte(R, s, p, T) {
  const q = s.sp[p];
  const f = q.idee;
  const w = [0.35, 0.35, 0.35, 0.35, 0.35];
  if (T <= 1) return [0.01, 0.01, 0.01, 0.01, 0.01];
  for (const c of q.hand) {
    const k = R.kaarten[c];
    if (k.kostTot === 0) continue;
    const nut = 0.35 + 0.06 * k.vp;
    if (k.of) {
      if (!k.kost.some((v, i) => v && f[i])) for (let i = 0; i < 5; i++) if (k.kost[i]) w[i] += nut * 0.8;
      continue;
    }
    for (let i = 0; i < 5; i++) if (k.kost[i] > f[i]) w[i] += nut;
    if (k.wild) for (let i = 0; i < 5; i++) w[i] += 0.12;
  }
  for (let i = 0; i < 5; i++) w[i] -= 0.1 * f[i];
  return w;
}

// Waarde van een extra kaart in de hand.
export function kaartInHand(R, g, s, p, c, T) {
  const k = R.kaarten[c];
  const q = s.sp[p];
  let best = -9;
  for (const r of k.rijen) {
    const len = q.rijen[r].length;
    if (len >= 5) continue;
    const w = legWaarde(R, g, k, r, len, Math.max(1, T - 1 - Math.min(2, tekort(k, q.idee))), s.ronde) - 0.5 * BOEKKOST[len];
    if (w > best) best = w;
  }
  return best - 0.8 * tekort(k, q.idee) - 0.35 * k.kostTot;
}

// Doelen en bonussen die van boeken afhangen: hoeveel is een boek op deze plaats extra waard?
function boekGewicht(R, s, p, r, i) {
  const q = s.sp[p];
  const x = q.rijen[r][i];
  const k = R.kaarten[x.c];
  let w = 1;
  for (let d = s.ronde; d < 4; d++) {
    const doel = R.doelen[s.doelen[d]];
    const g = d === s.ronde ? 0.9 : 0.25;
    if (doel.tel === 'boekenRij' && doel.x === r) w += g;
    else if (doel.tel === 'boekenTrad' && (k.trad === doel.x || k.trad === 4)) w += g;
    else if (doel.tel === 'tradBoek' && (k.trad === doel.x || k.trad === 4) && x.e === 0) w += g * 1.5;
    else if (doel.tel === 'sets') {
      let n = 0;
      for (const y of q.rijen[r]) n += y.e;
      if (n === telDoel(R, s, p, doel)) w += g;
    }
  }
  return w + 0.03 * (k.cap - x.e);
}

function besteVan(opt, f) {
  let b = 0;
  let bv = -1e9;
  for (let i = 0; i < opt.length; i++) {
    const v = f(opt[i], i);
    if (v > bv) { bv = v; b = i; }
  }
  return b;
}

export class Vuist {
  // eps: kans op een willekeurige hoofdactie. ruis: spreiding op de waardering van hoofdacties.
  constructor(R, { eps = 0, ruis = 0, kans = Math.random } = {}) {
    this.R = R;
    this.eps = eps;
    this.ruis = ruis;
    this.kans = kans;
  }

  // Kies de opzet: welke startkaarten en ideeën houden, en welk levenswerk.
  opzet(s, p) {
    const R = this.R;
    const g = kaartGegevens(R, s.n);
    const o = s.sp[p].opzet;
    let best = null;
    let bw = -1e9;
    for (let m = 0; m < 32; m++) {
      const kr = o.kaarten.filter((_, i) => m & (1 << i));
      const plaats = 5 - kr.length;
      const nood = [0, 0, 0, 0, 0];
      let w = 0;
      const op = kr.map((c) => {
        const k = R.kaarten[c];
        let v = -9;
        for (const r of k.rijen) v = Math.max(v, legWaarde(R, g, k, r, 0, 24, 0));
        return { k, v };
      }).sort((a, b) => b.v - 0.9 * b.k.kostTot - (a.v - 0.9 * a.k.kostTot));
      op.forEach(({ k, v }, j) => {
        w += (v - 0.95 * k.kostTot) * [1, 0.85, 0.6, 0.35, 0.2][j];
        for (let i = 0; i < 5; i++) nood[i] += (k.of ? 0.5 : 1) * k.kost[i] * [1, 0.7, 0.4, 0.2, 0.1][j];
      });
      const orde = [0, 1, 2, 3, 4].sort((a, b) => nood[b] - nood[a] || a - b);
      const idee = [0, 0, 0, 0, 0];
      for (let i = 0; i < plaats; i++) { idee[orde[i]] = 1; w += 0.9 + Math.min(1, nood[orde[i]]) * 0.9; }
      if (w > bw) { bw = w; best = { kaarten: kr, idee }; }
    }
    let bonus = o.bonus[0];
    let bb = -1e9;
    for (const b of o.bonus) {
      const v = this.bonusVooruit(s, p, b, best.kaarten);
      if (v > bb) { bb = v; bonus = b; }
    }
    return { ...best, bonus };
  }

  // Verwachte punten van een bonuskaart: wat er al ligt plus wat er in deze set gemiddeld nog bijkomt.
  bonusVooruit(s, p, bi, hand = s.sp[p].hand) {
    const R = this.R;
    const b = R.bonussen[bi];
    const T = s.fase === 'opzet' ? 26 : beurtenOver(s, p);
    const nu = s.fase === 'opzet' ? 0 : telBonus(R, s, p, b);
    if (!b.past) {
      if (s.fase === 'opzet') return 3;
      return bonusPunten(b, nu) + 0.3 * (T / 26);
    }
    b.aandeel ??= b.past.reduce((x, y) => x + y, 0) / b.past.length;
    let h = 0;
    for (const c of hand) h += b.past[c];
    const nog = 0.42 * T;
    const verwacht = nu + 0.7 * h + Math.max(0, nog - 0.7 * hand.length) * b.aandeel * 1.15;
    const lo = Math.floor(verwacht);
    return bonusPunten(b, lo) * (1 - (verwacht - lo)) + bonusPunten(b, lo + 1) * (verwacht - lo);
  }

  // Punten die een kaart oplevert voor bonussen en doelen.
  extraVoorKaart(s, p, k, r) {
    const R = this.R;
    const q = s.sp[p];
    let w = 0;
    for (const bi of q.bonus) {
      const b = R.bonussen[bi];
      if (b.past && b.past[k.i]) {
        if (b.per) w += b.per;
        else {
          const n = telBonus(R, s, p, b);
          const top = b.trap[b.trap.length - 1];
          if (n < top[0]) w += (top[1] / top[0]) * 0.9;
        }
      }
    }
    for (let d = s.ronde; d < 4; d++) {
      const doel = R.doelen[s.doelen[d]];
      const g = d === s.ronde ? 1 : 0.35;
      if (doel.tel === 'rij' && doel.x === r) w += g;
      else if (doel.tel === 'totaal') w += g * 0.7;
      else if (doel.tel === 'maat' && k.maat >= doel.van && k.maat <= doel.tot) w += g;
      else if ((doel.tel === 'boekenTrad' || doel.tel === 'tradBoek') && (k.trad === doel.x || k.trad === 4)) w += g * 0.4;
    }
    return w;
  }

  // Waarde van elke hoofdoptie.
  hoofdWaarden(s, d) {
    const R = this.R;
    const p = d.p;
    const q = s.sp[p];
    const g = kaartGegevens(R, s.n);
    const T = beurtenOver(s, p);
    const boeken = boekenOp(q);
    let vrij = 0;
    for (const rij of q.rijen) for (const x of rij) vrij += R.kaarten[x.c].cap - x.e;
    const totaal = q.idee[0] + q.idee[1] + q.idee[2] + q.idee[3] + q.idee[4];

    // Wat houdt de beste kaarten in de hand tegen?
    let ideeNood = 0;
    let boekNood = 0;
    let handWaarde = 0;
    for (const c of q.hand) {
      const k = R.kaarten[c];
      const te = tekort(k, q.idee);
      let w = -9;
      let eb = 9;
      for (const r of k.rijen) {
        const len = q.rijen[r].length;
        if (len >= 5) continue;
        const v = legWaarde(R, g, k, r, len, Math.max(1, T - 1 - te), s.ronde);
        if (v > w) w = v;
        eb = Math.min(eb, BOEKKOST[len]);
      }
      if (w <= 2) continue;
      handWaarde = Math.max(handWaarde, w - 0.4 * te);
      if (te > 0) ideeNood = Math.max(ideeNood, te);
      if (eb < 9 && eb > boeken) boekNood = Math.max(boekNood, eb - boeken);
    }

    return d.opt.map((o) => {
      if (o.a === 'A') {
        const k = R.kaarten[o.c];
        const len = q.rijen[o.r].length;
        let w = legWaarde(R, g, k, o.r, len, T, s.ronde) + this.extraVoorKaart(s, p, k, o.r);
        w -= BOEKKOST[len] * 1.0;
        w -= k.kostTot * (T > 6 ? 0.35 : 0.1);
        return w;
      }
      if (o.a === 'niet') return 1.5;
      const rij = q.rijen[o.r];
      const len = rij.length;
      const n = OPBRENGST[o.r][len];
      let w = 0;
      for (const x of rij) {
        w += g[x.c].bruin * (T <= 1 && bruinLaat(R.kaarten[x.c]) ? 0 : 1);
      }
      if (o.r === 0) {
        const nood = Math.min(n, Math.max(ideeNood, 0));
        const over = n - nood;
        const spaar = T <= 2 ? 0 : T <= 5 ? 0.25 : totaal > 5 ? 0.2 : 0.7;
        w += nood * (T > 2 ? 1.55 : 0.4) + over * spaar;
        if (RUIL[len] && q.hand.length > 2 && T > 2) w += 0.3;
      } else if (o.r === 1) {
        const m = Math.min(n, vrij);
        const vroeg = T > 16 ? 0.72 : T > 9 ? 0.9 : 1.02;
        w += m * vroeg + (boekNood > 0 && T > 2 ? 1.4 : 0);
        if (RUIL[len] && totaal > 0 && vrij > m) w += T <= 3 ? 1 : 0.35;
        const doel = R.doelen[s.doelen[s.ronde]];
        if (m > 0 && doel.tel.startsWith('boeken')) w += 0.8;
        else if (m > 0 && (doel.tel === 'tradBoek' || doel.tel === 'sets')) w += 0.6;
      } else {
        const h = q.hand.length;
        const per = T <= 2 ? 0.05 : h === 0 ? 2.1 : h === 1 ? 1.35 : h === 2 ? 0.95 : h <= 4 ? 0.6 : 0.3;
        w += n * per * (handWaarde > 5 ? 0.75 : 1.1) * (T < 6 ? 0.7 : 1);
        if (RUIL[len] && boeken > 1 && T > 8) w += 0.2;
      }
      return w;
    });
  }

  kies(s) {
    const d = s.dec;
    const R = this.R;
    const p = d.p;
    const q = s.sp[p];
    const opt = d.opt;
    const T = beurtenOver(s, p);
    switch (d.k) {
      case 'hoofd': {
        if (this.eps && this.kans() < this.eps) return Math.floor(this.kans() * opt.length);
        const w = this.hoofdWaarden(s, d);
        let b = 0;
        let bv = -1e9;
        for (let i = 0; i < w.length; i++) {
          const v = this.ruis ? w[i] + (this.kans() + this.kans() + this.kans() - 1.5) * this.ruis : w[i];
          if (v > bv) { bv = v; b = i; }
        }
        return b;
      }
      case 'extra': {
        const w = this.hoofdWaarden(s, d);
        return besteVan(w, (x) => x);
      }
      case 'betaal': {
        const x = besteBetaling(R.kaarten[d.c], q.idee, behoefte(R, s, p, T).map((v) => v));
        const i = opt.findIndex((o) => o.every((v, j) => v === x[j]));
        return i < 0 ? 0 : i;
      }
      case 'boekkost': case 'kostBoek': case 'ruilBoek': {
        if (d.k !== 'boekkost') {
          const h = q.hand.length;
          let wil;
          if (d.k === 'ruilBoek') wil = T > 6 && h <= 1;
          else if (d.op.dan[0].o === 'trek') wil = T > 4 && h < 6;
          else if (d.op.dan[0].o === 'boek') wil = q.rijen.flat().reduce((a, x) => a + R.kaarten[x.c].cap - x.e, 0) >= 1;
          else wil = T > 2 && (d.op.dan[0].n === 2 ? q.idee.reduce((a, b) => a + b, 0) < 9 : q.idee.reduce((a, b) => a + b, 0) < 3);
          if (!wil) return 0;
        }
        return besteVan(opt, (o) => (o === -1 ? -1e8 : -boekGewicht(R, s, p, o[0], o[1])));
      }
      case 'steen': {
        const w = behoefte(R, s, p, T);
        return besteVan(opt, (o) => (o.her ? 0.5 : o.niks ? 0 : w[o.t] + (o.z < 5 ? 0.02 : 0)));
      }
      case 'soort': {
        const w = behoefte(R, s, p, T);
        return besteVan(opt, (o) => w[o]);
      }
      case 'bewaren': return T <= 4 || behoefte(R, s, p, T)[d.soort] < 0.45 ? opt.indexOf(1) : opt.indexOf(0);
      case 'leg': return besteVan(opt, (o) => boekGewicht(R, s, p, o[0], o[1]));
      case 'trek': {
        const g = kaartGegevens(R, s.n);
        this.gem ??= {};
        const sleutel = s.n;
        this.gem[sleutel] ??= g.reduce((a, _, i) => a + R.kaarten[i].vp, 0) / g.length;
        return besteVan(opt, (o) => (o === 3 ? 4.4 + 0.12 * T : kaartInHand(R, g, s, p, s.open[o], T) + this.extraVoorKaart(s, p, R.kaarten[s.open[o]], R.kaarten[s.open[o]].rijen[0])));
      }
      case 'ruilKaart': {
        if (T <= 2 || q.hand.length < 2) return 0;
        const g = kaartGegevens(R, s.n);
        const nood = Math.max(...behoefte(R, s, p, T));
        const i = besteVan(opt, (c) => (c === -1 ? -1e8 : -kaartInHand(R, g, s, p, c, T)));
        return nood > 0.7 && (q.hand.length > 3 || kaartInHand(R, g, s, p, opt[i], T) < 3.5) ? i : 0;
      }
      case 'ruilIdee': {
        const tot = q.idee.reduce((a, b) => a + b, 0);
        if (T > 3 && tot < 4) return 0;
        const w = behoefte(R, s, p, T);
        return besteVan(opt, (o) => (o === -1 ? -1e8 : -w[o] + 0.05 * q.idee[o]));
      }
      case 'citeer': {
        const g = kaartGegevens(R, s.n);
        const i = besteVan(opt, (c) => (c === -1 ? -1e8 : -kaartInHand(R, g, s, p, c, T)));
        const v = kaartInHand(R, g, s, p, opt[i], T);
        const terug = d.op.dan && d.op.dan.some((x) => x.o === 'trek');
        return T <= 3 || terug || q.hand.length > 2 || v < 4.5 ? i : 0;
      }
      case 'weg': {
        const g = kaartGegevens(R, s.n);
        return besteVan(opt, (c) => -kaartInHand(R, g, s, p, c, T));
      }
      case 'kostIdee': {
        const w = behoefte(R, s, p, T);
        if (d.op.dan[0].o === 'citeerStapel') return T <= 5 || w[opt[1]] < 0.55 || q.idee[opt[1]] > 1 ? 1 : 0;
        if (d.op.dan[0].o === 'trek') {
          const j = besteVan(opt, (o) => (o === -1 ? -1e8 : -w[o] + 0.05 * q.idee[o]));
          return T > 3 && q.hand.length < 5 && w[opt[j]] < 0.75 ? j : 0;
        }
        const i = besteVan(opt, (o) => (o === -1 ? -1e8 : -w[o]));
        return Math.max(...w) - w[opt[i]] > 0.35 ? i : 0;
      }
      case 'verplaats': {
        return besteVan(opt, (o) => (o === -1 ? q.rijen[d.r].length - 1.2 : -q.rijen[o].length + (T > 4 ? 0 : -3)));
      }
      // Een kracht die enkel anderen iets geeft, laten we rusten.
      case 'wil': return opt.indexOf(d.wie && !d.wie.includes(p) ? 0 : 1);
      case 'begin': return Math.max(0, opt.indexOf(p));
      case 'herhaal': {
        const g = kaartGegevens(R, s.n);
        return besteVan(opt, (o) => (o === -1 ? 0 : g[q.rijen[d.r][o].c].bruin));
      }
      case 'bonus': return besteVan(opt, (b) => this.bonusVooruit(s, p, b));
      case 'kies1': {
        const g = kaartGegevens(R, s.n);
        return besteVan(opt, (c) => kaartInHand(R, g, s, p, c, T));
      }
      case 'alleOfHer': return opt.indexOf(d.kan ? 0 : 1);
      default: return 0;
    }
  }

  // Betaling en boeken meteen meegeven, dan hoeft de motor er niet naar te vragen.
  extra(s, i) {
    const d = s.dec;
    const o = d.opt[i];
    if (!o || o.a !== 'A') return null;
    const T = beurtenOver(s, d.p);
    return { betaal: besteBetaling(this.R.kaarten[o.c], s.sp[d.p].idee, behoefte(this.R, s, d.p, T)) };
  }
}

// Krachten die in de allerlaatste beurt niets meer opleveren (ideeën of kaarten pakken).
function bruinLaat(k) {
  if (!k.kracht) return false;
  const o = k.kracht.op[0];
  return o.o === 'idee' || o.o === 'trek' || o.o === 'elkBib' || o.o === 'verplaats' || o.o === 'hergooi' || o.o === 'ververs';
}
