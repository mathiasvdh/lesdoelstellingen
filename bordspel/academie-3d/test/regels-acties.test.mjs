// Regels van de opzet, de beurten, het aanstellen van een denker en de drie rijacties.
// Elke test legt één spelregel vast. De tabellen van het spelersbord staan hier los van de motor
// uitgeschreven, zodat een fout in de tabellen van de motor ook opvalt.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Motor, betaalbaar, betalingen, besteBetaling, geldigeBetaling, kloon, maakSet, nieuwSpel, tekort,
} from '../src/engine/motor.js';
import { maakAcademie } from '../src/data/set.js';
import { maakWingspan } from '../sim/wingspan/set.mjs';
import { rng } from '../sim/metrieken.mjs';
import { controleer, willekeurigeOpzet } from './hulp.mjs';

// ---------------------------------------------------------------------------
// Het spelersbord volgens de spelregels

const BEURTEN = [8, 7, 6, 5];
const BOEKKOST = [0, 1, 1, 2, 2]; // kolom 1 tot 5
const IDEEEN = [1, 1, 2, 2, 3, 3]; // Lezen bij 0 tot 5 kaarten in de rij
const BOEKEN = [2, 2, 3, 3, 4, 4]; // Schrijven
const KAARTEN = [1, 1, 2, 2, 3, 3]; // Spreken
const RUIL = [false, true, false, true, false, true]; // hier staat een ruil op het bord
const [LEZEN, SCHRIJVEN, SPREKEN] = [0, 1, 2];

// ---------------------------------------------------------------------------
// Hulp

const NIETS = [0, 0, 0, 0, 0];
const SOORTEN = [0, 1, 2, 3, 4];
const som = (a) => a.reduce((t, v) => t + v, 0);
const gesorteerd = (a) => a.slice().sort((x, y) => x - y);
const boeken = (q) => som(q.rijen.flat().map((x) => x.e));

const SETS = [maakWingspan(), maakAcademie()];
const [WINGSPAN, ACADEMIE] = SETS;
// Dezelfde kaarten zonder krachten: dan ligt het gevolg van elke beurt volledig vast.
const KAAL = SETS.map((R) => maakSet({ ...R, kaarten: R.kaarten.map((k) => ({ ...k, kracht: null })) }));

// Proefset van 80 gratis kaarten zonder kracht, met plaats voor 3 boeken, in elke rij te spelen.
// wissel = { kaartnummer: { kost, wild, of, rijen, cap, kracht } }
function proefset(wissel = {}, opties = {}) {
  return maakSet({
    naam: 'proef',
    kaarten: Array.from({ length: 80 }, (_, i) => ({
      naam: `Kaart ${i}`, vp: 1, cap: 3, trad: i % 4, maat: i, rijen: [0, 1, 2], kost: NIETS, kracht: null, ...wissel[i],
    })),
    bonussen: Array.from({ length: 26 }, (_, i) => ({ naam: `Bonus ${i}`, per: 1, tel: () => 0 })),
    doelen: Array.from({ length: 16 }, (_, i) => ({ tel: 'rij', x: i % 3 })),
    tegels: Array.from({ length: 8 }, (_, i) => [2 * i, 2 * i + 1]),
    ...opties,
  });
}

// Nieuw spel waarin iedereen 5 ideeën en geen kaarten houdt.
function begin(R, n, seed) {
  const s = nieuwSpel(R, { n, seed });
  const M = new Motor(R, s);
  for (let p = 0; p < n; p++) M.doeOpzet(p, { kaarten: [], idee: [1, 1, 1, 1, 1], bonus: s.sp[p].opzet.bonus[0] });
  return M;
}

// Zet een gekozen toestand klaar, met speler 0 aan de beurt.
// rijen: per rij een lijst van [kaart, boeken]. Kaarten die de test niet noemt, liggen op de stapel, of
// zitten in de hand van speler 1 als de test zelf de stapel bepaalt.
function tafel(R, { n = 2, seed = 5, rijen = [[], [], []], hand = [], idee = NIETS, bib, open, stapel, af = [], blok } = {}) {
  const M = begin(R, n, seed);
  const { s } = M;
  s.sp[0].rijen = rijen.map((rij) => rij.map(([c, e = 0]) => ({ c, e, b: 0, g: [], u: 0 })));
  s.sp[0].hand = hand.slice();
  s.sp[0].idee = idee.slice();
  const bezet = new Set([...rijen.flat().map((x) => x[0]), ...hand, ...af, ...(stapel || []), ...(open || [])]);
  const vrij = R.kaarten.map((k) => k.i).filter((c) => !bezet.has(c));
  s.open = open ? open.slice() : [vrij.pop(), vrij.pop(), vrij.pop()];
  s.af = af.slice();
  s.stapel = stapel ? stapel.slice() : vrij;
  if (stapel) s.sp[1].hand = vrij;
  if (bib) s.bib = gesorteerd(bib);
  if (blok) blok.forEach((v, p) => { s.sp[p].blok = v; });
  s.start = 0;
  s.dec = null;
  s.st = [{ t: 'beurt', p: 0 }];
  M.loop();
  controleer(R, s);
  return M;
}

// Een rij van len kaarten vanaf kaartnummer van, met elk e boeken.
const rij = (len, van = 0, e = 0) => Array.from({ length: len }, (_, i) => [van + i, e]);
// Drie rijen met enkel in rij r iets.
const enkelRij = (r, inhoud) => [0, 1, 2].map((x) => (x === r ? inhoud : []));

// Beantwoordt de lopende keuze met de eerste optie die voldoet.
function kies(M, soort, f, extra = null) {
  const d = M.s.dec;
  assert.equal(d && d.k, soort, 'een andere keuze dan verwacht');
  const i = d.opt.findIndex(f);
  assert.ok(i >= 0, `optie ontbreekt bij ${soort}: ${JSON.stringify(d.opt)}`);
  M.doe(i, extra);
  controleer(M.R, M.s);
}
const actie = (M, r) => kies(M, 'hoofd', (o) => o.a === 'R' && o.r === r);
const speel = (M, c, r, extra) => kies(M, 'hoofd', (o) => o.a === 'A' && o.c === c && o.r === r, extra);
const kanSpelen = (M, c, r) => M.s.dec.opt.some((o) => o.a === 'A' && o.c === c && o.r === r);

// Speelt de beurt uit. beleid = { soort: filter op de opties }, anders telkens de eerste optie (niet ruilen).
// Geeft de keuzes terug die onderweg gevraagd zijn.
function werkAf(M, beleid = {}) {
  const gevraagd = [];
  while (M.s.fase === 'spel' && M.s.dec.k !== 'hoofd') {
    const { k } = M.s.dec;
    gevraagd.push(M.s.dec);
    kies(M, k, beleid[k] || (() => true));
  }
  return gevraagd;
}

// Speelt rijactie r met len kaarten in die rij. Geeft de verschillen en het aantal aangeboden ruilen terug.
const WEL_RUILEN = { ruilKaart: (o) => o !== -1, ruilIdee: (o) => o !== -1, ruilBoek: (o) => o !== -1 };
function opbrengst(r, len, { ruilen = false, hand = [60, 61, 62], idee = [1, 1, 1, 1, 1], e = 2 } = {}) {
  const rijen = enkelRij(r, rij(len));
  rijen[(r + 1) % 3] = [[10, e], [11], [12]]; // hier is altijd plaats voor boeken
  const M = tafel(proefset(), { rijen, hand, idee, bib: [0, 1, 2, 3, 4] });
  actie(M, r);
  const gevraagd = werkAf(M, ruilen ? WEL_RUILEN : {});
  const q = M.s.sp[0];
  return {
    idee: som(q.idee) - som(idee), boek: boeken(q) - e, hand: q.hand.length - hand.length,
    ruil: gevraagd.filter((d) => d.k.startsWith('ruil')).length,
  };
}

