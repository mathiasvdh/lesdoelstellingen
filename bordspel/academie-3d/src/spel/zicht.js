// Wat een speler mag zien, en hoe die stand verandert per gebeurtenis.
//
// De motor rekent een hele keuze in een keer uit en geeft een lijst gebeurtenissen. De interface toont ze
// een voor een en werkt haar eigen beeld (`z`) bij met pasToe(). Na de laatste gebeurtenis is dat beeld
// gelijk aan de echte toestand (test/zicht.test.mjs bewijst dat over honderden partijen).
//
// Kaarten en levenswerken die een speler niet mag zien, staan in zijn beeld als -1.

const dicht = (lijst) => lijst.map(() => -1);

// Het beeld van de toestand voor speler `kijker` (of null: enkel wat iedereen ziet).
export function zichtVan(s, kijker = null) {
  return {
    kijker, v: s.v, set: s.set, n: s.n, ronde: s.ronde, start: s.start, aan: s.aan, beurt: s.beurt, fase: s.fase,
    open: s.open.slice(), bib: s.bib.slice(), stapel: s.stapel.length, af: s.af.length,
    doelen: s.doelen.slice(), uitslag: s.uitslag.map((u) => ({ tel: u.tel.slice(), pt: u.pt.slice() })),
    eind: s.eind,
    sp: s.sp.map((q, p) => ({
      naam: q.naam, idee: q.idee.slice(), blok: q.blok, dp: q.dp,
      hand: p === kijker || s.fase === 'einde' ? q.hand.slice() : dicht(q.hand),
      bonus: p === kijker || s.fase === 'einde' ? q.bonus.slice() : dicht(q.bonus),
      rijen: q.rijen.map((rij) => rij.map((x) => ({ c: x.c, e: x.e, b: x.b, g: x.g.slice(), u: x.u }))),
      opzet: q.opzet && (q.opzet.klaar ? { klaar: true } : p === kijker ? { kaarten: q.opzet.kaarten.slice(), bonus: q.opzet.bonus.slice() } : {}),
    })),
  };
}

// Dezelfde afscherming voor een gebeurtenis. Een geciteerde kaart is openbaar: wie citeert, noemt een naam.
export function schermAf(e, kijker = null) {
  if (e.p === kijker || e.p === undefined) return e;
  if (e.e === 'trek' && e.van === 3) return { ...e, c: -1 };
  if (e.e === 'weg') return { ...e, c: -1 };
  if (e.e === 'bonus') return { ...e, b: -1 };
  return e;
}

// Een keuze van een andere speler verklapt niets over zijn hand.
export function schermDecAf(d, kijker = null) {
  if (!d) return null;
  if (d.p === kijker) return d;
  const { k, p, n, r, i, bij, c, soort } = d;
  return { k, p, n, r, i, bij, c, soort, opt: null };
}

const neem = (hand, c) => {
  const i = hand.indexOf(c);
  hand.splice(i >= 0 ? i : hand.length - 1, 1);
};

export function pasToe(z, e) {
  const q = e.p === undefined ? null : z.sp[e.p];
  switch (e.e) {
    case 'ronde':
      z.ronde = e.ronde; z.start = e.start; z.fase = 'spel';
      for (const x of z.sp) x.blok = [8, 7, 6, 5][e.ronde];
      break;
    case 'beurt':
      z.aan = e.p; z.beurt++; q.blok = e.blok;
      for (const rij of q.rijen) for (const x of rij) x.u = 0;
      break;
    case 'actie': case 'stelAan': q.blok--; break;
    case 'idee':
      q.idee[e.t] += e.n;
      if (e.van === 'bib') z.bib.splice(z.bib.indexOf(e.z), 1);
      break;
    case 'ideeWeg': q.idee[e.t] -= e.n; break;
    case 'betaal': e.x.forEach((n, t) => { q.idee[t] -= n; }); break;
    case 'boek': q.rijen[e.r][e.i].e += e.n; break;
    case 'boekWeg': q.rijen[e.r][e.i].e--; break;
    case 'bewaar':
      q.rijen[e.r][e.i].b += e.n;
      if (e.van === 'eigen') q.idee[e.t] -= e.n;
      break;
    case 'citeer':
      q.rijen[e.r][e.i].g.push(e.c);
      if (e.van === 'hand') neem(q.hand, q.hand.includes(e.c) ? e.c : -1);
      break;
    case 'plaats':
      neem(q.hand, q.hand.includes(e.c) ? e.c : -1);
      q.rijen[e.r].splice(e.i, 0, { c: e.c, e: 0, b: 0, g: [], u: 0 });
      break;
    case 'verplaats': {
      const x = q.rijen[e.van[0]].splice(e.van[1], 1)[0];
      q.rijen[e.naar[0]].splice(e.naar[1], 0, x);
      break;
    }
    case 'trek':
      // Wie een open kaart neemt, laat zien welke. In de hand blijft ze voor de anderen gesloten.
      q.hand.push(e.p === z.kijker ? e.c : -1);
      if (e.van < 3) z.open[e.van] = -1;
      else if (e.van === 3) z.stapel = Math.max(0, z.stapel - 1);
      break;
    case 'verdeelKaart':
      if (e.van < 3) z.open[e.van] = -1; else z.stapel = Math.max(0, z.stapel - 1);
      break;
    case 'weg': neem(q.hand, q.hand.includes(e.c) ? e.c : -1); break;
    case 'bonus': q.bonus.push(e.b); break;
    case 'bibliotheek': z.bib = e.stenen.slice(); break;
    case 'open': z.open[e.plek] = e.c; if (e.c >= 0) z.stapel = Math.max(0, z.stapel - 1); break;
    case 'openNieuw': z.open = e.open.slice(); break;
    case 'schud': z.stapel = z.af; z.af = 0; break;
    case 'stapel': z.stapel = e.n; z.af = e.af; break;
    case 'kracht': if (e.kl === 'roze') q.rijen[e.r][e.i].u = 1; break;
    case 'rust': q.rijen[e.r][e.i].u = 0; break;
    case 'doel':
      e.pt.forEach((x, p) => { z.sp[p].dp += x; });
      z.uitslag.push({ tel: e.tel.slice(), pt: e.pt.slice() });
      break;
    case 'einde': z.fase = 'einde'; z.eind = e.eind; break;
    default: break; // opzet, eindeBeurt, herrol, toets, worp, verdeel: enkel om te tonen
  }
  return z;
}

// Onthult deze gebeurtenis iets nieuws? Dan kan een zet niet meer teruggenomen worden.
export function onthult(e) {
  return ['bibliotheek', 'toets', 'worp', 'schud', 'open', 'openNieuw', 'bonus', 'verdeelKaart', 'ronde', 'doel', 'einde'].includes(e.e)
    || (e.e === 'trek' && e.van >= 3) || (e.e === 'citeer' && e.van !== 'hand');
}
