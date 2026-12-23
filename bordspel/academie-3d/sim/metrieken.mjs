// Gedeelde meetmodule voor alle simulaties (Wingspan, de oude Academie, de nieuwe Academie).
// Elke adapter levert per partij een "partijverslag" in onderstaande vorm. Deze module
// berekent daaruit voor elk spel exact dezelfde cijfers.
//
// partijverslag = {
//   n,                       aantal spelers
//   seed,                    startwaarde van de toevalsgenerator
//   eind: [ per stoel { totaal, kaarten, bonus, doelen, eieren, opgeslagen, geciteerd, overig } ],
//        kaarten    = gedrukte punten op de denkers (vogels)
//        bonus      = levenswerk (bonuskaarten)
//        doelen     = paradigmaverschuivingen (doelen einde ronde)
//        eieren     = boeken (eieren)
//        opgeslagen = bewaarde ideeën op kaarten (voedsel op vogels)
//        geciteerd  = kaarten onder kaarten (tucked)
//        overig     = alles wat niet in een andere categorie past (bv. gele krachten)
//   acties: [ per stoel [ per ronde [aanstellen, lezen, schrijven, spreken] ] ],
//   rijen:  [ per stoel [aantal in lezen, schrijven, spreken] ],
//   verloop: [ na elke ronde [ tussenstand per stoel ] ],          (4 rijen)
//   beurten: [ na elke volledige tafelronde [ tussenstand per stoel ] ],
//   roze,                    aantal keer dat een kracht tussen beurten afging (hele partij)
//   bruin, wit,              idem voor de andere krachten (mag ontbreken)
//   bots: [ naam per stoel ]
// }

export const CATEGORIEEN = ['kaarten', 'bonus', 'doelen', 'eieren', 'opgeslagen', 'geciteerd', 'overig'];
export const ACTIES = ['aanstellen', 'lezen', 'schrijven', 'spreken'];

export const gem = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
export const sd = (xs) => {
  if (xs.length < 2) return NaN;
  const m = gem(xs);
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
};
export const pct = (xs, p) => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const i = (s.length - 1) * p;
  const lo = Math.floor(i);
  return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (i - lo);
};
export const corr = (a, b) => {
  const ma = gem(a);
  const mb = gem(b);
  let sab = 0;
  let saa = 0;
  let sbb = 0;
  for (let i = 0; i < a.length; i++) {
    sab += (a[i] - ma) * (b[i] - mb);
    saa += (a[i] - ma) ** 2;
    sbb += (b[i] - mb) ** 2;
  }
  return saa && sbb ? sab / Math.sqrt(saa * sbb) : 0;
};

const rond = (x, d = 2) => (Number.isFinite(x) ? Math.round(x * 10 ** d) / 10 ** d : null);

export function winstDeel(eind) {
  const top = Math.max(...eind.map((e) => e.totaal));
  const w = eind.filter((e) => e.totaal === top).length;
  return eind.map((e) => (e.totaal === top ? 1 / w : 0));
}