// Alle manieren om te betalen, vakje per vakje: het gevraagde idee, of 2 willekeurige ideeën in de plaats.
function manieren(k, f) {
  const gevraagd = SOORTEN.filter((i) => k.kost[i]);
  const vakjes = k.of ? [gevraagd] : [...gevraagd.flatMap((i) => Array(k.kost[i]).fill([i])), ...Array(k.wild).fill(SOORTEN)];
  const uit = new Map();
  const x = [0, 0, 0, 0, 0];
  const loop = (j) => {
    if (j === vakjes.length) { uit.set(String(x), x.slice()); return; }
    for (const i of vakjes[j]) if (x[i] < f[i]) { x[i]++; loop(j + 1); x[i]--; }
    for (const a of SOORTEN) {
      for (let b = a; b < 5; b++) {
        x[a]++; x[b]++;
        if (x[a] <= f[a] && x[b] <= f[b]) loop(j + 1);
        x[a]--; x[b]--;
      }
    }
  };
  loop(0);
  return [...uit.values()];
}

// Elke verschillende prijs uit de twee kaartensets, telkens met een reeks voorraden.
function* prijzen() {
  const r = rng(99);
  const uniek = new Map(SETS.flatMap((R) => R.kaarten).map((k) => [`${k.kost}|${k.wild}|${k.of}`, k]));
  for (const k of uniek.values()) {
    for (let t = 0; t < 30; t++) {
      const f = [0, 0, 0, 0, 0];
      for (let j = Math.floor(r() * 8); j > 0; j--) f[Math.floor(r() * 5)]++;
      yield { k, f, mag: manieren(k, f), naam: `kosten ${k.kost}${k.of ? ' (of)' : ''} + ${k.wild} vrij, voorraad ${f}` };
    }
  }
}

// ---------------------------------------------------------------------------
// Opzet

test('opzet: 5 kaarten en 2 levenswerken per speler, 3 open kaarten, 5 stenen', () => {
  for (const R of SETS) {
    for (let n = 2; n <= 5; n++) {
      const s = nieuwSpel(R, { n, seed: 10 + n });
      assert.equal(s.sp.length, n);
      for (const q of s.sp) {
        assert.equal(q.opzet.kaarten.length, 5);
        assert.equal(q.opzet.bonus.length, 2);
        assert.deepEqual([q.hand, q.bonus, q.rijen], [[], [], [[], [], []]]);
      }
      assert.equal(s.open.filter((c) => c >= 0).length, 3);
      assert.equal(s.bib.length, 5);
      assert.equal(s.stapel.length, R.kaarten.length - 5 * n - 3);
      assert.equal(s.bStapel.length, R.bonussen.length - 2 * n);
      assert.equal(new Set([...s.bStapel, ...s.sp.flatMap((q) => q.opzet.bonus)]).size, R.bonussen.length);
      controleer(R, s);
    }
  }
});

test('opzet: elke gehouden kaart kost 1 van de 5 ideeën', () => {
  const M = new Motor(WINGSPAN, nieuwSpel(WINGSPAN, { n: 2, seed: 3 }));
  const { kaarten, bonus } = M.s.sp[0].opzet;
  for (let a = 0; a < 32; a++) {
    for (let b = 0; b < 32; b++) {
      const hou = kaarten.filter((_, i) => a & (1 << i));
      const idee = SOORTEN.map((i) => (b >> i) & 1);
      const geldig = M.opzetGeldig(0, { kaarten: hou, idee, bonus: bonus[0] });
      assert.equal(geldig, hou.length + som(idee) === 5, `${hou.length} kaarten en ${som(idee)} ideeën`);
    }
  }
});

test('opzet: gehouden kaarten in de hand, de andere op de aflegstapel', () => {
  for (let k = 0; k <= 5; k++) {
    const M = new Motor(ACADEMIE, nieuwSpel(ACADEMIE, { n: 2, seed: 20 + k }));
    const { kaarten, bonus } = M.s.sp[1].opzet;
    const idee = SOORTEN.map((i) => (i < 5 - k ? 1 : 0));
    M.doeOpzet(1, { kaarten: kaarten.slice(0, k), idee, bonus: bonus[1] });
    assert.deepEqual(M.s.sp[1].hand, kaarten.slice(0, k));
    assert.deepEqual(M.s.sp[1].idee, idee);
    assert.deepEqual(gesorteerd(M.s.af), gesorteerd(kaarten.slice(k)));
    controleer(ACADEMIE, M.s);
  }
});

test('opzet: enkel eigen kaarten, geen kaart of idee dubbel', () => {
  const s = nieuwSpel(WINGSPAN, { n: 2, seed: 8 });
  const M = new Motor(WINGSPAN, s);
  const { kaarten: [a, b], bonus: [x] } = s.sp[0].opzet;
  const ander = s.sp[1].opzet;
  const voor = JSON.stringify(s);
  for (const keuze of [
    { kaarten: [ander.kaarten[0]], idee: [1, 1, 1, 1, 0], bonus: x },
    { kaarten: [a, a], idee: [1, 1, 1, 0, 0], bonus: x },
    { kaarten: [a, b], idee: [2, 1, 0, 0, 0], bonus: x },
    { kaarten: [a, b], idee: [1, 1, 1, 0, 0], bonus: ander.bonus[0] },
  ]) {
    assert.equal(M.opzetGeldig(0, keuze), false);
    assert.throws(() => M.doeOpzet(0, keuze), /Ongeldige opzet/);
  }
  assert.equal(JSON.stringify(s), voor);
  assert.ok(M.opzetGeldig(0, { kaarten: [a, b], idee: [1, 1, 1, 0, 0], bonus: x }));
});

test('opzet: 1 van de 2 levenswerken houden, het andere weg', () => {
  const s = nieuwSpel(WINGSPAN, { n: 3, seed: 2 });
  const M = new Motor(WINGSPAN, s);
  const [x, y] = s.sp[2].opzet.bonus;
  M.doeOpzet(2, { kaarten: [], idee: [1, 1, 1, 1, 1], bonus: y });
  assert.deepEqual(s.sp[2].bonus, [y]);
  assert.deepEqual(s.bAf, [x]);
});

test('opzet: het spel begint als iedereen één keer gekozen heeft', () => {
  const s = nieuwSpel(ACADEMIE, { n: 3, seed: 6 });
  const M = new Motor(ACADEMIE, s);
  const keuze = [0, 1, 2].map((p) => ({ kaarten: [], idee: [1, 1, 1, 1, 1], bonus: s.sp[p].opzet.bonus[0] }));
  M.doeOpzet(2, keuze[2]);
  assert.throws(() => M.doeOpzet(2, keuze[2]), /Ongeldige opzet/);
  M.doeOpzet(0, keuze[0]);
  assert.equal(s.fase, 'opzet');
  M.doeOpzet(1, keuze[1]);
  assert.equal(s.fase, 'spel');
  assert.deepEqual([s.dec.k, s.dec.p], ['hoofd', s.start]);
});

