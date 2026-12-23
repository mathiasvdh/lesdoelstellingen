// Speelt één partij met opgegeven bots en maakt er een partijverslag van (vorm: zie metrieken.mjs).
import { Motor, kloon, nieuwSpel, tussenstand } from '../src/engine/motor.js';
import { beurtenOver } from '../src/bots/vuist.js';

export function speelPartij(R, bots, seed, { waarnemer = null } = {}) {
  const n = bots.length;
  const s = nieuwSpel(R, { n, seed });
  const start = s.start;
  const ev = [];
  const M = new Motor(R, s, ev);
  const goedkoop = s.sp.map((q) => q.opzet.kaarten.filter((c) => R.kaarten[c].kostTot <= 1).length);
  const houdt = Array(n).fill(0);
  for (let p = 0; p < n; p++) { const o = bots[p].opzet(s, p); houdt[p] = o.kaarten.length; M.doeOpzet(p, o); }
  const eerste = Array(n).fill(0); // in de hoeveelste beurt stelt een speler zijn eerste denker aan
  const bruinRonde = Array.from({ length: n }, () => [0, 0, 0, 0]);
  const acties = Array.from({ length: n }, () => Array.from({ length: 4 }, () => [0, 0, 0, 0]));
  const verloop = [];
  const beurten = [];
  let roze = 0;
  let bruin = 0;
  let wit = 0;
  let ronde = 0;
  let k = 0;
  let vorigeP = -1;
  const krachtTel = {};
  while (s.fase === 'spel') {
    const d = s.dec;
    if (d.k === 'hoofd') {
      if (waarnemer && vorigeP >= 0) waarnemer.naBeurt(s, vorigeP);
      vorigeP = d.p;
      if (k % n === 0 && k) beurten.push(s.sp.map((_, p) => tussenstand(R, s, p)));
      k++;
      if (s.ronde !== ronde) { verloop.push(s.sp.map((_, p) => tussenstand(R, s, p))); ronde = s.ronde; }
    }
    const i = bots[d.p].kies(s);
    const nu = s.ronde;
    if (d.k === 'hoofd') {
      const o = d.opt[i];
      acties[d.p][s.ronde][o.a === 'A' ? 0 : o.r + 1]++;
      if (o.a === 'A' && !eerste[d.p]) eerste[d.p] = acties[d.p].flat().reduce((a, b) => a + b, 0);
      if (waarnemer && waarnemer.keuze) waarnemer.keuze(s, d, i);
    }
    M.doe(i, bots[d.p].extra ? bots[d.p].extra(s, i) : null);
    for (const e of ev) {
      if (e.e === 'kracht') {
        if (e.kl === 'roze') roze++; else if (e.kl === 'bruin') { bruin++; bruinRonde[e.p][nu]++; } else if (e.kl === 'wit') wit++;
        if (waarnemer && waarnemer.kracht) waarnemer.kracht(e);
      } else if (e.e === 'plaats') krachtTel[e.c] = (krachtTel[e.c] || 0) + 1;
      if (waarnemer && waarnemer.gebeurtenis) waarnemer.gebeurtenis(e, s);
    }
    ev.length = 0;
  }
  verloop.push(s.eind.map((_, p) => s.eind[p].totaal - s.eind[p].bonus - s.eind[p].overig));
  // Stoelen in beurtvolgorde: stoel 0 is de startspeler van ronde 1.
  const orde = Array.from({ length: n }, (_, i) => (start + i) % n);
  const pak = (a) => orde.map((p) => a[p]);
  return {
    n, seed, eind: pak(s.eind), acties: pak(acties), rijen: orde.map((p) => s.sp[p].rijen.map((r) => r.length)),
    verloop: verloop.map(pak), beurten: beurten.map(pak), roze, bruin, wit, bots: pak(bots.map((b) => b.naam || '?')),
    gespeeld: orde.map((p) => s.sp[p].rijen.flat().map((x) => x.c)), hand: orde.map((p) => s.sp[p].hand.length),
    bonus: orde.map((p) => s.sp[p].bonus),
    goedkoop: pak(goedkoop), houdt: pak(houdt), eerste: pak(eerste), bruinRonde: pak(bruinRonde),
    orde,
  };
}

export { kloon, beurtenOver };
