// Zet een speltoestand om in een rij getallen (kenmerken) voor het waardenet.
// De kenmerken verwijzen nooit naar een aparte kaart of naar een thema: enkel naar opbrengsten,
// plaatsen, punten, doelen. Zo is de leerprocedure in elke regelset dezelfde.
import { BOEKKOST, OPBRENGST, RUIL, tekort, telDoel, telBonus, bonusPunten, verdeelDoelpunten } from '../engine/motor.js';
import { kaartGegevens, legWaarde, kansToets } from './schat.js';
import { beurtenOver } from './vuist.js';

// Opbrengst per keer als [idee, boek, kaart, punt, voordeel voor anderen].
function vec(R, ops, uit, f = 1) {
  for (const op of ops || []) {
    const n = op.n || 1;
    switch (op.o) {
      case 'idee': {
        const soorten = op.t === '*' ? 5 : Array.isArray(op.t) ? op.t.length : 1;
        const kans = op.uit === 'bib' ? (soorten === 5 ? 1.1 : 0.55 + 0.2 * (soorten - 1)) : soorten === 5 ? 1.2 : 1;
        uit[0] += f * kans * n;
        break;
      }
      case 'bewaar': uit[3] += f * n; break;
      case 'boek': uit[1] += f * n * (op.op === 'hier' ? 0.85 : 0.95); break;
      case 'boekElk': uit[1] += f * 2.3; break;
      case 'trek': uit[2] += f * (n - 0.65 * (op.weg || 0)); break;
      case 'citeerHand': uit[2] -= 0.75 * f; uit[3] += f; vec(R, op.dan, uit, f); break;
      case 'citeerStapel': uit[3] += f * n; break;
      case 'jaag': uit[3] += f * kansToets(R, op); break;
      case 'gooi': {
        const z = R.zijMasker.filter((m) => m & (1 << op.t)).length / 6;
        uit[3] += f * (1 - (1 - z) ** 2.1);
        break;
      }
      case 'ruilBoek': uit[1] -= 0.8 * f; vec(R, op.dan, uit, 0.8 * f); break;
      case 'ruilIdee': uit[0] -= 0.7 * f; vec(R, op.dan, uit, 0.7 * f); break;
      case 'allen': {
        vec(R, op.doe, uit, f);
        vec(R, op.extra, uit, f);
        const a = [0, 0, 0, 0, 0];
        vec(R, op.doe, a);
        uit[4] += f * (a[0] + a[1] + a[2] + a[3]);
        break;
      }
      case 'minste': vec(R, op.doe, uit, 0.6 * f); uit[4] += 0.4 * f; break;
      case 'elkBib': uit[0] += 1.1 * f; uit[4] += f; break;
      case 'herhaal': uit[0] += 0.25 * f; uit[1] += 0.2 * f; uit[2] += 0.2 * f; uit[3] += 0.25 * f; break;
      default: break;
    }
  }
  return uit;
}

export function opbrengstTabel(R) {
  if (R.opbrengst) return R.opbrengst;
  R.opbrengst = R.kaarten.map((k) => {
    const nul = () => [0, 0, 0, 0, 0];
    const r = { bruin: null, roze: null, blauw: null, geel: k.kracht && k.kracht.kl === 'geel' ? 1 : 0 };
    if (k.kracht && r[k.kracht.kl] === null) r[k.kracht.kl] = vec(R, k.kracht.op, nul());
    return r;
  });
  return R.opbrengst;
}

export const AANTAL = 112;