// ---------------------------------------------------------------------------
// Beurten en ronden

// Speelt een willekeurige partij zonder krachten en noteert elke beurt als [ronde, speler].
function beurtenlijst(R, n, seed) {
  const r = rng(seed);
  const { s } = begin(R, n, seed);
  const M = new Motor(R, s);
  const eerste = s.start;
  const lijst = [];
  while (s.fase === 'spel') {
    if (s.dec.k === 'hoofd') lijst.push([s.ronde, s.dec.p]);
    M.doe(Math.floor(r() * s.dec.opt.length));
  }
  return { n, s, eerste, lijst };
}
const VERLOOP = [2, 3, 4, 5].map((n) => beurtenlijst(KAAL[n % 2], n, 70 + n));

test('ronden: 8, 7, 6 en 5 beurten per speler', () => {
  for (const { n, lijst } of VERLOOP) {
    for (let ronde = 0; ronde < 4; ronde++) {
      for (let p = 0; p < n; p++) {
        const tel = lijst.filter(([r, q]) => r === ronde && q === p).length;
        assert.equal(tel, BEURTEN[ronde], `${n} spelers, ronde ${ronde + 1}`);
      }
    }
  }
});

test('ronden: om de beurt, met de klok mee', () => {
  for (const { n, lijst } of VERLOOP) {
    for (let i = 1; i < lijst.length; i++) {
      if (lijst[i][0] === lijst[i - 1][0]) assert.equal(lijst[i][1], (lijst[i - 1][1] + 1) % n);
    }
  }
});

test('ronden: de startspeler schuift elke ronde één plaats door', () => {
  for (const { n, eerste, lijst } of VERLOOP) {
    for (let ronde = 0; ronde < 4; ronde++) {
      assert.equal(lijst.find(([r]) => r === ronde)[1], (eerste + ronde) % n);
    }
  }
});

test('ronden: na ronde 4 is het spel gedaan', () => {
  for (const { n, s, lijst } of VERLOOP) {
    assert.equal(lijst.length, 26 * n);
    assert.deepEqual([s.fase, s.dec, s.eind.length], ['einde', null, n]);
  }
});

test('startspeler: iedereen heeft evenveel kans', () => {
  const R = proefset();
  for (let n = 2; n <= 5; n++) {
    const tel = Array(n).fill(0);
    for (let seed = 1; seed <= 1200; seed++) tel[nieuwSpel(R, { n, seed }).start]++;
    for (const v of tel) assert.ok(Math.abs(v - 1200 / n) < 90, `${n} spelers: ${tel}`);
  }
});

test('beurt: elke actie kost precies 1 blokje', () => {
  const acties = [(M) => actie(M, LEZEN), (M) => actie(M, SCHRIJVEN), (M) => actie(M, SPREKEN), (M) => speel(M, 9, SPREKEN)];
  for (const doe of acties) {
    const M = tafel(proefset(), { hand: [9] });
    doe(M);
    werkAf(M);
    assert.deepEqual(M.s.sp.map((q) => q.blok), [7, 8]);
    assert.equal(M.s.dec.p, 1);
  }
});

test('beurt: de keuze is elke speelbare kaart in elke rij, plus de drie rijacties', () => {
  for (const R of KAAL) {
    const r = rng(11);
    let speelbaar = 0;
    for (let t = 0; t < 120; t++) {
      const rijen = [[], [], []];
      const hand = [];
      const arm = r() < 0.5; // de helft van de keren zijn er weinig boeken
      const kaarten = R.kaarten.map((k) => ({ k, w: r() })).sort((a, b) => a.w - b.w).slice(0, 4 + Math.floor(r() * 18));
      for (const { k } of kaarten) {
        const x = k.rijen[Math.floor(r() * k.rijen.length)];
        if (r() < 0.7 && rijen[x].length < 5) rijen[x].push([k.i, arm ? +(r() < 0.1 && k.cap > 0) : Math.floor(r() * (k.cap + 1))]);
        else hand.push(k.i);
      }
      const idee = SOORTEN.map(() => Math.floor(r() * 2.4));
      const M = tafel(R, { rijen, hand, idee });
      const tot = som(rijen.flat().map((x) => x[1]));
      const verwacht = [];
      for (const c of hand) {
        const k = R.kaarten[c];
        if (!manieren(k, idee).length) continue;
        for (const x of k.rijen) if (rijen[x].length < 5 && tot >= BOEKKOST[rijen[x].length]) verwacht.push(`${c} in ${x}`);
      }
      const { opt } = M.s.dec;
      assert.deepEqual(opt.filter((o) => o.a === 'A').map((o) => `${o.c} in ${o.r}`).sort(), verwacht.sort());
      assert.deepEqual(opt.filter((o) => o.a === 'R').map((o) => o.r), [0, 1, 2]);
      speelbaar += verwacht.length;
    }
    assert.ok(speelbaar > 100);
  }
});

// ---------------------------------------------------------------------------
// Een denker aanstellen: rij, boeken en plaats

test('aanstellen: enkel in de rijen die op de kaart staan', () => {
  for (const R of KAAL) {
    for (const k of R.kaarten) {
      const M = tafel(R, { hand: [k.i], idee: [3, 3, 3, 3, 3] });
      assert.deepEqual([0, 1, 2].filter((r) => kanSpelen(M, k.i, r)), gesorteerd(k.rijen), k.naam);
    }
  }
});

test('aanstellen: boekkost 0, 1, 1, 2, 2 volgens de kolom', () => {
  for (let r = 0; r < 3; r++) {
    for (let len = 0; len < 5; len++) {
      const rijen = enkelRij(r, rij(len));
      rijen[(r + 1) % 3] = [[10, 3]]; // boeken uit een andere rij tellen mee
      const M = tafel(proefset(), { rijen, hand: [20] });
      speel(M, 20, r);
      werkAf(M);
      assert.equal(boeken(M.s.sp[0]), 3 - BOEKKOST[len], `rij ${r}, kolom ${len + 1}`);
    }
  }
});

test('aanstellen: met te weinig boeken kan een kaart niet in die kolom', () => {
  for (let len = 0; len < 5; len++) {
    for (let e = 0; e <= 3; e++) {
      const M = tafel(proefset(), { rijen: [rij(len), [[10, e]], []], hand: [20] });
      assert.equal(kanSpelen(M, 20, LEZEN), e >= BOEKKOST[len], `kolom ${len + 1} met ${e} boeken`);
    }
  }
});

test('aanstellen: je kiest zelf van welke kaarten de boeken komen', () => {
  const M = tafel(proefset(), { rijen: [[[0, 1], [1, 0], [2, 2]], [], [[3, 1]]], hand: [20] });
  speel(M, 20, LEZEN); // kolom 4: 2 boeken
  assert.deepEqual(M.s.dec.opt, [[0, 0], [0, 2], [2, 0]]);
  kies(M, 'boekkost', ([r, i]) => r === 0 && i === 2);
  assert.deepEqual(M.s.dec.opt, [[0, 0], [0, 2], [2, 0]]);
  kies(M, 'boekkost', ([r]) => r === 2);
  assert.deepEqual(M.s.sp[0].rijen.map((x) => x.map((y) => y.e)), [[1, 0, 1, 0], [], [0]]);
});

