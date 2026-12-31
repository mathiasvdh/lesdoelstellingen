// Het leerspel: de vaste start klopt, ronde 1 verloopt altijd hetzelfde, en elke tip raadt iets aan wat mag en klopt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { maakAcademie } from '../src/data/set.js';
import { metTeksten } from '../src/data/teksten.js';
import { korteNaam, metNamen } from '../src/data/namen.js';
import { OPBRENGST, tekort } from '../src/engine/motor.js';
import { krachtZinnen } from '../src/data/krachtzin.js';
import { EINDETIP, GEZIEN, RONDE1, RONDETIP, START, STARTTIP, UITLEGGERS, WELKOM } from '../src/data/leerspel.js';
import { LES } from '../src/data/uitleg.js';
import { beginstand, leertafel, lesBij, startkeuze, vasteDenkers, vasteOptie, vasteStap, vosZin } from '../src/spel/leerspel.js';
import { Raad, uitlegger } from '../src/spel/raad.js';
import { dobbel } from '../src/spel/computer.js';
import { Tafel } from '../src/spel/tafel.js';
import { beschrijf, enkelKeuze } from '../src/spel/vragen.js';
import { zichtVan } from '../src/spel/zicht.js';
import { controleer } from './hulp.mjs';

// De basisteksten, niet die uit de Excel. Zo kan een andere naam of tekst op een kaart deze tests nooit laten falen.
const R = maakAcademie();
const denker = (id) => R.kaarten.find((k) => k.id === id);
const zinnen = (t) => t.replace(/v\.Chr\./g, 'vChr').split(/(?<=[.!?])\s+/).filter(Boolean);
const kort = (x, waar) => {
  const tip = metNamen(R, x); assert.doesNotMatch(`${tip.kop} ${tip.tekst}`, /\{(d\d|w:)/, waar);
  assert.ok(tip.kop && tip.tekst, `${waar}: lege tip`); assert.ok(zinnen(tip.tekst).length <= 3, `${waar}: meer dan drie zinnen`);
  for (const z of zinnen(tip.tekst)) assert.ok(z.split(/\s+/).length <= 26, `${waar}: lange zin: ${z}`);
};

// Speelt ronde 1 volgens de lijst. Geeft de tafel en alles wat er gebeurde.
function ronde1() {
  const T = leertafel(R); const ev = [];
  for (const p of [0, 1]) ev.push(...T.opzet(p, startkeuze(R, p)).ev);
  for (;;) {
    const x = vasteStap(T); if (!x) break;
    const i = vasteOptie(R, T.s, x); assert.ok(i >= 0, `keuze ${T.leer.stap + 1} van ronde 1 mag niet: ${JSON.stringify(x)}, de motor vraagt ${T.dec.k} aan speler ${T.dec.p}`);
    ev.push(...T.doe(i).ev); T.sluitAf(); T.leer.stap++;
  }
  return { T, ev };
}

test('elke kaart uit de vaste start bestaat', () => {
  for (const id of vasteDenkers()) assert.ok(denker(id), `denker ${id} bestaat niet meer`);
  assert.equal(new Set(vasteDenkers()).size, vasteDenkers().length, 'een denker staat dubbel in de vaste start');
  assert.deepEqual(START.ik.kaarten.map((id) => korteNaam(denker(id))), ['Heraclitus', 'Epicurus', 'Aristoteles', 'Kant', 'Marx']);
  assert.deepEqual(START.vos.kaarten.map((id) => korteNaam(denker(id))), ['Laozi', 'Diogenes', 'Confucius', 'Spinoza', 'Voltaire']);
  assert.deepEqual(START.open.map((id) => korteNaam(denker(id))), ['Thales', 'Arendt', 'Sartre']);
  assert.deepEqual(START.boven.map((id) => korteNaam(denker(id))), ['Plato', 'Montaigne', 'Francis Bacon', 'Hildegard', 'Marcus Aurelius', 'Popper']);
  for (const w of [...START.werken, ...START.ik.werken, ...START.vos.werken]) assert.ok(R.bonussen.some((b) => b.sleutel === w), w);
  for (const d of START.denkrichtingen) assert.ok(R.doelen.some((x) => x.sleutel === d), d);
});

test('de beginstand is volledig en altijd dezelfde', () => {
  const s = beginstand(R, ['Speler', 'Vos']); assert.deepEqual(s, beginstand(R, ['Speler', 'Vos']));
  controleer(R, s);
  assert.equal(new Set([...s.bStapel, ...s.sp.flatMap((q) => q.opzet.bonus)]).size, R.bonussen.length);
  assert.deepEqual(START.boven.map((id) => R.kaarten.indexOf(denker(id))), s.stapel.slice(-6).reverse()); // de motor neemt van achteren
});

test('komt er een kaart bij, dan ligt die onderaan en verandert ronde 1 niet', () => {
  const extra = { ...denker(29), id: 9999, naam: 'Nieuwe Denker' }; const R2 = { ...R, kaarten: [extra, ...R.kaarten].map((k, i) => ({ ...k, i })), bonussen: R.bonussen.map((b) => ({ ...b, past: b.past && [0, ...b.past] })) };
  const s = beginstand(R2, ['Speler', 'Vos']); assert.equal(R2.kaarten[s.stapel[0]].id, 9999);
  assert.deepEqual(s.stapel.slice(1).map((c) => R2.kaarten[c].id), beginstand(R, ['Speler', 'Vos']).stapel.map((c) => R.kaarten[c].id));
});

test('ronde 1 verloopt twee keer exact hetzelfde', () => {
  const a = ronde1(); const b = ronde1();
  assert.deepEqual(a.ev, b.ev); assert.deepEqual(a.T.s, b.T.s);
  assert.equal(a.T.leer.stap, RONDE1.length); assert.equal(a.T.s.ronde, 1);
  const [ik, vos] = a.T.s.sp; const namen = (q) => q.rijen.map((rij) => rij.map((x) => `${korteNaam(R.kaarten[x.c])} ${x.e}`));
  assert.deepEqual(namen(ik), [['Heraclitus 1'], ['Aristoteles 3'], ['Epicurus 1']]); assert.deepEqual(namen(vos), [['Laozi 1'], [], ['Diogenes 1']]);
  assert.deepEqual(ik.hand.map((c) => korteNaam(R.kaarten[c])), ['Thales', 'Arendt']); assert.deepEqual(ik.idee, [0, 0, 0, 0, 0]); assert.deepEqual([ik.dp, vos.dp], [4, 0]);
});

test('een bewaard leerspel gaat verder waar het was', () => {
  const T = leertafel(R); for (const p of [0, 1]) T.opzet(p, startkeuze(R, p));
  while (T.leer.stap < 17) { T.doe(vasteOptie(R, T.s, vasteStap(T))); T.sluitAf(); T.leer.stap++; }
  const x = JSON.parse(JSON.stringify({ ...T.bewaar(), leer: T.leer })); const U = Tafel.uitBewaard(R, x); U.leer = x.leer;
  while (vasteStap(U)) { const i = vasteOptie(R, U.s, vasteStap(U)); assert.ok(i >= 0); U.doe(i); U.sluitAf(); U.leer.stap++; }
  assert.deepEqual(U.s, ronde1().T.s);
});

test('de tips van ronde 1 zijn kort en kloppen met de kaarten', () => {
  const tips = RONDE1.filter((x) => x.p === 0); for (const x of tips) { kort(x.tip, x.tip.kop); assert.ok(denker(x.tip.wie), x.tip.kop); assert.equal(x.doe.length, 2, x.tip.kop); }
  for (const x of RONDE1.filter((y) => y.p === 1 && y.k === 'hoofd')) assert.ok(zinnen(x.zin).length <= 3, x.zin);
  for (const x of [STARTTIP, EINDETIP, ...RONDETIP.flat()]) { kort(x, x.kop); assert.ok(denker(x.wie), x.kop); }
  assert.deepEqual(RONDETIP.map((x) => x.length > 0), [false, true, true, true]);
  assert.equal(WELKOM.length, 2); for (const k of GEZIEN) assert.ok(LES[k], k);
  // Wat de tips over kosten, plaatsen en punten zeggen.
  const kost = (id) => [denker(id).kost.join(''), denker(id).wild];
  assert.deepEqual([kost(4), kost(10), kost(8)], [['00001', 0], ['10000', 0], ['01010', 1]]);
  assert.deepEqual([denker(4).cap, denker(8).cap, denker(63).vp, denker(98).kostTot, denker(9).kostTot, denker(98).cap, denker(9).cap], [1, 5, 6, 0, 0, 1, 1]);
  for (const id of START.ik.hou) assert.ok(denker(id).maat < 1600); assert.deepEqual(R.beurten, [8, 7, 6, 5]);
  assert.deepEqual(OPBRENGST[1].slice(0, 3), [2, 2, 3]); // ronde 2: met 2 denkers in Schrijven leg je 3 boeken in plaats van 2
});

test('in ronde 1 blijft bij elke keuze precies de aangeraden zet over', () => {
  const T = leertafel(R); for (const p of [0, 1]) T.opzet(p, startkeuze(R, p)); assert.deepEqual(T.spelers.map((x) => x.niveau ?? x.soort), ['mens', 'student']);
  while (vasteStap(T)) {
    const x = vasteStap(T); const i = vasteOptie(R, T.s, x);
    if (x.p === 0) { const v = enkelKeuze(beschrijf(R, zichtVan(T.s, 0), T.dec), i); const alle = [...v.doelen, ...v.knoppen]; assert.equal(alle.length, 1, `${x.k} ${x.tip.kop}`); assert.equal(alle[0].i, i); }
    T.doe(i); T.sluitAf(); T.leer.stap++;
  }
});

test('de tips gebruiken de namen uit de Excel', () => {
  const E = metTeksten(R, { denkers: Object.fromEntries(vasteDenkers().map((id) => [id, { naam: `Denker ${id}`, kort: `Naam${id}` }])), levenswerken: { 'De Klassieken': { naam: 'Oude Meesters' } } });
  const alles = [STARTTIP, EINDETIP, ...RONDETIP.flat(), ...Object.values(LES), ...RONDE1.flatMap((x) => [x.tip, x.zin && { kop: 'Vos', tekst: x.zin }, x.doe && { kop: x.doe[0], tekst: x.doe[1] }].filter(Boolean))].map((x) => metNamen(E, x)).map((x) => `${x.kop} ${x.tekst}`).join(' ');
  for (const n of ['Naam4', 'Naam10', 'Naam8', 'Naam98', 'Naam1', 'Naam63', 'Naam118', 'Oude Meesters']) assert.ok(alles.includes(n), n);
  for (const id of [...START.ik.kaarten, ...START.vos.kaarten, ...START.open, ...START.boven]) assert.ok(!alles.includes(korteNaam(denker(id))), korteNaam(denker(id)));
  assert.doesNotMatch(alles, /Klassieken|\{d|\{w:/);
  // Een eigen tekst bij een gele kracht verandert de zinnen van de tips niet.
  const kant = denker(43).kracht; assert.deepEqual(krachtZinnen({ ...kant, tekst: 'Op het einde van het spel krijg je 2 punten.' }, 'Kant'), krachtZinnen(kant, 'Kant'));
});

test('na elke beurt van Vos staat er wat Vos deed', () => {
  const T = leertafel(R); for (const p of [0, 1]) T.opzet(p, startkeuze(R, p)); let n = 0; let vorige = '';
  while (vasteStap(T)) {
    const x = vasteStap(T); const { ev } = T.doe(vasteOptie(R, T.s, x)); T.sluitAf(); T.leer.stap++;
    if (x.p === 1 && ev.some((e) => e.e === 'eindeBeurt')) { const zin = vosZin(T); assert.ok(zin.startsWith('Vos '), zin); assert.notEqual(zin, vorige); vorige = zin; n++; }
  }
  assert.equal(n, 8);
});

test('wie een tip uitlegt, doet het zelf', () => {
  const doet = (id, f) => denker(id)?.kracht.op.some((o) => f(o) || o.dan?.some(f) || o.doe?.some(f));
  const past = { lezen: (o) => o.o === 'idee' && o.uit === 'bib', spreken: (o) => o.o === 'trek', schrijven: (o) => ['boek', 'boekElk'].includes(o.o), ...Object.fromEntries([0, 1, 2].map((r) => [`aanstellen${r}`, (o) => o.o === 'speel' && o.rij.includes(r)])) };
  for (const [k, ids] of Object.entries(UITLEGGERS)) for (const id of ids) assert.ok(doet(id, past[k]), `${denker(id)?.naam} past niet bij ${k}`);
});

// Speelt vanaf ronde 2 verder. volgt: hoe vaak de speler de tip volgt.
function verder(zaad, volgt, bij) {
  const { T } = ronde1(); T.seed = zaad; const raad = new Raad(R); const r = dobbel(zaad);
  while (T.s.fase === 'spel') {
    const d = T.dec; if (d.p) { const { i, extra } = T.denk(1); T.doe(i, extra); T.sluitAf(); continue; }
    if (d.opt.length < 2) { T.doe(0); T.sluitAf(); continue; }
    const x = raad.geef(T.s); bij(T, x, raad);
    T.doe(r() < volgt ? x.i : Math.floor(r() * d.opt.length)); T.sluitAf();
  }
  return T.s.eind;
}

test('vanaf ronde 2 raadt elke tip iets aan wat mag, kort en met een bestaande denker', () => {
  let n = 0;
  for (const [zaad, volgt] of [[1, 1], [2, 1], [3, 0.6], [4, 0.6], [5, 0.2], [6, 0]]) verder(zaad, volgt, (T, x) => {
    n++; assert.ok(Number.isInteger(x.i) && x.i >= 0 && x.i < T.dec.opt.length); kort(x, `${T.dec.k} ${x.kop}`); assert.doesNotMatch(`${x.kop} ${x.tekst}`, /undefined|NaN|null|~|\{\}/);
    assert.ok(denker(uitlegger(R, T.leer, T.s, x.soort, x.over)));
  });
  assert.ok(n > 300);
});

test('dezelfde stand geeft dezelfde raad, en de raad verandert de stand niet', () => {
  verder(11, 0.8, (T, x, raad) => { const voor = JSON.stringify(T.s); assert.deepEqual(raad.geef(T.s), x); assert.equal(JSON.stringify(T.s), voor); });
});

test('wat een tip over ideeën zegt, klopt met de hand', () => {
  let n = 0;
  for (const zaad of [21, 22, 23]) verder(zaad, 0.7, (T, x) => {
    const q = T.s.sp[0]; const op = (naam) => q.hand.map((c) => R.kaarten[c]).find((k) => korteNaam(k) === naam);
    const m = /Voor (.+?) mis je nog (.+?)\./.exec(x.tekst);
    if (m) { n++; const k = op(m[1]); assert.ok(k, x.tekst); for (const [, t] of m[2].matchAll(/\{(\w)\}/g)) { const i = 'WOILM'.indexOf(t); assert.ok(k.kost[i] > q.idee[i], x.tekst); } }
    const b = /Daarmee kan je (.+?) betalen\./.exec(x.tekst);
    if (b && T.dec.k === 'steen') { n++; const na = q.idee.slice(); na[T.dec.opt[x.i].t]++; assert.equal(tekort(op(b[1]), na), 0, x.tekst); }
  });
  assert.ok(n > 10);
});

// Wat de tip bij een rij belooft, komt ook in de tips die erop volgen.
test('de tips van een beurt spreken elkaar niet tegen', () => {
  const tel = { lezen: 0, schrijven: 0, spreken: 0 }; let q = null;
  const sluit = () => { if (q?.leg) assert.ok(q.telt, q.leg); q = null; };
  for (const zaad of [51, 52, 53, 54, 55, 56]) {
    verder(zaad, 1, (T, x) => {
      const d = T.dec; const naam = (i) => /^Neem (.+)$/.exec(x.kop)?.[1] ?? i;
      if (d.k === 'hoofd') {
        sluit(); q = {};
        const m = /Voor (.+?) mis je nog (.+?)\./.exec(x.tekst); if (x.kop === 'Kies {r0}' && m) q.mist = { c: m[1], t: [...m[2].matchAll(/\{(\w)\}/g)].map((y) => 'WOILM'.indexOf(y[1])) };
        if (x.kop === 'Kies {r1}' && x.tekst.includes('denkrichting van deze ronde')) { q.leg = x.tekst; q.telt = false; }
        q.open = x.kop === 'Kies {r2}' ? /(?:^|\. )([^.]+?) ligt open/.exec(x.tekst)?.[1] : undefined;
      } else if (d.k === 'steen' && q?.mist) {
        const kan = q.mist.t.filter((t) => d.opt.some((o) => o.t === t)); if (kan.length && !d.bij) { tel.lezen++; assert.ok(kan.includes(d.opt[x.i].t), `${x.kop} ${x.tekst}: ${q.mist.c} mist iets anders`); } q.mist = null;
      } else if (d.k === 'leg' && q?.leg) { if (x.tekst.includes('denkrichting van deze ronde')) { if (!q.telt) tel.schrijven++; q.telt = true; }
      } else if (d.k === 'trek' && q?.open) { tel.spreken++; assert.equal(naam(), q.open); q.open = undefined; }
    }); q = null;
  }
  assert.ok(tel.lezen > 5 && tel.schrijven > 5 && tel.spreken > 3, JSON.stringify(tel));
});

test('in de laatste beurt praat geen tip meer over later', () => {
  let n = 0;
  for (const [zaad, volgt] of [[61, 1], [62, 1], [63, 0.6], [64, 0.6], [65, 0.3]]) verder(zaad, volgt, (T, x) => {
    if (T.s.ronde !== 3 || T.s.sp[0].blok - (T.dec.k === 'hoofd' ? 1 : 0) > 0) return;
    n++; assert.doesNotMatch(x.tekst, /straks|later|nog nodig|volgende|meer keuze/, `${x.kop}: ${x.tekst}`);
  });
  assert.ok(n > 15);
});

test('over elke kracht bestaat een korte zin met de naam van de denker', () => {
  for (const k of R.kaarten.filter((x) => x.kracht)) for (const o of [{ hand: true }, { hand: true, r: k.rijen[0] }, { r: k.rijen[0] }, { r: k.rijen[0], laatste: true }]) {
    const z = krachtZinnen(k.kracht, korteNaam(k), o); assert.ok(z.length && z.length <= 2, k.naam); kort({ kop: k.naam, tekst: z.join(' ').replace('J.S. Mill', 'JS Mill') }, k.naam);
    assert.doesNotMatch(z.join(' '), /undefined|null|NaN|  /, k.naam); if (o.hand || k.kracht.op[0].o !== 'speel') assert.ok(z.join(' ').includes(korteNaam(k)), z.join(' '));
  }
});

// De partij die iedereen krijgt die in het echte leerspel elke tip volgt.
test('de rode draad: vanaf ronde 2 Schrijven uitbouwen, in de laatste ronde vooral boeken', () => {
  const { T } = ronde1(); const raad = new Raad(R); const bouw = [0, 0, 0, 0]; const keuze = [0, 0, 0].map(() => 0); let beurten = 0;
  while (T.s.fase === 'spel') {
    const d = T.dec; if (d.p) { const { i, extra } = T.denk(1); T.doe(i, extra); T.sluitAf(); continue; }
    const { i } = d.opt.length < 2 ? { i: 0 } : raad.geef(T.s); const o = d.opt[i];
    if (d.k === 'hoofd') { if (o.a === 'A' && o.r === 1) bouw[T.s.ronde]++; if (T.s.ronde === 3) { beurten++; if (o.a === 'R') keuze[o.r]++; } }
    T.doe(i); T.sluitAf();
  }
  assert.ok(bouw[1] >= 2, `ronde 2: ${bouw[1]} denkers in Schrijven`); assert.equal(beurten, 5); assert.ok(keuze[1] >= 3, `laatste ronde: ${keuze[1]} van 5 beurten Schrijven`);
  assert.ok(T.s.eind[0].totaal > T.s.eind[1].totaal);
});

test('wie de tips volgt, wint van Vos en legt in de laatste ronde vooral boeken', () => {
  let laatste = 0; let boeken = 0;
  for (const zaad of [31, 32, 33, 34]) {
    const e = verder(zaad, 1, (T, x) => { if (T.s.ronde === 3 && T.dec.k === 'hoofd') { laatste++; const o = T.dec.opt[x.i]; if (o.a === 'R' && o.r === 1) boeken++; } });
    assert.ok(e[0].totaal > e[1].totaal);
  }
  assert.ok(boeken / laatste > 0.5, `${boeken} van ${laatste}`);
});

test('de uitleg komt bij wat er echt gebeurt', () => {
  const gezien = new Set(); const nodig = ['navolging', 'kritiek', 'citeren', 'onderzoek', 'bewaren', 'geel', 'wit', 'roze', 'blauw'];
  for (let zaad = 41; zaad < 71 && nodig.some((k) => !gezien.has(k)); zaad++) {
    const { T } = ronde1(); T.seed = zaad; const raad = new Raad(R);
    while (T.s.fase === 'spel') { const { i, extra } = T.dec.p ? T.denk(1) : { i: raad.kies(T.s), extra: null }; const { ev } = T.doe(i, extra); T.sluitAf(); if (T.s.fase !== 'spel') break; for (const e of ev) { const k = lesBij(R, T.s, e); if (k) { assert.ok(LES[k.les], k.les); assert.ok(R.kaarten[k.c] && [0, 1].includes(k.p), k.les); gezien.add(k.les); } } }
  }
  for (const k of nodig) assert.ok(gezien.has(k), `${k} komt nooit voor`);
});