export function kenmerken(R, s, p, uit = new Float32Array(AANTAL)) {
  uit.fill(0);
  const O = opbrengstTabel(R);
  const g = kaartGegevens(R, s.n);
  const q = s.sp[p];
  const T = beurtenOver(s, p);
  let k = 0;
  // Tijd
  uit[k++] = T / 26;
  uit[k++] = q.blok / 8;
  for (let r = 0; r < 4; r++) uit[k++] = s.ronde === r ? 1 : 0;
  uit[k++] = T <= 1 ? 1 : 0;
  uit[k++] = s.n === 2 ? 1 : 0;
  uit[k++] = (s.n - 2) / 3;
  // Eigen bord
  let boeken = 0;
  let vrij = 0;
  let bewaard = 0;
  let geciteerd = 0;
  let vp = 0;
  let volle = 0;
  const roze = [0, 0, 0, 0, 0];
  const blauw = [0, 0, 0, 0, 0];
  for (let r = 0; r < 3; r++) {
    const rij = q.rijen[r];
    const len = rij.length;
    uit[k++] = len / 5;
    uit[k++] = OPBRENGST[r][len] / 4;
    uit[k++] = RUIL[len] ? 1 : 0;
    const v = k;
    k += 5;
    for (const x of rij) {
      const kr = R.kaarten[x.c];
      boeken += x.e;
      vrij += kr.cap - x.e;
      if (x.e >= kr.cap) volle++;
      bewaard += x.b;
      geciteerd += x.g.length;
      vp += kr.vp;
      const o = O[x.c];
      if (o.bruin) for (let j = 0; j < 5; j++) uit[v + j] += o.bruin[j] / 3;
      else if (o.roze) for (let j = 0; j < 5; j++) roze[j] += o.roze[j];
      else if (o.blauw) for (let j = 0; j < 5; j++) blauw[j] += o.blauw[j];
    }
  }
  for (let j = 0; j < 4; j++) uit[k++] = roze[j] / 2;
  for (let j = 0; j < 4; j++) uit[k++] = (blauw[j] / 2) * ((4 - s.ronde) / 4);
  uit[k++] = vp / 40;
  uit[k++] = boeken / 20;
  uit[k++] = Math.min(vrij, 24) / 24;
  uit[k++] = Math.min(vrij, 4 * T) / 24;
  uit[k++] = bewaard / 10;
  uit[k++] = geciteerd / 15;
  uit[k++] = Math.min(boeken, 4) / 4;
  // Ideeën
  let tot = 0;
  let soorten = 0;
  for (let i = 0; i < 5; i++) { tot += q.idee[i]; if (q.idee[i]) soorten++; uit[k++] = Math.min(q.idee[i], 4) / 4; }
  uit[k++] = tot / 10;
  uit[k++] = soorten / 5;
  // Hand: de drie beste kaarten
  let w1 = 0; let w2 = 0; let w3 = 0;
  let t1 = 3; let t2 = 3; let t3 = 3;
  let speelbaar = 0;
  let zonder = 0;
  for (const c of q.hand) {
    const kr = R.kaarten[c];
    const te = tekort(kr, q.idee);
    let best = -9;
    let eb = 9;
    for (const r of kr.rijen) {
      const len = q.rijen[r].length;
      if (len >= 5) continue;
      const w = legWaarde(R, g, kr, r, len, Math.max(1, T - te), s.ronde) - BOEKKOST[len] - 0.3 * kr.kostTot;
      if (w > best) { best = w; eb = BOEKKOST[len]; }
    }
    if (best < 0) continue;
    if (te === 0 && eb <= boeken) speelbaar++;
    else if (te === 0) zonder++;
    const v = best - 0.9 * te;
    if (v > w1) { w3 = w2; t3 = t2; w2 = w1; t2 = t1; w1 = v; t1 = te; } else if (v > w2) { w3 = w2; t3 = t2; w2 = v; t2 = te; } else if (v > w3) { w3 = v; t3 = te; }
  }
  uit[k++] = Math.min(q.hand.length, 10) / 10;
  uit[k++] = w1 / 10; uit[k++] = w2 / 10; uit[k++] = w3 / 10;
  uit[k++] = t1 / 3; uit[k++] = t2 / 3; uit[k++] = t3 / 3;
  uit[k++] = Math.min(speelbaar, 5) / 5;
  uit[k++] = Math.min(zonder, 5) / 5;
  uit[k++] = Math.min(T, speelbaar + zonder) / 5;
  // Volgende boekkost per rij
  for (let r = 0; r < 3; r++) uit[k++] = q.rijen[r].length < 5 ? BOEKKOST[q.rijen[r].length] / 2 : 1.5;
  // Bonussen
  let bNu = 0;
  let bStraks = 0;
  for (const bi of q.bonus) {
    const b = R.bonussen[bi];
    const n = telBonus(R, s, p, b);
    const pt = bonusPunten(b, n);
    bNu += pt;
    if (b.per) bStraks += pt + (b.past ? b.per * Math.min(1.5, 0.06 * T) : 0);
    else {
      let volgende = null;
      for (const tr of b.trap) if (tr[0] > n) { volgende = tr; break; }
      let h = 0;
      if (b.past) for (const c of q.hand) h += b.past[c];
      bStraks += pt + (volgende ? (volgende[1] - pt) * Math.max(0, 1 - (volgende[0] - n - 0.5 * h) / (0.32 * T + 0.5)) : 0);
    }
  }
  uit[k++] = bNu / 10;
  uit[k++] = bStraks / 10;
  uit[k++] = q.bonus.length / 4;
  // Doelen
  let doelNu = 0;
  for (let d = 0; d < 4; d++) {
    if (d < s.ronde || s.fase === 'einde') { k += 5; continue; }
    const doel = R.doelen[s.doelen[d]];
    const tel = [];
    let ander = 0;
    for (let j = 0; j < s.n; j++) { const v = telDoel(R, s, j, doel); tel.push(v); if (j !== p && v > ander) ander = v; }
    const pt = verdeelDoelpunten(tel, R.doelpunten[d])[p];
    if (d === s.ronde) doelNu = pt;
    uit[k++] = 1;
    uit[k++] = Math.min(tel[p], 12) / 6;
    uit[k++] = Math.max(-4, Math.min(4, tel[p] - ander)) / 4;
    uit[k++] = pt / 7;
    uit[k++] = doel.tel.startsWith('boeken') || doel.tel === 'sets' ? 1 : doel.tel === 'tradBoek' ? 0.5 : 0;
  }
  // Open kaarten: de beste voor mij
  let bo = 0;
  for (const c of s.open) {
    if (c < 0) continue;
    const kr = R.kaarten[c];
    for (const r of kr.rijen) {
      const len = q.rijen[r].length;
      if (len < 5) bo = Math.max(bo, legWaarde(R, g, kr, r, len, Math.max(1, T - 1), s.ronde) - 0.5 * tekort(kr, q.idee));
    }
  }
  uit[k++] = bo / 10;
  // Sterkste tegenstander
  let beste = -1;
  let bp = -1e9;
  for (let j = 0; j < s.n; j++) {
    if (j === p) continue;
    const a = s.sp[j];
    let t = a.dp;
    for (const rij of a.rijen) for (const x of rij) t += R.kaarten[x.c].vp + x.e + x.b + x.g.length;
    if (t > bp) { bp = t; beste = j; }
  }
  if (beste >= 0) {
    const a = s.sp[beste];
    let motor = 0;
    let av = 0;
    let ab = 0;
    for (const rij of a.rijen) {
      for (const x of rij) {
        const o = O[x.c].bruin;
        if (o) motor += 0.9 * o[0] + o[1] + 0.9 * o[2] + o[3];
        av += R.kaarten[x.c].cap - x.e;
        ab += x.e;
      }
    }
    uit[k++] = motor / 8;
    uit[k++] = av / 24;
    uit[k++] = ab / 20;
    uit[k++] = a.hand.length / 10;
    uit[k++] = (a.idee[0] + a.idee[1] + a.idee[2] + a.idee[3] + a.idee[4]) / 10;
    uit[k++] = (a.rijen[0].length + a.rijen[1].length + a.rijen[2].length) / 15;
    uit[k++] = a.bonus.length / 4;
    uit[k++] = beurtenOver(s, beste) / 26;
  } else k += 8;
  uit[k++] = doelNu / 7;
  uit[k++] = 1;
  if (k > AANTAL) throw new Error(`Te veel kenmerken: ${k}`);
  return uit;
}

// Zichtbare punten van een speler en van de sterkste tegenstander.
export function puntenNu(R, s, p) {
  let ik = 0;
  let ander = 0;
  for (let j = 0; j < s.n; j++) {
    const a = s.sp[j];
    let t = a.dp;
    for (const rij of a.rijen) for (const x of rij) t += R.kaarten[x.c].vp + x.e + x.b + x.g.length;
    if (j === p) ik = t; else if (t > ander) ander = t;
  }
  return [ik, ander];
}