test('aanstellen: een volle rij neemt geen zesde kaart', () => {
  for (let r = 0; r < 3; r++) {
    const M = tafel(proefset(), { rijen: enkelRij(r, rij(5, 0, 3)), hand: [20] });
    assert.deepEqual([0, 1, 2].filter((x) => kanSpelen(M, 20, x)), [0, 1, 2].filter((x) => x !== r));
  }
});

test('aanstellen: de kaart gaat uit de hand naar de eerste vrije plaats, zonder boeken', () => {
  const M = tafel(proefset(), { rijen: [[], [[0, 2], [1, 0]], []], hand: [20, 21, 22] });
  speel(M, 21, SCHRIJVEN);
  assert.deepEqual(M.s.sp[0].hand, [20, 22]);
  assert.deepEqual(M.s.sp[0].rijen[1].map((x) => x.c), [0, 1, 21]);
  assert.deepEqual(M.s.sp[0].rijen[1][2], { c: 21, e: 0, b: 0, g: [], u: 0 });
});

test('aanstellen: geen rijopbrengst, en de bruine krachten in de rij werken niet', () => {
  const R = proefset({ 0: { kracht: { kl: 'bruin', op: [{ o: 'idee', uit: 'voorraad', t: 3 }] } } });
  for (let r = 0; r < 3; r++) {
    const M = tafel(R, { rijen: enkelRij(r, [[0, 1]]), hand: [20] });
    speel(M, 20, r);
    const q = M.s.sp[0];
    assert.deepEqual([q.idee, boeken(q), q.hand, M.s.dec.p], [NIETS, 0, [], 1]);
  }
});

test('aanstellen: een tweede denker via een kracht kost gewoon ideeën en boeken', () => {
  const R = proefset({ 20: { kracht: { kl: 'wit', op: [{ o: 'speel', rij: [SCHRIJVEN] }] } }, 21: { kost: [1, 0, 0, 0, 0] } });
  const M = tafel(R, { rijen: [[], [[0, 3]], []], hand: [20, 21, 22], idee: [0, 1, 1, 0, 0] });
  speel(M, 20, SCHRIJVEN);
  assert.deepEqual(M.s.dec.opt.map((o) => [o.a, o.c, o.r]), [['A', 21, 1], ['A', 22, 1], ['niet', undefined, undefined]]);
  kies(M, 'extra', (o) => o.c === 21); // 2 andere ideeën in plaats van het gevraagde
  const q = M.s.sp[0];
  assert.deepEqual([q.idee, boeken(q), q.rijen[1].length, q.blok], [NIETS, 1, 3, 7]);
});

// ---------------------------------------------------------------------------
// Een denker betalen

test('kosten: een gratis kaart kost geen ideeën', () => {
  const M = tafel(proefset(), { hand: [20], idee: [0, 1, 0, 0, 0] });
  speel(M, 20, LEZEN);
  assert.deepEqual(M.s.sp[0].idee, [0, 1, 0, 0, 0]);
});

test('kosten: elk gevraagd idee wordt betaald, de rest blijft', () => {
  const R = proefset({ 20: { kost: [1, 0, 0, 2, 0] } });
  const M = tafel(R, { hand: [20], idee: [1, 1, 0, 2, 0] });
  speel(M, 20, LEZEN);
  assert.deepEqual(M.s.sp[0].idee, [0, 1, 0, 0, 0]);
  for (const idee of [[0, 0, 0, 2, 0], [1, 0, 0, 1, 0], [1, 1, 0, 1, 0]]) {
    assert.equal(kanSpelen(tafel(R, { hand: [20], idee }), 20, LEZEN), false, `voorraad ${idee}`);
  }
});

test('kosten: bij "of" volstaat één van de gevraagde ideeën', () => {
  const R = proefset({ 20: { kost: [1, 0, 0, 1, 0], of: true } });
  for (const idee of [[1, 0, 0, 0, 0], [0, 0, 0, 1, 0]]) {
    const M = tafel(R, { hand: [20], idee });
    speel(M, 20, LEZEN);
    assert.deepEqual(M.s.sp[0].idee, NIETS);
  }
  const M = tafel(R, { hand: [20], idee: [1, 0, 0, 1, 0] });
  speel(M, 20, LEZEN);
  assert.deepEqual(M.s.dec.opt.map(String).sort(), ['0,0,0,1,0', '1,0,0,0,0']);
});

test('kosten: een vrij vakje aanvaardt elk idee', () => {
  const R = proefset({ 20: { wild: 1 } });
  for (const t of SOORTEN) {
    const M = tafel(R, { hand: [20], idee: SOORTEN.map((i) => (i === t ? 1 : 0)) });
    speel(M, 20, LEZEN);
    assert.deepEqual(M.s.sp[0].idee, NIETS);
  }
});

test('kosten: twee ideeën tellen samen als één idee naar keuze', () => {
  const R = proefset({ 20: { kost: [1, 0, 0, 0, 0] }, 21: { kost: [1, 0, 0, 1, 0], of: true }, 22: { kost: [2, 0, 0, 0, 0] } });
  for (const [c, idee] of [[20, [0, 2, 0, 0, 0]], [20, [0, 1, 1, 0, 0]], [21, [0, 1, 0, 0, 1]], [22, [1, 1, 0, 0, 1]], [22, [0, 2, 1, 0, 1]]]) {
    const M = tafel(R, { hand: [c], idee });
    speel(M, c, LEZEN);
    assert.deepEqual(M.s.sp[0].idee, NIETS, `kaart ${c} met ${idee}`);
  }
});

test('kosten: één ander idee volstaat niet', () => {
  const R = proefset({ 20: { kost: [1, 0, 0, 0, 0] }, 21: { kost: [1, 0, 0, 1, 0], of: true }, 22: { kost: [2, 0, 0, 0, 0] } });
  for (const [c, idee] of [[20, [0, 1, 0, 0, 0]], [21, [0, 0, 1, 0, 0]], [22, [1, 1, 0, 0, 0]], [22, [0, 1, 1, 1, 0]]]) {
    assert.equal(kanSpelen(tafel(R, { hand: [c], idee }), c, LEZEN), false, `kaart ${c} met ${idee}`);
  }
});

test('kosten: de speler kiest zelf waarmee hij betaalt', () => {
  const R = proefset({ 20: { kost: [1, 0, 0, 0, 0], wild: 1 } });
  const M = tafel(R, { hand: [20], idee: [1, 1, 0, 1, 0] });
  speel(M, 20, LEZEN);
  assert.deepEqual(M.s.dec.opt.map(String).sort(), ['1,0,0,1,0', '1,1,0,0,0']);
  kies(M, 'betaal', (x) => x[3] === 1);
  assert.deepEqual(M.s.sp[0].idee, [0, 1, 0, 0, 0]);
});

test('kosten: elke betaling die de motor toont mag, en geen enkele zuinige ontbreekt', () => {
  for (const { k, f, mag, naam } of prijzen()) {
    const motor = betalingen(k, f);
    const wettig = new Set(mag.map(String));
    assert.equal(new Set(motor.map(String)).size, motor.length, `${naam}: dubbel`);
    for (const x of motor) assert.ok(wettig.has(String(x)), `${naam}: ${x} mag niet`);
    // Wat de motor weglaat, is verspilling: er bestaat een betaling die er helemaal in past.
    for (const x of mag) assert.ok(motor.some((y) => y.every((v, i) => v <= x[i])), `${naam}: ${x} ontbreekt`);
  }
});