// Berekent alle cijfers over een lijst partijverslagen met hetzelfde aantal spelers.
export function vatSamen(partijen, info = {}) {
  const n = partijen[0].n;
  const stoelen = partijen.flatMap((p) => p.eind);
  const totalen = stoelen.map((e) => e.totaal);
  const winst = partijen.map((p) => winstDeel(p.eind));
  const winnaars = partijen.map((p) => Math.max(...p.eind.map((e) => e.totaal)));
  const gesorteerd = partijen.map((p) => p.eind.map((e) => e.totaal).sort((a, b) => b - a));
  const marges = gesorteerd.map((s) => s[0] - (s[1] ?? s[0]));
  const spreiding = gesorteerd.map((s) => s[0] - s[s.length - 1]);

  const categorie = {};
  const aandeel = {};
  const somTot = gem(totalen);
  for (const c of CATEGORIEEN) {
    const m = gem(stoelen.map((e) => e[c] || 0));
    categorie[c] = rond(m);
    aandeel[c] = rond((100 * m) / somTot, 1);
  }

  // Actieprofiel: aandeel van elke actie, over het hele spel en per ronde.
  const acties = {};
  const perRonde = [];
  const tel = [0, 0, 0, 0];
  for (let r = 0; r < 4; r++) {
    const t = [0, 0, 0, 0];
    for (const p of partijen) for (const s of p.acties) if (s[r]) for (let a = 0; a < 4; a++) t[a] += s[r][a] || 0;
    const som = t.reduce((a, b) => a + b, 0) || 1;
    perRonde.push(Object.fromEntries(ACTIES.map((a, i) => [a, rond((100 * t[i]) / som, 1)])));
    for (let a = 0; a < 4; a++) tel[a] += t[a];
  }
  const somAct = tel.reduce((a, b) => a + b, 0) || 1;
  ACTIES.forEach((a, i) => { acties[a] = rond((100 * tel[i]) / somAct, 1); });

  const rijen = [0, 1, 2].map((r) => rond(gem(partijen.flatMap((p) => p.rijen.map((x) => x[r])))));
  const gespeeld = partijen.flatMap((p) => p.rijen.map((x) => x[0] + x[1] + x[2]));

  // Stoelvoordeel.
  const perStoel = [];
  for (let s = 0; s < n; s++) {
    perStoel.push({
      winst: rond(100 * gem(winst.map((w) => w[s])), 1),
      score: rond(gem(partijen.map((p) => p.eind[s].totaal))),
    });
  }

  // Leiderswissels en hoe vaak de leider na ronde 1, 2 en 3 ook wint.
  const wissels = partijen.filter((p) => p.beurten?.length).map((p) => {
    let vorige = -1;
    let k = 0;
    for (const st of p.beurten) {
      const m = Math.max(...st);
      const l = st.filter((x) => x === m).length === 1 ? st.indexOf(m) : vorige;
      if (vorige >= 0 && l !== vorige && l >= 0) k++;
      if (l >= 0) vorige = l;
    }
    return k;
  });
  const leiderWint = [0, 1, 2].map((r) => {
    const xs = [];
    partijen.forEach((p, i) => {
      const st = p.verloop?.[r];
      if (!st) return;
      const m = Math.max(...st);
      if (st.filter((x) => x === m).length !== 1) return;
      xs.push(winst[i][st.indexOf(m)]);
    });
    return rond(100 * gem(xs), 1);
  });

  // Tussenstand per ronde.
  const tussenstand = [0, 1, 2, 3].map((r) => rond(gem(partijen.flatMap((p) => p.verloop?.[r] ?? []))));

  // Samenhang tussen een categorie en winnen: verschil met het gemiddelde van de tafel tegenover winst.
  const samenhang = {};
  for (const c of CATEGORIEEN) {
    const a = [];
    const b = [];
    partijen.forEach((p, i) => {
      const m = gem(p.eind.map((e) => e[c] || 0));
      p.eind.forEach((e, s) => { a.push((e[c] || 0) - m); b.push(winst[i][s]); });
    });
    samenhang[c] = rond(corr(a, b));
  }
  // Idem voor het aantal gespeelde kaarten en voor elke actie.
  const samenhangActie = {};
  ACTIES.forEach((act, k) => {
    const a = [];
    const b = [];
    partijen.forEach((p, i) => {
      const t = p.acties.map((s) => s.reduce((x, r) => x + (r[k] || 0), 0));
      const m = gem(t);
      t.forEach((x, s) => { a.push(x - m); b.push(winst[i][s]); });
    });
    samenhangActie[act] = rond(corr(a, b));
  });
  const scoreSamen = n === 2 ? rond(corr(partijen.map((p) => p.eind[0].totaal), partijen.map((p) => p.eind[1].totaal))) : null;

  return {
    ...info,
    spelers: n,
    partijen: partijen.length,
    score: {
      gemiddeld: rond(somTot), sd: rond(sd(totalen)), p10: rond(pct(totalen, 0.1), 1), mediaan: rond(pct(totalen, 0.5), 1),
      p90: rond(pct(totalen, 0.9), 1), foutmarge: rond((1.96 * sd(totalen)) / Math.sqrt(totalen.length)),
    },
    winnaar: rond(gem(winnaars)),
    marge: { gemiddeld: rond(gem(marges)), mediaan: rond(pct(marges, 0.5)) },
    eersteLaatste: rond(gem(spreiding)),
    categorie, aandeel, acties, actiesPerRonde: perRonde, rijen,
    kaartenGespeeld: { gemiddeld: rond(gem(gespeeld)), sd: rond(sd(gespeeld)) },
    perStoel, leiderswissels: rond(gem(wissels)), leiderWint, tussenstand,
    samenhang, samenhangActie, scoreSamen,
    rozePerPartij: rond(gem(partijen.map((p) => p.roze || 0))),
    bruinPerSpeler: rond(gem(partijen.map((p) => (p.bruin || 0) / n))),
  };
}

// Kleine, snelle toevalsgenerator met startwaarde (mulberry32).
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
