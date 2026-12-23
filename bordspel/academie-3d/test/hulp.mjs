// Gedeelde controles voor de tests: klopt de toestand na elke stap?
import { kloon, Motor, nieuwSpel, eindscore, STENEN } from '../src/engine/motor.js';
import { rng } from '../sim/metrieken.mjs';

export function controleer(R, s) {
  const gezien = new Array(R.kaarten.length).fill(0);
  const tel = (c) => { if (c >= 0) gezien[c]++; };
  s.stapel.forEach(tel); s.af.forEach(tel); s.open.forEach(tel);
  for (const q of s.sp) {
    if (q.opzet && q.opzet.kaarten) q.opzet.kaarten.forEach(tel);
    q.hand.forEach(tel);
    if (q.idee.some((v) => v < 0 || !Number.isInteger(v))) throw new Error('negatief idee');
    if (q.blok < 0) throw new Error('negatief aantal blokjes');
    for (let r = 0; r < 3; r++) {
      if (q.rijen[r].length > 5) throw new Error('rij te lang');
      for (const x of q.rijen[r]) {
        tel(x.c); x.g.forEach(tel);
        const k = R.kaarten[x.c];
        if (x.e < 0 || x.e > k.cap) throw new Error(`boeken buiten grens bij ${k.naam}`);
        if (x.b < 0) throw new Error('bewaard negatief');
        if (!k.rijen.includes(r)) throw new Error(`${k.naam} ligt in een verkeerde rij`);
      }
    }
  }
  // Kaarten die in een lopende keuze zitten (verdelen) mogen even ontbreken.
  const d = s.dec;
  const los = d && d.k === 'kies1' ? d.opt.length : d && d.taak && d.taak.t === 'verdeel' ? d.taak.kr.length : 0;
  const mis = gezien.filter((v) => v === 0).length;
  const plaats = s.st.filter((t) => t.t === 'plaats').length * 0;
  if (gezien.some((v) => v > 1)) throw new Error('kaart dubbel in het spel');
  if (mis !== los + plaats) throw new Error(`${mis} kaarten zoek (verwacht ${los})`);
  if (s.fase !== 'opzet' && (s.bib.length < 1 || s.bib.length > STENEN)) throw new Error('Bibliotheek klopt niet');
}

export function willekeurigeOpzet(M, p, r) {
  const o = M.s.sp[p].opzet;
  const n = Math.floor(r() * 6);
  const kaarten = o.kaarten.slice().sort(() => r() - 0.5).slice(0, n);
  const soorten = [0, 1, 2, 3, 4].sort(() => r() - 0.5).slice(0, 5 - n);
  const idee = [0, 0, 0, 0, 0];
  soorten.forEach((t) => { idee[t] = 1; });
  return { kaarten, idee, bonus: o.bonus[Math.floor(r() * 2)] };
}

export function speelWillekeurig(R, n, seed, { check = true, ev = null } = {}) {
  const r = rng(seed * 7919 + 13);
  const s = nieuwSpel(R, { n, seed });
  const M = new Motor(R, s, ev);
  for (let p = 0; p < n; p++) M.doeOpzet(p, willekeurigeOpzet(M, p, r));
  let stappen = 0;
  while (s.fase === 'spel') {
    if (check) controleer(R, s);
    M.doe(Math.floor(r() * s.dec.opt.length));
    if (++stappen > 20000) throw new Error('partij eindigt niet');
  }
  return { s, stappen };
}

export { kloon, eindscore };