test('kosten: de snelle controles zeggen hetzelfde als de volledige telling', () => {
  for (const { k, f, mag, naam } of prijzen()) {
    assert.equal(betaalbaar(k, f), mag.length > 0, naam);
    assert.equal(tekort(k, f) === 0, mag.length > 0, naam);
    const x = besteBetaling(k, f);
    if (!mag.length) assert.equal(x, null, naam);
    else assert.ok(geldigeBetaling(k, x) && x.every((v, i) => v <= f[i]) && mag.some((y) => String(y) === String(x)), `${naam}: ${x}`);
  }
});

test('kosten: de prijzen in de Wingspan-set kloppen met de kaartgegevens', () => {
  for (const k of WINGSPAN.kaarten) assert.equal(k.kostTot, Number(k.rij['Total food cost'] || 0), k.naam);
});

test('kosten: "of" staat altijd tussen losse ideeën, zonder vrij vakje', () => {
  for (const k of SETS.flatMap((R) => R.kaarten).filter((x) => x.of)) {
    assert.ok(k.wild === 0 && k.kost.every((v) => v <= 1) && som(k.kost) >= 2, k.naam);
  }
});

test('kosten: betaling en boeken mogen meteen bij de keuze zitten', () => {
  const R = proefset({ 20: { kost: [1, 0, 0, 0, 0], wild: 1 } });
  const M = tafel(R, { rijen: [[[0, 1], [1, 1], [2, 1]], [], []], hand: [20], idee: [1, 1, 0, 1, 0] });
  speel(M, 20, LEZEN, { betaal: [1, 1, 0, 0, 0], boeken: [[0, 2], [0, 0]] });
  assert.deepEqual(M.s.sp[0].idee, [0, 0, 0, 1, 0]);
  assert.deepEqual(M.s.sp[0].rijen[0].map((x) => x.e), [0, 1, 0, 0]);
});

test('kosten: te veel, te weinig of ideeën die je niet hebt, worden geweigerd', () => {
  const R = proefset({ 20: { kost: [1, 0, 0, 0, 0] } });
  for (const betaal of [NIETS, [0, 1, 0, 0, 0], [1, 1, 0, 0, 0], [0, 2, 1, 0, 0], [0, 0, 0, 2, 0]]) {
    const M = tafel(R, { hand: [20], idee: [1, 2, 1, 0, 0] });
    assert.throws(() => speel(M, 20, LEZEN, { betaal }), /Ongeldige betaling/, `betaling ${betaal}`);
  }
});

test('kosten: na een geweigerde betaling kan de speler opnieuw kiezen', () => {
  const R = proefset({ 20: { kost: [1, 0, 0, 0, 0] } });
  const M = tafel(R, { rijen: [[[0, 1]], [], []], hand: [20], idee: [1, 1, 0, 0, 0] });
  for (const extra of [{ betaal: [0, 1, 0, 0, 0] }, { betaal: [1, 0, 0, 0, 0], boeken: [[2, 0]] }]) {
    const voor = JSON.parse(JSON.stringify(M.s));
    assert.throws(() => M.doe(0, extra));
    assert.deepEqual(JSON.parse(JSON.stringify(M.s)), voor);
  }
  speel(M, 20, LEZEN, { betaal: [1, 0, 0, 0, 0] });
});

test('kosten: negatieve of gebroken aantallen zijn nooit een geldige betaling', () => {
  const k = { kost: [1, 0, 0, 0, 0], wild: 0, of: false };
  assert.equal(geldigeBetaling(k, [1, -1, 2, 0, 0]), false); // 2 ideeën inwisselen voor 1 ander idee uit de voorraad
  assert.equal(geldigeBetaling(k, [0.5, 1, 0, 0, 0]), false);
});

// ---------------------------------------------------------------------------
// De drie rijacties

test('Lezen: 1, 1, 2, 2, 3, 3 ideeën bij 0 tot 5 kaarten in de rij', () => {
  for (let len = 0; len <= 5; len++) {
    const { idee, boek, hand } = opbrengst(LEZEN, len);
    assert.deepEqual([idee, boek, hand], [IDEEEN[len], 0, 0], `${len} kaarten`);
  }
});

test('Schrijven: 2, 2, 3, 3, 4, 4 boeken bij 0 tot 5 kaarten in de rij', () => {
  for (let len = 0; len <= 5; len++) {
    const { idee, boek, hand } = opbrengst(SCHRIJVEN, len);
    assert.deepEqual([idee, boek, hand], [0, BOEKEN[len], 0], `${len} kaarten`);
  }
});

test('Spreken: 1, 1, 2, 2, 3, 3 kaarten bij 0 tot 5 kaarten in de rij', () => {
  for (let len = 0; len <= 5; len++) {
    const { idee, boek, hand } = opbrengst(SPREKEN, len);
    assert.deepEqual([idee, boek, hand], [0, 0, KAARTEN[len]], `${len} kaarten`);
  }
});

test('rijactie: enkel de kaarten in de gekozen rij tellen', () => {
  const vol = { rijen: [rij(1), rij(5, 10), rij(3, 20)], bib: [0, 1, 2, 3, 4] };
  const lees = tafel(proefset(), vol);
  actie(lees, LEZEN);
  werkAf(lees);
  assert.equal(som(lees.s.sp[0].idee), IDEEEN[1]);
  const spreek = tafel(proefset(), vol);
  actie(spreek, SPREKEN);
  werkAf(spreek);
  assert.equal(spreek.s.sp[0].hand.length, KAARTEN[3]);
});

test('ruil: enkel bij 1, 3 en 5 kaarten in de rij, en één keer', () => {
  for (let r = 0; r < 3; r++) {
    for (let len = 0; len <= 5; len++) {
      assert.equal(opbrengst(r, len, { ruilen: true }).ruil, RUIL[len] ? 1 : 0, `rij ${r}, ${len} kaarten`);
    }
  }
});

test('ruil: geeft precies 1 extra en kost precies 1', () => {
  for (const len of [1, 3, 5]) {
    assert.deepEqual(opbrengst(LEZEN, len, { ruilen: true }), { idee: IDEEEN[len] + 1, boek: 0, hand: -1, ruil: 1 });
    assert.deepEqual(opbrengst(SCHRIJVEN, len, { ruilen: true }), { idee: -1, boek: BOEKEN[len] + 1, hand: 0, ruil: 1 });
    assert.deepEqual(opbrengst(SPREKEN, len, { ruilen: true }), { idee: 0, boek: -1, hand: KAARTEN[len] + 1, ruil: 1 });
  }
});

test('ruil: zonder iets om af te geven is er geen ruil', () => {
  for (const len of [1, 3, 5]) {
    assert.equal(opbrengst(LEZEN, len, { hand: [] }).ruil, 0);
    assert.equal(opbrengst(SCHRIJVEN, len, { idee: NIETS }).ruil, 0);
    assert.equal(opbrengst(SPREKEN, len, { e: 0 }).ruil, 0);
  }
});

test('ruil bij Lezen: kaart naar de aflegstapel, extra idee uit de Bibliotheek', () => {
  const M = tafel(proefset(), { rijen: [rij(1), [], []], hand: [60, 61], bib: [0, 1, 2, 3, 4] });
  actie(M, LEZEN);
  kies(M, 'steen', (o) => o.t === 2);
  assert.deepEqual(M.s.dec.opt, [-1, 60, 61]);
  kies(M, 'ruilKaart', (c) => c === 61);
  assert.deepEqual(M.s.dec.opt.map((o) => o.z), [0, 1, 3, 4]);
  kies(M, 'steen', (o) => o.t === 4);
  assert.deepEqual([M.s.sp[0].idee, M.s.sp[0].hand, M.s.af, M.s.bib], [[0, 0, 1, 0, 1], [60], [61], [0, 1, 3]]);
  assert.equal(M.s.dec.k, 'hoofd');
});

test('ruil bij Schrijven: elk idee dat je hebt mag je afgeven', () => {
  const M = tafel(proefset(), { rijen: [[], [[0], [1], [2]], []], idee: [0, 2, 0, 1, 0] });
  actie(M, SCHRIJVEN);
  for (let j = 0; j < 3; j++) kies(M, 'leg', ([, i]) => i === 0);
  assert.deepEqual(M.s.dec.opt, [-1, 1, 3]);
  kies(M, 'ruilIdee', (i) => i === 3);
  kies(M, 'leg', ([, i]) => i === 2);
  assert.deepEqual(M.s.sp[0].idee, [0, 2, 0, 0, 0]);
  assert.deepEqual(M.s.sp[0].rijen[1].map((x) => x.e), [3, 0, 1]);
});

test('ruil bij Schrijven: niet als er nergens nog een boek bij past', () => {
  const M = tafel(proefset(), { rijen: [[], [[0, 1]], []], idee: [1, 1, 1, 1, 1] });
  actie(M, SCHRIJVEN);
  assert.equal(M.s.dec.k, 'hoofd');
  assert.deepEqual([boeken(M.s.sp[0]), som(M.s.sp[0].idee)], [3, 5]);
});

test('ruil bij Spreken: het boek mag van elke kaart komen', () => {
  const M = tafel(proefset(), { rijen: [[[5, 2]], [[6, 1], [7, 0]], [[0, 1]]] });
  actie(M, SPREKEN);
  kies(M, 'trek', (o) => o === 3);
  assert.deepEqual(M.s.dec.opt, [-1, [0, 0], [1, 0], [2, 0]]);
  kies(M, 'ruilBoek', (o) => o[0] === 1);
  kies(M, 'trek', (o) => o === 0);
  assert.deepEqual(M.s.sp[0].rijen.map((x) => x.map((y) => y.e)), [[2], [0, 0], [1]]);
  assert.equal(M.s.sp[0].hand.length, 2);
});

test('rijactie: eerst de opbrengst, dan de ruil, dan de krachten van rechts naar links', () => {
  const geef = (t) => ({ kracht: { kl: 'bruin', op: [{ o: 'idee', uit: 'voorraad', t }] } });
  const M = tafel(proefset({ 0: geef(0), 1: geef(1), 2: geef(2) }), { rijen: [rij(3), [], []], hand: [60], bib: [0, 1, 2, 3, 4] });
  M.ev = [];
  actie(M, LEZEN);
  werkAf(M, WEL_RUILEN);
  const verloop = M.ev.filter((e) => e.e === 'idee' || e.e === 'weg').map((e) => (e.e === 'weg' ? 'ruil' : e.van === 'bib' ? 'steen' : e.t));
  assert.deepEqual(verloop, ['steen', 'steen', 'ruil', 'steen', 2, 1, 0]);
});

// ---------------------------------------------------------------------------
// Stenen uit de Bibliotheek

// Alle mogelijke Bibliotheken: 1 tot 5 stenen, gesorteerd.
function* bibliotheken(max = 5, van = 0, tot = []) {
  if (tot.length) yield tot;
  if (max) for (let z = van; z < 6; z++) yield* bibliotheken(max - 1, z, [...tot, z]);
}

test('stenen: vijf zijden met één idee, de zesde is een keuzesteen', () => {
  assert.deepEqual(WINGSPAN.zijden, [[0], [1], [2], [3], [4], [0, 1]]);
  assert.deepEqual(ACADEMIE.zijden, [[0], [1], [2], [3], [4], SOORTEN]);
});

test('stenen: elke zijde valt even vaak', () => {
  const M = begin(proefset(), 2, 12);
  const tel = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 12000; i++) tel[M.gooiSteen()]++;
  for (const v of tel) assert.ok(Math.abs(v - 2000) < 200, String(tel));
});

test('stenen: je kiest elke steen die er ligt, de keuzesteen met elk van zijn ideeën', () => {
  for (const { zijden } of SETS) {
    const R = proefset({}, { zijden });
    for (const bib of bibliotheken()) {
      const M = tafel(R, { bib });
      actie(M, LEZEN);
      const verwacht = [...new Set(bib)].flatMap((z) => zijden[z].map((t) => `${z}:${t}`));
      assert.deepEqual(M.s.dec.opt.filter((o) => !o.her).map((o) => `${o.z}:${o.t}`), verwacht, `stenen ${bib}`);
    }
  }
});

test('stenen: hergooien mag enkel als alle stenen dezelfde zijde tonen', () => {
  for (const { zijden } of SETS) {
    const R = proefset({}, { zijden });
    for (const bib of bibliotheken()) {
      const M = tafel(R, { bib });
      actie(M, LEZEN);
      assert.equal(M.s.dec.opt.some((o) => o.her), bib.every((z) => z === bib[0]), `stenen ${bib}`);
    }
  }
});

test('stenen: een genomen steen geeft 1 idee en verlaat de Bibliotheek', () => {
  const R = proefset({}, { zijden: ACADEMIE.zijden });
  for (const [z, t, over] of [[0, 0, [0, 3, 5]], [3, 3, [0, 0, 5]], [5, 0, [0, 0, 3]], [5, 4, [0, 0, 3]]]) {
    const M = tafel(R, { bib: [0, 0, 3, 5] });
    actie(M, LEZEN);
    kies(M, 'steen', (o) => o.z === z && o.t === t);
    assert.deepEqual(M.s.sp[0].idee, SOORTEN.map((i) => (i === t ? 1 : 0)));
    assert.deepEqual(M.s.bib, over);
  }
});

test('stenen: hergooien legt alle 5 stenen terug en je krijgt nog altijd alles', () => {
  const M = tafel(proefset(), { rijen: [rij(4), [], []], bib: [3, 3, 3] }); // 3 ideeën
  let z = 0;
  M.gooiSteen = () => z++; // vaste worp: 0, 1, 2, 3, 4
  actie(M, LEZEN);
  kies(M, 'steen', (o) => o.her);
  assert.deepEqual([M.s.sp[0].idee, M.s.bib], [NIETS, [0, 1, 2, 3, 4]]);
  werkAf(M);
  assert.deepEqual([som(M.s.sp[0].idee), M.s.bib.length], [3, 2]);
});

test('stenen: na een nieuwe gelijke worp mag je opnieuw gooien', () => {
  const M = tafel(proefset(), { bib: [1, 1] });
  M.gooiSteen = () => 4;
  actie(M, LEZEN);
  kies(M, 'steen', (o) => o.her);
  assert.deepEqual([M.s.bib, M.s.dec.opt], [[4, 4, 4, 4, 4], [{ z: 4, t: 4 }, { her: 1 }]]);
});

test('stenen: ook tussen twee stenen in mag je hergooien', () => {
  const M = tafel(proefset(), { rijen: [rij(2), [], []], bib: [1, 3, 3] });
  actie(M, LEZEN);
  assert.ok(!M.s.dec.opt.some((o) => o.her));
  kies(M, 'steen', (o) => o.z === 1);
  assert.ok(M.s.dec.opt.some((o) => o.her));
});

test('stenen: de laatste steen weg, dan liggen er meteen 5 nieuwe', () => {
  const M = tafel(proefset(), { bib: [2] });
  actie(M, LEZEN);
  kies(M, 'steen', (o) => o.t === 2);
  assert.deepEqual([M.s.dec.p, M.s.sp[0].idee, M.s.bib.length], [1, [0, 0, 1, 0, 0], 5]);
});

test('stenen: raakt de Bibliotheek leeg tijdens een actie, dan neem je verder uit de nieuwe worp', () => {
  const M = tafel(proefset(), { rijen: [rij(2), [], []], bib: [2] });
  actie(M, LEZEN);
  kies(M, 'steen', (o) => o.t === 2);
  assert.equal(M.s.bib.length, 5);
  assert.equal(M.s.dec.p, 0);
  kies(M, 'steen', (o) => !o.her);
  assert.equal(M.s.bib.length, 4);
  assert.equal(som(M.s.sp[0].idee), 2);
});

test('stenen: genomen stenen blijven weg tot er opnieuw gegooid wordt', () => {
  const M = tafel(proefset(), { rijen: [rij(2), [], []], bib: [0, 1, 2, 3, 4] });
  actie(M, LEZEN);
  werkAf(M);
  assert.deepEqual([M.s.dec.p, M.s.bib], [1, [2, 3, 4]]);
  actie(M, LEZEN);
  werkAf(M);
  assert.deepEqual([M.s.dec.p, M.s.bib], [0, [3, 4]]);
});

// ---------------------------------------------------------------------------
// Boeken leggen

test('boeken: op elke kaart met plaats, in elke rij', () => {
  const R = proefset({ 3: { cap: 0 } });
  const M = tafel(R, { rijen: [[[0, 1], [1, 3]], [[2]], [[3], [4, 2]]] });
  actie(M, SCHRIJVEN);
  assert.deepEqual(M.s.dec.opt, [[0, 0], [1, 0], [2, 1]]);
});

test('boeken: nooit meer dan er op de kaart passen', () => {
  const R = proefset({ 0: { cap: 1 }, 1: { cap: 2 }, 2: { cap: 6 } });
  const M = tafel(R, { rijen: [[], rij(5), []] }); // 4 boeken
  actie(M, SCHRIJVEN);
  kies(M, 'leg', ([, i]) => i === 0);
  assert.ok(!M.s.dec.opt.some(([, i]) => i === 0));
  kies(M, 'leg', ([, i]) => i === 1);
  kies(M, 'leg', ([, i]) => i === 1);
  assert.deepEqual(M.s.dec.opt.map(([, i]) => i), [2, 3, 4]);
  kies(M, 'leg', ([, i]) => i === 2);
  assert.deepEqual(M.s.sp[0].rijen[1].map((x) => x.e), [1, 2, 1, 0, 0]);
});

test('boeken: wat nergens past, gaat verloren', () => {
  const M = tafel(proefset(), { rijen: [[], [[0, 3], [1, 2], [2, 3], [3, 3]], []] }); // 4 boeken, plaats voor 1
  actie(M, SCHRIJVEN);
  assert.deepEqual([boeken(M.s.sp[0]), M.s.dec.p], [12, 1]);
});

test('boeken: zonder denkers levert Schrijven niets op', () => {
  const M = tafel(proefset(), { idee: [1, 1, 1, 1, 1] });
  actie(M, SCHRIJVEN);
  assert.deepEqual([M.s.sp[0].idee, M.s.sp[0].blok, M.s.dec.p], [[1, 1, 1, 1, 1], 7, 1]);
});

// ---------------------------------------------------------------------------
// Kaarten trekken

test('trekken: open kaarten en stapel in elke combinatie', () => {
  const M = tafel(proefset(), { rijen: [[], [], rij(4)], open: [70, 71, 72] }); // 3 kaarten
  const boven = M.s.stapel.at(-1);
  actie(M, SPREKEN);
  assert.deepEqual(M.s.dec.opt, [0, 1, 2, 3]);
  kies(M, 'trek', (o) => o === 1);
  assert.deepEqual(M.s.dec.opt, [0, 2, 3]);
  kies(M, 'trek', (o) => o === 3);
  kies(M, 'trek', (o) => o === 0);
  assert.deepEqual(M.s.sp[0].hand, [71, boven, 70]);
});

test('open kaarten: aanvullen pas op het einde van de beurt', () => {
  const M = tafel(proefset(), { rijen: [[], [], rij(2)], open: [70, 71, 72] }); // 2 kaarten
  const [b, a] = M.s.stapel.slice(-2);
  actie(M, SPREKEN);
  kies(M, 'trek', (o) => o === 0);
  assert.deepEqual(M.s.open, [-1, 71, 72]);
  kies(M, 'trek', (o) => o === 2);
  assert.deepEqual([M.s.dec.p, M.s.open], [1, [a, 71, b]]);
});

test('open kaarten: tijdens de krachten blijft de lege plaats leeg', () => {
  const R = proefset({ 0: { kracht: { kl: 'bruin', op: [{ o: 'trek', n: 1 }] } } });
  const M = tafel(R, { rijen: [[], [], rij(1)], open: [70, 71, 72] });
  actie(M, SPREKEN);
  kies(M, 'trek', (o) => o === 1);
  assert.deepEqual([M.s.dec.k, M.s.dec.p, M.s.dec.opt], ['trek', 0, [0, 2, 3]]);
});

test('open kaarten: na 3 open kaarten kan je enkel nog van de stapel trekken', () => {
  const R = proefset({ 0: { kracht: { kl: 'bruin', op: [{ o: 'trek', n: 1 }] } } });
  const M = tafel(R, { rijen: [[], [], rij(4)], open: [70, 71, 72] });
  const boven = M.s.stapel.at(-1);
  actie(M, SPREKEN);
  for (let j = 0; j < 3; j++) kies(M, 'trek', (o) => o !== 3);
  assert.deepEqual([M.s.sp[0].hand, M.s.dec.p], [[70, 71, 72, boven], 1]);
  assert.ok(M.s.open.every((c) => c >= 0));
});

test('open kaarten: op het einde van een ronde alle drie vervangen', () => {
  const M = tafel(proefset(), { open: [70, 71, 72], blok: [1, 0] });
  const nieuw = M.s.stapel.slice(-3).reverse();
  actie(M, SCHRIJVEN);
  assert.deepEqual([M.s.ronde, M.s.open, gesorteerd(M.s.af)], [1, nieuw, [70, 71, 72]]);
});

test('trekken: geen limiet op handkaarten of ideeën', () => {
  const M = tafel(proefset(), { hand: rij(40, 20).map((x) => x[0]), idee: [9, 9, 9, 9, 9], n: 3 });
  actie(M, SPREKEN);
  werkAf(M);
  assert.deepEqual([M.s.sp[0].hand.length, som(M.s.sp[0].idee)], [41, 45]);
});

test('stapel op: de aflegstapel is de nieuwe stapel, ook midden in een actie', () => {
  const M = tafel(proefset(), { rijen: [[], [], rij(4)], stapel: [30], af: [40, 41, 42, 43, 44], open: [70, 71, 72] });
  actie(M, SPREKEN);
  kies(M, 'trek', (o) => o === 3);
  assert.deepEqual([M.s.sp[0].hand, M.s.stapel.length, M.s.af.length], [[30], 0, 5]);
  kies(M, 'trek', (o) => o === 3);
  assert.deepEqual([M.s.stapel.length, M.s.af.length], [4, 0]);
  kies(M, 'trek', (o) => o === 3);
  assert.deepEqual(gesorteerd([...M.s.sp[0].hand, ...M.s.stapel]), [30, 40, 41, 42, 43, 44]);
  assert.deepEqual(M.s.open, [70, 71, 72]);
});

test('stapel op: de aflegstapel wordt geschud', () => {
  const tel = new Map();
  for (let seed = 1; seed <= 400; seed++) {
    const M = tafel(proefset(), { seed, stapel: [], af: [40, 41, 42, 43], open: [70, 71, 72] });
    actie(M, SPREKEN);
    kies(M, 'trek', (o) => o === 3);
    const [c] = M.s.sp[0].hand;
    tel.set(c, (tel.get(c) || 0) + 1);
  }
  for (const c of [40, 41, 42, 43]) assert.ok(Math.abs(tel.get(c) - 100) < 45, `kaart ${c}: ${tel.get(c)} keer`);
});

test('stapel op: ook bij het aanvullen van de open kaarten', () => {
  const M = tafel(proefset(), { stapel: [], af: [40, 41], open: [70, 71, 72] });
  actie(M, SPREKEN);
  kies(M, 'trek', (o) => o === 1);
  assert.ok([40, 41].includes(M.s.open[1]));
  assert.deepEqual([M.s.stapel.length, M.s.af.length], [1, 0]);
});

test('stapel en aflegstapel op: je trekt enkel wat er nog ligt', () => {
  const M = tafel(proefset(), { rijen: [[], [], rij(4)], stapel: [30], af: [], open: [70, -1, -1] }); // 3 kaarten, 2 over
  actie(M, SPREKEN);
  kies(M, 'trek', (o) => o === 0);
  assert.deepEqual([M.s.sp[0].hand, M.s.open, M.s.dec.k, M.s.dec.p], [[70, 30], [-1, -1, -1], 'hoofd', 1]);
});

// ---------------------------------------------------------------------------
// Hele partijen

// Speelt een willekeurige partij en laat elke beurt nakijken: keur(voor, na, speler, hoofdkeuze, gebeurtenissen).
function speelEnKeur(R, n, seed, keur) {
  const r = rng(seed);
  const s = nieuwSpel(R, { n, seed });
  const ev = [];
  const M = new Motor(R, s, ev);
  for (let p = 0; p < n; p++) M.doeOpzet(p, willekeurigeOpzet(M, p, r));
  while (s.fase === 'spel') {
    const { opt, p } = s.dec;
    const o = opt[Math.floor(r() * opt.length)];
    const voor = kloon(s);
    ev.length = 0;
    M.doe(opt.indexOf(o));
    while (s.fase === 'spel' && s.dec.k !== 'hoofd') {
      controleer(R, s);
      M.doe(Math.floor(r() * s.dec.opt.length));
    }
    controleer(R, s);
    keur(voor, s, p, o, ev);
  }
  return s;
}
const ruimte = (R, q) => som(q.rijen.flat().map((x) => R.kaarten[x.c].cap - x.e));

test('hele partij zonder krachten: elke beurt doet precies wat het bord zegt', () => {
  for (const R of KAAL) {
    for (let n = 2; n <= 5; n++) {
      speelEnKeur(R, n, 300 + n, (voor, na, p, o, ev) => {
        const a = voor.sp[p];
        const b = na.sp[p];
        const len = a.rijen[o.r].length;
        const verschil = [som(b.idee) - som(a.idee), boeken(b) - boeken(a), b.hand.length - a.hand.length];
        const ruil = o.a === 'R' ? ev.filter((e) => e.ruil || e.e === 'boekWeg').length : 0;
        assert.ok(ruil === 0 || (ruil === 1 && RUIL[len]));
        if (o.a === 'A') {
          const k = R.kaarten[o.c];
          const betaald = a.idee.map((v, i) => v - b.idee[i]);
          assert.ok(manieren(k, a.idee).some((x) => String(x) === String(betaald)), `${k.naam}: betaald ${betaald}`);
          assert.deepEqual(verschil, [0 - som(betaald), 0 - BOEKKOST[len], -1]);
          assert.deepEqual(b.rijen[o.r].map((x) => x.c), [...a.rijen[o.r].map((x) => x.c), o.c]);
        } else if (o.r === LEZEN) {
          assert.deepEqual(verschil, [IDEEEN[len] + ruil, 0, 0 - ruil]);
        } else if (o.r === SCHRIJVEN) {
          assert.deepEqual(verschil, [0 - ruil, Math.min(BOEKEN[len] + ruil, ruimte(R, a)), 0]);
        } else {
          assert.deepEqual(verschil, [0, 0 - ruil, KAARTEN[len] + ruil]);
        }
        for (let q = 0; q < n; q++) {
          if (q !== p) assert.deepEqual([na.sp[q].idee, na.sp[q].hand, na.sp[q].rijen], [voor.sp[q].idee, voor.sp[q].hand, voor.sp[q].rijen]);
          if (na.ronde === voor.ronde) assert.equal(na.sp[q].blok, voor.sp[q].blok - (q === p ? 1 : 0));
        }
        if (na.fase === 'spel') assert.ok(na.open.every((c) => c >= 0));
      });
    }
  }
});

test('hele partij met krachten: eerst de volledige opbrengst van de rij, dan pas de krachten', () => {
  for (const R of SETS) {
    for (let n = 2; n <= 5; n++) {
      speelEnKeur(R, n, 500 + n, (voor, na, p, o, ev) => {
        if (o.a !== 'R') return;
        const a = voor.sp[p];
        const len = a.rijen[o.r].length;
        const eerst = ev.slice(0, ev.findIndex((e) => e.e === 'kracht' || e.e === 'eindeBeurt'));
        const ruil = eerst.filter((e) => e.ruil || e.e === 'boekWeg').length;
        assert.ok(ruil === 0 || (ruil === 1 && RUIL[len]));
        const tel = (soort) => som(eerst.filter((e) => e.e === soort && e.p === p).map((e) => e.n ?? 1));
        assert.deepEqual([tel('idee'), tel('boek'), tel('trek')], [
          o.r === LEZEN ? IDEEEN[len] + ruil : 0,
          o.r === SCHRIJVEN ? Math.min(BOEKEN[len] + ruil, ruimte(R, a)) : 0,
          o.r === SPREKEN ? KAARTEN[len] + ruil : 0,
        ]);
      });
    }
  }
});

test('hele partij met krachten: elk levenswerk zit op precies één plaats', () => {
  for (const R of SETS) {
    speelEnKeur(R, 4, 900, (voor, na) => {
      const alle = [...na.bStapel, ...na.bAf, ...na.sp.flatMap((q) => q.bonus)];
      assert.deepEqual(gesorteerd(alle), R.bonussen.map((b) => b.i));
    });
  }
});
